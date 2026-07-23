#!/bin/sh

set -u

timestamp() {
  date -u "+%Y-%m-%dT%H:%M:%SZ"
}

secret="${CRON_SECRET:-}"

secret_file="${CRON_SECRET_FILE:-/run/budger/recurring-cron-secret}"

if [ -z "${secret}" ]; then
  if [ ! -r "${secret_file}" ]; then
    echo \
      "[$(timestamp)] [scheduler] Soubor s CRON_SECRET není dostupný." \
      >&2

    exit 1
  fi

  secret="$(
    cat "${secret_file}"
  )"
fi

if [ -z "${secret}" ]; then
  echo \
    "[$(timestamp)] [scheduler] CRON_SECRET je prázdný." \
    >&2

  exit 1
fi

if [ -z "${RECURRING_RUN_URL:-}" ]; then
  echo \
    "[$(timestamp)] [scheduler] RECURRING_RUN_URL není nastaven." \
    >&2

  exit 1
fi

echo \
  "[$(timestamp)] [scheduler] Spouštím generování pravidelných transakcí."

if response="$(
  curl \
    --silent \
    --show-error \
    --fail-with-body \
    --request POST \
    --header "Authorization: Bearer ${secret}" \
    --header "Content-Type: application/json" \
    --data '{}' \
    --connect-timeout 10 \
    --max-time 300 \
    --retry 5 \
    --retry-delay 10 \
    --retry-connrefused \
    "${RECURRING_RUN_URL}" \
    2>&1
)"; then
  echo \
    "[$(timestamp)] [scheduler] Generování dokončeno: ${response}"

  exit 0
fi

exit_code=$?

echo \
  "[$(timestamp)] [scheduler] Generování selhalo, exit=${exit_code}: ${response}" \
  >&2

exit "${exit_code}"