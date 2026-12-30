// Pemanggilan Google Gemini, dipakai bersama oleh server lokal (server/server.js)
// dan fungsi serverless Vercel (api/chat.js).
import { SYSTEM_PROMPT } from "./prompt.js";

export const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
export const MAKS_PESAN = 20; // riwayat percakapan yang dikirim ke model

export async function tanyaGemini(pesan, konteks, apiKey) {
  const contents = pesan.slice(-MAKS_PESAN).map((p) => ({
    role: p.role === "assistant" ? "model" : "user",
    parts: [{ text: String(p.text).slice(0, 8000) }],
  }));
  // konteks data disisipkan di awal giliran pengguna terakhir
  const akhir = contents[contents.length - 1];
  akhir.parts.unshift({ text: `KONTEKS DATA (JSON, hasil sistem; gunakan hanya angka dari sini):\n${JSON.stringify(konteks ?? {})}\n\nPERTANYAAN:` });

  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents,
      generationConfig: { temperature: 0.3, maxOutputTokens: 4096 },
    }),
  });
  const js = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = js?.error?.message || `HTTP ${r.status}`;
    throw Object.assign(new Error(`Gemini: ${msg}`), { code: r.status === 429 ? 429 : 502 });
  }
  const teks = js?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
  if (!teks) throw Object.assign(new Error(`Gemini tidak memberi jawaban (${js?.candidates?.[0]?.finishReason || "tanpa alasan"})`), { code: 502 });
  return teks;
}
