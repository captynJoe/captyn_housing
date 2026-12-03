// Who this deployment is. The same code runs more than one housing product
// (each with its own database and domain), so anything a landlord, tenant or
// SMS can see names the brand from here. Defaults are CAPTYN Housing's.

function setting(name: string, fallback: string): string {
  return String(process.env[name] ?? "").trim() || fallback;
}

// Shown in SMS and other text people read, e.g. "CAPTYN Housing".
export const BRAND_NAME = setting("HOUSING_BRAND_NAME", "CAPTYN Housing");

// Lower-case name for files and service ids, e.g. "captyn-housing".
export const BRAND_SLUG = setting("HOUSING_BRAND_SLUG", "captyn-housing");

// New buildings get ids like CAPTYN-BLDG-00001.
export const BUILDING_ID_PREFIX = setting("HOUSING_BUILDING_ID_PREFIX", "CAPTYN-BLDG");

// Domain for placeholder emails given to accounts that sign in by phone.
export const INTERNAL_EMAIL_DOMAIN = setting("HOUSING_INTERNAL_EMAIL_DOMAIN", "captyn.local");

export function formatBuildingId(sequence: number): string {
  return `${BUILDING_ID_PREFIX}-${String(sequence).padStart(5, "0")}`;
}

export function parseBuildingIdSequence(id: string): number | null {
  const prefix = BUILDING_ID_PREFIX.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(`^${prefix}-(\\d{5})$`).exec(id);
  return match ? Number(match[1]) : null;
}
