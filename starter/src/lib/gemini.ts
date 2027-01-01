import { GoogleGenAI } from "@google/genai";
import { CHISA_SYSTEM_INSTRUCTION } from "./chisa-persona";

export type ChatHistoryItem = {
  role: "user" | "assistant";
  content: string;
};

type GenerateChisaReplyInput = {
  preferredName: string | null;
  history: ChatHistoryItem[];
  userMessage?: string;
  visitGreeting?: boolean;
};

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY belum dikonfigurasi di environment server.");
  }
  return new GoogleGenAI({ apiKey });
}

/**
 * Starter helper for server-side use only.
 * Call this from a protected Next.js Route Handler after verifying the
 * Supabase session and confirming that the conversation belongs to the user.
 */
export async function generateChisaReply({
  preferredName,
  history,
  userMessage,
  visitGreeting = false,
}: GenerateChisaReplyInput): Promise<string> {
  if (!visitGreeting && !userMessage?.trim()) {
    throw new Error("Pesan pengguna tidak boleh kosong.");
  }

  // Keep context bounded. Full history remains in Supabase, but only recent
  // messages are sent to Gemini on each turn.
  const recentHistory = history.slice(-14);
  const transcript = recentHistory
    .map((message) => {
      const speaker = message.role === "assistant" ? "Chisa" : "Pengguna";
      return `${speaker}: ${message.content}`;
    })
    .join("\n");

  const eventInstruction = visitGreeting
    ? [
        "EVENT: VISIT_GREETING.",
        "Pengguna baru saja membuka website pada kunjungan baru.",
        "Buat satu sapaan pembuka yang singkat, natural, dan bervariasi.",
        preferredName
          ? `Nama panggilan yang sudah dikonfirmasi: ${preferredName}. Sapa sewajarnya dan tanyakan kabar atau sambungkan konteks terakhir jika relevan.`
          : "Nama panggilan belum diketahui. Sapa dengan hangat dan tanyakan pengguna ingin dipanggil apa.",
      ].join(" ")
    : [
        `Nama panggilan terkonfirmasi: ${preferredName || "belum diketahui"}.`,
        "Balas pesan terakhir dengan natural sebagai Chisa.",
        `Pesan terbaru pengguna: ${userMessage}`,
      ].join("\n");

  const input = [
    preferredName
      ? `Preferred name pengguna: ${preferredName}`
      : "Preferred name pengguna: belum diketahui",
    transcript ? `Riwayat percakapan terbaru:\n${transcript}` : "Belum ada riwayat percakapan sebelumnya.",
    eventInstruction,
  ].join("\n\n");

  const ai = getClient();
  const interaction = await ai.interactions.create({
    model: MODEL,
    input,
    system_instruction: CHISA_SYSTEM_INSTRUCTION,
    generation_config: {
      thinking_level: "minimal",
      max_output_tokens: 550,
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error("Gemini tidak menghasilkan balasan teks.");
  }

  return text;
}
