import { useEffect, useState } from 'react';
import { api, ESTADOS, SIGUIENTE, money } from '../lib/api';
import CobrarModal from '../componentes/CobrarModal';
import TicketModal from '../componentes/TicketModal';

function Pedidos({ usuario, showToast }) {
  const [pedidos, setPedidos] = useState([]);
  const [filtroEstado, setFiltroEstado] = useState('');
  const [pedidoACobrar, setPedidoACobrar] = useState(null);
  const [ticketDe, setTicketDe] = useState(null);

  const esAdmin = usuario?.rol === 'ADMIN';
  const esPersonal = usuario?.rol !== 'CLIENTE';
  const puedeCobrar = esAdmin || usuario?.rol === 'MESERO';

  const cargar = async (silencioso = false) => {
    try {
      const qs = new URLSearchParams();
      if (filtroEstado) qs.set('estado', filtroEstado);
      if (usuario?.rol === 'MESERO') qs.set('meseroId', String(usuario.id));
      const res = await api('/pedidos' + (qs.toString() ? `?${qs}` : ''));
      setPedidos(res.data || []);
    } catch (err) {
      if (!silencioso) showToast(err.message, true);
    }
  };

  useEffect(() => {
    cargar();
    const timer = setInterval(() => cargar(true), 15000);
    return () => clearInterval(timer);
  }, [filtroEstado, usuario?.id, usuario?.rol]); // eslint-disable-line react-hooks/exhaustive-deps

  const cambiarEstado = async (pedido, estado) => {
    try {
      await api(`/pedidos/${pedido.id}/estado`, 'PATCH', { estado });
      showToast('Estado actualizado');
      cargar();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const eliminar = async (id) => {
    if (!window.confirm('¿Eliminar este pedido?')) return;
    try {
      await api(`/pedidos/${id}`, 'DELETE');
      showToast('Pedido eliminado');
      cargar();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const despuesDeCobrar = async (id) => {
    setPedidoACobrar(null);
    await cargar();
    setTicketDe(id);
  };

  return (
    <section>
      <div className="bar">
        <select aria-label="Filtrar por estado" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
          <option value="">Todos los estados</option>
          {Object.entries(ESTADOS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <button type="button" className="btn sm" onClick={() => cargar()}>Actualizar</button>
      </div>

      <div className="grid">
        {pedidos.length === 0 ? (
          <p className="empty">No hay pedidos.</p>
        ) : (
          pedidos.map((p) => {
            const propina = Number(p.propina || 0);
            const cancelado = p.estado === 'CANCELADO';
            const siguiente = SIGUIENTE[p.estado];

            return (
              <article className={`card ped ${p.estado}`} key={p.id}>
                <span className={`tag ${p.estado}`}>{ESTADOS[p.estado] || p.estado}</span>
                {p.pagado && <span className="tag pagado">Pagado</span>}
                <b>{p.folio}</b> · {p.mesa ? `Mesa ${p.mesa.numero}` : 'Para llevar'} · {p.clienteNombre || 'Sin nombre'}
                <p>
                  Mesero: <b>{p.mesero?.nombre || p.mesa?.mesero?.nombre || 'General'}</b>
                  {p.metodoPago ? ` · Pago: ${p.metodoPago}` : ''}
                </p>

                <ul>
                  {p.detalles.map((d) => (
                    <li key={d.id}>{d.cantidad}× {d.nombreSnapshot || d.platillo?.nombre}</li>
                  ))}
                </ul>

                {p.notas && <p>📝 {p.notas}</p>}
                {propina > 0 && <p>Propina: {money(propina)}</p>}

                <footer>
                  <b>{money(Number(p.total) + propina)}</b>
                  <small>{new Date(p.createdAt).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })}</small>

                  {esPersonal && !cancelado && !p.pagado && siguiente && (
                    <button type="button" className="btn sm" onClick={() => cambiarEstado(p, siguiente)}>
                      → {ESTADOS[siguiente]}
                    </button>
                  )}
                  {puedeCobrar && p.estado === 'ENTREGADO' && !p.pagado && (
                    <button type="button" className="btn sm" onClick={() => setPedidoACobrar(p)}>Cobrar</button>
                  )}
                  {esPersonal && !cancelado && !p.pagado && (
                    <button type="button" className="btn sm del" onClick={() => cambiarEstado(p, 'CANCELADO')}>Cancelar</button>
                  )}
                  {p.pagado && (
                    <button type="button" className="btn sm sec" onClick={() => setTicketDe(p.id)}>Ver ticket</button>
                  )}
                  {esAdmin && (
                    <button type="button" className="btn sm del" onClick={() => eliminar(p.id)}>Eliminar</button>
                  )}
                </footer>
              </article>
            );
          })
        )}
      </div>

      <CobrarModal pedido={pedidoACobrar} onClose={() => setPedidoACobrar(null)} onCobrado={despuesDeCobrar} showToast={showToast} />
      {ticketDe && <TicketModal pedidoId={ticketDe} onClose={() => setTicketDe(null)} showToast={showToast} />}
    </section>
  );
}

export default Pedidos;
