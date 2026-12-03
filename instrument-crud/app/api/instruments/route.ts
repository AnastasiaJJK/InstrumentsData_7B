import { ensureSchema } from "@/lib/db";
import { isSameOrigin, validateInstrument } from "@/lib/instrument-validation";

export async function GET() {
  try {
    const sql = await ensureSchema();
    const instruments = await sql`SELECT id, person_name, instrument_name, part_number, serial_number, photo_url, created_at FROM instruments ORDER BY created_at DESC`;
    return Response.json({ instruments });
  } catch (error) {
    console.error("GET /api/instruments:", error);
    return Response.json({ error: "No se pudo consultar la base. Verificá DATABASE_URL y la conexión con Neon." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: "Origen no permitido." }, { status: 403 });
  try {
    const instrument = validateInstrument(await request.json());
    if (typeof instrument === "string") return Response.json({ error: instrument }, { status: 400 });
    const sql = await ensureSchema();
    const [created] = await sql`INSERT INTO instruments (person_name, instrument_name, part_number, serial_number, photo_url)
      VALUES (${instrument.personName}, ${instrument.instrumentName}, ${instrument.partNumber}, ${instrument.serialNumber}, ${instrument.photoUrl})
      RETURNING id, person_name, instrument_name, part_number, serial_number, photo_url, created_at`;
    return Response.json({ instrument: created }, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") return Response.json({ error: "Ya existe un instrumento con ese número de serie." }, { status: 409 });
    console.error("POST /api/instruments:", error);
    return Response.json({ error: "No se pudo guardar el instrumento. Revisá la conexión con Neon." }, { status: 503 });
  }
}