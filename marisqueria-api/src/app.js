import "dotenv/config";
import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

import authRoutes from "./routes/authRoutes.js";
import categoriaRoutes from "./routes/categoriaRoutes.js";
import platilloRoutes from "./routes/platilloRoutes.js";
import mesaRoutes from "./routes/mesaRoutes.js";
import pedidoRoutes from "./routes/pedidoRoutes.js";
import corteRoutes from "./routes/corteRoutes.js";
import { errorHandler } from "./middlewares/errorHandler.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const baseFrontPath = process.env.FRONT_PATH
  ? path.resolve(process.env.FRONT_PATH)
  : path.resolve(__dirname, "..", "..", "marisqueria-react", "dist");

const frontPath = fs.existsSync(path.join(baseFrontPath, "index.html"))
  ? baseFrontPath
  : path.join(baseFrontPath, "marisqueria-front");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(frontPath));

app.get("/api/health", (req, res) => {
  res.json({ ok: true, mensaje: "API de Marisquería operando correctamente" });
});

app.use("/api/auth", authRoutes);
app.use("/api/categorias", categoriaRoutes);
app.use("/api/platillos", platilloRoutes);
app.use("/api/mesas", mesaRoutes);
app.use("/api/pedidos", pedidoRoutes);
app.use("/api/cortes", corteRoutes);

app.use("/api", (req, res) => {
  res.status(404).json({ ok: false, error: "Ruta de API no encontrada." });
});

app.use((req, res) => {
  const indexFile = path.join(frontPath, "index.html");
  if (!fs.existsSync(indexFile)) {
    return res.status(404).json({ ok: false, error: "Frontend no encontrado." });
  }
  res.sendFile(indexFile);
});

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});