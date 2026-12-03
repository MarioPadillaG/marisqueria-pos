import crypto from "node:crypto";

// Todas las claves se derivan de MASTER_KEY con HKDF-SHA256 (rotación = cambiar una variable de entorno)
function masterKey() {
  if (process.env.MASTER_KEY && /^[a-f0-9]{64}$/i.test(process.env.MASTER_KEY)) {
    return Buffer.from(process.env.MASTER_KEY, "hex");
  }
  console.warn("[crypto] MASTER_KEY no definida. Usando clave efímera de desarrollo (los datos cifrados se perderán al reiniciar).");
  return crypto.randomBytes(32);
}

function derivar(salt, info, longitud = 32) {
  return Buffer.from(crypto.hkdfSync("sha256", masterKey(), salt, info, longitud));
}

const claves = {
  aes: derivar("pez-gcm", "cifrado-direcciones", 32),
  hmac: derivar("pez-hmac", "integridad-registros", 32)
};

export function sha256(dato) {
  return crypto.createHash("sha256").update(dato).digest("hex");
}

export function hmacSha256(dato) {
  return crypto.createHmac("sha256", claves.hmac).update(dato).digest("hex");
}

export function tokensIguales(a, b) {
  const ba = Buffer.from(String(a)), bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

export function aleatorioBase64url(bytes = 48) {
  return crypto.randomBytes(bytes).toString("base64url");
}

// AES-256-GCM: devuelve base64(iv || tag || cifrado). Sin la clave no es recuperable.
export function cifrarAesGcm(textoPlano) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", claves.aes, iv);
  const cifrado = Buffer.concat([cipher.update(String(textoPlano), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, cifrado]).toString("base64");
}

export function descifrarAesGcm(payload) {
  const datos = Buffer.from(String(payload), "base64");
  const iv = datos.subarray(0, 12);
  const tag = datos.subarray(12, 28);
  const cifrado = datos.subarray(28);
  const decipher = crypto.createDecipheriv("aes-256-gcm", claves.aes, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(cifrado), decipher.final()]).toString("utf8");
}

// Ed25519: firma digital de comprobantes y auditoría
let parEd25519 = null;
function ed25519() {
  if (parEd25519) return parEd25519;
  if (process.env.ED25519_PRIVATE_KEY_B64) {
    const priv = crypto.createPrivateKey(Buffer.from(process.env.ED25519_PRIVATE_KEY_B64, "base64"));
    parEd25519 = { priv, pub: crypto.createPublicKey(priv) };
  } else {
    console.warn("[crypto] ED25519_PRIVATE_KEY_B64 no definida. Generando clave efímera (firmas inválidas tras reinicio).");
    const { privateKey } = crypto.generateKeyPairSync("ed25519");
    parEd25519 = { priv: privateKey, pub: crypto.createPublicKey(privateKey) };
  }
  return parEd25519;
}

export function firmarEd25519(dato) {
  return crypto.sign(null, Buffer.from(dato), ed25519().priv).toString("base64");
}

export function verificarEd25519(dato, firmaBase64, clavePublicaPem) {
  const pub = clavePublicaPem ? crypto.createPublicKey(clavePublicaPem) : ed25519().pub;
  return crypto.verify(null, Buffer.from(dato), pub, Buffer.from(firmaBase64, "base64"));
}

export function clavePublicaEd25519Pem() {
  return ed25519().pub.export({ type: "spki", format: "pem" });
}