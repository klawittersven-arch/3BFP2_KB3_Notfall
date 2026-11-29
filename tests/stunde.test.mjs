/* Gruppeneinteilung und Status (worker/src/stunde.js) – ohne Internet, ohne Abhängigkeiten.
 * Aufruf im Repository-Ordner:  node --test tests/  */
import test from 'node:test';
import assert from 'node:assert/strict';
import { gruppenZahl, einteilen, mitglieder, nachzueglerEinteilen, verschieben, statusSetzen, alleBereit, ALLE_BUCHSTABEN } from '../worker/src/stunde.js';

const ids = (n) => Array.from({ length: n }, (_, i) => 'g' + i);
const groessen = (g) => g.buchstaben.map((b) => mitglieder(g, b).length);
const ohneD = ALLE_BUCHSTABEN.filter((b) => b !== 'D');

test('3BFP2/1: 24 SuS → 6 Vierergruppen A–F', () => {
  const g = einteilen(ids(24), ALLE_BUCHSTABEN);
  assert.deepEqual(g.buchstaben, ['A', 'B', 'C', 'D', 'E', 'F']);
  assert.deepEqual(groessen(g), [4, 4, 4, 4, 4, 4]);
});

test('3BFP2/2: 20 SuS → 5 Vierergruppen ohne D (Hochwasser)', () => {
  for (const themen of [ALLE_BUCHSTABEN, ohneD]) {
    const g = einteilen(ids(20), themen);
    assert.deepEqual(g.buchstaben, ['A', 'B', 'C', 'E', 'F']);
    assert.deepEqual(groessen(g), [4, 4, 4, 4, 4]);
  }
});

test('Fehlende SuS: Gruppen bleiben bei 3–5 Personen', () => {
  for (let n = 6; n <= 26; n++) {
    const g = einteilen(ids(n), ALLE_BUCHSTABEN);
    const gr = groessen(g);
    assert.equal(gr.reduce((a, b) => a + b, 0), n);
    assert.ok(Math.min(...gr) >= 3, n + ': ' + gr);
    assert.ok(Math.max(...gr) <= 5 || gruppenZahl(n, ALLE_BUCHSTABEN) === 6, n + ': ' + gr);
  }
});

test('Nachzügler kommt in die kleinste Gruppe, Verschieben geht reihum', () => {
  const g = einteilen(ids(22), ALLE_BUCHSTABEN);
  const kleinste = Math.min(...groessen(g));
  nachzueglerEinteilen(g, 'neu');
  assert.equal(mitglieder(g, g.mitglied.neu).length, kleinste + 1);
  const vorher = g.mitglied.neu;
  verschieben(g, 'neu');
  assert.notEqual(g.mitglied.neu, vorher);
});

test('Status: Schritte bleiben in der richtigen Reihenfolge', () => {
  const g = einteilen(ids(8), ['A', 'B']);
  statusSetzen(g, 'A', 'bereit', true, 5);
  assert.deepEqual(g.status.A, { abgeholt: 5, fertig: 5, bereit: 5 });
  statusSetzen(g, 'A', 'abgeholt', false, 6);
  assert.deepEqual(g.status.A, { abgeholt: 0, fertig: 0, bereit: 0 });
  assert.equal(alleBereit(g), false);
  statusSetzen(g, 'A', 'bereit', true, 7);
  statusSetzen(g, 'B', 'bereit', true, 7);
  assert.equal(alleBereit(g), true);
});
