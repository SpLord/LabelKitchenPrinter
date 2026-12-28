import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DURST_PRO_STUNDE, HUNGER_PRO_STUNDE, RUHE_BODEN, RUHE_NACH, TOBEN, nachDemToben, stunden, verfallen,
} from './verfall.js';
import { KRANK_SCHWELLE } from './tamagotchi.js';

const STUNDE = 3_600_000;
const um = (tag, h, min = 0) => new Date(2026, 9, tag, h, min).getTime();   // Oktober 2026

test('stunden: tagsüber zählt alles als Tag', () => {
  assert.deepEqual(stunden(um(6, 10), um(6, 14)), { tag: 4, nacht: 0 });
});

test('stunden: über die Nacht getrennt nach Tag und Nacht (22–6 Uhr)', () => {
  // 20 Uhr bis 8 Uhr: 2 h Abend + 8 h Nacht + 2 h Morgen
  assert.deepEqual(stunden(um(6, 20), um(7, 8)), { tag: 4, nacht: 8 });
});

test('stunden: halbe Stunden und leere Spannen', () => {
  assert.deepEqual(stunden(um(6, 21, 30), um(6, 22, 30)), { tag: 0.5, nacht: 0.5 });
  assert.deepEqual(stunden(um(6, 10), um(6, 10)), { tag: 0, nacht: 0 });
  assert.deepEqual(stunden(um(6, 10), um(6, 9)), { tag: 0, nacht: 0 });
  assert.deepEqual(stunden(undefined, um(6, 9)), { tag: 0, nacht: 0 });
});

test('stunden: ein ganzer Tag hat 16 Tag- und 8 Nachtstunden, auch über Wochen', () => {
  assert.deepEqual(stunden(um(6, 12), um(7, 12)), { tag: 16, nacht: 8 });
  const woche = stunden(um(6, 12), um(13, 12));
  assert.equal(woche.tag + woche.nacht, 7 * 24);
});

/* Wie bei einer echten Katze: morgens gefüttert, abends wieder hungrig. */
test('Hunger: von satt (90) bis hungrig (unter 40) vergehen rund zehn wache Stunden', () => {
  const aktiv = um(6, 20);
  const nach9 = verfallen(90, { von: um(6, 8), bis: um(6, 17), proStunde: HUNGER_PRO_STUNDE, aktivBis: aktiv });
  const nach11 = verfallen(90, { von: um(6, 8), bis: um(6, 19), proStunde: HUNGER_PRO_STUNDE, aktivBis: aktiv });
  assert.ok(nach9 >= 40, `nach 9 h schon hungrig: ${nach9}`);
  assert.ok(nach11 < 40, `nach 11 h noch nicht hungrig: ${nach11}`);
});

test('nachts im Schlaf fällt es nur halb so schnell', () => {
  const tag = 90 - verfallen(90, { von: um(6, 10), bis: um(6, 14), proStunde: HUNGER_PRO_STUNDE, aktivBis: um(7, 0) });
  const nacht = 90 - verfallen(90, { von: um(6, 23), bis: um(7, 3), proStunde: HUNGER_PRO_STUNDE, aktivBis: um(7, 6) });
  assert.equal(nacht, tag / 2);
});

test('gekaufte Ausstattung bremst (Faktor)', () => {
  const ohne = 90 - verfallen(90, { von: um(6, 10), bis: um(6, 14), proStunde: HUNGER_PRO_STUNDE, aktivBis: um(7, 0) });
  const mit = 90 - verfallen(90, { von: um(6, 10), bis: um(6, 14), proStunde: HUNGER_PRO_STUNDE, faktor: 0.75, aktivBis: um(7, 0) });
  assert.equal(mit, ohne * 0.75);
});

test('nie unter 0, und ohne Zeit passiert nichts', () => {
  assert.equal(verfallen(5, { von: um(6, 8), bis: um(6, 20), proStunde: HUNGER_PRO_STUNDE, aktivBis: um(6, 20) }), 0);
  assert.equal(verfallen(50, { von: um(6, 8), bis: um(6, 8), proStunde: HUNGER_PRO_STUNDE }), 50);
  assert.equal(verfallen(50, { von: undefined, bis: um(6, 8), proStunde: HUNGER_PRO_STUNDE }), 50);
});

/*
  Küche zu, niemand da: sie wird sehr hungrig, aber nicht krank. Krank wird
  sie nur, wenn Leute da sind und sie trotzdem nichts bekommt.
*/
test('Ruhe: übers Wochenende fällt sie nur bis zum Ruheboden, nicht in die Krankheit', () => {
  const freitag = um(9, 22);   // letzter Handgriff Freitag 22 Uhr
  const montag = um(12, 8);
  const h = verfallen(90, { von: freitag, bis: montag, proStunde: HUNGER_PRO_STUNDE, aktivBis: freitag + RUHE_NACH });
  const d = verfallen(90, { von: freitag, bis: montag, proStunde: DURST_PRO_STUNDE, aktivBis: freitag + RUHE_NACH });
  assert.equal(h, RUHE_BODEN);
  assert.equal(d, RUHE_BODEN);
  assert.ok(RUHE_BODEN > KRANK_SCHWELLE);
  assert.ok(RUHE_BODEN < 40, 'am Montag muss sie hungrig sein');
});

test('Ruhe: was schon tiefer liegt, bleibt dort und steigt nicht', () => {
  const v = verfallen(10, { von: um(10, 8), bis: um(11, 8), proStunde: HUNGER_PRO_STUNDE, aktivBis: um(9, 8) });
  assert.equal(v, 10);
});

test('Ruhe beginnt erst nach der Frist: bis dahin fällt es normal weiter', () => {
  // Start knapp über dem Boden, eine Stunde noch "aktiv", dann Ruhe
  const start = RUHE_BODEN + HUNGER_PRO_STUNDE * 3;
  const v = verfallen(start, { von: um(6, 10), bis: um(6, 12), proStunde: HUNGER_PRO_STUNDE, aktivBis: um(6, 11) });
  assert.equal(v, start - 2 * HUNGER_PRO_STUNDE);
  // Solange jemand da ist, geht es auch unter den Boden
  const tief = verfallen(RUHE_BODEN, { von: um(6, 10), bis: um(6, 12), proStunde: HUNGER_PRO_STUNDE, aktivBis: um(6, 12) });
  assert.equal(tief, RUHE_BODEN - 2 * HUNGER_PRO_STUNDE);
  // Aktive Zeit erst, dann Ruhe: der aktive Teil darf unter den Boden, der Rest nicht weiter
  const gemischt = verfallen(RUHE_BODEN + 2, { von: um(6, 10), bis: um(6, 20), proStunde: HUNGER_PRO_STUNDE, aktivBis: um(6, 11) });
  assert.equal(gemischt, RUHE_BODEN + 2 - HUNGER_PRO_STUNDE);
});

test('ohne aktivBis gilt die ganze Spanne als Ruhe (unbekannt = niemand da)', () => {
  assert.equal(verfallen(90, { von: um(6, 8), bis: um(9, 8), proStunde: HUNGER_PRO_STUNDE }), RUHE_BODEN);
});

test('Erholung im Schlaf: mit Zuwachs je Nachtstunde steigt der Wert, gedeckelt bei 100', () => {
  const v = verfallen(60, { von: um(6, 22), bis: um(7, 6), proStunde: 2, nachtPlus: 4, aktivBis: um(7, 6) });
  assert.equal(v, 60 + 8 * 4);
  assert.equal(verfallen(90, { von: um(6, 22), bis: um(7, 6), proStunde: 2, nachtPlus: 4, aktivBis: um(7, 6) }), 100);
  // … und tagsüber fällt er trotzdem
  assert.equal(verfallen(60, { von: um(6, 10), bis: um(6, 12), proStunde: 2, nachtPlus: 4, aktivBis: um(7, 6) }), 56);
});

test('Durst kommt etwas schneller als Hunger', () => {
  assert.ok(DURST_PRO_STUNDE > HUNGER_PRO_STUNDE);
  assert.equal(RUHE_NACH, 3 * STUNDE);
});

test('Toben: macht durstiger als hungrig, aber nie unter den Ruheboden', () => {
  assert.ok(TOBEN.durst > TOBEN.hunger);
  assert.equal(nachDemToben(80, TOBEN.durst), 80 - TOBEN.durst);
  assert.equal(nachDemToben(RUHE_BODEN + 1, 10), RUHE_BODEN);
  assert.equal(nachDemToben(RUHE_BODEN - 5, 10), RUHE_BODEN - 5);
  assert.equal(nachDemToben(80, 0), 80);
});
