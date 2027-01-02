import { z } from "zod";

export const MAX_FILES = 3;
export const MAX_DOCUMENT = 40000;
export const MAX_PHOTO = 1400000;
export const MAX_PREVIEW = 16000;
const MAX_FILE_NAME = 120;
// Every JPEG starts with the same bytes, which always become these characters in Base64.
const JPEG_START = "/9j/";

const name = z.string().trim().min(1).max(MAX_FILE_NAME);

function jpeg(limit: number) {
  return z.base64().max(limit).startsWith(JPEG_START);
}

// The browser reads each file. A document arrives as text, and a photo as a small JPEG
// without the place where it was taken.
export const attachment = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("photo"),
    name,
    content: jpeg(MAX_PHOTO),
    preview: jpeg(MAX_PREVIEW),
  }),
  z.strictObject({
    kind: z.literal("document"),
    name,
    // PostgreSQL does not store this character.
    content: z
      .string()
      .max(MAX_DOCUMENT)
      .transform((text) => text.replaceAll("\0", "").trim())
      .pipe(z.string().min(1)),
  }),
]);

export type Attachment = z.infer<typeof attachment>;
// What the conversation shows. The content stays on the server.
export type Enclosure = { kind: Attachment["kind"]; name: string; preview: string | null };
