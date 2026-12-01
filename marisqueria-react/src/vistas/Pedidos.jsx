import { useEffect, useState } from 'react';
import { api, ESTADOS, SIGUIENTE, money } from '../lib/api';
import CobrarModal from '../componentes/CobrarModal';
import TicketModal from '../componentes/TicketModal';

function Pedidos({ usuario, showToast }) {
  const [pedidos, setPedidos] = useState([]);
  const [filtroEstado, setFiltroEstado] = useState('');
  const [pedidoACobrar, setPedidoACobrar] = useState(null);
  const [cobrando, setCobrando] = useState(false);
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

  const confirmarCobro = async (pedidoId, datosPago) => {
    setCobrando(true);
    try {
      const payload =
        typeof datosPago === 'string'
          ? { estado: 'PAGADO', metodoPago: datosPago }
          : { estado: 'PAGADO', ...datosPago };

      await api(`/pedidos/${pedidoId}/estado`, 'PATCH', payload);
      setPedidoACobrar(null);
      showToast(`Venta cobrada (${payload.metodoPago})`);
      await cargarPedidos();
      await abrirTicket(pedidoId);
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setCobrando(false);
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
          pedidos.map((p) => {
            const propina = Number(p.propina || 0);
            const totalPagado = Number(p.total) + propina;

            return (
              <article className={`card ped ${p.estado}`} key={p.id}>
                <span className={`tag ${p.estado}`}>{ESTADOS[p.estado]}</span>
                <b>#{p.id}</b> · {p.mesa ? `Mesa ${p.mesa.numero}` : 'Para llevar'} ·{' '}
                {p.clienteNombre || 'Sin nombre'}
                <p>
                  Mesero: <b>{p.mesero?.nombre || p.mesa?.mesero?.nombre || 'General'}</b>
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
                {propina > 0 && <p>Propina incluida: {money(propina)}</p>}

                <footer>
                  <b>{money(totalPagado)}</b>
                  <small>
                    {new Date(p.createdAt).toLocaleString('es-MX', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </small>

                  {SIGUIENTE[p.estado] ? (
                    <>
                      <button
                        type="button"
                        className="btn sm"
                        onClick={() => cambiarEstado(p, SIGUIENTE[p.estado])}
                      >
                        {SIGUIENTE[p.estado] === 'PAGADO'
                          ? 'Cobrar'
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
                  ) : (
                    <>
                      {p.estado === 'PAGADO' && (
                        <button
                          type="button"
                          className="btn sm sec"
                          onClick={() => abrirTicket(p.id)}
                        >
                          Ver ticket
                        </button>
                      )}
                      {esAdmin && (
                        <button
                          type="button"
                          className="btn sm del"
                          onClick={() => eliminarPedido(p.id)}
                        >
                          Eliminar
                        </button>
                      )}
                    </>
                  )}
                </footer>
              </article>
            );
          })
        )}
      </div>

      <CobrarModal
        pedido={pedidoACobrar}
        cargando={cobrando}
        onConfirmar={confirmarCobro}
        onCerrar={() => setPedidoACobrar(null)}
      />

      <TicketModal ticket={ticketActivo} onCerrar={() => setTicketActivo(null)} />
    </section>
  );
}

export default Pedidos;