import { useEffect, useRef, useState } from 'react';
import { festhalten, inSzene } from './SpielFederangel.jsx';
import { LECKERLI, fallplan, fangStart, gefangen, nachDaneben, nachFang } from './spiele.js';
import { Funken } from './SpielEffekte.jsx';

const K = { stroke: '#2f2a26', strokeLinejoin: 'round', strokeLinecap: 'round' };

const FISCH = (farbe) => (
  <g {...K} strokeWidth="3.5"><path d="M-20 0 q14 -16 30 0 q-16 16 -30 0 Z" fill={farbe} /><path d="M-20 0 l-12 -9 v18 Z" fill={farbe} /><circle cx="2" cy="-2" r="2.5" fill="#2f2a26" stroke="none" /></g>
);
const BILD = {
  fisch: FISCH('#fb923c'),
  keks: <g {...K} strokeWidth="3.5"><circle r="15" fill="#d6a15d" /><circle cx="-5" cy="-4" r="2.5" fill="#7c4a1e" stroke="none" /><circle cx="5" cy="3" r="2.5" fill="#7c4a1e" stroke="none" /><circle cx="-2" cy="7" r="2" fill="#7c4a1e" stroke="none" /></g>,
  // Golden: zählt dreifach (2.17.0)
  gold: <g><circle r="26" fill="#fef08a" opacity="0.6" className="zimmer-leckerli-glanz" />{FISCH('#facc15')}</g>,
  // Gurke: ausweichen! Wie im Gurkenhüpfer
  gurke: (
    <g {...K} strokeWidth="3.5">
      <path d="M-24 2 C-26 -16 22 -22 24 -6 C26 8 -22 14 -24 2 Z" fill="#4ade80" />
      <g fill="#166534" stroke="none"><circle cx="-10" cy="-6" r="2.2" /><circle cx="2" cy="-10" r="2.2" /><circle cx="12" cy="-5" r="2.2" /></g>
    </g>
  ),
};
const Leckerli = ({ art }) => BILD[art] ?? BILD.keks;

/*
  Bis zu 10 Münzen je Runde, danach kurze Pause (pause.js; bis 2.11.0 eine Stunde) – die
  Bis zu 10 Münzen je Runde, eine Runde pro Stunde (Design 2026-10-06 – die
  Münzquelle, die mit dem alten Leckerli-Regen wegfiel, jetzt mit Grenze).

  Kein Takt pro Bild: jedes Leckerli fällt per CSS-Animation, und ob es im
  Napf landet, prüft ein einzelner Timer genau dann, wenn es unten ankommt.
*/
export default function SpielLeckerli({ onEnde }) {
  const flaecheRef = useRef(null);
  const [napfX, setNapfX] = useState(512);
  const napfRef = useRef(512);
  const [fallend, setFallend] = useState([]);   // { id, x, fallzeit, art, status }
  // Punkte, gefangene Leckerlis und Serie (Regeln: nachFang in spiele.js)
  const [stand, setStand] = useState(fangStart);
  // Über einen Ref fortschreiben: die Timer unten laufen aus einem einzigen Effekt
  const standRef = useRef(stand);
  const setzeStand = (neu) => { standRef.current = neu; setStand(neu); };
  const [ruck, setRuck] = useState(0);   // Gurke im Napf: er wackelt
  const [rest, setRest] = useState(LECKERLI.dauer);
  const [pops, setPops] = useState([]);

  useEffect(() => {
    const plan = fallplan();
    const uhren = [];
    const beginn = Date.now();
    for (const l of plan) {
      uhren.push(setTimeout(() => setFallend((f) => [...f, { ...l, status: 'faellt' }]), l.ab));
      uhren.push(setTimeout(() => {
        const drin = gefangen(l.x, napfRef.current);
        if (drin) {
          const neu = nachFang(standRef.current, l.art);
          const text = `${neu.plus > 0 ? '+' : '−'}${Math.abs(neu.plus)}${neu.bonus ? ' Serie!' : ''}`;
          setzeStand(neu);
          setPops((p) => [...p.slice(-4), { id: l.id, x: l.x, text, art: l.art }]);
          if (l.art === 'gurke') setRuck((n) => n + 1);
        } else {
          setzeStand(nachDaneben(standRef.current, l.art));
        }
        setFallend((f) => f.map((e) => (e.id === l.id ? { ...e, status: drin ? 'gefangen' : 'daneben' } : e)));
        // Nach kurzer Zeit wegräumen
        uhren.push(setTimeout(() => setFallend((f) => f.filter((e) => e.id !== l.id)), 700));
      }, l.ab + l.fallzeit));
    }
    const zeit = setInterval(() => {
      const uebrig = Math.max(0, LECKERLI.dauer - (Date.now() - beginn));
      setRest(uebrig);
    }, 250);
    return () => { uhren.forEach(clearTimeout); clearInterval(zeit); };
  }, []);

  useEffect(() => { if (rest === 0) onEnde(stand.punkte, stand.gefangen); }, [rest, stand, onEnde]);

  const bewegen = (e) => {
    if (!flaecheRef.current) return;
    const x = Math.max(LECKERLI.links, Math.min(LECKERLI.rechts, inSzene(e, flaecheRef.current).x));
    napfRef.current = x;
    setNapfX(x);
  };

  const strecke = LECKERLI.napfHoehe - LECKERLI.start;
  return (
    <div className="zimmer-spiel zimmer-spiel-leckerli" ref={flaecheRef} onPointerMove={bewegen} onPointerDown={(e) => { festhalten(e); bewegen(e); }}
         role="application" aria-label="Leckerli fangen – den Napf mit dem Finger verschieben">
      {/* Jedes fallende Teil ist eine eigene Ebene (2.18.0): das Fallen läuft dann im
          Grafikchip, und das Zimmer darunter wird nicht in jedem Bild neu gemalt */}
      {fallend.map((l) => (
        <div key={l.id} className="leckerli-teil" data-art={l.art} data-x={l.x} aria-hidden="true"
             style={{ left: `calc(${l.x} * var(--e))`, top: `calc(${LECKERLI.start} * var(--e))` }}>
          <div className={`zimmer-leckerli ${l.status}`}
               style={{ '--strecke': `calc(${strecke} * var(--e))`, animationDuration: `${l.fallzeit}ms` }}>
            <svg viewBox="-36 -36 72 72"><Leckerli art={l.art} /></svg>
          </div>
        </div>
      ))}
      {/* Der Napf folgt dem Finger */}
      <div className="leckerli-napf" aria-hidden="true"
           style={{ top: `calc(${LECKERLI.napfHoehe + 26} * var(--e))`, transform: `translate3d(calc(${napfX} * var(--e)), 0, 0)` }}>
        <svg viewBox="-70 -44 140 60">
          <g key={ruck} className={ruck > 0 ? 'zimmer-napf-ruck' : ''} {...K} strokeWidth="5">
            {/* Golden statt rot: sonst sähe es aus wie ein zweiter Futternapf */}
            <path d="M-58 -26 h116 l-10 34 h-96 Z" fill="#fbbf24" />
            <ellipse cx="0" cy="-26" rx="58" ry="10" fill="#b45309" strokeWidth="4" />
            <path d="M-30 -6 h60" stroke="#fde68a" strokeWidth="5" />
          </g>
        </svg>
      </div>
      {/* Funken beim Fang, golden etwas grösser – nur dann liegt überhaupt eine Grafik darüber */}
      {pops.some((p) => p.art !== 'gurke') && (
        <svg viewBox="0 0 1024 768" className="zimmer-spiel-svg" aria-hidden="true" pointerEvents="none">
          {pops.filter((p) => p.art !== 'gurke').map((p) => (
            <Funken key={p.id} x={p.x} y={LECKERLI.napfHoehe} groesse={p.art === 'gold' ? 1.4 : 0.8} />
          ))}
        </svg>
      )}
      {pops.map((p) => (
        <span key={p.id} className={`zimmer-spiel-plus ${p.art === 'gurke' ? 'minus' : ''}`} style={{ left: `${p.x / 10.24}%` }}>{p.text}</span>
      ))}
      <div className="zimmer-spiel-hud">
        <span><strong>{Math.min(stand.punkte, LECKERLI.maxMuenzen)}</strong> / {LECKERLI.maxMuenzen} Münzen</span>
        {stand.serie >= 2 && <span className="zimmer-spiel-serie">Serie <strong>{stand.serie}</strong></span>}
        <span className="zimmer-spiel-zeit">{Math.ceil(rest / 1000)} s</span>
        <button className="zimmer-knopf" onClick={() => onEnde(stand.punkte, stand.gefangen)}>Fertig</button>
      </div>
    </div>
  );
}
