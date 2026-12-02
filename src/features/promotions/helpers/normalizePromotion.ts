import type { Promotion } from "../types";

const record = (value: unknown): Record<string, unknown> => value && typeof value === "object" ? value as Record<string, unknown> : {};

export const normalizePromotion = (response: unknown, duration: number): Promotion => {
  const data = record(record(response).data ?? response);
  const item = record(data.promotion ?? data);
  if (typeof item._id !== "string" || !item._id.trim()) throw new Error("The promotion response did not include a promotion ID. Check your campaigns before creating another.");
  const cost = typeof item.cost === "number" || (typeof item.cost === "string" && item.cost.trim()) ? Number(item.cost) : undefined;
  return {
    id: item._id, duration,
    cost: cost !== undefined && Number.isFinite(cost) && cost >= 0 ? cost : undefined,
    currency: typeof item.currency === "string" && item.currency.trim() ? item.currency.toUpperCase() : "NGN",
    paymentStatus: typeof item.paymentStatus === "string" ? item.paymentStatus : undefined,
    isActive: item.isActive === true,
  };
};

export const isPromotionActive = (response: unknown) => {
  const data = record(record(response).data ?? response);
  const item = record(data.promotion ?? data);
  return item.paymentStatus === "paid" && item.isActive === true;
};
