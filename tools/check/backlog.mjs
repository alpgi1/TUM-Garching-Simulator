// Count active work independently of the shorter priority selections.
// Preserve every historical ID, including decisions for the old visual styles.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const backlog = readFileSync(new URL('../../docs/BACKLOG.md', import.meta.url), 'utf8');
const conditional = new Set('L17 L18 L16 B4 B5 B6 B7 B8 B9 B10 C1 D11 D39 T1 T6 O2'.split(' '));
const rows = new Map();
const groups = { active: [], conditional: [], done: [], removed: [] };
for (const line of backlog.split('\n')) {
  if (!/^\| [A-Z]\d+ \|/.test(line)) continue;
  const parsed = line.match(/^\| ([A-Z]\d+) \| \[([ x~-])\][^|]*\| (.+) \|$/);
  assert.ok(parsed, 'Malformed task row ' + line);
  const [, id, status] = parsed;
  assert.ok(!rows.has(id), 'Duplicate ID ' + id);
  rows.set(id, status);
  const key = status === 'x' ? 'done' : status === '-' ? 'removed' : conditional.has(id) ? 'conditional' : 'active';
  groups[key].push(id);
}
for (const id of conditional) assert.ok(rows.has(id), 'Missing conditional decision ' + id);
assert.ok(rows.size >= 113, 'The backlog has lost original entries');
console.log(rows.size, 'records');
for (const [key, ids] of Object.entries(groups)) {
  console.log(key, ids.length, key === 'done' ? '' : ids.join(' '));
}
