"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";

export function Footer() {
  const path = usePathname();
  const { settings: s } = useStore().cat;
  if (path.startsWith("/portal") || path.startsWith("/reset-password")) return null;
  return (
    <footer>
      <div className="wrap">
        <div><b>Outfitsing</b><p>Men&apos;s clothing and watches, sold direct.</p></div>
        <div><b>Help</b><br /><Link href="/help">How to order</Link><br /><Link href="/help#delivery">Delivery and returns</Link><br /><Link href="/help#privacy">Privacy</Link></div>
        <div>
          <b>{s.whatsapp || s.instagram ? "Contact" : "Shop"}</b><br />
          {s.whatsapp && <><a href={`https://wa.me/${s.whatsapp}`}>WhatsApp</a><br /></>}
          {s.instagram && <><a href={`https://www.instagram.com/${s.instagram}`}>Instagram</a><br /></>}
          <Link href="/shop">All products</Link>
        </div>
      </div>
    </footer>
  );
}
