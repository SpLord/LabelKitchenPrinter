import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BRECHER, LEVEL, brecherLohn, brecherLos, brecherSchritt, brecherStart, steineFuer, tempoFuer,
} from './brecher.js';

const F = BRECHER.feld;
const nie = () => 0.99;     // kein Extra fällt
const immer = () => 0;      // jedes Leckerli lässt ein Extra fallen
const laufen = (s, sekunden, x = s.schlaeger.x, zufall = nie) => {
  let z = s;
  for (let t = 0; t < sekunden; t += 1 / 60) z = brecherSchritt(z, 1 / 60, x, zufall);
  return z;
};
/* Ein Spielstand mit frei gesetztem Ball und (optional) eigenen Steinen. */
const mitBall = (ball, mehr = {}) => ({ ...brecherStart(), klebt: false, ball, ...mehr });

test('Start: Level 1, drei Leben, der Ball klebt am Schläger', () => {
  const s = brecherStart();
  assert.equal(s.level, 1);
  assert.equal(s.leben, BRECHER.leben);
  assert.equal(s.klebt, true);
  assert.equal(s.steine.length, steineFuer(1).length);
  assert.ok(s.steine.length > 15);
  assert.equal(s.vorbei, false);
});

test('klebend: der Ball fährt mit dem Schläger, bis man loslässt', () => {
  const s = brecherSchritt(brecherStart(), 1 / 60, 300, nie);
  assert.equal(s.schlaeger.x, 300);
  assert.equal(s.ball.x, 300);
  const los = brecherLos(s);
  assert.equal(los.klebt, false);
  assert.ok(los.ball.vy < 0, 'er fliegt nach oben');
  assert.equal(brecherLos(los), los, 'zweimal loslassen ändert nichts');
});

test('Schläger bleibt im Feld', () => {
  assert.equal(brecherSchritt(brecherStart(), 1 / 60, -500, nie).schlaeger.x, F.links + BRECHER.schlaeger.b / 2);
  assert.equal(brecherSchritt(brecherStart(), 1 / 60, 5000, nie).schlaeger.x, F.rechts - BRECHER.schlaeger.b / 2);
});

test('Wände und Decke werfen den Ball zurück', () => {
  const links = brecherSchritt(mitBall({ x: F.links + 14, y: 400, vx: -300, vy: 0 }, { steine: [] }), 0.05, 512, nie);
  assert.ok(links.ball.vx > 0);
  const rechts = brecherSchritt(mitBall({ x: F.rechts - 14, y: 400, vx: 300, vy: 0 }, { steine: [] }), 0.05, 512, nie);
  assert.ok(rechts.ball.vx < 0);
  const oben = brecherSchritt(mitBall({ x: 500, y: F.oben + 14, vx: 0, vy: -300 }, { steine: [] }), 0.05, 512, nie);
  assert.ok(oben.ball.vy > 0);
});

test('Schläger: Mitte gerade hoch, am Rand schräg – so zielt man', () => {
  const y = BRECHER.schlaeger.y - BRECHER.ball.r - 2;
  const mitte = brecherSchritt(mitBall({ x: 512, y, vx: 0, vy: 300 }, { steine: [] }), 0.02, 512, nie);
  assert.ok(mitte.ball.vy < 0);
  assert.ok(Math.abs(mitte.ball.vx) < 1);
  const rand = brecherSchritt(mitBall({ x: 512 + 60, y, vx: 0, vy: 300 }, { steine: [] }), 0.02, 512, nie);
  assert.ok(rand.ball.vy < 0);
  assert.ok(rand.ball.vx > 100, 'rechts getroffen fliegt er nach rechts');
  // das Tempo bleibt gleich, nur die Richtung ändert sich
  assert.ok(Math.abs(Math.hypot(rand.ball.vx, rand.ball.vy) - tempoFuer(1)) < 1);
});

test('Karton: ein Treffer, er ist weg, es gibt Punkte und der Ball prallt ab', () => {
  const stein = { id: 's', x: 500, y: 300, b: 90, h: 34, art: 'karton', leben: 1 };
  const s = brecherSchritt(mitBall({ x: 500, y: 300 + 17 + 20, vx: 0, vy: -400 }, { steine: [stein, { ...stein, id: 't', x: 200 }] }), 0.05, 512, nie);
  assert.equal(s.steine.length, 1);
  assert.equal(s.punkte, BRECHER.punkte.karton);
  assert.ok(s.ball.vy > 0);
  assert.equal(s.treffer.at(-1).art, 'karton');
});

test('Kiste: braucht zwei Treffer', () => {
  const kiste = { id: 'k', x: 500, y: 300, b: 90, h: 34, art: 'kiste', leben: 2 };
  const andere = { ...kiste, id: 'x', x: 200 };
  const a = brecherSchritt(mitBall({ x: 500, y: 337, vx: 0, vy: -400 }, { steine: [kiste, andere] }), 0.05, 512, nie);
  assert.equal(a.steine.find((x) => x.id === 'k').leben, 1);
  assert.equal(a.punkte, 0);
  const b = brecherSchritt({ ...a, ball: { x: 500, y: 337, vx: 0, vy: -400 } }, 0.05, 512, nie);
  assert.equal(b.steine.some((x) => x.id === 'k'), false);
  assert.equal(b.punkte, BRECHER.punkte.kiste);
});

test('von der Seite getroffen prallt er seitlich ab', () => {
  const stein = { id: 's', x: 500, y: 300, b: 90, h: 34, art: 'karton', leben: 1 };
  const s = brecherSchritt(mitBall({ x: 500 - 45 - 20, y: 300, vx: 400, vy: 0 }, { steine: [stein, { ...stein, id: 't', x: 200 }] }), 0.05, 512, nie);
  assert.ok(s.ball.vx < 0);
  assert.equal(s.steine.length, 1);
});

test('kein Durchtunneln: auch bei einem langen Ruckler bleibt der Ball im Feld', () => {
  const s = brecherSchritt(mitBall({ x: 500, y: 400, vx: 700, vy: -700 }, { steine: [] }), 2, 512, nie);
  assert.ok(s.ball.x >= F.links && s.ball.x <= F.rechts);
  assert.ok(s.ball.y >= F.oben);
});

test('Ball verloren: ein Leben weniger, er klebt wieder; beim letzten ist Schluss', () => {
  const unten = { x: 200, y: F.unten + 30, vx: 0, vy: 300 };
  const a = brecherSchritt(mitBall(unten), 0.02, 800, nie);
  assert.equal(a.leben, BRECHER.leben - 1);
  assert.equal(a.klebt, true);
  assert.equal(a.vorbei, false);
  const b = brecherSchritt(mitBall(unten, { leben: 1 }), 0.02, 800, nie);
  assert.equal(b.leben, 0);
  assert.equal(b.vorbei, true);
  assert.equal(brecherSchritt(b, 1, 100, nie), b, 'danach geht nichts mehr');
});

test('alles abgeräumt: nächstes Level, schneller, Bonuspunkte', () => {
  const letzter = { id: 's', x: 500, y: 300, b: 90, h: 34, art: 'karton', leben: 1 };
  const s = brecherSchritt(mitBall({ x: 500, y: 337, vx: 0, vy: -400 }, { steine: [letzter] }), 0.05, 512, nie);
  assert.equal(s.level, 2);
  assert.equal(s.klebt, true);
  assert.equal(s.steine.length, steineFuer(2).length);
  assert.equal(s.punkte, BRECHER.punkte.karton + BRECHER.punkte.level);
  assert.ok(tempoFuer(2) > tempoFuer(1));
  assert.ok(tempoFuer(99) <= BRECHER.ball.tempoMax);
});

test('nach dem letzten Level geht es von vorn weiter – es gibt kein Ende ausser den Leben', () => {
  assert.deepEqual(steineFuer(LEVEL.length + 1).map((x) => x.art), steineFuer(1).map((x) => x.art));
});

test('Leckerli-Karton lässt ein Extra fallen; gefangen wird der Schläger breiter', () => {
  const stein = { id: 's', x: 500, y: 300, b: 90, h: 34, art: 'leckerli', leben: 1 };
  const a = brecherSchritt(mitBall({ x: 500, y: 337, vx: 0, vy: -400 }, { steine: [stein, { ...stein, id: 't', x: 200, art: 'karton' }] }), 0.05, 512, immer);
  assert.equal(a.extras.length, 1);
  // Ball parken, Extra bis zum Schläger fallen lassen
  let z = { ...a, klebt: true };
  for (let i = 0; i < 400 && z.extras.length; i += 1) z = brecherSchritt(z, 1 / 60, 500, nie);
  assert.equal(z.extras.length, 0);
  assert.ok(z.breitRest > 0 || z.leben > BRECHER.leben, 'das Extra hat gewirkt');
});

test('Extra verpasst: es fällt einfach durch', () => {
  let z = { ...brecherStart(), extras: [{ id: 'e', x: 200, y: BRECHER.schlaeger.y - 40, art: 'breit' }] };
  for (let i = 0; i < 200; i += 1) z = brecherSchritt(z, 1 / 60, 800, nie);
  assert.equal(z.extras.length, 0);
  assert.equal(z.breitRest, 0);
});

test('breiter Schläger hält nur eine Weile', () => {
  let z = { ...brecherStart(), breitRest: 0.5 };
  assert.equal(brecherSchritt(z, 1 / 60, 512, nie).schlaeger.b, BRECHER.schlaeger.breit);
  z = laufen(z, 1);
  assert.equal(z.breitRest, 0);
  assert.equal(z.schlaeger.b, BRECHER.schlaeger.b);
});

test('Extra "Leben": höchstens bis zur Obergrenze', () => {
  const extra = { id: 'e', x: 500, y: BRECHER.schlaeger.y - 4, art: 'leben' };
  const a = brecherSchritt({ ...brecherStart(), extras: [extra] }, 1 / 60, 500, nie);
  assert.equal(a.leben, BRECHER.leben + 1);
  const b = brecherSchritt({ ...brecherStart(), leben: BRECHER.lebenMax, extras: [extra] }, 1 / 60, 500, nie);
  assert.equal(b.leben, BRECHER.lebenMax);
});

test('Lohn: aus den Punkten, gedeckelt', () => {
  assert.equal(brecherLohn({ punkte: 0 }), 0);
  assert.equal(brecherLohn({ punkte: BRECHER.punkteJeMuenze * 3 + 5 }), 3);
  assert.equal(brecherLohn({ punkte: 1e6 }), BRECHER.lohnMax);
});

test('ein ganzes Spiel läuft durch, ohne dass etwas aus dem Feld fliegt', () => {
  let s = brecherLos(brecherStart());
  for (let i = 0; i < 60 * 90 && !s.vorbei; i += 1) {
    // der Schläger folgt dem Ball – so bleibt das Spiel am Leben
    s = brecherSchritt(s, 1 / 60, s.ball.x + 20, () => 0.5);
    if (s.klebt) s = brecherLos(s);
    assert.ok(s.ball.x >= F.links - 1 && s.ball.x <= F.rechts + 1, `x=${s.ball.x}`);
    assert.ok(s.ball.y >= F.oben - 1, `y=${s.ball.y}`);
    assert.ok(Number.isFinite(s.ball.vx) && Number.isFinite(s.ball.vy));
  }
  assert.ok(s.punkte > 0, 'in 90 Sekunden wurde etwas getroffen');
});
