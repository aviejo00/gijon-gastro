export const prices = ["$", "$$", "$$$", null] as const;
export type Precio = (typeof prices)[number];
export interface Restaurante {
  id: string;
  nombre: string;
  precio: Precio;
  precioMaximo?: NonNullable<Precio>;
  direccion: string;
  platos: string[];
  tiposCocina?: string[];
  fuenteCocina?: string;
  estrellas: number;
  latitud?: number | null;
  longitud?: number | null;
  fuenteDireccion?: string;
  fuenteCoordenadas?: string;
  fuentePrecio?: string;
  fechaVerificacion?: string;
  comentario?: string;
}
export function normalize(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es").trim();
}
const hasText = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;
const inRange = (v: unknown, min: number, max: number) =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;

export function validate(data: unknown): Restaurante[] {
  if (!Array.isArray(data)) throw new Error("El catálogo debe ser un array");
  const ids = new Set<string>();
  for (const [i, row] of data.entries()) {
    if (!row || typeof row !== "object" || Array.isArray(row))
      throw new Error(`Registro inválido en posición ${i + 1}`);
    const requireField = (condition: boolean, field: string) => {
      if (!condition)
        throw new Error(`Registro ${i + 1} (${row.nombre ?? "sin nombre"}): revisa ${field}`);
    };
    requireField(hasText(row.nombre) && hasText(row.direccion), "nombre y dirección");
    requireField(prices.includes(row.precio), "precio");
    if (row.precioMaximo !== undefined) {
      requireField(
        row.precio !== null &&
          row.precioMaximo !== null &&
          prices.includes(row.precioMaximo) &&
          row.precioMaximo.length > row.precio.length,
        "precio máximo",
      );
    }
    requireField(Array.isArray(row.platos) && row.platos.every(hasText), "platos");
    if (row.tiposCocina !== undefined || row.fuenteCocina !== undefined) {
      requireField(
        Array.isArray(row.tiposCocina) &&
          row.tiposCocina.length > 0 &&
          row.tiposCocina.every(hasText) &&
          new Set(row.tiposCocina).size === row.tiposCocina.length,
        "tipos de cocina",
      );
      requireField(hasText(row.fuenteCocina), "fuente de cocina");
    }
    requireField(inRange(row.estrellas, 0, 5), "estrellas");
    if (row.id !== undefined) {
      requireField(
        hasText(row.id) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.id) && !ids.has(row.id),
        "ID único",
      );
      ids.add(row.id);
    }
    for (const key of ["comentario", "fuentePrecio", "fuenteCoordenadas", "fuenteDireccion"]) {
      requireField(row[key] === undefined || hasText(row[key]), key);
    }
    for (const key of ["fuenteCoordenadas", "fuenteDireccion", "fuenteCocina"]) {
      if (key === "fuenteCocina" && row[key] === "Autor") continue;
      requireField(
        row[key] === undefined ||
          (URL.canParse(row[key]) && /^https?:$/.test(new URL(row[key]).protocol)),
        key,
      );
    }
    if (row.latitud != null || row.longitud != null) {
      requireField(
        inRange(row.latitud, -90, 90) && inRange(row.longitud, -180, 180),
        "coordenadas",
      );
      requireField(
        hasText(row.fuenteCoordenadas) && hasText(row.fechaVerificacion),
        "procedencia y fecha de las coordenadas",
      );
    }
    if (row.fechaVerificacion !== undefined) {
      const d = new Date(row.fechaVerificacion);
      requireField(
        /^\d{4}-\d{2}-\d{2}$/.test(row.fechaVerificacion) &&
          Number.isFinite(+d) &&
          d.toISOString().slice(0, 10) === row.fechaVerificacion,
        "fecha de verificación",
      );
    }
  }
  return data.map((row) => {
    if (row.id) return { ...row };
    const base =
      normalize(row.nombre)
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "restaurante";
    let id = base;
    for (let n = 2; ids.has(id); n++) id = `${base}-${n}`;
    ids.add(id);
    return { ...row, id };
  });
}
export function located(r: Restaurante): r is Restaurante & { latitud: number; longitud: number } {
  return (
    r.latitud != null && r.longitud != null && Boolean(r.fuenteCoordenadas && r.fechaVerificacion)
  );
}
export function directions(r: Restaurante) {
  const url = new URL("https://www.google.com/maps/dir/");
  url.searchParams.set("api", "1");
  url.searchParams.set("destination", `${r.nombre}, ${r.direccion}`);
  return url.href;
}
export const score = (n: number) => String(n).replace(".", ",");
