"use client";
import { preparePhoto } from "./photo";
import { getSupabase } from "./supabase";

/** Shrinks a photo on the phone, uploads both sizes, returns its path. */
export async function uploadPhoto(file: File): Promise<string> {
  const { full, small } = await preparePhoto(file);
  const id = crypto.randomUUID(), ext = full.type === "image/webp" ? "webp" : "jpg";
  const box = getSupabase().storage.from("store");
  const put = (name: string, b: Blob) => box.upload(name, b, { contentType: b.type, cacheControl: "31536000" });
  const r = await Promise.all([put(`${id}.${ext}`, full), put(`${id}-s.${ext}`, small)]);
  const bad = r.find((x) => x.error);
  if (bad?.error) throw new Error(`The photo didn't upload. ${bad.error.message}`);
  return `${id}.${ext}`;
}
/** Tidies up unused photos. Photos that ship with the site ("/img/…") stay. */
export async function removePhotos(paths: string[]): Promise<void> {
  const mine = paths.filter((p) => p && !p.startsWith("/")).flatMap((p) => [p, p.replace(/(\.\w+)$/, "-s$1")]);
  if (mine.length) await getSupabase().storage.from("store").remove(mine);
}
