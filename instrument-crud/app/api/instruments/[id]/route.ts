import { del } from "@vercel/blob";
import { ensureSchema } from "@/lib/db";
import { isSameOrigin, validateInstrument } from "@/lib/instrument-validation";

type RouteContext = { params: Promise<{ id: string }> };
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function PUT(request: Request, context: RouteContext) {
  if (!isSameOrigin(request)) return Response.json({ error: "Origen no permitido." }, { status: 403 });
  const { id } = await context.params;
  if (!uuidPattern.test(id)) return Response.json({ error: "Identificador no válido." }, { status: 400 });
  try {
    const instrument = validateInstrument(await request.json());
    if (typeof instrument === "string") return Response.json({ error: instrument }, { status: 400 });
    const sql = await ensureSchema();
    const [existing] = await sql`SELECT photo_url FROM instruments WHERE id = ${id}`;
    if (!existing) return Response.json({ error: "No se encontró el instrumento." }, { status: 404 });
    const [updated] = await sql`UPDATE instruments SET person_name = ${instrument.personName}, instrument_name = ${instrument.instrumentName},
      part_number = ${instrument.partNumber}, serial_number = ${instrument.serialNumber}, photo_url = ${instrument.photoUrl}, updated_at = NOW()
      WHERE id = ${id} RETURNING id, person_name, instrument_name, part_number, serial_number, photo_url, created_at`;
    if (!updated) return Response.json({ error: "No se encontró el instrumento." }, { status: 404 });
    if (existing.photo_url && existing.photo_url !== updated.photo_url) {
      try { await del(existing.photo_url); }
      catch (blobError) { console.error("No se pudo borrar la foto anterior de Blob:", blobError); }
    }
    return Response.json({ instrument: updated });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") return Response.json({ error: "Ya existe un instrumento con ese número de serie." }, { status: 409 });
    console.error("PUT /api/instruments/[id]:", error);
    return Response.json({ error: "No se pudieron guardar los cambios." }, { status: 503 });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  if (!isSameOrigin(request)) return Response.json({ error: "Origen no permitido." }, { status: 403 });
  const { id } = await context.params;
  if (!uuidPattern.test(id)) return Response.json({ error: "Identificador no válido." }, { status: 400 });
  try {
    const sql = await ensureSchema();
    const [removed] = await sql`DELETE FROM instruments WHERE id = ${id} RETURNING photo_url`;
    if (!removed) return Response.json({ error: "No se encontró el instrumento." }, { status: 404 });
    if (removed.photo_url) {
      try { await del(removed.photo_url); }
      catch (blobError) { console.error("No se pudo borrar la foto de Blob:", blobError); }
    }
    return Response.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/instruments/[id]:", error);
    return Response.json({ error: "No se pudo eliminar el instrumento." }, { status: 503 });
  }
}