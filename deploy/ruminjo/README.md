# Ruminjo (ruminjo.org)

Ruminjo is this app run for one landlord under his own name. He asked for a
standalone system and must never see CAPTYN anywhere: his deployment has its
own database, uploads, domain, M-PESA and SMS accounts, and the Ruminjo look.
The code is shared; nothing else is.

| | CAPTYN Housing | Ruminjo |
|---|---|---|
| Pages | `public/` | `dist-brands/ruminjo/public` (`npm run build:brand ruminjo`) |
| Look and wording | default | `brands/ruminjo/` |
| API | `captyn_vps2-housing_api-1`, port 4100 | `ruminjo-ruminjo_api-1`, port 4110 (4111 before the switch) |
| Database | `housing_db` | `ruminjo_db` |
| Front end served by | VPS6 `edge-housing_web` | VPS6 `edge-landlord_housing_web` |

`npm run build:brand ruminjo` fails if "captyn" is left anywhere in the pages;
`scripts/import-estatedesk.ts` fails if it is left anywhere in the data.

## Every release

1. Deploy CAPTYN Housing as usual (`scripts/deploy-vps2.sh`). It rebuilds
   `dist/`, then restarts `ruminjo-ruminjo_api-1` onto it.
2. Here: `npm run build:public && npm run build:brand ruminjo` (node:22 docker).
   The Ruminjo edge serves `dist-brands/ruminjo/public` directly; no restart.

## Cutover from EstateDesk (once)

EstateDesk keeps running untouched until step 6, so ruminjo.org stays up and
going back is only a matter of changing the upstream back.

1. **Release** the brand, lease and import commits to CAPTYN Housing (VPS2
   deploy), then build the pages here: `npm run build:public && npm run
   build:brand ruminjo`.
2. **Secrets.** Add `RUMINJO_DB_PASSWORD=<new>` to `~/landlord-housing/.env` on
   VPS2. Everything else is reused from that file.
3. **Start Ruminjo** (empty database, migrated on start):
   ```
   cd ~/captyn-housing/deploy/ruminjo
   docker compose -p ruminjo --env-file ~/landlord-housing/.env -f docker-compose.vps2.yml up -d
   curl -s http://10.8.0.1:4111/health      # "service":"ruminjo-api"
   ```
4. **Rehearse the import** (nothing is saved):
   ```
   docker compose -p ruminjo ... run --rm --no-deps \
     -e SOURCE_DATABASE_URL=postgresql://landlord_housing:<pw>@<estatedesk db>:5432/landlord_housing \
     -v ~/landlord-housing/public/lease-agreements:/leases:ro \
     ruminjo_api node_modules/.bin/tsx scripts/import-estatedesk.ts --brand RUMINJO \
       --uploads /var/lib/ruminjo/uploads \
       --lease RUMINJO-BLDG-00001=/leases/rosa-tenancy-agreement-2025.pdf \
       --lease RUMINJO-BLDG-00002=/leases/lynas-tenancy-2025.pdf
   ```
   The API container needs to reach EstateDesk's database: attach it to
   `landlord-housing_landlord_housing_network` for the run.
5. **Import for real**: stop `ruminjo_api`, repeat step 4 with `--apply`, then
   copy the uploads, renaming the building folders to match the new ids:
   ```
   docker run --rm -v landlord-housing_landlord_housing_uploads:/from:ro \
     -v ruminjo_ruminjo_uploads:/to alpine sh -c \
     'cp -a /from/. /to/ && cd /to/identity && for d in captyn-bldg-*; do mv "$d" "ruminjo-bldg-${d#captyn-bldg-}"; done'
   ```
   Start `ruminjo_api` again and sign in on http://10.8.0.1:4111 checks:
   both buildings, 76 houses, 8 tenants, leases open.
6. **Switch ruminjo.org.** The main edge nginx is not touched: its upstream
   stays `10.8.0.1:4110`, and Ruminjo takes that port over.
   - VPS2: stop EstateDesk's API (`docker stop landlord-housing-landlord_housing_api-1`),
     add `RUMINJO_API_PORT=4110` to `~/landlord-housing/.env`, and re-run the
     `up -d` from step 3.
   - VPS6 (byg-global `.env`), then recreate only the page server
     (`docker compose ... up -d --no-deps landlord_housing_web`):
     ```
     ESTATEDESK_PUBLIC_DIR=/home/joe/captyn-housing/dist-brands/ruminjo/public
     ESTATEDESK_WEB_CONF=/home/joe/captyn-housing/deploy/ruminjo/web.conf
     ```
   Check ruminjo.org signs in, and view-source shows no "captyn".
7. **Afterwards.** Leave EstateDesk stopped but keep its database and uploads
   volumes for a month, then remove them. Everyone signs in again once
   (sessions are not carried over; cookies are now `ruminjo_*`).

**Going back** before EstateDesk is removed: remove `RUMINJO_API_PORT` and
re-run step 3, start EstateDesk's API, and restore the two VPS6 settings.
