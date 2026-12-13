// Los dibujos de «La lotería del marchante» (SPEC-manejo-marchante): cada producto del mercado, el frijolito que marca la tabla y el
// marchante. Son dibujos propios hechos con formas de color (sin letras, sin fotos y sin copiar las cartas de ninguna lotería); cada uno
// se pinta dentro de un <svg viewBox="0 0 48 48">. Van aparte para que la vista quede corta y se puedan probar sin navegador.

const brillo = (d, w = 2.4) => `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="${w}" stroke-linecap="round"/>`;
/** Una flor vista de frente: cinco pétalos redondos y su centro. */
function flor(cx, cy, color, orilla, centro) {
  let s = '';
  for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * 2 * Math.PI / 5; s += `<circle cx="${(cx + 4.3 * Math.cos(a)).toFixed(1)}" cy="${(cy + 4.3 * Math.sin(a)).toFixed(1)}" r="3.5" fill="${color}" stroke="${orilla}" stroke-width=".9"/>`; }
  return `${s}<circle cx="${cx}" cy="${cy}" r="2.8" fill="${centro}"/>`;
}

export const DIBUJOS = {
  jitomate: `<ellipse cx="24" cy="28" rx="17" ry="15" fill="#dc3b2c" stroke="#9c2217" stroke-width="1.6"/>${brillo('M12 25q2-7 8-9')}
    <path d="M24 15l-8-3 4.500 5.500-6.500 3 7.500.5L24 26l2.500-5 7.500-.5-6.500-3L32 12z" fill="#3f8f3a" stroke="#2b6a28" stroke-width="1" stroke-linejoin="round"/>
    <path d="M24 15c0-3 .5-5 2-7" fill="none" stroke="#2b6a28" stroke-width="2.4" stroke-linecap="round"/>`,
  cebolla: `<path d="M24 9c2 5 16 9 16 21 0 8-7 12-16 12S8 38 8 30C8 18 22 14 24 9z" fill="#b65aa3" stroke="#7d3470" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M24 14c-3 6-9 9-9 17 0 5 3 9 9 10M24 14c3 6 9 9 9 17 0 5-3 9-9 10M24 14v27" fill="none" stroke="#ecc3e2" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M24 9c-1-2 0-4.500 2.500-6" fill="none" stroke="#8a6a3a" stroke-width="2" stroke-linecap="round"/>
    <path d="M20 42l-2 3M24 42v4M28 42l2 3" stroke="#b9975a" stroke-width="1.4" stroke-linecap="round"/>`,
  aguacate: `<path d="M24 4c5 0 7.500 6 9.500 12 2 5.500 5.500 9.500 5.500 16 0 7.500-6.500 12.500-15 12.500S9 39.500 9 32c0-6.500 3.500-10.500 5.500-16C16.500 10 19 4 24 4z" fill="#35622a" stroke="#23451b" stroke-width="1.6"/>
    <path d="M24 8.500c3.500 0 5 5 6.500 9.500 1.500 4.500 4.500 8 4.500 13.500 0 5.500-4.800 9-11 9s-11-3.500-11-9c0-5.500 3-9 4.500-13.500 1.500-4.500 3-9.500 6.500-9.500z" fill="#cfe06e"/>
    <path d="M24 12c2 0 3 3.500 4 7" fill="none" stroke="#eef6b8" stroke-width="2" stroke-linecap="round"/>
    <circle cx="24" cy="31" r="6.800" fill="#8a5a2b" stroke="#5f3c1a" stroke-width="1.3"/><circle cx="22" cy="29" r="2" fill="#fff" fill-opacity=".35"/>`,
  chile: `<path d="M13 14C22 9 35 14 39 26c2 7 0 13-4 18 0-7-4-12-11-15-7-3-12-8-11-15z" fill="#d62f22" stroke="#99190f" stroke-width="1.6" stroke-linejoin="round"/>
    ${brillo('M19 16c6 0 12 4 15 10')}
    <path d="M9.500 16c2-4 7-5.500 10-3-1 3-5 5.500-10 3z" fill="#3f8f3a" stroke="#2b6a28" stroke-width="1"/>
    <path d="M13 13c-.5-3-2-5.500-4.500-7.500" fill="none" stroke="#2b6a28" stroke-width="2.800" stroke-linecap="round"/>`,
  elote: `<path d="M24 3c6.500 0 9.500 8 9.500 18S30 41 24 41s-9.500-10-9.500-20S17.500 3 24 3z" fill="#f4c531" stroke="#b98a12" stroke-width="1.6"/>
    <path d="M18 10h12M16 16h16M15.500 22h17M16 28h16M17.500 34h13M20.500 5v34M27.500 5v34" stroke="#c9971a" stroke-width="1.100" stroke-opacity=".85"/>
    ${brillo('M19 8c-1.500 4-2 8-2 12', 2)}
    <path d="M24 46C15 45 9.500 38 9 25c6 3 11 10 15 21z" fill="#5a9a3a" stroke="#3a6f24" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M24 46c9-1 14.500-8 15-21-6 3-11 10-15 21z" fill="#74b54e" stroke="#3a6f24" stroke-width="1.4" stroke-linejoin="round"/>`,
  frijoles: `<ellipse cx="24" cy="22" rx="18" ry="8" fill="#4a2a18" stroke="#2e190d" stroke-width="1.4"/>
    <ellipse cx="16" cy="20" rx="4.200" ry="2.600" transform="rotate(-20 16 20)" fill="#7a4526"/><ellipse cx="25" cy="18" rx="4.200" ry="2.600" transform="rotate(12 25 18)" fill="#6b3a1e"/>
    <ellipse cx="33" cy="21" rx="4.200" ry="2.600" transform="rotate(-14 33 21)" fill="#7a4526"/><ellipse cx="21" cy="24.500" rx="4.200" ry="2.600" transform="rotate(8 21 24.500)" fill="#6b3a1e"/><ellipse cx="29.500" cy="25" rx="4.200" ry="2.600" transform="rotate(-10 29.500 25)" fill="#7a4526"/>
    <path d="M14.500 19.300q1.500-1 3-.6M23.500 17.300q1.500-.6 3 0M31.500 20.300q1.500-1 3-.6" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1" stroke-linecap="round"/>
    <path d="M5 23c0 12 8 20 19 20s19-8 19-20c-5 4-12 6-19 6S10 27 5 23z" fill="#c8662f" stroke="#8a3f16" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M9 31c4 3 9 4.500 15 4.500S35 34 39 31" fill="none" stroke="#e9a06a" stroke-width="1.6" stroke-linecap="round"/>`,
  limon: `<ellipse cx="17" cy="20" rx="12.500" ry="11.500" fill="#5f9a2a" stroke="#3f6f18" stroke-width="1.6"/>${brillo('M9 17q2-5 7-6', 2)}
    <circle cx="30" cy="30" r="13" fill="#7fbf35" stroke="#4f7f1f" stroke-width="1.6"/><circle cx="30" cy="30" r="10.200" fill="#e3f4b4"/>
    <path d="M30 19.800v20.400M19.800 30h20.400M22.800 22.800l14.400 14.400M37.200 22.800L22.800 37.200" stroke="#a9d45e" stroke-width="1.5"/><circle cx="30" cy="30" r="1.800" fill="#f4fbdf"/>`,
  naranja: `<circle cx="24" cy="28" r="16.500" fill="#f28c1e" stroke="#b85f08" stroke-width="1.6"/>${brillo('M12 24q2-7 8-9')}
    <path d="M30 34h.1M34 28h.1M27 39h.1M20 37h.1M33 22h.1" stroke="#c96a08" stroke-width="1.600" stroke-linecap="round"/>
    <circle cx="24" cy="13" r="1.900" fill="#6b4a1a"/>
    <path d="M25 12c4-7 11-7 15-4.500C37.500 13 31 15.500 25 12z" fill="#4f9a3a" stroke="#2f6f24" stroke-width="1.200" stroke-linejoin="round"/><path d="M27 11.500q6-2.500 11-3.500" fill="none" stroke="#2f6f24" stroke-width=".9"/>`,
  platano: `<path d="M7 13c1 15 12 26 31 26 3.500 0 4.500-3.500 2-4.500C28 32 18.500 24.500 14.500 12 13.500 9.500 7 10 7 13z" fill="#f7d33c" stroke="#b9930f" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M11 14c3.500 12 13 20 26 22.500" fill="none" stroke="#d9ae1a" stroke-width="1.400" stroke-linecap="round"/>
    <path d="M7.500 12.500c0-3 1-5 3.500-6l3 4.500c-2-.5-5 0-6.500 1.500z" fill="#6b4a1a" stroke="#4a3210" stroke-width="1" stroke-linejoin="round"/><circle cx="40.500" cy="36.800" r="1.800" fill="#6b4a1a"/>`,
  sandia: `<path d="M24 5L43 33Q24 45 5 33z" fill="#e8413c" stroke="#a61f1c" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M5.500 33.300Q24 45 42.500 33.300" fill="none" stroke="#2f7f3a" stroke-width="5.500" stroke-linecap="round"/><path d="M8 31.500Q24 41 40 31.500" fill="none" stroke="#e9f6d2" stroke-width="1.600"/>
    <path d="M24 15v3M18 22l-1 3M30 22l1 3M24 26v3M14 29l-1 2.500M34 29l1 2.500" stroke="#2b1a0f" stroke-width="2.200" stroke-linecap="round"/>`,
  zanahoria: `<path d="M31 14c1-4 2-7 4.500-10M33 16c3-3 6-4 10-3.500M34 18.500c3.500-.5 6.500.5 9 2.500" fill="none" stroke="#3f8f3a" stroke-width="3" stroke-linecap="round"/>
    <path d="M27 12c4.500-1.500 9.500 3.500 8.500 8C30 29 21 38 10.500 44c-2.500 1.500-5-1-3.500-3.500C12.500 30 19.500 19.500 27 12z" fill="#f07f1e" stroke="#b5560a" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M24 19l4 3M19 26l4 3M14.500 33l3.500 2.500" stroke="#b5560a" stroke-width="1.400" stroke-linecap="round"/>${brillo('M27.500 15c-4 4-8 9-11 14', 2)}`,
  papa: `<path d="M8 27c0-9.500 8.500-16 18-16 8.500 0 14 5.500 14 13 0 9.500-8.500 16-19 16-7.500 0-13-5.500-13-13z" fill="#c79a5b" stroke="#8a6532" stroke-width="1.6"/>
    ${brillo('M13 23q3-6 10-8')}
    <path d="M18 29q1.500 1.500 3 0M28 22q1.500 1.500 3 0M29 33q1.500 1.500 3 0M15 34h.1M34 27h.1M23 36h.1" fill="none" stroke="#7a5526" stroke-width="1.500" stroke-linecap="round"/>`,
  huevos: `<ellipse cx="14.500" cy="24" rx="7.500" ry="10" fill="#fffdf6" stroke="#a8977a" stroke-width="1.5"/><ellipse cx="33.500" cy="24" rx="7.500" ry="10" fill="#f3d9b8" stroke="#a8825a" stroke-width="1.5"/>
    <ellipse cx="24" cy="21" rx="8" ry="10.500" fill="#fffdf6" stroke="#a8977a" stroke-width="1.5"/><path d="M20 16q1-3 4-4" fill="none" stroke="#e6dcc6" stroke-width="2" stroke-linecap="round"/>
    <path d="M4 31c0 8 8.500 13 20 13s20-5 20-13c-5 3.500-12 5-20 5S9 34.500 4 31z" fill="#c98f2f" stroke="#8a5f18" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M9 36l4 5M16 38l3 5M24 38.500V44M32 38l-3 5M39 36l-4 5" stroke="#8a5f18" stroke-width="1.200" stroke-linecap="round"/>`,
  queso: `<path d="M5 28L27 11l16 10z" fill="#fbe38f" stroke="#b98a12" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M5 28l38-7v16L5 41z" fill="#f6c63a" stroke="#b98a12" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="14" cy="33.500" r="3" fill="#d9a520"/><circle cx="26" cy="29.500" r="2.200" fill="#d9a520"/><circle cx="35" cy="32" r="3.200" fill="#d9a520"/><circle cx="24" cy="36.500" r="1.600" fill="#d9a520"/><ellipse cx="26" cy="19" rx="3" ry="1.600" fill="#e9c75a"/>`,
  pan: `<ellipse cx="24" cy="31" rx="19" ry="10.500" fill="#c98445" stroke="#8a5220" stroke-width="1.6"/>
    <path d="M6.500 29c0-11.500 8-19 17.500-19s17.500 7.500 17.500 19c-6 3.500-29 3.500-35 0z" fill="#f6e3b4" stroke="#b9975a" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M24 10v21M17.500 11.500c-2.500 5-4 12-4 19M30.500 11.500c2.500 5 4 12 4 19M11.500 16c-2 3.500-3.500 8-4 13M36.500 16c2 3.500 3.500 8 4 13" fill="none" stroke="#c9a56a" stroke-width="1.500" stroke-linecap="round"/>`,
  flores: `<path d="M24 45L13 22M24 45V18M24 45l11-23" fill="none" stroke="#3f8f3a" stroke-width="2.600" stroke-linecap="round"/>
    <path d="M24 34c-5-1-8-4-9-8 5 0 8 3 9 8zM24 34c5-1 8-4 9-8-5 0-8 3-9 8z" fill="#5aa84a" stroke="#2f6f24" stroke-width="1" stroke-linejoin="round"/>
    ${flor(13, 17, '#f28c1e', '#c9620a', '#7a3f08')}${flor(35, 17, '#f2c230', '#c9971a', '#8a5f18')}${flor(24, 11, '#e2478c', '#a82462', '#ffe27a')}
    <path d="M19 38h10l-1.500 7h-7z" fill="#f3e2c4" stroke="#b9975a" stroke-width="1.200" stroke-linejoin="round"/>`,
};

/** El frijolito que se pone sobre la carta que salió (viewBox 0 0 48 48). */
export const FRIJOL = `<ellipse cx="25" cy="27" rx="15" ry="4" fill="#000" fill-opacity=".22"/>
  <path d="M9 23c0-8.500 7-14 15-13 8.500 1 14 7.500 13 15.500-1 7-7.500 11.500-13.500 10.500-3.500-.5-3.500-5-6.500-6-4-1.200-8-1.500-8-7z" fill="#5a3219" stroke="#2e170a" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M14 21c1-4.500 5-7 9.500-6.500" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2.400" stroke-linecap="round"/>`;

/** El marchante: sombrero de palma, bigote y mandil verde, cantando su mercancía (viewBox 0 0 64 64). */
export const MARCHANTE_SVG = `<path d="M10 64c0-13 9-21 22-21s22 8 22 21z" fill="#fdfaf2" stroke="#b9a988" stroke-width="1.5"/>
  <path d="M22 64V50c0-2 2-3 4-3h12c2 0 4 1 4 3v14z" fill="#2f6f4e" stroke="#1f4d35" stroke-width="1.5"/><path d="M26 47l-3-4M38 47l3-4" stroke="#1f4d35" stroke-width="2" stroke-linecap="round"/>
  <rect x="27" y="36" width="10" height="9" rx="3" fill="#b97c52"/>
  <ellipse cx="32" cy="29" rx="12.500" ry="13" fill="#c98f62" stroke="#8a5a36" stroke-width="1.5"/>
  <circle cx="27" cy="27" r="1.700" fill="#2b1a0f"/><circle cx="37" cy="27" r="1.700" fill="#2b1a0f"/>
  <path d="M23.500 23.500q3-2 6 0M34.500 23.500q3-2 6 0" fill="none" stroke="#3a2414" stroke-width="1.600" stroke-linecap="round"/>
  <ellipse cx="32" cy="37" rx="3.600" ry="2.800" fill="#7a2f22"/>
  <path d="M24 33.500c2.500-2.500 5.500-2.500 8-.8 2.500-1.700 5.500-1.700 8 .8-2.500 1.800-5.500 2-8 .7-2.500 1.300-5.500 1.100-8-.7z" fill="#3a2414"/>
  <ellipse cx="32" cy="18" rx="27" ry="6.500" fill="#e9c877" stroke="#a8823a" stroke-width="1.5"/>
  <path d="M18 17c0-9 6-14 14-14s14 5 14 14c-4 2.500-24 2.500-28 0z" fill="#f3d98f" stroke="#a8823a" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M18.500 14c5 2 22 2 27 0" fill="none" stroke="#c0392b" stroke-width="2.600"/>
  <path d="M24 5.500c-2 3-3 6-3 9M32 3.500v11M40 5.500c2 3 3 6 3 9" fill="none" stroke="#d9b45a" stroke-width="1.100"/>`;
