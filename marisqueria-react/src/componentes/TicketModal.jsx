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

  const filaTotal = {
    display: 'flex',
    justifyContent: 'space-between',
    width: '100%',
    margin: '2px 0',
    fontWeight: 'normal',
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box ticket-center" onClick={(e) => e.stopPropagation()}>
        {!ticket ? (
          <p className="empty">Generando ticket...</p>
        ) : (
          <>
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
              <div
                className="ticket-total"
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: '4px' }}
              >
                <div style={filaTotal}>
                  <span>Subtotal:</span>
                  <span>{money(ticket.subtotal)}</span>
                </div>
                <div style={filaTotal}>
                  <span>Propina:</span>
                  <span>{money(ticket.propina)}</span>
                </div>
                <div style={{ ...filaTotal, fontWeight: 'bold', fontSize: '1.05em', marginTop: '4px' }}>
                  <span>TOTAL:</span>
                  <span>{money(ticket.total)}</span>
                </div>
                {ticket.montoRecibido !== null && (
                  <>
                    <div style={{ ...filaTotal, marginTop: '4px' }}>
                      <span>Recibido:</span>
                      <span>{money(ticket.montoRecibido)}</span>
                    </div>
                    <div style={filaTotal}>
                      <span>Cambio:</span>
                      <span>{money(ticket.cambio)}</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="actions no-print" style={{ justifyContent: 'center', marginTop: '1rem' }}>
              <button type="button" className="btn sm" onClick={() => window.print()}>Imprimir</button>
              <button type="button" className="btn sm sec" onClick={onClose}>Cerrar</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default TicketModal;