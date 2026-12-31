#!/bin/sh
# Run from an extracted release with sh install.sh --local .
# Without --local, fetch and verify the versioned release archive.
set -eu
umask 077
version=0.1.0
root=${KINDLY_HOME:-"$HOME/.kindly"}
case "$root" in /*) ;; *) echo "Use an absolute KINDLY_HOME." >&2; exit 1;; esac
if ! command -v node >/dev/null || ! node -e 'process.exit(Number(process.versions.node.split(".")[0])<18?1:0)'; then
  echo "Install Node.js 18 or later, then try again." >&2
  exit 1
fi
mkdir -p "$root/bin" "$root/versions"
bin="$root/bin/kindly"
dest="$root/versions/$version"
if [ -e "$bin" ] || [ -L "$bin" ]; then
  case "$(readlink "$bin" || :)" in ../versions/*/bin/kindly.js) ;; *) echo "Keeping existing $bin. Choose a different KINDLY_HOME." >&2; exit 1;; esac
fi
tmp=$(mktemp -d "$root/.stage.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
trap 'exit 1' HUP INT TERM
mkdir "$tmp/package"
case "${1-}" in
  --local)
    dir=${2:-.}
    for item in bin docs examples src tools studio tests package.json Kindly.html README.md install.sh install.ps1; do
      cp -R "$dir/$item" "$tmp/package/"
    done ;;
  "")
    base="https://github.com/oo2l2l2/kindly/releases/download/v$version"
    archive="kindly-$version.tar.gz"
    fetch() { curl --proto '=https' --proto-redir '=https' --max-time 120 -fsSL "$base/$1" -o "$tmp/$1"; }
    fetch SHA256SUMS.txt
    fetch "$archive"
    expected=$(awk -v name="$archive" '$2 == name {print $1}' "$tmp/SHA256SUMS.txt")
    if command -v sha256sum >/dev/null; then
      actual=$(sha256sum < "$tmp/$archive" | awk '{print $1}')
    else
      actual=$(shasum -a 256 < "$tmp/$archive" | awk '{print $1}')
    fi
    [ -n "$actual" ] && [ "$actual" = "$expected" ] || { echo "Checksum mismatch. Stopped." >&2; exit 1; }
    tar -xzf "$tmp/$archive" -C "$tmp/package" --strip-components 1 ;;
  *) echo "Usage: sh install.sh [--local DIRECTORY]" >&2; exit 1 ;;
esac
chmod +x "$tmp/package/bin/kindly.js"
[ "$(node "$tmp/package/bin/kindly.js" --version)" = "Kindly $version" ]
node "$tmp/package/bin/kindly.js" test "$tmp/package/examples/functions.kindly" >/dev/null
if [ -e "$dest" ]; then
  [ ! -L "$dest" ] && diff -qr "$tmp/package" "$dest" >/dev/null || { echo "$dest exists and differs. Choose a new KINDLY_HOME." >&2; exit 1; }
else
  mv "$tmp/package" "$dest"
fi
ln -s "../versions/$version/bin/kindly.js" "$tmp/kindly"
mv -f "$tmp/kindly" "$bin"
echo "Installed Kindly $version in $root"
echo "Add $root/bin to PATH, then type kindly."
