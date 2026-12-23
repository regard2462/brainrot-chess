// Alle Figuren als eigene SVG-Charaktere. viewBox 0 0 100 100, Standfläche bei y = 94.
// Weiß = helle Körper, Schwarz = dunkle Körper, damit die Seite immer erkennbar bleibt.

const PAL = {
  w: { a: '#fff6e0', b: '#f0d9ae', c: '#cda86d', ink: '#22162f', lip: '#ff5d7a' },
  b: { a: '#5a4684', b: '#3b2b60', c: '#241842', ink: '#120a20', lip: '#ff5d7a' },
};

const eye = (x, y, r = 7, dx = 0, dy = 0, ink = '#120a20') =>
  `<g class="eye"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${ink}" stroke-width="2.4"/><circle class="pupil" cx="${x + dx}" cy="${y + dy}" r="${r * .45}" fill="#120a20"/><circle cx="${x + dx + r * .15}" cy="${y + dy - r * .17}" r="${r * .15}" fill="#fff"/></g>`;

const plinth = p => `<path d="M20 94q-1-9 7-11h46q8 2 7 11z" fill="${p.b}"/><path d="M22 90h56l1 4H20z" fill="${p.c}" stroke="none"/><path d="M28 83q2-6 8-7h28q6 1 8 7z" fill="${p.a}"/>`;

// ---------- Bauer: acht NPCs mit acht Persönlichkeitsstörungen ----------
const HATS = [
  // a: Propellermütze
  `<path d="M32 27q2-17 18-17t18 17z" fill="#ff4d4d"/><path d="M44 11q-3 7-3 16h18q0-9-3-16z" fill="#ffd23e"/><path d="M29 28q21-7 42 0" fill="none"/><path d="M50 10V5" fill="none"/><g class="prop"><ellipse cx="40" cy="4.5" rx="10" ry="3" fill="#3ec5ff"/><ellipse cx="60" cy="4.5" rx="10" ry="3" fill="#6bff6b"/></g>`,
  // b: Deal-with-it-Brille
  `<path d="M28 32h44v4h-3v5h-3v4H55v-4h-3v-5h-4v5h-3v4H34v-4h-3v-5h-3z" fill="#0b0b0b" stroke="none"/><path d="M36 36h4v3h-4zM58 36h4v3h-4z" fill="#fff" stroke="none"/>`,
  // c: Partyhut
  `<path d="M35 24L52 0l13 24q-15 6-30 0z" fill="#ff62c8"/><path d="M42 14l17 5M38 20l23 4" stroke="#fff" stroke-width="3" fill="none"/><circle cx="52" cy="2" r="4.5" fill="#ffd23e"/>`,
  // d: Gaming-Headset
  `<path d="M28 37q0-24 22-24t22 24" fill="none" stroke-width="8"/><path d="M28 37q0-24 22-24t22 24" fill="none" stroke="#31ff9c" stroke-width="3.5"/><rect x="21" y="31" width="11" height="17" rx="5" fill="#31ff9c"/><rect x="68" y="31" width="11" height="17" rx="5" fill="#31ff9c"/><path d="M26 47q2 10 15 9" fill="none"/><circle cx="42" cy="56" r="2.6" fill="#31ff9c"/>`,
  // e: Clown
  `<g fill="#ff3d2e"><circle cx="27" cy="28" r="9"/><circle cx="73" cy="28" r="9"/><circle cx="29" cy="19" r="7"/><circle cx="71" cy="19" r="7"/></g><circle cx="50" cy="43" r="6" fill="#ff2222"/>`,
  // f: Verkehrshütchen
  `<path d="M38 24L46 1h8l8 23z" fill="#ff7a18"/><path d="M42.500 12h15l2 6H40.500z" fill="#fff" stroke="none"/><rect x="30" y="22" width="40" height="6" rx="2" fill="#ff7a18"/>`,
  // g: Aluhut
  `<path d="M30 28L40 17l3-13 8 8 9-6 2 13 9 9q-20 7-41 0z" fill="#cfd8e3"/><path d="M40 17l9 8 2-13M60 6l-6 18 8-5" fill="none" stroke="#7d8a99" stroke-width="2"/>`,
  // h: Kochmütze (let him cook)
  `<path d="M34 27l-2-9q-7-9 3-13 6-7 15-3 9-4 15 3 10 4 3 13l-2 9z" fill="#fff"/><path d="M34 27q16-5 32 0v-6q-16-4-32 0z" fill="#e8e8f0"/>`,
];
const MOUTHS = [
  p => `<path d="M40 48q10 9 20 0-2 11-10 11t-10-11z" fill="#7a1030"/><path d="M44 50h5v4h-5zM51 50h5v4h-5z" fill="#fff" stroke="none"/>`,
  p => `<path d="M42 51q9 4 17-3" fill="none"/>`,
  p => `<ellipse cx="50" cy="53" rx="6" ry="7" fill="#7a1030"/><path d="M46 56q4-4 8 0-1 4-4 4t-4-4z" fill="${p.lip}" stroke="none"/>`,
  p => `<path d="M41 52q4-5 9 0t9 0" fill="none"/>`,
  p => `<path d="M34 46q16 20 32 0-4 19-16 19T34 46z" fill="#ff2e63"/><path d="M39 51q11 9 22 0" fill="#fff"/>`,
  p => `<path d="M42 54q8-7 16 0" fill="none"/>`,
  p => `<path d="M40 50l5 4 5-4 5 4 5-4" fill="none"/>`,
  p => `<path d="M40 50h20q-1 8-10 8t-10-8z" fill="#7a1030"/><path d="M50 54q7 0 7 7t-6 6q-5-1-4-8z" fill="${p.lip}"/>`,
];
function pawn(c, n) {
  const p = PAL[c], k = ((n % 8) + 8) % 8;
  const eyes = k === 1 ? '' : k === 4
    ? eye(41, 34, 6, 1, 1) + eye(59, 34, 6, -1, 1)
    : eye(41, 37, 7.5, [2, 0, -3, 2, 0, 0, 3, -1][k], [1, 0, -2, 2, 0, 3, -2, 1][k]) + eye(60, 36, [6, 0, 8.5, 6, 0, 7, 5, 7][k], [-2, 0, 3, 1, 0, 0, -2, 2][k], [-1, 0, 1, 2, 0, 3, 2, -1][k]);
  return plinth(p) +
    `<path d="M36 78q8-10 7-20h14q-1 10 7 20z" fill="${p.a}"/><path d="M57 58q-1 10 7 20H54q3-10 0-20z" fill="${p.b}" stroke="none"/>
     <ellipse cx="50" cy="61" rx="14" ry="4" fill="${p.b}"/>
     <circle cx="50" cy="40" r="21" fill="${p.a}"/><path d="M62 23q15 14 3 32-6 6-15 6 17-10 12-38z" fill="${p.b}" stroke="none"/><circle cx="50" cy="40" r="21" fill="none"/>` +
    MOUTHS[k](p) + eyes + HATS[k];
}

// ---------- Turm ----------
function rookW() {
  const p = PAL.w; // THE ROOOOK: Augenbraue, Rolli, Goldkette
  return plinth(p) + `
   <path d="M29 80V32h42v48z" fill="${p.a}"/><path d="M60 32h11v48H57q6-24 3-48z" fill="${p.b}" stroke="none"/><path d="M29 80V32h42v48" fill="none"/>
   <path d="M23 33V12h11v8h10v-8h12v8h10v-8h11v21q-27 6-54 0z" fill="${p.a}"/><path d="M66 20V12h11v21l-9 2z" fill="${p.b}" stroke="none"/><path d="M23 33V12h11v8h10v-8h12v8h10v-8h11v21q-27 6-54 0z" fill="none"/>
   <path d="M28 66q22 8 44 0v15H28z" fill="#17131f"/><path d="M28 66q22 8 44 0v5q-22 8-44 0z" fill="#2c2438"/>
   <path d="M33 72q17 14 34 0" fill="none" stroke="#ffc928" stroke-width="4.500"/><circle cx="50" cy="80" r="4.5" fill="#ffc928"/>
   <g class="mouth"><path d="M38 55q12-3 24 2-2 9-12 9t-12-11z" fill="#7a1030"/><path d="M41 56q9-2 18 1l-1 3q-8-2-16-1z" fill="#fff" stroke="none"/></g>
   ${eye(40, 45, 6, 2, 1)}${eye(60, 45, 6, 2, 1)}
   <path d="M31 41q8-4 15 0" fill="none" stroke-width="5"/><path class="brow" d="M52 34q8-10 18-2" fill="none" stroke-width="5.500"/>`;
}
function rookB() { // Moai mit Zinnen
  return plinth(PAL.b) + `
   <path d="M27 82q-3-22 1-50h44q4 28 1 50z" fill="#6d7488"/><path d="M60 32h12q4 28 1 50H60q6-24 0-50z" fill="#4b5166" stroke="none"/><path d="M27 82q-3-22 1-50h44q4 28 1 50z" fill="none"/>
   <path d="M24 33V11h11v8h9v-8h12v8h9v-8h11v22z" fill="#6d7488"/><path d="M65 19v-8h11v22h-9z" fill="#4b5166" stroke="none"/><path d="M24 33V11h11v8h9v-8h12v8h9v-8h11v22z" fill="none"/>
   <path d="M26 38q24-7 48 0l-2 8q-9-3-17 0-5-2-10 0-8-3-17 0z" fill="#4b5166"/>
   <path d="M31 47q6-3 13 0l-1 6q-6 2-11 0zM56 47q7-3 13 0l-1 6q-5 2-11 0z" fill="#15131f"/><g class="glow"><circle cx="38" cy="50" r="2" fill="#ff3030" stroke="none"/><circle cx="62" cy="50" r="2" fill="#ff3030" stroke="none"/></g>
   <path d="M45 44h10l4 20q-9 5-18 0z" fill="#828aa0"/><path d="M52 44h3l4 20-6 2z" fill="#4b5166" stroke="none"/>
   <path d="M37 72q13-5 26 0-13 5-26 0z" fill="#3a4054"/><path d="M30 60l5 4M68 78l-5-3M34 24l4 4M61 26l4-3" fill="none" stroke="#3a4054" stroke-width="2"/>`;
}

// ---------- Springer ----------
function sneaker(x, y, c) {
  return `<g transform="translate(${x} ${y})"><path d="M0 0h9l2 4q8 0 9 6H0z" fill="${c}"/><path d="M0 8h20v3H0z" fill="#fff" stroke-width="1.800"/><path d="M4 6q5 1 9-3" stroke="#fff" stroke-width="2" fill="none"/></g>`;
}
function knightW() { // Gaul, unterbelichtet
  const p = PAL.w;
  return `<path d="M30 88q0-20 8-28l24-2q12 14 10 30z" fill="${p.a}"/>
   ${sneaker(24, 83, '#ff3d6e')}${sneaker(54, 83, '#ff3d6e')}
   <g fill="#ff5ec4"><path d="M58 8q17 2 19 18-9-4-14-4z"/><path d="M68 20q14 7 11 23-7-7-13-8z" fill="#ffd23e"/><path d="M70 36q13 9 7 24-5-8-11-10z" fill="#3ec5ff"/><path d="M68 51q10 9 4 22-4-8-10-11z" fill="#6bff6b"/></g>
   <path d="M44 14l3-13 9 11 8-7 1 14q10 16 5 38-3 15-16 16-14 0-15-14-12 5-20 2-11-3-12-13-1-8 9-13 14-7 19-16 2-5 9-5z" fill="${p.a}"/>
   <path d="M63 12q12 20 6 45-3 13-13 15 8-18 5-34-2-14 2-26z" fill="${p.b}" stroke="none"/>
   <path d="M8 48q2-10 14-13 8 4 6 14-2 11-10 13-10-3-10-14z" fill="#ffc9a8"/><circle cx="14" cy="45" r="2.400" fill="#22162f" stroke="none"/><circle cx="21" cy="43" r="2.400" fill="#22162f" stroke="none"/>
   <path d="M12 57q10 6 22-1" fill="none"/><path d="M20 59l1 6h5l1-6zM28 58l1 5h4l0-6z" fill="#fff" stroke-width="1.800"/>
   <path class="tongue" d="M17 60q-6 10-1 17 7 3 8-5-1-7-1-12z" fill="#ff5d7a"/>
   ${eye(38, 27, 8.500, -3, 3)}${eye(54, 24, 10, 4, -3)}`;
}
function knightB() { // Springer-Hai mit drei Turnschuhen
  return `<path d="M28 86q0-20 10-30h26q10 12 9 30z" fill="#2c3f86"/><path d="M36 86q2-18 8-24h12q6 10 5 24z" fill="#aebce8" stroke="none"/><path d="M28 86q0-20 10-30h26q10 12 9 30z" fill="none"/>
   ${sneaker(18, 83, '#1fa2ff')}${sneaker(40, 84, '#1fa2ff')}${sneaker(62, 83, '#1fa2ff')}
   <path d="M60 22L82 6q2 22-7 37z" fill="#22326e"/><path d="M69 50l16 6-14 10z" fill="#22326e"/>
   <path d="M4 43Q20 16 48 13q26 2 27 32-1 23-17 26-16 0-20-10-20 0-30-9-5-4-4-9z" fill="#3b53ab"/><path d="M6 46q14 8 32 5 20 2 27-14 1 28-9 34-14-1-18-10-20 0-30-9z" fill="#c9d4f5" stroke="none"/>
   <path d="M4 43Q20 16 48 13q26 2 27 32-1 23-17 26-16 0-20-10-20 0-30-9-5-4-4-9z" fill="none"/>
   <path d="M9 47q16 7 35 0-4 13-16 13-13-1-19-13z" fill="#7a1030"/><path d="M11 48l3 6 4-4 3 6 4-5 4 5 3-6 4 4 3-6q-14 5-28 0z" fill="#fff" stroke-width="1.500"/>
   <path d="M58 40q-3 7 0 14M64 39q-3 7 0 14M70 38q-3 7 0 13" fill="none" stroke-width="2.500"/>
   ${eye(33, 29, 7, -2, 2)}${eye(50, 26, 8.500, -3, 2)}<path d="M25 22l14 1M42 16l16 2" stroke-width="4.500" fill="none"/><circle cx="10" cy="38" r="1.800" fill="#120a20" stroke="none"/>`;
}

// ---------- Läufer ----------
const mitre = (a, b, x = 50, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-17 31Q-20 12 0 0q20 12 17 31-17 6-34 0z" fill="${a}"/><path d="M0 6v20M-7 14H7" stroke="${b}" stroke-width="4.500" fill="none"/><path d="M-17 27q17 6 34 0v5q-17 6-34 0z" fill="${b}"/><circle cy="0" r="3.500" fill="${b}"/></g>`;
function bishopW() { // OIIA-Katze, heiliggesprochen
  const p = PAL.w;
  return plinth(p) + `<path d="M31 80q0-22 19-24 19 2 19 24z" fill="${p.a}"/><path d="M56 57q13 5 13 23H57q4-12-1-23z" fill="${p.b}" stroke="none"/><path d="M31 80q0-22 19-24 19 2 19 24" fill="none"/>
   <path class="tail" d="M68 77q18-2 14-18-2-7-7-4" fill="none" stroke-width="8"/><path class="tail" d="M68 77q18-2 14-18-2-7-7-4" fill="none" stroke="${p.b}" stroke-width="4"/>
   <path d="M26 45l-1-20 13 7q12-4 24 0l13-7-1 20q0 19-24 19T26 45z" fill="${p.a}"/><path d="M62 32l13-7-1 20q-1 17-19 19 13-12 7-32z" fill="${p.b}" stroke="none"/><path d="M26 45l-1-20 13 7q12-4 24 0l13-7-1 20q0 19-24 19T26 45z" fill="none"/>
   <path d="M28 30l1 8 5-4zM72 30l-1 8-5-4z" fill="#ffb3c4" stroke="none"/>
   ${eye(39, 45, 8, 0, 0)}${eye(61, 45, 8, 0, 0)}
   <path d="M47 53h6l-3 3z" fill="#ff7d9a" stroke-width="1.500"/><path d="M50 56q-4 5-8 2M50 56q4 5 8 2" fill="none" stroke-width="2.200"/><path d="M33 54l-14-2M33 57l-13 3M67 54l14-2M67 57l13 3" fill="none" stroke-width="1.800"/>` + mitre('#fff', '#f2b705', 50, 1, 1.02);
}
function bishopB() { // Bombenkrokodil im Kirchendienst
  return `<path d="M20 94q-1-9 7-11h46q8 2 7 11z" fill="#1f3b2b"/>
   <path d="M34 84q-2-16 6-26h22q8 12 6 26z" fill="#2f6b45"/><path d="M40 84q0-16 6-22h10q6 8 5 22z" fill="#a9d18a" stroke="none"/><path d="M34 84q-2-16 6-26h22q8 12 6 26" fill="none"/>
   <path d="M35 66L2 73q-1-9 5-11l29-6zM65 66l33 7q1-9-5-11l-29-6z" fill="#3f8558"/><circle cx="15" cy="66" r="4" fill="#ff4d4d" stroke-width="2"/><circle cx="85" cy="66" r="4" fill="#ff4d4d" stroke-width="2"/>
   <path d="M24 68v8M76 68v8" fill="none"/><path d="M20 76h8v5l-4 5-4-5zM72 76h8v5l-4 5-4-5z" fill="#20242e"/>
   <path d="M29 40q-2-14 21-14t21 14q0 9-7 11 3 14-14 14T36 51q-7-2-7-11z" fill="#3f8558"/><path d="M60 28q12 3 11 12 0 9-7 11 3 14-14 14 14-8 10-37z" fill="#2f6b45" stroke="none"/><path d="M29 40q-2-14 21-14t21 14q0 9-7 11 3 14-14 14T36 51q-7-2-7-11z" fill="none"/>
   <path d="M37 53q13 5 26 0-1 10-13 10t-13-10z" fill="#7a1030"/><path d="M38 53l3 5 3-4 3 5 3-4 3 4 3-5 3 4 3-5q-12 4-24 0z" fill="#fff" stroke-width="1.500"/>
   <circle cx="46" cy="48" r="1.700" fill="#120a20" stroke="none"/><circle cx="54" cy="48" r="1.700" fill="#120a20" stroke="none"/>
   ${eye(38, 36, 7.500, 1, 2)}${eye(62, 36, 7.500, -1, 2)}<path d="M29 29l15 4M71 29l-15 4" stroke-width="4.500" fill="none"/>
   <g class="prop"><ellipse cx="42" cy="73" rx="8" ry="2.600" fill="#ffd23e"/><ellipse cx="58" cy="73" rx="8" ry="2.600" fill="#ffd23e"/></g><circle cx="50" cy="73" r="3" fill="#ff4d4d"/>` + mitre('#7a1fa0', '#ffc928', 50, -1, .92);
}

// ---------- Dame ----------
function queenW() { // Cappuccino-Ballerina
  const p = PAL.w;
  return plinth(p) + `<path d="M43 82l2-22h10l2 22z" fill="${p.a}"/>
   <path d="M15 72q-4-7 6-8 4-8 14-6 15-7 30 0 10-2 14 6 10 1 6 8-8 6-17 2-9 6-18 1-9 5-18-1-9 4-17-2z" fill="#ff9ed2"/><path d="M22 69q12-6 28-5 16-1 28 5" fill="none" stroke="#fff" stroke-width="2.500"/>
   <path d="M34 54q-14 0-17-13M66 54q14 0 17-13" fill="none" stroke-width="8"/><path d="M34 54q-14 0-17-13M66 54q14 0 17-13" fill="none" stroke="${p.a}" stroke-width="4"/>
   <path d="M39 60q0-8 11-8t11 8z" fill="#ff62b8"/>
   <path d="M27 20h46q1 33-23 33T27 20z" fill="#fff"/><path d="M62 20h11q1 30-20 33 12-12 9-33z" fill="#dfd6ea" stroke="none"/><path d="M27 20h46q1 33-23 33T27 20z" fill="none"/>
   <path d="M73 25q12-1 10 9-2 8-13 8" fill="none" stroke-width="7.500"/><path d="M73 25q12-1 10 9-2 8-13 8" fill="none" stroke="#fff" stroke-width="3"/>
   <ellipse cx="50" cy="20" rx="23" ry="6" fill="#8b5a33"/><path d="M50 24q-11-4-6-7 4-2 6 1 2-3 6-1 5 3-6 7z" fill="#ffe9c9" stroke="none"/>
   <path d="M34 15L31 1l9 7 10-8 10 8 9-7-3 14q-16 5-32 0z" fill="#ffc928"/><circle cx="50" cy="9" r="2.600" fill="#ff3d6e" stroke-width="1.500"/>
   ${eye(41, 33, 6, 1, -1)}${eye(59, 33, 6, 1, -1)}<path d="M34 28l-4-3M37 26l-2-4M66 28l4-3M63 26l2-4" stroke-width="2.200" fill="none"/>
   <path d="M45 43q5-4 10 0-5 5-10 0z" fill="#ff3d6e"/><circle cx="34" cy="40" r="3" fill="#ffb3cf" stroke="none"/><circle cx="66" cy="40" r="3" fill="#ffb3cf" stroke="none"/>`;
}
function queenB() { // Diva
  const p = PAL.b;
  return plinth(p) + `<path d="M31 80q3-14 11-20h16q8 6 11 20z" fill="#c4156f"/><path d="M57 60h1q8 6 11 20H58q3-10-1-20z" fill="#8a0c4c" stroke="none"/><path d="M31 80q3-14 11-20h16q8 6 11 20" fill="none"/><path d="M36 72l4 3 4-4 4 4 5-4 4 4 5-4 3 3" stroke="#ffc928" stroke-width="2.500" fill="none"/>
   <path d="M22 60Q14 28 34 20h32q20 8 12 40-8 6-14-2H36q-6 8-14 2z" fill="#17102a"/><path d="M27 54q-4-18 4-26M73 54q4-18-4-26" stroke="#5a4684" stroke-width="2.500" fill="none"/>
   <path d="M34 34q0-12 16-12t16 12q1 24-16 26-17-2-16-26z" fill="#a98be0"/><path d="M58 24q9 3 8 12 1 22-16 24 13-9 8-36z" fill="#8465c2" stroke="none"/><path d="M34 34q0-12 16-12t16 12q1 24-16 26-17-2-16-26z" fill="none"/>
   <path d="M29 34h42l-2 7q-3 6-10 5-6-1-7-7h-4q-1 6-7 7-7 1-10-5z" fill="#0b0b12"/><path d="M35 37l5 5M57 37l5 5" stroke="#ff62c8" stroke-width="2.500" fill="none"/>
   <path d="M41 51q4-5 9-2 5-3 9 2-4 7-9 7t-9-7z" fill="#ff1f5a"/><path d="M42 51q8 3 16 0" fill="none" stroke-width="1.800"/><circle cx="57" cy="47" r="1.300" fill="#120a20" stroke="none"/>
   <path d="M29 23L22 3l14 9L50 0l14 12 14-9-7 20q-21-7-42 0z" fill="#ffc928"/><path d="M62 13l2-1 14-9-7 20-9-2z" fill="#d99a0b" stroke="none"/><path d="M29 23L22 3l14 9L50 0l14 12 14-9-7 20q-21-7-42 0z" fill="none"/><circle cx="50" cy="13" r="3.200" fill="#3ec5ff" stroke-width="1.800"/><circle cx="34" cy="16" r="2.200" fill="#ff3d6e" stroke-width="1.500"/><circle cx="66" cy="16" r="2.200" fill="#ff3d6e" stroke-width="1.500"/>
   <circle cx="32" cy="50" r="2.500" fill="#ffc928" stroke-width="1.500"/><circle cx="68" cy="50" r="2.500" fill="#ffc928" stroke-width="1.500"/>`;
}

// ---------- König ----------
function kingW() { // Majestät auf dem Thron. Im Thron.
  return `<path d="M34 94q-2-12 3-20h26q5 8 3 20z" fill="#e6ecf5"/><path d="M54 74h9q5 8 3 20H54z" fill="#bcc7da" stroke="none"/><path d="M34 94q-2-12 3-20h26q5 8 3 20z" fill="none"/>
   <path d="M66 36h17v32H66z" fill="#f4f7fc"/><path d="M76 36h7v32h-7z" fill="#bcc7da" stroke="none"/><path d="M66 36h17v32H66z" fill="none"/><path d="M64 31h21v7H64z" fill="#fff"/><path d="M70 43h6" stroke="#ffc928" stroke-width="4" fill="none"/>
   <g class="popper"><path d="M35 62q-2-14 3-22h20q6 9 3 22z" fill="#ffcfa6"/><path d="M30 38q0-23 18-23t18 23q0 17-18 17T30 38z" fill="#ffdcb8"/><path d="M57 18q9 6 9 20 0 17-18 17 15-9 9-37z" fill="#eebd8e" stroke="none"/><path d="M30 38q0-23 18-23t18 23q0 17-18 17T30 38z" fill="none"/>
   ${eye(40, 35, 7, 1, -2)}${eye(56, 35, 7, -1, -2)}<path d="M32 27l12-2M52 25l12 2" stroke-width="3.500" fill="none"/>
   <path d="M37 45q11-3 22 0-1 9-11 9t-11-9z" fill="#7a1030"/><path d="M39 45q9-2 18 0v3q-9-2-18 0z" fill="#fff" stroke="none"/>
   <path d="M31 20L27 3l11 7L48 0l10 10 11-7-4 17q-17-6-34 0z" fill="#ffc928"/><path d="M48 6v9M44 10h8" stroke="#ff3d6e" stroke-width="3" fill="none"/></g>
   <path d="M20 62h56q0 18-28 18T20 62z" fill="#fff"/><path d="M62 62h14q0 16-22 18 9-8 8-18z" fill="#bcc7da" stroke="none"/><path d="M20 62h56q0 18-28 18T20 62z" fill="none"/>
   <path d="M17 58q31-7 62 0v5q-31 7-62 0z" fill="#fff"/><path d="M26 90q-1 4-2 4h52q-1-6-9-7H35q-7 0-9 3z" fill="#e6ecf5"/>`;
}
function kingB() { // Absolute Kinnlade
  const p = PAL.b;
  return plinth(p) + `<path d="M24 82q1-15 15-19h22q14 4 15 19z" fill="#1b1626"/><path d="M42 63l8 9 8-9z" fill="#c8c8d2"/><path d="M50 72l-4 10h8z" fill="#ff2e4d" stroke-width="2"/>
   <path d="M29 28h42l1 20-3 13-10 9H41l-10-9-3-13z" fill="#a9a9b8"/><path d="M60 28h11l1 20-3 13-10 9h-9l8-14z" fill="#7b7b8c" stroke="none"/>
   <path d="M29 46l3 14 9 10h18l9-10 3-14-8 9q-6-6-13-3-7-3-13 3z" fill="#2a2433"/><path d="M29 28h42l1 20-3 13-10 9H41l-10-9-3-13z" fill="none"/>
   <path d="M42 58q8 3 17-1" fill="none" stroke="#e7e2f0" stroke-width="3"/><path d="M47 66l3-2 3 2" fill="none" stroke="#5b5468" stroke-width="2"/>
   <path d="M33 38h13l-2 5h-8zM54 38h13l-3 5h-8z" fill="#fff" stroke-width="2"/><circle cx="42" cy="40.500" r="2" fill="#120a20" stroke="none"/><circle cx="62" cy="40.500" r="2" fill="#120a20" stroke="none"/>
   <path d="M31 35l16 2M53 37l16-3" stroke-width="5" fill="none"/><path d="M50 40l-3 10h6" fill="none" stroke-width="2.200"/>
   <path d="M28 29L23 6l13 8 7-10v0l7-4 7 4 7 10 13-8-5 23q-22-7-44 0z" fill="#ffc928"/><path d="M61 13l3 1 13-8-5 23-13-3z" fill="#d99a0b" stroke="none"/><path d="M28 29L23 6l13 8 7-10 7-4 7 4 7 10 13-8-5 23q-22-7-44 0z" fill="none"/><path d="M50 5v13M44.500 10h11" stroke="#fff" stroke-width="3.500" fill="none"/>`;
}

const DRAW = {
  wr: rookW, br: rookB, wn: knightW, bn: knightB, wb: bishopW, bb: bishopB, wq: queenW, bq: queenB, wk: kingW, bk: kingB,
};

export const NAMES = {
  wp: ['NPC Kevin', 'NPC Ronny', 'NPC Chantal', 'NPC xX_Finn_Xx', 'NPC Horst', 'NPC Baustelle', 'NPC Attila', 'NPC Let-him-cook'],
  bp: ['Schatten-Kevin', 'Schatten-Ronny', 'Schatten-Chantal', 'Schatten-Finn', 'Schatten-Horst', 'Schatten-Baustelle', 'Schatten-Attila', 'Schatten-Koch'],
  wr: 'THE ROOOOK', br: 'Moai-Turm', wn: 'Gaul ohne Gedanken', bn: 'Trallala-Hai', wb: 'Papst Oiia I.', bb: 'Bombardiro Bishopilo',
  wq: 'Cappuccina', bq: 'Diva Schachmatta', wk: 'König Klo', bk: 'Gigakönig',
};
export const KIND = { p: 'Bauer', r: 'Turm', n: 'Springer', b: 'Läufer', q: 'Dame', k: 'König' };

export function pieceName(color, type, variant = 0) {
  const n = NAMES[color + type];
  return Array.isArray(n) ? n[variant % 8] : n;
}

export function pieceSVG(color, type, variant = 0) {
  const inner = type === 'p' ? pawn(color, variant) : DRAW[color + type]();
  return `<svg viewBox="-4 -6 108 104" class="fig fig-${color}${type}" aria-hidden="true"><g stroke="${PAL[color].ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;
}
