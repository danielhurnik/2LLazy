import { normalizeText } from "@/lib/text";
import { czechCityName } from "../normalize";

export function cityAsPathSegment(city: string): string {
  const slug = normalizeText(czechCityName(city) ?? city).replace(/\s+/g, "-");
  return slug ? `${slug}/` : "";
}
