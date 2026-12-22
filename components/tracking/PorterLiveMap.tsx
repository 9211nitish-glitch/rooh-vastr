"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  MapPin,
  Navigation,
  Phone,
  Bike,
  ExternalLink,
  RefreshCw,
  Clock,
  CheckCircle2,
  Crosshair,
} from "lucide-react";
import { PorterBookingRecord } from "@/lib/shipping/porter";

interface PorterLiveMapProps {
  booking: PorterBookingRecord;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

type LatLngTuple = [number, number];

export default function PorterLiveMap({
  booking,
  onRefresh,
  isRefreshing = false,
}: PorterLiveMapProps) {
  const [mapMode, setMapMode] = useState<"street" | "google">("street");
  const [routePoints, setRoutePoints] = useState<LatLngTuple[] | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<import("leaflet").Map | null>(null);
  const layersGroupRef = useRef<import("leaflet").LayerGroup | null>(null);
  const hasFittedBoundsRef = useRef<string>("");

  const googleMapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&origin=${booking.pickupPoint.lat},${booking.pickupPoint.lng}&destination=${booking.dropPoint.lat},${booking.dropPoint.lng}&travelmode=two_wheeler`;
  const googleMapsEmbedUrl = `https://maps.google.com/maps?q=${booking.dropPoint.lat},${booking.dropPoint.lng}&z=15&output=embed`;

  // Fetch actual driving road geometry from OSRM (Pickup -> Rider -> Drop)
  const routeKey = useMemo(
    () =>
      `${booking.pickupPoint.lat.toFixed(4)},${booking.pickupPoint.lng.toFixed(4)}->${booking.dropPoint.lat.toFixed(4)},${booking.dropPoint.lng.toFixed(4)}`,
    [
      booking.pickupPoint.lat,
      booking.pickupPoint.lng,
      booking.dropPoint.lat,
      booking.dropPoint.lng,
    ]
  );

  useEffect(() => {
    let cancelled = false;
    const fetchRoadRoute = async () => {
      try {
        const url = `https://router.project-osrm.org/route/v1/driving/${booking.pickupPoint.lng},${booking.pickupPoint.lat};${booking.dropPoint.lng},${booking.dropPoint.lat}?overview=full&geometries=geojson`;
        const res = await fetch(url);
        if (!res.ok) return;
        const data = await res.json();
        const coords = data?.routes?.[0]?.geometry?.coordinates;
        if (!cancelled && Array.isArray(coords) && coords.length >= 2) {
          const mapped: LatLngTuple[] = coords.map((c: [number, number]) => [c[1], c[0]]);
          setRoutePoints(mapped);
        }
      } catch {
        // Fallback straight segment still draws cleanly
      }
    };
    void fetchRoadRoute();
    return () => {
      cancelled = true;
    };
  }, [
    routeKey,
    booking.pickupPoint.lat,
    booking.pickupPoint.lng,
    booking.dropPoint.lat,
    booking.dropPoint.lng,
  ]);

  // Initialize Leaflet interactive street map (CARTO Voyager clean road tiles)
  useEffect(() => {
    if (mapMode !== "street" || !mapContainerRef.current) return;
    let isMounted = true;

    const initMap = async () => {
      const L = (await import("leaflet")).default;
      if (!isMounted || !mapContainerRef.current) return;

      if (!leafletMapRef.current) {
        const map = L.map(mapContainerRef.current, {
          center: [booking.riderPoint.lat, booking.riderPoint.lng],
          zoom: 13,
          zoomControl: true,
          attributionControl: true,
        });

        L.tileLayer(
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
          {
            attribution: "Tiles &copy; Esri &mdash; OpenStreetMap contributors",
            maxZoom: 19,
          }
        ).addTo(map);

        layersGroupRef.current = L.layerGroup().addTo(map);
        leafletMapRef.current = map;
        setMapReady(true);
      }

      const map = leafletMapRef.current;
      const group = layersGroupRef.current;
      if (!map || !group) return;

      group.clearLayers();

      const pickupLL: LatLngTuple = [booking.pickupPoint.lat, booking.pickupPoint.lng];
      const dropLL: LatLngTuple = [booking.dropPoint.lat, booking.dropPoint.lng];
      const riderLL: LatLngTuple = [booking.riderPoint.lat, booking.riderPoint.lng];

      // Full road route (dashed burgundy) + Active travelled path (solid emerald)
      const fullPath = routePoints && routePoints.length >= 2 ? routePoints : [pickupLL, dropLL];
      L.polyline(fullPath, {
        color: "#6D1835",
        weight: 4,
        opacity: 0.72,
        dashArray: "8 8",
      }).addTo(group);

      L.polyline([pickupLL, riderLL], {
        color: "#059669",
        weight: 5,
        opacity: 0.9,
      }).addTo(group);

      // 1. Studio Pickup Marker
      const pickupIcon = L.divIcon({
        className: "rooh-map-pin",
        html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
          <div style="background:#6D1835;color:#fff;padding:3px 8px;border-radius:999px;font-size:10px;font-weight:700;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.28);border:1.5px solid #fff;">Studio Pickup</div>
          <div style="width:12px;height:12px;border-radius:999px;background:#6D1835;border:2.5px solid #fff;box-shadow:0 2px 5px rgba(0,0,0,0.3);margin-top:2px;"></div>
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });
      L.marker(pickupLL, { icon: pickupIcon })
        .bindPopup(`<b>Pickup Hub</b><br/>${booking.pickupPoint.label}`)
        .addTo(group);

      // 2. Customer Drop Marker
      const dropIcon = L.divIcon({
        className: "rooh-map-pin",
        html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,0);">
          <div style="width:14px;height:14px;border-radius:999px;background:#0F766E;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>
          <div style="background:#0F766E;color:#fff;padding:3px 8px;border-radius:999px;font-size:10px;font-weight:700;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.28);border:1.5px solid #fff;margin-top:3px;">Drop (${booking.dropPoint.pincode || "Customer"})</div>
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });
      L.marker(dropLL, { icon: dropIcon })
        .bindPopup(`<b>Delivery Location</b><br/>${booking.dropPoint.label}`)
        .addTo(group);

      // 3. Live Delivery Rider Marker (pulsing emerald pin)
      const riderFirst = (booking.riderName || "Rider").split(" ")[0];
      const riderIcon = L.divIcon({
        className: "rooh-map-pin",
        html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);z-index:500;">
          <div style="background:#059669;color:#fff;padding:3px 9px;border-radius:999px;font-size:10px;font-weight:800;white-space:nowrap;box-shadow:0 3px 10px rgba(5,150,105,0.45);border:1.5px solid #fff;margin-bottom:3px;">🛵 ${riderFirst} (${booking.progressPercent}%)</div>
          <div style="width:20px;height:20px;border-radius:999px;background:#059669;color:#fff;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;border:3px solid #fff;box-shadow:0 0 0 6px rgba(16,185,129,0.25);">R</div>
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });
      L.marker(riderLL, { icon: riderIcon, zIndexOffset: 600 })
        .bindPopup(
          `<b>${booking.riderName}</b><br/>${booking.vehicleType} (${booking.riderVehicle})<br/>Status: ${booking.statusLabel}`
        )
        .addTo(group);

      if (hasFittedBoundsRef.current !== `${booking.orderId}:${routeKey}`) {
        const bounds = L.latLngBounds([pickupLL, dropLL, riderLL]);
        map.fitBounds(bounds, { padding: [52, 52], maxZoom: 15 });
        hasFittedBoundsRef.current = `${booking.orderId}:${routeKey}`;
      }
    };

    void initMap();

    return () => {
      isMounted = false;
    };
  }, [
    mapMode,
    booking.orderId,
    booking.pickupPoint.lat,
    booking.pickupPoint.lng,
    booking.pickupPoint.label,
    booking.dropPoint.lat,
    booking.dropPoint.lng,
    booking.dropPoint.label,
    booking.dropPoint.pincode,
    booking.riderPoint.lat,
    booking.riderPoint.lng,
    booking.riderName,
    booking.vehicleType,
    booking.riderVehicle,
    booking.statusLabel,
    booking.progressPercent,
    routeKey,
    routePoints,
  ]);

  // Destroy Leaflet instance cleanly when switching to Google tab or unmounting
  useEffect(() => {
    if (mapMode !== "street" && leafletMapRef.current) {
      leafletMapRef.current.remove();
      leafletMapRef.current = null;
      layersGroupRef.current = null;
      hasFittedBoundsRef.current = "";
    }
  }, [mapMode]);

  useEffect(() => {
    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, []);

  const handleFitFullRoute = async () => {
    if (!leafletMapRef.current) return;
    const L = (await import("leaflet")).default;
    const bounds = L.latLngBounds([
      [booking.pickupPoint.lat, booking.pickupPoint.lng],
      [booking.dropPoint.lat, booking.dropPoint.lng],
      [booking.riderPoint.lat, booking.riderPoint.lng],
    ]);
    leafletMapRef.current.fitBounds(bounds, { padding: [52, 52], maxZoom: 15 });
  };

  return (
    <div className="rounded-3xl border border-stone-200 bg-white overflow-hidden shadow-xs">
      {/* Map Header */}
      <div className="px-5 py-3.5 bg-gradient-to-r from-[#1A1618] to-[#3B1222] text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center">
            <Bike className="w-4 h-4 text-emerald-300" />
          </div>
          <div>
            <div className="text-xs font-bold flex items-center gap-2">
              <span>{booking.carrierName}</span>
              <span className="px-2 py-0.5 rounded-full text-[9px] uppercase tracking-wider bg-white/15 text-amber-200">
                {booking.providerMode === "live_api" ? "Live GPS" : "Ready Dispatch"}
              </span>
            </div>
            <div className="text-[11px] text-white/75">
              ID: <span className="font-mono font-bold text-white">{booking.porterOrderId}</span> •{" "}
              {booking.distanceKm} km road route
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>
              {booking.status === "delivered"
                ? "Delivered"
                : booking.etaMins > 0
                ? `ETA ~${booking.etaMins} mins`
                : "Arriving Soon"}
            </span>
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              title="Refresh live location"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            </button>
          )}
        </div>
      </div>

      {/* Real Interactive Street Map Canvas */}
      <div className="relative h-80 sm:h-96 bg-[#F4EFE8] overflow-hidden">
        {mapMode === "google" ? (
          <iframe
            title={`Google Maps Route for Order ${booking.orderId}`}
            src={googleMapsEmbedUrl}
            className="w-full h-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        ) : (
          <>
            <div ref={mapContainerRef} className="w-full h-full z-0" />
            {!mapReady && (
              <div className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-stone-600 bg-[#F4EFE8]">
                Loading live street map...
              </div>
            )}
          </>
        )}

        {/* Top Right Live Status Pill (top-left kept free for Leaflet +/- zoom) */}
        <div className="absolute top-3 right-3 z-[450] px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-xs border border-stone-200 shadow-sm flex items-center gap-2 text-[11px] font-bold text-[#242124]">
          <span
            className={`w-2 h-2 rounded-full ${
              booking.status === "delivered"
                ? "bg-emerald-600"
                : "bg-emerald-500 animate-pulse"
            }`}
          />
          <span>{booking.statusLabel}</span>
        </div>

        {/* Bottom Action Bar */}
        <div className="absolute bottom-3 right-3 left-3 z-[450] flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="inline-flex rounded-xl bg-white/95 border border-stone-200 shadow-sm p-0.5 text-[10px] font-bold pointer-events-auto">
            <button
              type="button"
              onClick={() => setMapMode("street")}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                mapMode === "street"
                  ? "bg-[#6D1835] text-white"
                  : "text-stone-600 hover:text-[#242124]"
              }`}
            >
              Live Street Map
            </button>
            <button
              type="button"
              onClick={() => setMapMode("google")}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                mapMode === "google"
                  ? "bg-[#6D1835] text-white"
                  : "text-stone-600 hover:text-[#242124]"
              }`}
            >
              Google Map Pin
            </button>
          </div>

          <div className="flex items-center gap-1.5 pointer-events-auto">
            {mapMode === "street" && (
              <button
                type="button"
                onClick={handleFitFullRoute}
                className="px-2.5 py-1.5 rounded-xl bg-white/95 hover:bg-white border border-stone-200 shadow-sm text-[11px] font-bold text-stone-700 flex items-center gap-1 cursor-pointer"
                title="Re-center route pins"
              >
                <Crosshair className="w-3.5 h-3.5 text-[#6D1835]" />
                <span className="hidden sm:inline">Fit Route</span>
              </button>
            )}
            <a
              href={booking.trackingUrl || googleMapsDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-xl bg-[#242124] hover:bg-[#3B1222] text-white text-[11px] font-bold shadow-sm flex items-center gap-1.5"
            >
              <Navigation className="w-3 h-3" />
              <span>{booking.trackingUrl ? "Official Porter Live Map" : "Open in Google Maps"}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>

      {/* Bottom Rider & Coordinates Info Bar */}
      <div className="p-4 sm:p-5 bg-stone-50/80 border-t border-stone-200 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-stone-200">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm shrink-0">
              {booking.riderName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#242124] truncate">
                {booking.riderName}
              </div>
              <div className="text-[11px] text-stone-500">
                {booking.vehicleType} • <span className="font-mono">{booking.riderVehicle}</span>
              </div>
            </div>
          </div>

          <a
            href={`tel:${booking.riderPhone.replace(/[^\d+]/g, "")}`}
            className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 shrink-0"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Call</span>
          </a>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-stone-200 flex flex-col justify-center space-y-1 text-[11px]">
          <div className="flex items-center justify-between text-stone-600">
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#6D1835]" /> Drop Zone:
            </span>
            <span className="font-bold text-[#242124] truncate max-w-[200px]">
              {booking.dropPoint.label}
            </span>
          </div>
          <div className="flex items-center justify-between text-stone-500">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Rider GPS:
            </span>
            <span className="font-mono text-[10px]">
              {booking.riderPoint.lat.toFixed(5)}, {booking.riderPoint.lng.toFixed(5)}
            </span>
          </div>
        </div>
      </div>

      {/* Live Event Logs */}
      {booking.events && booking.events.length > 0 && (
        <div className="px-5 py-3 bg-white border-t border-stone-100 flex flex-wrap gap-3 text-[11px]">
          {booking.events.slice(0, 3).map((ev, idx) => (
            <div key={`${ev.status}-${idx}`} className="flex items-center gap-1.5 text-stone-600">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span className="font-semibold text-[#242124]">{ev.label}</span>
              <span className="text-stone-400">
                ({new Date(ev.timestamp).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })})
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
