import { getSessionAdult } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const adult = await getSessionAdult();
  if (!adult) return Response.json({ error: "Parent sign-in required" }, { status: 401 });
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    return Response.json({ error: "Browser dictation is used when no transcription key is configured." }, { status: 501 });
  }
  try {
    const incoming = await request.formData();
    const audio = incoming.get("audio");
    if (!(audio instanceof File)) return Response.json({ error: "No audio file received" }, { status: 400 });
    const outgoing = new FormData();
    outgoing.append("file", audio, audio.name || "speech.webm");
    outgoing.append("model", process.env.OPENAI_TRANSCRIBE_MODEL ?? "whisper-1");
    outgoing.append("language", "en");
    const base = (process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/$/, "");
    const response = await fetch(`${base}/audio/transcriptions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}` },
      body: outgoing,
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) return Response.json({ error: "Transcription service unavailable" }, { status: 502 });
    const data = (await response.json()) as { text?: string };
    return Response.json({ text: data.text?.trim() ?? "" });
  } catch {
    return Response.json({ error: "Could not understand the recording" }, { status: 500 });
  }
}
