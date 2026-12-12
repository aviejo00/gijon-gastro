import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowDownWideNarrow,
  BookOpen,
  ChevronDown,
  Compass,
  List,
  Map as MapIcon,
  MapPin,
  SearchX,
  UtensilsCrossed,
  Waves,
  X,
} from "lucide-react";
import data from "./data/restaurantes_gijon.json";
import { identity } from "./lib/config";
import { located, validate, type Restaurante } from "./lib/catalog";
import { defaults, filterRestaurants, type Filters, type Sort } from "./lib/filters";
import FilterBar from "./components/FilterBar";
import { Detail, RestaurantCard } from "./components/Restaurant";
import MapCredits from "./components/MapCredits";

const rows = validate(data);
const cuisines = [...new Set(rows.flatMap((r) => r.tiposCocina ?? []))].sort((a, b) =>
  a.localeCompare(b, "es"),
);
const RestaurantMap = lazy(() => import("./components/RestaurantMap"));
const fromUrl = () =>
  rows.find((r) => r.id === new URL(location.href).searchParams.get("restaurante")) ?? null;
class MapBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p className="map-fallback">
        No se ha podido cargar el mapa. Todos los restaurantes están disponibles en la lista.
      </p>
    ) : (
      this.props.children
    );
  }
}
function Guide({ close }: { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog ref={dialog} onCancel={close} aria-labelledby="sobre">
      <div className="detail-heading">
        <BookOpen size={22} />
        <button type="button" className="icon-btn" onClick={close} aria-label="Cerrar información">
          <X />
        </button>
      </div>
      <h2 id="sobre">Sobre la guía</h2>
      <p>{identity.authorship}</p>
      <p>
        Cada nota se expresa sobre cinco estrellas. Los símbolos de dólar indican un precio
        orientativo por persona.
      </p>
      <h3>El mapa y sus fuentes</h3>
      <p>
        Las ubicaciones se han contrastado con el catálogo de restaurantes y el callejero del
        Ayuntamiento de Gijón/Xixón. Para La Pampa se utilizó el portal de Catastro.
      </p>
      <p>
        <a href="https://datos.gob.es/es/catalogo/l01330241-restaurantes-y-sidrerias1">
          Restaurantes y sidrerías
        </a>{" "}
        ·{" "}
        <a href="https://datos.gob.es/es/catalogo/l01330241-calles-y-numeros1">Calles y números</a>{" "}
        · <a href="https://creativecommons.org/licenses/by/3.0/es/">CC BY 3.0 ES</a> ·{" "}
        <a href="https://www.catastro.hacienda.gob.es/webinspire/">
          Dirección General del Catastro
        </a>
      </p>
      <MapCredits />
    </dialog>
  );
}
function writeSelection(r: Restaurante | null) {
  const url = new URL(location.href);
  if (r) url.searchParams.set("restaurante", r.id);
  else url.searchParams.delete("restaurante");
  history.replaceState(null, "", url);
}
export default function App() {
  const [filters, setFilters] = useState<Filters>(defaults);
  const [selected, setSelected] = useState<Restaurante | null>(fromUrl);
  const [view, setView] = useState<"list" | "map">("map");
  const [guide, setGuide] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const results = useMemo(() => filterRestaurants(rows, filters), [filters]);
  const missing = results.filter((r) => !located(r)).length;
  const clear = useCallback(() => {
    setSelected(null);
    writeSelection(null);
    if (opener.current?.isConnected) opener.current.focus({ preventScroll: true });
  }, []);
  const select = useCallback((r: Restaurante) => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSelected(r);
    writeSelection(r);
    const card = document.getElementById(`card-${r.id}`);
    if (card?.offsetParent) card.scrollIntoView({ block: "nearest" });
  }, []);
  useEffect(() => {
    const update = () => {
      setFilters(defaults);
      setSelected(fromUrl());
    };
    window.addEventListener("popstate", update);
    return () => window.removeEventListener("popstate", update);
  }, []);
  function changeFilters(value: Filters) {
    setFilters(value);
    if (selected && !filterRestaurants(rows, value).some((r) => r.id === selected.id)) {
      setSelected(null);
      writeSelection(null);
    }
  }
  const empty = (
    <div className="empty">
      <SearchX size={32} />
      <h3>Sin resultados</h3>
      <p>Prueba con otra búsqueda o cambia los filtros.</p>
      <button type="button" onClick={() => changeFilters(defaults)}>
        Limpiar filtros
      </button>
    </div>
  );
  return (
    <div className="site">
      <header className="masthead">
        <div className="frame nav-inner">
          <div className="brand">
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} width="36" height="36" alt="" />
            {identity.name}
          </div>
          <nav aria-label="Principal">
            <button
              type="button"
              className="current"
              onClick={() => document.querySelector<HTMLInputElement>(".search input")?.focus()}
            >
              <Compass size={16} />
              Explorar
            </button>
            <button type="button" onClick={() => setGuide(true)}>
              <BookOpen size={16} />
              Sobre la guía
            </button>
          </nav>
        </div>
      </header>
      <section className="hero">
        <div className="frame hero-inner">
          <div className="hero-copy">
            <span className="kicker">
              <span className="rule" />
              {identity.section}
            </span>
            <h1>
              {identity.subtitle.replace(/ de Gijón$/, "")} <em>de Gijón</em>
            </h1>
            <p>{identity.authorship}</p>
          </div>
          <img
            className="engraving"
            src={`${import.meta.env.BASE_URL}grabado.jpg`}
            alt=""
            width="1000"
            height="333"
          />
        </div>
      </section>
      <main className="frame content">
        <FilterBar value={filters} cuisines={cuisines} onChange={changeFilters} />
        <div className="mobile-tools">
          <div className="switch">
            <button type="button" aria-pressed={view === "map"} onClick={() => setView("map")}>
              <MapIcon size={16} />
              Mapa
            </button>
            <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}>
              <List size={16} />
              Lista
            </button>
          </div>
          <span>
            {results.length} {results.length === 1 ? "restaurante" : "restaurantes"}
          </span>
        </div>
        <div className={`explorer view-${view}`}>
          <section className="list-panel" aria-label="Lista de restaurantes">
            <div className="list-head">
              <h2>
                Restaurantes <span aria-live="polite">{results.length}</span>
              </h2>
              <label className="sort">
                <ArrowDownWideNarrow size={15} />
                <span className="sr">Ordenar por</span>
                <select
                  value={filters.sort}
                  onChange={(e) => changeFilters({ ...filters, sort: e.target.value as Sort })}
                >
                  <option value="score">Valoración</option>
                  <option value="name">Nombre A–Z</option>
                  <option value="price">Precio</option>
                </select>
                <ChevronDown size={12} />
              </label>
            </div>
            <div className="list-scroll">
              {results.length
                ? results.map((r) => (
                    <RestaurantCard
                      key={r.id}
                      r={r}
                      active={selected?.id === r.id}
                      onSelect={() => select(r)}
                    />
                  ))
                : empty}
            </div>
          </section>
          <section className="map-panel" aria-label="Mapa de restaurantes">
            <div className="map-canvas">
              <MapBoundary>
                <Suspense fallback={<p className="map-fallback">Cargando el mapa…</p>}>
                  <RestaurantMap rows={results} selected={selected} onSelect={select} />
                </Suspense>
              </MapBoundary>
              {!results.length && <div className="map-empty">{empty}</div>}
              {missing > 0 && (
                <p className="map-missing">
                  {missing}{" "}
                  {missing === 1 ? "restaurante sin marcador" : "restaurantes sin marcador"} ·
                  Ubicación pendiente de verificar
                </p>
              )}
            </div>
            <MapCredits />
          </section>
          {selected && <Detail key={selected.id} r={selected} onClose={clear} />}
        </div>
        <footer>
          <span>
            <UtensilsCrossed size={14} />
            {identity.name}
          </span>
          <span>
            <MapPin size={13} />
            {identity.location}
            <Waves size={21} />
          </span>
        </footer>
      </main>
      {guide && <Guide close={() => setGuide(false)} />}
    </div>
  );
}
