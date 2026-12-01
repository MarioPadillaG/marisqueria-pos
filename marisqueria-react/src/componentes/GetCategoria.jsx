import { useEffect, useState } from 'react';
import { api } from '../lib/api';

function GetCategoria({
  register,
  categoriasProp,
  soloActivas = false,
  placeholder = 'Selecciona una categoría...',
  value,
  onChange,
  id = 'categoriaId',
}) {
  const [categorias, setCategorias] = useState(categoriasProp || []);

  useEffect(() => {
    if (categoriasProp) {
      setCategorias(categoriasProp);
      return;
    }
    api('/categorias')
      .then((res) => setCategorias(res.data || []))
      .catch((err) => console.error('Error al cargar categorías:', err));
  }, [categoriasProp]);

  const lista = soloActivas ? categorias.filter((c) => c.activa) : categorias;

  if (register) {
    return (
      <select id={id} {...register('categoriaId', { required: 'Selecciona una categoría' })}>
        <option value="">{placeholder}</option>
        {lista.map((cat) => (
          <option key={cat.id} value={cat.id}>
            {cat.nombre}
          </option>
        ))}
      </select>
    );
  }

  return (
    <select id={id} value={value} onChange={onChange}>
      <option value="">{placeholder}</option>
      {lista.map((cat) => (
        <option key={cat.id} value={cat.id}>
          {cat.nombre}
        </option>
      ))}
    </select>
  );
}

export default GetCategoria;