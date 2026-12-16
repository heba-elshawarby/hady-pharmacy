import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Support base64 image uploads up to 25MB
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// CORS headers for manifest and static assets (important for PWA audit tools like PWABuilder)
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Explicit routes for manifest files to ensure they are always served cleanly
app.get(['/manifest.webmanifest', '/manifest.json'], (_req, res) => {
  res.type('application/manifest+json; charset=utf-8');
  const manifestFile = path.resolve(__dirname, 'public', 'manifest.webmanifest');
  res.sendFile(manifestFile);
});


// Shared server-side Gemini client
function getAIClient() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}

// Track temporary rate-limit cooldowns per model so exhausted models are skipped cleanly
const modelCooldownUntil = new Map<string, number>();

function isModelRateLimited(model: string): boolean {
  const until = modelCooldownUntil.get(model);
  if (!until) return false;
  if (Date.now() >= until) {
    modelCooldownUntil.delete(model);
    return false;
  }
  return true;
}

function markModelRateLimited(model: string, errMsg: string) {
  const isDailyLimit = /per day|daily|20 requests/i.test(errMsg);
  const cooldownMs = isDailyLimit ? 60 * 60 * 1000 : 60 * 1000;
  modelCooldownUntil.set(model, Date.now() + cooldownMs);
}

// Shared helper to infer active ingredients for medications
app.post('/api/fill-active-ingredients', async (req, res) => {
  try {
    const { medicines } = req.body;
    if (!Array.isArray(medicines) || medicines.length === 0) {
      return res.status(400).json({ success: false, error: 'قائمة الأدوية مطلوبة' });
    }

    const ai = getAIClient();
    if (!ai) {
      return res.status(503).json({
        success: false,
        error: 'خدمة الذكاء الاصطناعي غير متوفرة (مفتاح API غير متوفر).'
      });
    }

    const itemsToProcess = medicines.slice(0, 100).map((m: any) => ({
      id: String(m.id || m.item_key),
      name: m.name || m.nameAr || m.name_ar || '',
      nameEn: m.nameEn || m.name_en || '',
      company: m.manufacturer || m.company || ''
    }));

    const prompt = `أنت صيدلي خبير في سوق الدواء المصري وقاعدة بيانات هيئة الدواء المصرية (EDA).
لكل صنف في القائمة التالية، حدد بدقة:
1. activeIngredient: المادة الفعالة العلمية (Active Ingredient) بالاسم العلمي الإنجليزي والعربي (مثال: "Paracetamol + Caffeine (باراسيتامول + كافيين)"). للمستحضرات والفيتامينات اذكر المكونات الرئيسية.
2. form: الشكل الصيدلاني بالإنجليزية فقط من هذه القائمة (tablet, capsule, syrup, drops, cream, injection, spray, sachet, shampoo, oil, vitamin, suppository, pack).
3. category: القسم الأنسب من هذه القائمة فقط:
   - للأدوية: syrup, antibiotic, pain, diabetes, hypertension, digestive, vitamins, cold_flu, other_meds
   - للمستحضرات: hair_shampoo, oils_serum, creams_moisturizer, cleanser_face, sunscreen_beauty, baby_care
   - لصحة الرجل: mens_vitality, mens_protection, mens_supplements
4. nameEn: الاسم التجاري بالإنجليزية إن أمكن استنتاجه (أو اتركه فارغاً لو غير واضح).
حافظ على نفس الـ id المرفق مع كل صنف دون أي تغيير.

الأدوية:
${JSON.stringify(itemsToProcess, null, 2)}`;

    let generatedResults: any[] = [];
    let lastErr = '';
    let hitRateLimit = false;
    const allModels = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'];
    const availableModels = allModels.filter((m) => !isModelRateLimited(m));
    const modelsToTry = availableModels.length > 0 ? availableModels : allModels;

    for (const model of modelsToTry) {
      try {
        const interaction = await ai.interactions.create({
          model,
          input: prompt,
          store: false,
          ...(model === 'gemini-4-hydrogen'
            ? { generation_config: { thinking_level: 'low' as const } }
            : {}),
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', description: 'Same item id from the input list' },
                  activeIngredient: {
                    type: 'string',
                    description: 'Scientific active pharmaceutical ingredient in English and Arabic, e.g. Paracetamol (باراسيتامول)'
                  },
                  form: {
                    type: 'string',
                    description: 'Dosage form from: tablet, capsule, syrup, drops, cream, injection, spray, sachet, shampoo, oil, vitamin, suppository, pack'
                  },
                  category: {
                    type: 'string',
                    description: 'Exact category id from: syrup, antibiotic, pain, diabetes, hypertension, digestive, vitamins, cold_flu, other_meds, hair_shampoo, oils_serum, creams_moisturizer, cleanser_face, sunscreen_beauty, baby_care, mens_vitality, mens_protection, mens_supplements'
                  },
                  nameEn: { type: 'string', description: 'English brand name if known' }
                },
                required: ['id', 'activeIngredient', 'form', 'category']
              }
            }
          }
        });
        const text = interaction.output_text?.trim() || '[]';
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed) && parsed.length > 0) {
          generatedResults = parsed.map((r: any) => ({
            id: String(r.id ?? ''),
            active: String(r.activeIngredient || r.active || '').trim(),
            form: String(r.form || 'tablet').trim(),
            category: String(r.category || '').trim(),
            nameEn: String(r.nameEn || '').trim()
          }));
          break;
        }
      } catch (err: any) {
        lastErr = err?.message || String(err);
        if (/429|RESOURCE_EXHAUSTED|rate limit|quota/i.test(lastErr)) {
          hitRateLimit = true;
          markModelRateLimited(model, lastErr);
        }
      }
    }

    if (generatedResults.length === 0 && lastErr) {
      const status = hitRateLimit ? 429 : 502;
      return res.status(status).json({
        success: false,
        error: hitRateLimit
          ? 'تم استهلاك الحد المسموح لطلبات الذكاء الاصطناعي حالياً. يرجى الانتظار قليلاً أو ترقية مفتاح API من الإعدادات.'
          : lastErr
      });
    }

    return res.json({
      success: true,
      results: generatedResults
    });
  } catch (error: any) {
    console.error('Error filling active ingredients:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'حدث خطأ أثناء استخراج المواد الفعالة'
    });
  }
});

// API endpoint to analyze doctor prescription image
app.post('/api/analyze-prescription', async (req, res) => {
  try {
    const { image, mimeType = 'image/jpeg' } = req.body;

    if (!image) {
      return res.status(400).json({ success: false, error: 'صورة الروشتة مطلوبة' });
    }

    const ai = getAIClient();
    if (!ai) {
      return res.status(503).json({
        success: false,
        error: 'خدمة التحليل الذكي للروشتات غير مهيأة (مفتاح API غير متوفر).'
      });
    }

    // Clean base64 data prefix if present
    const cleanBase64 = image.includes('base64,')
      ? image.split('base64,')[1]
      : image;

    const prompt = `أنت صيدلي خبير ومساعد طبي محترف في صيدلية د. هبه الشواربي، متخصص في قراءة وتحليل الروشتات والوصفات الطبية بدقة متناهية حتى لو كانت مكتوبة بخط يد الطبيب باللغة الإنجليزية أو العربية، أو مطبوعة.

المطلوب:
1. اقرأ الروشتة بدقة واستخرج قائمة بجميع أسماء الأدوية المطلوبة.
2. لكل دواء استخرج:
   - name: الاسم التجاري أو العلمي للدواء بدقة (مثال: Panadol Extra, Concor 5mg, Augmentin 1g, Cataflam 50mg, Brufen, Amoclan, Flumox, C-Retard, إلخ). اكتب الاسم بالإنجليزية كما يكتبه الأطباء و/أو بالعربية إن أمكن.
   - dosage: التركيز والشكل الصيدلي إن وجد (مثل: 500mg أقراص, 1000mg فوار, شراب 120ml).
   - frequency: الجرعة وطريقة الاستخدام إن كانت واضحة بالروشتة (مثل: قرص بعد الأكل مرتين يومياً).
3. استخرج أي تعليمات هامة للمريض أو تخصص العيادة إن كان مدوناً في أعلى الروشتة.`;

    const allModels = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'];
    const availableModels = allModels.filter((m) => !isModelRateLimited(m));
    const modelsToTry = availableModels.length > 0 ? availableModels : allModels;

    let parsed: any = null;
    let lastErr = '';
    let hitRateLimit = false;

    for (const model of modelsToTry) {
      try {
        const interaction = await ai.interactions.create({
          model,
          input: [
            {
              type: 'image',
              mime_type: mimeType,
              data: cleanBase64
            },
            {
              type: 'text',
              text: prompt
            }
          ],
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                doctorSpecialty: { type: 'string', description: 'Doctor specialty if shown on the prescription' },
                notes: { type: 'string', description: 'General prescription notes if any' },
                medicines: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      name: { type: 'string', description: 'Brand or scientific name in English' },
                      nameAr: { type: 'string', description: 'Medicine name in Arabic if applicable' },
                      dosage: { type: 'string', description: 'Strength and dosage form' },
                      frequency: { type: 'string', description: 'Dosage frequency and instructions' }
                    },
                    required: ['name']
                  }
                }
              },
              required: ['medicines']
            }
          }
        });

        const responseText = interaction.output_text?.trim() || '{}';
        parsed = JSON.parse(responseText);
        if (parsed && Array.isArray(parsed.medicines)) {
          break;
        }
      } catch (err: any) {
        lastErr = err?.message || String(err);
        if (/429|RESOURCE_EXHAUSTED|rate limit|quota/i.test(lastErr)) {
          hitRateLimit = true;
          markModelRateLimited(model, lastErr);
        }
      }
    }

    if (!parsed) {
      const status = hitRateLimit ? 429 : 502;
      return res.status(status).json({
        success: false,
        error: hitRateLimit
          ? 'تم استهلاك الحد المسموح للذكاء الاصطناعي حالياً. يرجى المحاولة بعد قليل أو ترقية مفتاح API.'
          : lastErr || 'لم يتمكن الذكاء الاصطناعي من معالجة صورة الروشتة بالشكل المطلوب.'
      });
    }

    return res.json({
      success: true,
      medicines: parsed.medicines || [],
      doctorSpecialty: parsed.doctorSpecialty || '',
      notes: parsed.notes || ''
    });
  } catch (error: any) {
    console.error('Error analyzing prescription:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'حدث خطأ أثناء فحص صورة الروشتة. يرجى التأكد من وضوح الصورة والمحاولة مرة أخرى.'
    });
  }
});

// Mount Vite middleware in development, or serve dist in production
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true, host: '0.0.0.0', hmr: false },
      appType: 'spa'
    });

    // Vite 6 in middlewareMode still injects /@vite/client which attempts a WebSocket
    // connection to port 24678 even when hmr is false. Serve a clean HMR-disabled stub
    // that preserves CSS style injection while preventing failed WebSocket errors.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();

export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}

export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}

export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}

export function injectQuery(url) {
  return url;
}

export class ErrorOverlay extends HTMLElement {}
if (typeof customElements !== 'undefined' && !customElements.get('vite-error-overlay')) {
  customElements.define('vite-error-overlay', ErrorOverlay);
}
`.trim());
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://0.0.0.0:${PORT} (${isProduction ? 'production' : 'development'})`);
  });
}

startServer();
