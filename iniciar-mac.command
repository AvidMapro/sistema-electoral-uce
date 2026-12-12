#!/bin/bash
set -e
cd "$(dirname "$0")"

echo "==============================================================="
echo "  Sistema Electoral Universitario (UCE) — Lanzador macOS"
echo "==============================================================="

if ! command -v node >/dev/null 2>&1; then
  echo "ERROR: No se encontro Node.js. Descarguelo en https://nodejs.org"
  read -p "Presione Enter para salir..."
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "Instalando dependencias por primera vez..."
  npm install
fi

if [ ! -f "dist/index.html" ]; then
  echo "Compilando interfaz web..."
  npm run build
fi

echo "Abriendo navegador en http://localhost:3000 ..."
(sleep 2 && open "http://localhost:3000") &

npm start
