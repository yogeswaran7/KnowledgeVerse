import type { Metadata, Viewport } from "next";
import "./style.css";
export const metadata: Metadata = {
  title: "KnowledgeVerse · அறிவுத் தீவு",
  description:
    "தமிழில் கற்று, ஆங்கிலத்தில் பயின்று, உங்கள் அறிவுத் தீவை உருவாக்குங்கள்.",
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#faf8f4",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ta">
      <body>{children}</body>
    </html>
  );
}
