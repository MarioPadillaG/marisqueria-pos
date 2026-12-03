import { useEffect, useState } from 'react';
import { api, money } from '../lib/api';

function TicketModal({ pedidoId, onClose, showToast }) {
  const [ticket, setTicket] = useState(null);

  useEffect(() => {
    let activo = true;
    api(`/pedidos/${pedidoId}/ticket`)
      .then((res) => activo && setTicket(res.data))
      .catch((err) => {
        showToast(err.message, true);
        onClose();
      });
    return () => {
      activo = false;
    };
  }, [pedidoId]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box ticket-center" onClick={(e) => e.stopPropagation()}>
        {!ticket ? (
          <p className="empty">Generando ticket...</p>
        ) : (
          <div className="ticket-paper">
            <h3>🦐 PezGallo Marisquería</h3>
            <p>Folio: <b>{ticket.folio}</b></p>
            <div className="ticket-meta">
              <p>{ticket.fecha} · {ticket.hora}</p>
              <p>{ticket.mesa} · Mesero: {ticket.mesero}</p>
              <p>Cliente: {ticket.cliente}</p>
              <p>Pago: {ticket.metodoPago}</p>
            </div>
            <div className="ticket-sep" />
            <table className="ticket-table">
              <tbody>
                {ticket.items.map((it, i) => (
                  <tr key={i}>
                    <td>{it.cantidad}×</td>
                    <td>{it.nombre}</td>
                    <td style={{ textAlign: 'right' }}>{money(it.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="ticket-sep" />
            <div className="ticket-total">
              <p>Subtotal: {money(ticket.subtotal)}</p>
              <p>Propina: {money(ticket.propina)}</p>
              <p><b>TOTAL: {money(ticket.total)}</b></p>
              {ticket.montoRecibido !== null && (
                <p>Recibido: {money(ticket.montoRecibido)} · Cambio: {money(ticket.cambio)}</p>
              )}
            </div>
            <div className="actions" style={{ justifyContent: 'center' }}>
              <button type="button" className="btn sm" onClick={() => window.print()}>Imprimir</button>
              <button type="button" className="btn sm sec" onClick={onClose}>Cerrar</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default TicketModal;
