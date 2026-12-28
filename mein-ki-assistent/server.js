import "dotenv/config";
import express from "express";
import multer from "multer";
import OpenAI from "openai";
import pdf from "pdf-parse/lib/pdf-parse.js";
import mammoth from "mammoth";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const MODEL = process.env.OPENAI_MODEL || "gpt-6.3-astra";

app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

function requireKey(res) {
  if (!process.env.OPENAI_API_KEY) {
    res.status(503).json({ error: "Bitte trage zuerst deinen API-Schlüssel in die .env-Datei ein." });
    return false;
  }
  return true;
}

app.get("/api/status", (_req, res) => {
  res.json({ configured: Boolean(process.env.OPENAI_API_KEY), model: MODEL });
});

app.post("/api/chat", async (req, res) => {
  if (!requireKey(res)) return;
  try {
    const { messages = [], webSearch = false, fileContext = "" } = req.body ?? {};
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Es fehlt eine Nachricht." });
    }
    const safeMessages = messages.slice(-24).map((m) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: String(m.content ?? "").slice(0, 20000),
    }));
    if (fileContext) {
      safeMessages[safeMessages.length - 1].content +=
        "\n\nDateiinhalt zur Analyse:\n" + String(fileContext).slice(0, 50000);
    }
    const response = await client.responses.create({
      model: MODEL,
      instructions:
        "Du bist „Mein KI-Assistent“, ein hilfreicher, freundlicher und vielseitiger KI-Assistent. " +
        "Antworte standardmäßig auf Deutsch, klar und sachlich. Erkläre Programmierlösungen verständlich. " +
        "Wenn du etwas nicht weißt, sage es offen. Erfinde keine Quellen oder Fakten.",
      input: safeMessages,
      ...(webSearch ? { tools: [{ type: "web_search" }] } : {}),
    });
    res.json({ text: response.output_text || "Ich konnte gerade keine Textantwort erzeugen." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err?.message || "Die Anfrage ist fehlgeschlagen." });
  }
});

app.post("/api/analyze", upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Bitte wähle eine Datei aus." });
  try {
    const name = req.file.originalname || "Datei";
    const ext = path.extname(name).toLowerCase();
    let text = "";
    if ([".txt", ".md", ".csv", ".json", ".js", ".ts", ".py", ".html", ".css", ".xml", ".log"].includes(ext)) {
      text = req.file.buffer.toString("utf8");
    } else if (ext === ".pdf") {
      const parsed = await pdf(req.file.buffer);
      text = parsed.text;
    } else if (ext === ".docx") {
      const parsed = await mammoth.extractRawText({ buffer: req.file.buffer });
      text = parsed.value;
    } else {
      return res.status(415).json({ error: "Dateityp nicht unterstützt. Nutze PDF, DOCX, TXT, MD, CSV, JSON oder Quellcode-Dateien." });
    }
    res.json({ name, text: text.slice(0, 50000), truncated: text.length > 50000 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Die Datei konnte nicht gelesen werden." });
  }
});

app.post("/api/image", async (req, res) => {
  if (!requireKey(res)) return;
  try {
    const prompt = String(req.body?.prompt || "").trim();
    if (!prompt) return res.status(400).json({ error: "Bitte beschreibe das gewünschte Bild." });
    const result = await client.images.generate({
      model: "gpt-image-2.6-sunburst",
      prompt,
      size: "1024x1024",
    });
    const b64 = result.data?.[0]?.b64_json;
    if (!b64) throw new Error("Die Bild-API hat kein Bild zurückgegeben.");
    res.json({ image: `data:image/png;base64,${b64}` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err?.message || "Das Bild konnte nicht erstellt werden." });
  }
});

app.listen(process.env.PORT || 3000, () => {
  console.log(`Mein KI-Assistent läuft auf http://localhost:${process.env.PORT || 3000}`);
});