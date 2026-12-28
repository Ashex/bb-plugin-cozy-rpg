# Cozy RPG

> **Cozy RPG is based on [Cozy HQ](https://github.com/alexkli/bb-plugin-cozy-hq)
> by Alexander Klimetschek (MIT License).** It expands Cozy HQ's office engine
> and 13 sceneries into a 32-bit fantasy marketplace cast with
> [rpg.actor](https://rpg.actor) characters.

A living pixel-art bazaar for [bb](https://getbb.app). Every thread is an
adventurer, and where it stands tells you what it's doing: at a craft stall
when it works, at the war table when it plans, in the herald alcove when it
needs you, by the hearth when it's idle. You are the Guildmaster.

![Starlight Bazaar by day](docs/starlight-bazaar-day.png)

<table>
  <tr>
    <td width="50%"><img src="docs/starlight-bazaar-night.png" width="100%" alt="Starlight Bazaar at night, lit by lanterns, the fountain and the crystal vault"><br><sub>Starlight Bazaar at night</sub></td>
    <td width="50%"><img src="docs/starlight-bazaar-settings.png" width="100%" alt="The settings open over the bazaar, with the hero party card and the scenery list"><br><sub>Settings Grimoire and 3D Hero Party Card</sub></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/starlight-bazaar-critters.png" width="100%" alt="Boco the Chocobo, the Moogle Tent and the Moogles Mog, Stiltz and Kupo, idle and after a click"><br><sub>Boco the Chocobo, the Moogles and the Moogle Tent, idle and clicked</sub></td>
  </tr>
</table>

## Install

From the bb marketplace, search for **Cozy RPG**, or run:

```sh
bb plugin install cozy-rpg@bb-community
```

From the Git tag:

```sh
bb plugin install git:https://github.com/Ashex/bb-plugin-cozy-rpg.git@v0.7.0
```

From a local checkout:

```sh
npm ci
bb plugin install .
```

Open **Cozy RPG** in bb's sidebar (route `/plugins/cozy-rpg/office`), or press
**Cmd+Shift+H** (**Ctrl+Shift+H** on Windows and Linux) from anywhere. Press it
again to go back to where you were. You can rebind it under Settings →
Keyboard.

A short tour starts the first time you open it. To take it again, click the
`?` note on the wall, then **Take the tour**.

For a window of its own in the desktop app, press **Cmd+Shift+N**, then
**Cmd+Shift+H** in the new window.

## What's inside Starlight Bazaar

- **Craft stalls** under striped awnings: the workbenches. A thread's model
  picks its desk and its provider picks the chair.
- **Starlight Aether Fountain and hearth plaza**: where idle threads meet,
  play and rest.
- **Apothecary Tavern**: elixirs, ale and snacks for short breaks.
- **War-Table Pavilion**: planning, with the quest board on the wall.
- **Herald alcove**: threads waiting for you.
- **Aether Crystal Vault**: the server room, with racks and a glowing core.
- **Guildmaster Pavilion**: your own desk.
- **The wall**: provider usage on a bounty pinboard, a festival almanac, a
  status board, the door for a new thread, and windows with your local weather.
- **The Scrying Mirror**: a TV with bazaar news and live head counts, weather,
  tech headlines, and your inbox if you use the Work Dashboard plugin. Click it
  to change the channel.

Day and night follow your clock. The plan adapts to wide panels and to a phone
held upright.

## Your rpg.actor party

[rpg.actor](https://rpg.actor) is a registry of RPG characters on the AT
Protocol. Open the gear at the top right → **Atmosphere**, or use the
command line:

```sh
bb plugin config cozy-rpg set rpgHandle alice.bsky.social
bb plugin config cozy-rpg set rpgCrew mutuals   # or generic
bb plugin config cozy-rpg set petDay fri        # sun … sat, or off
```

- **`rpgHandle`** is your AT Protocol handle or DID. You appear as your
  `actor.rpg.sprite` character with whatever it has equipped. Without a handle
  or a sprite, you are the built-in figure from **You → Customize…**.
- **The look editor** (**You → Customize…**) stays hidden while you have a
  sprite: your character wears what it has equipped at rpg.actor, and **You**
  keeps only your pronouns.
- **`rpgCrew`** decides who plays your threads. `mutuals` (the default) casts
  people you follow who follow you back and have a sprite. Each plays one
  thread, and built-in 32-bit adventurers play the rest. `generic` uses only
  the built-in adventurers.

Hover someone to see who plays them. Everything is public, read-only data:
there is no sign-in, and nothing is written.

Every 18 hours the office rereads your mutuals and recasts your threads, so
different people turn up. If that reread fails, the ones from before stay.

### Bring your pet to work day

On one day a week (**`petDay`**, Friday unless you pick another in
**Atmosphere**, or `off`), every cast mutual with an
atmochi.pet brings it in. The pet walks in by the door,
keeps beside its owner wherever they go, and likes being clicked. A banner with
confetti and a fanfare announces the day once, and the TV's TODAY card names
it. When the day ends the pets head home. With `rpgCrew generic` the day is
announced, but no mutuals are cast, so no pets come with it. Your own atmochi
stays in your office every day.

## Who sits where

| Thread state | In the bazaar |
| --- | --- |
| Running, background work, queued message | At a craft stall; its screen scrolls code |
| Plan mode | War-Table Pavilion, at the quest board or the table |
| Plan ready for your review | War-Table Pavilion, beside the quest board |
| Asking a question, waiting for an approval | Herald alcove, hand up |
| Finished, unread | Herald alcove, holding its page |
| Errored, unread | Herald alcove, under a rain cloud |
| You have an unsent draft for it | Guildmaster Pavilion, across the desk from you |
| Idle under 20 minutes | Apothecary Tavern |
| Idle up to 8 hours | Hearth plaza |
| Idle longer | Napping on a silk cushion |

- **Click** a character to open its thread. **Names** (or `N`) puts a name tag
  over everyone: solid means unread, outlined means read.
- **A gold glow** marks a thread that finished, failed or started waiting since
  you last opened it. **A blue glow** marks one that got to work since you last
  looked.
- **Squires in caps** beside a stall are that thread's subagents. Child threads
  have stalls of their own and match their parent's color.

## Companions, clickables & secrets

- **Boco the Chocobo** trots, looks around and naps by the fountain.
- **Mog, Stiltz and Kupo**, the Moogles, hover near the fountain, their
  star-topped **Moogle Tent** and the tavern. Rest at the tent to restore
  HP/MP.
- **Pippin the Carbuncle-Pup** and **Lyra the Astral Moon-Cat** live here too,
  and the **Clockwork Sweeper Golem** keeps the floor clean.
- **Click things**: toss a coin into the wishing fountain, ring the crystal
  pylons, talk to the merchants, play the harpsichord. Sounds are synthesized.
- **The arcade cabinet** has four games: Ramen Quest, Scroll Break, Rune Rally
  and Slime Hunt.
- **Festivals and gatherings** run through the year. Click the almanac to start
  one.
- **The floating companion** strolls in a corner of bb wherever you are and
  counts the threads with news. Drag it anywhere, or click it to open the
  bazaar.

Hold **Alt** (Option on a Mac) to outline everything you can click. A few
secrets stay hidden. [EASTER-EGGS.md](docs/EASTER-EGGS.md) spoils the ones in
Cozy HQ's sceneries.

## Sceneries

Pick one in the settings. Each has its own floor plan, pets, visitors, sounds
and words. Your party and your threads appear in all of them.

| Scenery | |
| --- | --- |
| ✨ **Starlight Bazaar** (default) | A 32-bit fantasy marketplace of striped stalls, an aether fountain, a tavern hearth and a crystal vault; a carbuncle-pup, a moon-cat, a Chocobo and Moogles |
| 🏢 Classic office | Wooden floors, a cozy lounge and a city view |
| 🌃 Neon City | A city block on two neon streets: capsule desks, a ramen shop, a plaza, food carts and rain; a robo-dog and a holo-cat |
| 🌲 Redwood Camp | Canvas tents on decks among giant redwoods, trails, a creek, a campfire clearing and a treehouse office; a husky and a raccoon |
| 🏄 Surf Villa | A villa terrace, a pool deck with a tiki bar, and the beach with umbrellas, a bonfire and the surf; a beach dog and a parrot |
| 🏙️ Sky Loft | A penthouse around an elevator core, the city far below the glass, a terrace with a hot tub; a French bulldog and a grey cat |
| 🗄️ Dusty Annex | Patchwork rooms off creaky corridors and stairs, an old hall with a stage, storerooms of junk; an old terrier and an alley cat |
| 🏫 School | Classrooms off a corridor, the cafeteria, the principal's office, and a schoolyard with a field, swings and a bus stop; a reading dog and the class bunny |
| 🏠 Startup House | A suburban ranch house turned founders' office: desks on the living-room carpet, an energy-drink pyramid, servers in the garage, a slightly green pool and a hammock out back; a bulldog and a backyard hen |
| 🏔️ Mountain Cabin | A timber lodge above the treeline: a fieldstone fireplace, a mudroom, a sun deck with a sauna, and outside on the rugged mountainside a chairlift you can ride and a piste the idle ones ski and snowboard down in twos and threes; a mountain dog and a marmot |
| 🌋 Villain's Lair | A secret base inside a volcano: a control room under a blinking world map, a countdown to the next coffee, a shark tank, a big red button and a monorail over the lava; a robot hound and a white cat |
| 🚀 Spaceship | A deck on a long-haul starship: a grand bridge with your captain's chair under a huge viewscreen, crew stations, a galley with a food synthesizer, hydroponics, an engine core and an airlock; the crew in space suits; a robot dog and a fluffy critter |
| 🏡 Home Office | Everyone works from home: little homes down the street, each its own building with its own floor plan and furniture (a studio, a loft with a sofa, a cottage with a hammock in its garden, a tiny flat with a loft bed, a flat with a balcony, a corner flat), with streets, cars, yards, trees and shops between them, a park with a lawn, the co-working café on the corner, and your house with a small garden and a pond; your dog and a street cat |
| ☕ Coffee Shop | A little brick café with a striped awning, a terrace of bistro tables and a piazza with a fountain and lawns beside it: laptops at small round tables (checkerboarded with groups of plants on a big panel) and a wall counter, baristas at the espresso bar with the server corner behind it, your wingback on a round rug, and an upstairs with the fireside sofa, the reserved table and an open-mic stage; a café dog and a shop cat |

![Cozy HQ's 13 sceneries, each with its own floor plan](docs/sceneries.png)

## Configuration

The gear at the top right has sound, the floating companion, your look, your
party and the scenery. Everything else is on the command line:

```sh
bb plugin config cozy-rpg                          # show all settings
bb plugin config cozy-rpg set newsSource lobsters  # change one
```

| Setting | Default | What it does |
| --- | --- | --- |
| `rpgHandle` | empty | Your AT Protocol handle or DID |
| `rpgCrew` | `mutuals` | Who plays your threads: `mutuals` or `generic` |
| `petDay` | `fri` | Bring your pet to work day: `sun` … `sat`, or `off` |
| `techNews` | `true` | Tech headlines on the TV |
| `newsSource` | `standard` | Where the headlines come from (below) |
| `newsFeed` | empty | An `https://` RSS or Atom feed, for `newsSource custom` |
| `inbox` | `true` | Work Dashboard inbox on the TV, if that plugin is installed |
| `weather` | `true` | Live weather outside the windows |
| `weatherPlace` | empty | A city or `latitude,longitude`; empty uses your IP address |
| `buddy` | `true` | The floating companion |
| `workTalk` | `true` | Speech bubbles may quote what a thread did last |

`newsSource` is one of:

- `standard`: Standard Reader (Trending), the default
- `hn`, `lobsters`, `techmeme`, `verge`, `ars`, `dev`, `slashdot`, `github`:
  Hacker News, Lobsters, Techmeme, The Verge, Ars Technica, DEV, Slashdot and
  the GitHub Blog
- `mix`: Hacker News, Lobsters, Techmeme, The Verge and Ars Technica, taking
  turns
- `custom`: the feed in `newsFeed`

## Privacy and network

Cozy RPG reads your threads, projects and providers through the plugin SDK, and
usage from plugins that publish it. It never changes your threads. Preferences
such as sound and scenery stay in your browser's local storage.

It makes these outside requests. None needs an account or a key.

| Host | Why | When |
| --- | --- | --- |
| `public.api.bsky.app` | Your handle, profile, follows and mutuals | With `rpgHandle` set; cached 30 minutes |
| Your handle's own domain | Finds your DID when the Bluesky AppView doesn't know the handle | Only as a fallback |
| `rpg.actor` | The character list and sprites | With `rpgHandle` set; sprites cached 6 hours |
| `plc.directory` (or a `did:web` account's domain) | Finds where an account's records are kept | For your atmochi.pet, and for cast mutuals on pet day |
| Those accounts' own data servers (PDS) | `atmochi.pet` records and walk sheets | The same; mutuals' records cached up to 6 hours, sheets 6 hours |
| `cdn.bsky.app` | An atmochi walk sheet the data server doesn't give | Only as a fallback |
| `standard-reader.app` | Trending headlines | With the default `newsSource`; at most every 20 minutes, or 5 after a failure |
| `api.open-meteo.com` | Weather, for a location rounded to about a kilometer | With `weather` on; at most every 15 minutes |
| `get.geojs.io` | Your approximate location, from your IP address | With `weather` on and no `weatherPlace`; at most every 6 hours |
| `geocoding-api.open-meteo.com` | Looks up the city in `weatherPlace` | Only with a city set |

Another `newsSource` replaces `standard-reader.app` with its own host:
`hacker-news.firebaseio.com`, `lobste.rs`, `www.techmeme.com`,
`www.theverge.com`, `feeds.arstechnica.com`, `dev.to`, `rss.slashdot.org`,
`github.blog`, or the host in `newsFeed`. `mix` uses the first five.

To stop them, set `techNews false` and `weather false`, and leave `rpgHandle`
empty.

Speech bubbles can quote the first sentence of a thread's latest reply. That
stays on your screen; `workTalk false` turns it off.

## Development & Preview

```sh
npm ci
npm run typecheck
npm test
npm run format
bb plugin build . && bb plugin reload cozy-rpg
```

The code is formatted with [Prettier](https://prettier.io) at 160 columns (`.prettierrc`);
`npm run format` writes it and `npm run format:check` only reports.

`npm run preview` (needs [Deno](https://deno.com)) builds a standalone page with
made-up threads. Open `preview/index.html` in a browser and add parameters, for
example `?scenery=guild&actor=alice.bsky.social&hour=23`:

| Parameter | What it does |
| --- | --- |
| `scenery` | A scenery id: `guild`, `classic`, `neon`, `redwoods`, `beach`, `skyline`, `annex`, `school`, `startup`, `cabin`, `lair`, `spaceship`, `cafe` or `home` |
| `w`, `h` | Panel size in CSS pixels |
| `hour`, `weather`, `season`, `event`, `gag` | Time of day, weather, decorations, a gathering or a mishap |
| `actor`, `crew` | You as that handle's character; `mutuals` or `generic` |
| `cast` | That many characters from the registry stand in as mutuals |
| `petday=1` | Today is Bring Your Pet to Work Day: every mutual brings a placeholder pet (made-up mutuals without `actor`) |
| `news`, `labels=1`, `guide`, `catalog=1` | Other headlines (`mix`, `feed`), name tags, a tour step, every sprite |

To write a scenery, read [office/themes/README.md](office/themes/README.md).
Starlight Bazaar lives in `office/themes/guild/`, and the rpg.actor client in
`office/rpg/`. Changes are in [CHANGELOG.md](CHANGELOG.md).

## Attribution & License

- **[Cozy HQ](https://github.com/alexkli/bb-plugin-cozy-hq)** by Alexander
  Klimetschek (MIT): the engine, the 13 sceneries and most of what moves.
- **[Pixel Agents](https://github.com/pixel-agents-hq/pixel-agents)** by Pablo
  De Lucca (MIT): furniture sprites.
- **[rpg.actor](https://rpg.actor)**: the character registry. Characters belong
  to their players, are fetched at run time and are not in this repository.
- **Crasher TN**: ripped the Chocobo and Moogle sprite sheets. The characters
  belong to Square Enix, and this artwork is **not** covered by the MIT
  License.

Details are in [ATTRIBUTION.md](ATTRIBUTION.md). The code is under the
[MIT License](LICENSE).
