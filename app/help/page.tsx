"use client";
import { rupees } from "@/lib/shop";
import { useStore } from "@/lib/store";

export default function Help() {
  const { settings: s } = useStore().cat;
  return (
    <section className="wrap tall"><title>Help, Outfitsing</title>
      <h1 style={{ marginBottom: 24 }}>Help</h1>
      <div className="prose">
        <div><h2>How to order</h2><p>{"Pick a product and your size, then tap Order on WhatsApp. The message is written for you, so just press send.\nWe reply to confirm it is in stock and send our UPI details. We pack your order once the payment arrives."}</p></div>
        <div id="delivery"><h2>Delivery and returns</h2><p>{s.free_over ? `Delivery is ${rupees(s.delivery_fee)}, or free over ${rupees(s.free_over)}.` : "Delivery is free."}{"\n"}{s.returns}</p></div>
        <div id="privacy"><h2>Privacy</h2><p>{"This website does not ask for your name, number or address, and has no tracking. Your bag is kept on your own phone. When you tap Order, we save which products, sizes and quantities you chose, with a reference number.\nWhat you send us on WhatsApp is used only to handle your order."}</p></div>
      </div>
    </section>
  );
}
