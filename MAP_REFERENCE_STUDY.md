# Map reference study

Read-only review of reference implementations and geometry metadata. The counts below describe the reference files and are available for comparison when we profile Omnirigin's original maps.

## Terrain, structures, and field data

- **Original World of Claudecraft.** The terrain builder samples height, slope, normals, color, and material blend weights. It builds geometry in chunks and separates typed-array generation from creation of Three.js render geometry. This is useful for outdoor ground and view-distance management. [Upstream terrain builder](https://raw.githubusercontent.com/levy-street/world-of-claudecraft/main/src/render/terrain_chunk_build.ts)
- **World of Claudecraft fork.** The field manifest ties together the stage mesh, separately listed stage objects, textures, water treatment, minimap, and starting positions. The stage parser classifies faces for walkability, water, and decoration. The Ricarten analysis describes triangle-height checks and a spatial partition that limits collision queries to nearby faces. [Ricarten manifest](<D:/world-of-claudecraft-fork/generated/pt-maps/ricarten/manifest.json>) · [Stage parser](<D:/world-of-claudecraft-fork/scripts/pt-port/lib/stage_smd.mjs>) · [Terrain analysis](<D:/world-of-claudecraft-fork/docs-botro/ricarten-terrain-implementation-analysis.md>)
- **PT-on-WoC-Engine.** The original Creekside blockout pairs a compact visual GLB with a field JSON containing bounds, a spatial cell size, a player start, and ground triangles. A separate synthetic collision fixture demonstrates simple obstacle boxes. Using explicit gameplay geometry lets us adjust collision while retaining an art model's shaped silhouette. [Creekside field data](<D:/PT-on-WoC-Engine/assets-src/original/creekside-blockout/creekside-blockout.field.json>) · [Synthetic collision compiler](<D:/PT-on-WoC-Engine/scripts/convert/collision.ts>)
- **Priston Tale Web.** The reference documents field registrations and stage files, with separate server data for spawn locations, monster populations, and NPCs. Omnirigin can follow the general separation so encounter tuning and map art can evolve independently. [Field and spawn documentation](https://github.com/sungam3d/priston-tale-web/blob/main/fields.md)

## Geometry observations

| Reference | Mesh or field data | Additional data |
| --- | --- | --- |
| Ricarten village | 47,180 source vertices, 49,888 stage faces | 14 separately listed stage object files and 279 texture references reported by the terrain analysis |
| Forest field fore-1 | 28,732 source vertices, 35,519 stage faces | Zero separately listed stage object files |
| Dungeon field dun-4 | 37,367 source vertices, 62,242 stage faces | 31 separately listed stage object files |
| PT-on-WoC Creekside blockout | 328 render triangles, 984 position entries, six meshes, six materials | 38 separate ground triangles in field data |

The first three rows come from the fork's generated field manifests. Stage faces count the base field; separate object files can add visual geometry. For Creekside, I read the GLB's primitive accessors and counted the ground faces in its JSON. Position entries include vertex splits or duplicated positions. None of these counts represents the triangles submitted in a specific camera view.

The fork's Ricarten analysis reports that approximately 19% of sampled cells containing walkable faces had multiple heights. This is the strongest reason to support multiple walkable surfaces at the same horizontal position in Omnirigin. A single height sample cannot represent both a bridge deck and a path beneath it. The legacy field uses its own fixed-point coordinates and world units. Those figures are preserved as reference data.

## Application to Omnirigin

- Use authored terrain meshes for route shapes. Reusable GLB kits can supply buildings, bridges, walls, lifts, foliage, and other props. Group nearby static geometry so the client can cull sections that are outside the view.
- Author walkable surfaces and blockers explicitly. Test a terrace footbridge with a route underneath, a quarry gallery under a haul road, and a celestial bridge between islands. Collision should preserve stacked paths and stop movement at cliff edges. A heightfield can still serve open ground where there is only one surface at each horizontal position.
- Keep player starts, zone exits and level gates, population areas, gathering nodes, and collision in map data. Have the client and server agree on walkability and access rules while the client handles visual detail.
- Record authored and visible triangle counts, material and draw-call counts, texture memory, and frame time from representative camera views. Include players, enemies, and effects on real browser and mobile targets before setting budgets.

The study examined source, manifests, and an existing GLB's metadata. It did not run the reference games, render the maps, or execute Blender.
