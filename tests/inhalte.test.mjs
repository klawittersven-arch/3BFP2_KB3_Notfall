/* Inhalte: docs/inhalte.js ist aus werkzeuge/inhalt_gruppen.js gebaut und vollständig.
 * Aufruf im Repository-Ordner:  node --test tests/  */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';

const laden = () => { const k = { window: {} }; vm.createContext(k); vm.runInContext(fs.readFileSync('docs/inhalte.js', 'utf8'), k); return JSON.parse(JSON.stringify(k.window.KB3)); };

test('docs/inhalte.js ist aktuell (node werkzeuge/inhalte_bauen.js)', () => {
  const vorher = fs.readFileSync('docs/inhalte.js', 'utf8');
  execFileSync('node', ['werkzeuge/inhalte_bauen.js']);
  assert.equal(fs.readFileSync('docs/inhalte.js', 'utf8'), vorher);
});

test('Jede Gruppe hat 5 Check-Fragen mit 3 Antworten und eindeutigen Kennungen', () => {
  const K = laden();
  assert.deepEqual(K.gruppen.map((g) => g.id), ['A', 'B', 'C', 'D', 'E', 'F']);
  const kennungen = new Set();
  for (const g of K.gruppen) {
    assert.equal(g.check.length, 5, g.id);
    for (const c of g.check) {
      assert.match(c.id, /^[a-f][0-9]{1,2}$/);
      assert.ok(!kennungen.has(c.id), c.id);
      kennungen.add(c.id);
      assert.equal(c.a.length, 3, c.id);
      assert.ok(c.r >= 0 && c.r < 3, c.id);
      assert.equal(new Set(c.a).size, 3, c.id + ': doppelte Antwort');
    }
  }
});

test('Einzelaufgabe, Sicherung und Einstieg sind vollständig', () => {
  const K = laden();
  assert.equal(K.sicherung.kriterien.length, 4);
  assert.equal(K.sicherung.kommunikation.length, 4);
  assert.equal(K.einstieg.length, 3);
  assert.ok(K.einzel.personen.length === 3 && K.einzel.loesung.length >= 2);
});
