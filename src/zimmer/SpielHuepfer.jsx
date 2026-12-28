import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import KatzePose from './KatzePose.jsx';
import Bestenliste from './Bestenliste.jsx';
import { HINDERNISSE, huepferLohn, huepferStart, meter, schritt } from './huepfer.js';

const K = { stroke: '#2f2a26', strokeWidth: 4, strokeLinejoin: 'round', strokeLinecap: 'round' };

/* Hindernisse, gezeichnet mit dem Fusspunkt bei (0, 0). */
const BILD = {
  gurke: (
    <g {...K}>
      <path d="M-32 -4 C-34 -26 30 -34 32 -12 C34 4 -30 12 -32 -4 Z" fill="#4ade80" />
      <g fill="#166534" stroke="none"><circle cx="-14" cy="-14" r="2.5" /><circle cx="0" cy="-20" r="2.5" /><circle cx="14" cy="-14" r="2.5" /><circle cx="6" cy="-6" r="2.5" /></g>
      <path d="M30 -16 q6 -4 8 -10" fill="none" strokeWidth="3" />
    </g>
  ),
  karton: (
    <g {...K}>
      <rect x="-37" y="-62" width="74" height="62" rx="3" fill="#d6a15d" />
      <path d="M-37 -62 l-8 -12 M37 -62 l8 -12" fill="none" />
      <path d="M-14 -62 v20 M14 -62 v20" stroke="#b07a3a" strokeWidth="3" />
    </g>
  ),
  staubsauger: (
    <g {...K}>
      <rect x="-30" y="-46" width="60" height="42" rx="18" fill="#ef4444" />
      <circle cx="-18" cy="-4" r="8" fill="#4b5563" /><circle cx="18" cy="-4" r="8" fill="#4b5563" />
      <path d="M8 -46 C14 -80 30 -92 22 -92" fill="none" strokeWidth="6" stroke="#4b5563" />
      <rect x="-12" y="-38" width="16" height="10" rx="4" fill="#fecaca" strokeWidth="3" />
    </g>
  ),
};

/*
  Gurkenhüpfer (2.12.0): eigener Flur statt Zimmer, die Katze rennt auf der
  Stelle, Wand und Boden ziehen vorbei. Tippen (oder Leertaste) = Sprung,
  in der Luft noch einmal. Erst beim ersten Tipp geht es los.

  Darstellung seit 2.18.0 in Ebenen statt in einem grossen SVG. Vorher malte
  der Browser in jedem Bild die ganze Szene neu, und React baute sie in jedem
  Bild neu zusammen – auf dem Tablet ruckelte das ("das Hüpfspiel laggt").
  Jetzt ist jedes bewegte Teil ein eigenes Element, das nur verschoben wird
  (transform, das macht der Grafikchip), und verschoben wird direkt am
  Element, ohne React. React rendert nur noch, wenn sich wirklich etwas
  ändert: ein Hindernis kommt oder geht, der Meterstand springt, Schluss.
*/
const BILDER_X = [-1400, -700, 0, 700, 1400, 2100];

export default function SpielHuepfer({ fell, zubehoer, onEnde }) {
  const wurzelRef = useRef(null);
  const sRef = useRef(null);
  if (sRef.current === null) sRef.current = huepferStart();
  // Was React zeigen muss – ändert sich nur ab und zu, nicht in jedem Bild
  const [stand, setStand] = useState({ kennung: '', meter: 0, gesammelt: 0, vorbei: false });
  const kennungRef = useRef('');
  const [los, setLos] = useState(false);
  const sprungRef = useRef(false);
  const fertigRef = useRef(false);
  // Endbild mit Bestenliste: nach dem Zusammenstoss oder auf "Fertig"
  const [abschluss, setAbschluss] = useState(null);

  // Die Elemente, die in jedem Bild verschoben werden
  const teile = useRef({ hindernisse: new Map(), muenzen: new Map() });
  const merke = (art, id) => (el) => { if (el) teile.current[art].set(id, el); else teile.current[art].delete(id); };
  const einheitRef = useRef(1);   // Bildschirmpixel je Szenenpunkt

  /* Alles an seinen Platz schieben – nur transform, kein Neuzeichnen. */
  const zeichne = () => {
    const s = sRef.current;
    const e = einheitRef.current;
    const t = teile.current;
    const schiebe = (el, x, y) => { if (el) el.style.transform = `translate3d(${x * e}px, ${y * e}px, 0)`; };
    // Wand und Boden ziehen vorbei, die Wand langsamer (Tiefe)
    schiebe(t.wand, -((s.strecke * 0.5) % 140), 0);
    schiebe(t.bilder, -((s.strecke * 0.5) % 700), 0);
    schiebe(t.dielen, -(s.strecke % 120), 0);
    for (const o of s.hindernisse) schiebe(t.hindernisse.get(o.id), o.x, 0);
    for (const m of s.muenzen) schiebe(t.muenzen.get(m.id), m.x, -m.hoehe);
    schiebe(t.katze, 0, -s.katze.y);
    if (t.katze) t.katze.dataset.huepferKatze = Math.round(s.katze.y);
    if (t.schatten) t.schatten.style.transform = `scaleX(${1 - Math.min(0.55, s.katze.y / 264)})`;
    wurzelRef.current?.classList.toggle('in-der-luft', s.katze.y > 0);
  };

  /* React nur wecken, wenn sich etwas Sichtbares ausser den Positionen geändert hat. */
  const abgleichen = () => {
    const s = sRef.current;
    const kennung = `${s.hindernisse.map((o) => o.id).join(',')}|${s.muenzen.map((m) => m.id).join(',')}|${meter(s)}|${s.gesammelt}|${s.vorbei}`;
    if (kennung === kennungRef.current) return;
    kennungRef.current = kennung;
    setStand({ kennung, meter: meter(s), gesammelt: s.gesammelt, vorbei: s.vorbei });
  };

  // Massstab: die Bühne ist 1024 Szenenpunkte breit
  useLayoutEffect(() => {
    const el = wurzelRef.current;
    const messen = () => { einheitRef.current = (el.clientWidth || 1024) / 1024; zeichne(); };
    messen();
    const beobachter = new ResizeObserver(messen);
    beobachter.observe(el);
    return () => beobachter.disconnect();
  }, []);
  // Neu gerenderte Teile (ein Hindernis kam dazu) sofort an ihren Platz, nicht erst im nächsten Bild
  useLayoutEffect(() => { zeichne(); });

  useEffect(() => {
    if (!los || abschluss) return undefined;
    let id = 0;
    let vorher = null;
    const bild = (jetzt) => {
      if (vorher !== null) {
        const sprung = sprungRef.current;
        sprungRef.current = false;
        sRef.current = schritt(sRef.current, (jetzt - vorher) / 1000, sprung);
        zeichne();
        abgleichen();
        if (sRef.current.vorbei) return;
      }
      vorher = jetzt;
      id = requestAnimationFrame(bild);
    };
    id = requestAnimationFrame(bild);
    return () => cancelAnimationFrame(id);
    // zeichne und abgleichen lesen nur Refs
  }, [los, abschluss]);

  const tippen = () => {
    if (sRef.current.vorbei) return;
    if (!los) setLos(true);
    sprungRef.current = true;
  };
  useEffect(() => {
    const taste = (e) => {
      if (abschluss || e.target instanceof HTMLInputElement) return;
      if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); tippen(); }
    };
    window.addEventListener('keydown', taste);
    return () => window.removeEventListener('keydown', taste);
  });

  const ende = () => {
    if (fertigRef.current) return;
    fertigRef.current = true;
    const lauf = sRef.current;
    setAbschluss({ lohn: huepferLohn(lauf), meter: meter(lauf), muenzen: lauf.gesammelt });
  };
  useEffect(() => {
    if (!stand.vorbei) return undefined;
    const t = setTimeout(ende, 1400);
    return () => clearTimeout(t);
  });

  const s = sRef.current;
  return (
    <div className="zimmer-spiel zimmer-spiel-huepfer" ref={wurzelRef} onPointerDown={tippen}
         role="application" aria-label="Gurkenhüpfer – tippen zum Springen" data-huepfer={stand.vorbei ? 'vorbei' : los ? 'laeuft' : 'bereit'}>
      <div className="huepfer-wand" ref={(el) => { teile.current.wand = el; }} aria-hidden="true" />
      {/* Bilder an der Wand, damit man das Tempo sieht */}
      <div className="huepfer-bilder" ref={(el) => { teile.current.bilder = el; }} aria-hidden="true">
        {BILDER_X.map((x) => (
          <svg key={x} className="huepfer-bild" style={{ '--x': x }} viewBox="-64 -54 128 104">
            <g {...K}>
              <rect x="-60" y="-50" width="120" height="96" rx="6" fill="#fff" />
              <rect x="-48" y="-38" width="96" height="72" fill="#fde68a" strokeWidth="3" />
              <circle cx="0" cy="-2" r="18" fill="#fb923c" strokeWidth="3" />
            </g>
          </svg>
        ))}
      </div>
      <div className="huepfer-boden" aria-hidden="true">
        <div className="huepfer-dielen" ref={(el) => { teile.current.dielen = el; }} />
      </div>

      {s.muenzen.map((m) => <div key={m.id} className="huepfer-muenze" ref={merke('muenzen', m.id)} data-huepfer-muenze="" aria-hidden="true" />)}
      {s.hindernisse.map((o) => (
        <svg key={o.id} className="huepfer-hindernis" ref={merke('hindernisse', o.id)} viewBox="-60 -108 120 120" data-hindernis={o.art} aria-hidden="true">
          <ellipse cx="0" cy="2" rx={HINDERNISSE[o.art].b / 2 + 6} ry="7" fill="#9c6b3e" opacity="0.3" />
          {BILD[o.art]}
        </svg>
      ))}

      <div className="huepfer-schatten" ref={(el) => { teile.current.schatten = el; }} aria-hidden="true" />
      {/* Die Katze, gespiegelt: gezeichnet schaut sie nach links */}
      <div className="huepfer-katze" ref={(el) => { teile.current.katze = el; }} data-huepfer-katze="0" aria-hidden="true">
        <svg viewBox="0 0 200 200" overflow="visible">
          <KatzePose pose={stand.vorbei ? 'krank' : 'laufen'} fell={fell} zubehoer={zubehoer} aktiv />
        </svg>
      </div>

      {!los && <div className="huepfer-banner"><span data-hinweis="">Tippen zum Springen!</span></div>}
      {stand.vorbei && <div className="huepfer-banner autsch"><span data-hinweis="">Autsch! {stand.meter} m</span></div>}

      {abschluss && (
        <div className="zimmer-spiel-schluss" onPointerDown={(e) => e.stopPropagation()}>
          <Bestenliste spiel="huepfer" wert={abschluss.meter} einheit="m" titel="Vorbei!"
                       zusatz={`${abschluss.muenzen} Münzen gesammelt · +${abschluss.lohn} Münzen`}
                       onFertig={() => onEnde(abschluss)} />
        </div>
      )}
      <div className="zimmer-spiel-hud">
        <span><strong>{stand.meter}</strong> m</span>
        <span><span className="zimmer-muenze" aria-hidden="true" /> <strong>{stand.gesammelt}</strong></span>
        <button className="zimmer-knopf" onPointerDown={(e) => e.stopPropagation()} onClick={ende}>Fertig</button>
      </div>
    </div>
  );
}
