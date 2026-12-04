# Ruminjo (ruminjo.org)

Ruminjo is this app run for one landlord under his own name. He asked for a
standalone system and must never see CAPTYN anywhere: his deployment has its
own code checkout, database, uploads, domain, M-PESA and SMS accounts, and the
Ruminjo look. Only the source is shared.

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

## Setup from EstateDesk (once)

EstateDesk (`~/landlord-housing`) is switched off rather than run alongside.

1. VPS2: `git clone` this repo to `~/ruminjo-housing`; add `RUMINJO_DB_PASSWORD`
   to `~/landlord-housing/.env.vps2` (the rest of the secrets are reused from it).
2. Stop EstateDesk's API (its database stays up for the import), then start
   Ruminjo from `deploy/ruminjo`:
   `docker compose -p ruminjo --env-file ~/landlord-housing/.env.vps2 -f docker-compose.vps2.yml up -d`
3. Import (rehearse first, then `--apply`), with the API container also on
   EstateDesk's network:
   ```
   tsx scripts/import-estatedesk.ts --brand RUMINJO --uploads /var/lib/ruminjo/uploads \
     --lease RUMINJO-BLDG-00001=rosa-tenancy-agreement-2025.pdf \
     --lease RUMINJO-BLDG-00002=lynas-tenancy-2025.pdf
   ```
   Copy the uploads volume, renaming `identity/captyn-bldg-*` to `ruminjo-bldg-*`.
4. VPS6 (byg-global `.env`): `ESTATEDESK_PUBLIC_DIR` and `ESTATEDESK_WEB_CONF`
   point at this repo's `dist-brands/ruminjo/public` and `deploy/ruminjo/web.conf`;
   recreate only `landlord_housing_web`. The main edge nginx is untouched.
5. Keep EstateDesk's database and uploads volumes, stopped, for a month as the
   backup, then remove them.
