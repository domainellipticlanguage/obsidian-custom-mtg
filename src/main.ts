import { App, MarkdownRenderChild, Plugin, PluginSettingTab, Setting, TFile } from 'obsidian';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { parseCard, renderCard, toDisplayCard, type CardData, type MtgCardDisplayData } from 'mtg-crucible';
import { MtgCard } from 'mtg-crucible/react';

interface CustomMtgSettings {
  signature: string;
}

const DEFAULT_SETTINGS: CustomMtgSettings = {
  signature: '',
};

const PLUGIN_TAG = 'obsidian-custom-mtg';

export default class CustomMtgPlugin extends Plugin {
  settings: CustomMtgSettings = { ...DEFAULT_SETTINGS };

  async onload() {
    await this.loadSettings();
    this.addSettingTab(new CustomMtgSettingTab(this.app, this));

    this.registerMarkdownCodeBlockProcessor('custom-mtg', async (source, el, ctx) => {
      try {
        const cardData = parseCard(source);

        const explicitDesigner = cardData.designer;
        const noteSignature = this.getNoteSignature(ctx.sourcePath);
        const resolvedSignature = explicitDesigner || noteSignature || this.settings.signature || '';
        cardData.designer = resolvedSignature ? `${resolvedSignature} • ${PLUGIN_TAG}` : PLUGIN_TAG;

        // Resolve vault image embeds to raw bytes so rendering works on every
        // platform (mobile has no filesystem paths). Remote URLs pass through.
        if (cardData.artUrl) {
          cardData.artUrl = await this.resolveArt(cardData.artUrl, ctx.sourcePath);
        }
        if (cardData.linkedCard?.artUrl) {
          cardData.linkedCard.artUrl = await this.resolveArt(cardData.linkedCard.artUrl, ctx.sourcePath);
        }

        const rendered = await renderCard(cardData, {
          quality: 'medium',
          format: 'webp',
          allowUnsafeArtUrls: true,
        });
        const displayData = toDisplayCard(rendered);

        // Wrap the React root in a render child so Obsidian unmounts it when the
        // block is re-rendered or the view closes (otherwise every re-render
        // leaks a root).
        const container = el.createDiv();
        const root = createRoot(container);
        const child = new MarkdownRenderChild(container);
        child.register(() => root.unmount());
        ctx.addChild(child);
        root.render(
          React.createElement(MtgCard, {
            card: displayData,
            className: 'custom-mtg-card',
            // Drop two built-in items: "Card Data JSON" (a mislabeled duplicate
            // of Scryfall JSON — we append a real crucible-format export below)
            // and "Copy Card Image". Everything else stays.
            hideMenuItems: ['copy-card-json', 'copy-image'],
            extraMenuItems: [
              { label: 'Copy Crucible JSON', action: () => this.copyCrucibleJson(displayData) },
            ],
          }),
        );
      } catch (err) {
        el.createEl('pre', {
          cls: 'mtg-card-error',
          text: `Error rendering card: ${err instanceof Error ? err.message : String(err)}`,
        });
        console.error('[mtg] error:', err);
      }
    });
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  private getNoteSignature(sourcePath: string): string | undefined {
    if (!sourcePath) return undefined;
    const file = this.app.vault.getAbstractFileByPath(sourcePath);
    if (!(file instanceof TFile)) return undefined;
    const fm = this.app.metadataCache.getFileCache(file)?.frontmatter;
    const sig = fm?.signature;
    return typeof sig === 'string' && sig.trim() ? sig.trim() : undefined;
  }

  /**
   * Turn an `Art URL:` value into something the renderer can load. Obsidian
   * embeds (`![[art.png]]` / `[[art.png]]`) are read from the vault as raw
   * bytes — the renderer accepts a `Uint8Array` and decodes it via an in-memory
   * Blob, which works on desktop and mobile alike. Anything else (an http(s)
   * URL) is left untouched.
   */
  private async resolveArt(artUrl: CardData['artUrl'], sourcePath: string): Promise<CardData['artUrl']> {
    if (typeof artUrl !== 'string') return artUrl;

    const match = artUrl.match(/^!?\[\[(.+?)\]\]$/);
    if (!match) return artUrl;

    const linkPath = match[1];
    const file = this.app.metadataCache.getFirstLinkpathDest(linkPath, sourcePath);
    if (!file || !(file instanceof TFile)) {
      throw new Error(`Could not resolve image: ${linkPath}`);
    }

    const bytes = await this.app.vault.readBinary(file);
    return new Uint8Array(bytes);
  }

  /**
   * Copy the card's crucible-format data as JSON. Derived by re-parsing the
   * canonical crucible text rather than serializing the live card object, which
   * carries resolved art bytes we don't want dumped into the clipboard.
   */
  private copyCrucibleJson(displayData: MtgCardDisplayData) {
    navigator.clipboard.writeText(JSON.stringify(parseCard(displayData.crucibleText), null, 2));
  }
}

class CustomMtgSettingTab extends PluginSettingTab {
  plugin: CustomMtgPlugin;

  constructor(app: App, plugin: CustomMtgPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName('Signature')
      .setDesc('Default designer credit shown on rendered cards. Override per-note by adding a `signature:` key to the note\'s YAML frontmatter, or per-card with a `Designer:` field in the code block.')
      .addText(text => text
        .setPlaceholder('e.g. Hass')
        .setValue(this.plugin.settings.signature)
        .onChange(async (value) => {
          this.plugin.settings.signature = value;
          await this.plugin.saveSettings();
        }));
  }
}
