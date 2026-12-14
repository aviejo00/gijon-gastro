import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronRight, MapPin, Navigation, Share2, Utensils, X } from "lucide-react";
import { directions, located, score, type Restaurante } from "../lib/catalog";

export function Rating({ value }: { value: number }) {
  return (
    <span className="rating" role="img" aria-label={`Mi valoración: ${score(value)} sobre 5`}>
      <span className="stars" aria-hidden="true">
        ★★★★★<span style={{ width: `${value * 20}%` }}>★★★★★</span>
      </span>
      <strong>
        {score(value)}
        <small> / 5</small>
      </strong>
    </span>
  );
}
export function Price({ r }: { r: Restaurante }) {
  const value = r.precioMaximo ? `${r.precio}–${r.precioMaximo}` : r.precio;
  return value ? (
    <span
      className="price"
      role="img"
      aria-label={`Precio orientativo: ${value}`}
      title="Precio orientativo"
    >
      {value}
    </span>
  ) : (
    <span className="muted">Precio no disponible</span>
  );
}
export function RestaurantCard({
  r,
  active,
  onSelect,
}: {
  r: Restaurante;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      className={`card${active ? " selected" : ""}`}
      id={`card-${r.id}`}
      onClick={onSelect}
      aria-pressed={active}
    >
      <span className="card-title">
        <span>{r.nombre}</span>
        <ChevronRight size={17} />
      </span>
      <span className="card-meta">
        <Rating value={r.estrellas} />
        <i />
        <Price r={r} />
      </span>
      {r.tiposCocina && (
        <span className="cuisine">
          <span className="sr">Tipo de comida: </span>
          {r.tiposCocina.join(" · ")}
        </span>
      )}
      <span className="address">
        <MapPin size={14} />
        {r.direccion.replace(/, (?:\d{5} )?Gijón, Asturias, España$/, "")}
      </span>
      <span className="dish-preview">
        <Utensils size={14} />
        <span>{r.platos.join(" · ") || "Sin recomendaciones de platos"}</span>
      </span>
      {!located(r) && <span className="pending">Ubicación pendiente de verificar</span>}
    </button>
  );
}
export function Detail({ r, onClose }: { r: Restaurante; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  const [share, setShare] = useState<"idle" | "copied" | "manual">("idle");
  useEffect(() => {
    close.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) onClose();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShare("copied");
    } catch {
      setShare("manual");
    }
  }
  return (
    <section className="detail" aria-label={`Ficha de ${r.nombre}`}>
      <div className="detail-heading">
        <span className="kicker">
          <Utensils size={13} /> Ficha del restaurante
        </span>
        <button
          ref={close}
          type="button"
          className="icon-btn"
          onClick={onClose}
          aria-label="Cerrar ficha"
        >
          <X />
        </button>
      </div>
      <h2>{r.nombre}</h2>
      {r.tiposCocina && (
        <p className="detail-cuisine">
          Tipo de comida ·{" "}
          {r.fuenteCocina === "Autor" ? (
            r.tiposCocina.join(" · ")
          ) : (
            <a
              href={r.fuenteCocina}
              target="_blank"
              rel="noopener noreferrer"
              title="Consultar la fuente del tipo de comida"
            >
              {r.tiposCocina.join(" · ")}
            </a>
          )}
        </p>
      )}
      <div className="detail-meta">
        <div>
          <small>Mi valoración</small>
          <Rating value={r.estrellas} />
        </div>
        <div>
          <small>Precio orientativo</small>
          <Price r={r} />
        </div>
      </div>
      <p className="address">
        <MapPin size={17} />
        {r.direccion}
      </p>
      {!located(r) && (
        <p className="pending">
          Ubicación pendiente de verificar. Confirma la dirección antes de ir.
        </p>
      )}
      <h3>Mis recomendaciones</h3>
      <ul>
        {r.platos.map((dish) => (
          <li key={dish}>{dish}</li>
        ))}
      </ul>
      {r.comentario && <p>{r.comentario}</p>}
      <div className="detail-actions">
        <a className="primary" href={directions(r)} rel="noopener noreferrer" target="_blank">
          <Navigation size={16} />
          Cómo llegar
          <ArrowUpRight size={14} />
        </a>
        <button type="button" onClick={copy}>
          <Share2 size={15} />
          {share === "copied" ? "Enlace copiado" : "Compartir"}
        </button>
      </div>
      {share === "manual" && (
        <label>
          Enlace para compartir
          <input readOnly value={window.location.href} onFocus={(e) => e.target.select()} />
        </label>
      )}
    </section>
  );
}
