#!/usr/bin/env bash
# Nightly Ruminjo backup on VPS2: database dump + uploads, with checksums,
# kept for RUMINJO_BACKUP_RETENTION_DAYS (default 14) in ~/backups/ruminjo.
#
#   bash ~/ruminjo-housing/deploy/ruminjo/backup.sh
#
# Restore: pg_restore --clean -d ruminjo < db-*.dump (API stopped), and untar
# uploads-*.tar.gz into the ruminjo_ruminjo_uploads volume.
set -euo pipefail

backup_dir="${RUMINJO_BACKUP_DIR:-$HOME/backups/ruminjo}"
retention_days="${RUMINJO_BACKUP_RETENTION_DAYS:-14}"
db_container="${RUMINJO_DB_CONTAINER:-ruminjo-ruminjo_db-1}"
uploads_volume="${RUMINJO_UPLOADS_VOLUME:-ruminjo_ruminjo_uploads}"
timestamp="$(date -u +%Y%m%dT%H%M%SZ)"

install -d -m 700 "$backup_dir"
db_file="$backup_dir/db-$timestamp.dump"
uploads_file="$backup_dir/uploads-$timestamp.tar.gz"
checksum_file="$backup_dir/sha256-$timestamp.txt"
trap 'rm -f "$db_file.tmp" "$uploads_file.tmp"' EXIT

docker exec "$db_container" pg_dump -U ruminjo -d ruminjo -Fc > "$db_file.tmp"
mv "$db_file.tmp" "$db_file"

docker run --rm -v "$uploads_volume":/uploads:ro alpine tar -czf - -C /uploads . > "$uploads_file.tmp"
mv "$uploads_file.tmp" "$uploads_file"

chmod 600 "$db_file" "$uploads_file"
(cd "$backup_dir" && sha256sum "$(basename "$db_file")" "$(basename "$uploads_file")") > "$checksum_file"
chmod 600 "$checksum_file"

find "$backup_dir" -maxdepth 1 -type f \( -name 'db-*.dump' -o -name 'uploads-*.tar.gz' -o -name 'sha256-*.txt' \) \
  -mtime +"$retention_days" -delete

echo "Ruminjo backup: $(basename "$db_file") ($(du -h "$db_file" | cut -f1)), $(basename "$uploads_file") ($(du -h "$uploads_file" | cut -f1))"
