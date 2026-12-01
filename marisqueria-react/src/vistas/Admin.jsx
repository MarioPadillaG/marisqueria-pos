import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { api, money } from '../lib/api';
import GetCategoria from '../componentes/GetCategoria';

function Admin({ showToast }) {
  const [categorias, setCategorias] = useState([]);
  const [platillos, setPlatillos] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const navigate = useNavigate();

  const {
    register: regCat,
    handleSubmit: submitCat,
    reset: resetCat,
    formState: { errors: errCat },
  } = useForm();

  const {
    register: regPla,
    handleSubmit: submitPla,
    reset: resetPla,
    formState: { errors: errPla },
  } = useForm();

  const {
    register: regUsr,
    handleSubmit: submitUsr,
    reset: resetUsr,
    formState: { errors: errUsr },
  } = useForm({ defaultValues: { rol: 'MESERO' } });

  const cargarTodo = async () => {
    try {
      const [cats, pl, usrs] = await Promise.all([
        api('/categorias'),
        api('/platillos?limit=100'),
        api('/auth/usuarios'),
      ]);
      setCategorias(cats.data || []);
      setPlatillos(pl.items || []);
      setUsuarios(usrs.data || []);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  useEffect(() => {
    cargarTodo();
  }, []);

  const crearCategoria = async (data) => {
    try {
      const payload = { nombre: data.nombre.trim() };
      if (data.descripcion?.trim()) payload.descripcion = data.descripcion.trim();
      await api('/categorias', 'POST', payload);
      resetCat();
      showToast('Categoría creada');
      cargarTodo();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const eliminarCategoria = async (id) => {
    if (!window.confirm('¿Eliminar la categoría?')) return;
    try {
      await api(`/categorias/${id}`, 'DELETE');
      showToast('Categoría eliminada');
      cargarTodo();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const crearPlatillo = async (data) => {
    try {
      const payload = {
        nombre: data.nombre.trim(),
        precio: Number(data.precio),
        categoriaId: Number(data.categoriaId),
        picante: Boolean(data.picante),
      };
      if (data.descripcion?.trim()) payload.descripcion = data.descripcion.trim();
      if (data.imagenUrl?.trim()) payload.imagenUrl = data.imagenUrl.trim();

      await api('/platillos', 'POST', payload);
      resetPla();
      showToast('Platillo creado');
      cargarTodo();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const crearUsuario = async (data) => {
    try {
      await api('/auth/usuarios', 'POST', {
        nombre: data.nombre.trim(),
        username: data.username.trim(),
        password: data.password,
        rol: data.rol,
      });
      resetUsr({ nombre: '', username: '', password: '', rol: 'MESERO' });
      showToast('Usuario creado');
      cargarTodo();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const eliminarUsuario = async (id) => {
    if (!window.confirm('¿Eliminar este usuario?')) return;
    try {
      await api(`/auth/usuarios/${id}`, 'DELETE');
      showToast('Usuario eliminado');
      cargarTodo();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const toggleDisponible = async (id, disponible) => {
    try {
      await api(`/platillos/${id}`, 'PUT', { disponible });
      setPlatillos((prev) =>
        prev.map((p) => (p.id === id ? { ...p, disponible } : p))
      );
      showToast('Disponibilidad actualizada');
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const eliminarPlatillo = async (id) => {
    const msg =
      '¿Eliminar el platillo? Si ya tiene pedidos, mejor márcalo como no disponible.';
    if (!window.confirm(msg)) return;
    try {
      await api(`/platillos/${id}`, 'DELETE');
      showToast('Platillo eliminado');
      cargarTodo();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  return (
    <section>
      <div className="two">
        <div>
          <h2>Personal (Meseros y Admins)</h2>
          <form className="panel" onSubmit={submitUsr(crearUsuario)}>
            <label>
              Nombre completo
              <input
                {...regUsr('nombre', {
                  required: 'Este campo es requerido',
                  minLength: { value: 2, message: 'Mínimo 2 caracteres' },
                })}
              />
              {errUsr.nombre && <span className="field-err">{errUsr.nombre.message}</span>}
            </label>

            <label>
              Usuario (para iniciar sesión)
              <input
                {...regUsr('username', {
                  required: 'Este campo es requerido',
                  minLength: { value: 3, message: 'Mínimo 3 caracteres' },
                })}
              />
              {errUsr.username && <span className="field-err">{errUsr.username.message}</span>}
            </label>

            <label>
              Contraseña
              <input
                type="password"
                {...regUsr('password', {
                  required: 'Este campo es requerido',
                  minLength: { value: 4, message: 'Mínimo 4 caracteres' },
                })}
              />
              {errUsr.password && <span className="field-err">{errUsr.password.message}</span>}
            </label>

            <label>
              Rol
              <select {...regUsr('rol')}>
                <option value="MESERO">Mesero</option>
                <option value="ADMIN">Administrador</option>
              </select>
            </label>

            <button type="submit" className="btn">
              Crear usuario
            </button>
          </form>

          <br />

          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Usuario</th>
                <th>Rol</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.id}>
                  <td>{u.nombre}</td>
                  <td>{u.username}</td>
                  <td>{u.rol}</td>
                  <td>
                    <button
                      type="button"
                      className="btn sm del"
                      onClick={() => eliminarUsuario(u.id)}
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div>
          <h2>Categorías</h2>
          <form className="panel" onSubmit={submitCat(crearCategoria)}>
            <label>
              Nombre
              <input
                {...regCat('nombre', {
                  required: 'Este campo es requerido',
                  minLength: { value: 2, message: 'Mínimo 2 caracteres' },
                  maxLength: 80,
                })}
              />
              {errCat.nombre && <span className="field-err">{errCat.nombre.message}</span>}
            </label>

            <label>
              Descripción
              <input maxLength={255} {...regCat('descripcion')} />
            </label>

            <button type="submit" className="btn">
              Crear categoría
            </button>
          </form>

          <br />

          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Platillos</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {categorias.map((c) => (
                <tr key={c.id}>
                  <td>{c.nombre}</td>
                  <td>{c._count?.platillos ?? 0}</td>
                  <td>
                    <button
                      type="button"
                      className="btn sm del"
                      onClick={() => eliminarCategoria(c.id)}
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="two">
        <div>
          <h2>Nuevo platillo</h2>
          <form className="panel" onSubmit={submitPla(crearPlatillo)}>
            <label>
              Nombre
              <input
                {...regPla('nombre', {
                  required: 'Este campo es requerido',
                  minLength: { value: 2, message: 'Mínimo 2 caracteres' },
                  maxLength: 120,
                })}
              />
              {errPla.nombre && <span className="field-err">{errPla.nombre.message}</span>}
            </label>

            <label>
              Precio
              <input
                type="number"
                step="0.01"
                min="0.01"
                {...regPla('precio', { required: 'Este campo es requerido', min: 0.01 })}
              />
              {errPla.precio && <span className="field-err">{errPla.precio.message}</span>}
            </label>

            <label>
              Categoría
              <GetCategoria register={regPla} categoriasProp={categorias} />
              {errPla.categoriaId && (
                <span className="field-err">{errPla.categoriaId.message}</span>
              )}
            </label>

            <label>
              Descripción
              <textarea rows={2} {...regPla('descripcion')} />
            </label>

            <label>
              URL de imagen (https://...)
              <input type="url" {...regPla('imagenUrl')} />
            </label>

            <label className="check-label">
              <input type="checkbox" {...regPla('picante')} /> Picante 🌶️
            </label>

            <button type="submit" className="btn">
              Crear platillo
            </button>
          </form>
        </div>

        <div>
          <h2>Platillos</h2>
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Categoría</th>
                <th>Precio</th>
                <th>Disp.</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {platillos.map((p) => (
                <tr key={p.id}>
                  <td>{p.nombre}</td>
                  <td>{p.categoria?.nombre}</td>
                  <td>{money(p.precio)}</td>
                  <td>
                    <input
                      type="checkbox"
                      checked={p.disponible}
                      onChange={(e) => toggleDisponible(p.id, e.target.checked)}
                    />
                  </td>
                  <td>
                    <div className="actions">
                      <button
                        type="button"
                        className="btn sm sec"
                        onClick={() => navigate(`/editar/${p.id}`)}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="btn sm del"
                        onClick={() => eliminarPlatillo(p.id)}
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export default Admin;