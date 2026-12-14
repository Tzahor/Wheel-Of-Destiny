import { spans } from "./wheel.ts";
import type { Outcome } from "./content.ts";
import { escapeText } from "./markup.ts";
const point = (a: number, r: number) => [
  200 + Math.sin((a * Math.PI) / 180) * r,
  200 - Math.cos((a * Math.PI) / 180) * r,
];
function star(r: number, inner: number, n: number) {
  return Array.from({ length: n * 2 }, (_, i) =>
    point((i * 180) / n, i % 2 ? inner : r).join(","),
  ).join(" ");
}
// A single compound path per stroke style replaces 120 separate tick elements.
function tickPath(major: boolean) {
  const segments: string[] = [];
  for (let i = 0; i < 120; i++) {
    if ((i % 5 === 0) !== major) continue;
    segments.push("M" + point(i * 3, 180) + "L" + point(i * 3, major ? 172 : 177));
  }
  return '<path d="' + segments.join("") + '" stroke="' +
    (major ? '#e6c785" stroke-width="2' : '#8e794f" stroke-width="1') + '"/>';
}
const ticks = tickPath(true) + tickPath(false);

function captionMarkup(caption: string, start: number, end: number, ink = "#f7eacb") {
  const mid = (start + end) / 2;
  const [x, y] = point(mid, 110);
  const half = Math.min(90, (end - start) / 2) * Math.PI / 180;
  // Fit the entire line between the hub and rim and inside the narrowest part of the slice.
  const size = Math.min(14, 100 / (0.6 * caption.length), 90 * Math.sin(half));
  const width = caption.length * 0.6 * size;
  return '<text transform="translate(' + x + ' ' + y + ') rotate(' + (mid - 90) +
    ')" text-anchor="middle" y="' + 0.3 * size + '" fill="' + ink + '" font-family="Georgia" font-size="' +
    size + '" textLength="' + width + '" lengthAdjust="spacingAndGlyphs">' + escapeText(caption) + '</text>';
}

export function dial(items: Outcome[], angle: number) {
  const wedges = spans(items).map(({ item, start, end, percent }) => {
    const caption = item.label || item.name;
    const arc = "M200 200 L" + point(start, 166) + " A166 166 0 " +
      (end - start > 180 ? 1 : 0) + " 1 " + point(Math.min(end, start + 359.999), 166) + " Z";
    return '<g class="slice"><title>' + escapeText(caption) + ' · ' + percent.toFixed(2) +
      '%</title><path class="wedge ' + item.rarity.toLowerCase() + '" d="' + arc +
      '" fill="' + item.color + '" stroke="#be9e62" stroke-width="1"/>' +
      captionMarkup(caption, start, end, item.ink) + '</g>';
  }).join("");
  return (
    '<svg id="dial" viewBox="0 0 400 400" role="img" aria-label="Weighted wheel with ' + items.length + ' outcomes"><defs><radialGradient id="shade"><stop stop-opacity=".45"/><stop offset=".55" stop-opacity="0"/><stop offset="1" stop-opacity=".23"/></radialGradient><linearGradient id="brass" x2=".8" y2="1"><stop stop-color="#e7d099"/><stop offset=".27" stop-color="#856a3e"/><stop offset=".5" stop-color="#d8b878"/><stop offset=".8" stop-color="#665438"/><stop offset="1" stop-color="#d6b472"/></linearGradient></defs><circle cx="200" cy="200" r="191" fill="#121a18" stroke="url(#brass)" stroke-width="5"/><circle cx="200" cy="200" r="184" fill="none" stroke="#88734c"/>' +
    ticks +
    '<g id="rotor" style="transform:rotate(' +
    angle +
    'deg)">' +
    wedges +
    '</g><circle cx="200" cy="200" r="166" fill="url(#shade)" pointer-events="none"/><circle cx="200" cy="200" r="168" fill="none" stroke="url(#brass)" stroke-width="4"/><circle cx="200" cy="200" r="153" fill="none" stroke="#d7bd85" opacity=".38"/><circle cx="200" cy="200" r="47" fill="#16201e" stroke="url(#brass)" stroke-width="5"/><circle cx="200" cy="200" r="40" fill="none" stroke="#9c8758"/><polygon points="' +
    star(37, 12, 8) +
    '" fill="url(#brass)"/><polygon points="' +
    star(26, 7, 4) +
    '" fill="#615235"/><circle cx="200" cy="200" r="5" fill="#efe1b3"/><g id="pointer"><path d="m186 7 14 39 14-39-14-6z" fill="url(#brass)" stroke="#f4dd9e" stroke-width="1.5"/><path d="m200 9 0 26 8-24z" fill="#675134"/></g></svg>'
  );
}
