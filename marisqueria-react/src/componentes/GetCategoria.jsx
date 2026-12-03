import { useEffect, useState } from 'react';
import { api } from '../lib/api';

function GetCategoria({ id, value, onChange, soloActivas = false, placeholder = 'Todas' }) {
  const [categorias, setCategorias] = useState([]);

  useEffect(() => {
    api('/categorias')
      .then((res) => {
        const lista = res.data || [];
        setCategorias(soloActivas ? lista.filter((c) => c.activa) : lista);
      })
      .catch(() => {});
  }, [soloActivas]);

  return (
    <select id={id} aria-label="Categoría" value={value} onChange={onChange}>
      <option value="">{placeholder}</option>
      {categorias.map((c) => (
        <option key={c.id} value={c.id}>{c.nombre}</option>
      ))}
    </select>
  );
}

export default GetCategoria;
