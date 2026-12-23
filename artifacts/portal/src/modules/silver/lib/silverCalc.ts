/* Silver uses the gold helpers, with silver purity labels (999, 925…) and its own rate per gram. */
export * from "@/modules/gold/lib/goldCalc";
export const purityLabel = (p: number) => (Number.isInteger(p) ? String(p) : p.toFixed(1));
/** Sample silver rate per gram of fine silver (frontend only); scaled by purity. */
export const SILVER_RATE = { buy: 95, sell: 97 };
