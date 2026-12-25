<div align="center">

<img src="docs/marca/logo.svg" alt="Logo: Meta + UTMify Campaigns" width="120" />

# Meta + UTMify Campaigns: skill de gestão de tráfego

**Prepara campanhas de captação no Meta Ads, com rastreamento de ponta a ponta, sempre em rascunho.**

Skill do Claude Code que atua como gestor de tráfego de um portfólio de SaaS: configura a UTMify e os UTMs do checkout da Stripe, monta a estrutura no Meta e acompanha gasto e ROAS no painel Saastra.

🔗 **Playbook:** [SKILL.md](SKILL.md) · **Painel Saastra:** [manager.sysresearch.com.br](https://manager.sysresearch.com.br)

> 🤝 **Vai continuar o projeto (você ou outro agente/dev)?** **Regra de ouro:** nunca publica anúncio nem gasta verba sem confirmação explícita. O `config.json`, com os tokens, não é versionado.

<br/>

![Claude Code](https://img.shields.io/badge/Claude_Code-D97757?style=for-the-badge&logo=anthropic&logoColor=white)
![Meta Ads](https://img.shields.io/badge/Meta_Ads-0467DF?style=for-the-badge&logo=meta&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-635BFF?style=for-the-badge&logo=stripe&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)

</div>

---

## 📑 Sumário

1. [O que é](#-o-que-é)
2. [É um SaaS ou Micro-SaaS?](#-é-um-saas-ou-micro-saas)
3. [Visão geral em números](#-visão-geral-em-números)
4. [O que ela faz](#-o-que-ela-faz)
5. [Estrutura](#-estrutura)
6. [Configuração](#-configuração)
7. [Comandos](#-comandos)
8. [Perguntas frequentes](#-perguntas-frequentes)
9. [Licença](#-licença)

---

## 🎯 O que é

Skill do Claude Code que prepara campanhas de captação de leads no Meta Ads para um portfólio de SaaS, sempre em rascunho, com rastreamento UTMify e Stripe, plano de tráfego e acompanhamento de gasto e ROAS.

---

## 🏷 É um SaaS ou Micro-SaaS?

Ferramenta interna para divulgar os SaaS do portfólio. Não é um serviço.

---

## 📊 Visão geral em números

| Item | Quantidade |
|---|---|
| Arquivos no repositório | 7 |
| Linhas de código | 148 |
| Linguagens principais | JavaScript (módulos) |

Contagem de 25/12/2026, sem dependências nem arquivos gerados pela instalação.

---

## 📌 O que ela faz

Diga **"prepara/sobe campanha para \<SaaS\>"** (ou "prepara tudo") e o Claude:
1. Detecta os dados do SaaS (URL, Stripe, stack, checkout).
2. Configura a **UTMify**: script de captura de UTMs no site + UTMs no `metadata` do checkout Stripe
   + **webhook Stripe→UTMify** (idempotente).
3. Monta a estrutura no **Meta em rascunho** (Leads → Site, UTMs dinâmicos, público/criativo/orçamento
   planejados) via automação de navegador. **Não publica.**
4. Gera o **plano de tráfego por SaaS** e registra no painel Saastra.
5. Acompanha **gasto e ROAS** por campanha.

---

## 🧠 Estrutura

```
SKILL.md                     # o playbook (estratégia sênior: funil, KPIs, escala/corte, unit economics)
config.json                  # SEGREDOS — não versionado (veja config.example.json)
scripts/
  saasboard.mjs              # ponte c/ o portfólio (saas_products) + banco de campanhas
  utmify-stripe-webhook.mjs  # registra o webhook Stripe→UTMify (idempotente)
  meta-spend.mjs             # puxa gasto/insights via Meta Graph API
```

---

## 🔑 Configuração

Copie `config.example.json` para `config.json` e preencha:
- Token da UTMify + id da integração + URL do webhook.
- `products_supabase`: Supabase do painel (tabela `saas_products`), só leitura.
- `campaigns_supabase`: Supabase do banco de campanhas (o painel lê de lá).
- `meta.default_account_id`: sua conta de anúncios (`act_...`).

`config.json` está no `.gitignore`, **nunca** commite segredos.

---

## ⌨ Comandos

```
node scripts/saasboard.mjs list            # portfólio
node scripts/saasboard.mjs prep-status     # o que falta preparar
node scripts/saasboard.mjs add-campaign <slug> --budget 25
node scripts/saasboard.mjs sync-spend <campaign_id> --spend 12.30 --results 3 --revenue 129
node scripts/utmify-stripe-webhook.mjs <STRIPE_SECRET_KEY>
node scripts/meta-spend.mjs <ACCESS_TOKEN> <CAMPAIGN_ID>
```

---

## ❓ Perguntas frequentes

**Ela pode gastar meu dinheiro sozinha?**
A regra da skill é deixar tudo em rascunho e pedir confirmação. Mantenha também um limite de gasto na conta de anúncios.

**Mexe na Stripe?**
Registra um webhook para a UTMify. Com chave LIVE, isso vale na conta real.

---

## 📄 Licença

Software proprietário. Todos os direitos reservados. Uso restrito ao titular do repositório e a quem ele autorizar.

---

<div align="center">

Feito por [Estevam Souza](https://www.estevamsouza.com.br)

</div>
