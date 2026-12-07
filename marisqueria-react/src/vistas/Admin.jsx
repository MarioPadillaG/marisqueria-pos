import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, money } from '../lib/api';
import GetCategoria from '../componentes/GetCategoria';

const VACIO = { nombre: '', descripcion: '', precio: '', imagenUrl: '', categoriaId: '', picante: false };
const USUARIO_VACIO = { nombre: '', username: '', email: '', password: '', rol: 'MESERO' };
const PATRON_PASSWORD = '(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,72}';
const AYUDA_PASSWORD = 'Mínimo 8 caracteres, con mayúscula, minúscula y número.';

function Admin({ showToast }) {
  const navigate = useNavigate();
  const [categorias, setCategorias] = useState([]);
  const [platillos, setPlatillos] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [nuevaCat, setNuevaCat] = useState('');
  const [catFiltro, setCatFiltro] = useState('');
  const [nuevo, setNuevo] = useState(VACIO);
  const [nuevoUsuario, setNuevoUsuario] = useState(USUARIO_VACIO);
  const [creandoUsuario, setCreandoUsuario] = useState(false);

  const cargar = async () => {
    try {
      const [c, p, u] = await Promise.all([
        api('/categorias'),
        api('/platillos?limit=500'),
        api('/auth/usuarios'),
      ]);
      setCategorias(c.data || []);
      setPlatillos(p.items || []);
      setUsuarios(u.data || []);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  useEffect(() => {
    cargar();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const crearCategoria = async (e) => {
    e.preventDefault();
    try {
      await api('/categorias', 'POST', { nombre: nuevaCat.trim() });
      showToast('Categoría creada');
      setNuevaCat('');
      cargar();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const borrarCategoria = async (cat) => {
    if (!window.confirm(`¿Eliminar la categoría “${cat.nombre}”?`)) return;
    try {
      await api(`/categorias/${cat.id}`, 'DELETE');
      showToast('Categoría eliminada');
      cargar();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const crearPlatillo = async (e) => {
    e.preventDefault();
    try {
      await api('/platillos', 'POST', {
        nombre: nuevo.nombre.trim(),
        descripcion: nuevo.descripcion.trim() || undefined,
        precio: Number(nuevo.precio),
        imagenUrl: nuevo.imagenUrl.trim() || undefined,
        categoriaId: Number(nuevo.categoriaId),
        picante: nuevo.picante,
      });
      showToast('Platillo creado');
      setNuevo(VACIO);
      cargar();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const crearUsuario = async (e) => {
    e.preventDefault();
    setCreandoUsuario(true);
    try {
      await api('/auth/usuarios', 'POST', {
        nombre: nuevoUsuario.nombre.trim(),
        username: nuevoUsuario.username.trim(),
        email: nuevoUsuario.email.trim(),
        password: nuevoUsuario.password,
        rol: nuevoUsuario.rol,
      });
      showToast(`Usuario ${nuevoUsuario.username.trim()} (${nuevoUsuario.rol}) creado`);
      setNuevoUsuario(USUARIO_VACIO);
      cargar();
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setCreandoUsuario(false);
    }
  };

  const toggleDisponible = async (p) => {
    try {
      await api(`/platillos/${p.id}`, 'PUT', { disponible: !p.disponible });
      showToast('Disponibilidad actualizada');
      cargar();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const borrarPlatillo = async (p) => {
    if (!window.confirm(`¿Eliminar “${p.nombre}”?`)) return;
    try {
      await api(`/platillos/${p.id}`, 'DELETE');
      showToast('Platillo eliminado');
      cargar();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const onNuevo = (e) => {
    const { name, value, type, checked } = e.target;
    setNuevo((n) => ({ ...n, [name]: type === 'checkbox' ? checked : value }));
  };

  const onNuevoUsuario = (e) => {
    const { name, value } = e.target;
    setNuevoUsuario((u) => ({ ...u, [name]: value }));
  };

  return (
    <section>
      <h2>Administración</h2>

      <h3>Categorías</h3>
      <form className="row" onSubmit={crearCategoria}>
        <input placeholder="Nueva categoría" value={nuevaCat} onChange={(e) => setNuevaCat(e.target.value)} required minLength={2} maxLength={80} />
        <button type="submit" className="btn sm">Agregar</button>
      </form>
      <div className="chip-row" style={{ margin: '0.5rem 0 1rem' }}>
        {categorias.map((c) => (
          <span key={c.id} className="tag" style={{ float: 'none' }}>
            {c.nombre} ({c._count?.platillos ?? 0}){' '}
            <button type="button" className="btn sm del" aria-label={`Eliminar categoría ${c.nombre}`} onClick={() => borrarCategoria(c)}>×</button>
          </span>
        ))}
      </div>

      <div className="two">
        <div>
          <h3>Nuevo platillo</h3>
          <form onSubmit={crearPlatillo} className="card">
            <label>Nombre
              <input name="nombre" value={nuevo.nombre} onChange={onNuevo} required minLength={2} maxLength={120} />
            </label>
            <label>Descripción
              <textarea name="descripcion" value={nuevo.descripcion} onChange={onNuevo} rows={2} />
            </label>
            <label>Precio
              <input name="precio" type="number" min="0.01" step="0.01" value={nuevo.precio} onChange={onNuevo} required />
            </label>
            <label>URL de imagen (https, opcional)
              <input name="imagenUrl" type="url" value={nuevo.imagenUrl} onChange={onNuevo} />
            </label>
            <label>Categoría
              <GetCategoria value={nuevo.categoriaId} onChange={(e) => setNuevo((n) => ({ ...n, categoriaId: e.target.value }))} placeholder="Selecciona..." />
            </label>
            <label className="check-label">
              <input name="picante" type="checkbox" checked={nuevo.picante} onChange={onNuevo} /> Picante 🌶️
            </label>
            <button type="submit" className="btn" disabled={!nuevo.categoriaId}>Crear platillo</button>
          </form>
        </div>

        <div>
          <h3>Nuevo usuario (personal)</h3>
          <form onSubmit={crearUsuario} className="card">
            <label>Nombre completo
              <input name="nombre" value={nuevoUsuario.nombre} onChange={onNuevoUsuario} required minLength={2} maxLength={100} />
            </label>
            <label>Usuario
              <input
                name="username"
                value={nuevoUsuario.username}
                onChange={onNuevoUsuario}
                required
                minLength={3}
                maxLength={50}
                pattern="[a-zA-Z0-9_]+"
                title="Solo letras, números y guion bajo"
              />
            </label>
            <label>Correo electrónico
              <input name="email" type="email" value={nuevoUsuario.email} onChange={onNuevoUsuario} required maxLength={150} />
            </label>
            <label>Contraseña temporal
              <input
                name="password"
                type="password"
                value={nuevoUsuario.password}
                onChange={onNuevoUsuario}
                required
                pattern={PATRON_PASSWORD}
                title={AYUDA_PASSWORD}
              />
            </label>
            <small style={{ color: 'var(--mute)', display: 'block', marginBottom: '0.4rem' }}>{AYUDA_PASSWORD}</small>
            <label>Rol
              <select name="rol" value={nuevoUsuario.rol} onChange={onNuevoUsuario}>
                <option value="MESERO">Mesero</option>
                <option value="ADMIN">Administrador</option>
              </select>
            </label>
            <button type="submit" className="btn" disabled={creandoUsuario}>
              {creandoUsuario ? 'Creando...' : 'Crear usuario'}
            </button>
          </form>
        </div>
      </div>

      <h3>Platillos</h3>
      <div className="bar">
        <GetCategoria value={catFiltro} onChange={(e) => setCatFiltro(e.target.value)} placeholder="Todas las categorías" />
        <button type="button" className="btn sm" onClick={cargar}>Actualizar</button>
      </div>
      <table>
        <thead>
          <tr><th>Nombre</th><th>Categoría</th><th>Precio</th><th>Disponible</th><th>Acciones</th></tr>
        </thead>
        <tbody>
          {platillos
            .filter((p) => !catFiltro || String(p.categoriaId) === String(catFiltro))
            .map((p) => (
              <tr key={p.id}>
                <td><span>{p.nombre}</span> {p.picante ? '🌶️' : ''}</td>
                <td>{p.categoria?.nombre || categorias.find((c) => c.id === p.categoriaId)?.nombre}</td>
                <td>{money(p.precio)}</td>
                <td>
                  <input type="checkbox" aria-label={`Disponible: ${p.nombre}`} checked={Boolean(p.disponible)} onChange={() => toggleDisponible(p)} />
                </td>
                <td className="actions">
                  <button type="button" className="btn sm" onClick={() => navigate(`/editar/${p.id}`)}>Editar</button>
                  <button type="button" className="btn sm del" onClick={() => borrarPlatillo(p)}>Eliminar</button>
                </td>
              </tr>
            ))}
        </tbody>
      </table>

      <h3>Usuarios registrados</h3>
      <table>
        <thead>
          <tr><th>Nombre</th><th>Usuario</th><th>Correo</th><th>Rol</th><th>MFA</th></tr>
        </thead>
        <tbody>
          {usuarios.map((u) => (
            <tr key={u.id}>
              <td>{u.nombre}</td>
              <td>{u.username}</td>
              <td>{u.email}</td>
              <td><span className="pill ok">{u.rol}</span></td>
              <td>
                <span className={`pill ${u.totpEnabled ? 'ok' : 'warn'}`}>
                  {u.totpEnabled ? 'Activo' : 'Pendiente'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export default Admin;