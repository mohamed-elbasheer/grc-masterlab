# GRC MasterLab

**The Practical ISO 27001 Implementation & Audit Experience.**

[![Test and deploy](https://github.com/mohamed-elbasheer/grc-masterlab/actions/workflows/deploy.yml/badge.svg)](https://github.com/mohamed-elbasheer/grc-masterlab/actions/workflows/deploy.yml)

**Live application: https://mohamed-elbasheer.github.io/grc-masterlab/**

GRC MasterLab simulates how a company builds, runs, audits and improves an information security management system (ISMS). You work for a fictional Saudi company, Gulf Integrated Services Company (GISC), with 1,200 employees. You can be the Lead Implementer, the Lead Auditor or an executive. All three share the same risks, controls, evidence, incidents and findings, but each has different authority.

![Executive dashboard](assets/images/dashboard.png)

## What you can do

| Area | What it does |
|---|---|
| Executive dashboard | Calculated live from the records. Each figure explains its formula. |
| Lead Implementer | First-day guide, ISMS planning, scope builder with checks, clauses 4 to 10 in 25 sections, 16 policies and procedures, assets, suppliers |
| Lead Auditor | Audit programme and risk coverage, ten-step execution, sampling simulator with six populations, findings register, action verification |
| ISMS records | 30 risks on a configurable 5x5 matrix, all 93 Annex A controls, Statement of Applicability, 40 evidence records, 20 corrective actions with 5 Whys and fishbone |
| Simulators | 15 management conversations, 10 audit disagreements, 15 incidents with decisions, evidence quality evaluator, 20 organizational challenges |
| Workflows | Risk acceptance with approval levels, management review, maturity tracker, certification journey with Stage 1 and Stage 2 simulations based on your own data |
| Saudi context | NCA ECC-2:2024, NCNICC-1:2025, CSCC-1:2019, PDPL, SAMA CSF and Aramco SACS-210, with source, version and who each one applies to |
| Documents | 18 document types from live data. Editable, printable to PDF, Word and CSV export |
| Learning | 22 concepts, 14 comparisons, 83 terms, 204 exam questions with a reason for every option, flashcards, wrong answers notebook, 100 interview questions |

| Risk register | Incident simulator |
|---|---|
| ![Risk register](assets/images/risks.png) | ![Incident simulator](assets/images/incident.png) |

| Statement of Applicability | Audit disagreement |
|---|---|
| ![Statement of Applicability](assets/images/soa.png) | ![Audit disagreement](assets/images/disagreement.png) |

## Rules that make it realistic

- The implementer cannot write findings or approve risk. The auditor cannot change risks or controls. Only the executive approves risk acceptance and closure.
- A residual score cannot be higher than the inherent score, and weak controls cannot lower it much.
- An SoA exclusion with the reason "Not required" is refused.
- An approved risk acceptance does not change the score, and it expires.
- A corrective action closes only after verification with new samples.
- A finding without a real criterion, or with words such as "always" and "very poor", is refused.
- The demo data contains weak points on purpose. Can you find them?

## Run it on your computer

There is nothing to install or build. The browser needs a web server because the app loads JSON files.

```bash
git clone https://github.com/mohamed-elbasheer/grc-masterlab.git
cd grc-masterlab
python3 -m http.server 8000
# open http://localhost:8000
```

## Use it

1. Choose your role at the top right.
2. As Lead Implementer, open **Certification Journey** and see which gates are open.
3. Repair the causes: reasons in the SoA, overdue policies, late actions.
4. As Lead Auditor, draw a sample, write a finding and verify an action.
5. As Executive, decide on risk acceptance.
6. Export a backup in **Settings**.

More in the [user guide](documentation/user-guide.md).

## Technology

HTML, CSS and JavaScript modules, with no framework, no build step and no external requests. Data is stored in the browser (`localStorage`). Charts are SVG. Content is written as plain text in `tools/content` and compiled to JSON by a Python script that also checks all references. See [architecture](documentation/architecture.md) and [data model](documentation/data-model.md).

```text
index.html          page shell
assets/             styles, core scripts (store, metrics, router), images
components/         dialogs, forms, tables, charts
modules/            one file for each page
data/               generated JSON content and demo data
tools/content/      source texts and build.py
tests/e2e.py        end-to-end tests in a real browser
documentation/      architecture, data model, user guide
```

## Tests

```bash
pip install playwright && playwright install chromium
python3 -m http.server 8123 &
python3 tests/e2e.py
```

The tests open every page at desktop and phone size and run the main workflows: role limits, validation, persistence, approvals, verification, sampling, simulators, exams, export, backup and restore.

## Deployment

A push to `main` runs the tests and then publishes to GitHub Pages (`.github/workflows/deploy.yml`). To publish your own copy, fork the repository, open **Settings > Pages** and choose **GitHub Actions** as the source.

## Limits and disclaimer

- This is a training tool. It does not grant, predict or replace ISO certification.
- The company, people, suppliers, incidents and evidence are invented.
- Explanations are written for this project and do not reproduce the ISO standards. Read ISO/IEC 27001:2022 with Amendment 1:2024 and ISO/IEC 27002:2022 for real work.
- Saudi requirements were checked on 26 December 2026. They change. Mappings show overlap and do not prove compliance. This is not legal advice. NCNICC details come from secondary sources, so check the official Arabic text.
- The negotiation check looks for key points in your text. It does not understand meaning, so compare your answer with the strong answer.
- Data stays in one browser. There are no accounts and no shared use. Roles are for learning and are not access control.

## Roadmap

- Arabic interface
- Second company profile, for example a hospital
- Import of risks and assets from CSV
- Timed audit exercise with random evidence

## License

[MIT](LICENSE)
