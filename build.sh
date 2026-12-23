#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
out="${1:-$PWD/build}"
mkdir -p "$out"
out="$(cd "$out" && pwd)"
export CLANG_MODULE_CACHE_PATH="${TMPDIR:-/tmp}/mdview-modules-$UID"
app="$out/mdview.app/Contents"
mkdir -p "$app"/{MacOS,Resources}
cp Info.plist "$app/"
ditto Resources "$app/Resources"
swiftc -O -target arm64-apple-macos13.0 main.swift -o "$app/MacOS/mdview"
codesign --force --sign - "$out/mdview.app"
codesign --verify --strict "$out/mdview.app"
