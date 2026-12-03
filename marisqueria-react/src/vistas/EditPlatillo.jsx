import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import GetCategoria from '../componentes/GetCategoria';

function EditPlatillo({ showToast }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    nombre: '', descripcion: '', precio: '', imagenUrl: '', disponible: true, picante: false, categoriaId: '',
  });
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await api(`/platillos/${id}`);
        const p = res.data;
        setForm({
          nombre: p.nombre,
          descripcion: p.descripcion || '',
          precio: String(p.precio),
          imagenUrl: p.imagenUrl || '',
          disponible: p.disponible,
          picante: p.picante,
          categoriaId: String(p.categoriaId),
        });
      } catch (err) {
        showToast(err.message, true);
      } finally {
        setCargando(false);
      }
    })();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const onChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      await api(`/platillos/${id}`, 'PUT', {
        nombre: form.nombre.trim(),
        descripcion: form.descripcion.trim() || undefined,
        precio: Number(form.precio),
        imagenUrl: form.imagenUrl.trim() || undefined,
        disponible: form.disponible,
        picante: form.picante,
        categoriaId: Number(form.categoriaId),
      });
      showToast('Platillo actualizado');
      navigate('/admin');
    } catch (err) {
      showToast(err.message, true);
    }
  };

  if (cargando) return <p className="empty">Cargando...</p>;

  return (
    <section style={{ maxWidth: 520 }}>
      <h2>Editar platillo #{id}</h2>
      <form onSubmit={onSubmit} className="panel">
        <label>Nombre
          <input name="nombre" value={form.nombre} onChange={onChange} required minLength={2} maxLength={120} />
        </label>
        <label>Descripción
          <textarea name="descripcion" value={form.descripcion} onChange={onChange} rows={3} />
        </label>
        <label>Precio
          <input name="precio" type="number" min="0.01" step="0.01" value={form.precio} onChange={onChange} required />
        </label>
        <label>URL de imagen (https)
          <input name="imagenUrl" type="url" value={form.imagenUrl} onChange={onChange} />
        </label>
        <label>Categoría
          <GetCategoria value={form.categoriaId} onChange={(e) => setForm((f) => ({ ...f, categoriaId: e.target.value }))} placeholder="Selecciona..." />
        </label>
        <label className="check-label">
          <input name="disponible" type="checkbox" checked={form.disponible} onChange={onChange} /> Disponible
        </label>
        <label className="check-label">
          <input name="picante" type="checkbox" checked={form.picante} onChange={onChange} /> Picante 🌶️
        </label>
        <div className="actions">
          <button type="submit" className="btn">Guardar cambios</button>
          <button type="button" className="btn sec" onClick={() => navigate('/admin')}>Cancelar</button>
        </div>
      </form>
    </section>
  );
}

export default EditPlatillo;
