import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("includes the complete beginner curriculum and durable progress memory", async () => {
  const [page, dailyContent, css, layout, packageJson, readme] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/daily-content.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
    readFile(new URL("../README.md", import.meta.url), "utf8"),
  ]);

  const lessonDefinitions = page.match(/id: "[a-z-]+",\n\s+stage:/g) ?? [];
  assert.equal(lessonDefinitions.length, 46);
  const dailyTextDefinitions = dailyContent.match(/id: "(?:zh|en)-[a-z-]+"/g) ?? [];
  assert.equal(dailyTextDefinitions.length, 16);
  assert.match(page, /const STORAGE_KEY = "sprout-type-progress-v1"/);
  assert.match(page, /schemaVersion: 1/);
  assert.match(page, /function normalizeProgress/);
  assert.match(page, /furthestCompletedIndex \+ 1/);
  assert.match(page, /id: "number-index"/);
  assert.match(page, /id: "pinyin-sentence"/);
  assert.match(page, /id: "final-expedition"/);
  assert.match(page, /window\.localStorage\.getItem/);
  assert.match(page, /window\.localStorage\.setItem/);
  assert.match(page, /window\.addEventListener\("storage"/);
  assert.match(page, /function mergeProgress/);
  assert.match(page, /const exportProgress/);
  assert.match(page, /const importProgress/);
  assert.match(page, /dailySessions: DailySession\[\]/);
  assert.match(page, /openDailyPractice/);
  assert.match(page, /dailyIsComposingRef/);
  assert.match(page, /onCompositionStart=\{onDailyCompositionStart\}/);
  assert.match(page, /onCompositionEnd=\{onDailyCompositionEnd\}/);
  assert.match(page, /if \(!dailyIsComposingRef\.current\) commitDailyInput\(rawValue\)/);
  assert.doesNotMatch(page, /event\.target\.value\.slice\(0, dailyText\.content\.length\)/);
  assert.match(page, /每日长文/);
  assert.match(page, /中文故事/);
  assert.match(page, /English Stories/);
  assert.match(page, /导出完整记录/);
  assert.match(page, /导入并合并/);
  assert.match(page, /score >= 70/);
  assert.match(page, /accuracyPoints.*\* 72/);
  assert.match(page, /mistakes: Record<string, number>/);
  assert.match(page, /新手指南/);
  assert.match(page, /成长记录/);
  assert.match(css, /\.keyboard/);
  assert.match(css, /\.daily-library/);
  assert.match(css, /\.reading-copy/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(layout, /lang="zh-CN"/);
  assert.match(packageJson, /"build": "next build"/);
  assert.doesNotMatch(packageJson, /vinext|wrangler|cloudflare/);
  assert.match(readme, /Vercel/);
});
