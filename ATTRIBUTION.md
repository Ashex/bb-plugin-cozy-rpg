# Attribution

Cozy RPG is a fork of [Cozy HQ](https://github.com/alexkli/bb-plugin-cozy-hq)
by Alexander Klimetschek, used under the MIT License (see [LICENSE](LICENSE)).

Characters drawn from [rpg.actor](https://rpg.actor) are fetched at run time
from each player's public `actor.rpg.sprite` record; they belong to their
players and are not part of this repository.

Cozy HQ's desks, PCs, chairs, plants, bookshelves, sofas and a few wall pieces
are furniture sprites from [Pixel Agents](https://github.com/pixel-agents-hq/pixel-agents)
by Pablo De Lucca, used under the MIT License. The source PNGs and their license
are in [assets/pixel-agents](assets/pixel-agents); `scripts/embed-pixel-agents.py`
packs them into `office/pixelAgents.generated.ts`.

The Chocobo and Moogle frames come from sprite sheets ripped by **Crasher TN**
(credited on the sheets as "Ripped by: Crasher TN"). `scripts/embed-critters.py`
packs them into `office/themes/guild/critterSheets.generated.ts`. Chocobos and
Moogles are Final Fantasy characters owned by Square Enix; this artwork is not
covered by this repository's MIT License.

Everything else (characters, the cat, the lounge furniture, the room, wall art
and sounds) is drawn or synthesized by Cozy HQ's own code.
