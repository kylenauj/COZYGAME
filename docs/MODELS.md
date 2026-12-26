# Models: what didn't make sense, and what changed

December 2026. Every one of the 124 placeable models was rendered on a contact sheet next to a villager (0.56 tall, hat 0.62) and the smallest door in the kit (0.66). Each was then checked three ways: standing on flat ground, on the steepest slope a piece can be placed on, and with its mesh parts listed by slot.

## What was wrong

| Problem | Models | Why it looked wrong |
|---|---|---|
| **Pads and platforms under the model** | Footing slabs: pumpkin_cottage, cupcake_house, cake_castle, ice_palace, crystal_spire, tower, pearl_grotto, library. Sand domes: coral_branch, coral_fan, giant_clam, kelp, reef_arch, treasure_chest, anchor, wreck_bow, buoy. Others: the shells' sand octagon, the flowers' soil mound, the reeds' mound, the orchard's stone planter, the jack-o'-lantern's hay block, the glow shrooms' moss disc | Each piece stood on its own little stage instead of on the island. On grass, a sand dome or a slab reads as a mistake. |
| **Buildings on slopes stood on stilts** | Every building with a footing (cottages, houses, the market, the library…) | The piece was lifted to the highest point of its footprint, then a wall of earth was stretched down to the low side, so on a hill a house sat on a tall plinth with a floating floor plate. |
| **Wrong size beside a villager** | bench 0.75 tall, fence 0.68, flowers 0.61, scarecrow 1.54, snowman 1.4, radio 1.38, plus barrels, crates, lamps, lanterns, torches, signposts, totems and props from the theme packs | A bench nobody could sit on, a radio taller than its owner, flowers up to the chest. |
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
  - 29 props are scaled to a villager (`PROTO_SCALE`): bench ×0.55 (seat at villager hip height), fence ×0.6, flowers ×0.7, scarecrow ×0.62, snowman ×0.62, radio ×0.45, lamps and lanterns ×0.85, and others.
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
