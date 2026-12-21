# Omnirigin project structure

Living draft. These are proposed locations to create as work begins.

| Path | Purpose |
| --- | --- |
| [GAME_CONCEPT.md](GAME_CONCEPT.md) | Game identity, realm progression, economy, and shared maps |
| [ART_DIRECTION.md](ART_DIRECTION.md) | Visual preferences by asset type |
| [ASSET_PIPELINE.md](ASSET_PIPELINE.md) | Original model production, GLB export, and in-game review |
| `client/` | Browser-first Three.js game shared by packaged builds |
| `server/` | Online simulation, character progression, inventory, and trades |
| `content/realms/` | Home-realm definitions, including classes, zones, creatures, and resources |
| `content/shared/` | Cross-realm maps and their trade and PvP rules |
| `assets/source/` | Editable original art, organized by realm or shared use |
| `assets/runtime/` | Exported GLB files and related textures that the client loads or downloads |
| `tools/` | Export, preview, and content validation utilities |
| `platforms/` | Desktop, Android, and iOS packaging projects when needed |

Start with a single art guide. Give realms or asset categories their own pages once they have enough approved designs and examples to maintain separately. The directory layout can evolve with the prototype.
