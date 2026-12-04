import { useCallback, useEffect, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import type { MapMouseEvent } from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, Navigation } from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import { AREAS } from '../../data/seedData';

export type MapMarkerTone = 'technician' | 'shop' | 'booking' | 'alert' | 'customer';

export interface DhakaMapMarker {
  id: string;
  lat: number;
  lng: number;
  title: string;
  subtitle?: string;
  meta?: string;
  tone: MapMarkerTone;
  actionLabel?: string;
  onAction?: () => void;
}

interface DhakaGoogleMapProps {
  markers?: DhakaMapMarker[];
  center?: { lat: number; lng: number };
  zoom?: number;
  heightClassName?: string;
  pickerMode?: boolean;
  pickedCoords?: { lat: number; lng: number } | null;
  onPickCoords?: (coords: { lat: number; lng: number }) => void;
  ariaLabel?: string;
}

const DHAKA_DEFAULT_CENTER = { lat: 23.7808, lng: 90.4006 };
const GOOGLE_MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';

const PIN_STYLES: Record<
  MapMarkerTone,
  { background: string; borderColor: string; glyphColor: string; badgeClass: string; label: string }
> = {
  technician: {
    background: '#047857',
    borderColor: '#064E3B',
    glyphColor: '#FFFFFF',
    badgeClass: 'bg-[#047857] text-white',
    label: 'Technician',
  },
  shop: {
    background: '#334155',
    borderColor: '#1E293B',
    glyphColor: '#FFFFFF',
    badgeClass: 'bg-[#334155] text-white',
    label: 'Repair Shop',
  },
  booking: {
    background: '#2563EB',
    borderColor: '#1E40AF',
    glyphColor: '#FFFFFF',
    badgeClass: 'bg-[#2563EB] text-white',
    label: 'Active Booking',
  },
  alert: {
    background: '#DC2626',
    borderColor: '#912018',
    glyphColor: '#FFFFFF',
    badgeClass: 'bg-[#DC2626] text-white',
    label: 'Needs Dispatch',
  },
  customer: {
    background: '#0F172A',
    borderColor: '#000000',
    glyphColor: '#FFFFFF',
    badgeClass: 'bg-[#0F172A] text-white',
    label: 'Service Pin',
  },
};

function InteractiveMarker({
  marker,
  isSelected,
  onSelect,
  onClose,
}: {
  marker: DhakaMapMarker;
  isSelected: boolean;
  onSelect: () => void;
  onClose: () => void;
}) {
  const [markerRef, markerInstance] = useAdvancedMarkerRef();
  const style = PIN_STYLES[marker.tone];

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: marker.lat, lng: marker.lng }}
        title={marker.title}
        onClick={onSelect}
      >
        <Pin
          background={style.background}
          borderColor={style.borderColor}
          glyphColor={style.glyphColor}
          scale={isSelected ? 1.2 : 1}
        />
      </AdvancedMarker>
      {isSelected && markerInstance && (
        <InfoWindow anchor={markerInstance} onCloseClick={onClose} maxWidth={250}>
          <div className="p-1 text-[#0F172A] font-sans">
            <span
              className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full mb-1.5 ${style.badgeClass}`}
            >
              {style.label}
            </span>
            <p className="text-sm font-bold leading-snug">{marker.title}</p>
            {marker.subtitle && <p className="text-xs text-[#475569] mt-0.5">{marker.subtitle}</p>}
            {marker.meta && (
              <p className="text-xs font-medium text-[#0F172A] mt-1 tabular-nums">{marker.meta}</p>
            )}
            <div className="mt-2 flex items-center gap-2">
              {marker.actionLabel && marker.onAction && (
                <button
                  type="button"
                  onClick={marker.onAction}
                  className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                >
                  {marker.actionLabel}
                </button>
              )}
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${marker.lat},${marker.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:underline"
              >
                Directions
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function DhakaGoogleMap({
  markers = [],
  center = DHAKA_DEFAULT_CENTER,
  zoom = 12,
  heightClassName = 'h-[400px]',
  pickerMode = false,
  pickedCoords = null,
  onPickCoords,
  ariaLabel = 'Dhaka service map',
}: DhakaGoogleMapProps) {
  const { lang } = useI18n();
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);
  const [quotaError, setQuotaError] = useState(false);

  useEffect(() => {
    const onQuota = () => setQuotaError(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  const handleMapClick = useCallback(
    (ev: MapMouseEvent) => {
      setSelectedMarkerId(null);
      if (pickerMode && onPickCoords && ev.detail.latLng) {
        onPickCoords({
          lat: Number(ev.detail.latLng.lat.toFixed(5)),
          lng: Number(ev.detail.latLng.lng.toFixed(5)),
        });
      }
    },
    [pickerMode, onPickCoords],
  );

  // If the Google Maps API key is unavailable or over quota, render an interactive Dhaka coordinate & pin panel
  // so every workflow (picking an area pin, inspecting dispatch markers, opening Google Maps directions) stays usable.
  if (!GOOGLE_MAPS_API_KEY || quotaError) {
    const activeCoords = pickedCoords ?? center;
    return (
      <div
        role="region"
        aria-label={ariaLabel}
        data-testid="dhaka-map-fallback"
        className={`w-full ${heightClassName} rounded-2xl border border-[#E2E8F0] bg-[#EEF2F7]/55 p-4 flex flex-col justify-between overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#047857] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              Dhaka Interactive Location Canvas
            </p>
            <p className="text-xs text-[#475569] mt-0.5 tabular-nums">
              {pickerMode
                ? `Selected pin: ${activeCoords.lat.toFixed(4)}° N, ${activeCoords.lng.toFixed(4)}° E`
                : `Centered on Dhaka (${center.lat.toFixed(4)}° N, ${center.lng.toFixed(4)}° E) · ${markers.length} pins`}
            </p>
          </div>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${activeCoords.lat},${activeCoords.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#E2E8F0] text-xs font-semibold text-[#0F172A] hover:border-[#0F172A]/40 whitespace-nowrap shrink-0"
          >
            <Navigation className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
            Open in Google Maps
          </a>
        </div>

        {pickerMode && onPickCoords ? (
          <div className="my-3 overflow-y-auto">
            <p className="text-xs font-semibold text-[#0F172A] mb-2">
              Tap a Dhaka neighborhood to set your exact pin:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {AREAS.slice(0, 9).map((area) => {
                const isPicked =
                  pickedCoords &&
                  Math.abs(pickedCoords.lat - area.lat) < 0.005 &&
                  Math.abs(pickedCoords.lng - area.lng) < 0.005;
                return (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => onPickCoords({ lat: area.lat, lng: area.lng })}
                    className={`px-3 py-2 rounded-xl text-left text-xs border transition-colors ${
                      isPicked
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                    }`}
                  >
                    <span className="font-semibold block">{area.name}</span>
                    <span className="opacity-75 text-[11px] tabular-nums">
                      {area.lat.toFixed(3)}, {area.lng.toFixed(3)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="my-3 flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5 pr-1">
            {markers.slice(0, 8).map((m) => {
              const st = PIN_STYLES[m.tone];
              return (
                <div
                  key={m.id}
                  className="bg-white rounded-xl border border-[#E2E8F0] p-3 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span
                      className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full ${st.badgeClass}`}
                    >
                      {st.label}
                    </span>
                    <p className="text-xs font-bold text-[#0F172A] mt-1 truncate">{m.title}</p>
                    {m.subtitle && (
                      <p className="text-[11px] text-[#475569] truncate">{m.subtitle}</p>
                    )}
                    {m.meta && (
                      <p className="text-[11px] font-medium text-[#0F172A] mt-0.5 tabular-nums">
                        {m.meta}
                      </p>
                    )}
                  </div>
                  {m.actionLabel && m.onAction && (
                    <button
                      type="button"
                      onClick={m.onAction}
                      className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#2563EB] text-white hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
                    >
                      {m.actionLabel}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0] text-[11px] text-[#475569]">
          <span>Interactive Google Maps canvas connects automatically with your Maps API key.</span>
          <span className="tabular-nums">Region: BD (Dhaka)</span>
        </div>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label={ariaLabel}
      data-testid="dhaka-google-map"
      className={`w-full ${heightClassName} rounded-2xl overflow-hidden border border-[#E2E8F0] bg-[#EEF2F7]/40 relative`}
    >
      <APIProvider
        apiKey={GOOGLE_MAPS_API_KEY}
        libraries={['marker']}
        language={lang}
        region="BD"
      >
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={center}
          defaultZoom={zoom}
          gestureHandling="greedy"
          disableDefaultUI={false}
          streetViewControl={false}
          mapTypeControl={false}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          onClick={handleMapClick}
          style={{ width: '100%', height: '100%' }}
        >
          {markers.map((marker) => (
            <InteractiveMarker
              key={marker.id}
              marker={marker}
              isSelected={selectedMarkerId === marker.id}
              onSelect={() => setSelectedMarkerId(marker.id)}
              onClose={() => setSelectedMarkerId(null)}
            />
          ))}

          {pickerMode && pickedCoords && (
            <AdvancedMarker position={pickedCoords} title="Selected service address pin">
              <Pin
                background="#2563EB"
                borderColor="#1E40AF"
                glyphColor="#FFFFFF"
                scale={1.25}
              />
            </AdvancedMarker>
          )}
        </GoogleMap>
      </APIProvider>
    </div>
  );
}
