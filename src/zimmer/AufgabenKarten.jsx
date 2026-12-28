import { useState } from 'react';
import { AUFGABEN, DRUCK, abholbar, aufgabenFuer, fortschritt } from './aufgaben.js';
import { ERFOLGE, abholbar as erfolgBereit, fortschritt as erfolgStand } from './erfolge.js';
import { schichtSchluessel } from '../print/schicht.js';

/* Wie viele heutige Aufgaben fertig sind, aber noch nicht abgeholt – für den Knopf im Kopf. */
export const offeneBelohnungen = (aufgaben) => {
  const tag = schichtSchluessel(new Date());
  const stand = aufgaben?.tag === tag ? aufgaben : { tag, zaehler: {}, abgeholt: [] };
  return aufgabenFuer(tag).filter((id) => abholbar(stand, id)).length;
};

/*
  Erfolge (2.16.0): was sich über Wochen ansammelt. Abholbares steht oben,
  dann das, was am weitesten ist; Erledigtes rutscht ans Ende.
*/
const STATISTIK = [
  ['drucken', 'Etiketten'], ['fuettern', 'gefüttert'], ['streicheln', 'gestreichelt'], ['spielen', 'Spiele'], ['putzen', 'geputzt'],
];

function ErfolgeListe({ zustand, onLohn }) {
  const { erfolge, erfolgWerte } = zustand;
  const rang = (e) => {
    if (erfolge.abgeholt.includes(e.id)) return 2;
    return erfolgBereit(erfolge, e.id, erfolgWerte) ? 0 : 1;
  };
  const anteil = (e) => erfolgStand(erfolge, e, erfolgWerte) / e.ziel;
  const liste = [...ERFOLGE].sort((a, b) => rang(a) - rang(b) || anteil(b) - anteil(a));
  return (
    <>
      <p className="zimmer-statistik" aria-label="Bisher insgesamt">
        <span><strong>{erfolgWerte.tage}</strong> gute Tage</span>
        {STATISTIK.map(([was, text]) => (
          <span key={was}><strong>{Math.floor(erfolge.zahlen[was] ?? 0)}</strong> {text}</span>
        ))}
      </p>
      <ol>
        {liste.map((e) => {
          const f = erfolgStand(erfolge, e, erfolgWerte);
          const fertig = erfolge.abgeholt.includes(e.id);
          const bereit = erfolgBereit(erfolge, e.id, erfolgWerte);
          return (
            <li key={e.id} className={fertig ? 'fertig' : bereit ? 'bereit' : ''} data-erfolg={e.id}>
              <span className="zimmer-aufgabe-text">
                <strong>{e.titel}</strong>
                <span className="zimmer-aufgabe-balken" aria-hidden="true"><span style={{ width: `${(f / e.ziel) * 100}%` }} /></span>
                <small>{e.text} – {f} / {e.ziel}</small>
              </span>
              {fertig ? (
                <span className="zimmer-hat">geschafft</span>
              ) : (
                <button className="zimmer-preis" disabled={!bereit}
                        onClick={() => { const l = zustand.erfolgAbholen(e.id); if (l > 0) onLohn(l); }}>
                  abholen <span className="zimmer-muenze" aria-hidden="true" /> {e.lohn}
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}

/*
  Blatt "Aufgaben" (2.6.0): die Aufgaben für heute, jeweils mit Fortschritt
  und Lohn, dazu der Stand der Etiketten-Münzen. Seit 2.16.0 daneben die Erfolge.
*/
export default function AufgabenKarten({ zustand, onLohn }) {
  const tag = schichtSchluessel(new Date());
  const stand = zustand.aufgaben?.tag === tag ? zustand.aufgaben : { tag, zaehler: {}, abgeholt: [] };
  const druck = zustand.druckHeute?.tag === tag ? zustand.druckHeute.summe : 0;
  const [ansicht, setAnsicht] = useState('heute');
  const heuteOffen = offeneBelohnungen(zustand.aufgaben);
  const reiter = (id, titel, offen) => (
    <button type="button" role="tab" aria-selected={ansicht === id} className={ansicht === id ? 'aktiv' : ''} onClick={() => setAnsicht(id)}>
      {titel}{offen > 0 && <span className="zimmer-abzeichen">{offen}</span>}
    </button>
  );
  return (
    <div className="zimmer-aufgaben">
      <div className="zimmer-reiter" role="tablist" aria-label="Aufgaben oder Erfolge">
        {reiter('heute', 'Heute', heuteOffen)}
        {reiter('erfolge', 'Erfolge', zustand.erfolgeOffen)}
      </div>
      {ansicht === 'erfolge' ? <ErfolgeListe zustand={zustand} onLohn={onLohn} /> : (
      <>
      <ol>
        {aufgabenFuer(tag).map((id) => {
          const a = AUFGABEN[id];
          const f = fortschritt(stand, id);
          const fertig = stand.abgeholt.includes(id);
          const bereit = abholbar(stand, id);
          return (
            <li key={id} className={fertig ? 'fertig' : bereit ? 'bereit' : ''} data-aufgabe={id}>
              <span className="zimmer-aufgabe-text">
                <strong>{a.titel}</strong>
                <span className="zimmer-aufgabe-balken" aria-hidden="true"><span style={{ width: `${(f / a.ziel) * 100}%` }} /></span>
                <small>{f} / {a.ziel}</small>
              </span>
              {fertig ? (
                <span className="zimmer-hat">erledigt</span>
              ) : (
                <button className="zimmer-preis" disabled={!bereit}
                        onClick={() => { const l = zustand.aufgabeAbholen(id); if (l > 0) onLohn(l); }}>
                  abholen <span className="zimmer-muenze" aria-hidden="true" /> {a.lohn}
                </button>
              )}
            </li>
          );
        })}
      </ol>
      <p className="zimmer-hinweis">
        Etiketten-Münzen heute: <strong>{druck} / {DRUCK.max}</strong> – jedes gedruckte Etikett bringt eine Münze.
        Morgen gibt es neue Aufgaben.
      </p>
      </>
      )}
    </div>
  );
}
