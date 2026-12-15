# PPI AutoDoctor: design (step 1: used-car value)

## Intent
Add a second tool to the EV map app: a free, no-typing tool that tells Cambodian car owners a fair price. The long-term aim is three tools under one "PPI SmartLife Hub" (EV ChargeRadar, AutoDoctor, MediGuide). This doc covers AutoDoctor and its first step only. Source: the two PPI build guides (.docx), adapted to this repo.

## Goals
- Used-car value tab: tap a car, a year range and a condition, and get a fair Cambodia market range plus an indicative PPI motor insurance price. No AI call.
- Lay the base for the repair check (photo and voice) in step 2.

## Non-goals (for now)
- Repair check, photo and voice, nearest garages, the 10% QR pass (steps 2 and 3).
- MediGuide.
- Khmer text-to-speech.
- Lead capture.

## Anti-goals
- Never show a price that has no source row, unless it is clearly labeled as an AI estimate (step 2).
- Never touch live PPI client, policy or claim data. Use public benchmark JSON only.

## Approaches
- A: the table decides, AI only reads the input. Safe, but fails when there is no match.
- B: AI estimates with the table as a hint (the guide's way). Fast, but the prices are guesses.
- C: hybrid, table first, AI estimate labeled as such when there is no match. **Chosen.**

For step 1 there is no AI at all, so the used-car value tab is pure table lookup.

## Decisions
- Stay on the existing stack: Express and React. No FastAPI or Nuxt. Gemini (step 2) is called from Express only, key server-side.
- Server: new module `server/src/modules/autodoctor/` (route, controller, service), mounted in `routes.js`. Endpoint `GET /api/autodoctor/car-value?model=&year=&condition=`.
- Data: `server/data/cambodia_used_car_values.json`, marked as **placeholder** until PPI supplies real figures.
- Insurance estimate: `max(350, round(avg * 0.0135))`, taken from the guide, flagged as indicative.
- Client: add react-router. `/` is the existing map and `/autodoctor` is the new page. The navbar gets a link between tools.
- Design: keep this repo's tokens and the "no white text" rule. The guide's `#0B4F4A` palette is not used.
- English only in step 1. A EN/KH toggle comes later, with the Khmer strings kept in one dictionary.

## Left to the builder
Exact pill lists, response shape, and handling of "Other car" (show a "no benchmark yet" message).
