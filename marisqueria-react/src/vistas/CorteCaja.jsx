import { useEffect, useState } from 'react';
import { api, money, fechaHoyLocal } from '../lib/api';
import TicketModal from '../componentes/TicketModal';

function CorteCaja({ showToast }) {
  const [fecha, setFecha] = useState(fechaHoyLocal());
  const [resumen, setResumen] = useState(null);
  const [historial, setHistorial] = useState([]);
  const [efectivoContado, setEfectivoContado] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [ticketDe, setTicketDe] = useState(null);

  const cargar = async () => {
    try {
      const [r1, r2] = await Promise.all([api(`/cortes/resumen?fecha=${fecha}`), api('/cortes')]);
      setResumen(r1.data);
      setHistorial(r2.data || []);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  useEffect(() => {
    cargar();
  }, [fecha]); // eslint-disable-line react-hooks/exhaustive-deps

  const guardar = async (confirmarDuplicado = false) => {
    try {
      await api('/cortes', 'POST', {
        fechaDia: resumen?.fechaDia || fecha,
        observaciones: observaciones.trim() || undefined,
        efectivoContado: efectivoContado === '' ? null : Number(efectivoContado),
        confirmarDuplicado,
      });
      showToast('Corte guardado y firmado correctamente');
      setEfectivoContado('');
      setObservaciones('');
      cargar();
    } catch (err) {
      if (err.status === 409 && window.confirm(`${err.message}\n\n¿Registrar otro corte de todas formas?`)) {
        guardar(true);
      } else {
        showToast(err.message, true);
      }
    }
  };

  if (!resumen) return <p className="empty">Cargando corte...</p>;

  const kpis = [
    ['Ventas', money(resumen.totalVentas)],
    ['Propinas', money(resumen.totalPropinas)],
    ['Cobrado', money(resumen.totalCobrado)],
    ['Efectivo', money(resumen.totalEfectivo)],
    ['Tarjeta', money(resumen.totalTarjeta)],
    ['Transferencia', money(resumen.totalTransferencia)],
    ['Pedidos cobrados', resumen.totalPedidos],
    ['Cancelados', resumen.totalCancelados],
  ];

  return (
    <section>
      <div className="bar">
        <h2 style={{ margin: 0 }}>Corte de caja</h2>
        <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} aria-label="Fecha del corte" />
        <button type="button" className="btn sm" onClick={cargar}>Actualizar</button>
      </div>

      <div className="kpi-grid">
        {kpis.map(([titulo, valor]) => (
          <div className="kpi" key={titulo}>
            <small>{titulo}</small>
            <strong>{valor}</strong>
          </div>
        ))}
      </div>

      <h3>Por mesero</h3>
      <table>
        <thead>
          <tr><th>Mesero</th><th>Pedidos</th><th>Ventas</th><th>Propinas</th></tr>
        </thead>
        <tbody>
          {resumen.porMesero.length === 0 && <tr><td colSpan={4}>Sin ventas este día.</td></tr>}
          {resumen.porMesero.map((m) => (
            <tr key={m.mesero}>
              <td>{m.mesero}</td><td>{m.pedidos}</td><td>{money(m.total)}</td><td>{money(m.propinas)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>Pedidos cobrados</h3>
      <table>
        <thead>
          <tr><th>Folio</th><th>Mesa</th><th>Mesero</th><th>Pago</th><th>Total</th><th /></tr>
        </thead>
        <tbody>
          {resumen.pedidos.length === 0 && <tr><td colSpan={6}>Sin pedidos cobrados.</td></tr>}
          {resumen.pedidos.map((p) => (
            <tr key={p.id}>
              <td>{p.folio}</td>
              <td>{p.mesa ? `Mesa ${p.mesa}` : 'Llevar'}</td>
              <td>{p.mesero}</td>
              <td>{p.metodoPago}</td>
              <td>{money(p.total + p.propina)}</td>
              <td><button type="button" className="btn sm sec" onClick={() => setTicketDe(p.id)}>Ticket</button></td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>Guardar corte</h3>
      <div className="two">
        <label>
          Efectivo contado en caja (opcional)
          <input type="number" min="0" step="0.01" value={efectivoContado} onChange={(e) => setEfectivoContado(e.target.value)} />
        </label>
        <label>
          Observaciones
          <input value={observaciones} onChange={(e) => setObservaciones(e.target.value)} maxLength={255} />
        </label>
      </div>
      <button type="button" className="btn" onClick={() => guardar()}>
        Guardar corte del {resumen.fechaDia}
      </button>

      {resumen.cortesGuardados?.length > 0 && (
        <>
          <h3>Cortes guardados este día</h3>
          {resumen.cortesGuardados.map((c) => (
            <p key={c.id} className="tag" style={{ float: 'none', display: 'block', margin: '.3rem 0' }}>
              {money(Number(c.totalVentas) + Number(c.totalPropinas))} · {c.usuario?.nombre}
              {c.diferencia !== null && ` · Dif. ${money(c.diferencia)}`}
            </p>
          ))}
        </>
      )}

      <h3>Historial (últimos 30)</h3>
      <table>
        <thead>
          <tr><th>Fecha</th><th>Cobrado</th><th>Efectivo</th><th>Registró</th><th>Firma Ed25519</th></tr>
        </thead>
        <tbody>
          {historial.map((c) => (
            <tr key={c.id}>
              <td>{c.fechaDia}</td>
              <td>{money(Number(c.totalVentas) + Number(c.totalPropinas))}</td>
              <td>{money(c.totalEfectivo)}</td>
              <td>{c.usuario?.nombre}</td>
              <td className="firma" title={`SHA-256: ${c.hashContenido}`}>{c.firma ? `${c.firma.slice(0, 14)}…` : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {ticketDe && <TicketModal pedidoId={ticketDe} onClose={() => setTicketDe(null)} showToast={showToast} />}
    </section>
  );
}

export default CorteCaja;
