// Vercel serverless function: POST /api/chat
// API key dibaca dari Environment Variables proyek Vercel (GEMINI_API_KEY), tidak pernah dikirim ke browser.
import { tanyaGemini, MODEL } from "../server/gemini.js";

const MAKS_BODY = 300_000; // byte

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "pakai POST" });
  const apiKey = process.env.GEMINI_API_KEY || "";
  if (!apiKey) return res.status(503).json({ error: "GEMINI_API_KEY belum diisi di Environment Variables Vercel" });
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    if (JSON.stringify(body).length > MAKS_BODY) return res.status(413).json({ error: "Permintaan terlalu besar" });
    const { pesan, konteks } = body;
    if (!Array.isArray(pesan) || !pesan.length) return res.status(400).json({ error: "pesan kosong" });
    const jawaban = await tanyaGemini(pesan, konteks, apiKey);
    return res.status(200).json({ jawaban, model: MODEL });
  } catch (e) {
    console.error(e.message);
    return res.status(e.code >= 400 && e.code < 600 ? e.code : 500).json({ error: e.message });
  }
}
