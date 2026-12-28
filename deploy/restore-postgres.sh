#!/usr/bin/env bash
# Verified Backup Restore Script for Buraq Academy
# Usage: ./deploy/restore-postgres.sh /path/to/buraq-YYYY-MM-DD.dump.gpg
set -euo pipefail

ENC_FILE="${1:?Provide path to encrypted .dump.gpg backup file}"
: "${TARGET_DATABASE_URL:?TARGET_DATABASE_URL is required}"
: "${BACKUP_ENCRYPTION_PASSPHRASE:?BACKUP_ENCRYPTION_PASSPHRASE is required}"

TMP_DUMP="$(mktemp /tmp/buraq-restore-XXXXXX.dump)"
trap 'rm -f "$TMP_DUMP"' EXIT

gpg --batch --yes --decrypt \
  --passphrase "$BACKUP_ENCRYPTION_PASSPHRASE" \
  -o "$TMP_DUMP" "$ENC_FILE"

pg_restore --clean --if-exists --no-owner --no-privileges \
  --dbname="$TARGET_DATABASE_URL" "$TMP_DUMP"

echo "[Restore] Database restored successfully from $(basename "$ENC_FILE")"
