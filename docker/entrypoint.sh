#!/bin/sh
# Spuštění aplikace v kontejneru.
#
# AUTH_SECRET podepisuje přihlášení. Když není v .env, vygeneruje se při
# prvním startu náhodně a uloží do svazku, takže uživatelé zůstanou
# přihlášení i po restartu. Pevná výchozí hodnota v repozitáři by byla
# nebezpečná – kdokoli by s ní uměl podvrhnout cizí přihlášení.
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
