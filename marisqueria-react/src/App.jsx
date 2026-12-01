import { useCallback, useEffect, useRef, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { api, clearToken, getToken } from './lib/api';
import Navbar from './componentes/Navbar';
import Toast from './componentes/Toast';
import Login from './vistas/Login';
import Menu from './vistas/Menu';
import Pedidos from './vistas/Pedidos';
import Mesas from './vistas/Mesas';
import CorteCaja from './vistas/CorteCaja';
import Admin from './vistas/Admin';
import EditPlatillo from './vistas/EditPlatillo';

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
    toastTimer.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 3500);
  }, []);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setVerificando(false);
      return;
    }

    api('/auth/me')
      .then((res) => setUsuario(res.data))
      .catch(() => clearToken())
      .finally(() => setVerificando(false));
  }, []);

  const cerrarSesion = () => {
    clearToken();
    setUsuario(null);
    setCart([]);
    setKeep({ mesa: '', nom: '', notas: '' });
    showToast('Sesión cerrada');
  };

  if (verificando) {
    return <p className="empty">Verificando sesión...</p>;
  }

  if (!usuario) {
    return (
      <>
        <Login onLogin={setUsuario} showToast={showToast} />
        <Toast toast={toast} />
      </>
    );
  }

  const esAdmin = usuario.rol === 'ADMIN';

  return (
    <>
      <Navbar usuario={usuario} onLogout={cerrarSesion} />
      <main>
        <Routes>
          <Route
            path="/"
            element={
              <Menu
                usuario={usuario}
                cart={cart}
                setCart={setCart}
                keep={keep}
                setKeep={setKeep}
                showToast={showToast}
              />
            }
          />
          <Route
            path="/pedidos"
            element={<Pedidos usuario={usuario} showToast={showToast} />}
          />
          <Route
            path="/mesas"
            element={<Mesas usuario={usuario} showToast={showToast} />}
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