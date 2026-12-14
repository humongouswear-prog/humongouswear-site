export type OrderItemRecord = { productName: string; colorName: string; size: string; unitPrice: number; qty: number };

export type OrderRecord = {
  id: string;
  publicId: string;
  number: number;
  status: "new" | "confirmed" | "out_for_delivery" | "delivered" | "cancelled";
  paymentMethod: "cod" | "cliq";
  paymentStatus: "unpaid" | "awaiting_verification" | "paid";
  cliqReference: string | null;
  customerName: string;
  phone: string;
  email: string | null;
  governorate: string;
  area: string;
  address: string;
  notes: string | null;
  subtotal: number;
  deliveryFee: number;
  total: number;
  locale: "en" | "ar";
  createdAt: string;
  items: OrderItemRecord[];
};

export type PlacedOrder = { id: string; publicId: string; number: number };

export type PlaceOrderPayload = {
  locale: "en" | "ar";
  name: string;
  phone: string;
  email: string;
  governorate: string;
  area: string;
  address: string;
  notes: string;
  payment: "cod" | "cliq";
  cliqReference: string;
  cliqProofUrl?: string;
  lines: { variantId: string; qty: number }[];
};

export class OutOfStockError extends Error {
  constructor(public readonly sku: string) {
    super(`OUT_OF_STOCK:${sku}`);
  }
}

export const orderLabel = (n: number) => `HUM-${n}`;
