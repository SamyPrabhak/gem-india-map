import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { bendLeaf, COLS, flippedForPage, parsePageHash, ROWS, spreadLabel } from "./leafMath.ts";

describe("magazine spread maths", () => {
  test("shows the cover alone when closed", () => assert.equal(spreadLabel(0, 16), "1 / 16"));
  test("shows pages 12 and 13 after six turns", () => assert.equal(spreadLabel(6, 16), "12–13 / 16"));
  test("shows the back cover alone at the end", () => assert.equal(spreadLabel(8, 16), "16 / 16"));
  test("jumps to page 14 by turning seven leaves", () => assert.equal(flippedForPage(14, 16), 7));
  test("jumps to page 15 by turning seven leaves", () => assert.equal(flippedForPage(15, 16), 7));
  test("reads a page from a deep link", () => assert.equal(parsePageHash("#page-14"), 14));
});

describe("magazine page bend", () => {
  test("lies flat to the right before turning", () => {
    const pos = new Float32Array((COLS + 1) * (ROWS + 1) * 3);
    bendLeaf(pos, 1.5, 2, 0, 1, 0, 0);
    assert.ok(Math.abs(pos[COLS * 3]! - 1.5) < 0.001);
  });
  test("lies flat to the left after turning", () => {
    const pos = new Float32Array((COLS + 1) * (ROWS + 1) * 3);
    bendLeaf(pos, 1.5, 2, 1, 1, 0, 0);
    assert.ok(Math.abs(pos[COLS * 3]! + 1.5) < 0.001);
  });
  test("lifts off the stack in the middle of a turn", () => {
    const pos = new Float32Array((COLS + 1) * (ROWS + 1) * 3);
    bendLeaf(pos, 1.5, 2, 0.5, 1, 0, 0);
    assert.ok(pos[COLS * 3 + 2]! > 0.5);
  });
});
