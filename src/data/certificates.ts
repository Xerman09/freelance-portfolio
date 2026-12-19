import { Certificate } from "./types";

import data from "./data.json";

export const certificates: Certificate[] = data.certificates as Certificate[];

export function getCertificateById(id: string): Certificate | undefined {
  return certificates.find(c => c.id === id);
}
