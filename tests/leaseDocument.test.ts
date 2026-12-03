import assert from "node:assert/strict";
import test from "node:test";
import { leaseDocumentFileName, looksLikePdf, readLeaseDocument } from "../src/services/leaseDocument.js";

test("reads the lease EstateDesk stored in agreementPolicy", () => {
  assert.deepEqual(
    readLeaseDocument({
      documentUrl: "/lease-agreements/rosa-tenancy-agreement-2025.pdf",
      documentFileName: "ROSA TENANCY AGREEMENT 2025.pdf",
      uploadedAt: "2026-08-08T00:00:00.000Z",
      source: "mounted_default"
    }),
    {
      documentUrl: "/lease-agreements/rosa-tenancy-agreement-2025.pdf",
      documentFileName: "ROSA TENANCY AGREEMENT 2025.pdf",
      uploadedAt: "2026-08-08T00:00:00.000Z",
      uploadedByUserId: null,
      uploadedByName: null
    }
  );
});

test("no lease without a document url", () => {
  assert.equal(readLeaseDocument(null), null);
  assert.equal(readLeaseDocument([]), null);
  assert.equal(readLeaseDocument({ documentFileName: "Lease.pdf" }), null);
});

test("only real PDFs pass", () => {
  assert.equal(looksLikePdf(new TextEncoder().encode("%PDF-1.7\n...")), true);
  assert.equal(looksLikePdf(new TextEncoder().encode("<html>")), false);
  assert.equal(looksLikePdf(new Uint8Array()), false);
});

test("lease file names are cleaned and end in .pdf", () => {
  assert.equal(leaseDocumentFileName("LYNAS TENANCY 2025 (2).pdf"), "LYNAS TENANCY 2025 (2).pdf");
  assert.equal(leaseDocumentFileName("../../etc/passwd"), ".. .. etc passwd.pdf");
  assert.equal(leaseDocumentFileName("<script>.PDF"), "script.pdf");
  assert.equal(leaseDocumentFileName(""), "Lease.pdf");
});
