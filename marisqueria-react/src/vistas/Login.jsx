import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { api, setToken } from '../lib/api';

function Login({ onLogin, onLoginSuccess, showToast }) {
  const [cargando, setCargando] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (data) => {
    setCargando(true);
    try {
      const res = await api('/auth/login', 'POST', {
        username: data.username.trim(),
        password: data.password,
      });
      setToken(res.data.token);
      const notifyLogin = onLogin || onLoginSuccess;
      if (notifyLogin) notifyLogin(res.data.usuario);
      if (showToast) showToast(`Bienvenido, ${res.data.usuario.nombre}`);
    } catch (err) {
      if (showToast) showToast(err.message, true);
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="login-wrap">
      <div className="login-card">
        <h1>🦐 Marisquería</h1>
        <p className="login-sub">Inicia sesión con tu usuario de mesero o administrador</p>

        <form onSubmit={handleSubmit(onSubmit)}>
          <label>
            Usuario
            <input
              autoComplete="username"
              placeholder="Ej. carlos o admin"
              {...register('username', { required: 'Ingresa tu usuario' })}
            />
            {errors.username && <span className="field-err">{errors.username.message}</span>}
          </label>

          <label>
            Contraseña
            <input
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              {...register('password', { required: 'Ingresa tu contraseña' })}
            />
            {errors.password && <span className="field-err">{errors.password.message}</span>}
          </label>

          <button type="submit" className="btn" disabled={cargando}>
            {cargando ? 'Entrando...' : 'Iniciar sesión'}
          </button>
        </form>

        <div className="demo-box">
          <p>
            <b>Admin:</b> admin / admin123
          </p>
          <p>
            <b>Meseros:</b> carlos o laura / mesero123
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;