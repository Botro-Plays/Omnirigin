# Starter maps

Living draft. All names, landmarks, routes, enemy concepts, and resource placements are open to revision.

New characters spawn in their realm's hometown after character creation. The first hunting loop is a short walk outside town. Starter equipment and a basic weapon attack are proposed so that characters can fight before their first skill point at level 2. Both realms introduce hunting and gathering at levels 1–4, then add a longer route and harder encounters at levels 5–9.

## Mountain realm

### Hearthbank · Hometown

A stone forge settlement on a valley slope. The draft layout has a market square, smithy, and watermill. The forge chimney helps players find their way back from the terraces. The mill gate leads to the first hunting area, and the quarry road is visible from town.

### Hearthbank Terraces · Levels 1–4

A compact loop runs through terraced pastures, follows the stream, and climbs back past the mill. Low walls and a footbridge mark turns. Burrowing vermin and rock-backed creatures are the first hunting targets, with sturdier packs near a collapsed retaining wall. The stream offers fishing pools; herbs and shallow ore deposits sit around the fields and terraces.

#### Hearthbank and terraces · Draft top-down layout

```text
                                 NORTH ↑
                               Quarry road ──► Cindervein Cut (Lv. 5)
                                    │
    ┌─────────────── HEARTHBANK ────┴───────────┐
    │ Spawn ──► Market ──► Smithy               │
    │           Supplies    Gear NPC            │
    │           Town guide                      │
    └────────────── Mill gate ───────────────────┘
                       │
             A. Upper pasture ◄────────────────────┐
             Lv. 1–2 burrowers · herbs              │ Return ramp
                       │                            │
    ~~~~~~~~~~~~~ Mill footbridge ~~~~~~~~~~ Uphill footbridge ~~~
    Stream             │  Fishing pool              │
             B. Lower fields                        │
             Lv. 2–3 rock-backed beasts             │
                       └──────────────► C. Retaining wall
                                         Lv. 3–4 packs · ore spur
```

The forge chimney marks town, and the mill marks the first stream crossing. The first packs sit close to the gate. Fishing and ore sit on short detours from the hunting loop.

### Cindervein Cut · Levels 5–9

A haul road descends into an open quarry past cranes, lifts, and exposed veins. Side galleries reconnect with the road to form repeatable hunting and mining loops. Quarry beasts and burrowers populate the main route, with a tougher optional enemy in a gallery. Deeper veins could provide a first chance at embersteel.

#### Cindervein Cut · Draft top-down layout

```text
                             NORTH ↑
                     From Hearthbank (Lv. 5)
                                │
                     Entry overlook / return
                                │
                       Haul road descends
                                │
                 A. Upper benches · Lv. 5–6
                   Quarry burrowers · ore pockets
                                │
                 B. Crane yard · Lv. 6–7 ─────► West gallery
                   Quarry beasts · ore spur           │
                                │                    │
                           Switchback                │
                                │                    │
                 C. Lower cut · Lv. 7–9 ◄──── Gallery exit
                   Heavier packs                     │
                                │             Optional tough enemy
                         Deep seam spur
                         Ore · possible embersteel
```

The entry overlook gives players a view of the crane yard and lower benches before they descend. The switchback and gallery form a loop, and players can return to Hearthbank by following the haul road uphill. The optional tough enemy sits in an alcove off the gallery exit. Place common ore on short ledges beside the upper benches and crane yard, with the deeper seam on its own spur off the lower cut. The level ranges describe proposed enemy difficulty within the map.

## Celestial realm

### Lumenstep · Hometown

A hilltop settlement on a broad floating island. An open market and a lookout overlook the clouds. The orchard stair leads into the first hunting area, and the lookout shows the spans toward Windwake Chain.

### Lumenstep Gardens · Levels 1–4

An orchard path loops past luminous pools and over a sheltered ridge. Low walls and broad paths keep the starter route legible. Grazing creatures and swooping pests introduce short, readable fights. Players can fish in the pools and find herbs and small crystal deposits nearby.

#### Lumenstep and Gardens · Draft top-down layout

```text
                            NORTH ↑
    ┌────────────── LUMENSTEP ─────────────────────┐
    │ Spawn ──► Market square ──► Lookout arch ─────┼──► Lv. 5 gate
    │           Supplies / gear                    │    First span to Windwake Chain
    │                 │                            │
    │             Town guide ◄──────────────────┐  │
    └───────────── Orchard stair ───────────────┼──┘
                      │                         │ Return path
              A. Sheltered orchard              │
              Lv. 1–2 grazers · herbs           │
                      │                         │
              B. Reflection pool ───────► C. Windward ridge
              Lv. 2–3 swooping pests       Lv. 3–4 hardier gliders
              Sheltered fishing bank       Crystal spur
```

The lookout arch and reflecting pool serve as landmarks. The orchard has room for single fights, and the fishing bank sits away from the main glider route.

### Windwake Chain · Levels 5–9

Stone spans and mooring bridges connect island waystations. Optional routes pass abandoned platforms and exposed cliffs before reconnecting with the main path. Gliders and territorial ridge beasts fill the hunting areas, with a tougher optional enemy near an old mooring. Platforms offer cloud fishing; outer-island plants could provide a first chance at star silk. Ordinary hunting routes should be walkable without precision jumps.

#### Windwake Chain · Draft top-down layout

```text
                             NORTH ↑
                       From Lumenstep (Lv. 5)
                                │ First stone span
                     Arrival waystation / return
                                ├── Sheltered cloud-fishing deck
                                │
                   A. Near isle · Lv. 5–6
                      Gliders · fiber beds
                                │ Wide stone bridge
                   B. Windward ridge · Lv. 6–7 ─────► Old mooring span
                      Ridge beasts · crystal spur           │
                                │                           │
                        Main island span             Abandoned mooring
                                │                    Optional tough enemy
                                │                           │
                   C. Outer isle · Lv. 7–9 ◄──────── Return bridge
                      Heavier packs
                          ├── Outer cloud-fishing perch
                          └── Windgrass ledge · possible star silk
```

The arrival waystation offers a short detour to the first fishing deck before the hunting loop starts. The main island span and old mooring route form a loop between the ridge and outer isle. The tough enemy sits beside the abandoned mooring so players can pass or seek it out. Ordinary fiber and crystal are available along the route, while the outer fishing perch and rare fiber ledge are deliberate detours. The labels indicate proposed enemy difficulty within a single level 5–9 map.

## Decisions for the blockout

Town and field boundaries, travel times, vendor placement, and enemy and gathering densities can be decided with a playable layout. Keep each level-5 destination visible from its starter area where practical. See the [map reference study](MAP_REFERENCE_STUDY.md) for terrain, structure, and collision implications.
