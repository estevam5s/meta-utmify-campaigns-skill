#!/usr/bin/env node
// Ponte com o Saastra (portfólio real = saas_products) + banco de campanhas.
// Lê o portfólio do Saastra (Supabase ncsumvzj, só leitura) e escreve campanhas/gasto
// no banco de campanhas (bmyhqf), que o painel /dashboard/campaigns do Saastra exibe.
// Uso:
//   node saasboard.mjs list                       # portfólio (saas_products do Saastra)
//   node saasboard.mjs list-campaigns [<slug>]
//   node saasboard.mjs prep-status                # quais SaaS já têm campanha / faltam
//   node saasboard.mjs add-campaign <slug> --name "..." --budget <reais> [--meta-id <id>] [--url <destino>] [--status rascunho]
//   node saasboard.mjs sync-spend <campaign_id> --spend <reais> [--impressions N] [--clicks N] [--results N] [--revenue <reais>]
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"

const CFG = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "config.json"), "utf8"))
const P = CFG.products_supabase, C = CFG.campaigns_supabase

function client(cfg) {
  const REST = `${cfg.url}/rest/v1`
  const H = { apikey: cfg.service_role, Authorization: `Bearer ${cfg.service_role}`, "Content-Type": "application/json", Prefer: "return=representation" }
  return async (path, init = {}) => {
    const r = await fetch(`${REST}/${path}`, { ...init, headers: { ...H, ...(init.headers || {}) } })
    const t = await r.text(); let j; try { j = t ? JSON.parse(t) : null } catch { j = t }
    if (!r.ok) throw new Error(`${r.status} ${typeof j === "string" ? j : JSON.stringify(j)}`)
    return j
  }
}
const prod = client(P), camp = client(C)
const reais = (v) => Math.round(parseFloat(v) * 100)
function flags(args) { const o = {}; for (let i = 0; i < args.length; i++) { if (args[i].startsWith("--")) { const k = args[i].slice(2); const v = args[i + 1]?.startsWith("--") ? true : args[++i]; o[k] = v } } return o }

const [cmd, ...rest] = process.argv.slice(2)
try {
  if (cmd === "list") {
    const rows = await prod(`${P.table}?select=slug,name,category,status,vercel_url,supabase_ref&order=name`)
    for (const s of rows) console.log(`${(s.slug||"").padEnd(20)} ${(s.name||"").padEnd(28)} ${s.status||""}  ${s.vercel_url||""}`)
    console.log(`\n${rows.length} SaaS (Saastra · saas_products).`)
  } else if (cmd === "list-campaigns") {
    const slug = rest[0] && !rest[0].startsWith("--") ? rest[0] : null
    const q = slug ? `campaigns?saas_slug=eq.${slug}&order=created_at.desc` : "campaigns?order=created_at.desc"
    const rows = await camp(`${q}&select=id,saas_slug,name,status,daily_budget_cents,total_spend_cents,results,revenue_cents,meta_campaign_id`)
    for (const c of rows) console.log(`${c.status.padEnd(9)} ${(c.saas_slug||"—").padEnd(16)} R$${(c.total_spend_cents/100).toFixed(2).padStart(8)}  ${c.results} leads  ${c.meta_campaign_id||"(rascunho)"}  ${c.name}`)
    console.log(`\n${rows.length} campanhas.`)
  } else if (cmd === "prep-status") {
    const [prods, camps] = await Promise.all([
      prod(`${P.table}?select=slug,name&order=name`),
      camp(`campaigns?select=saas_slug`),
    ])
    const withC = new Set(camps.map((c) => c.saas_slug))
    const ready = prods.filter((p) => withC.has(p.slug)), missing = prods.filter((p) => !withC.has(p.slug))
    console.log(`✅ Com campanha (${ready.length}): ${ready.map((p) => p.slug).join(", ") || "—"}`)
    console.log(`\n⬜ Faltando preparar (${missing.length}):`)
    for (const p of missing) console.log(`   ${p.slug.padEnd(20)} ${p.name}`)
  } else if (cmd === "add-campaign") {
    const slug = rest[0]; const f = flags(rest.slice(1))
    const saas = (await prod(`${P.table}?slug=eq.${slug}&select=slug,name,vercel_url`))[0]
    if (!saas) throw new Error(`SaaS '${slug}' não está em saas_products (Saastra).`)
    const row = await camp("campaigns", { method: "POST", body: JSON.stringify([{
      saas_slug: slug, name: f.name || `${saas.name} — Captação de Leads`, platform: "meta",
      objective: f.objective || "leads", conversion_location: "site", performance_goal: "landing_page_views",
      status: f.status || "rascunho", meta_campaign_id: f["meta-id"] || null,
      meta_account_id: f.meta || CFG.meta.default_account_id, fb_page: f.page || saas.name,
      destination_url: f.url || saas.vercel_url, utm_params: CFG.utm_template,
      daily_budget_cents: f.budget ? reais(f.budget) : 2000, created_by: "claude",
      notes: f.notes || "Criada pela skill (rascunho, sem publicar).",
    }]) })
    console.log("Campanha registrada:", row[0].id, "-", row[0].name, `(${row[0].status})`)
  } else if (cmd === "sync-spend") {
    const id = rest[0]; const f = flags(rest.slice(1))
    const patch = { updated_at: new Date().toISOString(), last_synced_at: new Date().toISOString() }
    if (f.spend !== undefined) patch.total_spend_cents = reais(f.spend)
    if (f.impressions !== undefined) patch.impressions = parseInt(f.impressions)
    if (f.clicks !== undefined) patch.clicks = parseInt(f.clicks)
    if (f.results !== undefined) patch.results = parseInt(f.results)
    if (f.revenue !== undefined) patch.revenue_cents = reais(f.revenue)
    await camp(`campaigns?id=eq.${id}`, { method: "PATCH", body: JSON.stringify(patch) })
    const today = new Date().toISOString().slice(0, 10)
    await camp("campaign_spend", { method: "POST", headers: { Prefer: "resolution=merge-duplicates" }, body: JSON.stringify([{
      campaign_id: id, spend_date: today, spend_cents: patch.total_spend_cents ?? 0,
      impressions: patch.impressions ?? 0, clicks: patch.clicks ?? 0, results: patch.results ?? 0, revenue_cents: patch.revenue_cents ?? 0,
    }]) }).catch(() => {})
    console.log("Gasto sincronizado para a campanha", id)
  } else {
    console.log("Comandos: list | list-campaigns [slug] | prep-status | add-campaign | sync-spend")
    process.exit(1)
  }
} catch (e) { console.error("ERRO:", e.message); process.exit(1) }
