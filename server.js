const express = require("express");
const cors = require("cors");
const path = require("path");
const mysql = require("mysql2/promise");
require("dotenv").config();

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.static(path.join(__dirname, "public")));

const defaultState = {
  empreiteiros: [
    {
      id: "emp-1",
      nome: "Pinturas Paulista Ltda",
      telefone: "(11) 98888-1111",
      banco: { tipo: "pix", chavePix: "11.222.333/0001-44" },
      criadoPor: "Supervisor 01"
    }
  ],
  obras: [],
  medicoes: [],
  agendas: []
};

let pool = null;
let dbReady = false;
let memoryState = structuredClone(defaultState);

async function initDatabase() {
  if (!process.env.DB_HOST) {
    console.log("DB_HOST não definido: rodando com armazenamento em memória + localStorage.");
    return;
  }

  try {
    pool = mysql.createPool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    await pool.query(`
      CREATE TABLE IF NOT EXISTS app_state (
        id INT PRIMARY KEY DEFAULT 1,
        payload JSON NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await pool.query(
      "INSERT IGNORE INTO app_state (id, payload) VALUES (1, ?)",
      [JSON.stringify(defaultState)]
    );

    const [rows] = await pool.query("SELECT payload FROM app_state WHERE id = 1");
    if (rows.length > 0) {
      const raw = typeof rows[0].payload === "string" ? JSON.parse(rows[0].payload) : rows[0].payload;
      memoryState = { ...defaultState, ...raw };
    }

    dbReady = true;
    console.log("MySQL conectado e sincronizado.");
  } catch (err) {
    console.error("Aviso MySQL (rodando em fallback até validar credenciais):", err.message);
    dbReady = false;
  }
}

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    dbConnected: dbReady,
    timestamp: new Date().toISOString()
  });
});

app.get("/api/state", async (req, res) => {
  try {
    if (dbReady && pool) {
      const [rows] = await pool.query("SELECT payload FROM app_state WHERE id = 1");
      if (rows.length > 0) {
        const raw = typeof rows[0].payload === "string" ? JSON.parse(rows[0].payload) : rows[0].payload;
        memoryState = { ...defaultState, ...raw };
      }
    }
    return res.json(memoryState);
  } catch (err) {
    console.error("Erro em GET /api/state:", err);
    return res.status(500).json({ error: "Erro ao buscar dados." });
  }
});

app.put("/api/state", async (req, res) => {
  try {
    const body = req.body || {};
    const sanitized = {
      empreiteiros: Array.isArray(body.empreiteiros) ? body.empreiteiros : [],
      obras: Array.isArray(body.obras) ? body.obras : [],
      medicoes: Array.isArray(body.medicoes) ? body.medicoes : [],
      agendas: Array.isArray(body.agendas) ? body.agendas : []
    };

    memoryState = sanitized;

    if (dbReady && pool) {
      await pool.query(
        `INSERT INTO app_state (id, payload) VALUES (1, ?)
         ON DUPLICATE KEY UPDATE payload = VALUES(payload)`,
        [JSON.stringify(sanitized)]
      );
    }

    return res.json({ ok: true, dbConnected: dbReady });
  } catch (err) {
    console.error("Erro em PUT /api/state:", err);
    return res.status(500).json({ error: "Erro ao salvar dados." });
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

initDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`Servidor ativo em http://localhost:${PORT}`);
  });
});