import { useEffect, useState } from 'react';
import { api, fechaHoyLocal, money } from '../lib/api';
import TicketModal from '../componentes/TicketModal';

const escHtml = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[c]);

function estadoArqueo(diferencia) {
  if (diferencia === null || diferencia === undefined) return null;
  const diff = Number(diferencia);
  if (Math.abs(diff) < 0.005) {
    return { tipo: 'ok', texto: 'Caja cuadrada ($0.00)' };
  }
  if (diff > 0) {
    return { tipo: 'warn', texto: `Sobrante (+${money(diff)})` };
  }
  return { tipo: 'err', texto: `Faltante (${money(diff)})` };
}

function CorteCaja({ showToast }) {
  const [fecha, setFecha] = useState(fechaHoyLocal());
  const [resumen, setResumen] = useState(null);
  const [historial, setHistorial] = useState([]);
  const [efectivoContado, setEfectivoContado] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [ticketActivo, setTicketActivo] = useState(null);

  const cargarCorte = async (dia = fecha) => {
    try {
      const [resDia, resHist] = await Promise.all([
        api(`/cortes/resumen?fecha=${dia}`),
        api('/cortes'),
      ]);
      setResumen(resDia.data);
      setHistorial(resHist.data || []);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  useEffect(() => {
    setEfectivoContado('');
    cargarCorte(fecha);
  }, [fecha]);

  const esperadoEfectivo = Number(resumen?.totalEfectivo || 0);
  const tieneConteo = efectivoContado !== '';
  const contadoNum = tieneConteo ? Number(efectivoContado) : null;
  const diferenciaActual =
    tieneConteo && !Number.isNaN(contadoNum)
      ? Number((contadoNum - esperadoEfectivo).toFixed(2))
      : null;
  const arqueoActual = estadoArqueo(diferenciaActual);
  const cortesDelDia = resumen?.cortesGuardados?.length || 0;

  const guardarCorte = async (e) => {
    e.preventDefault();

    let confirmarDuplicado = false;
    if (cortesDelDia > 0) {
      const ok = window.confirm(
        `Ya existen ${cortesDelDia} corte(s) guardado(s) para el día ${fecha}. ¿Deseas registrar un nuevo corte de todas formas?`
      );
      if (!ok) return;
      confirmarDuplicado = true;
    }

    setGuardando(true);
    try {
      const payload = {
        fechaDia: fecha,
        confirmarDuplicado,
        ...(tieneConteo ? { efectivoContado: Number(contadoNum.toFixed(2)) } : {}),
        ...(observaciones.trim() ? { observaciones: observaciones.trim() } : {}),
      };

      await api('/cortes', 'POST', payload);
      setObservaciones('');
      setEfectivoContado('');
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

  const imprimirReporteCorte = (datos) => {
    const meserosHtml =
      datos.porMesero && datos.porMesero.length > 0
        ? `
        <hr />
        <p class="section-title">VENTAS POR MESERO</p>
        <table>
          <tbody>
            ${datos.porMesero
              .map(
                (m) => `
              <tr>
                <td>${escHtml(m.mesero)} (${m.pedidos})</td>
                <td style="text-align:right;">${escHtml(money(m.total + (m.propinas || 0)))}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>`
        : '';

    const arqueoInfo = estadoArqueo(datos.diferencia);
    const bloqueArqueo =
      datos.efectivoContado !== null && datos.efectivoContado !== undefined
        ? `
        <hr />
        <p class="section-title">ARQUEO DE EFECTIVO</p>
        <div class="meta">
          <p><span>Esperado en caja:</span><strong>${escHtml(money(datos.totalEfectivo))}</strong></p>
          <p><span>Efectivo contado:</span><strong>${escHtml(money(datos.efectivoContado))}</strong></p>
          <p><span>Resultado:</span><strong>${escHtml(arqueoInfo?.texto || '')}</strong></p>
        </div>`
        : '';

    const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Corte de caja ${escHtml(datos.fechaDia)}</title>
  <style>
    @page { size: 80mm auto; margin: 6mm; }
    body {
      font-family: ui-monospace, Consolas, monospace;
      font-size: 12px;
      color: #111;
      width: 72mm;
      margin: 0 auto;
    }
    h3 { margin: 0; text-align: center; font-size: 15px; }
    .center { text-align: center; margin: 3px 0; }
    .section-title { font-weight: 700; margin: 6px 0 4px; font-size: 11px; }
    hr { border: none; border-top: 1px dashed #666; margin: 8px 0; }
    .meta p {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      margin: 3px 0;
    }
    table { width: 100%; border-collapse: collapse; margin: 4px 0; }
    td { padding: 2px 0; }
    .total {
      display: flex;
      justify-content: space-between;
      font-size: 14px;
      font-weight: 700;
      margin-top: 4px;
    }
  </style>
</head>
<body>
  <h3>🦐 MARISQUERÍA</h3>
  <p class="center">CORTE DE CAJA DIARIO</p>
  <p class="center">Fecha: ${escHtml(datos.fechaDia)}</p>
  <p class="center">Impreso: ${escHtml(new Date().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' }))}</p>
  ${datos.responsable ? `<p class="center">Responsable: ${escHtml(datos.responsable)}</p>` : ''}
  <hr />
  <div class="meta">
    <p><span>Pedidos pagados:</span><strong>${datos.totalPedidos}</strong></p>
    ${datos.totalCancelados !== undefined ? `<p><span>Cancelados:</span><strong>${datos.totalCancelados}</strong></p>` : ''}
    <p><span>Ventas (consumo):</span><span>${escHtml(money(datos.totalVentas))}</span></p>
    <p><span>Propinas:</span><span>${escHtml(money(datos.totalPropinas || 0))}</span></p>
  </div>
  <div class="total">
    <span>TOTAL COBRADO</span>
    <span>${escHtml(money(Number(datos.totalVentas) + Number(datos.totalPropinas || 0)))}</span>
  </div>
  <hr />
  <p class="section-title">DESGLOSE POR FORMA DE PAGO</p>
  <div class="meta">
    <p><span>Efectivo:</span><strong>${escHtml(money(datos.totalEfectivo))}</strong></p>
    <p><span>Tarjeta:</span><strong>${escHtml(money(datos.totalTarjeta))}</strong></p>
    <p><span>Transferencia:</span><strong>${escHtml(money(datos.totalTransferencia))}</strong></p>
  </div>
  ${bloqueArqueo}
  ${meserosHtml}
  ${datos.observaciones ? `<hr /><p><strong>Notas:</strong> ${escHtml(datos.observaciones)}</p>` : ''}
  <hr />
  <p class="center" style="margin-top:14px;">__________________________</p>
  <p class="center">Firma de responsable</p>
</body>
</html>`;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(html);
    doc.close();

    iframe.contentWindow.focus();
    iframe.contentWindow.print();

    setTimeout(() => {
      document.body.removeChild(iframe);
    }, 1000);
  };

  return (
    <section>
      <div className="bar">
        <h2 style={{ margin: 0, marginRight: 'auto' }}>Corte de caja diario</h2>
        <label style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          Fecha:
          <input
            type="date"
            aria-label="Fecha del corte"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
          />
        </label>
        <button type="button" className="btn sm sec" onClick={() => cargarCorte(fecha)}>
          Actualizar
        </button>
        {resumen && (
          <button
            type="button"
            className="btn sm"
            onClick={() =>
              imprimirReporteCorte({
                fechaDia: resumen.fechaDia,
                totalVentas: resumen.totalVentas,
                totalPropinas: resumen.totalPropinas,
                totalEfectivo: resumen.totalEfectivo,
                totalTarjeta: resumen.totalTarjeta,
                totalTransferencia: resumen.totalTransferencia,
                totalPedidos: resumen.totalPedidos,
                totalCancelados: resumen.totalCancelados,
                porMesero: resumen.porMesero,
                efectivoContado: contadoNum,
                diferencia: diferenciaActual,
                observaciones: observaciones.trim(),
              })
            }
          >
            Imprimir corte
          </button>
        )}
      </div>

      {resumen && (
        <>
          <div className="kpi-grid">
            <div className="kpi">
              <small>Total cobrado ({resumen.totalPedidos} ventas)</small>
              <strong>{money(resumen.totalCobrado ?? resumen.totalVentas)}</strong>
              {Number(resumen.totalPropinas || 0) > 0 && (
                <small>
                  Consumo {money(resumen.totalVentas)} + Propinas {money(resumen.totalPropinas)}
                </small>
              )}
            </div>
            <div className="kpi" style={{ borderLeftColor: 'var(--ok)' }}>
              <small>Efectivo esperado</small>
              <strong>{money(resumen.totalEfectivo)}</strong>
            </div>
            <div className="kpi" style={{ borderLeftColor: '#5c6bc0' }}>
              <small>Tarjeta</small>
              <strong>{money(resumen.totalTarjeta)}</strong>
            </div>
            <div className="kpi" style={{ borderLeftColor: '#e0a800' }}>
              <small>Transferencia</small>
              <strong>{money(resumen.totalTransferencia)}</strong>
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
                    <th>Consumo</th>
                    <th>Propinas</th>
                  </tr>
                </thead>
                <tbody>
                  {resumen.porMesero.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="empty">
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
                        <td>{money(m.propinas || 0)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div>
              <h2>Arqueo y cierre de caja</h2>
              <form className="panel" onSubmit={guardarCorte}>
                {cortesDelDia > 0 && (
                  <div className="alert-warn">
                    Ya existe {cortesDelDia} corte(s) guardado(s) para el día{' '}
                    <b>{resumen.fechaDia}</b>. Si guardas otro, te pedirá confirmación.
                  </div>
                )}

                <p style={{ marginTop: 0, fontSize: '0.88rem', color: 'var(--mute)' }}>
                  Efectivo esperado: <b>{money(esperadoEfectivo)}</b> · Cancelados:{' '}
                  <b>{resumen.totalCancelados}</b>
                </p>

                <label>
                  Efectivo contado en caja ($)
                  <input
                    type="number"
                    min="0"
                    step="0.50"
                    placeholder={`Ej. ${esperadoEfectivo.toFixed(2)}`}
                    value={efectivoContado}
                    onChange={(e) => setEfectivoContado(e.target.value)}
                  />
                </label>

                {arqueoActual && (
                  <div className={`cambio-box ${arqueoActual.tipo}`}>
                    <span>Arqueo:</span>
                    <b>{arqueoActual.texto}</b>
                  </div>
                )}

                <label>
                  Observaciones (opcional)
                  <textarea
                    rows={2}
                    maxLength={255}
                    placeholder="Ej. Fondo inicial $500, caja cuadrada"
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                  />
                </label>

                <button type="submit" className="btn" disabled={guardando}>
                  {guardando
                    ? 'Guardando corte...'
                    : cortesDelDia > 0
                      ? 'Guardar nuevo corte del día'
                      : 'Guardar corte del día'}
                </button>
              </form>
            </div>
          </div>

          <h2>Detalle de ventas del {resumen.fechaDia}</h2>
          <table>
            <thead>
              <tr>
                <th>Folio</th>
                <th>Hora</th>
                <th>Mesa</th>
                <th>Mesero</th>
                <th>Pago</th>
                <th>Consumo</th>
                <th>Propina</th>
                <th>Total</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {resumen.pedidos.length === 0 ? (
                <tr>
                  <td colSpan={9} className="empty">
                    No hay ventas registradas para este día.
                  </td>
                </tr>
              ) : (
                resumen.pedidos.map((p) => {
                  const prop = Number(p.propina || 0);
                  const tot = Number(p.total) + prop;
                  return (
                    <tr key={p.id}>
                      <td>#{p.id}</td>
                      <td>
                        {new Date(p.pagadoAt || p.updatedAt).toLocaleTimeString('es-MX', {
                          timeStyle: 'short',
                        })}
                      </td>
                      <td>{p.mesa ? `Mesa ${p.mesa.numero}` : 'Para llevar'}</td>
                      <td>{p.mesero?.nombre || 'General'}</td>
                      <td>{p.metodoPago}</td>
                      <td>{money(p.total)}</td>
                      <td>{money(prop)}</td>
                      <td>
                        <b>{money(tot)}</b>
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
                  );
                })
              )}
            </tbody>
          </table>
        </>
      )}

      <h2>Historial de cortes guardados</h2>
      <table>
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Responsable</th>
            <th>Ventas</th>
            <th>Efectivo</th>
            <th>Contado</th>
            <th>Diferencia</th>
            <th>Total cobrado</th>
            <th>Notas</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {historial.length === 0 ? (
            <tr>
              <td colSpan={9} className="empty">
                Aún no se han guardado cortes de caja.
              </td>
            </tr>
          ) : (
            historial.map((c) => {
              const infoDiff = estadoArqueo(c.diferencia);
              const totalHist = Number(c.totalVentas) + Number(c.totalPropinas || 0);
              return (
                <tr key={c.id}>
                  <td>{c.fechaDia}</td>
                  <td>{c.usuario?.nombre}</td>
                  <td>{c.totalPedidos}</td>
                  <td>{money(c.totalEfectivo)}</td>
                  <td>
                    {c.efectivoContado !== null && c.efectivoContado !== undefined
                      ? money(c.efectivoContado)
                      : '—'}
                  </td>
                  <td>
                    {infoDiff ? (
                      <span className={`pill ${infoDiff.tipo}`}>{infoDiff.texto}</span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>
                    <b>{money(totalHist)}</b>
                  </td>
                  <td>{c.observaciones || '—'}</td>
                  <td>
                    <button
                      type="button"
                      className="btn sm sec"
                      onClick={() =>
                        imprimirReporteCorte({
                          fechaDia: c.fechaDia,
                          responsable: c.usuario?.nombre,
                          totalVentas: c.totalVentas,
                          totalPropinas: c.totalPropinas,
                          totalEfectivo: c.totalEfectivo,
                          totalTarjeta: c.totalTarjeta,
                          totalTransferencia: c.totalTransferencia,
                          totalPedidos: c.totalPedidos,
                          efectivoContado: c.efectivoContado,
                          diferencia: c.diferencia,
                          observaciones: c.observaciones,
                        })
                      }
                    >
                      Imprimir
                    </button>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      <TicketModal ticket={ticketActivo} onCerrar={() => setTicketActivo(null)} />
    </section>
  );
}

export default CorteCaja;