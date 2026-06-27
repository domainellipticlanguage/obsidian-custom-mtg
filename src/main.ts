import { App, Notice, Plugin, PluginSettingTab, Setting, TFile } from 'obsidian';
import {
  parseCard,
  renderCard,
  toDisplayCard,
  toBlob,
  type CardData,
  type MtgCardDisplayData,
  type Rotation,
} from 'mtg-crucible';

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

        this.renderCardEl(el, cardData, displayData);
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
   * Build the in-note card display from ready-to-use data URLs. No React — just
   * an `<img>` per face inside a 3D viewport. Multi-state cards (DFC flip,
   * sideways battles/sagas/aftermath) advance through their rotations on click.
   */
  private renderCardEl(el: HTMLElement, cardData: CardData, card: MtgCardDisplayData) {
    const rotations: Rotation[] = card.rotations?.length ? card.rotations : [{ x: 0, y: 0, z: 0 }];
    const hasMultipleStates = rotations.length > 1;
    let rotationIndex = 0;

    const wrapper = el.createDiv({ cls: 'custom-mtg-wrapper' });
    wrapper.style.marginLeft = '80px';

    const root = wrapper.createDiv({ cls: 'mtg-card' });
    Object.assign(root.style, { display: 'inline-block', position: 'relative', width: '300px' });

    const viewport = root.createDiv({ cls: 'mtg-card-viewport' });
    Object.assign(viewport.style, {
      perspective: '1000px',
      aspectRatio: '5 / 7',
      cursor: hasMultipleStates ? 'pointer' : 'default',
    } as Partial<CSSStyleDeclaration>);

    const transform = viewport.createDiv({ cls: 'mtg-card-transform' });
    Object.assign(transform.style, {
      position: 'relative',
      width: '100%',
      height: '100%',
      transformStyle: 'preserve-3d',
      transition: 'transform 0.5s ease-in-out',
    } as Partial<CSSStyleDeclaration>);

    const faceStyle: Partial<CSSStyleDeclaration> = {
      position: 'absolute',
      width: '100%',
      height: '100%',
      borderRadius: '16px',
      boxShadow: '0 0 0 1px #555',
      backfaceVisibility: card.backFaceImageUrl ? 'hidden' : 'visible',
    };

    const front = transform.createEl('img', { cls: 'mtg-card-face mtg-card-front' });
    front.src = card.frontFaceImageUrl;
    front.alt = card.name;
    front.draggable = false;
    Object.assign(front.style, faceStyle);

    if (card.backFaceImageUrl) {
      const back = transform.createEl('img', { cls: 'mtg-card-face mtg-card-back' });
      back.src = card.backFaceImageUrl;
      back.alt = card.backFaceName ?? card.name;
      back.draggable = false;
      Object.assign(back.style, { ...faceStyle, transform: 'rotateY(180deg)' });
    }

    const applyRotation = () => {
      const r = rotations[rotationIndex] ?? { x: 0, y: 0, z: 0 };
      const parts: string[] = [];
      if (r.x) parts.push(`rotateX(${r.x}deg)`);
      if (r.y) parts.push(`rotateY(${r.y}deg)`);
      if (r.z) parts.push(`rotateZ(${r.z}deg)`);
      transform.style.transform = parts.join(' ') || 'none';
    };
    applyRotation();

    if (hasMultipleStates) {
      viewport.addEventListener('click', () => {
        rotationIndex = (rotationIndex + 1) % rotations.length;
        applyRotation();
      });
    }

    // Custom right-click menu. Capture phase + stopImmediatePropagation so the
    // event never bubbles up to Obsidian's own editor context menu.
    root.addEventListener(
      'contextmenu',
      (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.showCardMenu(e, cardData, card);
      },
      true,
    );
  }

  private showCardMenu(e: MouseEvent, cardData: CardData, displayData: MtgCardDisplayData) {
    document.querySelector('.custom-mtg-menu')?.remove();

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

  /** Re-render as PNG (for download/copy) and return per-face object URLs. */
  private async renderPng(cardData: CardData): Promise<{ front: string; back?: string }> {
    const rendered = await renderCard(cardData, { quality: 'medium', format: 'png', allowUnsafeArtUrls: true });
    const front = URL.createObjectURL(toBlob(rendered.frontFace, 'png'));
    const back = rendered.backFace ? URL.createObjectURL(toBlob(rendered.backFace, 'png')) : undefined;
    return { front, back };
  }

  private async downloadPng(cardData: CardData, displayData: MtgCardDisplayData) {
    const { front, back } = await this.renderPng(cardData);
    const isSingleImageMultiFace = !displayData.backFaceImageUrl && !!displayData.backFaceName;
    const frontName = isSingleImageMultiFace
      ? `${displayData.name}--${displayData.backFaceName}`
      : displayData.name;
    this.triggerDownload(front, `${this.slugify(frontName)}.png`);
    if (back && displayData.backFaceName) {
      this.triggerDownload(back, `${this.slugify(displayData.backFaceName)}.png`);
    }
  }

  private triggerDownload(url: string, filename: string) {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    // Revoke after the click has had a chance to start the download.
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  private async copyPng(cardData: CardData, displayData: MtgCardDisplayData) {
    const rendered = await renderCard(cardData, { quality: 'medium', format: 'png', allowUnsafeArtUrls: true });
    const blob = toBlob(rendered.frontFace, 'png');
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
