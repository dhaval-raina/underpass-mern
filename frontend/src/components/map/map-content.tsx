'use client';

import { useEffect, useState, useRef, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Underpass } from '@/types';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const AHMEDABAD_CENTER: [number, number] = [23.0468373, 72.5600152];
const DEFAULT_ZOOM = 11;

interface MapContentProps {
  underpasses: Underpass[];
}

/**
 * Automatically fits the map viewport to the bounding box of valid underpass markers.
 * Runs once on mount (guarded by a ref) to avoid re-fitting on re-renders.
 */
function DefaultLocation({ underpasses }: { underpasses: Underpass[] }) {
  const map = useMap();
  const fitted = useRef(false);

  useEffect(() => {
    const valid = underpasses.filter((u) => {
      if (!u.latitude || !u.longitude) return false;
      const lat = parseFloat(u.latitude);
      const lon = parseFloat(u.longitude);
      // Bounding box for Ahmedabad region to exclude dummy/invalid coordinates (e.g. [1, 1], [90, 180])
      return lat >= 22.8 && lat <= 23.3 && lon >= 72.3 && lon <= 72.8;
    });
    if (valid.length === 0) return;
    if (fitted.current) return;
    fitted.current = true;

    const bounds = L.latLngBounds(
      valid.map((u) => [parseFloat(u.latitude!), parseFloat(u.longitude!)] as [number, number])
    );
    map.fitBounds(bounds, { padding: [50, 50] });
  }, [underpasses, map]);

  return null;
}

/**
 * Resolves missing addresses for underpasses via the Nominatim reverse geocoding API.
 * Processes underpasses sequentially with a 1s delay between requests to respect usage policy.
 * Uses a Set to track already-seen IDs and avoids re-resolving resolved addresses.
 */
function NominatimResolver({ underpasses }: { underpasses: Underpass[] }) {
  const [resolved, setResolved] = useState<Record<string, string>>({});
  const cancelledRef = useRef(false);
  const seenRef = useRef(new Set<string>());

  useEffect(() => {
    const pending = underpasses.filter(
      (u) => u.latitude && u.longitude && !u.address && !resolved[u._id] && !seenRef.current.has(u._id)
    );
    if (pending.length === 0) return;

    for (const u of pending) seenRef.current.add(u._id);

    cancelledRef.current = false;

    (async () => {
      for (const u of pending) {
        if (cancelledRef.current) break;
        await new Promise((r) => setTimeout(r, 1000));
        if (cancelledRef.current) break;
        try {
          const res = await fetch(
            'https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=' +
              u.latitude + '&lon=' + u.longitude,
            {
              headers: {
                'Accept': 'application/json',
                'User-Agent': 'Underpass-Monitoring-Dashboard/1.0',
              },
            }
          );
          if (!res.ok) continue;
          const data = await res.json();
          if (!cancelledRef.current) {
            setResolved((prev) => ({
              ...prev,
              [u._id]: data.display_name || 'Address not found',
            }));
          }
        } catch {
          // silently skip failed lookups
        }
      }
    })();

    return () => {
      cancelledRef.current = true;
    };
  }, [underpasses, resolved]);

  return null;
}

/**
 * Leaflet MapContainer with OpenStreetMap tiles, underpass markers with popups,
 * auto-fit bounds (DefaultLocation), and address resolution (NominatimResolver).
 * Filters out underpasses without lat/lng coordinates.
 */
export default function MapContent({ underpasses }: MapContentProps) {
  const validUnderpasses = useMemo(
    () => underpasses.filter((u) => u.latitude && u.longitude),
    [underpasses]
  );

  return (
    <MapContainer
      center={AHMEDABAD_CENTER}
      zoom={DEFAULT_ZOOM}
      className="h-full w-full"
      zoomControl={true}
      scrollWheelZoom={true}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <DefaultLocation underpasses={validUnderpasses} />
      <NominatimResolver underpasses={validUnderpasses} />
      {validUnderpasses.map((u) => (
        <Marker
          key={u._id}
          position={[parseFloat(u.latitude!), parseFloat(u.longitude!)]}
        >
          <Popup>
            <b>{u.underpass_name || 'Underpass'}</b>
            <br />
            {u.address || 'Loading address...'}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
