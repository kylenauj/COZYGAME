# Villagers: why they got stuck, and how they move now

December 2026. Measured with `tools/tests/walkers.js`: a fixed village (77 pieces: cottages, a market, a library, a wood, a farm, a shore and a zen garden, joined by painted paths), eight villagers, five minutes of game time from morning to dusk, sampled twice a second.

## Before and after

| | Before | After |
|---|---|---|
| Walking time spent stuck (moved under 0.25 units in 3 s) | **31.9%** | **0%** |
| Seconds spent standing inside a model | 51 (47 on the library's pad) | 0.5 (brushing a fence) |
| Errands abandoned without arriving | not tracked (no errands existed) | 7, against 61 arrivals |

## Why they got stuck

The old walker had no route at all. Each frame it aimed straight at its target and, when blocked, fanned out sideways to find a gap. A stuck counter only moved when every direction was blocked, so a walker sliding back and forth along a wall never counted as stuck.

Breakdown of the 745 stuck seconds:

| Cause | Share | What happened |
|---|---|---|
| Doorsteps | 51% | The door faced away, or sat in a nook between houses. Aiming straight at it can't get round a building. |
| Road waypoints inside buildings | 28% | Roads were followed cell by cell, and a house placed over a road left a waypoint inside the house. |
| Targets nobody could stand on | 13% | The random destination was inside a building or on ground too steep to walk. |
| Each other | 3% | Walkers treated each other as walls, so two meeting head on held each other up. |
| Other | 5% | |

They also moved without reason. Destinations were random: 45% a gathering spot, 30% a field, the rest a random building or door.

## How they move now

Three layers, each small enough to read on its own. All of it lives in `index.html` under "Villagers, v3".

**1. Where can I walk (`NAV`, `navRebuild`).** The island is a grid of half-unit cells.
- A cell is walkable if it is dry, gentle (slope under 1.1) and not inside anything solid.
- What counts as solid is measured from each model: the parts below head height (walls, trunks, rims, posts), not leaves or eaves overhead. Flowers and other tiny things block nothing. A few buildings keep a hand-measured box (the library's whole pad, for example).
- Painted paths cost 1, grass 2 and fields 2.6. Cells next to a wall cost 0.8 extra, so people keep to roads and don't scrape along buildings.
- The grid rebuilds only when buildings or the ground change.

**2. How do I get there (`navRoute`, `navLine`).**
- A* over the grid with 8 neighbours. It never squeezes diagonally between two solid corners.
- The route is then straightened wherever a straight line stays walkable. The line check visits every cell the line crosses, so a straight walk can't clip a corner. When both ends are on a road, the straight line must stay on the road too, so it never cuts across your paths' corners.
- Every target is moved to the nearest cell someone can stand on before the route is planned, so nobody is sent into a wall.
- When something is built over a route, or the ground changes, everyone plans again.

**3. Why am I going (`chooseIntent`, `DAY_PLAN`).**
- Every villager has a name, a home and a job taken from what you have built: farmer (farms, barns, orchards), fisher (rafts, fish racks, the lighthouse), shopkeeper (stalls, the market hall), gardener (gardens, sakura, the koi pond) or wanderer.
- The day decides what they do. Morning: mostly work. Afternoon: the well or the market, a bench, a view of the sea, a neighbour. Evening: home, or the fire. Night: asleep at home until morning.
- On arrival they do the thing: hoe, tend flowers, fish, mind the stall, chat facing the well, sit on the bench, look out to sea, wave at a neighbour's door.
- People meeting at the same place take the next free spot in a ring around it rather than piling up.

**Making it readable.**
- A thought bubble appears for a moment when someone decides what to do next: 🔨 work, 💬 meeting neighbours, 🪑 a sit, 🌊 the sea, 🏠 home, 👣 a stroll.
- Hovering a villager shows who they are and what they are doing, for example "Mae · The farmer, tending the crops · Lives in the cottage".
- Settings → Show villager routes draws a dotted line to wherever everyone is heading.
- A newcomer arrives from the shore nearest their new home and walks to the door, announced by a toast ("Otto is moving into the cottage").

**If it goes wrong.**
- A watchdog checks progress every 2.5 seconds. If the walker got less than 0.3 units nearer, it plans again. If that happens twice in a row, it shrugs (a ❓ bubble) and picks another errand.
- A building dropped on someone moves them to the nearest clear cell.
- Other walkers are never walls. People drift apart gently and keep to their right when they meet.

The reader and the librarian use the same `walkToward()`, so they no longer walk through things on the way to the fire or to a stray book.

## The new villager model

![The nine hair and hat styles beside a 0.66-tall door](villagers-v3.jpg)

- Soft, round and smooth-shaded: a big round head, a bell-shaped body, stubby legs with round shoes, and mitten hands.
- The face has glossy eyes with a highlight, rosy cheeks, a small smile and ears.
- Nine hair and hat styles (crop, short, bun, long, pigtails, cap, sunhat, beanie, kerchief) and five accents (apron, scarf, buttons, satchel, none) tell people apart across the island.
- The head is its own group, so it nods while chatting and turns to look around.
- The crown is at 0.57 and the tallest hat at 0.63, under the smallest door (0.66).
- Seated height matches the rescaled bench.
