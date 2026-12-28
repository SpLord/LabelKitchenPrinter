import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TURM, tempo, turmFallen, turmHoehe, turmLohn, turmSchritt, turmStart } from './turm.js';

const mitPendel = (s, x) => ({ ...s, pendel: { ...s.pendel, x } });

test('Start: ein Karton als Sockel, das Pendel schwingt am Rand los', () => {
  const s = turmStart();
  assert.equal(s.kisten.length, 1);
  assert.equal(s.kisten[0].b, TURM.breite);
  assert.equal(turmHoehe(s), 0);
  assert.equal(s.vorbei, false);
  assert.equal(s.pendel.x, TURM.mitte - TURM.hub);
});

test('Pendel: läuft hin und her und bleibt im Schwung', () => {
  let s = turmStart();
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < 400; i += 1) {
    s = turmSchritt(s, 0.02);
    min = Math.min(min, s.pendel.x);
    max = Math.max(max, s.pendel.x);
  }
  assert.ok(min >= TURM.mitte - TURM.hub - 0.001);
  assert.ok(max <= TURM.mitte + TURM.hub + 0.001);
  assert.ok(max - min > TURM.hub, 'es schwingt wirklich über die Breite');
});

test('Pendel: ein langer Ruckler (Tablet hängt) wirft es nicht aus der Bahn', () => {
  const s = turmSchritt(turmStart(), 30);
  assert.ok(s.pendel.x >= TURM.mitte - TURM.hub && s.pendel.x <= TURM.mitte + TURM.hub);
});

test('genau getroffen: volle Breite bleibt, es zählt als perfekt', () => {
  const s = turmFallen(mitPendel(turmStart(), TURM.mitte + TURM.perfekt - 1));
  assert.equal(turmHoehe(s), 1);
  assert.equal(s.kisten[1].b, TURM.breite);
  assert.equal(s.kisten[1].x, TURM.mitte, 'rastet auf dem unteren ein');
  assert.equal(s.letzter.perfekt, true);
  assert.equal(s.serie, 1);
});

test('versetzt getroffen: nur die Überdeckung bleibt, der Rest fällt ab', () => {
  const s = turmFallen(mitPendel(turmStart(), TURM.mitte + 60));
  assert.equal(s.kisten[1].b, TURM.breite - 60);
  assert.equal(s.kisten[1].x, TURM.mitte + 30, 'liegt mittig über der Überdeckung');
  assert.equal(s.letzter.perfekt, false);
  assert.equal(s.serie, 0);
  // der abgeschnittene Teil: 60 breit, an der überstehenden Seite
  assert.equal(s.letzter.rest.b, 60);
  assert.ok(s.letzter.rest.x > s.kisten[1].x);
});

test('daneben: Schluss, der Turm bleibt wie er war', () => {
  const s = turmFallen(mitPendel(turmStart(), TURM.mitte + TURM.breite + 5));
  assert.equal(s.vorbei, true);
  assert.equal(turmHoehe(s), 0);
  assert.equal(turmFallen(s), s, 'danach geht nichts mehr');
  assert.equal(turmSchritt(s, 0.1), s);
});

test('drei perfekte in Folge: der nächste Karton wird wieder breiter, nie breiter als am Anfang', () => {
  let s = turmFallen(mitPendel(turmStart(), TURM.mitte + 80));   // schmaler: Breite − 80
  const schmal = s.kisten.at(-1).b;
  for (let i = 0; i < 3; i += 1) s = turmFallen(mitPendel(s, s.kisten.at(-1).x));
  assert.equal(s.kisten.at(-1).b, schmal + TURM.bonusBreite);
  let voll = turmStart();
  for (let i = 0; i < 6; i += 1) voll = turmFallen(mitPendel(voll, TURM.mitte));
  assert.equal(voll.kisten.at(-1).b, TURM.breite);
});

test('es wird schneller, aber nicht beliebig', () => {
  assert.ok(tempo(10) > tempo(0));
  assert.equal(tempo(1000), TURM.tempoMax);
});

test('Punkte: ein Karton zählt eins, ein perfekter zwei; Lohn gedeckelt', () => {
  let s = turmFallen(mitPendel(turmStart(), TURM.mitte));          // perfekt
  s = turmFallen(mitPendel(s, s.kisten.at(-1).x + 40));            // versetzt
  assert.equal(s.punkte, 3);
  assert.equal(turmLohn({ punkte: 0 }), 0);
  assert.equal(turmLohn({ punkte: 5 }), 2);
  assert.equal(turmLohn({ punkte: 1000 }), TURM.lohnMax);
});

test('nach dem Ablegen startet das Pendel wieder am Rand, abwechselnd links und rechts', () => {
  const a = turmFallen(mitPendel(turmStart(), TURM.mitte));
  const b = turmFallen(mitPendel(a, TURM.mitte));
  assert.notEqual(Math.sign(a.pendel.x - TURM.mitte), Math.sign(b.pendel.x - TURM.mitte));
});

test('ein hauchdünner Rest zählt als daneben – sonst stapelt man unsichtbare Kartons', () => {
  const s = turmFallen(mitPendel(turmStart(), TURM.mitte + TURM.breite - TURM.mindestBreite + 1));
  assert.equal(s.vorbei, true);
});
