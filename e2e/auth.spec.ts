import { expect, test, type Page } from "@playwright/test";
import { FRESH_TOKEN, REFRESH_TOKEN, STALE_TOKEN, mockApi, signIn } from "./mock-api";

test("sign-in lands on the overview", async ({ page }) => {
  await mockApi(page, () => {});
  await signIn(page);
  await expect(page).toHaveURL(/\/overview\/$/);
});

test("wrong credentials stay on the login page with an error", async ({ page }) => {
  await page.route("**/v1/signin/", (route) =>
    route.fulfill({ json: { success: false, error: 1000 } }),
  );
  await signIn(page);
  await expect(page.locator("[data-sonner-toast]")).toBeVisible();
  await expect(page).toHaveURL(/\/login\/$/);
});

test("417 refreshes the token and retries the request", async ({ page }) => {
  const freshTokenRequests: string[] = [];
  const requestedPaths = await mockApi(page, (bearerToken) => {
    if (bearerToken === STALE_TOKEN) {
      return 417;
    }
    if (bearerToken === FRESH_TOKEN) {
      freshTokenRequests.push(bearerToken);
    }
  });
  await signIn(page);
  await expect.poll(() => freshTokenRequests.length).toBeGreaterThan(0);
  expect(requestedPaths.filter((path) => path.endsWith("/refresh/"))).toHaveLength(1);
  await expect(page).toHaveURL(/\/overview\/$/);
});

test("403 clears the session and returns to login", async ({ page }) => {
  await mockApi(page, () => 403);
  await signIn(page);
  await expect(page).toHaveURL(/\/login\/$/);
  await expect(page.locator("#login")).toBeVisible();
});

test("a refresh answered with 417 ends the session instead of waiting on itself", async ({ page }) => {
  const refreshBearerTokens: (string | undefined)[] = [];
  await mockApi(page, () => 417);
  await page.route("**/v1/refresh/", (route) => {
    refreshBearerTokens.push(route.request().headers()["authorization"]);
    return route.fulfill({ status: 417, json: {} });
  });
  await signIn(page);
  await expect.poll(() => refreshBearerTokens.length).toBe(1);
  await expect(page.locator("#login")).toBeVisible();
  await expect(page).toHaveURL(/\/login\/$/);
  expect(refreshBearerTokens).toEqual([undefined]);
  expect(await storedCookies(page)).not.toContain(REFRESH_TOKEN);
});

for (const failure of ["a network error", "a server error"] as const) {
  test(`signing out ends the session when the request fails with ${failure}`, async ({ page }) => {
    await mockApi(page, () => {});
    await page.route("**/v1/logout/", (route) =>
      failure === "a network error" ? route.abort() : route.fulfill({ status: 500, json: {} }),
    );
    await signIn(page);
    await expect(page).toHaveURL(/\/overview\/$/);
    await page.getByRole("button", { name: "Tester" }).click();
    await page.getByRole("menuitem", { name: "Log out" }).click();
    await expect(page).toHaveURL(/\/login\/$/);
    const cookies = await storedCookies(page);
    expect(cookies).not.toContain(STALE_TOKEN);
    expect(cookies).not.toContain(REFRESH_TOKEN);
    await page.goto("/overview/");
    await expect(page).toHaveURL(/\/login\/$/);
  });
}

/** Every cookie of the page as one string, to search it for a token. */
async function storedCookies(page: Page) {
  return JSON.stringify(await page.context().cookies());
}
