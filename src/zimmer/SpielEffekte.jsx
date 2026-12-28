/*
  Kleine Effekte für die Spiele (2.17.0) – alles reines SVG und CSS, damit
  kein Spiel dafür einen eigenen Takt braucht.
*/

const STRAHLEN = [0, 45, 90, 135, 180, 225, 270, 315];

/*
  Funken: ein kurzer Stern aus Strichen, der aufplatzt und verblasst. Gehört
  in ein <svg>; mit wechselndem key neu auslösen.
*/
export function Funken({ x, y, farbe = '#facc15', groesse = 1 }) {
  return (
    // Zwei Ebenen: aussen der Platz, innen die Animation (siehe Hinweis unten)
    <g transform={`translate(${x} ${y}) scale(${groesse})`} aria-hidden="true">
      <g className="zimmer-funken">
        {STRAHLEN.map((w) => (
          <g key={w} transform={`rotate(${w})`}>
            <line x1="14" y1="0" x2="34" y2="0" stroke={farbe} strokeWidth="6" strokeLinecap="round" />
          </g>
        ))}
        <circle r="9" fill="#fff" stroke={farbe} strokeWidth="4" />
      </g>
    </g>
  );
}

/* Ein Schriftzug, der kurz aufsteigt und verblasst ("Perfekt!", "+3"). Gehört in ein <svg>. */
export function Aufsteiger({ x, y, text, farbe = '#b45309', groesse = 40 }) {
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden="true">
      <text className="zimmer-aufsteiger" textAnchor="middle" fontSize={groesse} fontWeight="900" fill={farbe}
            stroke="#fff" strokeWidth="6" paintOrder="stroke" fontFamily="Roboto, Arial, DejaVu Sans, sans-serif">{text}</text>
    </g>
  );
}

/*
  Hinweis-Banner mitten im Spiel ("Tippen zum Springen!"). Zwei Ebenen: aussen
  der Platz, innen das Pochen. Auf EINER Ebene überschreibt die CSS-Animation
  das translate des SVG, und das Banner landet oben links in der Ecke – so war
  es im Gurkenhüpfer bis 2.16.0. Gehört in ein <svg>.
*/
export function Hinweis({ x = 512, y, breite, text, farbe = '#fff' }) {
  return (
    <g transform={`translate(${x} ${y})`} data-hinweis="">
      <g className="zimmer-huepfer-hinweis">
        <rect x={-breite / 2} y="-46" width={breite} height="92" rx="46" fill={farbe}
              stroke="#2f2a26" strokeWidth="4" strokeLinejoin="round" />
        <text textAnchor="middle" y="12" fontSize="32" fontWeight="800" fill="#2f2a26" fontFamily="Roboto, Arial, DejaVu Sans, sans-serif">{text}</text>
      </g>
    </g>
  );
}
