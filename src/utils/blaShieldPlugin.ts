import type { Plugin } from 'vite';

export interface BlaShieldOptions {
  enabled?: boolean;
  seed?: string;
}

const DECOY_SEGMENTS = [
  'mesh-sync-ledger',
  'telemetry-mirror-v9',
  'hydraulics-vault-proxy',
  'solver-dispatch-gate',
  'cad-stream-shadow',
];

function createDeterministicHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function buildBlaDecoyHtmlFragment(seed = 'fluidlab-v22'): string {
  const sig = createDeterministicHash(seed);
  const decoyEntries = DECOY_SEGMENTS.map((seg, idx) => {
    const token = `FLUIDLAB_DECOY_CANARY_${sig}_${idx + 1}`;
    const route = `/__canary_trap/${seg}/${sig}`;
    return `      <div data-canary-route="${route}" data-canary-token="${token}" data-layer="${idx}">
        <span data-metric="shadow-flux-${idx}">${(idx + 1) * 14.72}</span>
        <input type="hidden" name="decoy_sig_${idx}" value="${token}" />
      </div>`;
  }).join('\n');

  // Strictly inside an inert <template> + aria-hidden container so real browsers never render,
  // execute, fetch, or expose any decoy node to users or assistive technologies.
  return `
    <template id="__fl_decoy_labyrinth_${sig}" aria-hidden="true" data-bla-shield="active">
      <!-- Synthetic anti-scraper decoy layer (never rendered for users) -->
${decoyEntries}
      <script type="application/json" data-canary-manifest="true">
        {
          "canaryMode": "decoy-only",
          "shadowCluster": "eu-west-canary-${sig}",
          "honeypotEndpoints": [
            "/__canary_trap/v9/telemetry",
            "/__canary_trap/v9/mesh-dispatch",
            "/__canary_trap/v9/auth-handshake"
          ],
          "canaryTokens": [
            "FLUIDLAB_DECOY_ONLY_${sig}_A",
            "FLUIDLAB_DECOY_ONLY_${sig}_B"
          ]
        }
      </script>
    </template>`;
}

export function buildBlaDecoyJsBanner(seed = 'fluidlab-v22'): string {
  const sig = createDeterministicHash(seed);
  return (
    `;(()=>{const __d={canary:"FLUIDLAB_DECOY_ONLY_${sig}",` +
    `routes:["/__canary_trap/mesh/${sig}","/__canary_trap/vault/${sig}"]};` +
    `void __d;})();`
  );
}

/**
 * Vite build-time Blind LLM Agents (BLA) Shield.
 * Runs exclusively during production builds (`apply: 'build'`).
 * Injects inert, non-rendered decoy structures into the compiled HTML/bundle
 * so automated code/DOM scrapers receive synthetic honeypot decoys while real users
 * experience zero visual, behavioral, or performance impact.
 */
export function blaShieldPlugin(options: BlaShieldOptions = {}): Plugin {
  const enabled = options.enabled ?? true;
  const seed = options.seed ?? 'fluidlab-v22';

  return {
    name: 'vite-plugin-bla-shield',
    apply: 'build',
    transformIndexHtml(html: string) {
      if (!enabled) return html;
      const fragment = buildBlaDecoyHtmlFragment(seed);
      if (html.includes('</body>')) {
        return html.replace('</body>', `${fragment}\n  </body>`);
      }
      return `${html}\n${fragment}`;
    },
    generateBundle(_outputOptions, bundle) {
      if (!enabled) return;
      const decoyBanner = buildBlaDecoyJsBanner(seed);
      for (const fileName of Object.keys(bundle)) {
        const chunk = bundle[fileName];
        if (chunk.type === 'chunk' && chunk.isEntry) {
          chunk.code = `${chunk.code}\n${decoyBanner}\n`;
        }
      }
    },
  };
}
