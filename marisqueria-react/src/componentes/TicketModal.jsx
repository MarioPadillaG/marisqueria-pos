import { money } from '../lib/api';

const escHtml = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[c]);

function TicketModal({ ticket, onCerrar, onClose }) {
  if (!ticket) return null;

  const cerrar = onCerrar || onClose;
  const propina = Number(ticket.propina || 0);
  const subtotal = ticket.subtotal !== undefined ? Number(ticket.subtotal) : Number(ticket.total || 0);
  const total = Number(ticket.total || 0);
  const mostrarEfectivo =
    ticket.metodoPago === 'EFECTIVO' &&
    ticket.montoRecibido !== null &&
    ticket.montoRecibido !== undefined;

  const imprimirTicket = () => {
    const filas = ticket.items
      .map(
        (item) => `
        <tr>
          <td>${item.cantidad}× ${escHtml(item.nombre)}</td>
          <td style="text-align:right; white-space:nowrap;">${escHtml(money(item.subtotal))}</td>
        </tr>`
      )
      .join('');

    const bloquePropina =
      propina > 0
        ? `
          <div class="meta">
            <p><span>Consumo:</span><span>${escHtml(money(subtotal))}</span></p>
            <p><span>Propina:</span><span>${escHtml(money(propina))}</span></p>
          </div>`
        : '';

    const bloqueEfectivo = mostrarEfectivo
      ? `
        <hr />
        <div class="meta">
          <p><span>Pagó con:</span><strong>${escHtml(money(ticket.montoRecibido))}</strong></p>
          <p><span>Cambio:</span><strong>${escHtml(money(ticket.cambio || 0))}</strong></p>
        </div>`
      : '';

    const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Ticket ${escHtml(ticket.folio)}</title>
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
    hr { border: none; border-top: 1px dashed #666; margin: 8px 0; }
    .meta p {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      margin: 3px 0;
    }
    table { width: 100%; border-collapse: collapse; margin: 4px 0; }
    td { padding: 3px 0; vertical-align: top; }
    .total {
      display: flex;
      justify-content: space-between;
      font-size: 15px;
      font-weight: 700;
      margin-top: 6px;
    }
  </style>
</head>
<body>
  <h3>🦐 MARISQUERÍA</h3>
  <p class="center">Ticket de venta</p>
  <p class="center">Folio: ${escHtml(ticket.folio)}</p>
  <hr />
  <div class="meta">
    <p><span>Fecha:</span><strong>${escHtml(ticket.fecha)}</strong></p>
    <p><span>Hora:</span><strong>${escHtml(ticket.hora)}</strong></p>
    <p><span>Mesa:</span><strong>${escHtml(ticket.mesa)}</strong></p>
    <p><span>Mesero:</span><strong>${escHtml(ticket.mesero)}</strong></p>
    <p><span>Cliente:</span><strong>${escHtml(ticket.cliente)}</strong></p>
    <p><span>Forma de pago:</span><strong>${escHtml(ticket.metodoPago)}</strong></p>
  </div>
  <hr />
  <table>
    <tbody>${filas}</tbody>
  </table>
  <hr />
  ${bloquePropina}
  <div class="total">
    <span>TOTAL</span>
    <span>${escHtml(money(total))}</span>
  </div>
  ${bloqueEfectivo}
  <p class="center" style="margin-top:12px;">¡Gracias por su preferencia!</p>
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
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Ticket de venta">
      <div className="modal-box">
        <div className="ticket-paper">
          <h3>🦐 MARISQUERÍA</h3>
          <p className="ticket-center">Ticket de venta</p>
          <p className="ticket-center">Folio: {ticket.folio}</p>

          <hr className="ticket-sep" />

          <div className="ticket-meta">
            <p>
              <span>Fecha:</span>
              <strong>{ticket.fecha}</strong>
            </p>
            <p>
              <span>Hora:</span>
              <strong>{ticket.hora}</strong>
            </p>
            <p>
              <span>Mesa:</span>
              <strong>{ticket.mesa}</strong>
            </p>
            <p>
              <span>Mesero:</span>
              <strong>{ticket.mesero}</strong>
            </p>
            <p>
              <span>Cliente:</span>
              <strong>{ticket.cliente}</strong>
            </p>
            <p>
              <span>Forma de pago:</span>
              <strong>{ticket.metodoPago}</strong>
            </p>
          </div>

          <hr className="ticket-sep" />

          <table className="ticket-table">
            <tbody>
              {ticket.items.map((item, idx) => (
                <tr key={idx}>
                  <td>
                    {item.cantidad}× {item.nombre}
                  </td>
                  <td style={{ textAlign: 'right' }}>{money(item.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <hr className="ticket-sep" />

          {propina > 0 && (
            <div className="ticket-meta">
              <p>
                <span>Consumo:</span>
                <span>{money(subtotal)}</span>
              </p>
              <p>
                <span>Propina:</span>
                <span>{money(propina)}</span>
              </p>
            </div>
          )}

          <div className="ticket-total">
            <span>TOTAL</span>
            <span>{money(total)}</span>
          </div>

          {mostrarEfectivo && (
            <>
              <hr className="ticket-sep" />
              <div className="ticket-meta">
                <p>
                  <span>Pagó con:</span>
                  <strong>{money(ticket.montoRecibido)}</strong>
                </p>
                <p>
                  <span>Cambio:</span>
                  <strong>{money(ticket.cambio || 0)}</strong>
                </p>
              </div>
            </>
          )}

          <p className="ticket-center" style={{ marginTop: '0.8rem' }}>
            ¡Gracias por su preferencia!
          </p>
        </div>

        <div className="actions" style={{ marginTop: '1rem', justifyContent: 'flex-end' }}>
          <button type="button" className="btn sm" onClick={imprimirTicket}>
            Imprimir ticket
          </button>
          <button type="button" className="btn sm sec" onClick={cerrar}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}

export default TicketModal;