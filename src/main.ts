import { App, Notice, Plugin, PluginSettingTab, Setting, TFile } from 'obsidian';
import path from 'path';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { MtgCard } from 'mtg-crucible/react';

interface CustomMtgSettings {
  signature: string;
}

const DEFAULT_SETTINGS: CustomMtgSettings = {
  signature: '',
};

let crucible: typeof import('mtg-crucible') | null = null;

function loadCrucible(pluginDir: string) {
  if (crucible) return;
  const modDir = path.join(pluginDir, 'node_modules');
  crucible = require(path.join(modDir, 'mtg-crucible'));
}

export default class CustomMtgPlugin extends Plugin {
  settings: CustomMtgSettings = { ...DEFAULT_SETTINGS };

  async onload() {
    await this.loadSettings();
    this.addSettingTab(new CustomMtgSettingTab(this.app, this));

    this.registerMarkdownCodeBlockProcessor('custom-mtg', async (source, el, ctx) => {
      try {
        const vaultRoot = (this.app.vault.adapter as any).getBasePath();
        const pluginDir = path.join(vaultRoot, this.app.vault.configDir, 'plugins', this.manifest.id);
        loadCrucible(pluginDir);

        const cardData = crucible!.parseCard(source);

        const explicitDesigner = cardData.designer;
        const noteSignature = this.getNoteSignature(ctx.sourcePath);
        const resolvedSignature = explicitDesigner || noteSignature || this.settings.signature || '';

        const pluginTag = 'obsidian-custom-mtg';
        cardData.designer = resolvedSignature
          ? `${resolvedSignature} • ${pluginTag}`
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
        // Block the contextmenu event from reaching MtgCard's React handler AND
        // from bubbling up to Obsidian. Capture phase + stopImmediatePropagation
        // beats React's delegated bubble-phase listener attached at this same node.
        container.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          e.stopImmediatePropagation();
          this.showCardMenu(e, cardData, displayData);
        }, true);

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

  private async renderPng(cardData: any): Promise<{ frontUrl: string; backUrl?: string }> {
    const rendered = await crucible!.renderCard(cardData, { quality: 'high', format: 'png', allowUnsafeArtUrls: true });
    const front = `data:image/png;base64,${rendered.frontFace.toString('base64')}`;
    const back = rendered.backFace ? `data:image/png;base64,${rendered.backFace.toString('base64')}` : undefined;
    return { frontUrl: front, backUrl: back };
  }

  private showCardMenu(e: MouseEvent, cardData: any, displayData: any) {
    const existing = document.querySelector('.custom-mtg-menu');
    if (existing) existing.remove();

    const menu = document.createElement('div');
    menu.className = 'custom-mtg-menu';
    Object.assign(menu.style, {
      position: 'fixed',
      left: `${e.clientX}px`,
      top: `${e.clientY}px`,
      zIndex: '10000',
      background: '#2a2a2a',
      border: '1px solid #444',
      borderRadius: '6px',
      padding: '4px 0',
      boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
      minWidth: '180px',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: '13px',
      color: '#e0e0e0',
    } as Partial<CSSStyleDeclaration>);

    const close = () => {
      menu.remove();
      document.removeEventListener('mousedown', onOutside, true);
      document.removeEventListener('keydown', onKey, true);
    };
    const onOutside = (ev: MouseEvent) => {
      if (!menu.contains(ev.target as Node)) close();
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') close();
    };

    const items: { label: string; action: () => void | Promise<void> }[] = [
      { label: 'Download as PNG', action: () => this.downloadPng(cardData, displayData) },
      { label: 'Copy Image (PNG)', action: () => this.copyPng(cardData, displayData) },
      { label: 'Copy Scryfall Text', action: () => this.copyText(displayData.scryfallText) },
      { label: 'Copy Crucible Text', action: () => this.copyText(displayData.crucibleText) },
      { label: 'Copy Scryfall JSON', action: () => this.copyText(displayData.scryfallJson) },
    ];

    for (const item of items) {
      const row = document.createElement('div');
      row.textContent = item.label;
      Object.assign(row.style, {
        padding: '6px 14px',
        cursor: 'pointer',
        transition: 'background 0.1s',
      } as Partial<CSSStyleDeclaration>);
      row.addEventListener('mouseenter', () => { row.style.background = '#3a3a5a'; });
      row.addEventListener('mouseleave', () => { row.style.background = 'transparent'; });
      row.addEventListener('click', async () => {
        close();
        try {
          await item.action();
        } catch (err) {
          console.error('[mtg] menu action failed:', err);
          new Notice(`Action failed: ${err instanceof Error ? err.message : String(err)}`);
        }
      });
      menu.appendChild(row);
    }

    document.body.appendChild(menu);
    // Defer outside-click listeners so the current contextmenu event doesn't immediately close the menu.
    setTimeout(() => {
      document.addEventListener('mousedown', onOutside, true);
      document.addEventListener('keydown', onKey, true);
    }, 0);
  }

  private copyText(text: string) {
    navigator.clipboard.writeText(text);
  }

  private slugify(s: string): string {
    return s.replace(/[^a-z0-9]+/gi, '-').toLowerCase().replace(/^-+|-+$/g, '');
  }

  private async downloadPng(cardData: any, displayData: any) {
    const { frontUrl, backUrl } = await this.renderPng(cardData);
    const isSingleImageMultiFace = !displayData.backFaceImageUrl && !!displayData.backFaceName;
    const frontName = isSingleImageMultiFace
      ? `${displayData.name}--${displayData.backFaceName}`
      : displayData.name;
    this.triggerDownload(frontUrl, `${this.slugify(frontName)}.png`);
    if (backUrl && displayData.backFaceName) {
      this.triggerDownload(backUrl, `${this.slugify(displayData.backFaceName)}.png`);
    }
  }

  private triggerDownload(dataUrl: string, filename: string) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    a.click();
  }

  private async copyPng(cardData: any, displayData: any) {
    const { frontUrl } = await this.renderPng(cardData);
    const blob = await (await fetch(frontUrl)).blob();
    await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
    new Notice(`Copied ${displayData.name} (PNG)`);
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
