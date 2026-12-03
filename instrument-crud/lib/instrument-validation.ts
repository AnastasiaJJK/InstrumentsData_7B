export type InstrumentInput = { personName: string; instrumentName: string; partNumber: string; serialNumber: string; photoUrl: string | null };

export function validateInstrument(value: unknown): InstrumentInput | string {
  if (!value || typeof value !== "object") return "Los datos enviados no son válidos.";
  const body = value as Record<string, unknown>;
  const fields = [["personName", "Persona responsable", 160], ["instrumentName", "Nombre del instrumento", 160], ["partNumber", "Número de parte", 100], ["serialNumber", "Número de serie", 100]] as const;
  for (const [key, label, maxLength] of fields) {
    if (typeof body[key] !== "string" || !body[key].trim()) return `${label} es obligatorio.`;
    if ((body[key] as string).trim().length > maxLength) return `${label} supera el máximo de ${maxLength} caracteres.`;
  }

  let photoUrl: string | null = null;
  if (body.photoUrl !== null && body.photoUrl !== undefined && body.photoUrl !== "") {
    if (typeof body.photoUrl !== "string") return "La foto indicada no es válida.";
    try {
      const parsed = new URL(body.photoUrl);
      if (parsed.protocol !== "https:" || !parsed.hostname.endsWith(".public.blob.vercel-storage.com")) return "La foto debe estar alojada en Vercel Blob.";
      photoUrl = parsed.toString();
    } catch { return "La URL de la foto no es válida."; }
  }
  return { personName: (body.personName as string).trim(), instrumentName: (body.instrumentName as string).trim(), partNumber: (body.partNumber as string).trim(), serialNumber: (body.serialNumber as string).trim(), photoUrl };
}

export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try { return new URL(origin).host === new URL(request.url).host; }
  catch { return false; }
}