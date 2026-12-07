#!/bin/sh
set -eu

downloader_python="${DOWNLOADER_PYTHON:-python3}"
DOWNLOADER_PORT=8766 "$downloader_python" mini-services/universal-downloader/server.py &
downloader_pid=$!
app_pid=

cleanup() {
    if [ -n "$app_pid" ]; then
        kill "$app_pid" 2>/dev/null || true
        wait "$app_pid" 2>/dev/null || true
    fi
    kill "$downloader_pid" 2>/dev/null || true
    wait "$downloader_pid" 2>/dev/null || true
}

trap cleanup EXIT
trap 'exit 143' TERM
trap 'exit 130' INT

if [ -f server.js ]; then
    node server.js &
else
    node .next/standalone/server.js &
fi
app_pid=$!
wait "$app_pid"
