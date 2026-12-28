import { memo, useEffect, useRef, useState } from 'react';
import KatzePose from './KatzePose.jsx';
import Bestenliste from './Bestenliste.jsx';
import useTakt from './useTakt.js';
import { festhalten, inSzene } from './SpielFederangel.jsx';
import { Aufsteiger, Funken, Hinweis } from './SpielEffekte.jsx';
import { BRECHER, brecherLohn, brecherLos, brecherSchritt, brecherStart } from './brecher.js';

const K = { stroke: '#2f2a26', strokeWidth: 4, strokeLinejoin: 'round', strokeLinecap: 'round' };
const F = BRECHER.feld;
const W = 1600;   // Hintergrund reicht über die Szene hinaus (breite Bildschirme)

/*
  memo: ein Karton ändert sich nur, wenn er getroffen wird – die Regeln geben
  dann ein neues Objekt zurück, alle anderen bleiben dieselben. So baut React
  nicht in jedem Bild dreissig Kartons neu.
*/
const Stein = memo(function Stein({ k }) {
  const x = -k.b / 2;
  const y = -k.h / 2;
  if (k.art === 'kiste') {
    return (
      <g {...K} strokeWidth="3.5">
        <rect x={x} y={y} width={k.b} height={k.h} rx="4" fill={k.leben > 1 ? '#a16207' : '#c2853a'} />
        <path d={`M${x + k.b / 3} ${y} v${k.h} M${x + (2 * k.b) / 3} ${y} v${k.h}`} strokeWidth="2.5" />
        {/* Einmal getroffen: ein Riss */}
        {k.leben === 1 && <path d={`M-10 ${y} l8 12 l-9 8 l10 ${k.h - 20}`} fill="none" stroke="#fff7ed" strokeWidth="3" />}
      </g>
    );
  }
  return (
    <g {...K} strokeWidth="3.5">
      <rect x={x} y={y} width={k.b} height={k.h} rx="4" fill={k.art === 'leckerli' ? '#fde68a' : '#d6a15d'} />
      {k.art === 'leckerli'
        ? <g strokeWidth="2.5"><path d="M-14 0 q10 -11 22 0 q-12 11 -22 0 Z" fill="#fb923c" /><path d="M-14 0 l-8 -6 v12 Z" fill="#fb923c" /></g>
        : <rect x="-8" y={y} width="16" height={k.h} fill="#f5deb3" strokeWidth="2.5" />}
    </g>
  );
});

const Extra = ({ art }) => (art === 'leben'
  ? <g {...K} strokeWidth="3"><circle r="20" fill="#fff" /><path d="M0 -4 C-5 -13 -17 -9 -13 1 C-10 8 0 13 0 13 C0 13 10 8 13 1 C17 -9 5 -13 0 -4 Z" fill="#ef4444" /></g>
  : <g {...K} strokeWidth="3"><circle r="20" fill="#bfdbfe" /><path d="M-12 0 h24 M-12 0 l6 -6 M-12 0 l6 6 M12 0 l-6 -6 M12 0 l-6 6" fill="none" /></g>);

/*
  Wollknäuel-Brecher (2.17.0): das Kissen folgt dem Finger, Loslassen wirft
  das Knäuel. Regeln in brecher.js.
*/
export default function SpielBrecher({ fell, zubehoer, onEnde }) {
  const flaecheRef = useRef(null);
  const [s, setS] = useState(brecherStart);
  const zielRef = useRef(512);
  const fertigRef = useRef(false);
  const [abschluss, setAbschluss] = useState(null);

  useTakt((dt) => setS((alt) => brecherSchritt(alt, dt, zielRef.current)), !s.vorbei && !abschluss);

  const zielen = (e) => { if (flaecheRef.current) zielRef.current = inSzene(e, flaecheRef.current).x; };
  const los = () => setS((alt) => brecherLos(alt));
  useEffect(() => {
    const taste = (e) => {
      if (abschluss || e.target instanceof HTMLInputElement) return;
      if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); los(); }
      if (e.code === 'ArrowLeft') zielRef.current -= 60;
      if (e.code === 'ArrowRight') zielRef.current += 60;
    };
    window.addEventListener('keydown', taste);
    return () => window.removeEventListener('keydown', taste);
  });

  const ende = (lauf) => {
    if (fertigRef.current) return;
    fertigRef.current = true;
    setAbschluss({ punkte: lauf.punkte, level: lauf.level, lohn: brecherLohn(lauf) });
  };
  useEffect(() => {
    if (!s.vorbei) return undefined;
    const t = setTimeout(() => ende(s), 1300);
    return () => clearTimeout(t);
  });

  const zustand = s.vorbei ? 'vorbei' : s.klebt ? 'klebt' : 'fliegt';
  return (
    <div className="zimmer-spiel zimmer-spiel-brecher" ref={flaecheRef} role="application"
         aria-label="Wollknäuel-Brecher – Kissen mit dem Finger führen, loslassen wirft das Knäuel"
         onPointerMove={zielen} onPointerDown={(e) => { festhalten(e); zielen(e); }} onPointerUp={los}
         data-brecher={zustand} data-brecher-steine={s.steine.length} data-brecher-level={s.level}>
      <svg viewBox="0 0 1024 768" className="zimmer-spiel-svg" overflow="visible" aria-hidden="true">
        <rect x={-W} y={-W} width={1024 + 2 * W} height={2 * W + 768} fill="#ede9fe" />
        {/* Das Spielfeld: eine Wand mit Rahmen, unten offen */}
        <rect x={F.links} y={F.oben} width={F.rechts - F.links} height={900} fill="#faf5ff" />
        <path d={`M${F.links} 900 V${F.oben} H${F.rechts} V900`} fill="none" {...K} strokeWidth="6" />

        {s.steine.map((k) => (
          <g key={k.id} transform={`translate(${k.x} ${k.y})`} data-stein={k.art}><Stein k={k} /></g>
        ))}

        {/* Funken und Punkte an der Stelle des letzten Treffers */}
        {s.treffer.map((t) => (
          <g key={t.id}>
            <Funken x={t.x} y={t.y} farbe={t.art === 'angeknackst' ? '#fff7ed' : '#facc15'} groesse={t.art === 'angeknackst' ? 0.7 : 1} />
            {t.punkte > 0 && <Aufsteiger x={t.x} y={t.y} text={`+${t.punkte}`} groesse={30} />}
          </g>
        ))}

        {/* Die Katze schaut vom Rand aus zu */}
        <g transform={`translate(${F.links - 62} 690) scale(-1 1) translate(-50 -94)`}>
          <svg width="100" height="100" viewBox="0 0 200 200" overflow="visible">
            <KatzePose pose={s.vorbei ? 'krank' : 'sitzen'} fell={fell} zubehoer={zubehoer} />
          </svg>
        </g>

        {s.klebt && !s.vorbei && <Hinweis y={470} breite={580} text={s.level > 1 ? `Level ${s.level} – loslassen!` : 'Kissen führen, loslassen!'} />}
        {s.vorbei && !abschluss && <Hinweis y={470} breite={440} farbe="#fde047" text="Knäuel weg!" />}
      </svg>
      {/* Was sich in jedem Bild bewegt, liegt als eigene Ebene über dem Feld (2.18.0):
          so wird es nur verschoben, und die Kartons darunter werden nicht neu gemalt */}
      {s.extras.map((e) => (
        <div key={e.id} className="brecher-extra" data-extra={e.art} aria-hidden="true"
             style={{ transform: `translate3d(calc(${e.x} * var(--e)), calc(${e.y} * var(--e)), 0)` }}>
          <svg viewBox="-24 -24 48 48"><Extra art={e.art} /></svg>
        </div>
      ))}
      <div className={`brecher-kissen ${s.breitRest > 0 ? 'breit' : ''} ${s.breitRest > 0 && s.breitRest < 3 ? 'blinkt' : ''}`}
           data-schlaeger={Math.round(s.schlaeger.x)} aria-hidden="true"
           style={{ width: `calc(${s.schlaeger.b} * var(--e))`, transform: `translate3d(calc(${s.schlaeger.x - s.schlaeger.b / 2} * var(--e)), 0, 0)` }} />
      <div className="brecher-ball" data-ball={Math.round(s.ball.x)} aria-hidden="true"
           style={{ transform: `translate3d(calc(${s.ball.x} * var(--e)), calc(${s.ball.y} * var(--e)), 0)` }}>
        <svg viewBox="-16 -16 32 32" className={s.klebt ? '' : 'dreht'}>
          <g {...K} strokeWidth="3">
            <circle r={BRECHER.ball.r} fill="#c084fc" />
            <path d="M-11 -4 q11 7 22 0 M-10 5 q10 -7 20 0" fill="none" stroke="#6b21a8" strokeWidth="2" />
          </g>
        </svg>
      </div>
      {abschluss && (
        <div className="zimmer-spiel-schluss" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
          <Bestenliste spiel="brecher" wert={abschluss.punkte} einheit="Punkte" titel="Vorbei!"
                       zusatz={`Level ${abschluss.level} · +${abschluss.lohn} Münzen`}
                       onFertig={() => onEnde(abschluss)} />
        </div>
      )}
      <div className="zimmer-spiel-hud">
        <span><strong>{s.punkte}</strong> Punkte</span>
        <span aria-label={`${s.leben} Leben`}>
          {Array.from({ length: s.leben }, (_, i) => (
            <svg key={i} viewBox="-16 -8 32 30" width="1.6em" height="1.5em" aria-hidden="true">
              <path d="M0 4 C-6 -6 -18 -2 -14 8 C-11 15 0 20 0 20 C0 20 11 15 14 8 C18 -2 6 -6 0 4 Z" fill="#ef4444" stroke="#2f2a26" strokeWidth="3" />
            </svg>
          ))}
        </span>
        <span>Level <strong>{s.level}</strong></span>
        <button className="zimmer-knopf" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={() => ende(s)}>Fertig</button>
      </div>
    </div>
  );
}
