const SUPABASE_URL = 'https://rlqkyfwnkhaaykcgkhhm.supabase.co';
const SUPABASE_KEY = 'sb_publishable_LJu9hzDHEE8WCZDhIJzfXg_DaQP5GpU';

async function repair() {
  console.log('Fetching all medicines...');
  const res = await fetch(`${SUPABASE_URL}/rest/v1/pharmacy_inventory?select=*`, {
    headers: { apikey: SUPABASE_KEY }
  });
  const all = await res.json();

  const realMap = new Map();
  for (const m of all) {
    const text = ((m.name_ar || '') + ' ' + (m.name_en || '')).trim();
    if (text.replace(/[0-9.\s\-_/]/g, '').length >= 2) {
      if (m.code) realMap.set(String(m.code), m);
      if (m.barcode) realMap.set(String(m.barcode), m);
    }
  }

  const ghosts = all.filter(m => {
    const text = ((m.name_ar || '') + ' ' + (m.name_en || '')).trim();
    return text.replace(/[0-9.\s\-_/]/g, '').length < 2;
  });

  console.log(`Found ${ghosts.length} ghost rows. Repairing them with real names and active ingredients from their twins...`);

  let repairedCount = 0;
  for (const g of ghosts) {
    const twin = realMap.get(String(g.code || g.item_key));
    if (twin) {
      const patchData = {
        name_ar: twin.name_ar,
        name_en: twin.name_en || null,
        active: twin.active || null
      };

      const patchRes = await fetch(`${SUPABASE_URL}/rest/v1/pharmacy_inventory?item_key=eq.${encodeURIComponent(g.item_key)}`, {
        method: 'PATCH',
        headers: {
          apikey: SUPABASE_KEY,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal'
        },
        body: JSON.stringify(patchData)
      });

      if (patchRes.ok) {
        repairedCount++;
        console.log(`[OK] ${g.item_key}: "${g.name_ar}" -> "${twin.name_ar}" (${twin.active})`);
      } else {
        console.warn(`[FAIL] ${g.item_key}:`, await patchRes.text());
      }
    }
  }

  console.log(`\n🎉 Successfully repaired ${repairedCount} medicines!`);
}

repair().catch(err => {
  console.error(err);
  process.exit(1);
});
