import { MUENZ_PAUSE } from './pause.js';

/*
  Kartonturm (2.17.0): Ein Karton pendelt über dem Turm, ein Tipp lässt ihn
  fallen. Was übersteht, fällt ab – der nächste Karton ist nur noch so breit
  wie die Überdeckung. Genau getroffen bleibt die Breite, und nach drei
  perfekten in Folge wird er wieder breiter. Daneben ist Schluss.

  Reine Regeln; Darstellung und Takt in SpielTurm.jsx. Szene 1024 × 768.
*/
export const TURM = {
  mitte: 512,
  breite: 240,          // Sockel und erster Karton
  hoehe: 44,            // Höhe eines Kartons (für die Darstellung)
  hub: 330,             // so weit schwingt das Pendel nach jeder Seite
  tempo0: 300,          // Szenenpunkte je Sekunde am Anfang
  tempoPlus: 16,        // je gestapeltem Karton
  tempoMax: 760,
  perfekt: 9,           // so genau = perfekt (rastet ein)
  mindestBreite: 14,    // schmaler bleibt nichts liegen
  serieFuerBonus: 3,
  bonusBreite: 24,
  lohnJePunkt: 0.4,
  lohnMax: 12,
  pause: MUENZ_PAUSE,
};

export const tempo = (hoehe) => Math.min(TURM.tempoMax, TURM.tempo0 + hoehe * TURM.tempoPlus);

export const turmStart = () => ({
  kisten: [{ x: TURM.mitte, b: TURM.breite }],
  pendel: { x: TURM.mitte - TURM.hub, richtung: 1 },
  breite: TURM.breite,   // Breite des pendelnden Kartons
  serie: 0,              // perfekte in Folge
  punkte: 0,
  letzter: null,         // { perfekt, rest } – für Funken und das abfallende Stück
  vorbei: false,
});

export const turmHoehe = (s) => s.kisten.length - 1;

/* Das Pendel läuft zwischen den Rändern hin und her (Dreieckschwingung). */
export function turmSchritt(s, dt) {
  if (s.vorbei || !(dt > 0)) return s;
  const links = TURM.mitte - TURM.hub;
  const spanne = 2 * TURM.hub;
  // Weg seit dem linken Rand, über beide Richtungen abgewickelt – so kann auch
  // ein langer Ruckler das Pendel nicht aus der Bahn werfen
  const bisher = s.pendel.richtung > 0 ? s.pendel.x - links : 2 * spanne - (s.pendel.x - links);
  const weg = (bisher + tempo(turmHoehe(s)) * Math.min(dt, 0.25)) % (2 * spanne);
  const hin = weg <= spanne;
  return { ...s, pendel: { x: links + (hin ? weg : 2 * spanne - weg), richtung: hin ? 1 : -1 } };
}

/* Tipp: der Karton fällt. */
export function turmFallen(s) {
  if (s.vorbei) return s;
  const oben = s.kisten.at(-1);
  const dx = s.pendel.x - oben.x;
  const perfekt = Math.abs(dx) <= TURM.perfekt;

  // Überdeckung zwischen pendelndem Karton und dem obersten
  const links = Math.max(s.pendel.x - s.breite / 2, oben.x - oben.b / 2);
  const rechts = Math.min(s.pendel.x + s.breite / 2, oben.x + oben.b / 2);
  const bleibt = perfekt ? Math.min(s.breite, oben.b) : rechts - links;
  if (bleibt < TURM.mindestBreite) return { ...s, vorbei: true, letzter: { perfekt: false, rest: null, daneben: true } };

  const x = perfekt ? oben.x : (links + rechts) / 2;
  const serie = perfekt ? s.serie + 1 : 0;
  const bonus = perfekt && serie % TURM.serieFuerBonus === 0 ? TURM.bonusBreite : 0;
  // Das abfallende Stück: was vom pendelnden Karton nicht auf dem Turm liegt
  const restB = perfekt ? 0 : s.breite - bleibt;
  const rest = restB > 0 ? { x: dx > 0 ? rechts + restB / 2 : links - restB / 2, b: restB } : null;
  const hoehe = s.kisten.length;   // Höhe nach dem Ablegen
  return {
    ...s,
    kisten: [...s.kisten, { x, b: Math.min(TURM.breite, bleibt + bonus) }],
    breite: Math.min(TURM.breite, bleibt + bonus),
    // abwechselnd von links und rechts, damit man sich nicht auf einen Takt einschiesst
    pendel: hoehe % 2 === 0 ? { x: TURM.mitte - TURM.hub, richtung: 1 } : { x: TURM.mitte + TURM.hub, richtung: -1 },
    serie,
    punkte: s.punkte + (perfekt ? 2 : 1),
    letzter: { perfekt, rest, daneben: false },
  };
}

export const turmLohn = (s) => Math.max(0, Math.min(TURM.lohnMax, Math.floor((s.punkte ?? 0) * TURM.lohnJePunkt)));
