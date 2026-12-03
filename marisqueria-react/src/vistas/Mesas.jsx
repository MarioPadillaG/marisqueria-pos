import { useEffect, useState } from 'react';
import { api, ETAPA_MESA, ESTADOS_MESA } from '../lib/api';

const PILL = { DISPONIBLE: 'ok', OCUPADA: 'err', RESERVADA: 'warn', LIMPIEZA: 'warn' };

function Mesas({ usuario, showToast }) {
  const [mesas, setMesas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [numero, setNumero] = useState('');
  const [capacidad, setCapacidad] = useState('4');
  const esAdmin = usuario?.rol === 'ADMIN';

  const cargar = async () => {
    setCargando(true);
    try {
      const res = await api('/mesas');
      setMesas(res.data || []);
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const crearMesa = async (e) => {
    e.preventDefault();
    try {
      await api('/mesas', 'POST', { numero: Number(numero), capacidad: Number(capacidad) });
      showToast(`Mesa ${numero} creada`);
      setNumero('');
      cargar();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const cambiarEstado = async (mesa, estado) => {
    try {
      await api(`/mesas/${mesa.id}/estado`, 'PATCH', { estado });
      cargar();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const eliminar = async (mesa) => {
    if (!window.confirm(`¿Eliminar la mesa ${mesa.numero}?`)) return;
    try {
      await api(`/mesas/${mesa.id}`, 'DELETE');
      showToast('Mesa eliminada');
      cargar();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  return (
    <section>
      <div className="bar">
        <h2 style={{ margin: 0 }}>Mesas</h2>
        {esAdmin && (
          <form className="row" onSubmit={crearMesa}>
            <input type="number" min="1" placeholder="Número" value={numero} onChange={(e) => setNumero(e.target.value)} required style={{ width: 90 }} />
            <input type="number" min="1" max="20" value={capacidad} onChange={(e) => setCapacidad(e.target.value)} style={{ width: 80 }} aria-label="Capacidad" />
            <button type="submit" className="btn sm">Crear</button>
          </form>
        )}
        <button type="button" className="btn sm" onClick={cargar}>Actualizar</button>
      </div>

      {cargando ? (
        <p className="empty">Cargando mesas...</p>
      ) : (
        <div className="grid">
          {mesas.map((m) => (
            <article className={`card mesa ${m.estado}`} key={m.id}>
              <div className="row">
                <b>Mesa {m.numero}</b>
                <span className={`pill ${PILL[m.estado]}`}>{ETAPA_MESA[m.estado]}</span>
              </div>
              <p>Capacidad: {m.capacidad} personas</p>
              <p>Mesero: {m.mesero?.nombre || 'Sin asignar'}</p>
              <div className="chip-row">
                {ESTADOS_MESA.filter((est) => est !== m.estado).map((est) => (
                  <button key={est} type="button" className="chip-btn" onClick={() => cambiarEstado(m, est)}>
                    {ETAPA_MESA[est]}
                  </button>
                ))}
              </div>
              {esAdmin && (
                <div className="actions">
                  <button type="button" className="btn sm del" onClick={() => eliminar(m)}>Eliminar</button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default Mesas;
