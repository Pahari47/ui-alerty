#!/bin/bash
set -euo pipefail

cd /opt/alertify/frontend

npm ci
npm run build
sudo systemctl restart alertify-web
