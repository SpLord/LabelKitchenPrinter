import { useEffect, useRef, useState } from 'react';
import KatzePose, { poseFuer } from './KatzePose.jsx';
import { PLAETZE, TEPPICH } from './einrichtung.js';
import { Besucher, FundstueckBild, Gestirn, Wandlampe, Wetter } from './Fensterwelt.jsx';
import { LICHT } from './tageszeit.js';
import {
  Aquarium, Ball, FreierPlatz, KartonHinten, KartonVorne, Teppich, Futterautomat, Gedankenblase, Geschenk, Haeufchen, Katzengras, Wandregal, Katzenklo, Kratzbaum, Kuschelhoehle, Napf, Trinkbrunnen, Wassernapf,
} from './Moebel.jsx';

const KONTUR = '#2f2a26';
const KATZE = 150;   // Kantenlänge der Katze in Szenenpunkten

/*
  Das Zimmer als eine SVG-Szene, 1024 × 768 – genau die Grösse des
  Küchentablets. Auf breiteren Bildschirmen wird sie mittig eingepasst.

  Die Katze ist eine eigene Ebene, bewegt per CSS-Übergang auf transform:
  das rechnet die Grafikkarte, nicht React pro Bild. Im September hat genau
  dieser Unterschied die Bildrate gerettet.
*/
/* So weit laufen Wand und Boden über die Szene hinaus (Szenenpunkte). */
const W = 1600;
const TAPETE = Array.from({ length: Math.ceil((1024 + 2 * W) / 140) }, (_, i) => 60 - Math.ceil(W / 140) * 140 + i * 140);

/*
  Ausschnitt passend zur echten Grösse: die Szene deckt den ganzen Bildschirm,
  der 1024 × 768-Inhalt liegt aber genau dort, wo die 4:3-Bühne ist (gleiche
  Mitte, gleicher Massstab). So passen Spiele, Herzchen und Münz-Pops, die in
  Bühnenprozent rechnen, weiter – und links und rechts gibt es keinen Rand.
*/
function useAusschnitt() {
  const svgRef = useRef(null);
  const [viewBox, setViewBox] = useState('0 0 1024 768');
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return undefined;
    const messen = () => {
      const { width: b, height: h } = el.getBoundingClientRect();
      if (!b || !h) return;
      const s = Math.min(b / 1024, h / 768);
      const w = b / s;
      const hh = h / s;
      setViewBox(`${((1024 - w) / 2).toFixed(1)} ${((768 - hh) / 2).toFixed(1)} ${w.toFixed(1)} ${hh.toFixed(1)}`);
    };
    messen();
    const ro = new ResizeObserver(messen);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { svgRef, viewBox };
}

/* Bildschirmpunkt → Szenenpunkt (1024 × 768), auch im randlosen Ausschnitt. */
const szenePunkt = (svg, e) => {
  const m = svg?.getScreenCTM();
  if (!m) return null;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  return { x: Math.round(p.x), y: Math.round(p.y) };
};

/* So lange gedrückt halten heisst Kuscheln statt Streicheln (2.10.0). */
const LANG_DRUECKEN = 550;
function useLangDruecken(onLang, onKurz) {
  const uhr = useRef(null);
  const lang = useRef(false);
  const stopp = () => clearTimeout(uhr.current);
  useEffect(() => stopp, []);
  return {
    onPointerDown: () => {
      lang.current = false;
      stopp();
      uhr.current = setTimeout(() => { lang.current = true; onLang?.(); }, LANG_DRUECKEN);
    },
    onPointerUp: stopp,
    onPointerLeave: stopp,
    onPointerCancel: stopp,
    // Nach dem Kuscheln kommt noch ein Klick – der zählt nicht als Streicheln
    onClick: () => { if (lang.current) { lang.current = false; return; } onKurz?.(); },
  };
}

export default function Szene({
  moebel, frei, napf, klo = 0, kloVoll = false, haeufchen = [], katze, fell, zubehoer, onKatze, onPutzen = () => {}, neu = null, onFrei = () => {}, geschenk = false, onGeschenk = () => {}, rollt = false,
  tageszeit = 'tag', besuch = null, fund = null, onFund = () => {}, groesse = 1,
  wetterArt = 'sonne', ball = null, springt = false, wasser = 100, onNapf, onWasser, sonnig = false,
  onBoden, onFenster, onAquarium, onKatzeLang, schnurrt = false, fischeErschreckt = false, tipp = null,
}) {
  const licht = LICHT[tageszeit] ?? LICHT.tag;
  const { svgRef, viewBox } = useAusschnitt();
  // Frisch gekauftes Möbel ploppt einmal auf
  const plopp = (id) => (neu === id ? 'zimmer-neu' : undefined);
  const { pos, richtung, dauer, laeuft, blase, art } = katze;
  const pose = poseFuer({ laeuft, art });
  const katzeDruck = useLangDruecken(onKatzeLang, onKatze);
  const bodenTipp = (e) => { const p = szenePunkt(svgRef.current, e); if (p) onBoden?.(p); };
  return (
    <svg ref={svgRef} className="zimmer-szene" viewBox={viewBox} preserveAspectRatio="xMidYMid meet"
         role="img" aria-label="Katzenzimmer">
      <defs>
        <filter id="zimmer-weich" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="6" /></filter>
        <linearGradient id="zimmer-himmel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={licht.himmel[0]} /><stop offset="1" stopColor={licht.himmel[1]} /></linearGradient>
        <clipPath id="zimmer-fenster"><rect x="73" y="113" width="194" height="174" rx="8" /></clipPath>
      </defs>

      {/* Wand mit Streifentapete */}
      {/* Wand und Boden reichen weit über die 1024 × 768 hinaus: auf breiten
          oder hohen Bildschirmen läuft das Zimmer bis an den Rand weiter */}
      <rect x={-W} y={-W} width={1024 + 2 * W} height={470 + W} fill="#fbecd6" />
      <g fill="#f4dfc0">{TAPETE.map((x) => <rect key={x} x={x} y={-W} width="14" height={470 + W} />)}</g>

      {/* Dielenboden */}
      <rect x={-W} y="466" width={1024 + 2 * W} height={302 + W} fill="#e3b88b" onClick={bodenTipp} data-boden="" />
      <g stroke="#c4935f" strokeWidth="4" pointerEvents="none">
        {[520, 580, 646, 712, 778, 844].map((y) => <line key={y} x1={-W} y1={y} x2={1024 + W} y2={y} />)}
        <line x1="180" y1="466" x2="170" y2="520" /><line x1="560" y1="520" x2="550" y2="580" /><line x1="820" y1="580" x2="810" y2="646" />
      </g>
      <rect x={-W} y="458" width={1024 + 2 * W} height="14" fill="#fff" />
      <line x1={-W} y1="472" x2={1024 + W} y2="472" stroke={KONTUR} strokeWidth="5" />

      <g stroke={KONTUR} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
        {/* Fenster */}
        <rect x="70" y="110" width="200" height="180" rx="10" fill="url(#zimmer-himmel)" />
        {/* Tageszeit nach der echten Uhr (Etappe 7) und wer am Fenster vorbeikommt */}
        <g clipPath="url(#zimmer-fenster)">
          <Gestirn art={licht.gestirn} />
          {tageszeit !== 'nacht' && wetterArt === 'sonne' && <path d="M92 168 q14 -16 30 -4 q12 -10 22 4" fill="#fff" strokeWidth="3.5" />}
          <Wetter art={wetterArt} />
          {besuch && <g key={besuch.id}><Besucher art={besuch.art} /></g>}
        </g>
        <path d="M170 110 V290 M70 200 H270" strokeWidth="6" />
        {/* Ans Fenster klopfen (2.10.0): jemand kommt vorbei, sie springt auf die Fensterbank */}
        <rect x="70" y="110" width="200" height="180" fill="transparent" stroke="none" className="zimmer-tippbar"
              onClick={onFenster} role="button" aria-label="Ans Fenster klopfen" data-fenster="" />
        <rect x="58" y="288" width="226" height="18" rx="5" fill="#fff" />
        {/* Bild an der Wand */}
        <rect x="636" y="130" width="140" height="104" rx="6" fill="#fff" />
        <rect x="650" y="144" width="112" height="76" fill="#bde4c8" strokeWidth="3" />
        <path d="M650 210 l30 -30 l24 22 l20 -16 l38 32" fill="#86c5a4" strokeWidth="3" />
        {/* Wandregal */}
        <rect x="420" y="250" width="150" height="14" rx="5" fill="#a16207" />
      </g>
      <Wandlampe an={licht.lampe} />

      {/* Teppich (2.9.0) liegt flach unter allem */}
      {moebel.has('teppich') && <g className={plopp('teppich')}><Teppich {...TEPPICH} /></g>}

      {/* Sonnenfleck (2.7.0): fällt durchs Fenster auf den Boden, wenn die Sonne scheint */}
      {sonnig && (
        <g className="zimmer-sonnenfleck" pointerEvents="none" data-sonnenfleck="">
          <ellipse cx="330" cy="648" rx="96" ry="24" fill="#fde68a" opacity="0.5" />
          <ellipse cx="330" cy="648" rx="60" ry="14" fill="#fef3c7" opacity="0.55" />
        </g>
      )}

      {/* Freie Stellplätze */}
      {frei.map((p) => (
        <g key={p} className="zimmer-tippbar" onClick={onFrei} role="button" aria-label="Freier Platz – einrichten" data-platz={p}>
          <FreierPlatz {...PLAETZE[p]} />
        </g>
      ))}

      {/* Möbel – hinten zuerst, damit vorne Liegendes darüber gezeichnet wird */}
      {moebel.has('aquarium') && (
        <g className={`${plopp('aquarium') ?? ''} zimmer-tippbar ${fischeErschreckt ? 'fische-erschreckt' : ''}`}
           onClick={onAquarium} role="button" aria-label="Ans Aquarium tippen"><Aquarium {...PLAETZE.aquarium} /></g>
      )}
      {moebel.has('karton') && (
        <g className={plopp('karton')}><KartonHinten {...PLAETZE.karton} /><KartonVorne {...PLAETZE.karton} /></g>
      )}
      {moebel.has('wandregal') && <g className={plopp('wandregal')}><Wandregal {...PLAETZE.regal} /></g>}
      {moebel.has('katzengras') && <g className={plopp('katzengras')}><Katzengras {...PLAETZE.vorne} /></g>}
      {moebel.has('kuschelhoehle') && <g className={plopp('kuschelhoehle')}><Kuschelhoehle {...PLAETZE.hoehle} /></g>}
      {moebel.has('kratzbaum') && <g className={plopp('kratzbaum')}><Kratzbaum {...PLAETZE.kratzbaum} /></g>}
      {moebel.has('futterautomat') && <g className={plopp('futterautomat')}><Futterautomat {...PLAETZE.napf} /></g>}
      <Napf {...PLAETZE.napf} fuellung={napf} onTipp={onNapf} />
      {moebel.has('trinkbrunnen') ? <g className={plopp('trinkbrunnen')}><Trinkbrunnen {...PLAETZE.wasser} /></g> : <Wassernapf {...PLAETZE.wasser} fuellung={wasser} onTipp={onWasser} />}
      {moebel.has('katzenklo') && (
        <g className={plopp('katzenklo')}>
          <Katzenklo {...PLAETZE.klo} fuellung={klo} voll={kloVoll} onLeeren={() => onPutzen('klo')} />
        </g>
      )}
      {/* Hinten zuerst, damit vordere Häufchen davor liegen */}
      {[...haeufchen].sort((a, b) => a.y - b.y).map((h) => (
        <Haeufchen key={h.id} x={h.x} y={h.y} onWeg={() => onPutzen(h.id)} />
      ))}

      {geschenk && <Geschenk x={790} y={640} onOeffnen={onGeschenk} />}
      {moebel.has('ball') && ball && <Ball x={ball.x} y={ball.y} />}
      {fund && (
        <g transform="translate(380 652)" className="zimmer-tippbar" onClick={onFund}
           role="button" aria-label="Fundstück aufheben" data-fund={fund}>
          <g className="zimmer-fund">
            <ellipse cx="0" cy="14" rx="22" ry="5" fill="#9c6b3e" opacity="0.3" />
            <FundstueckBild id={fund} />
            <path className="zimmer-funkeln" d="M22 -22 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 Z" fill="#fde047" stroke="#2f2a26" strokeWidth="2" />
          </g>
          <circle r="34" fill="transparent" />
        </g>
      )}

      {/* Die Katze: äussere Ebene läuft, innere schaut in Laufrichtung */}
      <g
        className={`zimmer-katze ${laeuft ? 'laeuft' : ''} ${rollt ? 'rollt' : ''} ${springt ? 'springt' : ''} ${schnurrt ? 'schnurrt' : ''} tut-${art} pose-${pose}`}
        style={{ transform: `translate(${pos.x - KATZE / 2}px, ${pos.y - KATZE + 12}px)`, transitionDuration: `${dauer}ms` }}
        {...katzeDruck}
        role="button"
        aria-label="Katze streicheln"
      >
        <ellipse cx={KATZE / 2} cy={KATZE - 14} rx="52" ry="9" fill="#9c6b3e" opacity="0.3" filter="url(#zimmer-weich)" />
        {/* Spiegeln und Wippen auf getrennten Ebenen – beide brauchen transform */}
        {/* Grösse nach Wachstumsphase: Kitten sind sichtbar kleiner, die Füsse bleiben am Boden */}
        <g className="zimmer-katze-koerper" style={{ transform: `scale(${-richtung * groesse}, ${groesse})` }}>
          <g className="zimmer-katze-hops">
            <svg width={KATZE} height={KATZE} viewBox="0 0 200 200" overflow="visible">
              {/* key={pose}: jeder Posenwechsel federt kurz (pose-ein), statt hart umzuspringen */}
              <g key={pose} className="pose-ein"><KatzePose pose={pose} fell={fell} aktiv={laeuft} zubehoer={zubehoer} /></g>
            </svg>
          </g>
        </g>
        {pose === 'schlafen' && (
          <g className="zimmer-zzz" aria-hidden="true" fill="#6b7280" fontWeight="800" fontFamily="Roboto, system-ui, sans-serif">
            <text x={KATZE * 0.3} y="70" fontSize="22">z</text>
            <text x={KATZE * 0.3} y="70" fontSize="28">Z</text>
            <text x={KATZE * 0.3} y="70" fontSize="34">Z</text>
          </g>
        )}
        {/* Fliege (2.7.0): kreist um ihren Kopf, sie schlägt mit der Tatze danach */}
        {art === 'fliege' && !laeuft && (
          <g transform={`translate(${KATZE * 0.5} ${KATZE * 0.3})`} pointerEvents="none">
            <g className="zimmer-fliege" data-fliege="">
              <ellipse cx="0" cy="0" rx="5" ry="4" fill="#1f2937" />
              <ellipse className="zimmer-fliege-fluegel" cx="-3" cy="-5" rx="5" ry="3" fill="#e0f2fe" stroke="#2f2a26" strokeWidth="1.5" />
              <ellipse className="zimmer-fliege-fluegel" cx="3" cy="-5" rx="5" ry="3" fill="#e0f2fe" stroke="#2f2a26" strokeWidth="1.5" />
            </g>
          </g>
        )}
        {/* Sprechen (2.10.0): Miau, Schnattern am Fenster, Schnurren beim Kuscheln */}
        {!laeuft && (art === 'miauen' || art === 'schnattern') && (
          <text x={KATZE * 0.5} y="10" className="zimmer-sagt" textAnchor="middle" data-sagt={art}>
            {art === 'miauen' ? 'Miau!' : 'ek ek ek'}
          </text>
        )}
        {/* Fressen und Trinken (2.17.0): man hört und sieht es – Krümel bzw. Tropfen spritzen */}
        {!laeuft && (art === 'fressen' || art === 'trinken') && (
          <g pointerEvents="none" data-mampft={art}>
            <text x={KATZE * 0.5} y="10" className="zimmer-sagt" textAnchor="middle">
              {art === 'fressen' ? 'mjam mjam' : 'schlapp schlapp'}
            </text>
            {[0, 1, 2].map((i) => (
              <circle key={i} className="zimmer-kruemel" style={{ '--i': i }} cx={KATZE * 0.1 + i * 10} cy={KATZE * 0.8}
                      r={art === 'fressen' ? 4 : 3.5} fill={art === 'fressen' ? '#a16207' : '#60a5fa'} stroke="#2f2a26" strokeWidth="1.5" />
            ))}
          </g>
        )}
        {schnurrt && (
          <g className="zimmer-prrr" fill="#b45309" fontWeight="800" fontFamily="Roboto, system-ui, sans-serif" data-schnurrt="">
            <text x={KATZE * 0.7} y="40" fontSize="24">prrr</text>
            <text x={KATZE * 0.7} y="40" fontSize="20">prrr</text>
          </g>
        )}
        <g transform={`translate(${KATZE * 0.62} -58)`}><Gedankenblase was={blase} /></g>
      </g>
      {/* Sitzt sie im Karton, kommt die Vorderwand vor sie: nur Kopf und Ohren schauen raus.
          Läuft sie davor herum, bleibt die Kiste hinter ihr. */}
      {moebel.has('karton') && art === 'karton' && !laeuft && (
        <g pointerEvents="none" data-im-karton=""><KartonVorne {...PLAETZE.karton} /></g>
      )}

      {/* Wo auf den Boden getippt wurde: ein kleiner Kreis, sie kommt hin */}
      {tipp && (
        <g key={tipp.id} transform={`translate(${tipp.x} ${tipp.y})`} pointerEvents="none" data-tipp="">
          <ellipse className="zimmer-tipp" rx="26" ry="9" fill="none" stroke="#fff" strokeWidth="4" />
        </g>
      )}

      {/* Abend und Nacht: das Zimmer dunkelt ab, die Lampe bleibt hell */}
      {licht.dunkel > 0 && (
        <rect x={-W} y={-W} width={1024 + 2 * W} height={768 + 2 * W} fill="#1e1b4b" opacity={licht.dunkel} pointerEvents="none" className="zimmer-dunkel" />
      )}
    </svg>
  );
}
