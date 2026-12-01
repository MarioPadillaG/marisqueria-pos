import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import GetCategoria from '../componentes/GetCategoria';

function EditPlatillo({ showToast }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [categorias, setCategorias] = useState([]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  useEffect(() => {
    const cargarDatos = async () => {
      try {
        const [catsRes, plaRes] = await Promise.all([
          api('/categorias'),
          api(`/platillos/${id}`),
        ]);
        setCategorias(catsRes.data || []);

        const p = plaRes.data;
        reset({
          nombre: p.nombre || '',
          precio: Number(p.precio),
          categoriaId: String(p.categoriaId),
          descripcion: p.descripcion || '',
          imagenUrl: p.imagenUrl || '',
          picante: Boolean(p.picante),
          disponible: Boolean(p.disponible),
        });
      } catch (err) {
        showToast(err.message, true);
        navigate('/admin');
      }
    };

    cargarDatos();
  }, [id, reset, navigate]);

  const onEnviar = async (data) => {
    try {
      const payload = {
        nombre: data.nombre.trim(),
        precio: Number(data.precio),
        categoriaId: Number(data.categoriaId),
        picante: Boolean(data.picante),
        disponible: Boolean(data.disponible),
      };
      if (data.descripcion?.trim()) payload.descripcion = data.descripcion.trim();
      if (data.imagenUrl?.trim()) payload.imagenUrl = data.imagenUrl.trim();

      await api(`/platillos/${id}`, 'PUT', payload);
      showToast('Platillo actualizado correctamente');
      navigate('/admin');
    } catch (err) {
      showToast(err.message, true);
    }
  };

  return (
    <section style={{ maxWidth: '560px', margin: '0 auto' }}>
      <h2>Editar platillo #{id}</h2>
      <form className="panel" onSubmit={handleSubmit(onEnviar)}>
        <label>
          Nombre
          <input
            {...register('nombre', {
              required: 'Este campo es requerido',
              minLength: { value: 2, message: 'Mínimo 2 caracteres' },
              maxLength: 120,
            })}
          />
          {errors.nombre && <span className="field-err">{errors.nombre.message}</span>}
        </label>

        <label>
          Precio
          <input
            type="number"
            step="0.01"
            min="0.01"
            {...register('precio', { required: 'Este campo es requerido', min: 0.01 })}
          />
          {errors.precio && <span className="field-err">{errors.precio.message}</span>}
        </label>

        <label>
          Categoría
          <GetCategoria register={register} categoriasProp={categorias} />
          {errors.categoriaId && (
            <span className="field-err">{errors.categoriaId.message}</span>
          )}
        </label>

        <label>
          Descripción
          <textarea rows={2} {...register('descripcion')} />
        </label>

        <label>
          URL de imagen (https://...)
          <input type="url" {...register('imagenUrl')} />
        </label>

        <label className="check-label">
          <input type="checkbox" {...register('picante')} /> Picante 🌶️
        </label>

        <label className="check-label">
          <input type="checkbox" {...register('disponible')} /> Disponible
        </label>

        <div className="actions" style={{ marginTop: '0.8rem' }}>
          <button type="submit" className="btn sm">
            Guardar cambios
          </button>
          <button
            type="button"
            className="btn sm sec"
            onClick={() => navigate('/admin')}
          >
            Cancelar
          </button>
        </div>
      </form>
    </section>
  );
}

export default EditPlatillo;