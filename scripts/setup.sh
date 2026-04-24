#!/bin/bash

# Setup script for Screenplay APP

set -e

echo "🎬 Screenplay APP Setup"
echo "========================"
echo ""

# Check if PostgreSQL is running
if ! pg_isready -q; then
    echo "❌ PostgreSQL is not running!"
    echo "Please start PostgreSQL first:"
    echo "  brew services start postgresql"
    echo "  or"
    echo "  pg_ctl -D /usr/local/var/postgres start"
    exit 1
fi

echo "✅ PostgreSQL is running"
echo ""

# Get PostgreSQL username
PG_USER=${PGUSER:-$(whoami)}
echo "Using PostgreSQL user: $PG_USER"
echo ""

# Create database if it doesn't exist
if psql -lqt | cut -d \| -f 1 | grep -qw screenplaydb; then
    echo "✅ Database 'screenplaydb' already exists"
else
    echo "Creating database 'screenplaydb'..."
    createdb screenplaydb
    echo "✅ Database created"
fi
echo ""

# Run schema
echo "Running database schema..."
psql -d screenplaydb -f db/schema.sql
echo "✅ Schema applied"
echo ""

# Create backend .env file
echo "Creating backend .env file..."
cd backend
if [ -f .env ]; then
    echo "⚠️  .env file already exists, skipping..."
else
    cat > .env << EOF
PORT=5000
DB_URL=postgres://${PG_USER}@localhost:5432/screenplaydb
JWT_SECRET=dev-secret-key-$(date +%s)
NODE_ENV=development
EOF
    echo "✅ .env file created"
fi
cd ..
echo ""

echo "🎉 Setup complete!"
echo ""
echo "Next steps:"
echo "1. Start backend:  cd backend && npm run dev"
echo "2. Start frontend: cd frontend && npm start"
echo "3. Open http://localhost:3000 in your browser"
echo ""

