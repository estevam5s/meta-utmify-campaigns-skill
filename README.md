# meta-utmify-campaigns — Skill de Gestão de Tráfego (Claude Code)

Skill do Claude Code que atua como **gestor de tráfego sênior** para um portfólio de SaaS:
monta campanhas de **captação de leads no Meta** (Facebook/Instagram) com **rastreamento UTMify +
Stripe** de ponta a ponta, integrado ao painel **Saastra** (`/dashboard/campaigns`).

> **Regra de ouro:** nunca publica anúncio nem gasta verba sem confirmação explícita. Tudo fica em
> **rascunho/planejado**.

## O que ela faz
Diga **"prepara/sobe campanha para \<SaaS\>"** (ou "prepara tudo") e o Claude:
1. Detecta os dados do SaaS (URL, Stripe, stack, checkout).
2. Configura a **UTMify**: script de captura de UTMs no site + UTMs no `metadata` do checkout Stripe
   + **webhook Stripe→UTMify** (idempotente).
3. Monta a estrutura no **Meta em rascunho** (Leads → Site, UTMs dinâmicos, público/criativo/orçamento
   planejados) via automação de navegador. **Não publica.**
4. Gera o **plano de tráfego por SaaS** e registra no painel Saastra.
5. Acompanha **gasto e ROAS** por campanha.

## Estrutura
```
SKILL.md                     # o playbook (estratégia sênior: funil, KPIs, escala/corte, unit economics)
config.json                  # SEGREDOS — não versionado (veja config.example.json)
scripts/
  saasboard.mjs              # ponte c/ o portfólio (saas_products) + banco de campanhas
  utmify-stripe-webhook.mjs  # registra o webhook Stripe→UTMify (idempotente)
  meta-spend.mjs             # puxa gasto/insights via Meta Graph API
```

## Configuração
Copie `config.example.json` para `config.json` e preencha:
- Token da UTMify + id da integração + URL do webhook.
- `products_supabase`: Supabase do painel (tabela `saas_products`) — só leitura.
- `campaigns_supabase`: Supabase do banco de campanhas (o painel lê de lá).
- `meta.default_account_id`: sua conta de anúncios (`act_...`).

`config.json` está no `.gitignore` — **nunca** commite segredos.

## Comandos
```
node scripts/saasboard.mjs list            # portfólio
node scripts/saasboard.mjs prep-status     # o que falta preparar
node scripts/saasboard.mjs add-campaign <slug> --budget 25
node scripts/saasboard.mjs sync-spend <campaign_id> --spend 12.30 --results 3 --revenue 129
node scripts/utmify-stripe-webhook.mjs <STRIPE_SECRET_KEY>
node scripts/meta-spend.mjs <ACCESS_TOKEN> <CAMPAIGN_ID>
```
