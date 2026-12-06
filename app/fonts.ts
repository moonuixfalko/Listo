import localFont from "next/font/local";

/**
 * Font dari folder `font/` milik pemilik proyek, disalin ke public/fonts
 * dan dimuat lokal lewat next/font/local — tanpa CDN, tetap jalan offline.
 */

export const aileron = localFont({
  src: [
    { path: "../public/fonts/aileron-regular.otf", weight: "400", style: "normal" },
    { path: "../public/fonts/aileron-semibold.otf", weight: "600", style: "normal" },
  ],
  variable: "--font-aileron",
  display: "swap",
  fallback: ["Segoe UI", "Arial", "sans-serif"],
});

export const ramillas = localFont({
  src: [
    { path: "../public/fonts/ramillas-regular.ttf", weight: "400", style: "normal" },
    { path: "../public/fonts/ramillas-medium.ttf", weight: "500", style: "normal" },
    { path: "../public/fonts/ramillas-italic.ttf", weight: "400", style: "italic" },
  ],
  variable: "--font-ramillas",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

export const helloParis = localFont({
  src: [
    { path: "../public/fonts/helloparis-light.ttf", weight: "300", style: "normal" },
    { path: "../public/fonts/helloparis-regular.ttf", weight: "400", style: "normal" },
    { path: "../public/fonts/helloparis-medium.ttf", weight: "500", style: "normal" },
  ],
  variable: "--font-helloparis",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

export const anaktoria = localFont({
  src: [{ path: "../public/fonts/anaktoria.otf", weight: "400", style: "normal" }],
  variable: "--font-anaktoria",
  display: "swap",
  fallback: ["Segoe Script", "cursive"],
});
