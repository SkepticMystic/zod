import { expect, test } from "vitest";
import * as z from "zod/v4";
import { mergeDefs } from "../util.js";

test("copies accessors without running them, and keeps descriptors", () => {
  let runs = 0;
  const sym = Symbol("s");
  const def = { type: "x", [sym]: 1 };
  Object.defineProperty(def, "lazy", { get: () => ++runs, enumerable: true, configurable: true });
  Object.defineProperty(def, "fixed", { value: 2 });
  const merged = mergeDefs(def, { checks: [] });
  expect(runs).toBe(0);
  expect(Object.getOwnPropertyDescriptors(merged)).toEqual({
    ...Object.getOwnPropertyDescriptors(def),
    checks: { value: [], writable: true, enumerable: true, configurable: true },
  });
  expect(mergeDefs(def)).not.toBe(def);
  expect(mergeDefs({ a: 1 }, { b: 2 }, { b: 3, c: 4 })).toEqual({ a: 1, b: 3, c: 4 });
});

test("a replaced accessor is never run, and its key keeps its place", () => {
  const def = {
    a: 1,
    get shape() {
      return expect.unreachable();
    },
    z: 3,
  };
  expect(Object.entries(mergeDefs(def, { shape: 2, last: 4 }))).toEqual([
    ["a", 1],
    ["shape", 2],
    ["z", 3],
    ["last", 4],
  ]);
});

test("a frozen def can still be replaced, and `__proto__` stays an own key", () => {
  const def = Object.freeze(JSON.parse('{"type":"string","checks":[],"__proto__":{"polluted":true}}'));
  const merged = mergeDefs(def, { checks: [1] });
  expect(merged.checks).toEqual([1]);
  expect(merged.polluted).toBe(undefined);
  expect(Object.keys(merged)).toEqual(["type", "checks", "__proto__"]);
  expect(new z.ZodString(Object.freeze({ type: "string", checks: [] }) as any).min(2).safeParse("a").success).toBe(
    false
  );
});

test("deriving an object schema does not resolve its getters", () => {
  let runs = 0;
  const base = z.object({
    a: z.string(),
    get b() {
      runs++;
      return z.number();
    },
  });
  const all = [
    base.refine(() => true),
    base.strict(),
    base.extend({ c: z.string() }),
    base.omit({ a: true }),
    base.partial(),
    base.merge(z.object({ c: z.string() }).strict()),
  ];
  expect(runs).toBe(0);
  expect(all.map((s) => s.safeParse({ b: 1 }).success)).toEqual([false, false, false, true, true, false]);
});
