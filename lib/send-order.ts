"use client";
import { newRef, orderMessage, whatsappLink, type Line } from "./shop";
import { saveEnquiry } from "./store";
import type { Settings } from "./types";

export const SENT = "of-sent";
/** Saves the order for the portal and opens WhatsApp with it written out. */
export function sendOrder(lines: Line[], s: Settings) {
  const ref = newRef();
  const link = whatsappLink(s.whatsapp, orderMessage(ref, lines, s, location.origin));
  saveEnquiry(ref, lines.map(({ code, size, qty }) => ({ code, size, qty })));
  try { sessionStorage.setItem(SENT, JSON.stringify({ ref, link })); } catch { /* private window */ }
  // Leave a useful page behind for when the customer comes back.
  history.pushState(null, "", "/sent");
  location.href = link;
}
