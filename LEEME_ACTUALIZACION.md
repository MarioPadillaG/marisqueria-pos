# PezGallo POS — frontend nuevo + parches del backend

## Cómo correrlo

### 1) API (`marisqueria-api`)
```bash
cd marisqueria-api
cp .env.example .env        # llena DATABASE_URL, JWT_SECRET y MASTER_KEY (el archivo trae los comandos para generarlos)
npm install
npx prisma migrate dev      # aplica las 4 migraciones y genera el cliente
npm run db:seed             # usuarios, categorías, platillos y mesas de ejemplo
npm run dev                 # https://localhost:3000
```
Abre una vez `https://localhost:3000/api/health` y acepta el certificado autofirmado.

### 2) Frontend (`marisqueria-react`)
```bash
cd marisqueria-react
npm install
npm run dev                 # abre  http://localhost:5173   (HTTP, no HTTPS)
```
Vite reenvía `/api` a la API, así el navegador solo habla con :5173 y las cookies `SameSite=Strict` + CSRF funcionan.

### Producción / demo HTTPS
```bash
cd marisqueria-react && npm run build
cd ../marisqueria-api && npm start     # sirve el frontend en https://localhost:3000
```
(Esta es la mejor forma de demostrar HTTPS + cookies Secure en la defensa.)

## Usuarios del seed
`admin / admin123`, `carlos / mesero123`, `laura / mesero123`. El personal debe activar MFA (QR) en el primer acceso;
después de ver los códigos de respaldo se vuelve a pedir el código de 6 dígitos.
Límite de intentos: 5 logins por 15 min por IP (se reinicia al reiniciar la API).

## Backend: errores que impedían que funcionara (corregidos)
1. `middlewares/auth.js`: el JWT guarda el id en `sub`, pero el código usaba `req.user.id` (undefined) → ahora `req.user.id = sub`.
2. `auditoriaService.js`: intentaba guardar la columna inexistente `anterior` y `detalles: null` → cada login/registro daba 500.
3. `pedidoService.js`, `corteService.js`, `mesaService.js`: seguían usando el esquema viejo (`PENDIENTE/SERVIDO/PAGADO`, `metodoPago` y `pagadoAt` en el pedido)
   mientras el `schema.prisma` migrado usa `PENDIENTE_ACEPTACION…ENTREGADO`, `folio` obligatorio, `nombreSnapshot` y la tabla `pagos`. Reescritos contra el esquema real.
   - Cobrar ahora es `POST /api/pedidos/:id/cobrar` (crea un registro en `pagos`).
   - El corte de caja guarda `hashContenido` (SHA-256) y `firma` (Ed25519), campos que el esquema exige.
4. `seed.js`: los usuarios no tenían `email` (obligatorio y único) → no se podía sembrar. Se agregó, y platillos de ejemplo.
5. Autorización: cualquier cuenta creada en “Crear cuenta” (rol CLIENTE) podía listar mesas y pedidos de todos. Ahora mesas y cambios de estado son solo para personal,
   y un cliente solo ve sus propios pedidos.

## Pendiente de tu lado
- `marisqueria-api/certs/key.pem` (clave privada) está subida a GitHub. Para el proyecto es un cert de desarrollo, pero conviene regenerarlo y agregar `certs/` al `.gitignore`.
- Google Sign-In: pon `GOOGLE_CLIENT_ID` en `.env` y agrega `http://localhost:5173` y `https://localhost:3000` como orígenes autorizados en Google Cloud. Sin eso el botón no aparece.
- Recuperar contraseña: necesita las variables `SMTP_*`; sin ellas el correo no sale (el enlace tiene la forma `FRONT_URL/restablecer?token=...`).
