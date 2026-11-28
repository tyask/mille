import type { Page } from "playwright";

type Actions = {
  refreshWorkspaces: () => Promise<unknown>;
  prepareCreate?: () => Promise<void>;
  onMenuOpen?: (orientation: "portrait" | "landscape") => Promise<void>;
};

async function waitForMenuState(page: Page, expanded: boolean) {
  await page.waitForFunction(expected => {
    const toggle = document.querySelector(".ws-mobile-menu");
    const main = document.querySelector(".ws-main-shell");
    return toggle?.getAttribute("aria-expanded") === String(expected)
      && main !== null && main.hasAttribute("inert") === expected;
  }, expanded);
}

export async function verifyMobileWorkspaceMenu(page: Page, { refreshWorkspaces, prepareCreate, onMenuOpen }: Actions) {
  const menu = page.getByRole("button", { name: "ワークスペースメニューを開く", exact: true, includeHidden: true });
  const closeMenu = page.locator("#ws-mobile-close");
  const sidebarLayout = await page.getByTestId("workspace-select").count() === 1;
  const create = sidebarLayout
    ? page.locator("#ws-sidebar").getByTestId("workspace-create-open")
    : page.getByTestId("workspace-create-open");

  await menu.click();
  await waitForMenuState(page, true);
  await closeMenu.click({ trial: true });
  await onMenuOpen?.("portrait");
  await page.setViewportSize({ width: 844, height: 390 });
  if (sidebarLayout) {
    // The new layout still treats this touch viewport as mobile.
    await menu.waitFor({ state: "visible" });
    await waitForMenuState(page, true);
    await closeMenu.click({ trial: true });
    await onMenuOpen?.("landscape");
    await page.setViewportSize({ width: 1100, height: 650 });
  }

  await menu.waitFor({ state: "hidden" });
  await waitForMenuState(page, false);
  await refreshWorkspaces();
  await prepareCreate?.();
  await create.click();
  const dialog = page.getByTestId("workspace-create-dialog");
  await dialog.getByRole("button", { name: "キャンセル", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });

  await page.setViewportSize({ width: 390, height: 844 });
  await menu.waitFor({ state: "visible" });
  await waitForMenuState(page, false);
  if (sidebarLayout) {
    await create.waitFor({ state: "hidden" });
    await menu.click();
    await waitForMenuState(page, true);
    await create.waitFor({ state: "visible" });
    await page.keyboard.press("Escape");
    await waitForMenuState(page, false);
    await create.waitFor({ state: "hidden" });
  } else {
    await create.waitFor({ state: "visible" });
  }
  await page.getByTestId("workspace-refresh").click({ trial: true });
}
