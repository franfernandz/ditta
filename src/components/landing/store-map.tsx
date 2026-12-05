"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export interface MapStore {
  id: string;
  name: string;
  slug: string;
  category: string;
  neighborhood: string;
  province: string;
  latitude: number;
  longitude: number;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function StoreMap({ stores }: { stores: MapStore[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const storesRef = useRef(stores);
  storesRef.current = stores;

  // Evita recrear el mapa cuando cambia el orden o el filtro de texto: solo
  // se reinicia si cambian los locales o sus coordenadas.
  const signature = stores
    .map((store) => `${store.id}:${store.latitude}:${store.longitude}`)
    .join("|");

  useEffect(() => {
    const container = containerRef.current;
    const current = storesRef.current;
    if (!container || current.length === 0) return;

    const map = L.map(container, {
      scrollWheelZoom: false,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    const icon = L.divIcon({
      className: "",
      html: '<span style="display:block;width:18px;height:18px;border-radius:9999px;background:#f887de;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(43,15,39,.35)"></span>',
      iconSize: [18, 18],
      iconAnchor: [9, 9],
      popupAnchor: [0, -10],
    });

    const markers = current.map((store) =>
      L.marker([store.latitude, store.longitude], { icon }).bindPopup(
        `<strong>${escapeHtml(store.name)}</strong><br/>${escapeHtml(
          store.category,
        )} · ${escapeHtml(store.neighborhood)}, ${escapeHtml(
          store.province,
        )}<br/><a href="/${encodeURIComponent(store.slug)}">Ver tienda</a>`,
      ),
    );

    const group = L.featureGroup(markers).addTo(map);

    if (current.length === 1) {
      map.setView([current[0].latitude, current[0].longitude], 13);
    } else {
      map.fitBounds(group.getBounds().pad(0.2));
    }

    return () => {
      map.remove();
    };
  }, [signature]);

  return (
    <div
      ref={containerRef}
      role="application"
      aria-label="Mapa de tiendas filtradas"
      className="h-80 w-full rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-mint)]"
    />
  );
}
