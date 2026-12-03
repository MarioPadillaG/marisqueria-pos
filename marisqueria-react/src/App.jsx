import { useCallback, useEffect, useRef, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { api } from './lib/api';
import Navbar from './componentes/Navbar';
import Toast from './componentes/Toast';
import Login from './vistas/Login';
import Restablecer from './vistas/Restablecer';
import Menu from './vistas/Menu';
import Pedidos from './vistas/Pedidos';
import Mesas from './vistas/Mesas';
import CorteCaja from './vistas/CorteCaja';
import Admin from './vistas/Admin';
import EditPlatillo from './vistas/EditPlatillo';

const PERSONAL = ['ADMIN', 'MESERO', 'COCINA'];

function App() {
  const [usuario, setUsuario] = useState(null);
  const [verificando, setVerificando] = useState(true);
  const [cart, setCart] = useState([]);
  const [keep, setKeep] = useState({ mesa: '', nom: '', notas: '' });
  const [toast, setToast] = useState({ msg: '', err: false, visible: false });
  const toastTimer = useRef(null);

  const showToast = useCallback((msg, err = false) => {
    setToast({ msg, err, visible: true });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast((t) => ({ ...t, visible: false })), 3500);
  }, []);

  // ¿Ya hay sesión? (cookie HttpOnly pg_access / pg_refresh)
  useEffect(() => {
    api('/auth/me')
      .then((res) => setUsuario(res.usuario))
      .catch(() => setUsuario(null))
      .finally(() => setVerificando(false));
  }, []);

  // Si el refresh token también venció, volver al login
  useEffect(() => {
    const salir = () => {
      setUsuario(null);
      setCart([]);
    };
    window.addEventListener('sesion-expirada', salir);
    return () => window.removeEventListener('sesion-expirada', salir);
  }, []);

  const cerrarSesion = async () => {
    try {
      await api('/auth/logout', 'POST', {});
    } catch {
      /* aunque falle, cerramos en pantalla */
    }
    setUsuario(null);
    setCart([]);
    setKeep({ mesa: '', nom: '', notas: '' });
    showToast('Sesión cerrada');
  };

  if (verificando) return <p className="empty">Verificando sesión...</p>;

  if (!usuario) {
    return (
      <>
        <Routes>
          <Route path="/restablecer" element={<Restablecer showToast={showToast} />} />
          <Route path="*" element={<Login onLogin={setUsuario} showToast={showToast} />} />
        </Routes>
        <Toast toast={toast} />
      </>
    );
  }

  const esAdmin = usuario.rol === 'ADMIN';
  const esPersonal = PERSONAL.includes(usuario.rol);

  return (
    <>
      <Navbar usuario={usuario} onLogout={cerrarSesion} />
      <main>
        <Routes>
          <Route
            path="/"
            element={
              <Menu usuario={usuario} cart={cart} setCart={setCart} keep={keep} setKeep={setKeep} showToast={showToast} />
            }
          />
          <Route path="/pedidos" element={<Pedidos usuario={usuario} showToast={showToast} />} />
          <Route
            path="/mesas"
            element={esPersonal ? <Mesas usuario={usuario} showToast={showToast} /> : <Navigate to="/" replace />}
          />
          <Route
            path="/corte"
            element={esAdmin ? <CorteCaja showToast={showToast} /> : <Navigate to="/" replace />}
          />
          <Route
            path="/admin"
            element={esAdmin ? <Admin showToast={showToast} /> : <Navigate to="/" replace />}
          />
          <Route
            path="/editar/:id"
            element={esAdmin ? <EditPlatillo showToast={showToast} /> : <Navigate to="/" replace />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Toast toast={toast} />
    </>
  );
}

export default App;
