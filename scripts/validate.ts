import { readFileSync, writeFileSync } from "node:fs";
import { validate, located } from "../src/lib/catalog.ts";
const rows = validate(
  JSON.parse(readFileSync(new URL("../src/data/restaurantes_gijon.json", import.meta.url), "utf8")),
);
const missing = rows.filter((r) => !located(r));
console.log(
  `${rows.length} restaurantes válidos. ${rows.length - missing.length} ubicaciones documentadas. ${missing.length} pendientes.`,
);
if (process.argv.includes("--report")) {
  const list = rows.map(
    (r) =>
      `| ${r.nombre} | ${r.fuenteDireccion ? `[Contrastada](${r.fuenteDireccion})` : "Pendiente"} | ${located(r) ? `[Coordenadas](${r.fuenteCoordenadas})` : "Pendiente de verificar"} | ${r.fechaVerificacion ?? "—"} |`,
  );
  writeFileSync(
    "UBICACIONES.md",
    [
      "# Verificación del catálogo",
      "",
      `Restaurantes: ${rows.length}. Pendientes de ubicar: ${missing.length}.`,
      "",
      "| Restaurante | Dirección | Ubicación | Fecha |",
      "|---|---|---|---|",
      ...list,
      "",
      "Los precios del catálogo original son estimaciones del autor pendientes de revisión con cartas vigentes. Las puntuaciones y recomendaciones son personales.",
      "",
    ].join("\n"),
  );
}
