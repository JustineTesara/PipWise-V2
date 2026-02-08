#!/bin/bash

# PipWise Backend Quick Setup Script
# Run this script to set up your backend server

echo "╔════════════════════════════════════════╗"
echo "║   PipWise Backend Setup Wizard        ║"
echo "╚════════════════════════════════════════╝"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null
then
    echo "❌ Node.js is not installed."
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js detected: $(node --version)"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo "✅ Dependencies installed successfully"
echo ""

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file..."
    cp .env.example .env
    echo "✅ .env file created"
    echo ""
    echo "⚠️  IMPORTANT: Edit .env and add your Alpha Vantage API key!"
    echo "   Get a free API key at: https://www.alphavantage.co/support/#api-key"
    echo ""
    
    # Prompt for API key
    read -p "Do you want to enter your API key now? (y/n) " -n 1 -r
    echo ""
    if [[ $REPLY =~ ^[Yy]$ ]]
    then
        read -p "Enter your Alpha Vantage API key: " api_key
        sed -i.bak "s/your_api_key_here/$api_key/" .env
        rm .env.bak 2>/dev/null
        echo "✅ API key saved to .env"
    fi
else
    echo "ℹ️  .env file already exists"
fi

echo ""
echo "╔════════════════════════════════════════╗"
echo "║      Setup Complete! 🎉                ║"
echo "╚════════════════════════════════════════╝"
echo ""
echo "Next steps:"
echo "  1. Make sure your API key is set in .env"
echo "  2. Start the server: npm start"
echo "  3. Test the API: curl http://localhost:3000/api/health"
echo ""
echo "Happy trading! 💰📈"
