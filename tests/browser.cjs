/* End-to-end acceptance against a disposable local database, using the real UI. */
const { chromium, expect } = require("@playwright/test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const shots = path.join(root, "submission/screenshots");
const sample = path.join(
  root,
  "samples/Class 5 Science — How Plants Make Food.pdf",
);
const base = process.env.TEST_URL;

async function run() {
  if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(base || ""))
    throw Error("Run bash scripts/test-local.sh.");
  const identity = await (await fetch(base + "/qa/identity")).json();
  assert(
    process.env.KV_BROWSER_QA && identity.session === process.env.KV_BROWSER_QA,
    "Requires isolated QA server.",
  );
  const browser = await chromium.launch(
    process.env.BROWSER_BIN
      ? { executablePath: process.env.BROWSER_BIN }
      : { channel: process.env.CHROME_CHANNEL || "chrome" },
  );
  const page = await browser.newPage({
    viewport: { width: 1440, height: 960 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(12000);
  const id = (name) => page.getByTestId(name);
  const state = async () =>
    (await page.request.get(base + "/api/state")).json();
  const snap = async (name, width = 390, height = 844) => {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: path.join(shots, name + ".png"),
      animations: "disabled",
    });
  };
  try {
    await fs.mkdir(shots, { recursive: true });
    await page.goto(base);
    await expect(id("sample")).toBeEnabled();
    assert.deepEqual((await state()).attempts, []);
    await snap("home-desktop", 1440, 960);
    await snap("home-mobile");
    await id("sample").click();
    await expect(id("mission-energy")).toBeVisible();
    await page.goto(base);
    await id("upload").setInputFiles(sample);
    await expect(page).toHaveURL(/\/learn\//);
    await expect(id("mission-energy")).toBeVisible();
    await expect(
      page.getByText("பக்கங்கள் 1–3", { exact: true }),
    ).toBeVisible();
    await snap("learn-mobile");
    await page.locator("#levels").scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(shots, "path-mobile.png") });
    const book = (await state()).lessons.find((b) => b.uploaded);
    assert.equal(book.original, "photosynthesis");
    await id("mission-energy").click();
    await expect(id("answer-input")).toBeVisible();
    await id("answer-input").fill("எனக்கு Photosynthesis புரியல");
    const turn = page.waitForResponse(
      (r) => r.url().endsWith("/api/tutor") && r.request().method() === "POST",
    );
    await id("tutor-send").click();
    const reply = await (await turn).json();
    assert(reply.grounded && reply.page >= 1 && /[஀-௿]/.test(reply.tamil));
    await expect(id("tutor-reply")).toHaveText(reply.tamil);
    await snap("lesson-mobile");
    await snap("lesson-desktop", 1440, 960);
    await id("english-start").click();
    await expect(id("english-submit")).toBeVisible();
    await id("answer-input").fill("sunlight");
    await id("english-submit").click();
    await expect
      .poll(async () => (await state()).englishAttempts.length)
      .toBe(1);
    await id("assessment-start").click();
    await id("choice-2").click();
    await id("check").click();
    await expect(id("feedback")).toContainText("0 / 1");
    assert.equal((await state()).entitlements.length, 0);
    for (const i of [0, 1, 2]) {
      await id("choice-" + i).click();
      await id("check").click();
      await expect(id("feedback")).toBeVisible();
      if (i < 2) {
        await id("next-question").click();
        if (i === 0) {
          await page.reload();
          await expect(id("choice-1")).toContainText("கார்பன்");
        }
      }
    }
    await id("reward-open").click();
    await expect(page).toHaveURL(/\/world\//);
    await expect(id("claim-greenhouse")).toBeVisible();
    await page.reload();
    await id("claim-greenhouse").click();
    await expect(id("claim-greenhouse")).toHaveCount(0);
    await id("slot-3").click();
    await expect
      .poll(async () => (await state()).entitlements[0]?.slot)
      .toBe(3);
    await id("slot-4").click();
    await expect
      .poll(async () => (await state()).entitlements[0]?.slot)
      .toBe(4);
    await page.reload();
    await expect(id("slot-4")).toBeVisible();
    const earned = (await state()).entitlements;
    assert.equal(earned.length, 1);
    assert.equal(earned[0].reward, "greenhouse");
    assert.equal(earned[0].slot, 4);
    await snap("world-mobile");
    await snap("world-desktop", 1440, 960);
    await page.goto(base + "/profile/");
    await expect(page.locator(".report-row").first()).toBeVisible();
    await snap("profile-mobile");
    await snap("profile-desktop", 1440, 960);
    await page.goto(base + "/learn/");
    await id("upload").setInputFiles({
      name: "broken.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("invalid synthetic file"),
    });
    await expect(
      page.getByRole("alert").filter({ hasText: /PDF/ }).first(),
    ).toBeVisible();
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      for (const route of [
        "",
        "learn/",
        "classroom/",
        "assess/",
        "world/",
        "profile/",
      ]) {
        await page.goto(base + "/" + route);
        await expect(page.locator("h1").first()).toBeVisible();
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          route + " overflow at " + width,
        );
      }
    }
    await page.getByRole("button", { name: "கற்றல் தரவை அழிக்க" }).click();
    await page.getByRole("button", { name: "ஆம், அழிக்கவும்" }).click();
    await expect.poll(async () => (await state()).attempts.length).toBe(0);
    const cleared = await state();
    assert.equal(cleared.englishAttempts.length, 0);
    assert.equal(cleared.entitlements.length, 0);
    assert.equal(cleared.lessons.filter((b) => b.uploaded).length, 0);
    assert.deepEqual(errors, []);
    await require("./fallbacks.cjs")(browser, base);
    console.log(
      "PASS: real upload, sample, cited Tamil turn, English evidence, retry, 3-question assessment, reload, one entitlement, choose/place/move, profile, malformed PDF, reset, 6 routes at 390px and 1440px.",
    );
  } catch (err) {
    console.error(
      "QA page",
      page.url(),
      (await page.locator("body").innerText()).slice(-1000),
    );
    console.error("QA entitlements", (await state()).entitlements);
    await fs.mkdir("work", { recursive: true });
    await page.screenshot({ path: "work/browser-failure.png" });
    throw err;
  } finally {
    await browser.close();
  }
}
run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
