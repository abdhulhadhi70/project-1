export type Stock = { size: string; qty: number };
export type Product = {
  id: string; code: string; name: string; category: string; price: number; was_price: number | null;
  description: string; care: string; stock: Stock[]; photos: string[]; hidden: boolean; created_at: string;
};
export type Settings = {
  headline: string; intro: string; hero_photo: string; whatsapp: string; instagram: string;
  free_over: number; delivery_fee: number; returns: string; test_mode: boolean;
};
export type Catalogue = { products: Product[]; settings: Settings };
export type Status = "enquiry" | "paid" | "shipped" | "delivered" | "cancelled";
export type OrderItem = { code: string; name: string; size: string; qty: number; price: number; photo: string };
export type Order = { id: string; ref: string; items: OrderItem[]; total: number; status: Status; note: string; created_at: string };
export type BagLine = { code: string; size: string; qty: number };
