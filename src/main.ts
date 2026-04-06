import { Plugin, TFile } from 'obsidian';
import path from 'path';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { MtgCard } from 'mtg-crucible/react';

// Lazy-loaded: the main crucible entry requires @napi-rs/canvas (native)
let crucible: typeof import('mtg-crucible') | null = null;

function loadCrucible(pluginDir: string) {
  if (crucible) return;
  const modDir = path.join(pluginDir, 'node_modules');
  crucible = require(path.join(modDir, 'mtg-crucible'));
}

export default class CustomMtgPlugin extends Plugin {
  async onload() {
    this.registerMarkdownCodeBlockProcessor('custom-mtg', async (source, el, ctx) => {
      try {
        const vaultRoot = (this.app.vault.adapter as any).getBasePath();
        const pluginDir = path.join(vaultRoot, this.app.vault.configDir, 'plugins', this.manifest.id);
        loadCrucible(pluginDir);

        const cardData = crucible!.parseCard(source);

        const pluginTag = 'obsidian-custom-mtg';
        cardData.designer = cardData.designer
          ? `${cardData.designer} \u2022 ${pluginTag}`
          : pluginTag;

        if (cardData.artUrl) {
          cardData.artUrl = this.resolveArtUrl(cardData.artUrl, ctx.sourcePath);
        }
        if (cardData.linkedCard?.artUrl) {
          cardData.linkedCard.artUrl = this.resolveArtUrl(cardData.linkedCard.artUrl, ctx.sourcePath);
        }

        const rendered = await crucible!.renderCard(cardData, { quality: 'medium', format: 'jpeg', allowUnsafeArtUrls: true });
        const displayData = crucible!.toDisplayCard(rendered);

        const container = el.createDiv();
        container.addEventListener('contextmenu', (e) => e.stopPropagation());
        const root = createRoot(container);
        root.render(
          React.createElement('div', {
            style: { marginLeft: '80px' },
          },
            React.createElement(MtgCard, {
              card: displayData,
              style: { width: '300px' },
            })
          )
        );
      } catch (err) {
        const errorEl = el.createEl('pre', {
          cls: 'mtg-card-error',
          text: `Error rendering card: ${err instanceof Error ? err.message : String(err)}`,
        });
        errorEl.style.color = 'red';
        console.error('[mtg] error:', err);
      }
    });
  }

  private resolveArtUrl(artUrl: string, sourcePath: string): string {
    const match = artUrl.match(/^!?\[\[(.+?)\]\]$/);
    if (!match) {
      return artUrl;
    }

    const linkPath = match[1];
    const file = this.app.metadataCache.getFirstLinkpathDest(linkPath, sourcePath);

    if (!file || !(file instanceof TFile)) {
      throw new Error(`Could not resolve image: ${linkPath}`);
    }

    const vaultRoot = (this.app.vault.adapter as any).getBasePath();
    return path.join(vaultRoot, file.path);
  }
}
