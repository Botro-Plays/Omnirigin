# Omnirigin 3D asset pipeline

Living draft. Use glTF binary (`.glb`) as the proposed runtime model format for the shared Three.js client. Keep editable source art separate from exports.

## What the reference workflow shows

The local [pt-port folder](<D:/world-of-claudecraft-fork/scripts/pt-port>) has different paths for skinned, animated models and static items. The animated assembler combines meshes, textures, skeletons, and clips. The static assembler builds items without a rig. Field compilation uses a manifest, and the folder includes a GLB inventory script and a browser viewer that can play animation clips.

For Omnirigin, use the same general separation between animated actors, static assets, and map assembly. Keep the legacy project as a read-only reference. Author Omnirigin meshes, textures, rigs, and layouts from original or appropriately licensed inputs.

## Proposed workflow

1. Design an original silhouette and material direction. Use Tripo AI where useful and keep the editable source and provenance.
2. Refine topology, UVs, textures, and pivots. Rig characters, monsters, and animated NPCs as needed. Export static items and props without a skeleton unless their gameplay calls for one.
3. Export GLBs and assemble maps from terrain and prop assets. Keep gameplay collision, spawns, gathering locations, and map links in map data so visual edits can be reviewed independently.
4. Inspect exports in the Three.js client. Verify size and orientation, materials, and any expected skins and clips. Check animation deformation, equipment fit, and readability at gameplay distance. Review one representative scene on desktop and mobile before fixing performance budgets.

Set project units, animation naming, texture limits, and compression after testing a small original sample. A useful first sample is one character, one monster, one item, and one terrain segment.

## Playable character review

Use the [playable character standard](ART_DIRECTION.md#playable-character-standard) to review the art. Generated or hand-built models enter the pipeline as source assets. Review the mesh and UVs, refine the textures, then verify skin weights and equipment fit in representative poses.

Test the exported GLB in Three.js from front, side, and back, both close up and at the normal gameplay camera. Verify scale and facing, embedded materials, animation loops and transitions, foot contact on flat and sloped ground, and clearance at doors and bridges. Record any visible or technical flaws before the asset is approved for production. Triangle count, material count, texture size, and runtime performance are assessed on representative desktop and mobile targets.
