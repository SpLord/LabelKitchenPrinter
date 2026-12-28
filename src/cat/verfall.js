/*
  Verfall von Hunger, Durst und Zufriedenheit über ECHTE Zeit (2.16.0).

  Bis 2.15.1 fiel der Hunger je Intervall-Tick um einen festen Betrag. Das
  hatte zwei Folgen, die zusammen wirkten wie "sie wird nie hungrig":
  - Schlief das Tablet, standen die Timer – und mit ihnen der Hunger. Nachgeholt
    wurde nur beim Neuladen, und das passiert auf dem Küchentablet fast nie.
  - Die Rate war 1,2 je Stunde: von satt bis hungrig rund 33 wache Stunden.

  Jetzt wie bei einer echten Katze: morgens gefüttert, abends wieder hungrig.
  Gerechnet wird immer über die Spanne zwischen zwei Zeitpunkten, egal ob
  dazwischen ein Tick, eine Nacht oder ein Wochenende lag.

  Ruhe: Ist niemand da (Küche zu, Wochenende), fällt nichts unter den
  Ruheboden. Sie begrüsst dann sehr hungrig, aber nicht krank – krank wird sie
  nur, wenn Leute da sind und sie trotzdem nichts bekommt. Ein Werkzeug im
  Küchendienst darf für geschlossene Tage keine Strafe verteilen.

  Reine Funktionen, die Zeit wird hineingereicht.
*/

import { NEED_MAX, clampNeed } from './needs.js';
import { SCHLAF_BIS, SCHLAF_VON, VERFALL_FAKTOR_SCHLAF } from './tamagotchi.js';

/* Von satt (90) bis hungrig (unter 40) rund zehn wache Stunden. */
export const HUNGER_PRO_STUNDE = 5;
/* Durst meldet sich etwas eher – getrunken wird öfter als gefressen. */
export const DURST_PRO_STUNDE = 6;

/* So lange nach dem letzten Handgriff am Tablet gilt die Küche als besetzt. */
export const RUHE_NACH = 3 * 3_600_000;
/* Tiefer fällt ohne Leute nichts: deutlich hungrig (unter 40), nicht krank (unter 15). */
export const RUHE_BODEN = 20;

const STUNDE = 3_600_000;
/* Mehr als das rechnen wir nicht nach – der Ruheboden ist dann längst erreicht. */
const HOECHSTENS = 60 * 24 * STUNDE;

const nachts = (h) => h >= SCHLAF_VON || h < SCHLAF_BIS;

/* Die nächste Grenze zwischen Tag und Nacht nach t (6 oder 22 Uhr Ortszeit). */
const naechsteGrenze = (t) => {
  const d = new Date(t);
  const h = d.getHours();
  const ziel = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h < SCHLAF_BIS ? SCHLAF_BIS : h < SCHLAF_VON ? SCHLAF_VON : 24 + SCHLAF_BIS);
  return ziel.getTime();
};

/* Wie viele Stunden der Spanne auf den Tag fallen und wie viele auf die Nacht. */
export function stunden(von, bis) {
  if (!Number.isFinite(von) || !Number.isFinite(bis) || bis <= von) return { tag: 0, nacht: 0 };
  let t = Math.max(von, bis - HOECHSTENS);
  let tag = 0;
  let nacht = 0;
  while (t < bis) {
    const ende = Math.min(bis, naechsteGrenze(t));
    const dauer = (ende - t) / STUNDE;
    if (nachts(new Date(t).getHours())) nacht += dauer; else tag += dauer;
    t = ende;
  }
  return { tag, nacht };
}

/* Verlust über eine Spanne; nachtPlus macht die Nacht zur Erholung (Kuschelhöhle). */
const aenderung = (von, bis, proStunde, nachtPlus) => {
  const { tag, nacht } = stunden(von, bis);
  if (nachtPlus > 0) return nacht * nachtPlus - tag * proStunde;
  return -(tag + nacht * VERFALL_FAKTOR_SCHLAF) * proStunde;
};

/*
  Neuer Wert nach der Spanne von..bis.
    proStunde  Verlust je wacher Stunde
    faktor     Bremse aus der Ausstattung (0,75 = ein Viertel langsamer)
    aktivBis   bis hierhin gilt die Küche als besetzt (letzter Handgriff + RUHE_NACH);
               fehlt die Angabe, gilt die ganze Spanne als Ruhe
    nachtPlus  Zuwachs je Nachtstunde statt Verlust (nur Zufriedenheit)
*/
export function verfallen(wert, { von, bis, proStunde, faktor = 1, aktivBis = -Infinity, nachtPlus = 0 }) {
  const start = clampNeed(wert);
  if (!Number.isFinite(von) || !Number.isFinite(bis) || bis <= von) return start;
  const rate = proStunde * faktor;

  // Besetzte Zeit: fällt ungebremst
  const grenze = Math.min(bis, Math.max(von, aktivBis));
  const nachAktiv = Math.max(0, Math.min(NEED_MAX, start + aenderung(von, grenze, rate, nachtPlus)));
  if (grenze >= bis) return nachAktiv;

  // Ruhe: Zuwachs zählt, Verlust nur bis zum Ruheboden
  const d = aenderung(grenze, bis, rate, nachtPlus);
  if (d >= 0) return Math.min(NEED_MAX, nachAktiv + d);
  if (nachAktiv <= RUHE_BODEN) return nachAktiv;
  return Math.max(RUHE_BODEN, nachAktiv + d);
}

/*
  Toben macht durstig und ein bisschen hungrig (2.16.0) – nach jedem Spiel.
  Wie die Ruhe nie unter den Boden: vom Spielen allein wird sie nicht krank.
*/
export const TOBEN = { hunger: 2, durst: 4 };
export const nachDemToben = (wert, minus) => {
  const start = clampNeed(wert);
  if (!(minus > 0) || start <= RUHE_BODEN) return start;
  return Math.max(RUHE_BODEN, start - minus);
};
