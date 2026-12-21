import "server-only";
import { deleteObject, objectInfo, parseKey, UPLOAD_RULES, type UploadKind } from "@/lib/storage";

/** Step 2 (inside the action that uses the file): the file is ours, the right kind, really there, and within the limit. */
export async function verifyUpload(key: string, kind: UploadKind, ownerId: string) {
  const parsed = parseKey(key);
  if (!parsed || parsed.kind !== kind || parsed.ownerId !== ownerId) throw new Error("That upload doesn't belong to you.");
  const info = await objectInfo(key);
  if (!info) throw new Error("The upload didn't finish. Please try again.");
  const rules = UPLOAD_RULES[kind];
  if (info.size > rules.maxBytes || (info.type && !(rules.types as readonly string[]).includes(info.type))) {
    await deleteObject(key);
    throw new Error("That file isn't allowed.");
  }
}
