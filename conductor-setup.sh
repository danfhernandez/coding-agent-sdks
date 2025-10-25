#!/bin/bash

set -e  # Exit on error

echo "🔧 Starting Conductor workspace setup..."

# Check if pnpm is installed
if ! command -v pnpm &> /dev/null; then
    echo "❌ Error: pnpm is not installed"
    echo "Please install pnpm globally: npm install -g pnpm"
    exit 1
fi

echo "✅ pnpm found: $(pnpm --version)"

# Install dependencies
echo "📦 Installing dependencies..."
pnpm install

# Copy .env file if it exists in the root repo
if [ -n "$CONDUCTOR_ROOT_PATH" ] && [ -f "$CONDUCTOR_ROOT_PATH/.env" ]; then
    echo "📄 Copying .env file from root repository..."
    cp "$CONDUCTOR_ROOT_PATH/.env" .env
    echo "✅ .env file copied successfully"
elif [ -f "$CONDUCTOR_ROOT_PATH/.env.example" ]; then
    echo "📄 Copying .env.example as template..."
    cp "$CONDUCTOR_ROOT_PATH/.env.example" .env
    echo "⚠️  Please update .env with your actual values"
else
    echo "⚠️  No .env file found in root repository"
    echo "   If you need environment variables, create a .env file manually"
fi

echo ""
echo "✨ Setup complete! Your workspace is ready."
echo "💡 Run 'pnpm dev' to start the development server"
