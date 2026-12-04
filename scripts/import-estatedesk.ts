// Moves a landlord's EstateDesk database (the old landlord-housing fork) into a
// new deployment of this app that has no buildings yet, e.g. Ruminjo:
//
//   SOURCE_DATABASE_URL=<estatedesk> DATABASE_URL=<new, migrated, empty> \
//     tsx scripts/import-estatedesk.ts --brand RUMINJO \
//       [--lease RUMINJO-BLDG-00001=rosa.pdf --lease RUMINJO-BLDG-00002=lynas.pdf] \
//       [--uploads /var/lib/housing/uploads] [--apply]
//
// Without --apply everything runs inside a transaction that is rolled back, so
// a run is a rehearsal. The source is only read. Stop the new deployment's API
// for --apply: it keeps saved state in memory and would write it back over the
// import. Saved state the API wrote on its first start is replaced.
//
// - Building ids CAPTYN-BLDG-n become <BRAND>-BLDG-n everywhere they appear
//   (ids, room links, payment references, upload paths, saved state), and
//   placeholder emails move to <brand>.local. The new database must not say
//   "captyn" anywhere afterwards; the run fails if it does.
// - The one landlord account becomes the owner of every building.
// - Rent overpaid (a negative balance in EstateDesk) becomes credit.
// - Not carried over: sessions (everyone signs in again) and EstateDesk's own
//   WiFi packages (tenants use CAPTYN WiFi).
// - --lease uploads a building's lease PDF (copied into --uploads).
//
// Upload files are not copied here: copy the old uploads volume and rename its
// identity/captyn-bldg-* folders to <brand>-bldg-* to match.

import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const args = process.argv.slice(2);
const option = (name: string) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
};
const apply = args.includes("--apply");
const BRAND = (option("--brand") ?? "").toUpperCase();
if (!/^[A-Z]+$/.test(BRAND) || BRAND === "CAPTYN") {
  throw new Error("Pass --brand, e.g. --brand RUMINJO");
}
const brand = BRAND.toLowerCase();
const uploadsDir = option("--uploads");
const leases = args
  .flatMap((value, index) => (args[index - 1] === "--lease" ? [value] : []))
  .map((value) => {
    const [buildingId, file] = value.split("=");
    if (!buildingId || !file) throw new Error(`--lease ${value}: use BUILDING-ID=file.pdf`);
    return { buildingId, file };
  });

const source = new PrismaClient({ datasourceUrl: process.env.SOURCE_DATABASE_URL });
const target = new PrismaClient();

// Every place EstateDesk data names CAPTYN, as found in the Ruminjo data.
const RENAMES: Array<[RegExp, string]> = [
  [/CAPTYN-BLDG-/g, `${BRAND}-BLDG-`],
  [/captyn-bldg-/g, `${brand}-bldg-`],
  [/CAPTYNBLDG/g, `${BRAND}BLDG`],
  [/\.captyn\.local\b/g, `.${brand}.local`],
  [/@captyn\.admin\b/g, `@${brand}.admin`]
];

// Copied in this order (parents first). A table missing from this list or from
// SKIPPED stops the run, so schema drift is looked at, not guessed.
const TABLES = [
  "HousingUser",
  "Building",
  "BuildingConfiguration",
  "HouseUnit",
  "Tenancy",
  "TenantAgreement",
  "TenantAgreementAcknowledgment",
  "TenantAgreementDraft",
  "TenantApplication",
  "StaffBuildingAssignment",
  "LandlordAccessRequest",
  "HouseholdMemberRegistry",
  "RoomAccountAuditEvent",
  "RoomBillingHold",
  "ResidentMoveOutSettlement",
  "RoomRentDefault",
  "Incident",
  "MaintenanceRecord",
  "VacancySnapshot",
  "AppState"
];
const SKIPPED = new Set(["_prisma_migrations", "UserSession", "BuildingWifiPackage", "ResidentAccessChallenge"]);
// Source columns the new schema doesn't have, and why that's fine.
const DROPPED_COLUMNS: Record<string, string[]> = {
  StaffBuildingAssignment: ["assignedByUserId", "note", "updatedAt"], // who/when assigned
  TenantAgreement: ["verifiedAt", "verifiedByUserId", "verifiedByName"] // acceptedAt/By hold it
};
const SKIPPED_STATE_KEYS = new Set(["wifi_access_v1"]);

type Row = Record<string, unknown>;

async function columns(client: PrismaClient, table: string): Promise<string[]> {
  const rows = await client.$queryRaw<Array<{ column_name: string }>>`
    select column_name from information_schema.columns
    where table_schema = 'public' and table_name = ${table}`;
  return rows.map((row) => row.column_name);
}

async function tables(client: PrismaClient): Promise<string[]> {
  const rows = await client.$queryRaw<Array<{ table_name: string }>>`
    select table_name from information_schema.tables
    where table_schema = 'public' and table_type = 'BASE TABLE'`;
  return rows.map((row) => row.table_name);
}

function rename(row: Row): Row {
  const text = RENAMES.reduce((value, [from, to]) => value.replace(from, to), JSON.stringify(row));
  return JSON.parse(text) as Row;
}

// EstateDesk kept overpaid rent as a negative balance; this app keeps credit.
function rentLedger(value: unknown): unknown {
  const state = value as { records?: Row[] };
  for (const record of state?.records ?? []) {
    const balance = Math.round(Number(record.balanceKsh ?? 0));
    if (balance < 0) {
      record.creditKsh = Math.round(Number(record.creditKsh ?? 0)) - balance;
      record.balanceKsh = 0;
    }
  }
  return state;
}

async function main() {
  const sourceTables = (await tables(source)).filter((table) => !SKIPPED.has(table));
  const unknown = sourceTables.filter((table) => !TABLES.includes(table));
  if (unknown.length > 0) {
    throw new Error(`EstateDesk has tables this import doesn't know: ${unknown.join(", ")}`);
  }
  if ((await target.building.count()) > 0) {
    throw new Error("The target database already has buildings. Import only into an empty database.");
  }

  const landlords = await source.$queryRaw<Array<{ id: string }>>`
    select id from "HousingUser" where role = 'landlord' and status = 'active'`;
  if (landlords.length !== 1) {
    throw new Error(`Expected one active landlord in EstateDesk, found ${landlords.length}.`);
  }
  const ownerId = landlords[0].id;

  const report: string[] = [];
  await target.$transaction(
    async (tx) => {
      for (const table of TABLES) {
        if (!sourceTables.includes(table)) {
          continue;
        }
        const sourceColumns = await columns(source, table);
        const targetColumns = new Set(await columns(target, table));
        const dropped = sourceColumns.filter((column) => !targetColumns.has(column));
        const unexpected = dropped.filter((column) => !(DROPPED_COLUMNS[table] ?? []).includes(column));
        if (unexpected.length > 0) {
          throw new Error(`${table}: new schema has no ${unexpected.join(", ")}`);
        }
        const kept = sourceColumns.filter((column) => targetColumns.has(column));

        let rows = (await source.$queryRawUnsafe<Row[]>(`select * from "${table}"`)).map(rename);
        if (table === "Building") {
          rows = rows.map((row) => ({ ...row, landlordUserId: ownerId }));
        }
        if (table === "AppState") {
          rows = rows
            .filter((row) => !SKIPPED_STATE_KEYS.has(String(row.key)))
            .map((row) => (row.key === "rent_ledger_v1" ? { ...row, value: rentLedger(row.value) } : row));
        }
        if (rows.length === 0) {
          continue;
        }

        const list = kept.map((column) => `"${column}"`).join(", ");
        const json = JSON.stringify(
          rows.map((row) => Object.fromEntries(kept.map((column) => [column, row[column]])))
        );
        // AppState keys the new API already created hold its empty defaults.
        const onConflict =
          table === "AppState"
            ? ` on conflict ("key") do update set "value" = excluded."value", "updatedAt" = excluded."updatedAt"`
            : "";
        const inserted = await tx.$executeRawUnsafe(
          `insert into "${table}" (${list}) select ${list} from json_populate_recordset(null::"${table}", $1::json)${onConflict}`,
          json
        );
        report.push(`${table}: ${inserted}${dropped.length ? ` (left out ${dropped.join(", ")})` : ""}`);
      }

      for (const lease of leases) {
        const building = await tx.building.findUnique({ where: { id: lease.buildingId } });
        if (!building) throw new Error(`--lease: no building ${lease.buildingId}`);
        const folder = ["leases", lease.buildingId.toLowerCase()];
        const fileName = path.basename(lease.file);
        if (apply && uploadsDir) {
          await mkdir(path.join(uploadsDir, ...folder), { recursive: true });
          await copyFile(lease.file, path.join(uploadsDir, ...folder, fileName));
        }
        await tx.buildingConfiguration.update({
          where: { buildingId: lease.buildingId },
          data: {
            agreementPolicy: {
              documentUrl: `/${path.posix.join("uploads", ...folder, encodeURIComponent(fileName))}`,
              documentFileName: fileName,
              uploadedAt: new Date().toISOString(),
              uploadedByUserId: null,
              uploadedByName: null
            }
          }
        });
        report.push(`Lease for ${lease.buildingId}: ${fileName}${apply && uploadsDir ? "" : " (file not copied)"}`);
      }

      const leftovers: string[] = [];
      for (const table of await tables(tx as unknown as PrismaClient)) {
        if (table === "_prisma_migrations") continue;
        const [{ count }] = await tx.$queryRawUnsafe<Array<{ count: bigint }>>(
          `select count(*) as count from "${table}" t where t::text ilike '%captyn%'`
        );
        if (count > 0n) leftovers.push(`${table}: ${count}`);
      }
      if (leftovers.length > 0) {
        throw new Error(`"captyn" is still in the new data (${leftovers.join(", ")}). Nothing was saved.`);
      }

      if (!apply) {
        throw new RollbackForRehearsal();
      }
    },
    { timeout: 120_000 }
  ).catch((error) => {
    if (!(error instanceof RollbackForRehearsal)) throw error;
  });

  console.log(report.join("\n"));
  console.log(apply ? "Imported." : "Rehearsal only: nothing was saved. Add --apply to import.");
}

class RollbackForRehearsal extends Error {}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await source.$disconnect();
    await target.$disconnect();
  });
