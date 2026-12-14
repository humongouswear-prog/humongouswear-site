"use client";

// Last resort when even the page layout fails. Plain and bilingual; no app code that could fail again.
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: "64px 24px", fontFamily: "system-ui, sans-serif", color: "#000", background: "#fff" }}>
        <h1 style={{ fontWeight: 200, fontSize: 40, margin: 0 }}>Something went wrong on our side.</h1>
        <p lang="ar" dir="rtl" style={{ fontSize: 22, textAlign: "start" }}>
          حدث خطأ من جهتنا.
        </p>
        <p>
          <button type="button" onClick={reset} style={{ minHeight: 44, padding: "0 20px", borderRadius: 999, border: "1.5px solid #000", background: "#000", color: "#fff", fontSize: 16 }}>
            Try again / حاول مرة أخرى
          </button>
        </p>
        <p>
          <a href="https://wa.me/962797233886" style={{ color: "#000" }}>
            WhatsApp +962 79 723 3886
          </a>
        </p>
      </body>
    </html>
  );
}
