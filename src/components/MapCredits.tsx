import { mapConfig } from "../lib/config";
export default function MapCredits() {
  return (
    <div className="map-credits">
      <a href="https://openfreemap.org/">OpenFreeMap</a>
      <span> · </span>
      <a href="https://openmaptiles.org/">© OpenMapTiles</a>
      <span> · </span>
      <a href={mapConfig.copyright}>© OpenStreetMap contributors</a>
    </div>
  );
}
