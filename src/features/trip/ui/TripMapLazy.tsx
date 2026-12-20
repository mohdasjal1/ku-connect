"use client";

import dynamic from "next/dynamic";

// Leaflet needs `window`: the map is loaded in the browser only (ssr: false), with a sized placeholder so
// the page does not jump while it loads.
export const TripMapLazy = dynamic(() => import("./TripMap").then((m) => m.TripMap), {
  ssr: false,
  loading: () => <div className="kc-trip-leaflet kc-trip-leaflet-loading" aria-hidden="true" />,
});
