# FogWindow

[Open the planner](https://aniket-pd.github.io/FogWindow/) · [Data, privacy and limits](https://aniket-pd.github.io/FogWindow/about.html)

A traveller arriving late in winter fog may have just minutes to change trains. For someone waiting for a lift or station assistance, a timetable gap can be misleading. FogWindow calculates the latest useful arrival, tests another 15 minutes of disruption and compares a later train at the same station.

## Try it

1. The example arrives at 07:10 with a 30-minute delay. A departure at 08:05 leaves exactly 20 minutes to change platforms and five minutes to board.
2. Open the fog scenario. Another 15 minutes leaves a 15-minute shortfall. Try that delay, then compare a 09:00 departure.
3. Select assistance. Even with time left, the recommendation changes until staff confirmation. Open the bilingual request card or listen to the plan.
4. Inspect the Cedar decision and Delhi’s winter visibility chart. Request an optional forecast. After the offline indicator appears, disconnect and reload to try a new scenario.

## How AWS fits

- The AWS SDK for JavaScript v3 reads the NOAA Integrated Surface Database from the public Amazon S3 bucket noaa-global-hourly-pds. Eight city summaries cover January, February and December 2024. We group quality-filtered observations by local hour and day and show denominators. The app ships these summaries so the check works offline.
- AWS open-source Cedar evaluates a permit and an explicit forbid in WebAssembly for each primary, stress and alternative calculation. It permits a positive recommendation only with ten extra minutes after the transfer and boarding allowance. Unconfirmed requested assistance vetoes that decision. A policy failure shows an unavailable state. This is a local planning rule and cannot authorize a booking.
- Static hosting uses GitHub Pages. No AWS account, managed authorization service, cloud deployment or passenger database is needed.

The optional Open-Meteo model gives city visibility for the corresponding hour today. It never adjusts train times. The passenger supplies current delays, verified onward departure, transfer duration and any alternative. No timetable, seat availability, route, accessibility or staff confirmation is fetched. The five-minute reserve, ten-minute margin and extra fog delay are transparent planning assumptions. Confirm everything with railway staff.

## Development

Use Node 24, npm, Python 3 and Chrome. Run `npm ci`, `npm test` and `npm start`. Open http://127.0.0.1:4289 and run `npm run browser` in a second terminal. `npm run build` emits the static site into dist. To refresh the historical summaries explicitly, run `npm run data` with internet access and review changes before rebuilding. The application never needs AWS keys.

## Provenance and disclosure

Started on 18 December 2026 IST. A previous, separate project, GharWapsi, explored accessible indoor navigation. FogWindow addresses winter transfer decisions, using new code, policy, illustrations, tests and data processing. No earlier implementation or maps were imported. The general problem of connecting trains in fog was suggested in the [Winter Hacks brief](https://www.wemakedevs.org/aws/winter). OpenAI Codex and ChatGPT assisted planning, implementation, artwork, tests and documentation.

Original materials are MIT licensed. Third-party materials retain their own terms. See [notices](public/about.html) for NOAA, Open-Meteo and Cedar. Build and test dependencies include AWS SDK for JavaScript v3 (Apache 2.0), csv-parse (MIT), Playwright Core (Apache 2.0) and axe-core via @axe-core/playwright (MPL 2.0). Versions are pinned in package-lock.json. No live passenger data, real tickets or railway floor plans are bundled. Automated accessibility checks do not replace testing with disabled travellers.
