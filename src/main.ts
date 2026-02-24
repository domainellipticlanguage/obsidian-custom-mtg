import { Plugin } from 'obsidian';

// Dynamic path prevents esbuild from bundling mtg-crucible,
// so its __dirname resolves correctly for assets/fonts at runtime
const CRUCIBLE_PATH = ['/Users/nathandunn/Projects', 'mtg-crucible'].join('/');
const crucible = require(CRUCIBLE_PATH);

export default class CustomMtgPlugin extends Plugin {
  async onload() {
    this.registerMarkdownCodeBlockProcessor('mtg', async (source, el) => {
      try {
        const buffer = await crucible.renderFromText(source);

        const base64 = buffer.toString('base64');
        const img = el.createEl('img', {
          attr: {
            src: `data:image/png;base64,${base64}`,
          },
        });
        img.style.maxWidth = '350px';
        img.style.height = 'auto';
      } catch (err) {
        const errorEl = el.createEl('pre', {
          cls: 'mtg-card-error',
          text: `Error rendering card: ${err instanceof Error ? err.message : String(err)}`,
        });
        errorEl.style.color = 'red';
      }
    });
  }
}
