/* Anmeldung am Handy und Stand am Beamer – ohne wrangler (Durable Object nachgebildet).
 * Läuft mit „node --test tests/“ oder einzeln: node tests/namen.test.mjs */
import { register } from 'node:module';
register('./cf-stub.mjs', import.meta.url);   // ersetzt „cloudflare:workers“ durch einen kleinen Nachbau
globalThis.WebSocketRequestResponsePair = class {};
const { Raum, namePruefen } = await import('../worker/src/index.js');
let ok = 0, nok = 0;
const pruefe = (b, t) => { if (b) ok++; else { nok++; console.log('  ✗ ' + t); } };
const m = new Map();
const storage = {
  get: async (k) => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); },
  delete: async (k) => m.delete(k), deleteAll: async () => m.clear(), setAlarm: async () => {},
  list: async ({ prefix }) => new Map([...m].filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k, structuredClone(v)]))
};
const r = new Raum({ storage, getWebSockets: () => [], setWebSocketAutoResponse: () => {} }, {});
const S = 'S'.repeat(32);
await r.anlegen('1234', S, 3600000);
pruefe(namePruefen('Lena') === 'Lena', 'nur Vorname ist erlaubt');
let e = await r.anmelden('geraet111', 'Lena', false);
pruefe(e.ok, 'Lena meldet sich an');
const check = (o) => r.melden(Object.assign({ geraeteId: 'geraet111', name: 'Lena', check: { stand: 8, gesamt: 8, status: 'fertig', leben: 3 }, fehler: ['f1'] }, o));
pruefe((await check({})).ok, 'Lena meldet „fertig“');
await check({ check: { stand: 0, gesamt: 8, status: 'arbeitet', leben: 3 }, fehler: [] });
let g = await storage.get('g:geraet111');
pruefe(g.check.status === 'fertig' && g.check.stand === 8 && g.fehler.length === 1, 'Check erneut geöffnet (0 von 8) → bleibt „fertig“');
e = await r.anmelden('geraet222', 'lena', false);
pruefe(!e.ok && e.grund === 'name' && e.vorhanden === 'Lena', 'zweites Handy „lena“ → Rückfrage statt zweitem Eintrag');
e = await r.anmelden('geraet222', 'lena', true);
let st = await r.stand(S);
pruefe(e.ok && e.geraeteId === 'geraet111' && st.geraete.length === 1 && st.geraete[0].name === 'Lena', '„Das bin ich“ → übernimmt Lenas Eintrag (eine Zeile am Beamer)');
e = await r.anmelden('geraet333', 'Lena K.', false);
st = await r.stand(S);
pruefe(e.ok && st.geraete.length === 2, 'andere Lena mit Anfangsbuchstaben → eigener Eintrag');
e = await r.anmelden('geraet111', 'Lena', false);
pruefe(e.ok, 'Lena meldet sich auf demselben Handy erneut an → keine Rückfrage');
console.log(`${ok} Prüfungen bestanden, ${nok} fehlgeschlagen`);
process.exit(nok ? 1 : 0);
