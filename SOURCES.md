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
- Flights are priced one way. Cabin multipliers follow typical domestic leisure-route spreads: Basic about 0.8x Main, extra legroom about 1.4x, First about 3.4x (First includes 2 checked bags). Ultra-low-cost carriers charge for carry-ons and have no First class.

## Tickets rules
- Multi-day tickets must be used within a window from the first day: 2-day 4 days, 3-day 5, 4-day 7, 5-day 8, 6-day 9, 7-day 10, 8-day 11, 9-day 12, 10-day 14.
- Park Hopper lets guests visit more than one park per day, with no time restriction.

## To do
- Replace modeled values with Disney's full 2027 ticket and resort calendars as data packs.
- Florida resident, Annual Passholder and package discounts.

## Universal Orlando (src/data/universal.ts)
- Tickets (2026-27 date-based, via Universal and authorized resellers): 1-day 1-park base from about $119-$142; 1-day park-to-park from about $180-$191; 1-day Epic Universe from about $139-$157; 3-day base about $386 with tax; 3-day park-to-park about $415 with tax; 5-day park-to-park about $432 with tax. 1- and 2-day tickets don't include Epic Universe; 3+ day tickets do. Volcano Bay 1-day from about $71 (Florida resident price). Daily values are modeled by season.
- Express Pass (2026): Studios $110-$230 a day, Islands $120-$240, Epic Universe $190-$360. Express Unlimited isn't sold for Epic. Hard Rock, Portofino Bay and Royal Pacific include Express Unlimited at Studios and Islands.
- Hotels: starting rates reported for 2025-26: Endless Summer about $90-$100, Aventura/Cabana Bay about $109-$135, Stella Nova/Terra Luna about $110-$135, Sapphire Falls from about $222, Royal Pacific about $337, Hard Rock about $386, Portofino Bay about $393, Helios Grand up to about $499. Parking fees are estimates.

## Florida residents and annual passes (src/data/passes.ts)
- Disney Florida resident tickets (2026): Discover Disney 3-day $235 / 4-day $255 (Jan-May); Summer ticket 2-day $219 / 3-day $239 / 4-day $259 (May-Oct), Park Hopper Plus $53 more. Itinera uses $219/$239/$259 outside holiday weeks for 2027.
- Disney Florida resident rooms (2026): up to 35% off for 4+ nights, 30% for shorter stays. Itinera uses 30%/25% at Disney-owned resorts, not in peak or holiday weeks.
- Disney annual passes (Oct 6, 2026): Incredi-Pass $1,749, Sorcerer $1,139, Pirate $909, Pixie Dust $499 (the last three Florida residents only; Sorcerer also DVC). Blockouts simplified. Passholder room discount modeled at 20%.
- Universal Florida resident deals (2026): Special 3-Day ticket $255 including Epic; 3-day park-to-park + Epic $285; 2-Park Unlimited Days park-to-park $199; $25 off a 1-day Epic ticket; up to 35% off hotels (Itinera uses 30%, not holiday weeks).
- Universal annual passes: renamed in Dec 2026 (Premier→Platinum, Preferred→Gold, Power→Silver, Seasonal→Bronze). Florida passes from $329.99; passes with Epic from $449.99. Pre-rename 2-park prices: Seasonal $424.99, Power $474.99, Preferred $629.99. Platinum price and Epic add-on prices for higher tiers are estimates. Room discounts are estimates.
