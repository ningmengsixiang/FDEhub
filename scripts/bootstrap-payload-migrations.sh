#!/usr/bin/env bash
set -euo pipefail

mkdir -p src/migrations

npm run payload:migrate:create -- --force-accept-warning

if ! find src/migrations -maxdepth 1 -type f -name '*.ts' ! -name 'index.ts' | grep -q .; then
  echo "Payload did not generate a migration file in src/migrations."
  exit 1
fi

npm run payload:migrate
