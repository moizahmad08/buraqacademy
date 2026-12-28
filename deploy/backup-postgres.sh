#!/usr/bin/env bash
# Daily Encrypted Off-Server PostgreSQL Backup Script for Buraq Academy
# Schedule via cron: 0 3 * * * /opt/buraq-academy/deploy/backup-postgres.sh
set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL is required}"
: "${BACKUP_ENCRYPTION_PASSPHRASE:?BACKUP_ENCRYPTION_PASSPHRASE is required}"
: "${OFFSITE_RCLONE_TARGET:?OFFSITE_RCLONE_TARGET (e.g. r2:buraq-backups) is required}"

TIMESTAMP="$(date -u +%Y-%m-%dT%H-%M-%SZ)"
BACKUP_DIR="/var/backups/buraq-academy"
mkdir -p "$BACKUP_DIR"

DUMP_FILE="${BACKUP_DIR}/buraq-${TIMESTAMP}.dump"
ENC_FILE="${DUMP_FILE}.gpg"

# 1. Compressed custom-format PostgreSQL dump
pg_dump --format=custom --no-owner --no-privileges "$DATABASE_URL" -f "$DUMP_FILE"

# 2. Symmetric AES-256 encryption before leaving the VPS
gpg --batch --yes --symmetric --cipher-algo AES256 \
  --passphrase "$BACKUP_ENCRYPTION_PASSPHRASE" \
  -o "$ENC_FILE" "$DUMP_FILE"

# 3. Remove unencrypted dump immediately
shred -u "$DUMP_FILE"

# 4. Upload encrypted backup off-server (Cloudflare R2 / S3 via rclone)
rclone copy "$ENC_FILE" "$OFFSITE_RCLONE_TARGET/daily/"

# 5. Retain 14 days locally
find "$BACKUP_DIR" -name "*.gpg" -mtime +14 -delete

echo "[Backup] Encrypted off-server backup completed: $(basename "$ENC_FILE")"
