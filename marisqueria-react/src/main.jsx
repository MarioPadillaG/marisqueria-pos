import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import './extra.css';
import App from './App.jsx';

// Advertencia Self-XSS: lo que alguien te pida pegar aquí puede robarte la sesión.
console.log('%c¡ALTO!', 'color:#e8553d;font-size:56px;font-weight:bold;text-shadow:1px 1px 0 #000');
console.log(
  '%cEsta consola es una función para desarrolladores. Si alguien te pidió copiar y pegar algo aquí para "activar una función" o "hackear" una cuenta, es una estafa (Self-XSS) y le darás acceso a tu cuenta de PezGallo.',
  'font-size:16px;line-height:1.5'
);
console.log('%cNunca pegues código que no entiendas.', 'font-size:16px;font-weight:bold');

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
