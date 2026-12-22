"use client";

import React, { useMemo, useState } from "react";
import {
  MapPin,
  Navigation,
  Phone,
  Bike,
  ExternalLink,
  RefreshCw,
  Clock,
  ZoomIn,
  ZoomOut,
  CheckCircle2,
} from "lucide-react";
import { PorterBookingRecord } from "@/lib/shipping/porter";

interface PorterLiveMapProps {
  booking: PorterBookingRecord;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export default function PorterLiveMap({
  booking,
  onRefresh,
  isRefreshing = false,
}: PorterLiveMapProps) {
  const [zoom, setZoom] = useState(1);
  const [mapMode, setMapMode] = useState<"google" | "radar">("google");

  const projected = useMemo(() => {
    const pts = [booking.pickupPoint, booking.dropPoint, booking.riderPoint];
    const lats = pts.map((p) => p.lat);
    const lngs = pts.map((p) => p.lng);

    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    const padLat = Math.max(0.02, (maxLat - minLat) * 0.35);
    const padLng = Math.max(0.025, (maxLng - minLng) * 0.35);

    const latSpan = maxLat - minLat + padLat * 2;
    const lngSpan = maxLng - minLng + padLng * 2;

    const toSvg = (lat: number, lng: number) => ({
      x: ((lng - (minLng - padLng)) / lngSpan) * 600,
      y: (1 - (lat - (minLat - padLat)) / latSpan) * 320,
    });

    const pickup = toSvg(booking.pickupPoint.lat, booking.pickupPoint.lng);
    const drop = toSvg(booking.dropPoint.lat, booking.dropPoint.lng);
    const rider = toSvg(booking.riderPoint.lat, booking.riderPoint.lng);
    const ctrlX = (pickup.x + drop.x) / 2 + (drop.y - pickup.y) * 0.14;
    const ctrlY = (pickup.y + drop.y) / 2 - (drop.x - pickup.x) * 0.14;

    return { pickup, drop, rider, ctrlX, ctrlY };
  }, [booking]);

  const googleMapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&origin=${booking.pickupPoint.lat},${booking.pickupPoint.lng}&destination=${booking.dropPoint.lat},${booking.dropPoint.lng}&travelmode=two_wheeler`;
  const googleMapsEmbedUrl = `https://maps.google.com/maps?saddr=${booking.pickupPoint.lat},${booking.pickupPoint.lng}&daddr=${booking.dropPoint.lat},${booking.dropPoint.lng}&output=embed`;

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
                {booking.providerMode === "live_api" ? "Live Porter API" : "NCR Sandbox Preview"}
              </span>
            </div>
            <div className="text-[11px] text-white/75">
              ID: <span className="font-mono font-bold text-white">{booking.porterOrderId}</span> •{" "}
              {booking.distanceKm} km route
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

      {/* Interactive Google Map + Live Rider Radar */}
      <div className="relative h-72 sm:h-80 bg-[#F4EFE8] overflow-hidden select-none">
        {mapMode === "google" ? (
          <iframe
            title={`Google Maps Route for Order ${booking.orderId}`}
            src={googleMapsEmbedUrl}
            className="w-full h-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        ) : (
          <svg
            viewBox="0 0 600 320"
            className="w-full h-full transition-transform duration-300"
            style={{ transform: `scale(${zoom})`, transformOrigin: "center center" }}
          >
          {/* NCR Grid & Roads Backdrop */}
          <defs>
            <pattern id="ncrGrid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="#E4DDD3"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="600" height="320" fill="url(#ncrGrid)" />

          {/* Arterial NCR Ring Road / Highway Style Lines */}
          <path
            d="M 0 245 Q 240 190 600 115"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="8"
            opacity="0.85"
          />
          <path
            d="M 120 0 Q 260 155 470 320"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="6"
            opacity="0.75"
          />
          <path
            d="M 40 70 Q 320 40 560 225"
            fill="none"
            stroke="#E7DFD3"
            strokeWidth="5"
          />

          {/* Full Planned Route Dashed Line */}
          <path
            d={`M ${projected.pickup.x} ${projected.pickup.y} Q ${projected.ctrlX} ${projected.ctrlY} ${projected.drop.x} ${projected.drop.y}`}
            fill="none"
            stroke="#94A3B8"
            strokeWidth="3.5"
            strokeDasharray="8 6"
          />

          {/* Active Travelled Route Line */}
          <line
            x1={projected.pickup.x}
            y1={projected.pickup.y}
            x2={projected.rider.x}
            y2={projected.rider.y}
            stroke="#10B981"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Studio Pickup Pin */}
          <g transform={`translate(${projected.pickup.x}, ${projected.pickup.y})`}>
            <circle r="11" fill="#6D1835" stroke="#FFFFFF" strokeWidth="3" />
            <circle r="3.5" fill="#FFFFFF" />
            <rect x="-52" y="-32" width="104" height="18" rx="6" fill="#242124" opacity="0.9" />
            <text
              x="0"
              y="-20"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="9"
              fontWeight="bold"
            >
              Studio Hub (Pickup)
            </text>
          </g>

          {/* Customer Drop Pin */}
          <g transform={`translate(${projected.drop.x}, ${projected.drop.y})`}>
            <circle r="12" fill="#0F766E" stroke="#FFFFFF" strokeWidth="3" />
            <circle r="4" fill="#FFFFFF" />
            <rect x="-54" y="16" width="108" height="18" rx="6" fill="#0F766E" opacity="0.95" />
            <text
              x="0"
              y="28"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="9"
              fontWeight="bold"
            >
              Your Drop ({booking.dropPoint.pincode || "NCR"})
            </text>
          </g>

          {/* Live Pulsing Porter Rider Pin */}
          <g transform={`translate(${projected.rider.x}, ${projected.rider.y})`}>
            <circle r="22" fill="#10B981" opacity="0.22">
              <animate attributeName="r" values="14;26;14" dur="2s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.35;0.08;0.35" dur="2s" repeatCount="indefinite" />
            </circle>
            <circle r="12" fill="#059669" stroke="#FFFFFF" strokeWidth="3" />
            <text x="0" y="3.5" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="bold">
              P
            </text>
            <rect x="-52" y="-34" width="104" height="18" rx="9" fill="#059669" />
            <text x="0" y="-22" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="bold">
              Porter Rider ({booking.progressPercent}%)
            </text>
          </g>
        </svg>
        )}

        {/* Top Left Live Status Pill */}
        <div className="absolute top-3 left-3 px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-xs border border-stone-200 shadow-sm flex items-center gap-2 text-[11px] font-bold text-[#242124]">
          <span
            className={`w-2 h-2 rounded-full ${
              booking.status === "delivered"
                ? "bg-emerald-600"
                : "bg-emerald-500 animate-pulse"
            }`}
          />
          <span>{booking.statusLabel}</span>
        </div>

        {/* Bottom Right Map Mode Switcher + Google Maps Link */}
        <div className="absolute bottom-3 right-3 flex flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-xl bg-white/95 border border-stone-200 shadow-sm p-0.5 text-[10px] font-bold">
            <button
              type="button"
              onClick={() => setMapMode("google")}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                mapMode === "google"
                  ? "bg-[#6D1835] text-white"
                  : "text-stone-600 hover:text-[#242124]"
              }`}
            >
              Google Map
            </button>
            <button
              type="button"
              onClick={() => setMapMode("radar")}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                mapMode === "radar"
                  ? "bg-[#6D1835] text-white"
                  : "text-stone-600 hover:text-[#242124]"
              }`}
            >
              Rider Radar
            </button>
          </div>
          {mapMode === "radar" && (
            <>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                className="w-8 h-8 rounded-xl bg-white/95 border border-stone-200 shadow-sm flex items-center justify-center text-stone-700 hover:text-[#6D1835] cursor-pointer"
                title="Zoom out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.75, Number((z + 0.25).toFixed(2))))}
                className="w-8 h-8 rounded-xl bg-white/95 border border-stone-200 shadow-sm flex items-center justify-center text-stone-700 hover:text-[#6D1835] cursor-pointer"
                title="Zoom in"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </>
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
              {booking.riderPoint.lat}, {booking.riderPoint.lng}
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
