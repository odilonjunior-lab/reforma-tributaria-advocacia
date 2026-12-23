# Reforma Tributária para Escritórios

A practical prototype for Brazilian law firms during the 2026–2033 consumption-tax reform. It is a module shaped to plug into [AdvocaciaOS](https://app.advocaciaos.com.br), plus a clickable demo shell filled only with fictional data.

The module helps a firm organize three operational questions: what fee to quote with CBS and IBS charged on top (`por fora`), what a fee agreement should say about tax, and which transition deadlines apply. It does not replace the free OAB/SP simulator, an accountant, or a legal opinion.

## The problem

Constitutional Amendment 132/2023 creates two consumption taxes, IBS (states and municipalities) and CBS (the federal government), and sets a transition in ADCT articles 125 to 129. Complementary Law 214/2025 supplies the rules, including a 30% rate reduction for lawyers (article 127) when the requirements are met.

For a law firm the awkward years are concrete:

- **2026** is a test year. CBS at 0.9% and IBS at 0.1% are shown on the invoice. Collection is waived when accessory obligations are met. The test does not apply to Simples Nacional.
- **1 January 2027** is the real turn. CBS starts to be collected, and PIS/Cofins end (ADCT article 126). The 2027 CBS reference rate is still not fixed by the Senate.
- **2027–2028.** CBS is the reference rate minus 0.1 percentage point (Complementary Law 214/2025, article 347). IBS stays at the 0.1% test rate.
- **2029–2032.** ISS and ICMS step down to 90%, 80%, 70% and 60%. IBS rises in the same proportion.
- **2033.** ISS and ICMS are gone.

Law firms feel this in fees and contracts more than in a generic tax calculator. Payroll does not generate an IBS/CBS credit (Complementary Law 214/2025, article 6). Highlighting the new tax on an invoice does not, by itself, let a private fee agreement be increased. The statutory rebalancing in articles 373 to 377 is for administrative contracts. Many fee agreements say “all taxes included” and will carry that sentence across the transition.

The OAB/SP already publishes a free regime simulator. This prototype does not try to compete with it. It is an office toolkit: price, clause, deadlines, and a citation next to every figure.

## Features

The interface is in Brazilian Portuguese.

1. **Five-minute diagnostic.** Profile, client mix (individuals, companies, public administration), the article 127 checklist, and the deadlines that apply to that profile.
2. **Fee calculator, 2026–2033.** Desired net fee, or a closed contract that cannot grow. CBS/IBS on top. Client types: individual, company on the real profit regime, company on presumed profit, Simples (plain or hybrid), and public administration. The client’s credit position is separate from the rate the firm remits.
3. **Fee-agreement templates and a reviewer.** Monthly, success-fee, and long-term models. The reviewer flags a missing tax clause, “taxes included” wording, article 373–377 used in a private contract, and statements that treat unsettled questions (court-awarded fees, expense reimbursement) as settled.
4. **Transition calendar with in-app alerts.** No email, no WhatsApp, no paid service. Alerts can be marked read in the browser.
5. **Legal basis on every rule.** Links go to the official text or to the public source used for a provisional figure. Rates and deadlines live in `src/data/parametros.ts` and can be edited on the Parâmetros screen. Edits stay in the browser. The CBS 2027 rate is marked provisional.

The demo shell (Painel, Clientes, Processos, Prazos, Propostas) is a fictional AdvocaciaOS. The firm is Almeida & Costa Advogados. Clients, case numbers, and documents are invented.

## Screenshots

The shell, with fictional matters and the module entry points:

![Demo home: fictional firm and module entry points](docs/screenshots/01-painel.png)

Diagnostic result for the fictional firm:

![Diagnostic summary with the article 127 reading and next deadlines](docs/screenshots/06-diagnostico.png)

Fee calculator for a fictional corporate client. The 2027 CBS column is marked provisional:

![Year-by-year fee table from 2026 to 2033](docs/screenshots/04-honorarios.png)

Contract reviewer on a deliberately bad clause:

![Reviewer flags on a sample fee clause](docs/screenshots/07-contratos.png)

Transition calendar:

![Transition calendar with in-app alerts](docs/screenshots/08-calendario.png)

Editable parameters. The CBS reference shows as provisional:

![Parameter screen with the provisional CBS rate](docs/screenshots/05-parametros.png)

A proposal saved through the mock adapter:

![Saved fee proposals in the demo shell](docs/screenshots/09-propostas.png)

## Início rápido (português)

Requisitos: Node.js 22. Não é preciso Java.

```bash
git clone https://github.com/odilonjunior-lab/reforma-tributaria-advocacia.git
cd reforma-tributaria-advocacia
npm install
npm test
npm run dev
```

Abra `http://127.0.0.1:5173/`. O motor de CBS, IBS e Imposto Seletivo fica em `src/motor` e roda no mesmo `npm test`. A saída esperada termina com todos os testes passando, inclusive os 262 itens do gabarito da Receita Federal. Detalhe e divergências: [docs/DIVERGENCIAS.md](docs/DIVERGENCIAS.md).

## How to run

Requirements: Node.js 22 (this tree was checked on 22.23.5). Java is not required.

```bash
git clone https://github.com/odilonjunior-lab/reforma-tributaria-advocacia.git
cd reforma-tributaria-advocacia
npm install
npm test
npm run dev
```

Open `http://127.0.0.1:5173/`. One command after install is `npm run dev` (also available as `npm start`).

`npm test` runs Vitest: the fee calculator, the diagnostic, the reviewer, the calendar, the adapter guard, and the CBS/IBS/IS engine. A clean run finishes with every test passing and no failed files. The engine file `src/motor/receita.test.ts` includes one test that compares 262 Receita regression items field by field, one test for the six government-purchase scenarios, and the worked example from the Receita docs (rice, beer with the selective tax, education). `npm run build` typechecks and writes a static site to `dist/`.

## Tax engine

`src/motor` is a framework-free TypeScript calculator for CBS, IBS and, when the item carries a rate, the selective tax (Imposto Seletivo). The fee screen calls `destacarDocumento` so the invoice amounts use the same rounding as the Receita Federal calculator: exact arithmetic, half-even, four decimal places on the rate and two on the money. Rates and treatments live in `src/motor/dados/tabelas.json` and can be edited there.

The tables, expressions and fixtures are taken from [ReceitaFederal/calculadora-rtc-regime-regular](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular) at commit `0d4b073da96db8d015e50736d1552bbc7623224e` (release 1.7.3). That project is MIT; the notice is in `src/motor/dados/NOTICE.md`. The engine itself is TypeScript. Nothing here starts a JVM, and nothing is deployed.

`api/calcular.ts` is an optional Vercel-style handler. It is not deployed by this repository. `calcularOperacao` and `calcularHttp` are pure functions. They do not call AdvocaciaOS and they do not read a token.

Where the office toolkit and the Receita calculator disagree on purpose, the case is written in [docs/DIVERGENCIAS.md](docs/DIVERGENCIAS.md): the prose calculation memory, the NCM link catalog, nominal rates supplied for 2026, the 2027–2033 IBS split used on the fee screen, and the fuel/mono treatments the Receita code itself still rejects.

Local development uses the site root (`/`). The GitHub Pages build sets:

```bash
VITE_BASE_PATH=/reforma-tributaria-advocacia/ npm run build
```

Routes use a hash (`/#/reforma/honorarios`), so the static host does not need a rewrite for deep links.

### GitHub Pages

`.github/workflows/pages.yml` runs the tests, builds with that base path, and deploys with the official GitHub Pages actions. The intended address is:

https://odilonjunior-lab.github.io/reforma-tributaria-advocacia/

The repository setting **Pages → Build and deployment → Source: GitHub Actions** has to be on. The workflow requests `pages: write` and `id-token: write`.

## Legal-basis approach

Numbers are not hard-coded inside the calculator. `calcularHonorarios` reads `Parametros`. The default object is `src/data/parametros.ts`, version `2026-12-05`. Each figure has a status:

| Status | Meaning |
| --- | --- |
| Vigente | Rule used as stated in the cited norm |
| Provisória | CBS 2027 reference, still waiting on the Senate |
| Estimativa | Not a statutory rate. The full IBS rate is the 27.91% dual-VAT estimate minus the CBS reference |
| Projeção | 2029–2033 CBS reuses the 2027 reference until a later rate is published |
| Em discussão | Court-awarded fees and expense reimbursement. They are not calculated |
| Dado local | Municipal ISS, which the user replaces |
| Interpretação | Switches for whether the 30% reduction stacks on the test rates |

The formula for 2027 and 2028 is: reference rate minus 0.1 percentage point, then, if article 127 applies, 30% off that rate. The cut applies to the rate, not the base. A newspaper example from 24 November 2026 (R$ 30,000, 11.3% × 70%, no article 347, no ISS) is reproduced in `hipoteseValorUai` as a cross-check only. The product calculator does not use that shortcut.

The 30% reduction is off by default on the 2026 test rates and on the 0.1% IBS of 2027–2028. Both switches are on the parameter screen. The research notes do not say the professional reduction stacks on those transitional test rates.

Simples Nacional “puro” does not get a DAS calculation. The tool shows a regular-regime reference column and points to the OAB/SP simulator. Simples “híbrido” prices only the CBS/IBS charged outside the DAS.

## Architecture

```
src/motor         CBS/IBS/IS engine, Receita rate tables, optional HTTP handler
src/domain        fee calculator, diagnostic, reviewer, calendar (pure TypeScript)
src/data          versioned parameters, clause templates, fictional demo records
src/adapters      AdvocaciaOS interface, mock, and a production adapter that throws
src/module        public exports a host application can import
src/pages         Portuguese UI
src/shell         demo frame around the module
api/calcular.ts   optional serverless entry, not deployed
```

The integration reference, not called from anywhere, is:

- Base URL: `https://app.advocaciaos.com.br/api/agentes/v1`
- Auth header: `Authorization: Bearer <token kept outside the repo>`
- `GET /estado`
- `GET /prazos`
- `POST /propostas`

`createProductionAdapter()` throws. `createMockAdvocaciaOS()` is what the demo uses. A unit test fails the build if any source file calls `fetch` against that host or contains a token-shaped secret. There is no production AdvocaciaOS code in this repository.

## What is provisional or left out

- **CBS for 2027.** TCU Ruling 2.933/2026, 28 October 2026, calculated 11.3468% (reported as 11.3%). The Senate deadline is 15 December 2026, with room until 22 December. If no resolution is published, the TCU figure stands. Update `cbsReferencia2027` when the number is official. The screen will keep the “provisória” badge until that status is changed.
- **Full IBS rate.** Stored default is 16.5632%, the arithmetic difference between the CGIBS Resolution 14/2026 dual-VAT estimate of 27.91% and the TCU CBS reference. A round “about 18.7%” appears in commentary and does not match that subtraction, so it is not the default. The field is editable.
- **2029–2033 CBS** is a projection that reuses the 2027 reference.
- **DAS, IRPJ, CSLL, INSS, and CPP** are not calculated.
- **Sucumbência** (court-awarded fees) and **expense reimbursement** are flagged as unsettled and are excluded from the money.
- **NFS-e dates** depend on the activity and the city. The calendar does not invent a single date.
- **Split payment** from the second half of 2027 is described as gradual, optional, and B2B only. It is not withheld in the math. No mandatory date is stored.
- **A postponement of 2027 to 2028** would require a constitutional amendment. The calendar follows the ADCT until that happens.
- Parameter edits in the admin screen are local to the browser. They do not rewrite `src/data/parametros.ts`.
- No email or messaging alerts, no AI assistant, no live connection to AdvocaciaOS, no NFS-e issuer.

## Disclaimer

This software is a reference tool for organizing fees, contract language, and deadlines. It is not legal advice, a tax opinion, or a substitute for the professional judgment of the lawyer and the accountant responsible for the firm. Rates are editable because the law is still moving. A result with no reviewer warning is not an approval of a contract.

The OAB/SP Tax Simulator for the legal profession remains the place to compare Simples, presumed profit, and real profit in depth: [calculadoras.oabsp.org.br/tributos](https://calculadoras.oabsp.org.br/tributos).

## OAB Provimento 205/2021

Text in the product and in this README is informative. It does not promise a financial result, a court outcome, or a gain in clients. It does not invite the public to hire a lawyer, and it is not written as client advertising. The diagnostic says so on the screen aimed at lawyers who do not practice tax law: orientation of a client is the act of the lawyer who signs it; this tool does not produce solicitation material.

## Built with Grok

This repository was built with Grok.

- **Grok Bot** prepared the research plan dated 5 December 2026. The rates, the deadline table, the article 127 checklist, and the decision not to compete with the OAB/SP simulator come from that plan. Where the plan marked a figure as a hypothesis or an estimate, the code keeps that label.
- **Grok Build cloud agents** implemented the module, the fictional AdvocaciaOS shell, the unit tests, the static build, and the Pages workflow.
- **Grok API** is not called by the running prototype. The contract reviewer is deterministic. There is no model API key, no network call to a language model, and no paid service. A later assistant that would answer only with a citation was intentionally left out of this MVP.

## License

[MIT](LICENSE). Copyright (c) 2026 Odilon de Oliveira Jr.
