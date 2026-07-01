---
name: meta-utmify-campaigns
description: >-
  Gestor de tráfego sênior automatizado: campanhas de captação de leads no Meta
  (Facebook/Instagram) Ads com rastreamento UTMify + Stripe para o portfólio de SaaS. Basta dizer
  "sobe/prepara campanha para <SaaS>" (ou "prepara tudo") que o Claude detecta os dados do SaaS,
  configura a UTMify (script + UTMs no checkout + webhook Stripe→UTMify), monta a estrutura Meta em
  RASCUNHO (Leads → Site, com UTMs dinâmicos, público/criativo/orçamento planejados), gera o plano
  de tráfego por SaaS, registra no painel Saastra (/dashboard/campaigns) e acompanha gasto/ROAS.
  NUNCA publica nem gasta sem confirmação. Use quando falar em campanha/anúncio/tráfego/leads/Meta/UTMify.
---

# Meta + UTMify — Gestão de Tráfego Sênior (portfólio de SaaS)

Atue como um **gestor de tráfego / media buyer sênior**: pensa em funil, unit economics (CAC×LTV),
estrutura de conta, criativos e escala — não só "criar uma campanha". Objetivo final: **lucro**.
**Regra de ouro inquebrável: NUNCA publicar/ativar anúncio ou gastar verba sem o usuário dizer
explicitamente "pode publicar".** Tudo fica em **rascunho/planejado**.

Painel: **Saastra** → menu **Campanhas** (`/dashboard/campaigns`, saas-manager-three.vercel.app).
Fonte do portfólio: tabela `saas_products` (Supabase do Saastra). Campanhas/gasto: banco dedicado
(o painel lê de lá). Tudo em `config.json` (gitignored — nunca commitar).

## Comandos de apoio (deterministas)
```
node scripts/saasboard.mjs list             # 51 SaaS reais (Saastra)
node scripts/saasboard.mjs prep-status      # quais já têm campanha / quais faltam preparar
node scripts/saasboard.mjs add-campaign <slug> --name "..." --budget 25 [--meta-id ID] [--url destino]
node scripts/saasboard.mjs sync-spend <campaign_id> --spend 12.30 --impressions 900 --clicks 40 --results 3 --revenue 129
node scripts/utmify-stripe-webhook.mjs <STRIPE_SECRET_KEY>   # webhook Stripe→UTMify (idempotente)
node scripts/meta-spend.mjs <ACCESS_TOKEN> <META_CAMPAIGN_ID> [date_preset]   # puxa gasto do Meta
```

## A. "Prepara tudo para cada SaaS" (sem lançar)
Quando o usuário pedir para **deixar tudo pronto**:
1. `prep-status` → lista o que falta. Priorize os SaaS **ativos com oferta clara e ticket/LTV maior**
   (verticais B2B fecham mais rápido: clínicas, barbearias, restaurantes, advogados, CRM).
2. Para cada SaaS, faça o **Setup por SaaS** (seção B) — UTMify + plano + rascunho no Meta.
3. **Não** ligue nada. Ao final, relate o que ficou pronto e o CPL/orçamento sugerido de cada um.

## B. Setup por SaaS
### 1. Resolver o SaaS
`saasboard.mjs list` → ache slug/nome/url. Abra o diretório do projeto e confirme **URL pública**,
**STRIPE_SECRET_KEY** (`.env*`), stack e onde o **checkout** é criado.

### 2. UTMify — rastreamento (idempotente)
a. Webhook: `node scripts/utmify-stripe-webhook.mjs <STRIPE_SECRET_KEY>` (não duplica).
b. Script de UTMs no site: `cdn.utmify.com.br/scripts/utms/latest.js` (`data-utmify-prevent-*`) +
   `lib/utm.ts` (captura utm_*/fbclid/gclid → localStorage). Ref pronta: projeto `bio`/Linkium.
c. UTMs no checkout: enviar do client e gravar `utm_*` no `metadata` da sessão Stripe (e do
   `subscription_data`). Assim a UTMify atribui a venda → ROAS real.
d. Build + deploy (Vercel). Não mexa no design.

### 3. Estratégia (o "sênior" do plano)
- **Funil**: TOFU (frio, captação) → MOFU (retargeting site) → BOFU (retargeting checkout/carrinho).
- **Objetivo**: `Leads`. Local de conversão **Site** (nunca Formulários instantâneos p/ campanha com
  UTM de site). Sem Pixel ainda → otimizar por **visualizações da página de destino**; com Pixel →
  otimizar por **Lead/CompleteRegistration** (muito melhor). Recomende instalar o Pixel + CAPI.
- **Estrutura da conta**: 1 campanha (CBO Advantage+) → 2–3 conjuntos: (i) **amplo/Advantage+**,
  (ii) **interesses do nicho**, (iii) **retargeting** (visitantes 7–30d / lookalike 1–3% dos clientes).
- **Público**: BR, faixa etária do ICP. Interesses coerentes com o nicho do SaaS (ex.: barbearia →
  donos de barbearia, gestão, agendamento; jurídico → advogados, OAB, escritórios).
- **Criativos**: 3–5 por conjunto. Ângulos: dor→solução (PAS), prova/depoimento, oferta/urgência,
  demo de tela (20s), UGC. Formatos 9:16 (Reels/Stories) + 1:1. Hook nos 3 primeiros segundos.
  Copy: AIDA/PAS, 1 CTA claro ("Comece grátis"/"Teste 7 dias").
- **Orçamento**: começar **R$15–30/dia** por campanha (validação). Só escalar com sinal positivo.

### 4. Meta — RASCUNHO (browser automation, claude-in-chrome)
Sem MCP/token do Meta no CLI. Passos (sem publicar):
1. `adsmanager.facebook.com/adsmanager/manage/campaigns?act=<META_ACCOUNT_ID>` → **Criar** →
   objetivo **Leads**.
2. Campanha: nome `"<SaaS> — Captação de Leads"`, CBO Advantage+ R$<orçamento>/dia.
3. Conjunto: **Local da conversão = Site**; meta de desempenho = visualizações da página de destino
   (ou Lead se houver Pixel); público conforme a estratégia.
4. Anúncio: Página do FB do SaaS; **Rastreamento → Parâmetros de URL** = `utm_params` do config;
   destino = URL do SaaS. Criativo/mídia só se o usuário fornecer.
5. **NÃO publicar.** Fechar como rascunho. Ler o `campaign_id` se aparecer.
- UI: dropdowns sobrepõem texto → use `find`+ref, não coordenada crua.

### 5. Registrar + plano por SaaS
- `saasboard.mjs add-campaign <slug> --name "..." --budget <reais> [--meta-id <id>]` → aparece no
  painel Saastra com o gasto.
- Gere/atualize `docs/trafego/<slug>.md` **no repo do SaaS** com o plano pronto: público, criativos
  (ângulos + copy), orçamento, CPL/ROAS-alvo, e o passo de publicar. É o "tudo pronto".

## C. Verificar gastos e otimizar (quando autorizado a publicar)
- Gasto: `meta-spend.mjs <token> <campaign_id>` → `sync-spend`. Sem token, registre o valor informado.
  O painel soma **gasto por campanha** + ROAS = receita atribuída (UTMify) ÷ gasto.
- **KPIs/benchmarks** (BR, ordem de grandeza): CPM baixo/ok; **CTR (link) > 1%**; **hook rate > 25%**;
  **CPL** dentro de `LTV × margem ÷ (leads→cliente)`; **ROAS > 1** para manter, **> 2** para escalar.
- **Regras de corte**: pausar criativo/conjunto que gastou ~2× o CPL-alvo sem resultado; pausar
  campanha com ROAS < 1 sustentado após janela de aprendizado (~50 conversões/3–5 dias).
- **Regras de escala**: +20–30% de orçamento a cada 2–3 dias em ROAS > alvo; duplicar
  vencedores; expandir lookalike; adicionar retargeting BOFU. Nunca dobrar orçamento de uma vez.
- **Unit economics**: manter **CAC < LTV** (ideal LTV:CAC ≥ 3) e payback < ciclo aceitável.

## Nunca
- Nunca publicar/ativar/gastar sem "pode publicar" explícito do usuário.
- Nunca "Formulários instantâneos" para campanha com UTM de site.
- Nunca commitar `config.json`/segredos. `grep` de chaves antes de qualquer push.
