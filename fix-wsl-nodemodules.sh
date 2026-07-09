#!/bin/bash
# Fix frontend node_modules for WSL
# Run from PowerShell/cmd as Administrator, or:
#   wsl -e bash fix-wsl-nodemodules.sh

FRONTEND="/mnt/c/laragon/www/underpass-mern/frontend"

# Remove problematic Windows-only native binary packages
rm -rf "$FRONTEND/node_modules/@next/swc-win32-x64-msvc" 2>/dev/null
rm -rf "$FRONTEND/node_modules/@tailwindcss/oxide-win32-x64-msvc" 2>/dev/null
rm -rf "$FRONTEND/node_modules/lightningcss-win32-x64-msvc" 2>/dev/null

# Remove everything else
rm -rf "$FRONTEND/node_modules" "$FRONTEND/package-lock.json" 2>/dev/null

# Remove backup folder
rm -rf "$FRONTEND/node_modules_bak" "$FRONTEND/node_modules_old" 2>/dev/null

echo "Cleaned. Run: cd $FRONTEND && npm install --legacy-peer-deps"