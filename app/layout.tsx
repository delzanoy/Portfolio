import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import localFont from "next/font/local";
import { LazyMotion, domMax } from "framer-motion";
import Script from "next/script";
import "./globals.css";
import MuseumBackground from "./components/MuseumBackground";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument",
  weight: "400",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const tasaOrbiter = localFont({
  src: "../public/font/TASAOrbiter-VariableFont_wght.ttf",
  variable: "--font-tasa",
});

export const metadata: Metadata = {
  title: "Delanoy | Product Designer",
  description: "Product Designer & Builder portfolio",
};

// If one of the site's scripts fails to load (a page cached from before a deploy
// asking for files the deploy removed), reload once to get the current page,
// instead of leaving a black screen until the visitor refreshes. At most once
// every 30s, so a real outage can't loop.
const RELOAD_ON_MISSING_SCRIPT = `addEventListener('error', function (e) {
  var s = e.target;
  if (!s || s.tagName !== 'SCRIPT' || (s.src || '').indexOf('/_next/static/') < 0) return;
  try {
    var last = Number(sessionStorage.getItem('missing-script-reload')) || 0;
    if (Date.now() - last < 30000) return;
    sessionStorage.setItem('missing-script-reload', String(Date.now()));
  } catch (_) { return; }
  location.reload();
}, true);`;



export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: RELOAD_ON_MISSING_SCRIPT }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} ${tasaOrbiter.variable} antialiased`}
      >
        <LazyMotion features={domMax}>
          <MuseumBackground className="fixed inset-0 z-0" />
          <div className="relative z-10">
            {children}
          </div>
        </LazyMotion>
        {/* Umami: cookieless analytics, counted on the live domain only (see app/lib/analytics.ts) */}
        <Script
          src="https://cloud.umami.is/script.js"
          data-website-id="ddc8d625-faa0-4425-b6f6-c1c2eb019595"
          data-domains="delanoy.fyi,www.delanoy.fyi"
          strategy="afterInteractive"
        />
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=G-2P4F6X9XB8`}
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());

            gtag('config', 'G-2P4F6X9XB8');
          `}
        </Script>
      </body>
    </html>
  );
}
