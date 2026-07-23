#!/bin/sh

set -eu

timestamp() {
  date -u "+%Y-%m-%dT%H:%M:%SZ"
}

if [ -z "${CRON_SECRET:-}" ]; then
  echo \
    "[$(timestamp)] [scheduler] CRON_SECRET není nastaven." \
    >&2

  exit 1
fi

case "${CRON_SECRET}" in
  *[!0-9a-fA-F]*)
    echo \
      "[$(timestamp)] [scheduler] CRON_SECRET musí být hexadecimální řetězec." \
      >&2

    exit 1
    ;;
esac

if [ "${#CRON_SECRET}" -lt 64 ]; then
  echo \
    "[$(timestamp)] [scheduler] CRON_SECRET musí mít alespoň 64 znaků." \
    >&2

  exit 1
fi

RECURRING_RUN_URL="${RECURRING_RUN_URL:-http://app:3000/api/internal/recurring-transactions/run}"

CRON_SECRET_FILE="${CRON_SECRET_FILE:-/run/budger/recurring-cron-secret}"

secret_directory="$(
  dirname "${CRON_SECRET_FILE}"
)"

mkdir -p \
  "${secret_directory}"

chmod 700 \
  "${secret_directory}"

# Soubor vytvoříme tak, aby jej mohl číst
# pouze root uvnitř scheduler kontejneru.
umask 077

printf "%s" \
  "${CRON_SECRET}" \
  > "${CRON_SECRET_FILE}"

chmod 600 \
  "${CRON_SECRET_FILE}"

# Klíč už není potřeba držet v prostředí
# procesu, který následně spustí crond.
unset CRON_SECRET

export \
  CRON_SECRET_FILE \
  RECURRING_RUN_URL

cat > /etc/crontabs/root <<EOF
SHELL=/bin/sh
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
CRON_SECRET_FILE=${CRON_SECRET_FILE}
RECURRING_RUN_URL=${RECURRING_RUN_URL}

7 * * * * /usr/local/bin/run-recurring
EOF

chmod 600 \
  /etc/crontabs/root

echo \
  "[$(timestamp)] [scheduler] Provádím okamžitý catch-up."

if ! /usr/local/bin/run-recurring; then
  echo \
    "[$(timestamp)] [scheduler] Okamžitý catch-up selhal. Scheduler bude pokračovat." \
    >&2
fi

echo \
  "[$(timestamp)] [scheduler] Spouštím hodinový cron."

# Vyšší číselná úroveň znamená méně
# podrobný diagnostický výstup.
exec crond \
  -f \
  -l 8 \
  -L /dev/stdout