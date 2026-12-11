import { useEffect, useMemo, useRef, useState } from "react";
import { DomEvent, divIcon, latLngBounds } from "leaflet";
import {
  ImageOverlay,
  MapContainer,
  Marker,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { Expand, Layers, Map as MapIcon, Minus, Plus } from "lucide-react";
import { located, score, type Restaurante } from "../lib/catalog";
import { mapConfig } from "../lib/config";
import "leaflet/dist/leaflet.css";

interface Props {
  rows: Restaurante[];
  selected: Restaurante | null;
  onSelect: (r: Restaurante) => void;
}
function Pin({
  r,
  active,
  onSelect,
}: {
  r: Restaurante & { latitud: number; longitud: number };
  active: boolean;
  onSelect: () => void;
}) {
  const icon = useMemo(() => {
    const label = document.createElement("span");
    label.className = `pin${r.estrellas >= 5 ? " top" : ""}${active ? " active" : ""}`;
    const value = document.createElement("b");
    value.textContent = score(r.estrellas);
    label.append(value);
    return divIcon({
      html: label,
      className: "pin-wrap",
      iconSize: [32, 38],
      iconAnchor: [16, 37],
    });
  }, [r.estrellas, active]);
  return (
    <Marker
      position={[r.latitud, r.longitud]}
      icon={icon}
      title={r.nombre}
      alt={r.nombre}
      zIndexOffset={active ? 1000 : 0}
      eventHandlers={{ click: onSelect }}
    >
      <Tooltip direction="top" offset={[0, -35]}>
        {r.nombre}
      </Tooltip>
    </Marker>
  );
}
function MapContents({ rows, selected, onSelect }: Props) {
  const map = useMap();
  const pins = useMemo(() => rows.filter(located), [rows]);
  const [street, setStreet] = useState(false);
  const [tileError, setTileError] = useState(false);
  const insidePlan = () =>
    latLngBounds(mapConfig.planBounds).contains(map.getBounds()) && map.getZoom() <= 16;
  const [covered, setCovered] = useState(insidePlan);
  useMapEvents({ moveend: () => setCovered(insidePlan()), resize: () => setCovered(insidePlan()) });
  const online = street || !covered;
  const controls = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (controls.current) DomEvent.disableClickPropagation(controls.current);
  }, []);
  useEffect(() => {
    const observer = new ResizeObserver(() => {
      map.invalidateSize({ pan: false });
    });
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  useEffect(() => {
    if (selected && located(selected))
      map.setView([selected.latitud, selected.longitud], Math.max(map.getZoom(), 16), {
        animate: false,
      });
  }, [map, selected]);
  function fit() {
    if (pins.length)
      map.fitBounds(latLngBounds(pins.map((r) => [r.latitud, r.longitud])), {
        padding: [45, 55],
        maxZoom: 16,
        animate: false,
      });
    else map.setView(mapConfig.center, mapConfig.zoom);
  }
  return (
    <>
      <ImageOverlay
        url={import.meta.env.BASE_URL + mapConfig.localPlan}
        bounds={mapConfig.planBounds}
        pane="tilePane"
        zIndex={0}
      />
      {online && (
        <TileLayer
          url={mapConfig.tileUrl}
          zIndex={2}
          eventHandlers={{ tileerror: () => setTileError(true) }}
        />
      )}
      {pins.map((r) => (
        <Pin key={r.id} r={r} active={selected?.id === r.id} onSelect={() => onSelect(r)} />
      ))}
      <div className="map-ui map-heading">
        <MapIcon size={16} />
        Mapa de Gijón
      </div>
      <div className="map-ui map-tools" ref={controls}>
        <button type="button" onClick={fit}>
          <Expand size={15} />
          Ver todos
        </button>
        <div className="zoom">
          <button type="button" aria-label="Acercar mapa" onClick={() => map.zoomIn()}>
            <Plus size={19} />
          </button>
          <button type="button" aria-label="Alejar mapa" onClick={() => map.zoomOut()}>
            <Minus size={19} />
          </button>
        </div>
        <button
          className="layers"
          type="button"
          title="Alternar callejero y plano local"
          aria-label="Mostrar callejero detallado"
          aria-pressed={online}
          onClick={() => {
            setStreet(!online);
            setTileError(false);
            if (online && !covered) map.setView(mapConfig.center, mapConfig.zoom);
          }}
        >
          <Layers size={17} />
        </button>
      </div>
      {online && tileError && (
        <p className="tile-warning">
          El callejero no está disponible. Puedes consultar el plano local y los restaurantes.
        </p>
      )}
      <div className="map-ui map-legend">
        <span>Mi valoración</span>
        <b className="legend-dot top" />5 estrellas
        <b className="legend-dot" />
        Menos de 5
      </div>
    </>
  );
}
export default function RestaurantMap(props: Props) {
  return (
    <MapContainer
      center={mapConfig.center}
      zoom={mapConfig.zoom}
      minZoom={3}
      maxZoom={19}
      zoomControl={false}
      attributionControl={false}
      scrollWheelZoom={false}
    >
      <MapContents {...props} />
    </MapContainer>
  );
}
