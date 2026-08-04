import type { Metadata } from "next";
import { Marcellus, IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const marcellus = Marcellus({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-marcellus",
  display: "swap",
});

const plexSans = IBM_Plex_Sans({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-plex-sans",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  weight: ["400", "500"],
  subsets: ["latin"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "HELIOS · Memory",
  description: "The living memory layer of HELIOS. A sky of everything you know.",
  icons: {
    icon: [
      {
        url:
          "data:image/svg+xml," +
          encodeURIComponent(
            `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="3.4" fill="#F2B65A"/><circle cx="16" cy="16" r="8.5" fill="none" stroke="#F2B65A" stroke-opacity="0.35" stroke-width="1"/><circle cx="24.2" cy="9.8" r="1.3" fill="#E6EDF7" fill-opacity="0.9"/><circle cx="7.5" cy="21.5" r="1" fill="#E6EDF7" fill-opacity="0.6"/></svg>`
          ),
        type: "image/svg+xml",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${marcellus.variable} ${plexSans.variable} ${plexMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
