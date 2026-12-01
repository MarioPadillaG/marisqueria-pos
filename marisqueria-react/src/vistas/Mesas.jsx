import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { api, ESTADOS_MESA } from '../lib/api';

function Mesas({ usuario, showToast }) {
  const [mesas, setMesas] = useState([]);
  const [meseros, setMeseros] = useState([]);
  const esAdmin = usuario?.rol === 'ADMIN';

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  const cargarDatos = async () => {
    try {
      const [resMesas, resMeseros] = await Promise.all([
        api('/mesas'),
        api('/auth/meseros'),
      ]);
      setMesas(resMesas.data || []);
      setMeseros(resMeseros.data || []);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const crearMesa = async (data) => {
    try {
      const payload = {
        numero: Number(data.numero),
        capacidad: Number(data.capacidad),
        meseroId: data.meseroId ? Number(data.meseroId) : null,
      };
      await api('/mesas', 'POST', payload);
      reset();
      showToast('Mesa agregada');
      cargarDatos();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const cambiarEstadoMesa = async (id, estado) => {
    try {
      await api(`/mesas/${id}/estado`, 'PATCH', { estado });
      showToast('Estado de mesa actualizado');
      cargarDatos();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const asignarMesero = async (id, meseroId) => {
    try {
      await api(`/mesas/${id}/mesero`, 'PATCH', {
        meseroId: meseroId ? Number(meseroId) : null,
      });
      showToast('Mesero asignado a la mesa');
      cargarDatos();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const eliminarMesa = async (id) => {
    if (!window.confirm('¿Eliminar la mesa?')) return;
    try {
      await api(`/mesas/${id}`, 'DELETE');
      showToast('Mesa eliminada');
      cargarDatos();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  return (
    <section>
      {esAdmin && (
        <form className="bar" onSubmit={handleSubmit(crearMesa)}>
          <div>
            <input
              type="number"
              min="1"
              placeholder="Número"
              {...register('numero', { required: 'Ingresa número', min: 1 })}
            />
            {errors.numero && <span className="field-err">{errors.numero.message}</span>}
          </div>

          <div>
            <input
              type="number"
              min="1"
              max="20"
              placeholder="Capacidad"
              {...register('capacidad', { required: 'Ingresa capacidad', min: 1, max: 20 })}
            />
            {errors.capacidad && <span className="field-err">{errors.capacidad.message}</span>}
          </div>

          <select {...register('meseroId')}>
            <option value="">Sin mesero asignado</option>
            {meseros.map((ms) => (
              <option key={ms.id} value={ms.id}>
                {ms.nombre}
              </option>
            ))}
          </select>

          <button type="submit" className="btn sm">
            Agregar mesa
          </button>
        </form>
      )}

      <div className="grid">
        {mesas.length === 0 ? (
          <p className="empty">Aún no hay mesas.</p>
        ) : (
          mesas.map((m) => {
            const esMia = usuario?.rol === 'MESERO' && m.meseroId === usuario.id;
            return (
              <article
                className={`card mesa ${m.estado}${esMia ? ' mesa-asignada' : ''}`}
                key={m.id}
              >
                {esMia && <span className="tag">Tu mesa</span>}
                <b>Mesa {m.numero}</b>
                <p>{m.capacidad} personas</p>
                <p>
                  Mesero: <b>{m.mesero?.nombre || 'Sin asignar'}</b>
                </p>

                <label>
                  Estado
                  <select
                    aria-label={`Estado de mesa ${m.numero}`}
                    value={m.estado}
                    onChange={(e) => cambiarEstadoMesa(m.id, e.target.value)}
                  >
                    {ESTADOS_MESA.map((estado) => (
                      <option key={estado} value={estado}>
                        {estado}
                      </option>
                    ))}
                  </select>
                </label>

                {esAdmin && (
                  <>
                    <label>
                      Asignar mesero
                      <select
                        aria-label={`Mesero de mesa ${m.numero}`}
                        value={m.meseroId || ''}
                        onChange={(e) => asignarMesero(m.id, e.target.value)}
                      >
                        <option value="">Sin asignar</option>
                        {meseros.map((ms) => (
                          <option key={ms.id} value={ms.id}>
                            {ms.nombre}
                          </option>
                        ))}
                      </select>
                    </label>

                    <button
                      type="button"
                      className="btn sm del"
                      onClick={() => eliminarMesa(m.id)}
                    >
                      Eliminar
                    </button>
                  </>
                )}
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}

export default Mesas;