import { useState } from 'react';
import { METODOS_PAGO, money } from '../lib/api';

function CobrarModal({ pedido, onConfirmar, onCerrar, cargando }) {
  const [metodoPago, setMetodoPago] = useState('EFECTIVO');

  if (!pedido) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Cobrar pedido">
      <div className="modal-box">
        <h2>Cobrar pedido #{pedido.id}</h2>
        <p style={{ color: 'var(--mute)', fontSize: '0.9rem', margin: '0.2rem 0 0.6rem' }}>
          {pedido.mesa ? `Mesa ${pedido.mesa.numero}` : 'Para llevar'} ·{' '}
          {pedido.clienteNombre || 'Público general'}
        </p>

        <div className="total">
          <span>Total a cobrar</span>
          <b>{money(pedido.total)}</b>
        </div>

        <label style={{ marginTop: '0.8rem' }}>Selecciona forma de pago:</label>
        <div className="pay-options">
          {METODOS_PAGO.map((m) => (
            <button
              key={m.value}
              type="button"
              className={`pay-opt${metodoPago === m.value ? ' active' : ''}`}
              onClick={() => setMetodoPago(m.value)}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="actions">
          <button
            type="button"
            className="btn sm"
            disabled={cargando}
            onClick={() => onConfirmar(pedido.id, metodoPago)}
          >
            {cargando ? 'Cobrando...' : 'Confirmar pago y generar ticket'}
          </button>
          <button type="button" className="btn sm sec" onClick={onCerrar}>
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}

export default CobrarModal;