// A building's lease: one PDF the landlord uploads in Setup. Tenants read it
// alongside their agreement details, and acknowledging the agreement records
// which lease they accepted. Kept in BuildingConfiguration.agreementPolicy.

export interface LeaseDocument {
  documentUrl: string;
  documentFileName: string;
  uploadedAt: string | null;
  uploadedByUserId: string | null;
  uploadedByName: string | null;
}

export const LEASE_DOCUMENT_MAX_BYTES = 15 * 1024 * 1024;

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function readLeaseDocument(agreementPolicy: unknown): LeaseDocument | null {
  if (!agreementPolicy || typeof agreementPolicy !== "object" || Array.isArray(agreementPolicy)) {
    return null;
  }
  const source = agreementPolicy as Record<string, unknown>;
  const documentUrl = text(source.documentUrl);
  if (!documentUrl) {
    return null;
  }
  return {
    documentUrl,
    documentFileName: text(source.documentFileName) ?? "Lease.pdf",
    uploadedAt: text(source.uploadedAt),
    uploadedByUserId: text(source.uploadedByUserId),
    uploadedByName: text(source.uploadedByName)
  };
}

// PDFs start with "%PDF-"; the browser's file type alone can't be trusted.
export function looksLikePdf(bytes: Uint8Array): boolean {
  return (
    bytes.length > 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

export function leaseDocumentFileName(name: unknown): string {
  const base = String(name ?? "")
    .replace(/[\\/]/g, " ")
    .replace(/[^\w .()-]+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
  const withoutExtension = base.replace(/\.pdf$/i, "").trim();
  return `${withoutExtension || "Lease"}.pdf`;
}
