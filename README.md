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

## Installation

This plugin is not yet in the Obsidian community plugin directory. To install manually:

1. Clone this repo into `<vault>/.obsidian/plugins/obsidian-custom-mtg`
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
