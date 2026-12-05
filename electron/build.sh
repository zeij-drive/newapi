#!/bin/bash

set -e

echo "Building New API Electron App..."

PRODUCT_VERSION=$(cat ../VERSION)
if [[ ! "$PRODUCT_VERSION" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    echo "Invalid product version in ../VERSION: $PRODUCT_VERSION"
    exit 1
fi

echo "Step 1: Building frontend..."
cd ../web
bun install --frozen-lockfile
DISABLE_ESLINT_PLUGIN='true' VITE_REACT_APP_VERSION="$PRODUCT_VERSION" bun run build
cd ../electron
npm version "${PRODUCT_VERSION#v}" --no-git-tag-version --allow-same-version

echo "Step 2: Building Go backend..."
cd ..

if [[ "$OSTYPE" == "darwin"* ]]; then
    echo "Building for macOS..."
    CGO_ENABLED=1 go build -ldflags="-s -w -X github.com/QuantumNous/new-api/common.Version=$PRODUCT_VERSION" -o new-api
    cd electron
    npm install
    npm run build:mac
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    echo "Building for Linux..."
    CGO_ENABLED=1 go build -ldflags="-s -w -X github.com/QuantumNous/new-api/common.Version=$PRODUCT_VERSION" -o new-api
    cd electron
    npm install
    npm run build:linux
elif [[ "$OSTYPE" == "msys" || "$OSTYPE" == "cygwin" || "$OSTYPE" == "win32" ]]; then
    echo "Building for Windows..."
    CGO_ENABLED=1 go build -ldflags="-s -w -X github.com/QuantumNous/new-api/common.Version=$PRODUCT_VERSION" -o new-api.exe
    cd electron
    npm install
    npm run build:win
else
    echo "Unknown OS, building for current platform..."
    CGO_ENABLED=1 go build -ldflags="-s -w -X github.com/QuantumNous/new-api/common.Version=$PRODUCT_VERSION" -o new-api
    cd electron
    npm install
    npm run build
fi

echo "Build complete! Check electron/dist/ for output."
