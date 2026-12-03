import { put } from "@vercel/blob";
import { isSameOrigin } from "@/lib/instrument-validation";

const maxFileSize = 4 * 1024 * 1024;
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: "Origen no permitido." }, { status: 403 });
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) return Response.json({ error: "Seleccioná una foto para subir." }, { status: 400 });
    if (!allowedTypes.has(file.type)) return Response.json({ error: "Formato no admitido. Usá JPG, PNG, WebP o AVIF." }, { status: 400 });
    if (file.size === 0 || file.size > maxFileSize) return Response.json({ error: "La foto debe pesar menos de 4 MB." }, { status: 413 });
    const extension = file.type.split("/")[1].replace("jpeg", "jpg");
    const blob = await put(`instruments/${crypto.randomUUID()}.${extension}`, file, { access: "public", contentType: file.type, addRandomSuffix: true });
    return Response.json({ url: blob.url }, { status: 201 });
  } catch (error) {
    console.error("POST /api/upload:", error);
    return Response.json({ error: "No se pudo subir la foto. Verificá BLOB_READ_WRITE_TOKEN." }, { status: 503 });
  }
}