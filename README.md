# obsidian-custom-mtg

An Obsidian plugin for rendering custom Magic: The Gathering cards inside your notes, powered by [mtg-crucible](https://www.npmjs.com/package/mtg-crucible).

## Usage

Write a fenced code block with the language `custom-mtg`:

````markdown
```custom-mtg
Obsidian Mirror Dagger {2}{U/B}
Artifact — Equipment
Equipped creature gets +1/+1 and has deathtouch.
Whenever equipped creature deals combat damage to a player, draw a card.
Equip {2}
Flavor Text: Sharpen your thinking. Spark ideas.
Art URL: ![[obsidian-dagger.png]]
Designer: DEL
Artist: Nano Banana 2
```
````

The block is replaced with a rendered card when the note is viewed.

<img src="images/obsidian-mirror-dagger-card.png" alt="Obsidian Mirror Dagger" width="300">

### Text Format

The card definition uses a variant of the Scryfall text spoiler format. It supports additional metadata fields such as

- `Flavor Text:`
- `Art URL:` — image source for the art (see below)
- `Artist:` — artist credit
- `Designer:` — designer credit e.g. You
- `Rarity:` — `common`, `uncommon`, `rare`, or `mythic`

### Art URLs

The `Art URL:` field accepts:

- **Regular image URLs** — `https://example.com/art.png`
- **Obsidian image embeds** — `![[my-art.png]]` resolves to a file in your vault using Obsidian's standard linkpath resolution

### Complex Cards

Supports most card types, including dual faced, etc. For a full list see [mtg-crucible documentation](https://www.npmjs.com/package/mtg-crucible).

You can do custom frames by using custom frame styling, like

- Frame Color: Red and Blue
- Frame Effect: Nyx
- Accent Color: Green
- Name Line Color: Blue and Red
- Type Line Color: White
- PT Box Color: Black

An example of using Frame Color to show Mardu colors instead of the standard gold frame:

````
```custom-mtg
Sundering of the Iron Throne {2}{R}{W}{B}
Battle - Siege
(As a Siege enters, choose an opponent to protect it. You and others can attack it. When it's defeated, exile it, then cast it transformed.)
When Sundering of the Iron Throne enters, create a 1/1 white Human Soldier creature token with vigilance, a 1/1 red Goblin Warrior creature token with haste, and a 1/1 black Human Rogue creature token with deathtouch.
Defense: 4
Rarity: Rare
Art URL: ![[battle-front.png]]
Frame Color: Red, White, and Black
----
Korvash of the Reclaimed Throne
Legendary Creature — Human Noble
Color Indicator: White, Black, and Red
Vigilance, deathtouch, lifelink
Whenever a creature you control deals combat damage to a player, that player loses 2 life and you gain 2 life.
4/4
Art URL: ![[battle-back.png]]
Flavor Text: One survivor. One crown. One throne, welded back together with blood and iron.
Frame Color: Red, White, and Black
```
````

<img src="images/sundering-of-the-iron-throne.png" alt="Sundering of the Iron Throne" height="300">


<img src="images/korvash-of-the-reclaimed-throne.png" alt="Korvash of the Reclaimed Throne" width="300">

## Installation

This plugin is not yet in the Obsidian community plugin directory. To install manually:

1. Clone this repo into `<vault>/.obsidian/plugins/custom-mtg`
2. Run `npm install` and `npm run build` inside the plugin directory
3. Enable "Custom MTG Cards" in Obsidian's Community Plugins settings

## Development

```bash
npm install
npm run dev      # watch mode
npm run build    # type-check + production build
```

The plugin lazy-loads `mtg-crucible` from the plugin's own `node_modules` at runtime (it depends on `@napi-rs/canvas`, a native module that can't be bundled). React and the `MtgCard` component are bundled into `main.js`.

## Acknowledgments

This project is powered by the [mtg-crucible](https://www.npmjs.com/package/mtg-crucible) card rendering library

Magic: The Gathering is a trademark of Wizards of the Coast, LLC. This project is not affiliated with, endorsed by, or sponsored by Wizards of the Coast or Hasbro.
