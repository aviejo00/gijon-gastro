import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, CircleDollarSign, Search, Star, RotateCcw } from "lucide-react";
import { prices, score } from "../lib/catalog";
import { defaults, type Filters } from "../lib/filters";
interface Props {
  value: Filters;
  cuisines: string[];
  onChange: (v: Filters) => void;
}
export default function FilterBar({ value, cuisines, onChange }: Props) {
  const [open, setOpen] = useState<"min" | "price" | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!panel.current?.contains(e.target as Node)) setOpen(null);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        panel.current?.querySelector<HTMLButtonElement>('[aria-expanded="true"]')?.focus();
        setOpen(null);
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  const active = Boolean(
    value.min || value.query || value.cuisine || value.prices.length || value.sort !== "score",
  );
  return (
    <section id="filtros" className="filterbar" aria-label="Búsqueda y filtros">
      <label className="search">
        <Search size={19} />
        <span className="sr">Buscar restaurantes</span>
        <input
          type="search"
          value={value.query}
          placeholder="Buscar por nombre, cocina, plato o dirección…"
          onChange={(e) => onChange({ ...value, query: e.target.value })}
        />
      </label>
      <div className="filter-group" ref={panel}>
        <div className="filter">
          <button
            type="button"
            aria-expanded={open === "min"}
            onClick={() => setOpen(open === "min" ? null : "min")}
          >
            <Star size={16} />
            {value.min ? `${score(value.min)}+ estrellas` : "Valoración"}
            <ChevronDown size={14} />
          </button>
          {open === "min" && (
            <fieldset className="popover">
              <legend>Valoración mínima</legend>
              {[0, 3, 4, 4.5, 5].map((n) => (
                <label key={n}>
                  <input
                    type="radio"
                    name="min"
                    checked={value.min === n}
                    onChange={() => onChange({ ...value, min: n })}
                  />
                  {n ? `${score(n)}${n < 5 ? "+" : ""} estrellas` : "Todas"}
                </label>
              ))}
            </fieldset>
          )}
        </div>
        <div className="filter">
          <button
            type="button"
            aria-expanded={open === "price"}
            onClick={() => setOpen(open === "price" ? null : "price")}
          >
            <CircleDollarSign size={16} />
            Precio{value.prices.length > 0 && ` (${value.prices.length})`}
            <ChevronDown size={14} />
          </button>
          {open === "price" && (
            <fieldset className="popover">
              <legend>Precio orientativo</legend>
              {prices.map((p) => (
                <label key={p ?? "nulo"}>
                  <input
                    type="checkbox"
                    checked={value.prices.includes(p)}
                    onChange={() =>
                      onChange({
                        ...value,
                        prices: value.prices.includes(p)
                          ? value.prices.filter((v) => v !== p)
                          : [...value.prices, p],
                      })
                    }
                  />
                  {p ?? "Sin precio"}
                </label>
              ))}
              <button type="button" onClick={() => setOpen(null)}>
                <Check size={14} />
                Listo
              </button>
            </fieldset>
          )}
        </div>
      </div>
      <label className="cuisine-filter">
        <span className="sr">Tipo de comida</span>
        <select
          value={value.cuisine}
          onChange={(e) => onChange({ ...value, cuisine: e.target.value })}
        >
          <option value="">Tipo de comida · Todos</option>
          {cuisines.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="reset"
        disabled={!active}
        onClick={() => {
          onChange(defaults);
          setOpen(null);
        }}
      >
        <RotateCcw size={14} />
        Limpiar filtros
      </button>
    </section>
  );
}
