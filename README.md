# Breaker Box

List every electrical load, assign it to a circuit and a phase, check amps against the 80% rule, voltage drop, phase balance, and motor/heater inrush, then size the generator and cable hire list.

![Screenshot](apps/breaker-box/docs/screenshot.png)


## This repository

```text
apps/breaker-box/   the app: React + Vite frontend, Rayfin data model (rayfin/), tests, demo walkthrough
shared/         shared package (@x10/shared): data store, sign-in runtime, UI kit, charts
tools/          deploy, seed, SQL and secrets-check scripts
```

Quick start (no Fabric tenant needed, runs in demo mode with sample data):

```bash
npm install
npm run dev
```

## The problem & standard

Temporary event power fails when catering urns, chillers, DJ rigs, and long marquee fairy-light runs are plugged in ad hoc. Breaker Box enforces the 80% continuous breaker rule, 50% intermittent duty, 5% maximum copper voltage drop (`ρ = 0.0225 Ω·mm²/m`), 20% three-phase imbalance, Type-C 5× inrush limits, and 1.25× generator sizing.

## What it looks like

The home centrepiece is an interactive **SVG distribution board**: three coloured busbars (L1, L2, L3) across the top, nine DIN-rail breakers with toggle switches and warm pilot lamps, vertical 80%-limit load meters, voltage-drop needle gauges, and hanging load tags. Dropping a 2.4 kW kettle test onto a near-limit circuit flips the breaker to TRIPPED live. Tools include **Load list**, **Rewire**, **Single-line**, and **Hire list**, plus a full accessible List fallback.

## Prerequisites

- Microsoft Fabric workspace with Fabric Apps workload on a capacity
- Edit permission on the workspace
- Node.js 20+

## Run locally

```bash
# At repo root
npm install

# In apps/breaker-box (demo mode with deterministic seed and persona switcher)
npm run dev

# Connected to Fabric
npm run dev:fabric
```

## Deploy

```bash
npx rayfin up --workspace-id <workspace-id>
```

## Seed

```bash
npm run seed:fabric -- --admin-email you@org.com
```

## How it works

| Entity | Purpose | Row security |
| --- | --- | --- |
| `PowerPlan` | Supply volts, phases, amps/phase | Read all authenticated; write `ownerSub` |
| `Circuit` | Phase, breaker rating, cable mm² & length | Read all authenticated; write `ownerSub` |
| `Load` | Vendor equipment watts, pf, duty, inrush | Read all authenticated; create `addedBySub`; update/delete `addedBySub` or `ownerSub` |

## Known limits

- Single power plan per workspace in demo mode.
- Calculations are planning aids; licensed electrician sign-off is required on site.

## Later

- Three-phase 400 V direct motor loads and RCD earth-leakage budgeting.

## Gallery

**Title:** 12 Days of Fabric Apps: Day 5.10 – Breaker Box

**Blurb:** Don't let the caterer's urn trip the marquee at 20:50. Breaker Box puts an interactive three-phase distribution board on Microsoft Fabric Apps: map every vendor load to a circuit, test the 80% continuous rule with a live Kettle test, catch 5% voltage-drop cable runs, rebalance L1–L3 in three greedy moves, and generate a printable single-line diagram and hire list. Built by Datachain Consulting for AI at Work.

**Tags:** `Partner | 12 Days of Fabric Apps`

## License

MIT. See [LICENSE](LICENSE).
