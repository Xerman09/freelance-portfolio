import { ImageResponse } from "next/og";
import { LOGO_PATH } from "@/components/Logo";

// Share card used when the site is linked on LinkedIn, Messenger, etc.
export const alt = "Erman Ace Cerujano — Full-stack Developer & Systems Administrator";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "#000000",
          color: "#f5f0e4",
          fontFamily: "monospace",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg width="72" height="72" viewBox="0 0 120 120">
            <path fill="#d4af37" d={LOGO_PATH} />
          </svg>
          <div style={{ fontSize: 22, color: "#8f8877" }}>Computer Engineer · Rosales, Pangasinan, PH</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 84, fontWeight: 700, letterSpacing: -3, fontFamily: "sans-serif" }}>Erman Ace Cerujano</div>
          <div style={{ fontSize: 36, color: "#d2cbba", marginTop: 12, fontFamily: "sans-serif" }}>
            Full-stack Developer &amp; Systems Administrator
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 24, color: "#aca594" }}>
          <div style={{ width: 48, height: 4, background: "#d4af37" }} />
          ERP · CRM · Healthcare platforms · Linux infrastructure
        </div>
      </div>
    ),
    size
  );
}
