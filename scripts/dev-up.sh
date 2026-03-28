#!/usr/bin/env bash
set -euo pipefail
docker compose up -d
echo "If wallet is not initialized, run manual bootstrap per README."
