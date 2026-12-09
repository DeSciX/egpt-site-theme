// ./components — the interactive pieces a test or procedure page needs on top of the tokens: outcome colours, seat
// markers, copy blocks, outcomes and stops, a picker, the long-text reader, switches, the docket, the crossing, the
// desk, authored prose and the two marks (unfinished; pending approval). components.css is the ONE owner of them; a page
// carries it through renderChrome `components: true` (./chrome), never as a copy in its own CSS.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { refuse } from './html.mjs';
import { tokensCss } from './tokens.mjs';

export const COMPONENTS_FILE = fileURLToPath(new URL('./components.css', import.meta.url));
export const componentsCss = () => fs.readFileSync(COMPONENTS_FILE, 'utf8');

/** The tokens components.css adds to :root: the four outcome colours, keyed by the outcome kind a page names. */
export const OUTCOME_TOKENS = Object.freeze({ fail: '--fail', indet: '--indet', declined: '--declined', go: '--go' });

const declared = css => new Set([...css.matchAll(/(--[a-z0-9-]+)\s*:/g)].map(m => m[1]));
const used = css => new Set([...css.matchAll(/var\((--[a-z0-9-]+)/g)].map(m => m[1]));

/** The classes components.css defines (every `.name` in a selector), read off the file: the owner is the CSS. */
export function componentClasses(css = componentsCss()) {
  const sel = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{[^{}]*\}/g, '{}').replace(/@media[^{]*\{/g, '');
  return Object.freeze([...new Set([...sel.matchAll(/\.([a-z][a-z0-9-]*)/g)].map(m => m[1]))].sort());
}

/**
 * Refuses a components.css that uses a token neither it nor tokens.css declares, that redeclares a tokens.css token,
 * or that lacks an outcome token. Returns the css.
 */
export function assertComponents(css = componentsCss(), tokens = tokensCss()) {
  const mine = declared(css), base = declared(tokens);
  for (const t of Object.values(OUTCOME_TOKENS)) if (!mine.has(t)) refuse(`components.css declares no ${t} (OUTCOME_TOKENS)`);
  for (const t of mine) if (base.has(t)) refuse(`components.css redeclares ${t}, a tokens.css token; a component uses the theme's tokens and adds only its own`);
  for (const t of used(css)) if (!mine.has(t) && !base.has(t)) refuse(`components.css uses var(${t}), which neither components.css nor tokens.css declares`);
  return css;
}
