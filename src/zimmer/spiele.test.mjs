import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FEDER, LECKERLI, fallplan, fangStart, gefangen, inReichweite, muenzenFuerRunde, nachDaneben, nachFang, wartezeit, zielUnterFeder,
} from './spiele.js';

const fest = (wert) => () => wert;

test('Fallplan: richtige Anzahl, alles innerhalb der Runde und des Bildes', () => {
  const plan = fallplan();
  assert.equal(plan.length, LECKERLI.anzahl);
  for (const l of plan) {
    assert.ok(l.x >= LECKERLI.links && l.x <= LECKERLI.rechts, `x ${l.x}`);
    assert.ok(l.ab + l.fallzeit <= LECKERLI.dauer, `endet nach der Runde: ${l.ab + l.fallzeit}`);
    assert.ok(l.fallzeit >= 1500, 'nie unfangbar schnell');
  }
});

test('Fallplan: später fallen sie schneller', () => {
  const plan = fallplan(fest(0.5));
  assert.ok(plan[plan.length - 1].fallzeit < plan[0].fallzeit);
});

test('Fallplan: gleicher Zufall, gleicher Plan', () => {
  assert.deepEqual(fallplan(fest(0.3)), fallplan(fest(0.3)));
});

/* 2.17.0: goldene Leckerlis, Gurken und Serien */
test('Fallplan: es gibt Gurken und Gold, aber vor allem Leckerlis – und nie eine Gurke zuerst', () => {
  // Fester Pseudozufall (LCG), damit der Test jedes Mal dasselbe sieht
  let saat = 12345;
  const reihe = () => { saat = (saat * 1103515245 + 12345) % 2147483648; return saat / 2147483648; };
  const plan = fallplan(reihe);
  const zahl = (art) => plan.filter((l) => l.art === art).length;
  assert.ok(zahl('gurke') >= 1 && zahl('gurke') <= LECKERLI.anzahl / 3, `Gurken: ${zahl('gurke')}`);
  assert.ok(zahl('gold') >= 1, 'mindestens ein goldenes');
  assert.ok(zahl('fisch') + zahl('keks') > zahl('gurke') + zahl('gold'));
  assert.notEqual(fallplan(() => 0.15)[0].art, 'gurke');
});

test('Fang: Leckerli +1, Gold +3, Gurke −1 (nie unter null) und die Serie reisst', () => {
  let s = nachFang(fangStart(), 'keks');
  assert.deepEqual({ punkte: s.punkte, gefangen: s.gefangen, serie: s.serie, plus: s.plus }, { punkte: 1, gefangen: 1, serie: 1, plus: 1 });
  s = nachFang(s, 'gold');
  assert.equal(s.punkte, 4);
  assert.equal(s.plus, 3);
  s = nachFang(s, 'gurke');
  assert.equal(s.punkte, 3);
  assert.equal(s.plus, -1);
  assert.equal(s.serie, 0);
  assert.equal(s.gefangen, 2, 'eine Gurke ist kein gefangenes Leckerli');
  assert.equal(nachFang(fangStart(), 'gurke').punkte, 0);
});

test('Serie: jedes fünfte Leckerli in Folge bringt einen Bonuspunkt', () => {
  let s = fangStart();
  for (let i = 0; i < 4; i += 1) s = nachFang(s, 'fisch');
  assert.equal(s.punkte, 4);
  s = nachFang(s, 'fisch');
  assert.equal(s.serie, 5);
  assert.equal(s.punkte, 6, 'fünf gefangen plus Bonus');
  assert.equal(s.bonus, true);
  assert.equal(nachFang(s, 'fisch').bonus, false);
});

test('Daneben: ein verpasstes Leckerli beendet die Serie, eine verpasste Gurke nicht', () => {
  let s = nachFang(nachFang(fangStart(), 'keks'), 'keks');
  assert.equal(nachDaneben(s, 'gurke').serie, 2);
  s = nachDaneben(s, 'fisch');
  assert.equal(s.serie, 0);
  assert.equal(s.punkte, 2);
});

test('Fangen: der Napf muss darunter stehen', () => {
  assert.equal(gefangen(500, 500), true);
  assert.equal(gefangen(500, 500 + LECKERLI.napfBreite / 2), true);
  assert.equal(gefangen(500, 500 + LECKERLI.napfBreite / 2 + 1), false);
});

test('Münzen: höchstens zehn je Runde, nie negativ', () => {
  assert.equal(muenzenFuerRunde(4), 4);
  assert.equal(muenzenFuerRunde(18), LECKERLI.maxMuenzen);
  assert.equal(muenzenFuerRunde(-3), 0);
});

test('Pause: nach einer Runde fünf Minuten', () => {
  const jetzt = 1_000_000_000;
  assert.equal(wartezeit(null, jetzt), 0, 'noch nie gespielt');
  assert.equal(wartezeit(jetzt - LECKERLI.pause, jetzt), 0);
  assert.equal(wartezeit(jetzt - 2 * 60_000, jetzt), 3 * 60_000);
  assert.equal(wartezeit('kaputt', jetzt), 0, 'kaputter Speicher sperrt nicht');
});

test('Federangel: nur erreichbar, wenn die Feder tief hängt und nah ist', () => {
  const katze = { x: 500, y: 640 };
  assert.equal(inReichweite(katze, { x: 520, y: 620 }), true);
  assert.equal(inReichweite(katze, { x: 520, y: FEDER.tiefMin - 1 }), false, 'zu hoch');
  assert.equal(inReichweite(katze, { x: 700, y: 620 }), false, 'zu weit');
});

test('Federangel: die Katze bleibt beim Hinterherlaufen auf dem Boden', () => {
  assert.deepEqual(zielUnterFeder({ x: 50, y: 100 }), { x: 160, y: 570 });
  assert.deepEqual(zielUnterFeder({ x: 2000, y: 900 }), { x: 980, y: 680 });
});
