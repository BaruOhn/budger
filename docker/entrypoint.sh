#!/bin/sh
# AUTH_SECRET podepisuje přihlášení. Když není v .env, vygenerujeme ho při
# prvním startu náhodně a uložíme do svazku, takže uživatelé zůstanou
# přihlášení i po restartu.
set -e

SECRET_FILE=/app/data/auth-secret

if [ -z "$AUTH_SECRET" ]; then
  if [ ! -s "$SECRET_FILE" ]; then
    mkdir -p /app/data
    umask 077
    node -e 'process.stdout.write(require("node:crypto").randomBytes(32).toString("base64"))' > "$SECRET_FILE"
    echo "AUTH_SECRET nebyl nastaven, vygeneroval se nový."
  fi

  AUTH_SECRET="$(cat "$SECRET_FILE")"
  export AUTH_SECRET
fi

exec "$@"
