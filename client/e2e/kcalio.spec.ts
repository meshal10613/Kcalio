import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

const API_URL = process.env.E2E_API_URL ?? "http://localhost:5000";
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "e2e-admin@kcalio.local";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "E2eAdminPass123!";
const USER_EMAIL = process.env.E2E_USER_EMAIL ?? "e2e-user@kcalio.local";
const USER_PASSWORD = process.env.E2E_USER_PASSWORD ?? "E2eUserPass123!";

const FIXTURE_PNG = path.resolve(__dirname, "fixtures", "test-food.png");

async function loginThroughUi(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.locator("#login-email").fill(email);
  await page.locator("#login-password").fill(password);
  await page.getByRole("button", { name: /^Sign In$/i }).click();

  // If 3 active sessions exist from a prior interrupted run, confirm replacing them
  const replaceBtn = page.getByRole("button", { name: /Continue|Replace/i });
  const navigated = await page
    .waitForURL((url) => url.pathname.startsWith("/dashboard"), { timeout: 8_000 })
    .then(() => true)
    .catch(() => false);

  if (!navigated && (await replaceBtn.isVisible().catch(() => false))) {
    await replaceBtn.click();
    await page.waitForURL((url) => url.pathname.startsWith("/dashboard"), {
      timeout: 15_000,
    });
  } else if (!navigated) {
    await page.waitForURL((url) => url.pathname.startsWith("/dashboard"), {
      timeout: 15_000,
    });
  }
}

test.describe("Kcalio End-to-End Flows", () => {
  test("1. User requests a food -> admin is notified -> approves with image -> user is notified -> logs it in the correct slot", async ({
    browser,
  }) => {
    const uniqueName = `E2E Kacchi ${Date.now()}`;
    const userContext = await browser.newContext();
    const adminContext = await browser.newContext();

    try {
      const userPage = await userContext.newPage();
      await loginThroughUi(userPage, USER_EMAIL, USER_PASSWORD);

      // User opens Log Meal modal -> Request Food tab
      await userPage.getByRole("button", { name: /Log Meal/i }).click();
      await userPage.getByRole("tab", { name: /Request Food/i }).click();

      await userPage.locator("#req-food-name").fill(uniqueName);
      await userPage.locator("#req-category").fill("Grains & Rice");
      await userPage.locator("#req-kcal").fill("215");
      await userPage.locator("#req-note").fill("E2E automated food request");
      await userPage.getByRole("button", { name: /Submit Request/i }).click();

      await expect(userPage.getByText(uniqueName, { exact: true })).toBeVisible();
      await expect(userPage.getByText("PENDING").first()).toBeVisible();

      // Admin logs in and sees notification
      const adminPage = await adminContext.newPage();
      await loginThroughUi(adminPage, ADMIN_EMAIL, ADMIN_PASSWORD);

      const adminBell = adminPage.getByRole("button", {
        name: /Notifications \([1-9]\d* unread\)/i,
      });
      await expect(adminBell).toBeVisible();
      await adminBell.click();
      await expect(adminPage.getByText(new RegExp(uniqueName, "i")).first()).toBeVisible();
      await adminPage.keyboard.press("Escape");

      // Admin goes to /dashboard/admin -> Food Requests -> Approve with image
      await adminPage.goto("/dashboard/admin");
      const foodRequestsTab = adminPage.getByRole("tab", { name: /Food Requests/i });
      await expect(async () => {
        await foodRequestsTab.click();
        await expect(foodRequestsTab).toHaveAttribute("aria-selected", "true", {
          timeout: 1_500,
        });
      }).toPass({ timeout: 15_000 });

      const requestCard = adminPage
        .locator("div.rounded-xl")
        .filter({ hasText: uniqueName })
        .filter({ has: adminPage.getByRole("button", { name: /^Approve$/i }) })
        .first();
      await requestCard.getByRole("button", { name: /^Approve$/i }).click();

      await adminPage.locator("#approve-image").setInputFiles(FIXTURE_PNG);
      await adminPage.getByRole("button", { name: /Approve & Publish/i }).click();
      await expect(
        adminPage.getByText(new RegExp(`Approved and published "${uniqueName}"`, "i"))
      ).toBeVisible();

      // User is notified of approval and logs the food in the LUNCH slot
      await userPage.reload();
      const userBell = userPage.getByRole("button", {
        name: /Notifications \([1-9]\d* unread\)/i,
      });
      await expect(userBell).toBeVisible();
      await userBell.click();
      await expect(userPage.getByText(new RegExp(uniqueName, "i")).first()).toBeVisible();

      // Close notification dropdown by pressing Escape, then log in Lunch slot
      await userPage.keyboard.press("Escape");
      const lunchSlot = userPage
        .locator("div.rounded-xl")
        .filter({ hasText: /12:00-15:00/i })
        .filter({ hasText: /Lunch/i })
        .filter({ hasNotText: /00:00-03:00/i })
        .filter({ has: userPage.getByRole("button", { name: /^Add$/i }) })
        .first();
      await expect(lunchSlot).toBeVisible({ timeout: 15_000 });
      await lunchSlot.getByRole("button", { name: /^Add$/i }).click();

      await userPage.locator("#food-search").fill(uniqueName);
      await userPage.getByRole("button", { name: new RegExp(uniqueName, "i") }).first().click();
      await userPage.getByRole("button", { name: /Add Meal/i }).click();

      await expect(lunchSlot.getByText(uniqueName).first()).toBeVisible();
    } finally {
      await userContext.request.post(`${API_URL}/api/v1/auth/logout`).catch(() => undefined);
      await adminContext.request.post(`${API_URL}/api/v1/auth/logout`).catch(() => undefined);
      await userContext.close();
      await adminContext.close();
    }
  });

  test("2. Rejection shows the reason", async ({ browser }) => {
    const rejectedName = `E2E Rejected ${Date.now()}`;
    const rejectionReason = "Missing verified nutrition label for E2E";
    const userContext = await browser.newContext();
    const adminContext = await browser.newContext();

    try {
      const userPage = await userContext.newPage();
      await loginThroughUi(userPage, USER_EMAIL, USER_PASSWORD);

      await userPage.getByRole("button", { name: /Log Meal/i }).click();
      await userPage.getByRole("tab", { name: /Request Food/i }).click();
      await userPage.locator("#req-food-name").fill(rejectedName);
      await userPage.locator("#req-kcal").fill("150");
      await userPage.getByRole("button", { name: /Submit Request/i }).click();
      await expect(userPage.getByText(rejectedName, { exact: true })).toBeVisible();
      await expect(userPage.getByText("PENDING").first()).toBeVisible();

      const adminPage = await adminContext.newPage();
      await loginThroughUi(adminPage, ADMIN_EMAIL, ADMIN_PASSWORD);
      await adminPage.goto("/dashboard/admin");
      const foodRequestsTab = adminPage.getByRole("tab", { name: /Food Requests/i });
      await expect(async () => {
        await foodRequestsTab.click();
        await expect(foodRequestsTab).toHaveAttribute("aria-selected", "true", {
          timeout: 1_500,
        });
      }).toPass({ timeout: 15_000 });

      const reqRow = adminPage
        .locator("div.rounded-xl")
        .filter({ hasText: rejectedName })
        .filter({ has: adminPage.getByRole("button", { name: /^Reject$/i }) })
        .first();
      await reqRow.getByRole("button", { name: /^Reject$/i }).click();

      await adminPage.locator("#reject-reason").fill(rejectionReason);
      await adminPage.getByRole("button", { name: /Reject Request/i }).click();
      await expect(
        adminPage.getByText(new RegExp(`Rejected "${rejectedName}"`, "i"))
      ).toBeVisible();

      // User checks My Requests tab and sees the rejection reason
      await userPage.reload();
      await expect(async () => {
        if (
          !(await userPage
            .getByRole("tab", { name: /My Requests/i })
            .isVisible()
            .catch(() => false))
        ) {
          await userPage.getByRole("button", { name: /Log Meal/i }).click();
        }
        await expect(
          userPage.getByRole("tab", { name: /My Requests/i })
        ).toBeVisible({ timeout: 1_500 });
      }).toPass({ timeout: 15_000 });
      await userPage.getByRole("tab", { name: /My Requests/i }).click();
      await expect(userPage.getByText(rejectedName, { exact: true })).toBeVisible();
      await expect(userPage.getByText(new RegExp(`Reason: ${rejectionReason}`, "i"))).toBeVisible();
    } finally {
      await userContext.request.post(`${API_URL}/api/v1/auth/logout`).catch(() => undefined);
      await adminContext.request.post(`${API_URL}/api/v1/auth/logout`).catch(() => undefined);
      await userContext.close();
      await adminContext.close();
    }
  });

  test("3. A normal user cannot reach admin pages or APIs", async ({ browser }) => {
    const userContext = await browser.newContext();
    try {
      const page = await userContext.newPage();
      await loginThroughUi(page, USER_EMAIL, USER_PASSWORD);

      // Admin page guard redirects non-admin users away from /dashboard/admin
      await page.goto("/dashboard/admin");
      await page.waitForURL((url) => !url.pathname.startsWith("/dashboard/admin"), {
        timeout: 15_000,
      });
      expect(new URL(page.url()).pathname).not.toBe("/dashboard/admin");

      // Direct admin API calls return 403 Forbidden
      const usersRes = await page.request.get(`${API_URL}/api/v1/users`);
      expect(usersRes.status()).toBe(403);

      const adminFoodsRes = await page.request.post(`${API_URL}/api/v1/admin/foods`, {
        data: { name: "Unauthorized" },
      });
      expect(adminFoodsRes.status()).toBe(403);

      const adminReqsRes = await page.request.get(`${API_URL}/api/v1/admin/food-requests`);
      expect(adminReqsRes.status()).toBe(403);
    } finally {
      await userContext.close();
    }
  });

  test("4. A home workout plays, is completed, and updates the dashboard once", async ({
    browser,
  }) => {
    const userContext = await browser.newContext();
    try {
      const page = await userContext.newPage();
      await loginThroughUi(page, USER_EMAIL, USER_PASSWORD);

      await page.goto("/dashboard/workouts");
      await expect(page.getByRole("tab", { name: /Home Bodyweight/i })).toHaveAttribute(
        "aria-selected",
        "true"
      );

      // Verify a home workout video element loads & plays when visible
      const firstVideo = page.locator("video").first();
      await expect(firstVideo).toBeVisible();
      await firstVideo.scrollIntoViewIfNeeded();
      await page.waitForFunction(() => {
        const v = document.querySelector("video");
        return Boolean(v && !v.paused && v.currentSrc);
      });

      // Add the first catalog exercise to today's checklist via custom sets/reps modal
      const firstCard = page
        .locator("div.rounded-2xl")
        .filter({ has: page.locator("video") })
        .filter({ has: page.getByRole("button", { name: /^Add$/i }) })
        .first();
      await firstCard.getByRole("button", { name: /^Add$/i }).click();
      await page.getByRole("button", { name: /Add to Daily Schedule/i }).click();

      // Check off the newly added exercise in Today's Active Checklist
      const checkBtn = page
        .getByRole("button", { name: /Check off .* as completed/i })
        .first();
      await expect(checkBtn).toBeVisible();
      await checkBtn.click();
      await expect(page.getByText(/kcal burned!/i)).toBeVisible();

      // Verify dashboard reflects the burn once
      await page.goto("/dashboard");
      const burnedLocator = page.getByText(/kcal net left \(-\d+ burned\)/i);
      await expect(burnedLocator).toBeVisible();
      const firstText = await burnedLocator.textContent();

      await page.reload();
      await expect(burnedLocator).toHaveText(firstText ?? "");
    } finally {
      await userContext.close();
    }
  });

  test("5. A meal at 01:00 Asia/Dhaka appears on the right date and slot", async ({
    browser,
  }) => {
    const userContext = await browser.newContext();
    try {
      const page = await userContext.newPage();
      await loginThroughUi(page, USER_EMAIL, USER_PASSWORD);

      // Fetch a valid catalog food item
      const foodsRes = await page.request.get(`${API_URL}/api/v1/foods`);
      expect(foodsRes.ok()).toBe(true);
      const foodsJson = (await foodsRes.json()) as {
        foods: Array<{ id: string; name: string }>;
      };
      const food = foodsJson.foods[0];
      expect(food).toBeTruthy();

      // 2026-12-23T01:00:00+06:00 == 2026-12-22T19:00:00Z (previous UTC day, but Dec 23 01:00 in Asia/Dhaka!)
      const mealRes = await page.request.post(`${API_URL}/api/v1/meals`, {
        data: {
          foodItemId: food.id,
          grams: 150,
          cookingStyle: "STANDARD",
          eatenAt: "2026-12-23T01:00:00+06:00",
        },
      });
      expect(mealRes.status()).toBe(201);
      const mealJson = (await mealRes.json()) as {
        meal: { date: string; slot: string };
      };
      expect(mealJson.meal.date).toBe("2026-12-23");
      expect(mealJson.meal.slot).toBe("MIDNIGHT_SNACK");

      await page.goto("/dashboard?date=2026-12-23");
      const showAllBtn = page.getByRole("button", { name: /Show all 8 slots/i });
      if (await showAllBtn.isVisible()) {
        await showAllBtn.click();
      }

      const midnightSlot = page
        .locator("div.rounded-xl")
        .filter({ hasText: /00:00-03:00/i })
        .filter({ hasText: /Midnight snack/i })
        .filter({ hasNotText: /12:00-15:00/i })
        .first();
      await expect(midnightSlot.getByText(food.name).first()).toBeVisible();
    } finally {
      await userContext.request.post(`${API_URL}/api/v1/auth/logout`).catch(() => undefined);
      await userContext.close();
    }
  });

  test("6. Two tabs refreshing at once stay logged in", async ({ browser }) => {
    const userContext = await browser.newContext();
    try {
      const tab1 = await userContext.newPage();
      const tab2 = await userContext.newPage();

      await loginThroughUi(tab1, USER_EMAIL, USER_PASSWORD);
      await tab2.goto("/dashboard");
      await expect(tab2).toHaveURL(/\/dashboard/);

      // Trigger two concurrent refresh rotations from both tabs
      const [res1, res2] = await Promise.all([
        tab1.request.post(`${API_URL}/api/v1/auth/refresh`),
        tab2.request.post(`${API_URL}/api/v1/auth/refresh`),
      ]);
      expect(res1.status()).toBe(200);
      expect(res2.status()).toBe(200);

      // Reload both tabs concurrently and confirm neither is logged out
      await Promise.all([tab1.reload(), tab2.reload()]);
      await expect(tab1).toHaveURL(/\/dashboard/);
      await expect(tab2).toHaveURL(/\/dashboard/);
      await expect(tab1.getByRole("button", { name: /Log Meal/i })).toBeVisible();
      await expect(tab2.getByRole("button", { name: /Log Meal/i })).toBeVisible();
    } finally {
      await userContext.close();
    }
  });
});
