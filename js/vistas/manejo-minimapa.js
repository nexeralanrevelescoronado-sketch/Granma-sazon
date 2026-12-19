// Manejar por México: el minimapa (SPEC-manejo-minimapa). Un círculo chico arriba a la izquierda, debajo del botón de salir: las calles o
// el camino cerca del vehículo, las paradas, tu vehículo al centro y, si llevas un mandado, una caravana o un recorrido, a dónde vas
// (si queda lejos, en la orilla del mapa, del lado en que está). En las pistas se ve el circuito completo con los rivales.
// Va con el frente del vehículo hacia arriba; con «reducir movimiento», con el norte arriba (el mapa no gira) y la flecha es la que gira.
// No se toca ni tapa el volante: no recibe toques (pointer-events: none) y es solo de apoyo (aria-hidden: lo mismo se dice en las barras).
// Se dibuja en un lienzo 2D unas 12 veces por segundo, solo mientras se juega y se ve (la escena ya se pausa con la pestaña oculta).
// No guarda ni manda nada.
import { planoDe, vista, anguloVehiculo, enOrilla, tramosCerca } from '../manejo/minimapa.js';

const CADA_MS = 80;
const FONDO = { ciudad: '#CFE3B4', carretera: '#E3D7AF', pista: '#C3DDA8', mar: '#7DB8D8' };
const CAMINO = '#FFF7E8', ORILLA = '#9C8B72', PARADA = '#B5502F', ISLA = '#EBD9A6';

/**
 * @param {{ mj: HTMLElement, escena: object, datos: object, reducir: boolean, color?: string,
 *   destinos?: () => Array<{x:number, z:number, color:string, emoji?:string}>, rivales?: () => Array<{x:number, z:number, color?:string}> }} op
 * @returns {{ cuadro(jugando: boolean): void, destruir(): void }}
 */
export function montarMinimapa({ mj, escena, datos, reducir, color = '#C8102E', destinos = () => [], rivales = () => [] }) {
  const plano = planoDe(datos);
  const caja = document.createElement('div');
  caja.className = 'mj-minimapa';
  caja.dataset.minimapa = plano.tipo;
  caja.setAttribute('aria-hidden', 'true');
  caja.hidden = true;
  const lienzo = document.createElement('canvas');
  caja.appendChild(lienzo);
  mj.appendChild(caja);
  const ctx0 = lienzo.getContext('2d');
  let ctx = ctx0;   // se cambia por un momento para dibujar la pista completa en su propio lienzo
  const girar = !reducir && !plano.entero;
  let ult = 0, tam = 0, dpr = 1, ultSala = -1, tSala = 0;
  // la pista completa no cambia: se dibuja una vez en otro lienzo y luego solo se copia
  let fondoPista = null;

  function medir() {
    const t = Math.round(caja.clientWidth) || 0, d = Math.min(2, window.devicePixelRatio || 1);
    if (t === tam && d === dpr) return t > 0;
    tam = t; dpr = d; fondoPista = null;
    if (!t) return false;
    lienzo.width = Math.round(t * d); lienzo.height = Math.round(t * d);
    return true;
  }

  function camino(v, pts, ancho) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i += 2) { const [x, y] = v.a(pts[i], pts[i + 1]); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = ORILLA; ctx.lineWidth = Math.max(3, ancho * v.k + 2); ctx.stroke();
    ctx.strokeStyle = CAMINO; ctx.lineWidth = Math.max(2, ancho * v.k); ctx.stroke();
  }

  function base(v, e) {
    ctx.fillStyle = FONDO[plano.tipo] || FONDO.ciudad;
    ctx.fillRect(0, 0, tam, tam);
    for (const is of plano.islas) { const [x, y] = v.a(is.x, is.z); ctx.beginPath(); ctx.arc(x, y, Math.max(3, is.radio * v.k), 0, Math.PI * 2); ctx.fillStyle = ISLA; ctx.fill(); }
    if (plano.calles.length) {
      // cada calle es un rectángulo del mundo: se dibuja como sus 4 esquinas (así también gira con el mapa)
      ctx.fillStyle = ORILLA;
      for (const c of plano.calles) poli(v, c, 0.9);
      ctx.fillStyle = CAMINO;
      for (const c of plano.calles) poli(v, c, 0);
    }
    if (plano.trazo) {
      if (plano.entero) camino(v, plano.trazo, plano.ancho);
      else for (const t of tramosCerca(plano.trazo, e.x, e.z, plano.radio)) camino(v, t, plano.ancho);
    }
    ctx.fillStyle = PARADA;
    const rp = Math.max(2.5, tam / 40);
    for (const p of plano.paradas) { const [x, y] = v.a(p.x, p.z); if (Math.hypot(x - v.c, y - v.c) < v.c - 4) { ctx.beginPath(); ctx.arc(x, y, rp, 0, Math.PI * 2); ctx.fill(); } }
  }

  function poli(v, c, m) {
    const x0 = Math.min(c.x0, c.x1) - m, x1 = Math.max(c.x0, c.x1) + m, z0 = Math.min(c.z0, c.z1) - m, z1 = Math.max(c.z0, c.z1) + m;
    const a = v.a(x0, z0), b = v.a(x1, z0), d = v.a(x1, z1), f = v.a(x0, z1);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(d[0], d[1]); ctx.lineTo(f[0], f[1]); ctx.closePath(); ctx.fill();
  }

  function flechita(x, y, ang, largo, colorF) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(0, -largo); ctx.lineTo(largo * 0.72, largo * 0.7); ctx.lineTo(0, largo * 0.32); ctx.lineTo(-largo * 0.72, largo * 0.7); ctx.closePath();
    ctx.fillStyle = colorF; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.restore();
  }

  function pin(v, d) {
    const [px, py] = v.a(d.x, d.z), o = enOrilla(px, py, v.c, tam / 11), r = Math.max(6, tam / 13);
    if (o.fuera) {   // lejos: un triangulito en la orilla que apunta hacia allá
      ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.ang);
      ctx.beginPath(); ctx.moveTo(0, -r * 1.35); ctx.lineTo(r * 0.7, -r * 0.45); ctx.lineTo(-r * 0.7, -r * 0.45); ctx.closePath(); ctx.fillStyle = d.color; ctx.fill();
      ctx.restore();
    }
    ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, Math.PI * 2); ctx.fillStyle = d.color; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
    if (d.emoji) { ctx.font = `${Math.round(r * 1.15)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(d.emoji, o.x, o.y + 0.5); }
  }

  function norte(v, e) {
    // la «N» en la orilla, del lado del norte (si el mapa gira, gira con él)
    const [nx, ny] = v.a(e.x, e.z - plano.radio * 4), o = enOrilla(nx, ny, v.c, tam / 12);
    ctx.font = `800 ${Math.max(9, Math.round(tam / 10))}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.strokeText('N', o.x, o.y); ctx.fillStyle = '#2b1a0f'; ctx.fillText('N', o.x, o.y);
  }

  function dibujar() {
    const e = escena.posicion ? escena.posicion() : escena.estado && escena.estado(); // a pie, la flecha es ella
    if (!e || !Number.isFinite(e.x) || !Number.isFinite(e.z) || !medir()) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const centro = plano.entero ? plano.centro : e;
    const v = vista({ tam, radio: plano.radio, cx: centro.x, cz: centro.z, rumbo: e.rumbo, girar });
    if (plano.entero) {
      if (!fondoPista) {
        fondoPista = document.createElement('canvas'); fondoPista.width = lienzo.width; fondoPista.height = lienzo.height;
        // se dibuja con el mismo código, apuntando al otro lienzo
        ctx = fondoPista.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        try { base(v, e); } finally { ctx = ctx0; }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(fondoPista, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    } else base(v, e);
    // de noche el mapa se oscurece para no deslumbrar (los destinos, los rivales y la flecha se dibujan encima, con su color)
    const amb = escena.ambiente && escena.ambiente(), oscuro = amb && Number.isFinite(amb.noche) ? Math.max(0, Math.min(1, amb.noche)) : 0;
    if (oscuro > 0.02) { ctx.fillStyle = `rgba(14,18,38,${(0.55 * oscuro).toFixed(3)})`; ctx.fillRect(0, 0, tam, tam); }
    for (const r of rivales() || []) {
      if (!r || !Number.isFinite(r.x) || !Number.isFinite(r.z)) continue;
      const [x, y] = v.a(r.x, r.z), o = enOrilla(x, y, v.c, 4);
      if (o.fuera) continue;
      ctx.beginPath(); ctx.arc(x, y, Math.max(3, tam / 30), 0, Math.PI * 2); ctx.fillStyle = r.color || '#2b1a0f'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#fff'; ctx.stroke();
    }
    for (const d of destinos() || []) if (d && Number.isFinite(d.x) && Number.isFinite(d.z)) pin(v, d);
    norte(v, e);
    const [cx, cy] = v.a(e.x, e.z);
    flechita(cx, cy, anguloVehiculo(e.rumbo, girar), Math.max(6, tam / 11), color);
  }

  // con amigos, el panel de la sala está arriba a la izquierda: el mapa va justo debajo
  function acomodar(T) {
    if (T - tSala < 500) return;
    tSala = T;
    const sala = mj.querySelector('.mj-sala');
    const h = sala && sala.offsetParent ? Math.round(sala.offsetTop + sala.offsetHeight + 8) : 0;
    if (h !== ultSala) { ultSala = h; caja.style.top = h ? `${h}px` : ''; }
  }

  return {
    cuadro(jugando) {
      if (caja.hidden === !!jugando) caja.hidden = !jugando;
      if (!jugando) return;
      const T = performance.now();
      if (T - ult < CADA_MS) return;
      ult = T;
      acomodar(T);
      dibujar();
    },
    destruir() { caja.remove(); fondoPista = null; },
  };
}
