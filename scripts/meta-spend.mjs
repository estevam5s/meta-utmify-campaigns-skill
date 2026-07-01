#!/usr/bin/env node
// Puxa gasto/resultados de uma campanha Meta via Graph API (Marketing API).
// Requer um ACCESS_TOKEN com ads_read. Uso:
//   node meta-spend.mjs <ACCESS_TOKEN> <META_CAMPAIGN_ID> [date_preset=last_7d]
// Imprime spend/impressions/clicks/results — cole no saasboard.mjs sync-spend.
const [token, campaignId, datePreset = "last_7d"] = process.argv.slice(2)
if (!token || !campaignId) { console.error("uso: node meta-spend.mjs <ACCESS_TOKEN> <CAMPAIGN_ID> [date_preset]"); process.exit(1) }

const fields = "spend,impressions,clicks,actions,cpc,ctr,reach"
const url = `https://graph.facebook.com/v21.0/${campaignId}/insights?date_preset=${datePreset}&fields=${fields}&access_token=${encodeURIComponent(token)}`

try {
  const r = await fetch(url); const j = await r.json()
  if (j.error) throw new Error(j.error.message)
  const row = (j.data || [])[0]
  if (!row) { console.log("Sem dados de insights (campanha nova/sem veiculação)."); process.exit(0) }
  const leads = (row.actions || []).find((a) => /lead|complete_registration|landing_page_view/.test(a.action_type))
  const results = leads ? parseInt(leads.value) : 0
  console.log(JSON.stringify({
    spend_reais: parseFloat(row.spend || 0),
    impressions: parseInt(row.impressions || 0),
    clicks: parseInt(row.clicks || 0),
    results,
    ctr: row.ctr, cpc: row.cpc, reach: row.reach,
  }, null, 2))
  console.log(`\n→ node saasboard.mjs sync-spend <campaign_id> --spend ${row.spend || 0} --impressions ${row.impressions || 0} --clicks ${row.clicks || 0} --results ${results}`)
} catch (e) { console.error("ERRO:", e.message); process.exit(1) }
