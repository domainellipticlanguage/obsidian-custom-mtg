import { Plugin, TFile } from 'obsidian';
import path from 'path';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { MtgCard } from '@domainellipticlanguage/mtg-crucible/react';

// Lazy-loaded: the main crucible entry requires @napi-rs/canvas (native)
let crucible: typeof import('@domainellipticlanguage/mtg-crucible') | null = null;

function loadCrucible(pluginDir: string) {
  if (crucible) return;
  const modDir = path.join(pluginDir, 'node_modules');
  crucible = require(path.join(modDir, '@domainellipticlanguage', 'mtg-crucible'));
}

export default class CustomMtgPlugin extends Plugin {
  async onload() {
    this.registerMarkdownCodeBlockProcessor('mtg', async (source, el, ctx) => {
      try {
        const vaultRoot = (this.app.vault.adapter as any).getBasePath();
        const pluginDir = path.join(vaultRoot, this.app.vault.configDir, 'plugins', this.manifest.id);
        loadCrucible(pluginDir);

        const cardData = crucible!.parseCard(source);

        if (cardData.artUrl) {
          cardData.artUrl = await this.resolveArtUrl(cardData.artUrl, ctx.sourcePath);
        }
        if (cardData.linkedCard?.artUrl) {
          cardData.linkedCard.artUrl = await this.resolveArtUrl(cardData.linkedCard.artUrl, ctx.sourcePath);
        }

        const rendered = await crucible!.renderCard(cardData);
        const displayData = crucible!.toDisplayCard(rendered);

        const container = el.createDiv();
        const root = createRoot(container);
        root.render(
          React.createElement('div', {
            style: { marginLeft: '140px', marginRight: '140px' },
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

  private async resolveArtUrl(artUrl: string, sourcePath: string): Promise<string> {
    const match = artUrl.match(/^!?\[\[(.+?)\]\]$/);
    if (!match) {
      return artUrl;
    }

    const linkPath = match[1];
    const file = this.app.metadataCache.getFirstLinkpathDest(linkPath, sourcePath);

    if (!file || !(file instanceof TFile)) {
      throw new Error(`Could not resolve image: ${linkPath}`);
    }

    const arrayBuffer = await this.app.vault.readBinary(file);
    const base64 = Buffer.from(new Uint8Array(arrayBuffer)).toString('base64');

    const ext = file.extension.toLowerCase();
    const mimeTypes: Record<string, string> = {
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      gif: 'image/gif',
      webp: 'image/webp',
      svg: 'image/svg+xml',
    };
    const mime = mimeTypes[ext] || 'image/png';

    return `data:${mime};base64,${base64}`;
  }
}
