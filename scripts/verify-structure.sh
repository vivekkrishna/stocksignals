#!/bin/bash

# Verification script for the new package structure

echo "🔍 Verifying Stock Trading Assistant Package Structure"
echo "=================================================="

# Check if all required directories exist
echo "📁 Checking directory structure..."

required_dirs=(
    "common-utils/src"
    "common-utils/unit-tests"
    "common-utils/integ-tests"
    "backend/src"
    "backend/unit-tests"
    "backend/integ-tests"
    "frontend/src"
    "frontend/unit-tests"
    "frontend/integ-tests"
    "scripts"
    "docs"
    "research"
    ".kiro/specs"
)

for dir in "${required_dirs[@]}"; do
    if [ -d "$dir" ]; then
        echo "  ✅ $dir"
    else
        echo "  ❌ $dir (missing)"
    fi
done

# Check if all required package.json files exist
echo ""
echo "📦 Checking package.json files..."

required_packages=(
    "package.json"
    "common-utils/package.json"
    "backend/package.json"
    "frontend/package.json"
)

for pkg in "${required_packages[@]}"; do
    if [ -f "$pkg" ]; then
        echo "  ✅ $pkg"
    else
        echo "  ❌ $pkg (missing)"
    fi
done

# Check if key source files exist
echo ""
echo "🔧 Checking key source files..."

key_files=(
    "common-utils/src/index.ts"
    "common-utils/src/types/Signal.ts"
    "common-utils/src/interfaces/ISignalDataSource.ts"
    "backend/src/server.ts"
    "backend/src/di/container.ts"
    "backend/src/services/SignalService.ts"
    "frontend/src/App.tsx"
    "frontend/src/components/SignalCard.tsx"
    "scripts/start-server.sh"
)

for file in "${key_files[@]}"; do
    if [ -f "$file" ]; then
        echo "  ✅ $file"
    else
        echo "  ❌ $file (missing)"
    fi
done

# Check workspace configuration
echo ""
echo "🏗️ Checking workspace configuration..."

if grep -q '"workspaces"' package.json; then
    echo "  ✅ Root package.json has workspaces configuration"
else
    echo "  ❌ Root package.json missing workspaces configuration"
fi

# Check if common-utils is referenced as dependency
echo ""
echo "🔗 Checking package dependencies..."

if grep -q '@stock-trading-assistant/common-utils' backend/package.json; then
    echo "  ✅ Backend depends on common-utils"
else
    echo "  ❌ Backend missing common-utils dependency"
fi

if grep -q '@stock-trading-assistant/common-utils' frontend/package.json; then
    echo "  ✅ Frontend depends on common-utils"
else
    echo "  ❌ Frontend missing common-utils dependency"
fi

# Check if old src directory is gone
echo ""
echo "🧹 Checking cleanup..."

if [ ! -d "src" ]; then
    echo "  ✅ Old src directory removed"
else
    echo "  ❌ Old src directory still exists"
fi

echo ""
echo "🎉 Structure verification complete!"
echo ""
echo "Next steps:"
echo "  1. Run 'npm install' to install all workspace dependencies"
echo "  2. Run 'npm run build' to build all packages"
echo "  3. Run 'npm run start:backend' to start the backend server"
echo "  4. Run 'npm run start:frontend' to start the frontend"