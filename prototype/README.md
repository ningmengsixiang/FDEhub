# FDEhub HTML Prototype · Brand System Update

## Pages
- `index.html` — Home
- `knowledge.html` — Knowledge listing
- `knowledge-fde-fundamentals.html` — Knowledge article detail
- `playbooks.html` — Engineering playbooks listing
- `playbook-agent-production.html` — Playbook detail
- `cases.html` — Case studies listing
- `case-enterprise-agent.html` — Case study detail (clearly labeled demonstration)
- `resources.html` — Resources listing
- `resource-delivery-checklist.html` — Resource detail
- `consulting.html` — Consulting overview
- `consulting-request.html` — Consultation request form
- `community.html` — Community and contribution
- `about.html` — About FDEhub
- `brand-system.html` — Brand visual system and M3 token reference

## Run locally
From repository root:
```bash
python3 -m http.server 4173 --directory prototype
```
Then visit http://localhost:4173 .

## Design system
- Google Material Design 3 is the only design system.
- Official `@material/web` components are used where available.
- The FDEhub logo uses extracted original brand artwork in transparent WebP artwork with a monochrome reverse treatment for dark surfaces.
- Brand source orange: `#F79515`; primary button label is dark for contrast.
- No custom UI component library or alternative component framework is included.

## Prototype limits
This is a static front-end prototype. Search and filters run locally against demo content; the consultation form validates and displays a demo state only. No information is transmitted or stored. Case content is explicitly labeled as simulated/reference analysis.
