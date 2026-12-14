import { normalize, type Precio, type Restaurante } from "./catalog";
export type Sort = "score" | "name" | "price";
export interface Filters {
  query: string;
  min: number;
  prices: Precio[];
  cuisine: string;
  sort: Sort;
}
export const defaults: Filters = { query: "", min: 0, prices: [], cuisine: "", sort: "score" };
const collator = new Intl.Collator("es", { sensitivity: "base" });
function matchesPrice(r: Restaurante, selected: Precio[]) {
  if (!selected.length) return true;
  if (!r.precio || !r.precioMaximo) return selected.includes(r.precio);
  const min = r.precio.length;
  const max = r.precioMaximo.length;
  return selected.some((p) => p !== null && p.length >= min && p.length <= max);
}
export function filterRestaurants(rows: Restaurante[], filters: Filters) {
  const needle = normalize(filters.query);
  return rows
    .filter(
      (r) =>
        r.estrellas >= filters.min &&
        (!filters.cuisine || r.tiposCocina?.includes(filters.cuisine)) &&
        matchesPrice(r, filters.prices) &&
        [r.nombre, r.direccion, ...r.platos, ...(r.tiposCocina ?? [])].some((v) =>
          normalize(v).includes(needle),
        ),
    )
    .sort((a, b) => {
      const nameOrder = collator.compare(a.nombre, b.nombre);
      if (filters.sort === "name") return nameOrder;
      if (filters.sort === "price")
        return (
          (a.precio?.length ?? 4) - (b.precio?.length ?? 4) ||
          (a.precioMaximo?.length ?? 0) - (b.precioMaximo?.length ?? 0) ||
          nameOrder
        );
      return b.estrellas - a.estrellas || nameOrder;
    });
}
