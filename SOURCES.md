# Pricing sources

Every price in the game is tagged in the UI as **Disney rate** (published or reported Disney pricing) or **Est.** (modeled from real ranges).

## Tickets (src/data/tickets.ts)
- Disney's 2027 date-based calendar: 1-day lows of $119 (Animal Kingdom) and $129 (EPCOT); Jan-Oct 2027 peaks of $219 MK, $214 EPCOT, $209 DHS, $189 AK; holiday peak $229. Reported by Disney Tourist Blog, Inside the Magic, AllEars and Fox 13 (Apr-Nov 2026).
- A 5-day ticket Aug 23-27, 2027 was reported at $532.87 with tax, used to calibrate multi-day pricing.
- Daily values between those bounds, Park Hopper and Water Park add-ons are modeled.

## Resorts (src/data/resorts.ts)
- Reported 2027 rates: Pop Century ~$315/night in March; Nov-Dec 2027 six-night averages of ~$194 All-Star Movies, ~$258 Pop Century, ~$301 Art of Animation, ~$365 Coronado Springs; BoardWalk Inn ~$925/night in March.
- Disney overnight parking: $15 Value, $20 Moderate, $25 Deluxe per night.
- Other resorts, room tiers and partner-hotel fees are modeled relative to these. Hotel tax modeled at 12.5%.

## Travel (src/data/travel.ts)
- Flights, shuttles, rideshare and rental cars have no official price; fares are modeled by distance, season and airline.

## To do
- Replace modeled values with Disney's full 2027 ticket and resort calendars as data packs.
- Florida resident, Annual Passholder and package discounts.
