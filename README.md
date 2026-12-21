# Omnirigin

*Omni Origin*

> No lore, just your own story.

Omnirigin is an original, browser-first MMORPG in development. Each home realm has its own classes, maps, currency, and rare resources. Players level up by hunting monsters, gather materials through activities such as mining and fishing, and meet players from other realms on shared maps for trade and designated PvP.

Mountain and Celestial are the first two realms in design. The browser client uses Three.js and WebGL. Packaged desktop, Android, and iOS builds are project goals.

## Play the Hearthbank prototype

Hearthbank Mill Crossing is a single-player test parcel for terrain, character scale, animation, and collision. Multiplayer, progression, trading, and combat skills are still in design. The prototype runs locally and requires a WebGL 2 browser and internet access to load Three.js from jsDelivr.

From the repository root, serve the parcel with Python 3. On Windows, use `py` in place of `python` if needed.

```sh
python -m http.server 8766 --bind 127.0.0.1 --directory hearthbank-parcel
```

1. Open the [Hearthbank Forgeguard preview](http://127.0.0.1:8766/inspect.html?character=forgeguard).
2. Select **Walk**, then use **WASD** to move and drag to orbit the third-person camera. Press **Esc** to exit walk mode.
3. Use **Gate approach** to test the automatic shield carry. Forgeguard raises his shield when leaving town and lowers it when entering. The shield menu also lets you inspect either pose manually.
4. Use the starting-point menu to test either bridge and the animation menu to preview the 16 basic Forgeguard clips. Moving with WASD returns to the locomotion clips.

## Project docs

| Document | What it covers |
| --- | --- |
| [Game concept](GAME_CONCEPT.md) | Realm economies, home-realm progression, and shared maps |
| [Realms and classes](REALMS_AND_CLASSES.md) | Mountain and Celestial rosters, class ranks, and skill choices |
| [Starter maps](STARTER_MAPS.md) | Draft hometown layouts, hunting areas, and gathering routes |
| [Art direction](ART_DIRECTION.md) | Visual targets for original environments and characters |
| [Asset pipeline](ASSET_PIPELINE.md) | Modeling, rigging, and GLB export |
| [Project structure](PROJECT_STRUCTURE.md) | Repository and architecture direction |
