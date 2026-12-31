#!/bin/sh
# Open a Kindly prompt in this folder, even when started from Finder.
cd "$(dirname "$0")" || exit 1
for runtime in "$(command -v node || true)" /opt/homebrew/bin/node /usr/local/bin/node /Applications/ChatGPT.app/Contents/Resources/node; do
  if [ -x "$runtime" ] && "$runtime" -e 'process.exit(+process.versions.node.split(".")[0]>=18?0:1)'; then
    exec "$runtime" bin/kindly.js
  fi
done
printf '%s\n' "Install Node.js 18 or newer from https://nodejs.org/ and reopen this file." "Press Enter to close."
read -r answer
