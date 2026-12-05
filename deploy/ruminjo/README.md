# Ruminjo (ruminjo.org)

Ruminjo is this app run for one landlord under his own name. He asked for a
standalone system and must never see CAPTYN anywhere: his deployment has its
own code checkout, database, uploads, domain, M-PESA and SMS accounts, and the
Ruminjo look. Only the source is shared. Secrets: `~/ruminjo-housing/.env.ruminjo`
on VPS2 (mode 600, not in git). Backups: `backup.sh`, nightly at 01:45 into
`~/backups/ruminjo` (14 days).

| | CAPTYN Housing | Ruminjo |
|---|---|---|
| Code on VPS2 | `~/captyn-housing` | `~/ruminjo-housing` (its own clone) |
| Pages | `public/` | `dist-brands/ruminjo/public` (`npm run build:brand ruminjo`) |
| Look and wording | default | `brands/ruminjo/` |
| API | `captyn_vps2-housing_api-1`, 10.8.0.1:4100 | `ruminjo-ruminjo_api-1`, 10.8.0.1:4110 |
| Database | `housing_db` | `ruminjo_db` |
| Front end served by | VPS6 `edge-housing_web` | VPS6 `edge-landlord_housing_web` |

`npm run build:brand ruminjo` fails if "captyn" is left anywhere in the pages;
`scripts/import-estatedesk.ts` fails if it is left anywhere in the data.

## Releasing to Ruminjo

Separate from CAPTYN Housing deploys, whenever Ruminjo should get a release:

1. VPS2: `cd ~/ruminjo-housing && git pull --ff-only && docker restart ruminjo-ruminjo_api-1`
   (it rebuilds on start, so ruminjo.org's API is down for a few minutes).
2. Here, from a clean checkout of the same commit: `npm run build:public &&
   npm run build:brand ruminjo`, then copy `dist-brands/ruminjo/public` to
   `~/captyn-housing/dist-brands/ruminjo/public`. No restart.

## History

Ruminjo used to run on EstateDesk, a separate fork of this app (`landlord-housing`).
On 2026-12-04 its data was moved in with `scripts/import-estatedesk.ts` (building
ids, upload paths and placeholder emails renamed; leases attached), and on
2026-12-05 EstateDesk was deleted: containers, database, uploads and backups.
