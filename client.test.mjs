import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('./client.js', import.meta.url), 'utf8');
// The host SDK owns this built-in card; family-cards must not replace it.
const builtinToolCards = new Set(['session_search']);
function mount() {
  let plugin;
  runInNewContext(source, {
    window: { __ModuleLoader__: { load({ factory }) {
      plugin = factory(name => {
        assert.equal(name, 'react');
        return { createElement: (type, props, children) => ({ type, props, children }) };
      });
    } } },
  });
  const builtin = () => null;
  const cards = new Map([['session_search', builtin]]);
  plugin.apply({ slots: {
    inject(name, callback) { assert.equal(name, 'tool.call.toolview'); callback(); },
    register({ name, key }, card) {
      assert.equal(name, 'tool.call.toolview');
      assert.equal(cards.has(key), false, `duplicate card: ${key}`);
      cards.set(key, card);
    },
  } });
  return { cards, builtin };
}

test('family cards coexist with the native session_search card', () => {
  const { cards, builtin } = mount();
  assert.equal(cards.size, 17);
  assert.equal(cards.get('session_search'), builtin);
  assert.equal(typeof cards.get('transcript_search'), 'function');
  assert.equal(typeof cards.get('quota_meter'), 'function');
});

test('family cards cover every tool named by the canonical catalog', { skip: !process.env.DSH_FAMILY_CATALOG }, () => {
  const catalog = JSON.parse(readFileSync(process.env.DSH_FAMILY_CATALOG, 'utf8'));
  const catalogTools = new Set();
  for (const plugin of catalog.plugins) {
    if (plugin.listed === false) continue;
    // Catalog entry strings use backticked snake_case identifiers for tool calls;
    // slash-prefixed command names and prose are intentionally ignored.
    for (const entries of [plugin.entries, plugin.featuredEntries]) {
      if (typeof entries !== 'string') continue;
      for (const [, name] of entries.matchAll(/`([^`]+)`/g)) {
        if (/^[a-z][a-z0-9_]*$/.test(name)) catalogTools.add(name);
      }
    }
  }

  const { cards } = mount();
  const missing = [...catalogTools]
    .filter((name) => !builtinToolCards.has(name) && !cards.has(name))
    .sort();
  assert.deepEqual(missing, [], `missing family tool cards: ${missing.join(', ')}`);
});

test('running and completed quota cards expose state and text content', () => {
  const card = mount().cards.get('quota_meter');
  const running = JSON.stringify(card({ block: { name: 'quota_meter', argsRaw: '{"scope":"session"}' } }));
  assert.match(running, /quota meter/);
  assert.match(running, /运行中/);
  assert.match(running, /scope: session/);
  const done = JSON.stringify(card({ block: { kind: 'tool-result', call: { name: 'quota_meter', argsRaw: '{}' }, content: [{ type: 'text', text: '<script>untrusted</script>' }] } }));
  assert.match(done, /完成/);
  assert.match(done, /<script>untrusted<\/script>/);
  assert.doesNotMatch(done, /dangerouslySetInnerHTML/);
});

test('malformed arguments and error results remain readable', () => {
  const card = mount().cards.get('transcript_search');
  const result = JSON.stringify(card({ block: { kind: 'tool-result', isError: true, call: { name: 'transcript_search', argsRaw: '{broken' }, content: [{ type: 'text', text: 'No archive' }] } }));
  assert.match(result, /transcript search/);
  assert.match(result, /出错/);
  assert.match(result, /\{broken/);
  assert.match(result, /No archive/);
});
