import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { formatRupiah } from '../services/api';

function FitBounds({ candidates, selectedCandidateId, visible }) {
  const map = useMap();

  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 150);
    return () => clearTimeout(timer);
  }, [map, visible]);

  useEffect(() => {
    if (!candidates.length) return;
    const points = candidates.map((c) => [c.location.latitude, c.location.longitude]);
    if (points.length === 1) {
      map.setView(points[0], 15, { animate: true });
    } else {
      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15, animate: true });
    }
  }, [candidates, map]);

  useEffect(() => {
    const selected = candidates.find((c) => c.id === selectedCandidateId);
    if (selected) {
      map.panTo([selected.location.latitude, selected.location.longitude], {
        animate: true,
        duration: 0.45,
      });
    }
  }, [selectedCandidateId, candidates, map]);

  return null;
}

function createRankIcon(peringkat, isSelected) {
  const bg = isSelected
    ? '#059669'
    : peringkat === 1
      ? '#0f172a'
      : peringkat === 2
        ? '#334155'
        : '#64748b';
  const ring = isSelected ? '0 0 0 6px rgba(5, 150, 105, 0.24)' : '0 4px 12px rgba(15, 23, 42, 0.25)';
  const size = isSelected ? 40 : 34;

  return L.divIcon({
    className: 'lokai-pin-wrapper',
    html: `
      <div style="
        width:${size}px;
        height:${size}px;
        border-radius:9999px;
        background:${bg};
        color:#ffffff;
        display:flex;
        align-items:center;
        justify-content:center;
        font-weight:800;
        font-size:${isSelected ? 14 : 13}px;
        font-family:'Plus Jakarta Sans',sans-serif;
        border:3px solid #ffffff;
        box-shadow:${ring};
        transition:all 150ms ease;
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
  onSelectCandidate,
  districtName = 'Kota Medan',
  visible = true,
}) {
  const defaultCenter = useMemo(() => {
    if (candidates.length) {
      return [candidates[0].location.latitude, candidates[0].location.longitude];
    }
    return [3.5952, 98.6722];
  }, [candidates]);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Peta Kandidat — {districtName}</h3>
          <p className="text-xs text-slate-500">Klik pin #1–#3 untuk membandingkan lokasi</p>
        </div>
        <div className="hidden items-center gap-2 text-[11px] font-medium text-slate-500 sm:flex">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
            Terpilih
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-800" />
            Kandidat
          </span>
        </div>
      </div>

      <div className="relative h-[320px] w-full sm:h-[380px] lg:h-[440px]">
        <MapContainer
          center={defaultCenter}
          zoom={14}
          scrollWheelZoom
          className="h-full w-full z-0"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitBounds candidates={candidates} selectedCandidateId={selectedCandidateId} visible={visible} />

          {candidates.map((cand) => {
            const isSelected = cand.id === selectedCandidateId;
            return (
              <Marker
                key={cand.id}
                position={[cand.location.latitude, cand.location.longitude]}
                icon={createRankIcon(cand.peringkat, isSelected)}
                eventHandlers={{
                  click: () => onSelectCandidate(cand.id),
                }}
              >
                <Popup>
                  <div className="min-w-[200px] space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        Peringkat #{cand.peringkat}
                      </span>
                      <span className="font-mono text-xs font-bold text-slate-900">
                        Skor {cand.skor_total}
                      </span>
                    </div>
                    <p className="text-xs font-bold leading-snug text-slate-900">
                      {cand.location.nama_jalan}
                    </p>
                    <p className="font-mono text-xs font-semibold text-emerald-700">
                      {formatRupiah(cand.location.sewa_per_bulan)}/bln
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {cand.location.kompetitor_count} kompetitor · min. sewa {cand.location.min_sewa_bulan} bln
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
