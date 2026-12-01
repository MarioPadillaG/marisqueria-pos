import { useEffect, useState } from 'react';
import { api, money } from '../lib/api';
import TicketModal from '../componentes/TicketModal';

function hoyISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function CorteCaja({ showToast }) {
  const [fecha, setFecha] = useState(hoyISO());
  const [resumen, setResumen] = useState(null);
  const [historial, setHistorial] = useState([]);
  const [observaciones, setObservaciones] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [ticketActivo, setTicketActivo] = useState(null);

  const cargarCorte = async (fechaConsulta = fecha) => {
    try {
      const [resResumen, resHist] = await Promise.all([
        api(`/cortes/resumen?fecha=${fechaConsulta}`),
        api('/cortes'),
      ]);
      setResumen(resResumen.data);
      setHistorial(resHist.data || []);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  useEffect(() => {
    cargarCorte(fecha);
  }, [fecha]);

  const guardarCorte = async (e) => {
    e.preventDefault();
    setGuardando(true);
    try {
      await api('/cortes', 'POST', {
        fechaDia: fecha,
        ...(observaciones.trim() && { observaciones: observaciones.trim() }),
      });
      setObservaciones('');
      showToast(`Corte de caja del ${fecha} guardado correctamente`);
      cargarCorte(fecha);
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setGuardando(false);
    }
  };

  const verTicket = async (pedidoId) => {
    try {
      const res = await api(`/pedidos/${pedidoId}/ticket`);
      setTicketActivo(res.data);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  return (
    <section>
      <div className="bar">
        <h2 style={{ margin: 0, marginRight: 'auto' }}>Corte de caja diario</h2>
        <input
          type="date"
          aria-label="Fecha del corte"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
        />
        <button type="button" className="btn sm sec" onClick={() => cargarCorte(fecha)}>
          Actualizar
        </button>
      </div>

      {resumen && (
        <>
          <div className="kpi-grid">
            <div className="kpi">
              <span>Ventas totales</span>
              <strong>{money(resumen.totalVentas)}</strong>
            </div>
            <div className="kpi">
              <span>Efectivo</span>
              <strong>{money(resumen.totalEfectivo)}</strong>
            </div>
            <div className="kpi">
              <span>Tarjeta</span>
              <strong>{money(resumen.totalTarjeta)}</strong>
            </div>
            <div className="kpi">
              <span>Transferencia</span>
              <strong>{money(resumen.totalTransferencia)}</strong>
            </div>
            <div className="kpi">
              <span>Pedidos pagados</span>
              <strong>{resumen.totalPedidos}</strong>
            </div>
            <div className="kpi">
              <span>Cancelados</span>
              <strong>{resumen.totalCancelados}</strong>
            </div>
          </div>

          <div className="two">
            <div>
              <h2>Ventas por mesero ({resumen.fechaDia})</h2>
              <table>
                <thead>
                  <tr>
                    <th>Mesero</th>
                    <th>Pedidos</th>
                    <th>Total vendido</th>
                  </tr>
                </thead>
                <tbody>
                  {resumen.porMesero.length === 0 ? (
                    <tr>
                      <td colSpan="3" className="empty">
                        Sin ventas pagadas en esta fecha.
                      </td>
                    </tr>
                  ) : (
                    resumen.porMesero.map((m) => (
                      <tr key={m.mesero}>
                        <td>{m.mesero}</td>
                        <td>{m.pedidos}</td>
                        <td>
                          <b>{money(m.total)}</b>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div>
              <h2>Registrar cierre de caja</h2>
              <form className="panel" onSubmit={guardarCorte}>
                <p style={{ marginTop: 0, color: 'var(--mute)', fontSize: '0.9rem' }}>
                  Fecha: <b>{resumen.fechaDia}</b> · Total a registrar:{' '}
                  <b>{money(resumen.totalVentas)}</b>
                </p>
                <label>
                  Observaciones (opcional)
                  <textarea
                    rows={2}
                    maxLength={255}
                    placeholder="Ej. Fondo inicial $500, caja cuadrada sin faltantes"
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                  />
                </label>
                <button type="submit" className="btn" disabled={guardando}>
                  {guardando ? 'Guardando corte...' : 'Guardar corte del día'}
                </button>
              </form>
            </div>
          </div>

          <h2>Detalle de ventas pagadas ({resumen.fechaDia})</h2>
          <table>
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Hora</th>
                <th>Mesa</th>
                <th>Mesero</th>
                <th>Pago</th>
                <th>Total</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {resumen.pedidos.length === 0 ? (
                <tr>
                  <td colSpan="7" className="empty">
                    No hay ventas cobradas este día.
                  </td>
                </tr>
              ) : (
                resumen.pedidos.map((p) => (
                  <tr key={p.id}>
                    <td>#{p.id}</td>
                    <td>
                      {new Date(p.pagadoAt || p.updatedAt).toLocaleTimeString('es-MX', {
                        timeStyle: 'short',
                      })}
                    </td>
                    <td>{p.mesa ? `Mesa ${p.mesa.numero}` : 'Para llevar'}</td>
                    <td>{p.mesero?.nombre || 'Sin asignar'}</td>
                    <td>{p.metodoPago || '-'}</td>
                    <td>
                      <b>{money(p.total)}</b>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn sm sec"
                        onClick={() => verTicket(p.id)}
                      >
                        Ticket
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </>
      )}

      <h2>Historial de cortes guardados</h2>
      <table>
        <thead>
          <tr>
            <th>Fecha del día</th>
            <th>Pedidos</th>
            <th>Efectivo</th>
            <th>Tarjeta</th>
            <th>Transferencia</th>
            <th>Total</th>
            <th>Registró</th>
            <th>Notas</th>
          </tr>
        </thead>
        <tbody>
          {historial.length === 0 ? (
            <tr>
              <td colSpan="8" className="empty">
                Aún no hay cortes guardados.
              </td>
            </tr>
          ) : (
            historial.map((c) => (
              <tr key={c.id}>
                <td>
                  <b>{c.fechaDia}</b>
                </td>
                <td>{c.totalPedidos}</td>
                <td>{money(c.totalEfectivo)}</td>
                <td>{money(c.totalTarjeta)}</td>
                <td>{money(c.totalTransferencia)}</td>
                <td>
                  <b>{money(c.totalVentas)}</b>
                </td>
                <td>{c.usuario?.nombre}</td>
                <td>{c.observaciones || '—'}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <TicketModal ticket={ticketActivo} onClose={() => setTicketActivo(null)} />
    </section>
  );
}

export default CorteCaja;