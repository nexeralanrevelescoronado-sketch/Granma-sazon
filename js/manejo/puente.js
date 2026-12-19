// El puente del tránsito local con los carros de la sala en línea (sin DOM: se prueba en Node). Lo usa js/vistas/manejo-amigos.js.
/**
 * Puente con la forma del tránsito (`autos`, `paso`, `cajas`, `reiniciar`): junta el tránsito local (si hay) con los carros de los amigos.
 * Los amigos son fantasmas: no tienen cajas. `amigos` da solo los de la sala (para el árbitro de la carrera).
 */
export function crearPuente(base) {
  let cliente = null;
  const autos = [], vacio = [];
  return {
    autos,
    conectar(c) { cliente = c || null; },
    amigos: { get autos() { return cliente ? cliente.autos : vacio; } },
    /** Las demás personas de la sala que van a pie (las dibuja la escena con la figura de la excursionista). */
    get pies() { return cliente && cliente.pies ? cliente.pies : vacio; },
    /** `vehiculo` (opcional): lo que se le cuenta a la sala (el vehículo de la persona). Si va a pie, `jugador` es ella (para el tránsito) y `vehiculo` queda estacionado. */
    paso(dt, jugador, corriendo, vehiculo) {
      if (base) base.paso(dt, jugador, corriendo, vehiculo); // 4.º: el vehículo estacionado, para que el tránsito también lo respete
      // a pie (`jugador` es ella y `vehiculo` el estacionado): a la sala va también su posición a pie, para que la vean caminar
      if (cliente) cliente.paso(dt, vehiculo || jugador, corriendo, vehiculo && jugador && jugador !== vehiculo ? jugador : null);
      autos.length = 0;
      if (base) for (const a of base.autos) autos.push(a);
      if (cliente) for (const a of cliente.autos) autos.push(a);
    },
    cajas() { return base ? base.cajas() : vacio; },
    reiniciar(e) { if (base && typeof base.reiniciar === 'function') base.reiniciar(e); },
  };
}
