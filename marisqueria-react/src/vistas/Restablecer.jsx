import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';

function Restablecer({ showToast }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [cargando, setCargando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    if (password !== confirmar) {
      showToast('Las contraseñas no coinciden', true);
      return;
    }
    setCargando(true);
    try {
      const res = await api('/auth/password/reset-confirm', 'POST', { token, password });
      showToast(res.mensaje);
      navigate('/', { replace: true });
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="login-wrap">
      <div className="login-card">
        <h1>🦐 PezGallo</h1>
        <p className="login-sub">Crea tu nueva contraseña</p>
        {!token ? (
          <p className="empty">El enlace no es válido. Solicita uno nuevo desde “¿Olvidaste tu contraseña?”.</p>
        ) : (
          <form onSubmit={enviar}>
            <label>
              Nueva contraseña
              <input
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,72}"
                title="Mínimo 8 caracteres, con mayúscula, minúscula y número."
              />
            </label>
            <label>
              Confirmar contraseña
              <input type="password" autoComplete="new-password" value={confirmar} onChange={(e) => setConfirmar(e.target.value)} required />
            </label>
            <button type="submit" className="btn" disabled={cargando}>
              {cargando ? 'Guardando...' : 'Restablecer contraseña'}
            </button>
          </form>
        )}
        <p style={{ textAlign: 'center' }}>
          <button type="button" className="link-btn" onClick={() => navigate('/')}>Ir al inicio de sesión</button>
        </p>
      </div>
    </div>
  );
}

export default Restablecer;
