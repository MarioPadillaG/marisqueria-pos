import { useState } from 'react';
import { api, money, METODOS_PAGO } from '../lib/api';

const PORCENTAJES_PROPINA = [0, 10, 15, 20];

function CobrarModal({ pedido, onClose, onCobrado, showToast }) {
  const [metodoPago, setMetodoPago] = useState('EFECTIVO');
  const [propinaPct, setPropinaPct] = useState(0);
  const [propina, setPropina] = useState('0');
  const [recibido, setRecibido] = useState('');
  const [cargando, setCargando] = useState(false);

  if (!pedido) return null;

  const total = Number(pedido.total || 0);
  const propinaNum = Math.max(0, Number(propina || 0));
  const totalConPropina = Number((total + propinaNum).toFixed(2));
  const recibidoNum = recibido === '' ? totalConPropina : Number(recibido);
  const falta = metodoPago === 'EFECTIVO' && recibidoNum + 0.005 < totalConPropina;
  const cambio = metodoPago === 'EFECTIVO' ? Math.max(0, recibidoNum - totalConPropina) : 0;

  const seleccionarPropinaPct = (pct) => {
    setPropinaPct(pct);
    const monto = pct === 0 ? '0' : ((total * pct) / 100).toFixed(2);
    setPropina(monto);
  };

  const cambiarPropinaManual = (valor) => {
    setPropinaPct(null);
    setPropina(valor);
  };

  const cobrar = async (e) => {
    e.preventDefault();
    if (falta) return;
    setCargando(true);
    try {
      await api(`/pedidos/${pedido.id}/cobrar`, 'POST', {
        metodoPago,
        propina: propinaNum,
        ...(metodoPago === 'EFECTIVO' ? { montoRecibido: recibidoNum } : {}),
      });
      showToast(`Pedido ${pedido.folio || '#' + pedido.id} cobrado (${money(totalConPropina)})`);
      onCobrado(pedido.id);
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal-box" onClick={(e) => e.stopPropagation()} onSubmit={cobrar}>
        <h3>Cobrar pedido {pedido.folio || `#${pedido.id}`}</h3>
        <p>Consumo: <b>{money(total)}</b></p>

        <div style={{ marginBottom: '.65rem' }}>
          <span style={{ display: 'block', marginBottom: '.35rem', fontSize: '.9rem' }}>Propina</span>
          <div
            className="pay-options"
            style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '.4rem', marginBottom: '.5rem' }}
          >
            {PORCENTAJES_PROPINA.map((pct) => (
              <button
                key={pct}
                type="button"
                className={`pay-opt ${propinaPct === pct ? 'active' : ''}`}
                onClick={() => seleccionarPropinaPct(pct)}
              >
                {pct}%
              </button>
            ))}
          </div>
          <input
            type="number"
            min="0"
            step="0.01"
            value={propina}
            onChange={(e) => cambiarPropinaManual(e.target.value)}
            placeholder="Monto de propina"
          />
        </div>

        <div className="pay-options">
          {METODOS_PAGO.map((m) => (
            <button
              key={m.value}
              type="button"
              className={`pay-opt ${metodoPago === m.value ? 'active' : ''}`}
              onClick={() => setMetodoPago(m.value)}
            >
              {m.label}
            </button>
          ))}
        </div>

        {metodoPago === 'EFECTIVO' && (
          <div className="efectivo-box">
            <label>
              Efectivo recibido
              <input
                type="number"
                min="0"
                step="0.01"
                value={recibido}
                onChange={(e) => setRecibido(e.target.value)}
                placeholder={totalConPropina.toFixed(2)}
              />
            </label>
            <div className={`cambio-box ${falta ? 'err' : 'ok'}`}>
              <span>{falta ? 'Falta' : 'Cambio'}</span>
              <b>{money(falta ? totalConPropina - recibidoNum : cambio)}</b>
            </div>
          </div>
        )}

        <div className="cobro-resumen">
          <div>Total a cobrar</div>
          <span className="cobro-total">{money(totalConPropina)}</span>
        </div>

        <div className="actions">
          <button type="submit" className="btn" disabled={cargando || falta}>
            {cargando ? 'Cobrando...' : 'Confirmar cobro'}
          </button>
          <button type="button" className="btn sec" onClick={onClose}>Cancelar</button>
        </div>
      </form>
    </div>
  );
}

export default CobrarModal;