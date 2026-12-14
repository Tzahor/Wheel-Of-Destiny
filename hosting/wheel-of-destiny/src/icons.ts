const drawings: Record<string, string> = {
  compass: '<circle cx="12" cy="12" r="9"/><path d="m16.5 7.5-3 6-6 3 3-6z"/>',
  star: '<path d="m12 1 2.3 8.7L23 12l-8.7 2.3L12 23l-2.3-8.7L1 12l8.7-2.3z"/><path d="m4 4 3 3m10 10 3 3M4 20l3-3M17 7l3-3"/>',
  spark:
    '<path d="m12 2 2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z"/>',
  swords:
    '<path d="m4 3 4 1 11 13-2 2L5 7zM20 3l-4 1-3 4m-4 5-4 4 2 2 4-5m3 4 6-5M4 14l6 6m7-2 4 4m-14-4-4 4"/>',
  chest:
    '<path d="M3 11V8q0-4 4-4h10q4 0 4 4v3zm0 0v8h18v-8M7 5v6m10-6v6"/><rect x="10" y="10" width="4" height="5"/>',
  camp: '<path d="m3 19 9-15 9 15zM8 19l4-7 4 7M10 2l4 5m0-5-4 5"/>',
  leaf: '<path d="M4 18C1 7 11 3 21 3c0 12-6 18-16 15zm-2 4L17 8M9 14v-4m4 0h4"/>',
  book: '<path d="M12 6Q7 2 2 4v15q5-2 10 2 5-4 10-2V4q-5-2-10 2zm0 0v15"/>',
  map: '<path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17"/>',
  user: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2z"/>',
  bag: '<path d="m8 3 1 5h6l1-5zM8 8c-3 4-6 7-5 11 1 4 17 4 18 0 1-4-3-8-6-11z"/>',
  tree: '<path d="M12 6v6m-7 5v-5h14v5"/><circle cx="12" cy="4" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/>',
  trophy:
    '<path d="M7 3h10v6a5 5 0 0 1-10 0zM7 5H3v3q0 4 5 4m9-7h4v3q0 4-5 4m-4 2v6m-5 1h10"/>',
  gear: '<path d="m10 2 4 0 1 3 3-1 2 3-2 3 3 1v3l-3 1 1 3-3 2-3-2-1 3H9l-1-3-3 1-2-3 2-3-3-1v-3l3-1-1-3 3-2 3 2z"/><circle cx="12" cy="12" r="3"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3zm13-2q5 5 0 10m3-13q8 8 0 16"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3zm13 0 6 6m0-6-6 6"/>',
  coin: '<ellipse cx="12" cy="12" rx="8" ry="9"/><path d="m12 7 3 5-3 5-3-5z"/>',
  heart: '<path d="M12 21C-6 10 5-2 12 7 19-2 30 10 12 21z"/>',
  drop: '<path d="M12 2C10 7 4 12 5 16a7 7 0 0 0 14 0c1-4-5-9-7-14z"/>',
  scroll:
    '<path d="M6 4h13q4 0 3 5h-5V6q0-3 3-2M6 4q-3 0-3 3v12q0 3 4 3h8q3 0 3-4H7q1 4-2 4"/>',
  save: '<path d="m3 3 15 0 3 3v15H3zM7 3v6h10V3M7 21v-8h10v8"/>',
  arrow: '<path d="M3 12h17m-6-6 6 6-6 6"/>',
  menu: '<path d="M3 5h18M3 12h18M3 19h18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  shield: '<path d="m12 2 8 4v6q0 6-8 10-8-4-8-10V6z"/>',
  wheel:
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6m0 6v6m9-9h-6m-6 0H3m3-6 4 4m4 4 4 4M6 18l4-4m4-4 4-4"/>',
};
export function icon(name: string, size = 18) {
  return (
    '<svg aria-hidden="true" width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
    (drawings[name] || drawings.star) +
    "</svg>"
  );
}
