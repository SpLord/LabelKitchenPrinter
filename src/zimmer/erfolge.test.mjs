import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ERFOLGE, abholbar, abholen, erfolgeLesen, fortschritt, mitzaehlen, offeneErfolge,
} from './erfolge.js';

const leer = erfolgeLesen(null);

test('erfolgeLesen: fehlend oder kaputt heisst frischer Stand', () => {
  assert.deepEqual(leer, { zahlen: {}, abgeholt: [] });
  assert.deepEqual(erfolgeLesen('{ kaputt'), leer);
  assert.deepEqual(erfolgeLesen('"text"'), leer);
});

test('erfolgeLesen: Fremdes fliegt raus, Gültiges bleibt', () => {
  const s = erfolgeLesen(JSON.stringify({
    zahlen: { drucken: 12, fuettern: -3, unsinn: 'x', spielen: 4.5 },
    abgeholt: ['drucken100', 42, 'gibtEsNicht'],
  }));
  assert.deepEqual(s.zahlen, { drucken: 12, spielen: 4.5 });
  assert.deepEqual(s.abgeholt, ['drucken100']);
});

test('mitzaehlen: addiert, ändert das Original nicht, ignoriert Unsinn', () => {
  const a = mitzaehlen(leer, 'drucken', 3);
  const b = mitzaehlen(a, 'drucken');
  assert.equal(a.zahlen.drucken, 3);
  assert.equal(b.zahlen.drucken, 4);
  assert.deepEqual(leer.zahlen, {});
  assert.equal(mitzaehlen(a, 'drucken', 0), a);
  assert.equal(mitzaehlen(a, 'drucken', -2), a);
  assert.equal(mitzaehlen(a, 'drucken', NaN), a);
});

test('fortschritt: aus den Zahlen, gedeckelt am Ziel; Tage und Herzen kommen von aussen', () => {
  const s = mitzaehlen(leer, 'drucken', 250);
  const e100 = ERFOLGE.find((e) => e.id === 'drucken100');
  const e1000 = ERFOLGE.find((e) => e.id === 'drucken1000');
  assert.equal(fortschritt(s, e100), 100);
  assert.equal(fortschritt(s, e1000), 250);
  const tage7 = ERFOLGE.find((e) => e.id === 'tage7');
  assert.equal(fortschritt(s, tage7, { tage: 3 }), 3);
  assert.equal(fortschritt(s, tage7, { tage: 40 }), 7);
  assert.equal(fortschritt(s, tage7), 0);
});

test('abholen: nur erreicht und nur einmal', () => {
  const s = mitzaehlen(leer, 'drucken', 100);
  assert.equal(abholbar(s, 'drucken100'), true);
  assert.equal(abholbar(s, 'drucken1000'), false);
  assert.equal(abholbar(s, 'gibtEsNicht'), false);
  const r = abholen(s, 'drucken100');
  assert.equal(r.lohn, ERFOLGE.find((e) => e.id === 'drucken100').lohn);
  assert.deepEqual(r.stand.abgeholt, ['drucken100']);
  assert.deepEqual(abholen(r.stand, 'drucken100'), { stand: r.stand, lohn: 0 });
  assert.deepEqual(abholen(s, 'drucken1000'), { stand: s, lohn: 0 });
});

test('offeneErfolge: zählt, was erreicht und noch nicht abgeholt ist', () => {
  let s = mitzaehlen(leer, 'drucken', 100);
  s = mitzaehlen(s, 'fuettern', 10);
  assert.equal(offeneErfolge(s, { tage: 7 }), 3);
  s = abholen(s, 'drucken100').stand;
  assert.equal(offeneErfolge(s, { tage: 7 }), 2);
  assert.equal(offeneErfolge(leer), 0);
});

test('Liste: eindeutige Kennungen, sinnvolle Ziele und Löhne, Stufen steigen', () => {
  const ids = ERFOLGE.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const e of ERFOLGE) {
    assert.ok(e.titel && e.text, e.id);
    assert.ok(Number.isInteger(e.ziel) && e.ziel > 0, e.id);
    assert.ok(Number.isInteger(e.lohn) && e.lohn >= 5 && e.lohn <= 300, e.id);
  }
  // Mehr Aufwand bringt mehr: innerhalb derselben Zählung steigen Ziel und Lohn zusammen
  const jeZaehlung = new Map();
  for (const e of ERFOLGE) jeZaehlung.set(e.zaehlt, [...(jeZaehlung.get(e.zaehlt) ?? []), e]);
  for (const gruppe of jeZaehlung.values()) {
    for (let i = 1; i < gruppe.length; i += 1) {
      assert.ok(gruppe[i].ziel > gruppe[i - 1].ziel, gruppe[i].id);
      assert.ok(gruppe[i].lohn > gruppe[i - 1].lohn, gruppe[i].id);
    }
  }
});

/* Jede Zählung muss es wirklich geben – sonst ist der Erfolg nie erreichbar. */
test('Liste: gezählt wird nur, was das Spiel auch meldet', () => {
  const gemeldet = new Set([
    'fuettern', 'streicheln', 'spielen', 'putzen', 'wasser', 'drucken', 'geschenk', 'leckerli', 'maeuse',
    'reise', 'sterne', 'meter', 'fische', 'goldfisch', 'kuscheln', 'blasen', 'apport', 'memory', 'gefunden',
    'besonders', 'tage', 'herzen', 'kartons', 'brecherPunkte',
  ]);
  for (const e of ERFOLGE) assert.ok(gemeldet.has(e.zaehlt), `${e.id} zählt ${e.zaehlt}`);
});
