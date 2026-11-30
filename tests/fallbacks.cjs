const { expect } = require("@playwright/test");
const { execFileSync } = require("node:child_process");

/** Only capability flags and the permission-denied branch are simulated here. */
module.exports = async function verifyFallbacks(browser, base) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  try {
    const page = await ctx.newPage();
    let recognizer = false;
    await page.route("**/api/health", (route) =>
      route.fulfill({
        json: {
          stt: { ready: recognizer },
          model: { ready: false, enabled: false },
          tts: { ready: false, languages: [] },
        },
      }),
    );
    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = async () => {
        throw new DOMException("Test permission denial", "NotAllowedError");
      };
    });
    await page.goto(base + "/classroom/");
    const audio = page.getByRole("button", { name: "மாதிரிப் பாட ஒலி" });
    await expect(audio).toBeVisible();
    let played = page.waitForResponse(
      (r) => r.url().includes("/narration/") && r.status() === 200,
    );
    await audio.click();
    await played;
    await page.locator(".mic").click();
    await expect(page.locator(".notice[role=alert]")).toContainText(
      "உள்ளூர் குரல் அறிதல் கிடைக்கவில்லை",
    );
    recognizer = true;
    await page.reload();
    await page.locator(".mic").click();
    await expect(page.locator(".notice[role=alert]")).toContainText("அனுமதி");
    await page.getByTestId("answer-input").fill("எளிதாக விளக்கு");
    await page.getByTestId("tutor-send").click();
    await expect(page.getByTestId("tutor-reply")).toContainText("ஜன்னல்");
    await page.goto(base + "/learn/");
    const blank = execFileSync(".venv/bin/python", [
      "-c",
      "import sys; from tests.fixtures.generate import fixture; sys.stdout.buffer.write(fixture(2,(1,2)))",
    ]);
    await page
      .getByTestId("upload")
      .setInputFiles({
        name: "scanned.pdf",
        mimeType: "application/pdf",
        buffer: blank,
      });
    await expect(page.locator(".notice[role=alert]")).toContainText("ஸ்கேன்");
    await page
      .getByTestId("upload")
      .setInputFiles("tests/fixtures/21-pages.pdf");
    await expect(page.getByText("பக்கங்கள் 21–21")).toBeVisible();
    await expect(page.getByText(/உரை இல்லாத பக்கங்கள்.*5/)).toBeVisible();
    await page.getByTestId("mission-p21-1").click();
    await expect(page.getByTestId("tutor-reply")).toContainText(
      "Fixture page 21",
    );
    await page.getByTestId("answer-input").fill("explain this");
    await page.getByTestId("tutor-send").click();
    await expect(page.getByTestId("tutor-reply")).toContainText(
      "Fixture page 21",
    );
    await expect(page.getByTestId("english-start")).toHaveCount(0);
    await page.goto(base);
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toHaveAttribute("href", "#main");
    console.log(
      "PASS: mocked missing local engines and denied permission, real bundled audio file, typed recovery, scanned PDF rejection, 21-page upload, blank-page notice, page-scoped source, keyboard skip link.",
    );
  } finally {
    await ctx.close();
  }
};
