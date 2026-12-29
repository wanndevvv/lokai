import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { formatRupiah } from '../services/api';

function hasVisibleSize(map) {
  try {
    const el = map?.getContainer?.();
    return Boolean(el && el.clientWidth > 0 && el.clientHeight > 0);
  } catch {
    return false;
  }
}

function FitBounds({ candidates, focusCandidateId, districtCenter, visible }) {
  const map = useMap();

  useEffect(() => {
    const el = map?.getContainer?.();
    if (!el) return undefined;

    const safeInvalidate = () => {
      if (!hasVisibleSize(map)) return;
      try {
        map.invalidateSize({ animate: false });
      } catch {
        // Ignore transient resize errors
      }
    };

    const timer = setTimeout(safeInvalidate, 150);

    let observer;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        safeInvalidate();
      });
      observer.observe(el);
    }

    window.addEventListener('resize', safeInvalidate);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', safeInvalidate);
      if (observer) observer.disconnect();
    };
  }, [map, visible]);

  useEffect(() => {
    if (!hasVisibleSize(map)) return;
    try {
      if (!candidates.length) {
        if (districtCenter) {
          map.flyTo(districtCenter, 14, { animate: true, duration: 0.6 });
        }
        return;
      }
      const points = candidates
        .map((c) => [c?.location?.latitude, c?.location?.longitude])
        .filter(([lat, lng]) => Number.isFinite(lat) && Number.isFinite(lng));
      if (!points.length) return;

      if (points.length === 1) {
        map.flyTo(points[0], 15, { animate: true, duration: 0.55 });
      } else {
        const bounds = L.latLngBounds(points);
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [56, 56], maxZoom: 15, animate: true });
        }
      }
    } catch {
      // Prevent Leaflet camera errors when toggling responsive mode
    }
  }, [candidates, districtCenter, map, visible]);

  useEffect(() => {
    if (!hasVisibleSize(map)) return;
    const target = candidates.find((c) => c.id === focusCandidateId);
    const lat = target?.location?.latitude;
    const lng = target?.location?.longitude;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    try {
      const nextZoom = Number.isFinite(map.getZoom()) ? Math.max(map.getZoom(), 14) : 14;
      map.flyTo([lat, lng], nextZoom, {
        animate: true,
        duration: 0.45,
      });
    } catch {
      // Prevent Leaflet camera errors when container is resized rapidly
    }
  }, [focusCandidateId, candidates, map]);

  return null;
}

function createRankIcon(peringkat, isActive) {
  const bg = isActive ? '#457A4C' : '#64B37C';
  const size = isActive ? 40 : 34;

  return L.divIcon({
    className: 'lokai-pin-wrapper',
    html: `
      <div class="${isActive ? 'lokai-pin-pulse' : ''}" style="
        position:relative;
        width:${size}px;
        height:${size}px;
        border-radius:9999px;
        background:${bg};
        color:#FFFFFF;
        display:flex;
        align-items:center;
        justify-content:center;
        font-weight:700;
        font-size:${isActive ? 13 : 12}px;
        font-family:'Plus Jakarta Sans',sans-serif;
        border:2px solid #FFFFFF;
        box-shadow:0 10px 20px -6px rgba(20, 35, 24, 0.35), 0 2px 6px rgba(20, 35, 24, 0.16);
      ">#${peringkat}</div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

export default function MedanMap({
  candidates = [],
  selectedCandidateId,
  hoveredCandidateId = null,
  onSelectCandidate,
  districtName = 'Kota Medan',
  districtCenter = [3.5685, 98.6562],
  visible = true,
  fullHeight = false,
}) {
  const focusCandidateId = hoveredCandidateId || selectedCandidateId;
  const defaultCenter = useMemo(() => {
    if (candidates.length) {
      return [candidates[0].location.latitude, candidates[0].location.longitude];
    }
    return districtCenter || [3.5685, 98.6562];
  }, [candidates, districtCenter]);

  return (
    <div
      className={`relative w-full overflow-hidden bg-white ${
        fullHeight
          ? 'h-full'
          : 'rounded-lg border border-[#DCE5DC]'
      }`}
    >
      {/* Compact Overlay Legend (solid crisp surface, no backdrop-blur) */}
      <div className="lokai-elev-2 absolute left-3 top-3 z-[400] flex flex-wrap items-center gap-3 rounded-[10px] border border-[#DCE5DC] bg-white px-3 py-2">
        <div>
          <p className="text-xs font-bold text-[#142318]">{districtName}</p>
          <p className="text-[11px] text-[#425446]">
            {candidates.length > 0
              ? `${candidates.length} pin kandidat`
              : 'Pratinjau area kecamatan'}
          </p>
        </div>
        {candidates.length > 0 && (
          <div className="flex items-center gap-2.5 border-l border-[#DCE5DC] pl-3 text-[11px] font-medium text-[#425446]">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-[#457A4C]" aria-hidden="true" />
              Dipilih
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-[#142318]" aria-hidden="true" />
              Kandidat
            </span>
          </div>
        )}
      </div>

      <div className={fullHeight ? 'h-full w-full' : 'h-[320px] w-full sm:h-[380px]'}>
        <MapContainer
          center={defaultCenter}
          zoom={14}
          scrollWheelZoom
          className="z-0 h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitBounds
            candidates={candidates}
            focusCandidateId={focusCandidateId}
            districtCenter={districtCenter}
            visible={visible}
          />

          {candidates.map((cand) => {
            const isActive = cand.id === focusCandidateId;
            return (
              <Marker
                key={cand.id}
                position={[cand.location.latitude, cand.location.longitude]}
                icon={createRankIcon(cand.peringkat, isActive)}
                eventHandlers={{
                  click: () => onSelectCandidate(cand.id),
                }}
              >
                <Popup>
                  <div className="min-w-[200px] space-y-1 text-[#142318]">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#457A4C]">Peringkat #{cand.peringkat}</span>
                      <span className="font-bold tabular-nums">Skor {cand.skor_total}</span>
                    </div>
                    <p className="text-xs font-bold leading-snug">{cand.location.nama_jalan}</p>
                    <p className="text-xs font-semibold text-[#142318] tabular-nums">
                      {formatRupiah(cand.location.sewa_per_bulan)}/bulan
                    </p>
                    <p className="text-[11px] text-[#425446]">
                      {cand.location.kompetitor_count} kompetitor terpetakan · min. sewa{' '}
                      {cand.location.min_sewa_bulan} bln
                    </p>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
}
