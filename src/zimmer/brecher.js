import { MUENZ_PAUSE } from './pause.js';

/*
  Wollknäuel-Brecher (2.17.0): das Wollknäuel fliegt, das Kissen ist der
  Schläger, oben stehen Kartons. Karton = ein Treffer, Kiste = zwei,
  Leckerli-Karton lässt manchmal ein Extra fallen (breiteres Kissen oder ein
  Leben). Wo das Knäuel das Kissen trifft, bestimmt die Richtung – so zielt
  man. Abgeräumt geht es ins nächste Level, das Knäuel wird schneller.

  Reine Regeln; Darstellung und Takt in SpielBrecher.jsx. Szene 1024 × 768.
*/
export const BRECHER = {
  feld: { links: 112, rechts: 912, oben: 96, unten: 724 },
  schlaeger: { y: 640, h: 22, b: 150, breit: 230 },
  ball: { r: 13, tempo0: 430, tempoPlus: 45, tempoMax: 720 },
  stein: { b: 92, h: 34, abstandX: 100, abstandY: 44, oben: 60 },
  leben: 3,
  lebenMax: 4,
  punkte: { karton: 10, kiste: 25, leckerli: 15, level: 100 },
  extraChance: 0.7,       // so oft fällt aus einem Leckerli-Karton etwas
  extraLeben: 0.25,       // Anteil "Leben" unter den Extras, der Rest ist "breit"
  extraFall: 220,         // Szenenpunkte je Sekunde
  breitDauer: 12,         // Sekunden
  punkteJeMuenze: 80,
  lohnMax: 15,
  pause: MUENZ_PAUSE,
};

/* k Karton · K Kiste (zwei Treffer) · L Leckerli-Karton · . frei */
export const LEVEL = [
  ['kkkkkkkk', 'kLkkkkLk', 'kkkkkkkk', '..kkkk..'],
  ['K.kkkk.K', 'kkLkkLkk', '.kkKKkk.', 'kk.kk.kk', 'k..LL..k'],
  ['KKKKKKKK', 'kLkkkkLk', 'k.KkkK.k', 'kkkLLkkk', 'K.k..k.K'],
];
const ARTEN = { k: 'karton', K: 'kiste', L: 'leckerli' };

export const tempoFuer = (level) => Math.min(BRECHER.ball.tempoMax, BRECHER.ball.tempo0 + (level - 1) * BRECHER.ball.tempoPlus);

/* Die Steine eines Levels; nach dem letzten Muster geht es von vorn weiter. */
export function steineFuer(level) {
  const muster = LEVEL[(level - 1) % LEVEL.length];
  const { feld, stein } = BRECHER;
  const breite = muster[0].length;
  const start = (feld.links + feld.rechts) / 2 - ((breite - 1) * stein.abstandX) / 2;
  const steine = [];
  muster.forEach((zeile, z) => [...zeile].forEach((c, sp) => {
    const art = ARTEN[c];
    if (!art) return;
    steine.push({
      id: `${level}-${z}-${sp}`, x: start + sp * stein.abstandX, y: feld.oben + stein.oben + z * stein.abstandY,
      b: stein.b, h: stein.h, art, leben: art === 'kiste' ? 2 : 1,
    });
  }));
  return steine;
}

const aufSchlaeger = (x) => ({ x, y: BRECHER.schlaeger.y - BRECHER.ball.r, vx: 0, vy: 0 });

export const brecherStart = () => ({
  level: 1,
  leben: BRECHER.leben,
  punkte: 0,
  steine: steineFuer(1),
  schlaeger: { x: 512, b: BRECHER.schlaeger.b },
  ball: aufSchlaeger(512),
  klebt: true,            // das Knäuel liegt auf dem Kissen, bis man loslässt
  extras: [],             // fallende Extras: { id, x, y, art: 'breit' | 'leben' }
  breitRest: 0,           // Sekunden, die das Kissen noch breit ist
  treffer: [],            // die letzten Ereignisse, für Funken: { id, x, y, art, punkte }
  nr: 0,                  // laufende Nummer für Ereignisse und Extras
  vorbei: false,
});

/* Loslassen: das Knäuel fliegt leicht schräg nach oben. */
export function brecherLos(s) {
  if (!s.klebt || s.vorbei) return s;
  const v = tempoFuer(s.level);
  // leicht zur Feldmitte hin, damit der erste Flug nicht immer derselbe ist
  const w = (s.schlaeger.x < 512 ? 1 : -1) * 0.35;
  return { ...s, klebt: false, ball: { ...s.ball, vx: v * Math.sin(w), vy: -v * Math.cos(w) } };
}

const klemmen = (v, min, max) => Math.max(min, Math.min(max, v));
/*
  Das Knäuel bewegt sich je Unterschritt höchstens so weit (Szenenpunkte) – klein
  genug, dass es weder durch einen Karton (34 hoch) noch durchs Kissen schlüpft.
  Bis 2.17.0 waren es feste 1/240 s: bei normalem Tempo viermal so viele
  Schritte wie nötig, und das Spiel ruckelte auf dem Tablet.
*/
const SCHRITTWEITE = 8;
const MAX_WINKEL = (60 * Math.PI) / 180;

/* Ein kleiner Schritt des Knäuels: bewegen, Wände, Kissen, höchstens ein Stein. */
function ballSchritt(z, dt, zufall) {
  const { feld, ball: B, schlaeger: S } = BRECHER;
  let { x, y, vx, vy } = z.ball;
  x += vx * dt;
  y += vy * dt;
  if (x - B.r < feld.links) { x = feld.links + B.r; vx = Math.abs(vx); }
  if (x + B.r > feld.rechts) { x = feld.rechts - B.r; vx = -Math.abs(vx); }
  if (y - B.r < feld.oben) { y = feld.oben + B.r; vy = Math.abs(vy); }

  // Kissen: wo es getroffen wird, bestimmt den Winkel; das Tempo ist das des Levels
  if (vy > 0 && y + B.r >= S.y && y + B.r <= S.y + S.h + 8 && Math.abs(x - z.schlaeger.x) <= z.schlaeger.b / 2 + B.r) {
    const v = tempoFuer(z.level);
    const w = klemmen((x - z.schlaeger.x) / (z.schlaeger.b / 2), -1, 1) * MAX_WINKEL;
    return { ...z, ball: { x, y: S.y - B.r, vx: v * Math.sin(w), vy: -v * Math.cos(w) } };
  }

  // Unten raus: ein Leben weniger
  if (y - B.r > feld.unten) {
    const leben = z.leben - 1;
    return leben <= 0
      ? { ...z, leben: 0, vorbei: true, ball: { x, y, vx: 0, vy: 0 } }
      : { ...z, leben, klebt: true, ball: aufSchlaeger(z.schlaeger.x) };
  }

  const stein = z.steine.find((k) => Math.abs(x - k.x) < k.b / 2 + B.r && Math.abs(y - k.y) < k.h / 2 + B.r);
  if (!stein) return { ...z, ball: { x, y, vx, vy } };

  // Abprallen an der Seite, in die er weniger tief eingedrungen ist
  const dx = x - stein.x;
  const dy = y - stein.y;
  const tiefX = stein.b / 2 + B.r - Math.abs(dx);
  const tiefY = stein.h / 2 + B.r - Math.abs(dy);
  if (tiefX < tiefY) { vx = (dx < 0 ? -1 : 1) * Math.abs(vx); x += (dx < 0 ? -1 : 1) * tiefX; }
  else { vy = (dy < 0 ? -1 : 1) * Math.abs(vy); y += (dy < 0 ? -1 : 1) * tiefY; }

  const nr = z.nr + 1;
  if (stein.leben > 1) {
    return {
      ...z, nr, ball: { x, y, vx, vy },
      steine: z.steine.map((k) => (k.id === stein.id ? { ...k, leben: k.leben - 1 } : k)),
      treffer: [...z.treffer.slice(-5), { id: nr, x: stein.x, y: stein.y, art: 'angeknackst', punkte: 0 }],
    };
  }

  const punkte = BRECHER.punkte[stein.art];
  const steine = z.steine.filter((k) => k.id !== stein.id);
  const extra = stein.art === 'leckerli' && zufall() < BRECHER.extraChance
    ? [{ id: `e${nr}`, x: stein.x, y: stein.y, art: zufall() < BRECHER.extraLeben ? 'leben' : 'breit' }] : [];
  const nach = {
    ...z, nr, steine, punkte: z.punkte + punkte, ball: { x, y, vx, vy },
    extras: [...z.extras, ...extra],
    treffer: [...z.treffer.slice(-5), { id: nr, x: stein.x, y: stein.y, art: stein.art, punkte }],
  };
  if (steine.length > 0) return nach;
  // Abgeräumt: nächstes Level, das Knäuel liegt wieder auf dem Kissen
  const level = z.level + 1;
  return {
    ...nach, level, steine: steineFuer(level), punkte: nach.punkte + BRECHER.punkte.level,
    klebt: true, ball: aufSchlaeger(z.schlaeger.x),
  };
}

/* Ein Takt: Kissen folgt dem Finger, Extras fallen, das Knäuel fliegt. */
export function brecherSchritt(s, dt, schlaegerX, zufall = Math.random) {
  if (s.vorbei || !(dt > 0)) return s;
  const { feld, schlaeger: S } = BRECHER;
  // Ein langer Ruckler (Tablet hängt) wird gekappt – sonst flöge das Knäuel durch alles hindurch
  const zeit = Math.min(dt, 0.1);
  let breitRest = Math.max(0, s.breitRest - zeit);
  let leben = s.leben;

  // Extras fallen; was aufs Kissen trifft, wirkt
  const extras = [];
  for (const e of s.extras) {
    const y = e.y + BRECHER.extraFall * zeit;
    const b0 = breitRest > 0 ? S.breit : S.b;
    const x0 = klemmen(Number.isFinite(schlaegerX) ? schlaegerX : s.schlaeger.x, feld.links + b0 / 2, feld.rechts - b0 / 2);
    if (y >= S.y - 12 && y <= S.y + S.h + 14 && Math.abs(e.x - x0) <= b0 / 2 + 18) {
      if (e.art === 'leben') leben = Math.min(BRECHER.lebenMax, leben + 1);
      else breitRest = BRECHER.breitDauer;
    } else if (y <= feld.unten + 40) {
      extras.push({ ...e, y });
    }
  }

  const b = breitRest > 0 ? S.breit : S.b;
  const x = klemmen(Number.isFinite(schlaegerX) ? schlaegerX : s.schlaeger.x, feld.links + b / 2, feld.rechts - b / 2);
  let z = { ...s, leben, breitRest, extras, schlaeger: { x, b } };
  if (z.klebt) return { ...z, ball: aufSchlaeger(x) };

  const tempo = Math.hypot(z.ball.vx, z.ball.vy);
  const schritte = Math.max(1, Math.ceil((tempo * zeit) / SCHRITTWEITE));
  const teil = zeit / schritte;
  for (let i = 0; i < schritte && !z.klebt && !z.vorbei; i += 1) z = ballSchritt(z, teil, zufall);
  return z;
}

export const brecherLohn = (s) => Math.max(0, Math.min(BRECHER.lohnMax, Math.floor((s.punkte ?? 0) / BRECHER.punkteJeMuenze)));
