import test from "node:test";
import assert from "node:assert/strict";
import { demoContent } from "../packages/content/src/defaults.ts";
import { isPortfolioContent } from "../packages/content/src/validation.ts";
test("editor imports accept a full portfolio and incomplete draft texts", () => {
  const data = structuredClone(demoContent);
  data.projects[0].title.en = "";
  assert.equal(isPortfolioContent(data), true);
});
test("malformed imports cannot replace drafts or crash public views", () => {
  for (const modify of [
    (data) => {
      data.experience[0].highlights = [null];
    },
    (data) => {
      data.profile.heroTitle = 3;
    },
    (data) => {
      data.projects[0].mediaIds = null;
    },
    (data) => {
      data.media.push({ ...data.media[0] });
    },
    (data) => {
      data.updatedAt = "not a date";
    },
  ]) {
    const data = structuredClone(demoContent);
    modify(data);
    assert.equal(isPortfolioContent(data), false);
  }
});
