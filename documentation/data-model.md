# Data model

```text
Asset ---< Risk >--- Control ---< Evidence
  |          |          |
  |          +---< Acceptance
  |          |
  +---< Incident >------+
             |
          Finding ---- Action ---- Verification ---- Closure approval
             |
           Audit
```

| Record | ID | Main fields | Links |
|---|---|---|---|
| Risk | `R-01` | L, I, eff, rL, rI, treatment, owner, due, status | assets, controls |
| Control | `8.5` | applicable, status, justification, details, owner, comments | policies |
| Evidence | `EV-01` | type, collected, review, conf, status, proves, q | clause, control, risk |
| Finding | `F-01` | requirement, evidence, gap, cls, rationale, impact, deadline | audit, control, action |
| Action | `CA-01` | correction, root, corrective, whys, deadline, effectiveness | finding |
| Verification | in action | cause, fit, proof, retest, effective, decision | |
| Audit | `AU-01` | scope, objective, criteria, team, work papers, conclusion | findings |
| Acceptance | `RA-01` | alternatives, justification, authority, conditions, expiry | risk |
| Incident | `INC-01` | severity, date, status | assets, risks, controls, finding |

## Calculated values

- Inherent score = L x I. Residual score = rL x rI.
- Levels and appetite come from Settings. Defaults: critical 15, high 10, medium 5, appetite 9.
- Control implementation = average over applicable controls. Implemented 1, Partially Implemented and Under Review 0.5, others 0.
- ISMS progress = 35% clauses, 45% controls, 20% journey gates. An internal weighting, not an ISO measure.
- Evidence validity = Expired after the review date, Due soon in the last 30 days.
- Acceptance status becomes Expired after the expiry date.

`q` holds seven expert ratings from 0 to 3: relevance, reliability, completeness, authenticity, timeliness, traceability, consistency.

## Change the content

Edit the files in `tools/content`, then run `python3 tools/content/build.py`. Fields are separated by `|`. Lists use `;`. A column name ending in `*` is a list.
