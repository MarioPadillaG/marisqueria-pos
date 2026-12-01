import { useEffect, useState } from 'react';
import { METODOS_PAGO, money } from '../lib/api';

const PORCENTAJES_PROPINA = [0, 10, 15];
const BILLETES_RAPIDOS = [100, 200, 500, 1000];

function CobrarModal({ pedido, onConfirmar, onCerrar, onClose, cargando }) {
  const [metodoPago, setMetodoPago] = useState('EFECTIVO');
  const [propinaInput, setPropinaInput] = useState('0');
  const [montoRecibidoInput, setMontoRecibidoInput] = useState('');

  useEffect(() => {
    if (pedido) {
      setMetodoPago('EFECTIVO');
      setPropinaInput('0');
      setMontoRecibidoInput('');
    }
  }, [pedido?.id]);

  if (!pedido) return null;

  const cerrar = onCerrar || onClose;
  const subtotal = Number(pedido.total || 0);
  const propina = Math.max(0, Number(propinaInput || 0));
  const totalConPropina = Number((subtotal + propina).toFixed(2));

  const esEfectivo = metodoPago === 'EFECTIVO';
  const tieneMonto = montoRecibidoInput !== '';
  const recibido = tieneMonto ? Number(montoRecibidoInput) : totalConPropina;
  const faltante = esEfectivo && recibido < totalConPropina
    ? Number((totalConPropina - recibido).toFixed(2))
    : 0;
  const cambio = esEfectivo && recibido >= totalConPropina
    ? Number((recibido - totalConPropina).toFixed(2))
    : 0;

  const aplicarPorcentaje = (pct) => {
    const calc = Number(((subtotal * pct) / 100).toFixed(2));
    setPropinaInput(String(calc));
  };

  const handleConfirmar = () => {
    if (esEfectivo && faltante > 0) return;

    onConfirmar(pedido.id, {
      metodoPago,
      propina,
      ...(esEfectivo ? { montoRecibido: Number(recibido.toFixed(2)) } : {}),
    });
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Cobrar pedido">
      <div className="modal-box">
        <h2>Cobrar pedido #{pedido.id}</h2>
        <p style={{ color: 'var(--mute)', fontSize: '0.9rem', margin: '0.2rem 0 0.6rem' }}>
          {pedido.mesa ? `Mesa ${pedido.mesa.numero}` : 'Para llevar'} ·{' '}
          {pedido.clienteNombre || 'Público general'}
        </p>

        <div className="cobro-resumen">
          <div>
            <span>Consumo</span>
            <span>{money(subtotal)}</span>
          </div>
          <div>
            <span>Propina</span>
            <span>{money(propina)}</span>
          </div>
          <div className="cobro-total">
            <span>Total a cobrar</span>
            <b>{money(totalConPropina)}</b>
          </div>
        </div>

        <label style={{ marginTop: '0.7rem' }}>
          Propina opcional ($)
          <div className="chip-row">
            {PORCENTAJES_PROPINA.map((pct) => (
              <button
                key={pct}
                type="button"
                className="chip-btn"
                onClick={() => aplicarPorcentaje(pct)}
              >
                {pct === 0 ? 'Sin propina' : `${pct}%`}
              </button>
            ))}
          </div>
          <input
            type="number"
            min="0"
            step="0.50"
            value={propinaInput}
            onChange={(e) => setPropinaInput(e.target.value)}
          />
        </label>

        <label style={{ marginTop: '0.7rem' }}>Forma de pago:</label>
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

        {esEfectivo && (
          <div className="efectivo-box">
            <label style={{ marginTop: 0 }}>
              Paga con ($)
              <input
                type="number"
                min="0"
                step="0.50"
                placeholder={`Exacto (${money(totalConPropina)})`}
                value={montoRecibidoInput}
                onChange={(e) => setMontoRecibidoInput(e.target.value)}
              />
            </label>

            <div className="chip-row">
              <button
                type="button"
                className="chip-btn"
                onClick={() => setMontoRecibidoInput(String(totalConPropina))}
              >
                Exacto
              </button>
              {BILLETES_RAPIDOS.map((billete) => (
                <button
                  key={billete}
                  type="button"
                  className="chip-btn"
                  onClick={() => setMontoRecibidoInput(String(billete))}
                >
                  ${billete}
                </button>
              ))}
            </div>

            {faltante > 0 ? (
              <div className="cambio-box err">
                <span>Falta por cubrir:</span>
                <b>{money(faltante)}</b>
              </div>
            ) : (
              <div className="cambio-box ok">
                <span>Cambio a entregar:</span>
                <b>{money(cambio)}</b>
              </div>
            )}
          </div>
        )}

        <div className="actions" style={{ marginTop: '1rem' }}>
          <button
            type="button"
            className="btn sm"
            disabled={cargando || (esEfectivo && faltante > 0)}
            onClick={handleConfirmar}
          >
            {cargando ? 'Cobrando...' : 'Confirmar pago y generar ticket'}
          </button>
          <button type="button" className="btn sm sec" onClick={cerrar}>
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}

export default CobrarModal;