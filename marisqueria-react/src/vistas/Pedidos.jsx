import { useEffect, useState } from 'react';
import { api, ESTADOS, METODOS_PAGO, SIGUIENTE, money } from '../lib/api';
import TicketModal from '../componentes/TicketModal';

function Pedidos({ usuario, showToast }) {
  const [pedidos, setPedidos] = useState([]);
  const [filtroEstado, setFiltroEstado] = useState('');
  const [pedidoACobrar, setPedidoACobrar] = useState(null);
  const [metodoPago, setMetodoPago] = useState('EFECTIVO');
  const [ticketActivo, setTicketActivo] = useState(null);

  const esAdmin = usuario?.rol === 'ADMIN';

  const cargarPedidos = async (silencioso = false) => {
    try {
      const qs = new URLSearchParams();
      if (filtroEstado) qs.set('estado', filtroEstado);
      if (usuario?.rol === 'MESERO') qs.set('meseroId', String(usuario.id));
      const query = qs.toString() ? `?${qs.toString()}` : '';
      const res = await api('/pedidos' + query);
      setPedidos(res.data || []);
    } catch (err) {
      if (!silencioso) showToast(err.message, true);
    }
  };

  useEffect(() => {
    cargarPedidos();
    const timer = setInterval(() => cargarPedidos(true), 15000);
    return () => clearInterval(timer);
  }, [filtroEstado, usuario?.id, usuario?.rol]);

  const abrirTicket = async (id) => {
    try {
      const res = await api(`/pedidos/${id}/ticket`);
      setTicketActivo(res.data);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const cambiarEstado = async (pedido, nuevoEstado) => {
    if (nuevoEstado === 'PAGADO') {
      setMetodoPago('EFECTIVO');
      setPedidoACobrar(pedido);
      return;
    }

    try {
      await api(`/pedidos/${pedido.id}/estado`, 'PATCH', { estado: nuevoEstado });
      showToast('Estado actualizado');
      cargarPedidos();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const confirmarCobro = async (e) => {
    e.preventDefault();
    if (!pedidoACobrar) return;
    try {
      await api(`/pedidos/${pedidoACobrar.id}/estado`, 'PATCH', {
        estado: 'PAGADO',
        metodoPago,
      });
      const idCobrado = pedidoACobrar.id;
      setPedidoACobrar(null);
      showToast('Venta cobrada correctamente');
      await cargarPedidos();
      await abrirTicket(idCobrado);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const eliminarPedido = async (id) => {
    if (!window.confirm('¿Eliminar este pedido?')) return;
    try {
      await api(`/pedidos/${id}`, 'DELETE');
      showToast('Pedido eliminado');
      cargarPedidos();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  return (
    <section>
      <div className="bar">
        <select
          aria-label="Filtrar por estado"
          value={filtroEstado}
          onChange={(e) => setFiltroEstado(e.target.value)}
        >
          <option value="">Todos los estados</option>
          {Object.entries(ESTADOS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>

      <div className="grid">
        {pedidos.length === 0 ? (
          <p className="empty">No hay pedidos.</p>
        ) : (
          pedidos.map((p) => (
            <article className={`card ped ${p.estado}`} key={p.id}>
              <span className={`tag ${p.estado}`}>{ESTADOS[p.estado]}</span>
              <b>#{p.id}</b> · {p.mesa ? `Mesa ${p.mesa.numero}` : 'Para llevar'} ·{' '}
              {p.clienteNombre || 'Sin nombre'}

              <p>
                Mesero: <b>{p.mesero?.nombre || p.mesa?.mesero?.nombre || 'Sin asignar'}</b>
                {p.metodoPago ? ` · Pago: ${p.metodoPago}` : ''}
              </p>

              <ul>
                {p.detalles.map((d) => (
                  <li key={d.id}>
                    {d.cantidad}× {d.platillo.nombre}
                  </li>
                ))}
              </ul>

              {p.notas && <p>📝 {p.notas}</p>}

              <footer>
                <b>{money(p.total)}</b>
                <small>
                  {new Date(p.createdAt).toLocaleString('es-MX', {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  })}
                </small>

                {SIGUIENTE[p.estado] && (
                  <>
                    <button
                      type="button"
                      className="btn sm"
                      onClick={() => cambiarEstado(p, SIGUIENTE[p.estado])}
                    >
                      {SIGUIENTE[p.estado] === 'PAGADO'
                        ? 'Cobrar y ticket'
                        : `→ ${ESTADOS[SIGUIENTE[p.estado]]}`}
                    </button>
                    <button
                      type="button"
                      className="btn sm del"
                      onClick={() => cambiarEstado(p, 'CANCELADO')}
                    >
                      Cancelar
                    </button>
                  </>
                )}

                {p.estado === 'PAGADO' && (
                  <button
                    type="button"
                    className="btn sm sec"
                    onClick={() => abrirTicket(p.id)}
                  >
                    Ver ticket
                  </button>
                )}

                {!SIGUIENTE[p.estado] && esAdmin && (
                  <button
                    type="button"
                    className="btn sm del"
                    onClick={() => eliminarPedido(p.id)}
                  >
                    Eliminar
                  </button>
                )}
              </footer>
            </article>
          ))
        )}
      </div>

      {pedidoACobrar && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Cobrar pedido">
          <div className="modal-box">
            <h2>Cobrar pedido #{pedidoACobrar.id}</h2>
            <p>
              {pedidoACobrar.mesa ? `Mesa ${pedidoACobrar.mesa.numero}` : 'Para llevar'} · Total:{' '}
              <b>{money(pedidoACobrar.total)}</b>
            </p>
            <form onSubmit={confirmarCobro}>
              <label>
                Forma de pago
                <select value={metodoPago} onChange={(e) => setMetodoPago(e.target.value)}>
                  {METODOS_PAGO.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="actions" style={{ justifyContent: 'flex-end', marginTop: '0.8rem' }}>
                <button type="submit" className="btn sm">
                  Confirmar cobro y emitir ticket
                </button>
                <button
                  type="button"
                  className="btn sm sec"
                  onClick={() => setPedidoACobrar(null)}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <TicketModal ticket={ticketActivo} onClose={() => setTicketActivo(null)} />
    </section>
  );
}

export default Pedidos;