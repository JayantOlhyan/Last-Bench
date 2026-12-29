// Original stationery illustrations. Shapes share a 64-unit ink contour.
const art = {
  pass: '<path d="M4 24h10M2 31h8M5 38h6"/><g transform="rotate(-10 35 32)"><rect x="15" y="14" width="44" height="34" rx="4" fill="#fff"/><path d="M16 46l18-16h6l18 16" fill="#bfdef7"/><path d="M16 17l18 16q3 3 6 0l18-16" fill="#fff"/><circle cx="37" cy="33" r="5" fill="#ef6646"/></g><path d="M25 55h20" stroke="#997449" stroke-width="2"/>',
  throw:
    '<path d="M3 45l10-5M6 52l14-8M19 54l8-6"/><path d="M4 26L60 7 43 55 28 40l-9 6 1-14z" fill="#fff"/><path d="M20 32L60 7 28 40l-9 6z" fill="#7bc4fa"/><path d="M28 40l-2-4L60 7 26 36l17 19" fill="#cce9ff"/>',
  hand: '<path d="M14 50l6-11-9-14q-3-6 2-7 3-1 10 8L19 9q0-6 6-4l6 16-1-16q3-5 7 0l2 16 3-13q4-4 7 1l-2 16 5-8q5-4 6 2L51 37Q48 44 39 48l-2 10" fill="#ffb477"/><path d="M23 26q10 0 11 10M28 29l11-3" stroke="#a45232" stroke-width="2"/><path d="M8 55l8-13 26 9-4 11" fill="#6bb6ff"/><path d="M10 51l27 9" stroke="#fff"/><path d="M4 13l6 2M10 4l4 5" stroke="#df5427"/>',
  cough:
    '<path d="M7 54l8-14Q3 22 17 12q14-9 23 7l-2 8 5 7-6 2-2 10q-3 4-12 0l-4 11" fill="#ffb477"/><path d="M13 37Q1 30 6 19t14-9q6-9 15-3 11-1 10 9-2 6-10 5l-7-4q1 7-8 10l-1 6q-7-6-6 4z" fill="#473137"/><path d="M28 26l6 3-7 2M35 38l-5 1"/><path d="M5 59l4-14 17 9-3 7" fill="#64aff8"/><path d="M35 56l-9-14q-2-5 3-6l8 1 5 9 8 8" fill="#ffb477"/><path d="M46 37q5-4 5-10 8-4 8 4 6 7-2 9-2 6-9 2" fill="#fff"/><path d="M46 25l3-5M55 17l4-3" stroke="#ef6646"/>',
  pen: '<path d="M7 9v12M14 5v11M21 11v10" stroke="#3880bc"/><g transform="rotate(-28 32 35)"><path d="M4 34l12-7h39q5 5 0 13H16z" fill="#5eb4ff"/><path d="M4 34l12-7v13z" fill="#fff"/><path d="M4 34H1M37 27v13M42 27v13"/><path d="M55 26v-4H35" stroke-width="4"/><path d="M20 31h12" stroke="white"/></g><path d="M18 48l7 4-3 6M8 54l5 4M32 54h23" stroke="#cb5b30"/>',
  eye: '<path d="M3 32Q31 -6 61 32 31 70 3 32Z" fill="white"/><circle cx="32" cy="32" r="12" fill="#183323"/><circle cx="36" cy="27" r="3" fill="#fff" stroke="none"/>',
  bell: '<path d="M25 14q7-19 14 0" fill="#fff"/><path d="M24 50q8 18 16 0" fill="#ff9742"/><path d="M9 49q8-8 8-21a15 15 0 0 1 30 0q0 13 8 21z" fill="#fbbf24"/><path d="M24 29q0-6 6-8" stroke="white"/><path d="M14 42h36M7 22l3-7M54 15l3 7"/>',
  pause:
    '<rect x="15" y="12" width="12" height="40" rx="4" fill="currentColor"/><rect x="37" y="12" width="12" height="40" rx="4" fill="currentColor"/>',
  star: '<path d="M32 3l9 18 20 3-15 15 4 21-18-10-18 10 4-21L3 24l20-3Z" fill="#fbbf24"/><path d="M32 16l-5 11-10 2" stroke="white"/>',
};
export function icon(name) {
  return (
    '<svg aria-hidden="true" class="art ' +
    name +
    '" viewBox="0 0 64 64" fill="none" stroke="#172e27" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round">' +
    art[name] +
    "</svg>"
  );
}
