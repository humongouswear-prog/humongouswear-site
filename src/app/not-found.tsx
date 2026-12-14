import "./globals.css";

// Only reached for paths outside the locale routes (the proxy normally prevents this).
export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body style={{ padding: 40, fontFamily: "system-ui, sans-serif" }}>
        <p>
          This page went under. <a href="/en/shop">Back to the shop</a>
        </p>
      </body>
    </html>
  );
}
