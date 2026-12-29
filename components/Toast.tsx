"use client";
import { useEffect, useState } from "react";

export const toast = (text: string) => window.dispatchEvent(new CustomEvent("toast", { detail: text }));

export function Toast() {
  const [t, setT] = useState({ text: "", on: false });
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const show = (e: Event) => {
      setT({ text: (e as CustomEvent<string>).detail, on: true });
      clearTimeout(timer);
      timer = setTimeout(() => setT((x) => ({ ...x, on: false })), 2600);
    };
    addEventListener("toast", show);
    return () => { removeEventListener("toast", show); clearTimeout(timer); };
  }, []);
  return <div className={t.on ? "toast on" : "toast"} role="status">{t.on ? t.text : ""}</div>;
}
