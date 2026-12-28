import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { clampNeed, feed } from './needs.js';
import {
  KRANK_SCHWELLE, MEDIZIN_FUELLT,
  freudeVerfall, gesamtzustand, schlaeft, wirdKrank,
} from './tamagotchi.js';
import { DURST_PRO_STUNDE, HUNGER_PRO_STUNDE, RUHE_NACH, TOBEN, nachDemToben, verfallen } from './verfall.js';

const KEY_HUNGER = 'cat_hunger';
const KEY_THIRST = 'cat_thirst';
const KEY_FREUDE = 'cat_freude';
const KEY_KRANK = 'cat_krank';
const KEY_NOT_SEIT = 'cat_notSeit';
const KEY_SEEN = 'cat_lastSeen';
const KEY_AKTIV = 'cat_lastAktiv';
const START = 80;
const TAKT = 60000; // eine Minute

const lesenZeit = (key) => {
  try {
    const v = Number(localStorage.getItem(key));
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch { return null; }
};

const lesen = (key) => {
  try {
    const roh = localStorage.getItem(key);
    // Fehlt der Schlüssel, liefert getItem null – und Number(null) ist 0.
    // Ohne diese Prüfung startete die Katze auf einem frischen Gerät bei 0 %,
    // also sofort ausgehungert.
    if (roh === null || roh.trim() === '') return START;
    const v = Number(roh);
    return Number.isFinite(v) ? clampNeed(v) : START;
  } catch {
    return START;
  }
};

const schreiben = (key, wert) => {
  try { localStorage.setItem(key, String(wert)); } catch { /* Speicher nicht verfügbar */ }
};

/*
  Hunger, Durst und Zufriedenheit der Katze.

  Alles hängt an der echten Uhr (Regeln in verfall.js): nachgeholt wird die
  Spanne seit dem letzten Mal – beim Minutentakt, beim Aufwachen des Tablets
  und beim Laden. Bis 2.15.1 fiel je Tick ein fester Betrag; schlief das
  Tablet, stand der Hunger, und sie wurde praktisch nie hungrig.
*/
const OHNE_WIRKUNG = { hungerFaktor: 1, durstFaktor: 1, freudeFaktor: 1, schlafErholung: false };

/* Erholung im Schlaf, wenn die Kuschelhöhle gekauft ist – Punkte je Stunde. */
export const SCHLAF_ERHOLUNG_PRO_STUNDE = 4;

export default function useCatNeeds(haeufchen = 0, wirkung = OHNE_WIRKUNG) {
  const { hungerFaktor, durstFaktor, freudeFaktor, schlafErholung } = { ...OHNE_WIRKUNG, ...wirkung };
  const [hunger, setHunger] = useState(() => lesen(KEY_HUNGER));
  const [thirst, setThirst] = useState(() => lesen(KEY_THIRST));
  const [freude, setFreude] = useState(() => lesen(KEY_FREUDE));
  const [krank, setKrank] = useState(() => {
    try { return localStorage.getItem(KEY_KRANK) === '1'; } catch { return false; }
  });
  // Seit wann ist etwas im Argen? Grundlage für die Krankheit.
  const notSeitRef = useRef(null);

  useEffect(() => { schreiben(KEY_HUNGER, hunger); }, [hunger]);
  useEffect(() => { schreiben(KEY_THIRST, thirst); }, [thirst]);
  useEffect(() => { schreiben(KEY_FREUDE, freude); }, [freude]);
  useEffect(() => {
    try { localStorage.setItem(KEY_KRANK, krank ? '1' : '0'); } catch { /* gesperrt */ }
  }, [krank]);

  useEffect(() => {
    notSeitRef.current = lesenZeit(KEY_NOT_SEIT);
  }, []);

  /*
    Der Ablauf liest den Stand über einen Ref und startet genau einmal. Hinge
    er an [hunger, thirst, ...], würde er bei jeder Änderung neu beginnen –
    derselbe Fehler, der den Zufriedenheitsverfall monatelang lahmgelegt hat.
  */
  const standRef = useRef(null);
  standRef.current = { hunger, thirst, haeufchen, hungerFaktor, durstFaktor, freudeFaktor, schlafErholung };

  useEffect(() => {
    // Bis wohin ist schon gerechnet, und wann hat zuletzt jemand das Tablet angefasst?
    let gerechnetBis = lesenZeit(KEY_SEEN) ?? Date.now();
    let aktiv = lesenZeit(KEY_AKTIV) ?? gerechnetBis;
    let aktivGespeichert = aktiv;

    const nachholen = () => {
      const jetzt = Date.now();
      const von = gerechnetBis;
      // Uhr zurückgestellt oder doppelt ausgelöst: nichts zu tun
      if (!(jetzt > von)) { gerechnetBis = Math.min(gerechnetBis, jetzt); return; }
      gerechnetBis = jetzt;
      schreiben(KEY_SEEN, jetzt);

      const st = standRef.current;
      const spanne = { von, bis: jetzt, aktivBis: aktiv + RUHE_NACH };
      setHunger((v) => verfallen(v, { ...spanne, proStunde: HUNGER_PRO_STUNDE, faktor: st.hungerFaktor }));
      setThirst((v) => verfallen(v, { ...spanne, proStunde: DURST_PRO_STUNDE, faktor: st.durstFaktor }));
      // Zufriedenheit: schneller, wenn etwas fehlt oder Dreck liegt; mit
      // Kuschelhöhle ist die Nacht Erholung statt Abbau
      setFreude((v) => verfallen(v, {
        ...spanne,
        proStunde: freudeVerfall({ hunger: st.hunger, thirst: st.thirst, haeufchen: st.haeufchen }),
        faktor: st.freudeFaktor,
        nachtPlus: st.schlafErholung ? SCHLAF_ERHOLUNG_PRO_STUNDE : 0,
      }));
    };

    /*
      Jemand ist da. Erst nachholen, dann merken: sonst zählte das ganze
      Wochenende als "besetzt", sobald am Montag der erste Finger aufs Glas kommt.
    */
    const angefasst = () => {
      nachholen();
      aktiv = Date.now();
      if (aktiv - aktivGespeichert > 30_000) { aktivGespeichert = aktiv; schreiben(KEY_AKTIV, aktiv); }
    };
    const aufgewacht = () => { if (document.visibilityState === 'visible') nachholen(); };

    nachholen();
    const id = setInterval(nachholen, TAKT);
    window.addEventListener('pointerdown', angefasst, true);
    window.addEventListener('keydown', angefasst, true);
    window.addEventListener('etikett-gedruckt', angefasst);
    document.addEventListener('visibilitychange', aufgewacht);
    window.addEventListener('focus', nachholen);
    return () => {
      clearInterval(id);
      window.removeEventListener('pointerdown', angefasst, true);
      window.removeEventListener('keydown', angefasst, true);
      window.removeEventListener('etikett-gedruckt', angefasst);
      document.removeEventListener('visibilitychange', aufgewacht);
      window.removeEventListener('focus', nachholen);
      schreiben(KEY_AKTIV, aktiv);
    };
  }, []);

  // Stabile Referenzen: sonst startet jede Effektschleife, die sie als
  // Abhängigkeit führt, bei jedem Render neu.
  const fuettern = useCallback((menge) => setHunger((v) => feed(v, menge)), []);
  const traenken = useCallback((menge) => setThirst((v) => feed(v, menge)), []);

  // Krank wird sie nur nach anhaltender Not – nie zufällig, nie tödlich.
  useEffect(() => {
    const inNot = Math.min(clampNeed(hunger), clampNeed(thirst)) < KRANK_SCHWELLE;
    if (!inNot) {
      notSeitRef.current = null;
      try { localStorage.removeItem(KEY_NOT_SEIT); } catch { /* gesperrt */ }
      return;
    }
    if (!notSeitRef.current) {
      notSeitRef.current = Date.now();
      schreiben(KEY_NOT_SEIT, notSeitRef.current);
    }
    if (wirdKrank({ hunger, thirst, notSeit: notSeitRef.current, krank })) setKrank(true);
  }, [hunger, thirst, krank]);

  const erfreuen = useCallback((menge) => setFreude((v) => feed(v, menge)), []);
  // Nach einem Spiel: durstig und ein bisschen hungrig (verfall.js)
  const toben = useCallback(() => {
    setHunger((v) => nachDemToben(v, TOBEN.hunger));
    setThirst((v) => nachDemToben(v, TOBEN.durst));
  }, []);

  const heilen = useCallback(() => {
    setKrank(false);
    notSeitRef.current = null;
    try { localStorage.removeItem(KEY_NOT_SEIT); } catch { /* gesperrt */ }
    setHunger((v) => feed(v, MEDIZIN_FUELLT));
    setThirst((v) => feed(v, MEDIZIN_FUELLT));
  }, []);

  return useMemo(
    () => ({
      hunger, thirst, freude, krank,
      zustand: gesamtzustand({ hunger, thirst, freude, krank }),
      schlaeft: schlaeft(),
      fuettern, traenken, erfreuen, heilen, toben,
    }),
    [hunger, thirst, freude, krank, fuettern, traenken, erfreuen, heilen, toben],
  );
}
