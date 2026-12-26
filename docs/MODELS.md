# Models: what didn't make sense, and what changed

The Winter Village and Sugar Cove packs have since been removed (21 pieces). Saved islands that still hold those pieces simply load without them. The notes below that predate this were edited to match.

December 2026. Every one of the 124 placeable models was rendered on a contact sheet next to a villager (0.56 tall, hat 0.62) and the smallest door in the kit (0.66). Each was then checked three ways: standing on flat ground, on the steepest slope a piece can be placed on, and with its mesh parts listed by slot.

## What was wrong

| Problem | Models | Why it looked wrong |
|---|---|---|
| **Pads and platforms under the model** | Footing slabs: pumpkin_cottage, crystal_spire, tower, pearl_grotto, library. Sand domes: coral_branch, coral_fan, giant_clam, kelp, reef_arch, treasure_chest, anchor, wreck_bow, buoy. Others: the shells' sand octagon, the flowers' soil mound, the reeds' mound, the orchard's stone planter, the jack-o'-lantern's hay block, the glow shrooms' moss disc | Each piece stood on its own little stage instead of on the island. On grass, a sand dome or a slab reads as a mistake. |
| **Buildings on slopes stood on stilts** | Every building with a footing (cottages, houses, the market, the library…) | The piece was lifted to the highest point of its footprint, then a wall of earth was stretched down to the low side, so on a hill a house sat on a tall plinth with a floating floor plate. |
| **Wrong size beside a villager** | bench 0.75 tall, fence 0.68, flowers 0.61, scarecrow 1.54, radio 1.38, plus barrels, crates, lamps, lanterns, torches, signposts, totems and props from the theme packs | A bench nobody could sit on, a radio taller than its owner, flowers up to the chest. |
| **Reef life on dry land** | coral_branch, coral_fan, giant_clam, kelp, reef_arch, pearl_grotto | Coral and kelp could be placed on a hilltop. |
| **Shipwrecks and treasure inland** | treasure_chest, anchor, wreck_bow | They make sense only on the beach or in the shallows. |
| **A buoy on the grass** | buoy | It should float. |
| **Built like planters, not plants** | reeds, orchard | Reeds grew out of a mound and the orchard out of a stone box. |

## What changed

- **Pads removed.**
  - Footing slabs are taken out of each model when it loads (`tidyPrototype`). They are kept only as the hidden core of a slope footing.
  - The sand domes, mounds, the octagon, the hay block and the moss disc are gone from the code-built models, so every piece now sits directly on the ground.
- **Slopes.**
  - A building's ground is levelled to the average height under its footprint (`terraceUnder`, `footprintMean`), with a gentle earth skirt around it, instead of lifting the building to the high point.
  - On the test hill, buildings now sit on low earthen terraces. A small footing shows only where the ground still drops more than 0.12.
- **Scale.**
  - 29 props are scaled to a villager (`PROTO_SCALE`): bench ×0.55 (seat at villager hip height), fence ×0.6, flowers ×0.7, scarecrow ×0.62, radio ×0.45, lamps and lanterns ×0.85, and others.
  - Footprints, solid boxes and light heights scale with them.
- **Placement rules for the sea.**
  - Reef life goes on the seabed in the shallows: below the waterline and not deeper than you can see.
  - Treasure, the anchor and the wreck go on the beach or in the shallows.
  - The buoy floats on the water.
  - The placement hint says why a spot doesn't work ("belongs on the beach or in the shallows").
- **Rebuilt.** Reeds are now blades and cattails, with no mound. The orchard is three fruit trees, a basket and fallen fruit, with no planter.

## Walking round models

Villagers now treat as solid only the parts of each model below head height, measured from the geometry itself. A tree blocks at its trunk, not its canopy, and flowers block nothing. See [VILLAGERS.md](VILLAGERS.md).

## Placing is no longer about unlocking

- **The whole catalogue is open from the start.** The grand forms (manor, castle, great pine, great tome, and others) sit in their theme's group and are placed directly.
- **Nothing fuses.** Three alike stay three alike.
- **Hearts instead of points.** Placing shows hearts and a word: Cozy, Lovely, or Perfect spot. A new cluster shows its name. Taking something away is quiet. Hovering a piece shows how it sits among its friends.
- **Gentle milestones instead of a rank ladder.** Examples: the first home, a little wood, lights for the walk home, someone on the shore.
- **The island's stage follows its homes:** Wild isle, Homestead, Hamlet, Village, Town. The HUD shows the stage, a five-heart coziness meter, and how many pieces and neighbours the island has.

## Cute, cozy and believable (models v3)

![Before and after](models-v3-before-after.jpg)

After the Winter and Sugar packs were removed, the remaining 103 models were checked again on contact sheets. The main problem was not any single model. Everything was flat-shaded, with razor-sharp boxes, so pieces read as folded paper. A few pieces also didn't look like what they were meant to be.

### For every model

- **Soft shading where a thing is round, crisp edges where it has corners.** Each prototype gets "auto smooth" normals when it loads (`autoSmooth`, `softenPrototype`).
  - Faces meeting at less than a crease angle share a normal; sharper edges stay sharp.
  - The angle is set per material slot (`CREASE`): 62° by default, so trunks, barrels and posts turn round while walls and roof ridges stay crisp. 75–89° for leaves, petals, moss, pumpkins, clouds and fur, so a canopy reads as one soft mass. 8° for crystals, so every facet still flashes.
- **Bevelled boxes.** Every box in the code kit (`KIT_SHAPES.box`, `bevelBox`) has its edges and corners chamfered: by 16% of its thinnest side, up to 0.035.
  - Real planks and plaster never have knife edges.
  - The bevel catches a line of light along every edge, which is most of what makes a small model read as solid.
  - Very thin panels (under about 0.025) stay plain boxes.

### Rebuilt

| Model | Before | Now |
|---|---|---|
| Cottage | Plain box, flat roof | Stone base, timber corners and eaves beam, tiled roof laid in overlapping courses with barge boards, chimney with a pot, arched plank door with a step and a lamp, shuttered windows, a flower box, round attic windows, shrubs |
| Townhouse | Plain tall box | Sage walls with cream corners and floor bands, a dormer, a balcony with railings and flowerpots, shutters, a door up a step |
| Farm plot | Rows of yellow cubes | Log border with posts, earth furrows, rows of cabbages, carrot tops and wheat, a watering can |
| Oak | Faceted lumps | A flared trunk with root flares and limbs, eight soft leaf masses |
| Fern | One flat fan | Nine arching fronds with tapering leaflets, curled fiddleheads |
| Driftwood | A log floating on a stick | A bleached log lying on the sand, roots at one end, a broken branch, beach grass, a shell |
| Crate | Odd slabs | Three crates with frames, braces and planks; two hold fruit; a coil of rope |
| Buoy | A lantern on a ball beside a cube | A round red and white buoy with a fender ring, a cage, a bell and a light |
| Crooked tree | Disc canopies | A gnarled leaning trunk, round maple leaves, a lantern hung from a low bough, fallen leaves |
| Mossy stone, boulder | Floating moss slabs | Rocks with soft cushions of moss on top, grass tufts, pebbles |
| Pumpkins | Flat triangle leaves | Ribbed pumpkins with curly stems, broad leaves, curling vines |
| Shells | A sparse scatter | A ribbed scallop, a conch, a starfish, and a very small crab |
| Book stack | A big book leaning on the pile | A tidy stack with page edges, spines and gilt bands, a candle on top |
| Moonflowers | Flat triangles | Pale bells nodding on curving stems |
| Drying rack | Grey slabs | Crossed driftwood poles lashed with rope, fish hung to dry, a bucket |
| Windmill | Sails you couldn't see | A tapered tower on a stone base with a gallery, a rounded cap, a door up three steps, flour sacks. The lattice sails are their own slots (`sail`, `sail_frame`), so they still turn. |
| Tea house | A flat yellow slab for a roof | A two-tier hipped tile roof with a finial, side shoji, a planked veranda, a paper lantern, a pine in a pot |
| Anchor | Stray bits | A whole anchor half sunk at a slant: wooden stock, flukes, rope wound round the shank and trailing over the sand, a shell and a starfish |
| Star lantern | A star on a stick | A shepherd's crook with a glass lantern hung from it, a star inside and one on top |
| Jungle tree | Flat discs | A tall trunk on curved buttress roots, a broad crown, hanging vines, ferns at its foot |
| Shrine | Three totems on a dirt pad | A round stone dais with steps, a stele holding a glowing stone, a carved totem either side, fire bowls, moss |

New helpers for these: `kitShingles` (roof in courses), `kitDoor`, `kitFlowerBox`, `kitCanopy`, `kitRoundPumpkin`, `kitMossyRock`, `kitTuft`. Each rebuilt piece keeps its old footprint and faces +Z, so existing islands look the same, only better. Villagers still walk round them cleanly: in `walkers.js` the stuck share is 0% and arrivals rose from 62 to 67.
