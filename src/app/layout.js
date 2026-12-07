import "./globals.css";

export const metadata = {
  title: { default: "StockMate – Clothing Stock & Order Manager", template: "%s | StockMate" },
  description: "Stock management, online storefront, invoices and order tracking for T-shirt and clothing businesses.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f172a",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+Sinhala:wght@400;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
