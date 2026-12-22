import { describe, it, expect } from "vitest";
import { readRecords } from "../src/logic.js";

const refused = (status) => Object.assign(new Error("refused"), { status });
const ids = Array.from({ length: 200 }, (_, i) => `e${i}`);
const mark = (id) => ({ id: `r-${id}`, event_id: id });

describe("readRecords", () => {
  it("asks once while everything fits", async () => {
    const all = ids.map(mark);
    expect(await readRecords(async () => all, ids, () => { throw new Error("not asked"); })).toBe(all);
  });

  it("reads the marks of every session once, in slices D1 takes, halving one that is too large", async () => {
    const sizes = [];
    const rows = await readRecords(async () => { throw refused(413); }, ids, async (some) => {
      sizes.push(some.length);
      if (some.length > 50) throw refused(413);
      return some.map(mark);
    });
    expect(rows).toEqual(ids.map(mark));
    expect(sizes).toEqual([90, 45, 45, 45, 45, 20]);
  });

  it("reports any other failure, from either read", async () => {
    await expect(readRecords(async () => { throw refused(503); }, ids, async () => [])).rejects.toMatchObject({ status: 503 });
    await expect(readRecords(async () => { throw refused(413); }, ids, async () => { throw refused(500); })).rejects.toMatchObject({ status: 500 });
  });
});
