// Vercel serverless function: GET /api/status
import { MODEL } from "../server/gemini.js";

export default function handler(req, res) {
  res.status(200).json({ ok: true, model: MODEL, punya_api_key: Boolean(process.env.GEMINI_API_KEY) });
}
