/**
 * Declared-geometry tests, runnable with `npm test` and no extra dependencies
 * (node:test + node:assert). Kept as plain JS so `next build`'s TypeScript pass
 * never has to resolve a test-runner's types.
 */
import assert from "node:assert/strict";
import test from "node:test";

const PAGE = {
  format: "A4",
  widthPt: 595.28,
  heightPt: 841.89,
  marginPt: 40,
  safeBottomPt: 801.89,
};
const HEADER_PT = 62;
const FOOTER_PT = 24;
const RUNNING_HEAD_PT = 36;

const items = Array.from({ length: 14 }, (_, index) => ({
  sku: `NS-${100 + index}`,
  label: `Item ${index + 1}`,
  qty: 1,
  amountCents: 1000,
  rowHeightPt: 84,
}));

const usable = (page) => Math.round((page.heightPt - page.marginPt * 2) * 100) / 100;

const rowsPerPage = (page, rowHeightPt) =>
  Math.max(1, Math.floor((usable(page) - HEADER_PT - FOOTER_PT) / rowHeightPt));

const chunk = (rows, size) => {
  const groups = [];
  for (let index = 0; index < rows.length; index += size) {
    groups.push(rows.slice(index, index + size));
  }
  return groups;
};

const plan = (lineCount, variant) => {
  const rows = items.slice(0, lineCount);
  const rowHeightPt = rows[0].rowHeightPt;
  if (variant === "before") {
    return [
      {
        page: 1,
        rows: rows.length,
        requiredHeightPt: HEADER_PT + rows.length * rowHeightPt + FOOTER_PT,
      },
    ];
  }
  return chunk(rows, rowsPerPage(PAGE, rowHeightPt)).map((group, index) => ({
    page: index + 1,
    rows: group.length,
    requiredHeightPt:
      (index === 0 ? HEADER_PT : RUNNING_HEAD_PT) + group.length * rowHeightPt + FOOTER_PT,
  }));
};

const verdict = (pages) =>
  Math.max(...pages.map((page) => page.requiredHeightPt)) <= usable(PAGE) ? "FIT" : "OVERFLOW";

test("usable A4 height is 761.89 pt", () => {
  assert.equal(usable(PAGE), 761.89);
});

test("a page holds 8 fixed-height rows", () => {
  assert.equal(rowsPerPage(PAGE, 84), 8);
});

test("12 rows on one page is OVERFLOW at 1094 pt", () => {
  const pages = plan(12, "before");
  assert.equal(pages[0].requiredHeightPt, 1094);
  assert.equal(verdict(pages), "OVERFLOW");
});

test("8 rows on one page fits at 758 pt", () => {
  const pages = plan(8, "before");
  assert.equal(pages[0].requiredHeightPt, 758);
  assert.equal(verdict(pages), "FIT");
});

test("paginating 12 rows gives 8 + 4 and fits", () => {
  const pages = plan(12, "after");
  assert.deepEqual(
    pages.map((page) => page.rows),
    [8, 4],
  );
  assert.equal(verdict(pages), "FIT");
});

test("paginating 14 rows gives 8 + 6 and fits", () => {
  const pages = plan(14, "after");
  assert.deepEqual(
    pages.map((page) => page.rows),
    [8, 6],
  );
  assert.equal(verdict(pages), "FIT");
});
