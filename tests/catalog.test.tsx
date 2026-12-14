import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { directions, located, normalize, validate } from "../src/lib/catalog";
import { defaults, filterRestaurants } from "../src/lib/filters";
import { Detail, RestaurantCard, Rating } from "../src/components/Restaurant";

const base = {
  nombre: "Árbol",
  precio: null,
  direccion: "Calle del Mar, 7, Gijón",
  estrellas: 4.5,
  platos: ["Tártar de atún"],
};
const rows = validate([
  base,
  { ...base, nombre: "Brasa", estrellas: 5, precio: "$$$" },
  { ...base, nombre: "Café", estrellas: 0, precio: "$" },
]);
describe("Validación del catálogo", () => {
  it("mantiene fracciones, cero y datos incompletos", () => {
    expect(rows.map((r) => r.estrellas)).toEqual([4.5, 5, 0]);
    expect(rows[0].precio).toBeNull();
    expect(located(rows[0])).toBe(false);
    expect(validate([{ ...base, latitud: null, longitud: null, platos: [] }])).toHaveLength(1);
  });
  it("asigna identificadores sin colisionar con los persistentes", () => {
    expect(validate([base, base, { ...base, id: "arbol" }]).map((r) => r.id)).toEqual([
      "arbol-2",
      "arbol-3",
      "arbol",
    ]);
    expect(() =>
      validate([
        { ...base, id: "a" },
        { ...base, id: "a" },
      ]),
    ).toThrow();
  });
  it.each([
    { nombre: "" },
    { direccion: " " },
    { precio: "€" },
    { precio: "$$", precioMaximo: "$" },
    { precio: null, precioMaximo: "$$" },
    { platos: null },
    { platos: [4] },
    { tiposCocina: ["Italiana"] },
    { tiposCocina: [], fuenteCocina: "https://example.org/carta" },
    { tiposCocina: ["Italiana"], fuenteCocina: "javascript:alert(1)" },
    { estrellas: NaN },
    { estrellas: -0.1 },
    { estrellas: 6 },
    { latitud: 43 },
    { longitud: 0 },
    { latitud: 91, longitud: 2 },
    { latitud: 45, longitud: -181 },
    { latitud: 0, longitud: 0 },
    { fechaVerificacion: "2026-02-31" },
    { fuenteCoordenadas: "javascript:alert(1)" },
  ])("rechaza %j", (patch) => {
    expect(() => validate([{ ...base, ...patch }])).toThrow();
  });
  it("acepta unas coordenadas válidas con su procedencia", () => {
    expect(
      located(
        validate([
          {
            ...base,
            latitud: 0,
            longitud: 0,
            fuenteCoordenadas: "https://example.org/geo",
            fechaVerificacion: "2026-12-11",
          },
        ])[0],
      ),
    ).toBe(true);
  });
});
describe("Filtros", () => {
  it("incluye un rango en sus dos niveles de precio y lo ordena entre ambos", () => {
    const items = validate([
      { ...base, precio: "$$" },
      { ...base, precio: "$", precioMaximo: "$$" },
      { ...base, precio: "$" },
    ]);
    expect(filterRestaurants(items, { ...defaults, prices: ["$"] })).toContain(items[1]);
    expect(filterRestaurants(items, { ...defaults, prices: ["$$"] })).toContain(items[1]);
    expect(filterRestaurants(items, { ...defaults, prices: ["$$$", null] })).toHaveLength(0);
    expect(filterRestaurants(items, { ...defaults, sort: "price" })).toEqual([
      items[2],
      items[1],
      items[0],
    ]);
  });
  it("encuentra una cocina por texto o categoría y la combina con precio y valoración", () => {
    const carta = {
      ...base,
      tiposCocina: ["Fusión", "Japonesa"],
      fuenteCocina: "https://example.org/carta",
    };
    const locales = validate([base, carta, { ...carta, precio: "$$", estrellas: 5 }]);
    expect(filterRestaurants(locales, { ...defaults, query: "FUSION" })).toHaveLength(2);
    expect(
      filterRestaurants(locales, { ...defaults, cuisine: "Japonesa", prices: ["$$"], min: 5 }),
    ).toEqual([locales[2]]);
  });
  it("normaliza Unicode y busca por los tres campos", () => {
    expect(normalize("  TA\u0301RTAR ")).toBe("tartar");
    for (const query of ["TÁRTAR", "tartar", "DEL MAR"])
      expect(filterRestaurants(rows, { ...defaults, query })).toHaveLength(3);
    expect(filterRestaurants(rows, { ...defaults, query: "arbol" })).toHaveLength(1);
  });
  it("combina consulta y mínimo con precios alternativos", () => {
    expect(
      filterRestaurants(rows, { ...defaults, query: "tartar", min: 4.5, prices: [null, "$"] }),
    ).toEqual([rows[0]]);
    expect(filterRestaurants(rows, { ...defaults, min: 5 })).toEqual([rows[1]]);
    expect(filterRestaurants(rows, { ...defaults, prices: ["$", null] })).toHaveLength(2);
  });
  it("ordena sin mutar el catálogo y sitúa los precios desconocidos al final", () => {
    expect(filterRestaurants(rows, defaults)).toEqual([rows[1], rows[0], rows[2]]);
    expect(filterRestaurants(rows, { ...defaults, sort: "name" })).toEqual(rows);
    expect(filterRestaurants(rows, { ...defaults, sort: "price" })).toEqual([
      rows[2],
      rows[1],
      rows[0],
    ]);
    expect(filterRestaurants([rows[1], { ...rows[0], estrellas: 5 }], defaults)[0].nombre).toBe(
      "Árbol",
    );
  });
});
describe("Ficha y tarjeta", () => {
  it("etiqueta la valoración fraccionaria y representa el cero", () => {
    expect(renderToStaticMarkup(<Rating value={4.5} />)).toContain("width:90%");
    expect(renderToStaticMarkup(<Rating value={0} />)).toContain("0 sobre 5");
  });
  it("muestra la ubicación pendiente, el precio nulo y las recomendaciones", () => {
    const r = rows[0];
    for (const element of [
      <Detail key="detail" r={r} onClose={() => {}} />,
      <RestaurantCard key="card" r={r} active={true} onSelect={() => {}} />,
    ]) {
      const html = renderToStaticMarkup(element);
      for (const field of [
        "Precio no disponible",
        "Ubicación pendiente de verificar",
        "Tártar de atún",
      ])
        expect(html).toContain(field);
    }
    const url = new URL(directions(r));
    expect(url.searchParams.get("destination")).toBe(`${r.nombre}, ${r.direccion}`);
    expect(url.searchParams.get("api")).toBe("1");
  });
});
