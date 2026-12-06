import type { Metadata, Viewport } from "next";
import "./globals.css";
import { aileron, anaktoria, helloParis, ramillas } from "./fonts";
import AppShell from "@/components/AppShell";
import { clearOverdueTargetDates } from "@/lib/mutations";
import { getCollection } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Listo — Wishlist Organizer",
  description:
    "Katalog keinginan pribadi: simpan wishlist, catat tabungan, dan hitung target waktunya. Berjalan lokal dan offline.",
};

export const viewport: Viewport = {
  themeColor: "#1a110b",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Target tanggal yang sudah lewat dilepas supaya barang tampil tanpa target.
  clearOverdueTargetDates();
  const collection = getCollection();

  return (
    <html
      lang="id"
      className={`${aileron.variable} ${ramillas.variable} ${anaktoria.variable} ${helloParis.variable}`}
    >
      <body>
        <AppShell collection={collection}>{children}</AppShell>
      </body>
    </html>
  );
}
