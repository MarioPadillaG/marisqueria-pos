import { NavLink } from 'react-router-dom';

function Navbar({ usuario, onLogout }) {
  const esAdmin = usuario?.rol === 'ADMIN';
  const esPersonal = usuario && usuario.rol !== 'CLIENTE';
  const clase = ({ isActive }) => (isActive ? 'on' : '');

  return (
    <header>
      <NavLink className="brand" to="/" end>
        🦐 PezGallo
      </NavLink>

      <nav aria-label="Navegación principal">
        <NavLink to="/" end className={clase}>Menú</NavLink>
        <NavLink to="/pedidos" className={clase}>Pedidos</NavLink>
        {esPersonal && <NavLink to="/mesas" className={clase}>Mesas</NavLink>}
        {esAdmin && (
          <>
            <NavLink to="/corte" className={clase}>Corte de caja</NavLink>
            <NavLink to="/admin" className={clase}>Administrar</NavLink>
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
