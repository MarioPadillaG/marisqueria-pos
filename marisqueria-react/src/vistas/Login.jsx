import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';

const PATRON_PASSWORD = '(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,72}';
const AYUDA_PASSWORD = 'Mínimo 8 caracteres, con mayúscula, minúscula y número.';

function Login({ onLogin, showToast }) {
  // login | registro | olvide | mfa | setup | codigos
  const [modo, setModo] = useState('login');
  const [cargando, setCargando] = useState(false);
  const [cred, setCred] = useState({ username: '', password: '' });
  const [reg, setReg] = useState({ nombre: '', username: '', email: '', password: '' });
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [mfaToken, setMfaToken] = useState('');
  const [setupToken, setSetupToken] = useState('');
  const [qr, setQr] = useState('');
  const [codigosRespaldo, setCodigosRespaldo] = useState([]);
  const googleRef = useRef(null);

  const ejecutar = async (fn) => {
    setCargando(true);
    try {
      await fn();
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setCargando(false);
    }
  };

  // Respuesta común de login / google / mfa
  const manejarRespuesta = async (res) => {
    if (res.estado === 'OK') {
      onLogin(res.usuario);
      showToast(`Bienvenido, ${res.usuario.nombre}`);
    } else if (res.estado === 'MFA') {
      setMfaToken(res.mfaToken);
      setCodigo('');
      setModo('mfa');
    } else if (res.estado === 'MFA_SETUP') {
      setSetupToken(res.setupToken);
      const cfg = await api('/auth/totp/configurar', 'POST', { setupToken: res.setupToken });
      setQr(cfg.qr);
      setCodigo('');
      setModo('setup');
    }
  };

  const iniciarSesion = (e) => {
    e.preventDefault();
    ejecutar(async () => {
      const res = await api('/auth/login', 'POST', { username: cred.username.trim(), password: cred.password });
      await manejarRespuesta(res);
    });
  };

  const registrarse = (e) => {
    e.preventDefault();
    ejecutar(async () => {
      const res = await api('/auth/registro', 'POST', {
        nombre: reg.nombre.trim(),
        username: reg.username.trim(),
        email: reg.email.trim(),
        password: reg.password,
      });
      onLogin(res.usuario);
      showToast('Cuenta creada. ¡Bienvenido!');
    });
  };

  const pedirReset = (e) => {
    e.preventDefault();
    ejecutar(async () => {
      const res = await api('/auth/password/reset-request', 'POST', { email: email.trim() });
      showToast(res.mensaje);
      setModo('login');
    });
  };

  const verificarMfa = (e) => {
    e.preventDefault();
    ejecutar(async () => {
      const res = await api('/auth/mfa/verificar', 'POST', { mfaToken, codigo: codigo.trim() });
      await manejarRespuesta(res);
    });
  };

  const activarTotp = (e) => {
    e.preventDefault();
    ejecutar(async () => {
      const res = await api('/auth/totp/activar', 'POST', { setupToken, codigo: codigo.trim() });
      setCodigosRespaldo(res.codigosRespaldo || []);
      setModo('codigos');
    });
  };

  // Tras activar MFA el backend no abre sesión: se vuelve a entrar y se pide el código
  const continuarTrasCodigos = () =>
    ejecutar(async () => {
      const res = await api('/auth/login', 'POST', { username: cred.username.trim(), password: cred.password });
      await manejarRespuesta(res);
    });

  const loginGoogle = (credential) =>
    ejecutar(async () => {
      const res = await api('/auth/google', 'POST', { credential });
      await manejarRespuesta(res);
    });

  // Botón "Continuar con Google" (OAuth2 / OpenID Connect; el token se verifica en el servidor)
  useEffect(() => {
    if (modo !== 'login' && modo !== 'registro') return undefined;
    let cancelado = false;

    (async () => {
      try {
        const { clientId } = await api('/auth/google/client-id');
        if (!clientId || cancelado) return;

        const iniciar = () => {
          if (cancelado || !window.google?.accounts?.id || !googleRef.current) return;
          window.google.accounts.id.initialize({
            client_id: clientId,
            callback: (r) => loginGoogle(r.credential),
          });
          googleRef.current.innerHTML = '';
          window.google.accounts.id.renderButton(googleRef.current, {
            theme: 'outline',
            size: 'large',
            width: 300,
            text: 'continue_with',
          });
        };

        if (window.google?.accounts?.id) {
          iniciar();
        } else if (!document.getElementById('gsi-script')) {
          const s = document.createElement('script');
          s.id = 'gsi-script';
          s.src = 'https://accounts.google.com/gsi/client';
          s.async = true;
          s.onload = iniciar;
          document.head.appendChild(s);
        } else {
          document.getElementById('gsi-script').addEventListener('load', iniciar);
        }
      } catch {
        /* sin Google configurado: simplemente no se muestra el botón */
      }
    })();

    return () => {
      cancelado = true;
    };
  }, [modo]); // eslint-disable-line react-hooks/exhaustive-deps

  const bloqueGoogle = <div ref={googleRef} style={{ display: 'flex', justifyContent: 'center', marginTop: '.5rem' }} />;

  return (
    <div className="login-wrap">
      <div className="login-card">
        <h1>🦐 PezGallo</h1>

        {(modo === 'login' || modo === 'registro') && (
          <>
            <div className="login-tabs">
              <button type="button" className={modo === 'login' ? 'on' : ''} onClick={() => setModo('login')}>
                Iniciar sesión
              </button>
              <button type="button" className={modo === 'registro' ? 'on' : ''} onClick={() => setModo('registro')}>
                Crear cuenta
              </button>
            </div>

            {modo === 'login' ? (
              <form onSubmit={iniciarSesion}>
                <label>
                  Usuario
                  <input
                    autoComplete="username"
                    placeholder="Ingresa tu usuario"
                    value={cred.username}
                    onChange={(e) => setCred({ ...cred, username: e.target.value })}
                    required
                  />
                </label>
                <label>
                  Contraseña
                  <input
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={cred.password}
                    onChange={(e) => setCred({ ...cred, password: e.target.value })}
                    required
                  />
                </label>
                <button type="submit" className="btn" disabled={cargando}>
                  {cargando ? 'Entrando...' : 'Iniciar sesión'}
                </button>
                <p style={{ textAlign: 'center', margin: '.7rem 0 0' }}>
                  <button type="button" className="link-btn" onClick={() => setModo('olvide')}>
                    ¿Olvidaste tu contraseña?
                  </button>
                </p>
              </form>
            ) : (
              <form onSubmit={registrarse}>
                <label>
                  Nombre completo
                  <input value={reg.nombre} onChange={(e) => setReg({ ...reg, nombre: e.target.value })} required minLength={2} maxLength={100} />
                </label>
                <label>
                  Usuario
                  <input
                    autoComplete="username"
                    value={reg.username}
                    onChange={(e) => setReg({ ...reg, username: e.target.value })}
                    required
                    minLength={3}
                    maxLength={50}
                    pattern="[a-zA-Z0-9_]+"
                    title="Solo letras, números y guion bajo"
                  />
                </label>
                <label>
                  Correo
                  <input type="email" autoComplete="email" value={reg.email} onChange={(e) => setReg({ ...reg, email: e.target.value })} required />
                </label>
                <label>
                  Contraseña
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={reg.password}
                    onChange={(e) => setReg({ ...reg, password: e.target.value })}
                    required
                    pattern={PATRON_PASSWORD}
                    title={AYUDA_PASSWORD}
                  />
                </label>
                <p className="hint">{AYUDA_PASSWORD}</p>
                <button type="submit" className="btn" disabled={cargando}>
                  {cargando ? 'Creando...' : 'Crear cuenta'}
                </button>
              </form>
            )}

            <div className="divider">o</div>
            {bloqueGoogle}

            {import.meta.env.DEV && (
              <div className="demo-box">
                <p><b>Admin:</b> admin / admin123</p>
                <p><b>Meseros:</b> carlos o laura / mesero123</p>
                <p>El personal debe activar verificación en dos pasos en su primer acceso.</p>
              </div>
            )}
          </>
        )}

        {modo === 'olvide' && (
          <form onSubmit={pedirReset}>
            <p className="login-sub">Te enviaremos un enlace para restablecer tu contraseña.</p>
            <label>
              Correo registrado
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <button type="submit" className="btn" disabled={cargando}>
              {cargando ? 'Enviando...' : 'Enviar enlace'}
            </button>
            <p style={{ textAlign: 'center' }}>
              <button type="button" className="link-btn" onClick={() => setModo('login')}>Volver</button>
            </p>
          </form>
        )}

        {modo === 'mfa' && (
          <form onSubmit={verificarMfa}>
            <p className="login-sub">Verificación en dos pasos</p>
            <label>
              Código de tu app autenticadora (o un código de respaldo)
              <input
                className="code-input"
                inputMode="text"
                autoComplete="one-time-code"
                maxLength={10}
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                autoFocus
                required
              />
            </label>
            <button type="submit" className="btn" disabled={cargando}>
              {cargando ? 'Verificando...' : 'Verificar'}
            </button>
            <p style={{ textAlign: 'center' }}>
              <button type="button" className="link-btn" onClick={() => setModo('login')}>Cancelar</button>
            </p>
          </form>
        )}

        {modo === 'setup' && (
          <form onSubmit={activarTotp}>
            <p className="login-sub">Activa la verificación en dos pasos (obligatoria para el personal)</p>
            <ol style={{ paddingLeft: '1.1rem', fontSize: '.88rem' }}>
              <li>Instala Google Authenticator, Microsoft Authenticator o Authy.</li>
              <li>Escanea este código QR.</li>
              <li>Escribe el código de 6 dígitos que aparece.</li>
            </ol>
            <div className="qr-box">{qr ? <img src={qr} alt="Código QR para tu app autenticadora" /> : <p className="empty">Generando QR...</p>}</div>
            <label>
              Código de 6 dígitos
              <input
                className="code-input"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
                required
              />
            </label>
            <button type="submit" className="btn" disabled={cargando || !qr}>
              {cargando ? 'Activando...' : 'Activar'}
            </button>
          </form>
        )}

        {modo === 'codigos' && (
          <div>
            <p className="login-sub">✅ Verificación activada</p>
            <div className="alert-warn">
              Guarda estos códigos de respaldo en un lugar seguro. Solo se muestran <b>una vez</b> y cada uno sirve para un único acceso si pierdes tu teléfono.
            </div>
            <div className="codes-grid">
              {codigosRespaldo.map((c) => (
                <code key={c}>{c}</code>
              ))}
            </div>
            <button type="button" className="btn" disabled={cargando} onClick={continuarTrasCodigos}>
              Ya los guardé, continuar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default Login;