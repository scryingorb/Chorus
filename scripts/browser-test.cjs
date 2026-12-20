// Use an isolated, freshly seeded instance. This test creates demo content.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const path = require("node:path");

async function run() {
  const browser = await chromium.launch({ channel: "chrome" });
  const problems = [];
  async function account(email) {
    const page = await browser.newPage({ viewport: { width: 1400, height: 952 }, reducedMotion: "reduce" });
    page.setDefaultTimeout(10000);
    page.on("pageerror", error => problems.push(error.message));
    page.on("response", r => { if (r.status() >= 500) problems.push(r.status() + " " + r.url()); });
    await page.goto("http://127.0.0.1:5173");
    if (email) {
      await page.getByLabel("Email", { exact: true }).fill(email);
      await page.getByLabel("Password", { exact: true }).fill("chorus123");
      await page.getByRole("button", { name: "Sign in" }).click();
    } else await page.getByText("Try the demo account").click();
    await page.locator("article").first().waitFor();
    return page;
  }
  try {
    const alex = await account();
    const first = alex.locator("article").first();
    assert.match(await first.innerText(), /Big Sur/);
    assert.equal(await alex.locator("article").count(), 9);
    await alex.getByRole("button", { name: "Following", exact: true }).first().click();
    await alex.waitForFunction(() => document.querySelectorAll("article").length === 5);
    await alex.getByText("For you", { exact: true }).click();
    await alex.waitForFunction(() => document.querySelectorAll("article").length === 9);
    const recordStory = alex.locator("article").filter({ hasText: "record shop" });
    await recordStory.evaluate(node => node.scrollIntoView({ block: "center" }));
    const position = await alex.evaluate(() => scrollY);
    assert.ok(position > 0);
    await recordStory.locator(".threadLink").click();
    await alex.locator(".lead .copy").filter({ hasText: "record shop" }).waitFor();
    await alex.getByLabel("Back", { exact: true }).click();
    await alex.waitForFunction(y => Math.abs(scrollY - y) <= 1, position);
    await first.getByLabel("Enlarge photo").click();
    await alex.locator(".largePhoto").waitFor();
    await alex.keyboard.press("Escape");
    await alex.locator(".largePhoto").waitFor({ state: "detached" });
    await first.getByLabel("Repost", { exact: true }).click();
    await first.getByLabel("Undo repost").waitFor();
    await alex.locator('.left [aria-label="Profile"]').click();
    await alex.locator(".profileHeader").waitFor();
    await alex.locator(".profileHeader .tabs").getByText("Media").click();
    const shared = alex.locator("article").filter({ hasText: "Big Sur" });
    await shared.getByLabel("Undo repost").click();
    await shared.waitFor({ state: "detached" });
    await alex.locator('.left [aria-label="Home"]').click();
    await alex.locator(".homeHead").waitFor();
    await first.getByRole("button", { name: "Like", exact: true }).or(first.getByRole("button", { name: "Unlike" })).click();
    await first.getByRole("button", { name: "Like", exact: true }).waitFor();
    await first.getByRole("button", { name: "Bookmark" }).click();
    await first.getByRole("button", { name: "Remove bookmark" }).waitFor();
    await alex.locator('.left [aria-label="Bookmarks"]').click();
    await alex.getByText(/Took the long way/).first().waitFor();
    await alex.reload();
    await alex.locator("article").filter({ hasText: "Big Sur" }).waitFor();
    console.log("Sign-in, feeds, reactions and saved posts passed.");

    await alex.locator(".side .mixItem").filter({ hasText: "record shop" }).click();
    await alex.getByText("I did. Worth it.", { exact: true }).waitFor();
    assert.equal(await alex.locator(".reply").count(), 4);
    await alex.getByLabel("Your reply").fill("Jazz records?");
    assert.equal(await alex.getByLabel("Your reply").inputValue(), "Jazz records?");
    await alex.getByLabel("Back", { exact: true }).click();
    await alex.locator("article").filter({ hasText: "Big Sur" }).locator(".threadLink").click();
    await alex.locator(".lead .copy").filter({ hasText: "Big Sur" }).waitFor();
    assert.equal(await alex.getByLabel("Your reply").inputValue(), "");
    await alex.locator(".side .mixItem").filter({ hasText: "record shop" }).click();
    await alex.locator(".lead .copy").filter({ hasText: "record shop" }).waitFor();
    assert.equal(await alex.getByLabel("Your reply").inputValue(), "Jazz records?");
    await alex.getByLabel("Send reply").click();
    await alex.getByText("Jazz records?", { exact: true }).waitFor();
    await alex.reload();
    await alex.getByText("Jazz records?", { exact: true }).waitFor();
    console.log("Long threads, per-thread drafts and durable replies passed.");

    const amara = await account("amara@chorus.local");
    const post = amara.locator("article").filter({ hasText: "First day with a working build" });
    await post.locator(".threadLink").click();
    for (const line of ["Another reply by Amara", "The exact second reply"]) {
      await amara.getByLabel("Your reply").fill(line);
      await amara.getByLabel("Send reply").click();
      await amara.getByText(line, { exact: true }).waitFor();
    }
    await alex.locator('.left [aria-label="Notifications"]').click();
    await alex.locator(".note").filter({ hasText: "Another reply by Amara" }).click();
    const selected = alex.locator(".reply[aria-current]");
    assert.match(await selected.innerText(), /Another reply by Amara/);
    await alex.reload();
    assert.match(await selected.innerText(), /Another reply by Amara/);
    console.log("Two users and exact notification target after reload passed.");

    await alex.locator('.left [aria-label="Home"]').click();
    await alex.setViewportSize({ width: 390, height: 770 });
    await alex.locator(".mobile .newMobile").click();
    await alex.getByLabel("Post text").fill("A photo from the browser test");
    await alex.locator("#files").setInputFiles(path.resolve("server/uploads/avatar-lena.jpg"));
    await alex.locator(".preview img").waitFor();
    await alex.getByLabel("Close", { exact: true }).click();
    await alex.locator(".mobile .newMobile").click();
    assert.equal(await alex.getByLabel("Post text").inputValue(), "A photo from the browser test");
    await alex.locator("#submitPost").click();
    await alex.locator("article").filter({ hasText: "A photo from the browser test" }).waitFor();
    await alex.reload();
    await first.locator(".openPhoto img").waitFor();
    assert.match(await first.innerText(), /A photo from the browser test/);
    await first.getByLabel("Post options").click();
    await alex.getByRole("button", { name: "Delete post" }).click();
    await alex.getByRole("button", { name: "Delete", exact: true }).click();
    await alex.locator("article").filter({ hasText: "A photo from the browser test" }).waitFor({ state: "detached" });
    console.log("Mobile composition, file upload, draft restore, reload and deletion passed.");

    await alex.locator(".mobile [aria-label=Messages]").click();
    await alex.locator(".inbox").filter({ hasText: "Amara Brooks" }).click();
    const recipient = alex.locator(".pageHead .identity strong");
    assert.equal(await recipient.innerText(), "Amara Brooks");
    assert.ok(await recipient.evaluate(node => node.scrollWidth <= node.clientWidth));
    await alex.getByLabel("Message", { exact: true }).fill("Private test message");
    await alex.getByLabel("Send message").click();
    await alex.getByText("Private test message").waitFor();
    await amara.locator('.left [aria-label="Messages"]').click();
    await amara.locator(".inbox").filter({ hasText: "Private test message" }).click();
    await amara.locator(".line").filter({ hasText: "Private test message" }).waitFor();
    await alex.getByLabel("Back", { exact: true }).click();
    await alex.locator(".mobile [aria-label=Home]").click();
    await alex.locator(".mobileTop .avatarBtn").click();
    await alex.locator(".pageHead").getByLabel("Use dark mode").click();
    await alex.locator("body.dark .profileHeader").waitFor();
    await alex.reload();
    await alex.locator("body.dark .profileHeader").waitFor();
    await alex.getByLabel("Sign out").click();
    await alex.getByText("Try the demo account").waitFor();
    console.log("Messaging, theme, profile and logout passed.");

    await alex.getByText("Create an account").click();
    await alex.getByLabel("Display name").fill("River Diaz");
    await alex.getByLabel("Username").fill("riverdiaz");
    await alex.getByLabel("Email").fill("river@chorus.local");
    await alex.getByLabel("Password").fill("river-test-only");
    await alex.getByRole("button", { name: "Create account" }).click();
    await alex.locator(".mobile [aria-label=Explore]").click();
    const search = alex.locator(".explore input");
    await search.fill("@lenaortiz");
    await search.press("Enter");
    await alex.waitForURL(/explore\?q=%40lenaortiz/);
    await alex.locator(".explore").getByRole("button", { name: "Follow Lena Ortiz", exact: true }).click();
    await alex.locator(".explore").getByRole("button", { name: "Unfollow Lena Ortiz" }).waitFor();
    await alex.locator(".mobile [aria-label=Home]").click();
    await alex.locator(".tabs").getByText("Following").click();
    await alex.waitForFunction(() => document.querySelectorAll("article").length === 2);
    await alex.locator(".mobileTop .avatarBtn").click();
    await alex.getByText("Edit profile").click();
    await alex.getByLabel("Bio").fill("Interested in local photography.");
    await alex.getByRole("button", { name: "Save changes" }).click();
    await alex.locator(".profileContent p").filter({ hasText: "local photography" }).waitFor();
    await alex.reload();
    await alex.locator(".profileContent p").filter({ hasText: "local photography" }).waitFor();
    assert.deepEqual(problems, []);
    console.log("Registration, search, following, profile editing and browser errors checked.");
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
