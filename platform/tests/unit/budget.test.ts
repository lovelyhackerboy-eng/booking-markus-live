// Budget maths of a campaign (ui/core/budget.js): one price rule, missing numbers are counted, never turned into 0.
import { describe, expect, it } from "vitest";
// @ts-expect-error plain browser module, no types
import { budgetOf, priceOf, sumKnown } from "../../ui/core/budget.js";

const pick = (amount: number | null, views: number | null = 1000, approved = false) => ({ amount, source: amount == null ? null : "rate", views, approved });
const M = 1_000_000;

describe("price of a creator in a campaign", () => {
  it("closed → quoted → rate card; the first two are not sent yet and may be missing entirely", () => {
    const rate = { amount: 10 * M };
    expect(priceOf({ closedAmount: 7 * M, quotedAmount: 8 * M }, rate)).toEqual({ amount: 7 * M, source: "closed" });
    expect(priceOf({ closedAmount: null, quotedAmount: 8 * M }, rate)).toEqual({ amount: 8 * M, source: "quoted" });
    expect(priceOf({ id: "x", stage: "none" }, rate)).toEqual({ amount: 10 * M, source: "rate" });
    expect(priceOf(null, rate)).toEqual({ amount: 10 * M, source: "rate" });
  });
  it("0 is a real price (free of charge), nothing at all is unknown", () => {
    expect(priceOf({ closedAmount: 0, quotedAmount: 8 * M }, null)).toEqual({ amount: 0, source: "closed" });
    for (const [e, r] of [[null, null], [{}, { amount: null }], [undefined, undefined]]) expect(priceOf(e, r)).toEqual({ amount: null, source: null });
  });
  it("sumKnown: all missing → null, not 0", () => {
    expect(sumKnown([null, undefined])).toEqual({ sum: null, missing: 2 });
    expect(sumKnown([0, null, 5])).toEqual({ sum: 5, missing: 1 });
    expect(sumKnown([0])).toEqual({ sum: 0, missing: 0 });
  });
});

describe("campaign budget", () => {
  it("under: what is left, and who has no price is counted apart", () => {
    const b = budgetOf([pick(30 * M, 1000, true), pick(20 * M), pick(null), pick(null), pick(null)], 100 * M);
    expect(b).toMatchObject({ state: "under", total: 50 * M, approved: 30 * M, left: 50 * M, pct: 50, missing: 3, n: 5 });
  });
  it("over by one đồng is over; exactly equal is not", () => {
    expect(budgetOf([pick(60 * M), pick(40 * M + 1)], 100 * M)).toMatchObject({ state: "over", left: -1 });
    expect(budgetOf([pick(60 * M), pick(40 * M)], 100 * M)).toMatchObject({ state: "exact", left: 0, pct: 100 });
  });
  it("no budget (null, undefined or 0): the total is still known, nothing is 'over'", () => {
    for (const none of [null, undefined, 0]) expect(budgetOf([pick(30 * M)], none)).toMatchObject({ state: "none", total: 30 * M, budget: null, left: null, pct: null });
  });
  it("nobody chosen, or nobody has a price: no invented 0", () => {
    expect(budgetOf([], 100 * M)).toMatchObject({ state: "empty", total: null, cpv: null });
    expect(budgetOf([pick(null), pick(null)], 100 * M)).toMatchObject({ state: "unknown", total: null, left: null, missing: 2 });
  });
  it("CPV uses only creators with both price and views; 0 views → no CPV", () => {
    expect(budgetOf([pick(10 * M, 100_000), pick(50 * M, null), pick(null, 900_000)], null)).toMatchObject({ cpv: 100, cpvN: 1 });
    expect(budgetOf([pick(10 * M, 0)], null)).toMatchObject({ cpv: null, cpvN: 0, total: 10 * M });
    expect(budgetOf([pick(10 * M, 0), pick(10 * M, 200_000)], null).cpv).toBe(100);
    expect(budgetOf([pick(10 * M, null)], null).cpv).toBeNull();
  });
  it("tells which kind of price the total is made of", () => {
    const src = (amount: number, source: string) => ({ amount, source, views: null, approved: true });
    expect(budgetOf([src(1, "closed"), src(1, "rate"), src(1, "rate"), pick(null)], null).sources).toEqual({ closed: 1, rate: 2 });
  });
});
