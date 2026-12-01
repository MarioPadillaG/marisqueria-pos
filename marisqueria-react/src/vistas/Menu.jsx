import { useEffect, useState } from 'react';
import { api, money, safeUrl } from '../lib/api';
import GetCategoria from '../componentes/GetCategoria';

function Menu({ usuario, cart, setCart, keep, setKeep, showToast }) {
  const [platillos, setPlatillos] = useState([]);
  const [mesasLibres, setMesasLibres] = useState([]);
  const [search, setSearch] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);

  const cargarMesasLibres = async () => {
    try {
      const qs = new URLSearchParams({ estado: 'DISPONIBLE' });
      if (usuario?.rol === 'MESERO') {
        qs.set('meseroId', String(usuario.id));
      }
      const res = await api('/mesas?' + qs.toString());
      setMesasLibres(res.data || []);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  useEffect(() => {
    cargarMesasLibres();
  }, [usuario?.id, usuario?.rol]);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setCargando(true);
      try {
        const qs = new URLSearchParams({ limit: '100' });
        if (search.trim()) qs.set('search', search.trim());
        if (categoriaId) qs.set('categoriaId', categoriaId);
        const res = await api('/platillos?' + qs.toString());
        setPlatillos(res.items || []);
      } catch (err) {
        showToast(err.message, true);
      } finally {
        setCargando(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [search, categoriaId]);

  const agregarAlCarrito = (platillo) => {
    setCart((prev) => {
      const existe = prev.find((item) => item.p.id === platillo.id);
      if (existe) {
        return prev.map((item) =>
          item.p.id === platillo.id ? { ...item, n: item.n + 1 } : item
        );
      }
      return [...prev, { p: platillo, n: 1 }];
    });
  };

  const cambiarCantidad = (id, delta) => {
    setCart((prev) =>
      prev
        .map((item) => (item.p.id === id ? { ...item, n: item.n + delta } : item))
        .filter((item) => item.n > 0)
    );
  };

  const total = cart.reduce((acc, item) => acc + Number(item.p.precio) * item.n, 0);

  const enviarPedido = async () => {
    if (cart.length === 0) return;
    setEnviando(true);
    try {
      const body = {
        items: cart.map((item) => ({
          platilloId: item.p.id,
          cantidad: item.n,
        })),
      };
      if (keep.mesa) body.mesaId = Number(keep.mesa);
      if (keep.nom.trim()) body.clienteNombre = keep.nom.trim();
      if (keep.notas.trim()) body.notas = keep.notas.trim();

      const res = await api('/pedidos', 'POST', body);
      setCart([]);
      setKeep({ mesa: '', nom: '', notas: '' });
      showToast(`Pedido #${res.data.id} enviado (${money(res.data.total)})`);
      cargarMesasLibres();
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="layout">
      <section>
        <div className="bar">
          <input
            type="search"
            aria-label="Buscar platillo"
            placeholder="Buscar platillo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <GetCategoria
            id="filtroCategoria"
            soloActivas
            placeholder="Todas las categorías"
            value={categoriaId}
            onChange={(e) => setCategoriaId(e.target.value)}
          />
        </div>

        <div className="grid">
          {cargando ? (
            <p className="empty">Cargando menú...</p>
          ) : platillos.length === 0 ? (
            <p className="empty">Sin resultados.</p>
          ) : (
            platillos.map((p) => (
              <article className="card" key={p.id}>
                {safeUrl(p.imagenUrl) ? (
                  <img src={safeUrl(p.imagenUrl)} alt={p.nombre} />
                ) : (
                  <div className="ph">🦐</div>
                )}
                <h3>
                  {p.nombre} {p.picante ? '🌶️' : ''}
                </h3>
                <p>{p.categoria?.nombre}</p>
                <p>{p.descripcion}</p>
                <div className="row">
                  <span className="price">{money(p.precio)}</span>
                </div>
                <button
                  type="button"
                  className="btn"
                  disabled={!p.disponible}
                  onClick={() => agregarAlCarrito(p)}
                >
                  {p.disponible ? 'Agregar' : 'Agotado'}
                </button>
              </article>
            ))
          )}
        </div>
      </section>

      <aside className="panel" id="cart">
        <h2>Tu comanda</h2>
        <p style={{ margin: '0 0 0.5rem', fontSize: '0.82rem', color: 'var(--mute)' }}>
          Atiende: <b>{usuario?.nombre}</b>
        </p>

        {cart.length === 0 ? (
          <p className="empty">Agrega platillos del menú.</p>
        ) : (
          cart.map((item) => (
            <div className="line" key={item.p.id}>
              <span>{item.p.nombre}</span>
              <span className="qty">
                <button type="button" onClick={() => cambiarCantidad(item.p.id, -1)}>
                  −
                </button>{' '}
                {item.n}{' '}
                <button type="button" onClick={() => cambiarCantidad(item.p.id, 1)}>
                  +
                </button>
              </span>
              <b>{money(Number(item.p.precio) * item.n)}</b>
            </div>
          ))
        )}

        <label>
          Mesa {usuario?.rol === 'MESERO' ? '(tus mesas disponibles)' : ''}
          <select
            value={keep.mesa}
            onChange={(e) => setKeep((k) => ({ ...k, mesa: e.target.value }))}
          >
            <option value="">Para llevar</option>
            {mesasLibres.map((m) => (
              <option key={m.id} value={m.id}>
                Mesa {m.numero} ({m.capacidad} pers.
                {m.mesero ? ` · ${m.mesero.nombre}` : ''})
              </option>
            ))}
          </select>
        </label>

        <label>
          Nombre del cliente
          <input
            maxLength={100}
            value={keep.nom}
            onChange={(e) => setKeep((k) => ({ ...k, nom: e.target.value }))}
          />
        </label>

        <label>
          Notas
          <textarea
            maxLength={255}
            rows={2}
            value={keep.notas}
            onChange={(e) => setKeep((k) => ({ ...k, notas: e.target.value }))}
          />
        </label>

        <div className="total">
          <span>Total</span>
          <b>{money(total)}</b>
        </div>

        <button
          type="button"
          className="btn"
          disabled={cart.length === 0 || enviando}
          onClick={enviarPedido}
        >
          {enviando ? 'Enviando...' : 'Enviar pedido'}
        </button>
      </aside>
    </div>
  );
}

export default Menu;