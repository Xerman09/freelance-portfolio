import type { Metadata } from "next";
import IotClient from "./IotClient";

export const metadata: Metadata = {
  title: "IoT Systems Demo",
  description:
    "Interactive browser simulations of IoT systems: RFID access control, cold storage monitoring, solar energy telemetry, and an NFC & QR smart Wi-Fi card.",
  alternates: { canonical: "/iot" },
  openGraph: {
    title: "IoT Systems Demo — Erman Ace Cerujano",
    description:
      "Interactive browser simulations of IoT systems: RFID access control, cold storage monitoring, and solar energy telemetry.",
    url: "/iot",
  },
};

export default function IotPage() {
  return <IotClient />;
}
