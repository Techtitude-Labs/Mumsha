import { json, requireAdmin, route } from "@/server/api";
import { AppError } from "@/server/errors";
import { MAX_IMAGE_BYTES, uploadImage } from "@/server/images";

export const POST = route(async (request) => {
  await requireAdmin();
  if (Number(request.headers.get("content-length")) > MAX_IMAGE_BYTES + 100_000) {
    throw new AppError(413, "Images must be 4 MB or smaller");
  }
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new AppError(400, "Choose an image to upload");
  return json(await uploadImage(file), 201);
});
