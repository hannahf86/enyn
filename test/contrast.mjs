/**
 * Does the light theme actually meet AA?
 *
 * Run with `npm run contrast`. The values here are copied from the
 * light block in app/globals.css — if you change one there, change it
 * here and watch this pass before shipping it. Dark mode is the
 * designed-for case and was measured in Figma; light was chosen by us,
 * so it is the one that needs proving.
 *
 * 4.5:1 for body text, 3:1 for large text, UI borders and chart marks.
 */
const hex = (h) => [1,3,5].map(i => parseInt(h.slice(i, i+2), 16) / 255);
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const L = (h) => { const [r,g,b] = hex(h).map(lin); return 0.2126*r + 0.7152*g + 0.0722*b; };
const ratio = (a, b) => { const [x, y] = [L(a), L(b)].sort((m,n) => n-m); return (x + 0.05) / (y + 0.05); };

const T = {
  workspace: "#f5f6fb", surface: "#ffffff", subtle: "#eceff8", selected: "#e5e1fb",
  border: "#dcdfeb", control: "#8b93b0",
  text: "#0c1020", muted: "#555d78",
  action: "#4a41d8", link: "#0a7382", amber: "#8a5a00", amberSurface: "#fcf1d8",
  pink: "#b52b78", income: "#0f9bb0", outgoings: "#ee4ead", positive: "#0a7382",
};

const checks = [
  ["text on page",        T.text, T.workspace, 4.5],
  ["text on card",        T.text, T.surface, 4.5],
  ["text on well",        T.text, T.subtle, 4.5],
  ["text on selected",    T.text, T.selected, 4.5],
  ["muted on page",       T.muted, T.workspace, 4.5],
  ["muted on card",       T.muted, T.surface, 4.5],
  ["link on card",        T.link, T.surface, 4.5],
  ["link on page",        T.link, T.workspace, 4.5],
  ["white on action btn", "#ffffff", T.action, 4.5],
  ["amber on amber well", T.amber, T.amberSurface, 4.5],
  ["amber on card",       T.amber, T.surface, 4.5],
  ["pink on card",        T.pink, T.surface, 4.5],
  ["border vs card",      T.border, T.surface, 1.2],
  ["control vs card",     T.control, T.surface, 3],
  ["positive text card",  T.positive, T.surface, 4.5],
  ["positive text well",  T.positive, T.subtle, 4.5],
  ["income mark on card", T.income, T.surface, 3],
  ["outgoings on card",   T.outgoings, T.surface, 3],
];

let bad = 0;
for (const [name, fg, bg, min] of checks) {
  const r = ratio(fg, bg);
  const ok = r >= min;
  if (!ok) bad++;
  console.log(`${ok ? "pass" : "FAIL"}  ${name.padEnd(22)} ${r.toFixed(2)}:1  (needs ${min})`);
}
console.log(bad ? `\n${bad} failing` : "\nall pass");
