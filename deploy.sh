#!/usr/bin/env bash
set -euo pipefail

APP_NAME="fortune600-backend"
ECOSYSTEM_FILE="ecosystem.config.js"

printf "\n[1/5] Pulling latest code...\n"
git pull

printf "\n[2/5] Installing dependencies...\n"
npm install

printf "\n[3/5] Building project...\n"
npm run build

printf "\n[4/5] Restarting PM2 app...\n"
if pm2 describe "$APP_NAME" >/dev/null 2>&1; then
  pm2 restart "$APP_NAME" --update-env
else
  pm2 start "$ECOSYSTEM_FILE" --env production
fi

printf "\n[5/5] Saving PM2 process list...\n"
pm2 save

printf "\n✅ Deploy completed successfully.\n"
