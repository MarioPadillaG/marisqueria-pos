import { NavLink } from 'react-router-dom';

function Navbar({ usuario, onLogout }) {
  const esAdmin = usuario?.rol === 'ADMIN';

  return (
    <header>
      <NavLink className="brand" to="/" end>
        🦐 Marisquería
      </NavLink>

      <nav aria-label="Navegación principal">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'on' : '')}>
          Menú
        </NavLink>
        <NavLink to="/pedidos" className={({ isActive }) => (isActive ? 'on' : '')}>
          Pedidos
        </NavLink>
        <NavLink to="/mesas" className={({ isActive }) => (isActive ? 'on' : '')}>
          Mesas
        </NavLink>
        {esAdmin && (
          <>
            <NavLink to="/corte" className={({ isActive }) => (isActive ? 'on' : '')}>
              Corte de caja
            </NavLink>
            <NavLink to="/admin" className={({ isActive }) => (isActive ? 'on' : '')}>
              Administrar
            </NavLink>
          </>
        )}
      </nav>

      {usuario && (
        <div className="user-box">
          <span>{usuario.nombre}</span>
          <span className="role-pill">{usuario.rol}</span>
          <button type="button" className="btn-logout" onClick={onLogout}>
            Salir
          </button>
        </div>
      )}
    </header>
  );
}

export default Navbar;