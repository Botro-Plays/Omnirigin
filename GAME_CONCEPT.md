# Omnirigin

*Omni Origin*

> No lore, just your own story.

Living concept draft. The tagline, gameplay details, and possible launch scope are open for discussion.

Related drafts cover the [project structure](PROJECT_STRUCTURE.md), [art direction](ART_DIRECTION.md), and [3D asset pipeline](ASSET_PIPELINE.md).

The [realm and class roster](REALMS_AND_CLASSES.md) records approved classes and the direction for rank-ups and skill trees.

The [starter map draft](STARTER_MAPS.md) describes the Mountain and Celestial hometowns and their first two hunting areas. [Map reference notes](MAP_REFERENCE_STUDY.md) summarize terrain and geometry findings.

## The premise

Omnirigin is an original, browser-first MMORPG. Players build a character in a home realm, develop a specialty, and meet characters from other realms on shared maps. Each realm has its own classes, currency, economy, and resources. Where a character comes from shapes what they can do and what they can bring to another player.

The working tagline puts player stories first. Trade relationships, rivalries, and reputations can give players something to talk about after they log off. Omnirigin will develop its own setting and identity as the realms take shape. How much authored lore each realm needs is open.

## Home-realm progression

Players start by grinding in their home realm. They fight monsters for experience, level up, and move through maps appropriate to their level. While leveling, they can hunt for gear and crafting materials or gather resources through activities such as fishing and mining. Gathered and hunted materials can feed crafting and trade.

Each realm has its own maps, with counterparts in other realms that serve comparable progression roles. Two realms can each have a starter hunting ground or a mid-level mining area while giving those maps distinct terrain, enemies, and resource tables. Multiple realms can support the same gathering activity. Each realm remains the exclusive source of its own rare items and materials.

Home-realm maps follow level bands. The starter map covers levels 1–4. Subsequent maps require levels 5, 10, 15, and so on, with bands of 5–9, 10–14, 15–19, and continuing in five-level increments. Equivalent maps across realms use the same level bands.

Gathering progression and crafting recipes will be discussed later.

## Gear and item rarity

Gear drops and the item system will use rarity tiers ranging from Common to Legendary. Chinese MagicPT and Tale of Asia are references for later discussion of how rarity can work. Intermediate tier names, drop rates, stat rules, and other item mechanics will be designed later.

## Home realms and shared maps

- **Home realms** function as distinct sub-servers from the player's perspective. Each has its own class system and local economy, with a currency and sources of rare items and materials unique to that realm.
- **Shared maps** let characters from different realms meet. Players can trade rare materials, items, and currencies, or fight in designated PvP areas.
- **New realms** expand the game in DLC-style content releases. Each introduces its own classes and economy and connects to the shared maps. The release and access model is open.
- **Starting scope under discussion** is two to three realms with four to eight classes per realm. The Mountain and Celestial realms each have an approved roster of six classes. The first playable experiment can use a subset of that roster.

## Trade and realm economies

Each realm is the exclusive source of certain rare items and materials. Those goods can change hands across realms while their origin stays meaningful. For example, a material obtainable only in one realm could be useful in another realm's crafting. That gives both the player who finds the material and the trader who finds a buyer a role in the economy.

A first prototype could support direct barter and agreed prices in the seller's currency. Exchange rates, auctions, import costs, and which imported items characters can equip or use are open design questions. A practical test is whether players still have reasons to earn and spend their home currency after cross-realm trading opens.

## Suggested first playable test

1. Give two home realms a starter hunting area, a second area suited to higher-level characters, a distinct class specialty, a local currency, and one realm-exclusive tradable resource each. Test an experience gain, a drop, and one gathering activity as players progress.
2. Let both realms visit a shared map with a safe trading area and a clearly marked PvP area.
3. Give players a reason to seek the other realm's resource and let them complete a trade that persists after reconnecting.

This would test whether a character's origin affects how they play, whether there is demand for goods from the other realm, and whether traders and PvP players can use the same meeting place.

## Platform and engine direction

The primary client is a browser game using Three.js and WebGL. Packaged desktop apps, an Android APK, and an iOS app are also targets. A proposed starting architecture shares one TypeScript game client and online service across those targets, with input and rendering settings suited to desktop and touch devices.

| Layer | Candidate | Role |
| --- | --- | --- |
| Rendering | [Three.js WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer) | Renders the game via WebGL 2. Gameplay, networking, and persistence sit in their own layers. |
| Multiplayer | [Colyseus](https://docs.colyseus.io/) | Candidate for a server-authoritative prototype with separate home zones and shared maps. Persistent characters, inventories, currencies, and trades need durable storage and server-side rules. |
| Desktop packaging | [Tauri](https://tauri.app/start/) | Candidate for packaging the web client as a desktop app. |
| Mobile packaging | [Capacitor](https://capacitorjs.com/docs) | Candidate for wrapping the same client for Android and iOS. |

These are evaluation candidates. The prototype should verify WebGL 2 performance, touch controls, and reconnect behavior on real target devices. Whether realms ultimately require separate deployments is an engineering decision for later.

## References and original production

The paused Priston Tale projects and browser-engine references can inform discussion of broad gameplay patterns and architecture. Omnirigin's setting, classes, maps, assets, UI, and gameplay implementation will be original. Tripo AI and AI IDEs are available as production tools.

Local references:

- `D:\PT-on-WoC-Engine`
- `D:\world-of-claudecraft-fork`
- `D:\From Luis Cezar Matias - Chinese MagicPT`
- `D:\RegnumPT-Republished`
- `D:\RegnumPT Files\Prog's Republished Archives\rpt`
- `D:\taleofasia-server-project`

Public references:

- [World of Claudecraft](https://github.com/levy-street/world-of-claudecraft)
- [Emscripten](https://github.com/emscripten-core/emscripten)
- [Priston Tale Web](https://github.com/sungam3d/priston-tale-web)

## Questions for the next discussion

- Should fishing and mining have their own skill progression?
- How different should realm class systems feel in combat, progression, and professions?
- Should cross-realm travel begin early or be something players earn?
- What should be at stake in shared-map PvP, and what makes players choose to enter it?
- Do currencies trade directly between players, through exchanges, or both?
