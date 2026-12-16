import { GoogleGenAI } from '@google/genai';

const SUPABASE_URL = 'https://rlqkyfwnkhaaykcgkhhm.supabase.co';
const SUPABASE_KEY = 'sb_publishable_LJu9hzDHEE8WCZDhIJzfXg_DaQP5GpU';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build'
    }
  }
});

async function run() {
  console.log('Fetching medicines from Supabase...');
  const res = await fetch(`${SUPABASE_URL}/rest/v1/pharmacy_inventory?or=(active.is.null,active.eq.)&select=item_key,code,barcode,name_ar,name_en,company,price`, {
    headers: { apikey: SUPABASE_KEY }
  });

  if (!res.ok) {
    console.error('Failed to fetch from Supabase:', await res.text());
    process.exit(1);
  }

  const allMeds = await res.json();
  console.log(`Total medicines with empty active ingredient: ${allMeds.length}`);

  // Filter items with valid names
  const validMeds = allMeds.filter(item => {
    const text = ((item.name_ar || '') + ' ' + (item.name_en || '')).trim();
    // remove digits, dots, spaces, dashes
    const alphaOnly = text.replace(/[0-9.\s\-_/]/g, '');
    return alphaOnly.length >= 2;
  });

  console.log(`Eligible medicines to process: ${validMeds.length}`);

  const BATCH_SIZE = 20;
  let updatedCount = 0;

  for (let i = 0; i < validMeds.length; i += BATCH_SIZE) {
    const batch = validMeds.slice(i, i + BATCH_SIZE);
    console.log(`Processing batch ${Math.floor(i / BATCH_SIZE) + 1} / ${Math.ceil(validMeds.length / BATCH_SIZE)} (${batch.length} items)...`);

    const promptItems = batch.map(b => ({
      item_key: b.item_key,
      name_ar: b.name_ar || '',
      name_en: b.name_en || '',
      company: b.company || '',
      price: b.price || 0
    }));

    const prompt = `أنت صيدلي خبير في سوق الدواء المصري وقاعدة بيانات هيئة الدواء المصرية (EDA).
لكل دواء في القائمة التالية، حدد بدقة المادة الفعالة العلمية (Active Ingredient) بالاسم العلمي الإنجليزي والعربي.
إذا كان الاسم مستحضراً تجميلياً أو شامبو (مثل الوكيتا شامبو) اذكر مكوناته الفعالة الرئيسية (مثل كافيين، بانثينول، زيوت طبيعية).
إذا كان الاسم التجاري العربي ناقصاً ولكن الاسم الإنجليزي واضح (مثل "arpxan" -> "أربكسان" / Aripiprazole)، يمكنك أيضاً اقتراح الاسم العربي الصحيح.

الأدوية المطلوب استخراج المادة الفعالة لها:
${JSON.stringify(promptItems, null, 2)}

أرجع مصفوفة JSON حصراً بهذا التنسيق:
[
  {
    "item_key": "...",
    "active": "الاسم العلمي بالإنجليزية والعربية، مثال: Paracetamol (باراسيتامول)",
    "name_ar_fix": "اسم الدواء بالعربية إذا كان الاسم الأصلي مجرد رقم أو غير مكتمل، وإلا اتركه فارغاً"
  }
]`;

    let generatedResults = null;
    const modelsToTry = ['gemini-3.1-flash-lite', 'gemini-3.8-flash'];

    for (const model of modelsToTry) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: { responseMimeType: 'application/json' }
        });
        const text = response.text || '[]';
        generatedResults = JSON.parse(text);
        break;
      } catch (err) {
        console.warn(`Model ${model} failed, will retry:`, err.message);
        await new Promise(r => setTimeout(r, 1500));
      }
    }

    if (!Array.isArray(generatedResults)) {
      console.warn('Could not parse response for batch starting at index', i);
      continue;
    }

    // Update each item in Supabase
    for (const item of generatedResults) {
      if (!item.item_key || !item.active) continue;

      const patchData = {
        active: item.active.trim()
      };

      if (item.name_ar_fix && item.name_ar_fix.trim()) {
        const orig = batch.find(b => b.item_key === item.item_key);
        // Only fix if original was numeric or very short
        if (orig && orig.name_ar && orig.name_ar.replace(/[0-9.\s]/g, '').length < 3) {
          patchData.name_ar = item.name_ar_fix.trim();
        }
      }

      try {
        const patchRes = await fetch(`${SUPABASE_URL}/rest/v1/pharmacy_inventory?item_key=eq.${encodeURIComponent(item.item_key)}`, {
          method: 'PATCH',
          headers: {
            apikey: SUPABASE_KEY,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal'
          },
          body: JSON.stringify(patchData)
        });

        if (patchRes.ok) {
          updatedCount++;
          console.log(`  [OK] ${item.item_key}: ${patchData.active}`);
        } else {
          console.warn(`  [FAIL] ${item.item_key}:`, await patchRes.text());
        }
      } catch (err) {
        console.warn(`  [ERR] ${item.item_key}:`, err.message);
      }
    }

    // Small delay between batches to respect rate limits
    await new Promise(r => setTimeout(r, 800));
  }

  console.log(`\n🎉 Finished! Successfully updated ${updatedCount} medicines with their active ingredients.`);
}

run().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
