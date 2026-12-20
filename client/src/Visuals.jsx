export function Wordmark() {
  return <svg className="wordmark" viewBox="0 0 211 50" role="img" aria-label="Chorus">
    <g className="brandMark">
      <g fill="none" stroke="currentColor" strokeWidth="5.9" strokeLinecap="round">
        <path d="M40.1 9.6a21 21 0 1 0 0 30.8"/>
        <path d="M34.1 15.9a12.2 12.2 0 1 0 0 18.2"/>
      </g>
      <circle cx="26.2" cy="25" r="4.1" fill="currentColor"/>
    </g>
    <g transform="translate(53 1)" fill="none" stroke="currentColor" strokeWidth="7.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M24 18a11 11 0 1 0 0 14"/>
      <path d="M32 5v31m0-11c0-14.3 18.5-15.4 18.5-2V36"/>
      <circle cx="69" cy="25" r="11"/>
      <path d="M87.5 14.7V36m.1-10.1c0-6.4 4-11.9 10.5-11.9M105 14.7v12.5c0 12.4 18.7 12.2 18.7-2.8V14.7m0 0V36"/>
      <path strokeWidth="6.6" d="M149.1 16.9c-6.3-4.9-17-3.5-17 2.4 0 7.6 17.8 3.4 17.8 11.2 0 6.2-11.1 8-18.1 2.6"/>
    </g>
  </svg>;
}

function pattern(variant, ink, paper, lines = 52, weight = 3.8) {
  const paths = Array.from({ length: lines }, (_, i) => {
    const y = i / (lines - 1) - 0.5;
    const coords = [
      [-100,490+y*490, 228,420+y*840, 282,600-y*875, 536,292-y*325, 840,-78+y*640, 927,65+y*600, 1130,264-y*200],
      [-80,340-y*460, 240,755+y*350, 398,60-y*950, 553,277-y*330, 724,534+y*520, 831,-128+y*110, 1090,171+y*580],
      [-50,305+y*460, 257,45-y*720, 290,621+y*520, 542,305+y*123, 797,-18-y*400, 791,322+y*500, 1090,130-y*278],
      [-80,475-y*700, 228,-140-y*630, 312,631+y*820, 565,310+y*400, 790,24-y*880, 831,565-y*350, 1110,96+y*290],
    ][variant].map(Math.round);
    return '<path d="M' + coords.slice(0, 2).join(" ") + 'C' + coords.slice(2).join(" ") + '"/>';
  }).join("");
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 600" width="1000" height="600">' +
    '<rect width="1000" height="600" fill="' + paper + '"/><g fill="none" stroke="' + ink +
    '" stroke-width="' + weight + '">' + paths + '</g></svg>';
  return "data:image/svg+xml," + encodeURIComponent(svg);
}

export const wave = pattern(1, "#fc442a", "none", 35, 5);
const prints = [
  pattern(0, "#fe4429", "#ffdad1"), pattern(1, "#f94a25", "#fff2cf"),
  pattern(2, "#eadbfb", "#47367b"), pattern(3, "#c9f1d3", "#1f5144"),
  pattern(0, "#ffd7c5", "#982d18"),
];

export function Cover({ username }) {
  const index = Array.from(username).reduce((n, c) => (n * 31 + c.charCodeAt(0)) % prints.length, 0);
  const samples = new Map([["alexmorgan", 0], ["lenaortiz", 1], ["noahpatel", 2], ["amarabrooks", 3], ["marcuslee", 4]]);
  return <div className="banner"><img alt="" src={prints[samples.get(username) ?? index]} /></div>;
}
