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
    /** `vehiculo` (opcional): lo que se le cuenta a la sala (el vehículo de la persona). Si va a pie, `jugador` es ella (para el tránsito) y `vehiculo` queda estacionado. */
    paso(dt, jugador, corriendo, vehiculo) {
      if (base) base.paso(dt, jugador, corriendo, vehiculo); // 4.º: el vehículo estacionado, para que el tránsito también lo respete
      if (cliente) cliente.paso(dt, vehiculo || jugador, corriendo);
      autos.length = 0;
      if (base) for (const a of base.autos) autos.push(a);
      if (cliente) for (const a of cliente.autos) autos.push(a);
    },
    cajas() { return base ? base.cajas() : vacio; },
    reiniciar(e) { if (base && typeof base.reiniciar === 'function') base.reiniciar(e); },
  };
}
