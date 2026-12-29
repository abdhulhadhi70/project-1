import { describe, expect, it } from "vitest";
import snapshot from "@/data/snapshot.json";
import { bagLines, cleanPhone, filterProducts, newRef, orderMessage, photoUrl, rupees, shopifyCsv, totals, validCatalogue, whatsappLink } from "./shop";
import type { Catalogue } from "./types";

const { products: ps, settings } = snapshot as Catalogue;
const line = (code: string, size: string, qty: number) => ({ code, size, qty });

describe("bag", () => {
  it("drops products that are gone and lowers quantities to what is left", () => {
    const l = bagLines([line("OF101", "S", 9), line("GONE", "S", 1), line("OF105", "S", 1), line("OF102", "nope", 1)], ps);
    expect(l.map((x) => [x.code, x.qty])).toEqual([["OF101", 4]]);
  });
  it("charges delivery only under the free limit", () => {
    expect(totals(bagLines([line("OF105", "M", 1)], ps), settings)).toEqual({ items: 1299, delivery: 79, total: 1378 });
    expect(totals(bagLines([line("OF102", "M", 1)], ps), settings).delivery).toBe(0);
    expect(totals([], settings).total).toBe(0);
  });
});
describe("search", () => {
  const f = { cat: "", size: "", q: "", sort: "" };
  it("filters by size in stock, type, sale and words", () => {
    expect(filterProducts(ps, { ...f, cat: "Shirts", size: "S" }).map((p) => p.code)).toEqual(["OF101", "OF102"]);
    expect(filterProducts(ps, { ...f, cat: "Sale" }).every((p) => p.was_price)).toBe(true);
    expect(filterProducts(ps, { ...f, q: "LINEN sky" }).map((p) => p.code)).toEqual(["OF102"]);
    expect(filterProducts(ps, { ...f, q: "of108" })).toHaveLength(1);
  });
  it("sorts without changing the original list", () => {
    const before = ps.map((p) => p.code);
    expect(filterProducts(ps, { ...f, sort: "low" })[0].price).toBe(1299);
    expect(ps.map((p) => p.code)).toEqual(before);
  });
});
describe("WhatsApp", () => {
  it("writes the whole order", () => {
    const m = orderMessage("AB2CD", bagLines([line("OF105", "M", 1)], ps), settings, "https://x.y");
    for (const part of ["ref AB2CD", "OF105 Navy knit polo", "Size M, qty 1, ₹1,299", "https://x.y/product?c=OF105", "Delivery ₹79", "Total ₹1,378"]) expect(m).toContain(part);
    expect(decodeURIComponent(whatsappLink("919", m).split("?text=")[1])).toBe(m);
  });
  it("cleans typed phone numbers", () => {
    expect(cleanPhone("98765 43210")).toBe("919876543210");
    expect(cleanPhone("+91 98765-43210")).toBe("919876543210");
    expect(cleanPhone("098765 43210")).toBe("919876543210");
  });
  it("makes refs the database accepts", () => { for (let i = 0; i < 50; i++) expect(newRef()).toMatch(/^[A-Z0-9]{5}$/); });
});
it("formats rupees the Indian way", () => expect(rupees(123456)).toBe("₹1,23,456"));
it("finds the small photo", () => {
  expect(photoUrl("/img/shirt.webp", true)).toBe("/img/shirt-s.webp");
  expect(photoUrl("abc.jpg", true)).toMatch(/\/store\/abc-s\.jpg$/);
});
it("exports one Shopify row for each size, safely quoted", () => {
  const csv = shopifyCsv([{ ...ps[0], name: 'Say "hi", you' }], "https://x.y").split("\r\n");
  expect(csv).toHaveLength(5);
  expect(csv[1]).toContain('"Say ""hi"", you"');
  expect(csv[1]).toContain("https://x.y/img/overshirt.webp");
  expect(csv[2]).toContain("OF101-M");
});
it("recognises a usable saved copy", () => { expect(validCatalogue(snapshot)).toBe(true); expect(validCatalogue({})).toBe(false); });
