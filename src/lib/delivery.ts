export type DeliveryRules = {
  deliveryFee: number;
  localDistrict: string;
  localDeliveryFee: number;
  /** 0 turns free delivery off. */
  freeDeliveryThreshold: number;
};

export function deliveryFeeFor(rules: DeliveryRules, subtotal: number, district?: string): number {
  if (subtotal <= 0) return 0;
  if (rules.freeDeliveryThreshold > 0 && subtotal >= rules.freeDeliveryThreshold) return 0;
  if (district && rules.localDistrict && district === rules.localDistrict) {
    return rules.localDeliveryFee;
  }
  return rules.deliveryFee;
}
