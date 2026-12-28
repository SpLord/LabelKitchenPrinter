/*
  Erfolge (2.16.0): Abzeichen für das, was sich über Wochen ansammelt.

  Die Tagesaufgaben beginnen jeden Morgen bei null. Hier zählt alles mit, seit
  es die Katze gibt – gedruckte Etiketten, Fütterungen, gefangene Fische –
  und wer ein Ziel erreicht, holt sich einmalig ein paar Münzen ab. Gezählt
  wird über dieselbe Stelle wie bei den Aufgaben (zaehle in useZimmerZustand);
  gepflegte Tage und Herzen kommen aus dem Wachstum und werden hineingereicht.

  Reine Funktionen, jede gibt einen neuen Stand zurück.
*/

export const ERFOLGE = [
  // Die Arbeit in der Küche
  { id: 'drucken100', zaehlt: 'drucken', ziel: 100, lohn: 20, titel: 'Erste Rolle', text: '100 Etiketten gedruckt' },
  { id: 'drucken1000', zaehlt: 'drucken', ziel: 1000, lohn: 80, titel: 'Fleissige Küche', text: '1000 Etiketten gedruckt' },
  { id: 'drucken5000', zaehlt: 'drucken', ziel: 5000, lohn: 250, titel: 'Etikettenkönige', text: '5000 Etiketten gedruckt' },
  // Pflege
  { id: 'tage7', zaehlt: 'tage', ziel: 7, lohn: 25, titel: 'Eine gute Woche', text: '7 Tage gut versorgt' },
  { id: 'tage30', zaehlt: 'tage', ziel: 30, lohn: 80, titel: 'Ein guter Monat', text: '30 Tage gut versorgt' },
  { id: 'tage100', zaehlt: 'tage', ziel: 100, lohn: 200, titel: 'Hundert Tage', text: '100 Tage gut versorgt' },
  { id: 'herzen5', zaehlt: 'herzen', ziel: 5, lohn: 100, titel: 'Beste Freunde', text: 'Alle fünf Herzen gewonnen' },
  { id: 'fuettern10', zaehlt: 'fuettern', ziel: 10, lohn: 10, titel: 'Dosenöffner', text: '10-mal den Napf gefüllt' },
  { id: 'fuettern100', zaehlt: 'fuettern', ziel: 100, lohn: 60, titel: 'Chefkoch für Katzen', text: '100-mal den Napf gefüllt' },
  { id: 'besonders10', zaehlt: 'besonders', ziel: 10, lohn: 25, titel: 'Feinschmeckerin', text: '10-mal etwas Besonderes serviert' },
  { id: 'wasser30', zaehlt: 'wasser', ziel: 30, lohn: 25, titel: 'Immer frisch', text: '30-mal Wasser aufgefüllt' },
  { id: 'streicheln50', zaehlt: 'streicheln', ziel: 50, lohn: 15, titel: 'Schmusekatze', text: '50-mal gestreichelt' },
  { id: 'streicheln500', zaehlt: 'streicheln', ziel: 500, lohn: 70, titel: 'Kraulprofi', text: '500-mal gestreichelt' },
  { id: 'kuscheln20', zaehlt: 'kuscheln', ziel: 20, lohn: 20, titel: 'Kuschelstunde', text: '20-mal gekuschelt' },
  { id: 'putzen10', zaehlt: 'putzen', ziel: 10, lohn: 10, titel: 'Saubere Sache', text: '10-mal geputzt' },
  { id: 'putzen100', zaehlt: 'putzen', ziel: 100, lohn: 60, titel: 'Blitzblank', text: '100-mal geputzt' },
  { id: 'geschenk7', zaehlt: 'geschenk', ziel: 7, lohn: 15, titel: 'Päckchenzeit', text: '7 Geschenke geöffnet' },
  { id: 'geschenk30', zaehlt: 'geschenk', ziel: 30, lohn: 50, titel: 'Bescherung', text: '30 Geschenke geöffnet' },
  // Spielen
  { id: 'spielen10', zaehlt: 'spielen', ziel: 10, lohn: 10, titel: 'Spielkameraden', text: '10 Spiele gespielt' },
  { id: 'spielen100', zaehlt: 'spielen', ziel: 100, lohn: 60, titel: 'Spielekiste leer', text: '100 Spiele gespielt' },
  { id: 'fische50', zaehlt: 'fische', ziel: 50, lohn: 30, titel: 'Petri Heil', text: '50 Fische geangelt' },
  { id: 'goldfisch5', zaehlt: 'goldfisch', ziel: 5, lohn: 40, titel: 'Goldrausch', text: '5 Goldfische geangelt' },
  { id: 'meter2000', zaehlt: 'meter', ziel: 2000, lohn: 40, titel: 'Marathon', text: '2000 m beim Gurkenhüpfer gerannt' },
  { id: 'sterne30', zaehlt: 'sterne', ziel: 30, lohn: 40, titel: 'Sternensammlerin', text: '30 Sterne in der Leckerli-Reise' },
  { id: 'reise30', zaehlt: 'reise', ziel: 30, lohn: 40, titel: 'Weitgereist', text: '30 Level der Leckerli-Reise geschafft' },
  { id: 'maeuse50', zaehlt: 'maeuse', ziel: 50, lohn: 30, titel: 'Mäuseschreck', text: '50 Mäuse erwischt' },
  { id: 'leckerli100', zaehlt: 'leckerli', ziel: 100, lohn: 30, titel: 'Naschkatze', text: '100 Leckerlis gefangen' },
  { id: 'blasen200', zaehlt: 'blasen', ziel: 200, lohn: 25, titel: 'Plopp!', text: '200 Seifenblasen platzen lassen' },
  { id: 'apport30', zaehlt: 'apport', ziel: 30, lohn: 25, titel: 'Fast ein Hund', text: '30-mal apportiert' },
  { id: 'memory10', zaehlt: 'memory', ziel: 10, lohn: 25, titel: 'Elefantengedächtnis', text: '10 Memorys gelöst' },
  { id: 'kartons300', zaehlt: 'kartons', ziel: 300, lohn: 40, titel: 'Hoch hinaus', text: '300 Kartons gestapelt' },
  { id: 'brecher5000', zaehlt: 'brecherPunkte', ziel: 5000, lohn: 40, titel: 'Abrissbirne', text: '5000 Punkte im Wollknäuel-Brecher' },
  { id: 'gefunden25', zaehlt: 'gefunden', ziel: 25, lohn: 25, titel: 'Hab dich!', text: '25-mal im Versteckspiel gefunden' },
];

const NACH_ID = new Map(ERFOLGE.map((e) => [e.id, e]));

/* Gespeicherten Stand prüfen – alles Fremde fällt weg. */
export function erfolgeLesen(roh) {
  let d;
  try { d = JSON.parse(roh); } catch { d = null; }
  if (!d || typeof d !== 'object') return { zahlen: {}, abgeholt: [] };
  const zahlen = Object.fromEntries(
    Object.entries(d.zahlen && typeof d.zahlen === 'object' ? d.zahlen : {})
      .filter(([, v]) => Number.isFinite(v) && v >= 0),
  );
  const abgeholt = (Array.isArray(d.abgeholt) ? d.abgeholt : []).filter((id) => NACH_ID.has(id));
  return { zahlen, abgeholt: [...new Set(abgeholt)] };
}

export function mitzaehlen(stand, was, n = 1) {
  if (!(n > 0)) return stand;
  return { ...stand, zahlen: { ...stand.zahlen, [was]: (stand.zahlen[was] ?? 0) + n } };
}

/* aussen: Werte, die nicht gezählt werden, sondern anderswo wachsen ({ tage, herzen }). */
const wert = (stand, zaehlt, aussen = {}) => {
  const v = zaehlt in aussen ? aussen[zaehlt] : stand.zahlen[zaehlt];
  return Number.isFinite(v) && v > 0 ? v : 0;
};

export const fortschritt = (stand, e, aussen) => Math.min(e.ziel, Math.floor(wert(stand, e.zaehlt, aussen)));

export const abholbar = (stand, id, aussen) => {
  const e = NACH_ID.get(id);
  return Boolean(e) && !stand.abgeholt.includes(id) && fortschritt(stand, e, aussen) >= e.ziel;
};

export function abholen(stand, id, aussen) {
  if (!abholbar(stand, id, aussen)) return { stand, lohn: 0 };
  return { stand: { ...stand, abgeholt: [...stand.abgeholt, id] }, lohn: NACH_ID.get(id).lohn };
}

export const offeneErfolge = (stand, aussen) => ERFOLGE.filter((e) => abholbar(stand, e.id, aussen)).length;
