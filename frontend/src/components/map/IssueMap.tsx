import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/hooks/use-i18n";

// Fix Leaflet default icon (webpack/vite)
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  status: "reported" | "verified" | "progress" | "resolved" | "pending_approval" | "rejected" | "assigned";
  title: string;
  isHighPriority?: boolean;
  redAlertAt?: string | null;
}

interface IssueMapProps {
  markers?: MapMarker[];
  className?: string;
  center?: [number, number];
  zoom?: number;
  /** When true, clicking on the map calls onMapClick with lat/lng. Use for location picker. */
  clickable?: boolean;
  onMapClick?: (lat: number, lng: number) => void;
  /** "normal" = only newly reported; "all" = all issues with color coding */
  viewMode?: "normal" | "all";
  /** Show view toggle (Normal / All) - only when not clickable */
  showViewToggle?: boolean;
}

// Color scheme: Blue = new/in-progress, Green = resolved, Red = high alert
const MARKER_COLORS = {
  blue: "#2563EB",
  green: "#22C55E",
  red: "#EF4444",
};

function getMarkerColor(marker: MapMarker): string {
  if (marker.isHighPriority || marker.redAlertAt) return MARKER_COLORS.red;
  if (marker.status === "resolved") return MARKER_COLORS.green;
  return MARKER_COLORS.blue;
}

function createColoredIcon(color: string, useDotStyle = false) {
  if (useDotStyle) {
    return L.divIcon({
      className: "custom-marker-dot",
      html: `<div style="
        width: 20px;
        height: 20px;
        background: ${color};
        border: 3px solid white;
        border-radius: 50%;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      "></div>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    });
  }
  return L.divIcon({
    className: "custom-marker",
    html: `<div style="
      width: 24px;
      height: 24px;
      background: ${color};
      border: 2px solid white;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      box-shadow: 0 2px 5px rgba(0,0,0,0.3);
    "></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 24],
  });
}

function MapBounds({ markers }: { markers: MapMarker[] }) {
  const map = useMap();
  const lastAppliedRef = useRef<string | null>(null);
  const lat = markers.length >= 1 ? markers[0].lat : null;
  const lng = markers.length >= 1 ? markers[0].lng : null;
  const key =
    markers.length === 1 && lat != null && lng != null
      ? `${lat.toFixed(6)},${lng.toFixed(6)}`
      : markers.length > 1
        ? markers.map((m) => `${m.lat},${m.lng}`).join("|")
        : "";

  useEffect(() => {
    if (!key) {
      lastAppliedRef.current = null;
      return;
    }
    if (lastAppliedRef.current === key) return;
    lastAppliedRef.current = key;

    if (markers.length === 1 && lat != null && lng != null) {
      map.setView([lat, lng], 15);
    } else if (markers.length > 1) {
      const bounds = L.latLngBounds(markers.map((m) => [m.lat, m.lng]));
      map.fitBounds(bounds, { padding: [30, 30], maxZoom: 15 });
    }
  }, [map, key]);
  return null;
}

function MapClickHandler({ onMapClick }: { onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;
      onMapClick(lat, lng);
    },
  });
  return null;
}

export function IssueMap({
  markers = [],
  className = "",
  center = [17.385, 78.4867],
  zoom = 12,
  clickable = false,
  onMapClick,
  viewMode: initialViewMode = "normal",
  showViewToggle = false,
}: IssueMapProps) {
  const { t } = useI18n();
  const [mounted, setMounted] = useState(false);
  const [viewMode, setViewMode] = useState<"normal" | "all">(initialViewMode);

  useEffect(() => {
    setMounted(true);
  }, []);

  const validMarkers = markers
    .map((m) => ({
      ...m,
      lat: Number(m.lat),
      lng: Number(m.lng),
    }))
    .filter((m) => !isNaN(m.lat) && !isNaN(m.lng) && m.lat >= -90 && m.lat <= 90 && m.lng >= -180 && m.lng <= 180);

  // Normal view: only newly reported / active (exclude resolved)
  const filteredMarkers =
    !clickable && showViewToggle && viewMode === "normal"
      ? validMarkers.filter((m) => m.status !== "resolved")
      : validMarkers;

  const mapCenter = filteredMarkers.length > 0 ? [filteredMarkers[0].lat, filteredMarkers[0].lng] : center;

  if (!mounted) {
    return (
      <div className={`map-container relative bg-secondary ${className}`}>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center p-6">
            <div className="w-16 h-16 mx-auto bg-primary/10 rounded-full flex items-center justify-center mb-4">
              <MapPin className="w-8 h-8 text-primary" />
            </div>
            <p className="text-sm text-muted-foreground">{t("map.loading")}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`map-container relative rounded-xl overflow-hidden border border-border ${className} ${clickable ? "cursor-crosshair" : ""}`}>
      {!clickable && showViewToggle && (
        <div className="absolute top-4 right-4 z-[1000] flex gap-1 bg-card/90 backdrop-blur-sm rounded-lg p-1 border border-border">
          <Button
            variant={viewMode === "normal" ? "default" : "ghost"}
            size="sm"
            className="h-8 text-xs"
            onClick={() => setViewMode("normal")}
          >
            <Layers className="w-3.5 h-3.5 mr-1" />
            {t("map.normal")}
          </Button>
          <Button
            variant={viewMode === "all" ? "default" : "ghost"}
            size="sm"
            className="h-8 text-xs"
            onClick={() => setViewMode("all")}
          >
            {t("map.all")}
          </Button>
        </div>
      )}
      <MapContainer center={mapCenter} zoom={zoom} className="w-full h-full min-h-[300px]" scrollWheelZoom={true}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {filteredMarkers.length > 0 && <MapBounds markers={filteredMarkers} />}
        {clickable && onMapClick && <MapClickHandler onMapClick={onMapClick} />}
        {filteredMarkers.map((marker) => {
          const color = getMarkerColor(marker);
          const useDotStyle = clickable && filteredMarkers.length === 1;
          const icon = createColoredIcon(color, useDotStyle);
          return (
            <Marker key={marker.id} position={[marker.lat, marker.lng]} icon={icon}>
              <Popup>
                <div className="p-1 min-w-[140px]">
                  <p className="font-medium text-sm">{marker.title}</p>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span
                      className="inline-block px-2 py-0.5 rounded text-xs capitalize"
                      style={{
                        backgroundColor: `${color}20`,
                        color,
                      }}
                    >
                      {t(`status.${marker.status === "progress" ? "inProgress" : marker.status === "pending_approval" ? "pendingApproval" : marker.status}`) || marker.status.replace("_", " ")}
                    </span>
                    {(marker.isHighPriority || marker.redAlertAt) && (
                      <span className="text-xs font-medium text-red-600">{t("map.highAlert")}</span>
                    )}
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
      {clickable && (
        <div className="absolute top-4 left-4 right-4 bg-card/90 backdrop-blur-sm rounded-lg p-3 border border-border z-[1000]">
          <p className="text-xs font-medium text-foreground mb-0">
            Click on the map to select the precise location of the issue
          </p>
        </div>
      )}
      {!clickable && (
        <div className="absolute bottom-4 left-4 bg-card/90 backdrop-blur-sm rounded-lg p-3 border border-border z-[1000]">
          <p className="text-xs font-medium text-foreground mb-2">{t("map.statusLegend")}</p>
          <div className="flex flex-wrap gap-3">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: MARKER_COLORS.blue }} />
              <span className="text-xs text-muted-foreground">{t("map.newInProgress")}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: MARKER_COLORS.green }} />
              <span className="text-xs text-muted-foreground">{t("map.resolved")}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: MARKER_COLORS.red }} />
              <span className="text-xs text-muted-foreground">{t("map.highAlert")}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
