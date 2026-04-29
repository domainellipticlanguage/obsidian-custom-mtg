# Custom MTG Cards — an Obsidian plugin for designing Magic: The Gathering cards

**An Obsidian plugin for Magic: The Gathering players, designers, and homebrew set
builders.** Write a card in a Scryfall-style text spoiler inside a fenced code block
and the plugin renders it as a real-looking Magic card directly in your note. It
solves the gap between sketching card ideas in plain text and seeing them as
finished frames — without leaving your vault, opening an external editor, or
exporting images by hand.

Built on top of the [mtg-crucible](https://www.npmjs.com/package/mtg-crucible)
card rendering library.

> **Note:** this plugin depends on a native Rust binding (`@napi-rs/canvas`), so
> it is not eligible for the official Obsidian community plugin directory and is
> not installable via BRAT. See [Installation](#installation).

<img src="images/obsidian-mirror-dagger-card.png" alt="A custom Magic: The Gathering card titled 'Obsidian Mirror Dagger', rendered inside an Obsidian note" width="300">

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

### Text Format

The card definition uses a variant of the Scryfall text spoiler format. It supports additional metadata fields such as

- `Flavor Text:`
- `Art URL:` — image source for the art (see below)
- `Artist:` — artist credit
- `Designer:` — designer credit e.g. you (see [Signature](#signature) for how this resolves)
- `Rarity:` — `common`, `uncommon`, `rare`, or `mythic`

### Art URLs

The `Art URL:` field accepts:

- **Regular image URLs** — `https://example.com/art.png`
- **Obsidian image embeds** — `![[my-art.png]]` resolves to a file in your vault using Obsidian's standard linkpath resolution

### Signature

You can set a default designer credit ("signature") that gets stamped on every
card you render, so you don't have to repeat it in each code block.

Resolution order, highest priority first:

1. `Designer:` field inside the card code block
2. `signature:` key in the note's YAML frontmatter
3. Global signature from the plugin's settings tab
4. (none)

Example — set it once for an entire note via frontmatter:

```yaml
---
signature: Hass
---
```

Or set it globally in **Settings → Community plugins → Custom MTG Cards → Signature**.

### Right-click menu

Right-clicking a rendered card opens a custom menu with:

- **Download as PNG** — re-renders the card at high quality as a PNG file
- **Copy Image (PNG)** — copies the PNG to your clipboard
- **Copy Scryfall Text / Crucible Text / Scryfall JSON** — copies the structured card data

The displayed image uses JPEG for fast in-note rendering; PNG is generated on
demand when you actually need it.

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

This plugin is **not** in the Obsidian community plugin directory and **cannot**
be installed via BRAT, because the underlying renderer ships a native Rust
binding (`@napi-rs/canvas`) that the official distribution path doesn't allow.

You have to install it manually:

1. Clone this repo into your vault's plugin folder:

   ```bash
   cd <your-vault>/.obsidian/plugins
   git clone https://github.com/<your-fork>/obsidian-custom-mtg.git custom-mtg
   ```

   The directory name **must** match the `id` in `manifest.json` (`custom-mtg`).

2. Build it. This step downloads the native Rust binding and bundles the plugin:

   ```bash
   cd custom-mtg
   npm install
   npm run build
   ```

3. In Obsidian, open **Settings → Community plugins**, make sure restricted mode
   is off, then enable **Custom MTG Cards**.

If you update the plugin later, re-run `npm install && npm run build` and reload
Obsidian (Ctrl/Cmd+R).

## Development

```bash
npm install
npm run dev      # watch mode
npm run build    # type-check + production build
```

The plugin lazy-loads `mtg-crucible` from the plugin's own `node_modules` at
runtime (it depends on `@napi-rs/canvas`, a native module that can't be bundled).
React and the `MtgCard` component are bundled into `main.js`.

## Acknowledgments

This project is powered by the [mtg-crucible](https://www.npmjs.com/package/mtg-crucible) card rendering library

Magic: The Gathering is a trademark of Wizards of the Coast, LLC. This project is not affiliated with, endorsed by, or sponsored by Wizards of the Coast or Hasbro.
