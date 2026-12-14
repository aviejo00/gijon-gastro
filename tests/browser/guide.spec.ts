import { test, expect } from "@playwright/test";
import catalog from "../../src/data/restaurantes_gijon.json" with { type: "json" };
test.beforeEach(async ({ page }) => {
  await page.route("https://tile.openstreetmap.org/**", (route) => route.abort());
});
for (const width of [360, 390, 768, 1440]) {
  test(`Explorar a ${width} px`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 900 });
    await page.goto("./");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Mis restaurantes favoritos de Gijón",
    );
    await expect(page.locator(".pin-wrap")).toHaveCount(
      catalog.filter((r) => r.latitud != null).length,
    );
    await expect(
      page.locator(".map-panel").getByRole("link", { name: "© OpenStreetMap contributors" }),
    ).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    const search = page.getByRole("searchbox");
    await search.fill("TÁRTAR");
    const count = catalog.filter((r) =>
      r.platos.some((p) => p.toLowerCase().includes("tartar")),
    ).length;
    await expect(page.locator(".pin-wrap")).toHaveCount(count);
    if (width <= 800) await page.getByRole("button", { name: "Lista", exact: true }).click();
    await expect(page.locator(".card")).toHaveCount(count);
    await page.locator(".card").first().click();
    await expect(page.getByRole("heading", { name: "Mis recomendaciones" })).toBeVisible();
    await expect(page).toHaveURL(/restaurante=/);
    if (width <= 800) await page.getByRole("button", { name: "Mapa", exact: true }).click();
    await expect(page.locator(".detail")).toBeVisible();
    const detail = await page.locator(".detail").boundingBox();
    const credits = await page.locator(".map-panel .map-credits").boundingBox();
    expect(detail && credits && detail.y + detail.height <= credits.y).toBe(true);
    await page.getByRole("button", { name: "Cerrar ficha" }).click();
    await expect(search).toHaveValue("TÁRTAR");
    await search.fill("zzzxxx");
    await expect(page.locator(".map-empty")).toBeVisible();
    await page.locator(".map-empty button").click();
    await expect(page.locator(".card")).toHaveCount(catalog.length);
    expect(errors).toEqual([]);
  });
}
test("ficha compartida, filtros, selección desde el mapa y fallo de teselas", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("./?restaurante=casa-zabala&origen=prueba");
  await expect(page.locator(".detail h2")).toHaveText("Casa Zabala");
  await page.getByRole("button", { name: "Precio", exact: true }).click();
  await page.getByRole("checkbox", { name: "$$", exact: true }).check();
  await expect(page.locator(".detail")).toHaveCount(0);
  await expect(page).toHaveURL(/origen=prueba/);
  await page.getByRole("button", { name: "Listo" }).click();
  await page.getByRole("button", { name: "Valoración", exact: true }).click();
  await page.getByRole("radio", { name: "5 estrellas", exact: true }).check();
  await page.keyboard.press("Escape");
  const expected = catalog.filter(
    (r) => (r.precio === "$$" || r.precioMaximo === "$$") && r.estrellas === 5,
  );
  await expect(page.locator(".pin-wrap")).toHaveCount(expected.length);
  await expect(page.locator(".card")).toHaveCount(expected.length);
  await page.getByRole("button", { name: "Ver todos" }).click();
  await page.locator('.pin-wrap[title="La Doña"]').click();
  await expect(page.locator(".card.selected")).toContainText("La Doña");
  await expect(page.locator(".detail")).toContainText("Tacos de cochinita");
  await page.getByRole("button", { name: "Cerrar ficha" }).click();
  await page.getByRole("button", { name: "Mostrar callejero detallado" }).click();
  await expect(page.locator(".tile-warning")).toBeVisible();
  await expect(page.locator(".card")).toHaveCount(expected.length);
  await page.goto("./?restaurante=desconocido");
  await expect(page.locator(".detail")).toHaveCount(0);
  await expect(page.locator(".card")).toHaveCount(catalog.length);
});
test("filtrar por tipo de comida actualiza la lista, el mapa y la ficha", async ({ page }) => {
  await page.goto("./");
  const cuisine = page.getByRole("combobox", { name: "Tipo de comida" });
  await cuisine.selectOption("Italiana");
  const italian = catalog.filter((r) => r.tiposCocina.includes("Italiana"));
  await expect(page.locator(".card")).toHaveCount(italian.length);
  await expect(page.locator(".pin-wrap")).toHaveCount(italian.length);
  await page.locator(".card").first().click();
  await expect(page.locator(".detail-cuisine a")).toContainText("Italiana");
  await cuisine.selectOption("Mexicana");
  await expect(page.locator(".detail")).toHaveCount(0);
  await expect(page.locator(".card-title")).toHaveText("La Doña");
  await cuisine.selectOption("De autor");
  await expect(page.locator("#card-la-cacharreria .cuisine")).toContainText("Fusión · De autor");
  await page.locator("#card-el-medio-lleno").click();
  await expect(page.locator(".detail-cuisine")).toContainText("De autor");
  await expect(page.locator(".detail-cuisine a")).toHaveCount(0);
  await expect(page.locator(".detail .price")).toHaveText("$$–$$$");
  await cuisine.selectOption("Mediterránea");
  await expect(page.locator("#card-restaurante-ciudadela .cuisine")).toContainText(
    "Mediterránea · Europea",
  );
  await page.getByRole("button", { name: "Limpiar filtros" }).click();
  await expect(page.locator(".card .cuisine")).toHaveCount(catalog.length);
});
test("el listado sigue operativo si falla la descarga de Leaflet", async ({ page }) => {
  await page.route("**/assets/RestaurantMap-*.js", (route) => route.abort());
  await page.goto("./");
  await expect(page.locator(".map-fallback")).toContainText("No se ha podido cargar");
  await page.getByRole("searchbox").fill("Casa Gabriel");
  await page.locator(".card").click();
  await expect(page.locator(".detail")).toContainText("Pescados y marisco según menú");
});
