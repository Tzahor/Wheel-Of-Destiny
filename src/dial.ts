import { spans } from "./wheel.ts";
import type { Outcome } from "./content.ts";
import { icon } from "./icons.ts";
const point = (a: number, r: number) => [
  200 + Math.sin((a * Math.PI) / 180) * r,
  200 - Math.cos((a * Math.PI) / 180) * r,
];
function star(r: number, inner: number, n: number) {
  return Array.from({ length: n * 2 }, (_, i) =>
    point((i * 180) / n, i % 2 ? inner : r).join(","),
  ).join(" ");
}
export function dial(items: Outcome[], angle: number) {
  const wedges = spans(items)
    .map(({ item, start, end, percent }) => {
      const caption = item.label || item.name;
      const mid = (start + end) / 2;
      const [x, y] = point(mid, 108);
      const arc =
        "M200 200 L" +
        point(start, 166) +
        " A166 166 0 " +
        (end - start > 180 ? 1 : 0) +
        " 1 " +
        point(Math.min(end, start + 359.999), 166) +
        " Z";
      return (
        "<g><title>" +
        caption +
        " · " +
        percent.toFixed(2) +
        '%</title><path class="wedge ' +
        item.rarity.toLowerCase() +
        '" d="' +
        arc +
        '" fill="' +
        item.color +
        '" stroke="#be9e62" stroke-width="1.6"/><path d="' +
        arc +
        '" fill="url(#shade)"/>' +
        (end - start > 3
          ? '<g transform="translate(' +
            x +
            " " +
            y +
            ") rotate(" +
            (mid > 180 ? mid - 270 : mid - 90) +
            ')">' +
            (end - start > 24
              ? '<g transform="translate(-12 -32)" color="#eee1bd">' +
                icon(item.icon, 24) +
                "</g>"
              : "") +
            '<text y="4" text-anchor="middle" fill="#f7eacb" font-size="' +
            (end - start < 5 ? 6 : caption.length > 10 ? 10 : 13) +
            '" font-family="Georgia" letter-spacing=".4"' +
            (caption.length > 13
              ? ' textLength="88" lengthAdjust="spacingAndGlyphs"'
              : "") +
            ">" +
            caption +
            "</text></g>"
          : "") +
        "</g>"
      );
    })
    .join("");
  const ticks = Array.from(
    { length: 120 },
    (_, i) =>
      '<path d="M200 20v' +
      (i % 5 === 0 ? 8 : 3) +
      '" transform="rotate(' +
      i * 3 +
      ' 200 200)" stroke="' +
      (i % 5 === 0 ? "#e6c785" : "#8e794f") +
      '" stroke-width="' +
      (i % 5 === 0 ? 2 : 1) +
      '"/>',
  ).join("");
  return (
    '<svg id="dial" viewBox="0 0 400 400" role="img" aria-label="Weighted fate wheel"><defs><radialGradient id="shade"><stop stop-opacity=".45"/><stop offset=".55" stop-opacity="0"/><stop offset="1" stop-opacity=".23"/></radialGradient><linearGradient id="brass" x2=".8" y2="1"><stop stop-color="#e7d099"/><stop offset=".27" stop-color="#856a3e"/><stop offset=".5" stop-color="#d8b878"/><stop offset=".8" stop-color="#665438"/><stop offset="1" stop-color="#d6b472"/></linearGradient></defs><circle cx="200" cy="200" r="191" fill="#121a18" stroke="url(#brass)" stroke-width="5"/><circle cx="200" cy="200" r="184" fill="none" stroke="#88734c"/>' +
    ticks +
    '<g id="rotor" style="transform:rotate(' +
    angle +
    'deg)">' +
    wedges +
    '</g><circle cx="200" cy="200" r="168" fill="none" stroke="url(#brass)" stroke-width="4"/><circle cx="200" cy="200" r="153" fill="none" stroke="#d7bd85" opacity=".38"/><circle cx="200" cy="200" r="47" fill="#16201e" stroke="url(#brass)" stroke-width="5"/><circle cx="200" cy="200" r="40" fill="none" stroke="#9c8758"/><polygon points="' +
    star(37, 12, 8) +
    '" fill="url(#brass)"/><polygon points="' +
    star(26, 7, 4) +
    '" fill="#615235"/><circle cx="200" cy="200" r="5" fill="#efe1b3"/><g id="pointer"><path d="m186 7 14 39 14-39-14-6z" fill="url(#brass)" stroke="#f4dd9e" stroke-width="1.5"/><path d="m200 9 0 26 8-24z" fill="#675134"/></g></svg>'
  );
}
