#!/usr/bin/env node
// Registra (idempotente) o webhook Stripe→UTMify numa conta Stripe.
// Uso: node utmify-stripe-webhook.mjs <STRIPE_SECRET_KEY>
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"

const CFG = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "config.json"), "utf8"))
const SK = process.argv[2]
if (!SK) { console.error("uso: node utmify-stripe-webhook.mjs <STRIPE_SECRET_KEY>"); process.exit(1) }
const URLW = CFG.utmify_webhook_url
const events = CFG.stripe_sale_events

async function stripe(path, method = "GET", form) {
  const r = await fetch(`https://api.stripe.com/v1/${path}`, {
    method, headers: { Authorization: `Bearer ${SK}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: form,
  })
  const j = await r.json()
  if (!r.ok) throw new Error(j?.error?.message || `Stripe ${r.status}`)
  return j
}

try {
  const list = await stripe("webhook_endpoints?limit=100")
  const exists = (list.data || []).find((w) => w.url === URLW)
  if (exists) { console.log("Webhook UTMify já existe:", exists.id, `(${exists.status})`); process.exit(0) }
  const form = new URLSearchParams()
  form.append("url", URLW)
  for (const e of events) form.append("enabled_events[]", e)
  form.append("description", "UTMify — atribuição de vendas")
  const created = await stripe("webhook_endpoints", "POST", form)
  console.log("Webhook UTMify criado:", created.id, `(${created.status}, ${created.enabled_events.length} eventos)`)
} catch (e) { console.error("ERRO:", e.message); process.exit(1) }
