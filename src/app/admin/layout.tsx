import type { Metadata, Viewport } from "next";
import { Readex_Pro } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import "../globals.css";

const readex = Readex_Pro({ subsets: ["latin", "arabic"], weight: "variable", display: "swap", variable: "--font-readex" });

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Humongous admin" },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#ffffff" };

/** The admin's own document: English by default, with an Arabic toggle (cookie). */
export default async function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  const locale = await getLocale();
  const messages = await getMessages();
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className={readex.variable}>
      <body className="bg-paper text-ink antialiased">
        <NextIntlClientProvider locale={locale} messages={{ admin: messages.admin }} timeZone="Asia/Amman">
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
