import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const inter = localFont({
  src: "./fonts/InterVariable.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "SPMB SMPN 19 Makassar",
    template: "%s · SPMB SMPN 19 Makassar",
  },
  description:
    "Sistem Penerimaan Murid Baru UPT SPF SMP Negeri 19 Makassar — pendaftaran online, cek hasil seleksi, dan unduh bukti pendaftaran.",
  applicationName: "SPMB SMPN 19 Makassar",
};

export const viewport: Viewport = {
  themeColor: "#0b5fef",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
