import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "./constants";
import { lkr, normalizeSriLankanMobile } from "./format";

/** Builds a wa.me link. Returns null when no usable number is configured. */
export function whatsappLink(number: string | null | undefined, message?: string): string | null {
  if (!number) return null;
  const local = normalizeSriLankanMobile(number);
  const international = local ? `94${local.slice(1)}` : number.replace(/\D/g, "");
  if (international.length < 9) return null;
  const query = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${international}${query}`;
}

type OrderSummary = {
  orderNumber: string;
  customerName: string;
  total: number;
  deliveryFee: number;
  paymentMethod: PaymentMethod;
  items: { productName: string; size: string; color: string; quantity: number; lineTotal: number }[];
};

function itemLines(order: OrderSummary): string {
  return order.items
    .map((item) => {
      const color = item.color ? `, ${item.color}` : "";
      return `• ${item.productName} (${item.size}${color}) x ${item.quantity} = ${lkr(item.lineTotal)}`;
    })
    .join("\n");
}

function totals(order: OrderSummary): string {
  return [
    `Delivery: ${order.deliveryFee === 0 ? "Free" : lkr(order.deliveryFee)}`,
    `Total: ${lkr(order.total)}`,
    `Payment: ${PAYMENT_METHOD_LABELS[order.paymentMethod]}`,
  ].join("\n");
}

export function customerOrderMessage(shopName: string, order: OrderSummary): string {
  return [
    `Hello ${shopName}, I have placed order ${order.orderNumber}.`,
    `Name: ${order.customerName}`,
    "",
    itemLines(order),
    "",
    totals(order),
  ].join("\n");
}

export function shopConfirmationMessage(shopName: string, order: OrderSummary): string {
  return [
    `Hello ${order.customerName}, this is ${shopName}.`,
    `We have received your order ${order.orderNumber}.`,
    "",
    itemLines(order),
    "",
    totals(order),
    "",
    "Please reply to confirm your order. Thank you!",
  ].join("\n");
}

export type EnquiryProduct = {
  name: string;
  url: string;
  image?: string;
  size?: string;
  color?: string;
  fabric?: string;
  sizes: string[];
  colors: string[];
  fabrics?: string[];
};

function productLines(product: EnquiryProduct): string[] {
  const picked = (chosen: string | undefined, options: string[]) =>
    chosen ?? (options.length ? `not chosen yet (available: ${options.join(", ")})` : "");
  const size = picked(product.size, product.sizes);
  const color = picked(product.color, product.colors);
  const fabric = picked(product.fabric, product.fabrics ?? []);
  return [
    `Product: ${product.name}`,
    size && `Size: ${size}`,
    color && `Colour: ${color}`,
    fabric && `Fabric: ${fabric}`,
    product.image && `Image: ${product.image}`,
    `Link: ${product.url}`,
  ].filter((line): line is string => Boolean(line));
}

export function productInquiryMessage(product: EnquiryProduct): string {
  return ["Hello, I would like to ask about this product.", "", ...productLines(product)].join("\n");
}

export function bulkOrderMessage(product: EnquiryProduct): string {
  return [
    "Hello, I would like to request a bulk order. Please share bulk pricing and availability.",
    "",
    ...productLines(product),
    "",
    "Quantity needed: ",
    "Custom requirements: ",
  ].join("\n");
}
