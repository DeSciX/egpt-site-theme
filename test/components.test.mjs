// The components (README "Components"): components.css is opt-in through renderChrome `components: true`, placed after
// the tokens and before the app's CSS; without it the chrome's CSS is unchanged byte for byte. Every gate below is shown
// red on a planted fault.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { renderChrome, normalizeChrome, fontsCss } from '../src/chrome.mjs';
import { tokensCss } from '../src/tokens.mjs';
import { componentsCss, componentClasses, assertComponents, OUTCOME_TOKENS, COMPONENTS_FILE } from '../src/components.mjs';
import { assertNoRemote } from '../src/gates.mjs';

const CHROME = {
  brand: { name: 'Brand', tag: 'tag' },
  nav: [{ text: 'One', href: '#one' }],
  footer: { name: 'Foot', tag: 'foot tag', links: [{ text: 'Home', href: '#top' }], legal_html: 'Legal.' },
};
const README = fs.readFileSync(path.join(path.dirname(COMPONENTS_FILE), '..', 'README.md'), 'utf8');

test('components: off by default, the chrome CSS is fonts + tokens exactly; on, the components sit after the tokens and before the app CSS', () => {
  assert.equal(renderChrome(CHROME).css, `${fontsCss()}${tokensCss()}`, 'no components: byte for byte the CSS before this export');
  const on = renderChrome({ ...CHROME, components: true, app_css: { name: 'app', css: '.x{color:red}' } }).css;
  const iTok = on.indexOf(':root{'), iComp = on.indexOf(`/* components */\n${componentsCss()}`), iApp = on.indexOf('/* app */');
  assert.ok(iTok >= 0 && iComp > iTok && iApp > iComp, 'tokens, then components, then the app CSS');
  assert.equal(on.split('/* components */').length, 2, 'once');
});

test('components: normalizeChrome takes only true; anything else refuses', () => {
  assert.equal(normalizeChrome({ ...CHROME, components: true }).components, true);
  assert.equal(normalizeChrome(CHROME).components, false);
  for (const v of ['yes', 1, false, {}]) assert.throws(() => normalizeChrome({ ...CHROME, components: v }), /components is true/);
});

test('components.css: declares the four outcome tokens, redeclares no theme token, uses no undeclared token, loads nothing remote', () => {
  const css = componentsCss();
  assert.doesNotThrow(() => assertComponents(css));
  assert.doesNotThrow(() => assertNoRemote(css, 'components.css'));
  for (const t of Object.values(OUTCOME_TOKENS)) assert.match(css, new RegExp(`${t}:#[0-9a-f]{6}`));
  // negative controls, each planted in a copy
  assert.throws(() => assertComponents(css.replace('--go:#7fd8a8;', '')), /declares no --go/);
  assert.throws(() => assertComponents(css + '\n.y{color:var(--nowhere)}'), /var\(--nowhere\)/);
  assert.throws(() => assertComponents(css.replace(':root{', ':root{--cyan:#000;')), /redeclares --cyan/);
  assert.throws(() => assertNoRemote(css + '\n@import "https://x.example/a.css";', 'components.css'), /another origin/);
});

test('components: the README table names exactly the classes the CSS defines', () => {
  const sec = README.split('## Components')[1].split('\n## ')[0];
  const named = new Set([...sec.matchAll(/`([^`]+)`/g)].filter(m => !/\.(?:css|mjs)$/.test(m[1])).flatMap(m => [...m[1].matchAll(/\.([a-z][a-z0-9-]*)/g)].map(x => x[1])));
  const defined = componentClasses();
  assert.deepEqual(defined.filter(c => !named.has(c)), [], 'a class the CSS defines and the README does not name');
  assert.deepEqual([...named].filter(c => !defined.includes(c)).sort(), [], 'a class the README names and the CSS does not define');
  // negative control: a class added to the CSS alone is caught
  assert.ok(componentClasses(componentsCss() + '\n.brandnew{}').includes('brandnew'));
});

test('components: the picker is never a scroll box of its own, so no row is cut (every row sits in the page flow)', () => {
  const rule = /(?:^|\n)\.picker\{([^}]*)\}/.exec(componentsCss());
  assert.ok(rule, 'a .picker rule');
  assert.doesNotMatch(rule[1], /max-height|overflow/, '.picker sets no max-height or overflow');
  assert.match('.picker{display:grid;max-height:520px;overflow:auto}', /max-height|overflow/, 'negative control: the old rule is caught');
});
