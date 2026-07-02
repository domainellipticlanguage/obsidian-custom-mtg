# Custom MTG Cards — an Obsidian plugin for designing Magic: The Gathering cards

**An Obsidian plugin for Magic: The Gathering players, designers, and homebrew set
builders.** Write a card in a Scryfall-style text spoiler inside a fenced code block
and the plugin renders it as a real-looking Magic card directly in your note. It
solves the gap between sketching card ideas in plain text and seeing them as
finished frames — without leaving your vault, opening an external editor, or
exporting images by hand.

Built on top of the [mtg-crucible](https://www.npmjs.com/package/mtg-crucible)
card rendering library.

Cards are rendered entirely client-side — in the browser/WebView, with no native
binaries, no local server, and no Node.js APIs — so the plugin works on **desktop
and mobile** alike.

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

Right-clicking a rendered card opens the menu provided by the `mtg-crucible`
card component:

- **Download Image** — saves the rendered card image
- **Copy Card Image** — copies the card image (as PNG) to your clipboard
- **Copy Image URL** — copies the image data URL
- **Copy Scryfall Text / Crucible Text** — copies the structured card text
- **Copy Scryfall JSON** — copies the card data as Scryfall JSON
- **Copy Crucible JSON** — copies the card data in `mtg-crucible`'s own format

Cards are displayed as compact WebP images for fast in-note rendering.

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

## Network use

Cards are rendered locally in your browser/WebView. To draw them, the renderer
fetches a small number of static **frame, mana-symbol, set-symbol, and font
assets** on demand from the `mtg-crucible` library's public asset CDN
(Cloudflare Pages):

```
https://mtg-crucible-assets-v<N>.pages.dev/...
```

Only the few assets each card actually needs are requested, and the WebView's
HTTP cache handles repeats. No card data, note content, or personal information
is ever sent anywhere — the requests are plain `GET`s for static image and font
files. An internet connection is required the first time a given asset is used.

If you also reference remote art via an `Art URL:` (an `https://…` link), that
image is fetched from wherever you point it, exactly as a normal `<img>` would.
Art added as a vault embed (`![[art.png]]`) is read locally and never leaves your
device.

## Installation

> **Status:** this plugin is not yet in the official community plugin directory —
> it's pending submission. Until it's accepted, install it with BRAT or manually
> (both below).

### Install via BRAT (recommended while in beta)

[BRAT](https://github.com/TfTHacker/obsidian42-brat) ("Beta Reviewers Auto-update
Tool") installs plugins straight from a GitHub repo and keeps them updated —
handy before this plugin is in the official directory.

1. Install and enable the **BRAT** plugin from the community directory.
2. Run the command **BRAT: Add a beta plugin for testing**.
3. Enter this repo URL: `https://github.com/domainellipticlanguage/obsidian-custom-mtg`
4. BRAT downloads the latest release; enable **Custom MTG Cards** in
   **Settings → Community plugins**. It works on desktop and mobile.

### From the Community Plugins directory (once accepted)

Open **Settings → Community plugins → Browse**, search for **Custom MTG Cards**,
install, and enable it. Works on desktop and mobile.

### Manual install

1. Download `main.js`, `manifest.json`, and `styles.css` from a release.
2. Copy them into `<your-vault>/.obsidian/plugins/custom-mtg/` (the folder name
   **must** match the `id` in `manifest.json`).
3. In Obsidian, open **Settings → Community plugins**, make sure restricted mode
   is off, then enable **Custom MTG Cards**.

## Development

```bash
npm install
npm run dev      # watch mode
npm run build    # type-check + production build
```

The renderer (`mtg-crucible`) is bundled into `main.js` using its **browser**
build — no native modules, no Node.js APIs — so the same bundle runs on desktop
and mobile. There is no separate runtime dependency to install into the vault.

## License

Released under the [MIT License](LICENSE).

## Acknowledgments

This project is powered by the [mtg-crucible](https://www.npmjs.com/package/mtg-crucible) card rendering library

Magic: The Gathering is a trademark of Wizards of the Coast, LLC. This project is not affiliated with, endorsed by, or sponsored by Wizards of the Coast or Hasbro.
