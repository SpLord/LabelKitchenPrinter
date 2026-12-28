import { useEffect, useRef, useState } from 'react';
import KatzePose from './KatzePose.jsx';
import Bestenliste from './Bestenliste.jsx';
import useTakt from './useTakt.js';
import { Aufsteiger, Funken, Hinweis } from './SpielEffekte.jsx';
import { TURM, turmFallen, turmHoehe, turmLohn, turmSchritt, turmStart } from './turm.js';

const K = { stroke: '#2f2a26', strokeWidth: 4, strokeLinejoin: 'round', strokeLinecap: 'round' };
const BODEN = 650;        // hier steht der Sockel
const H = TURM.hoehe;
const SICHT = 6;          // so viele Kartons bleiben im Bild, danach fährt die Sicht mit
const ABSTAND = 170;      // so hoch über dem Turm pendelt der nächste Karton
const W = 1600;           // so weit reicht die Wand über die Szene hinaus (breite Bildschirme)

const Karton = ({ x, y, b, hell }) => (
  <g transform={`translate(${x} ${y})`} {...K}>
    <rect x={-b / 2} y="0" width={b} height={H} rx="4" fill={hell ? '#e2b06c' : '#d6a15d'} />
    {/* Klebeband in der Mitte – bei schmalen Resten weglassen */}
    {b > 40 && <rect x="-9" y="0" width="18" height={H} fill="#f5deb3" strokeWidth="2.5" />}
  </g>
);

/*
  Kartonturm (2.17.0): ein Karton pendelt, ein Tipp lässt ihn fallen. Die
  Katze sitzt oben und springt auf jeden neuen Karton. Regeln in turm.js.
*/
export default function SpielTurm({ fell, zubehoer, onEnde }) {
  const [s, setS] = useState(turmStart);
  const fertigRef = useRef(false);
  const [abschluss, setAbschluss] = useState(null);

  useTakt((dt) => setS((alt) => turmSchritt(alt, dt)), !s.vorbei && !abschluss);

  const tippen = () => { if (!s.vorbei && !abschluss) setS((alt) => turmFallen(alt)); };
  useEffect(() => {
    const taste = (e) => {
      if (abschluss || e.target instanceof HTMLInputElement) return;
      if (e.code === 'Space' || e.code === 'ArrowDown') { e.preventDefault(); tippen(); }
    };
    window.addEventListener('keydown', taste);
    return () => window.removeEventListener('keydown', taste);
  });

  const ende = (lauf) => {
    if (fertigRef.current) return;
    fertigRef.current = true;
    setAbschluss({ hoehe: turmHoehe(lauf), punkte: lauf.punkte, lohn: turmLohn(lauf) });
  };
  useEffect(() => {
    if (!s.vorbei) return undefined;
    const t = setTimeout(() => ende(s), 1500);
    return () => clearTimeout(t);
  });

  const hoehe = turmHoehe(s);
  const oben = s.kisten.at(-1);
  const obenY = BODEN - s.kisten.length * H;          // Oberkante des Turms
  const sicht = Math.max(0, hoehe - SICHT) * H;       // so weit ist die Sicht mitgefahren
  // Nur was im Bild ist zeichnen – bei hundert Kartons sonst hundert Rechtecke je Bild
  const ab = Math.max(0, s.kisten.length - SICHT - 8);
  const marken = Array.from({ length: Math.floor(hoehe / 5) + 3 }, (_, i) => (i + 1) * 5);
  return (
    <div className="zimmer-spiel zimmer-spiel-turm" onPointerDown={tippen} role="application"
         aria-label="Kartonturm – tippen, um den Karton fallen zu lassen"
         data-turm={s.vorbei ? 'vorbei' : 'laeuft'} data-turm-hoehe={hoehe}
         data-turm-pendel={Math.round(s.pendel.x)} data-turm-oben={Math.round(oben.x)}>
      <svg viewBox="0 0 1024 768" className="zimmer-spiel-svg" overflow="visible" aria-hidden="true">
        <rect x={-W} y={-W} width={1024 + 2 * W} height={W + 768 + W} fill="#dbeafe" />
        <g className="zimmer-turm-sicht" style={{ transform: `translateY(${sicht}px)` }}>
          {/* Wand mit Höhenmarken, damit man sieht, wie hoch es schon ist */}
          {marken.map((n) => (
            <g key={n} transform={`translate(0 ${BODEN - (n + 1) * H})`}>
              <line x1={-W} y1="0" x2={1024 + W} y2="0" stroke="#bfdbfe" strokeWidth="4" strokeDasharray="14 14" />
              <text x="60" y="-10" fontSize="30" fontWeight="800" fill="#93c5fd" fontFamily="Roboto, system-ui, sans-serif">{n}</text>
            </g>
          ))}
          <rect x={-W} y={BODEN} width={1024 + 2 * W} height={W} fill="#e3b88b" />
          <line x1={-W} y1={BODEN} x2={1024 + W} y2={BODEN} {...K} />

          {s.kisten.slice(ab).map((k, i) => {
            const nr = ab + i;
            const neu = nr === s.kisten.length - 1 && nr > 0;
            return (
              <g key={nr} className={neu ? 'zimmer-turm-landung' : ''}>
                <Karton x={k.x} y={BODEN - (nr + 1) * H} b={k.b} hell={nr % 2 === 1} />
              </g>
            );
          })}

          {/* Was übersteht, fällt ab */}
          {s.letzter?.rest && (
            <g key={`rest-${s.kisten.length}`} transform={`translate(${s.letzter.rest.x} ${obenY})`}>
              <g className={`zimmer-turm-rest ${s.letzter.rest.x > oben.x ? 'rechts' : 'links'}`}>
                <Karton x={0} y={0} b={s.letzter.rest.b} hell={(s.kisten.length - 1) % 2 === 1} />
              </g>
            </g>
          )}
          {s.letzter?.perfekt && (
            <g key={`perfekt-${s.kisten.length}`}>
              <Funken x={oben.x - oben.b / 2} y={obenY + H} />
              <Funken x={oben.x + oben.b / 2} y={obenY + H} />
              <Aufsteiger x={oben.x} y={obenY - 150} text={s.serie > 1 ? `Perfekt ×${s.serie}` : 'Perfekt!'} />
            </g>
          )}

          {/* Der pendelnde Karton am Seil – oder, daneben getippt, im freien Fall */}
          {!abschluss && (
            <g transform={`translate(${s.pendel.x} ${obenY - ABSTAND})`}>
              <g className={s.vorbei ? 'zimmer-turm-daneben' : ''}>
                {!s.vorbei && <line x1="0" y1={-W} x2="0" y2="0" stroke="#2f2a26" strokeWidth="3" />}
                <Karton x={0} y={0} b={s.breite} hell={s.kisten.length % 2 === 1} />
              </g>
            </g>
          )}

          {/* Die Katze sitzt oben und springt auf jeden neuen Karton */}
          <g transform={`translate(${oben.x} ${obenY})`} data-turm-katze="">
            <g key={s.kisten.length} className={hoehe > 0 ? 'zimmer-turm-katze' : ''} style={{ '--hub': `${H}px` }}>
              <svg x="-55" y="-103" width="110" height="110" viewBox="0 0 200 200" overflow="visible">
                <KatzePose pose={s.vorbei ? 'krank' : 'sitzen'} fell={fell} zubehoer={zubehoer} />
              </svg>
            </g>
          </g>
        </g>

        {hoehe === 0 && !s.vorbei && <Hinweis y={250} breite={600} text="Tippen: Karton fallen lassen!" />}
        {s.vorbei && !abschluss && <Hinweis y={250} breite={480} farbe="#fde047" text={`Daneben! ${hoehe} ${hoehe === 1 ? 'Karton' : 'Kartons'}`} />}
      </svg>
      {abschluss && (
        <div className="zimmer-spiel-schluss" onPointerDown={(e) => e.stopPropagation()}>
          <Bestenliste spiel="turm" wert={abschluss.hoehe} einheit="Kartons" titel="Vorbei!"
                       zusatz={`${abschluss.punkte} Punkte · +${abschluss.lohn} Münzen`}
                       onFertig={() => onEnde(abschluss)} />
        </div>
      )}
      <div className="zimmer-spiel-hud">
        <span><strong>{hoehe}</strong> {hoehe === 1 ? 'Karton' : 'Kartons'}</span>
        <span><strong>{s.punkte}</strong> Punkte</span>
        <button className="zimmer-knopf" onPointerDown={(e) => e.stopPropagation()} onClick={() => ende(s)}>Fertig</button>
      </div>
    </div>
  );
}
