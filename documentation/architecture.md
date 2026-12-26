# Architecture

GRC MasterLab is a static single-page application. GitHub Pages serves files only, and everything runs in the browser.

## Layers

| Layer | Files | Job |
|---|---|---|
| Content | `tools/content/*` to `data/*.json` | Texts and demo data. `build.py` compiles them and stops if a reference or minimum number is wrong. |
| State | `assets/js/store.js` | Loads content, creates the demo state, saves to `localStorage`, backup, restore, role permissions, activity history |
| Calculation | `assets/js/metrics.js` | Every figure for dashboards, reports, gates and simulations |
| Components | `components/ui.js`, `components/charts.js` | Dialogs, schema forms, tables with search, filter, sort and export, SVG charts |
| Pages | `modules/*.js` | One module for each page. Exports `render(element, args)`. Loaded when needed. |
| Shell | `assets/js/app.js` | Hash router, navigation, global search, role switch |

## How a change travels

1. A page calls `guard(permission)`. If the role may not do it, the user sees who can.
2. A form checks the values. Rules are in the module that owns the record.
3. The module changes `S` and calls `commit(what, record)`.
4. `commit` writes the history, measures the daily trend point, saves and tells the shell to draw the page again.

There is no second copy of any figure, so a dashboard and a report cannot differ.

## Decisions

- **No framework and no build step.** The project stays readable, works offline after loading and has no dependency to patch.
- **Own SVG charts.** No request to other servers. Each chart has a table view.
- **Dates relative to today.** Demo data uses values such as `D+14`, so due dates stay realistic. They become fixed dates when the demo data is loaded.
- **One JSON state in `localStorage`.** It is about 200 KB. A backup is one readable file.

## Security

- All user text is escaped before it is shown. Edited documents are reduced to plain formatting tags when saved and when shown.
- CSV export protects against formulas in cells.
- The app sends no data. An evidence file is not stored: only name, size and SHA-256 hash.
- Role limits support learning. They run in the browser and are not a security control.

## Add a page

1. Create `modules/name.js` with `export function render(el, args)`.
2. Add it to `NAV` and an icon to `I` in `assets/js/app.js`.
3. Add the route to `tests/e2e.py`.
