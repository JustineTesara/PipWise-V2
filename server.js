// PipWise Backend Server
// Secure API handler for currency exchange rates

const express = require("express");
const cors = require("cors");
const NodeCache = require("node-cache");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize cache with 5-minute TTL (300 seconds)
const rateCache = new NodeCache({ stdTTL: 300, checkperiod: 60 });

// Middleware
app.use(cors()); // Enable CORS for frontend requests
app.use(express.json());

// API call tracking to prevent hitting rate limits
let apiCallsToday = 0;
let lastResetDate = new Date().toDateString();

// Reset daily API call counter
function checkDailyReset() {
  const today = new Date().toDateString();
  if (today !== lastResetDate) {
    apiCallsToday = 0;
    lastResetDate = today;
    console.log("✅ Daily API call counter reset");
  }
}

// Validate currency pair format
function isValidPair(pair) {
  // Should be 6 characters (e.g., EURUSD, GBPJPY)
  const validPattern = /^[A-Z]{6}$/;
  return validPattern.test(pair);
}

// Root route - Landing page
app.get("/", (req, res) => {
  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>PipWise Backend API</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: #fff;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        .container {
            max-width: 800px;
            background: rgba(255, 255, 255, 0.95);
            border-radius: 20px;
            padding: 40px;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
            color: #2d3748;
        }
        h1 {
            color: #667eea;
            margin-bottom: 10px;
            font-size: 2.5rem;
        }
        .subtitle {
            color: #718096;
            margin-bottom: 30px;
            font-size: 1.1rem;
        }
        .status {
            display: inline-block;
            padding: 8px 16px;
            background: #48bb78;
            color: white;
            border-radius: 20px;
            font-weight: 600;
            margin-bottom: 30px;
        }
        .section {
            margin: 30px 0;
            padding: 20px;
            background: #f7fafc;
            border-radius: 12px;
            border-left: 4px solid #667eea;
        }
        .section h2 {
            color: #667eea;
            margin-bottom: 15px;
            font-size: 1.3rem;
        }
        .endpoint {
            background: #2d3748;
            color: #fff;
            padding: 12px 16px;
            border-radius: 8px;
            margin: 10px 0;
            font-family: 'Courier New', monospace;
            font-size: 0.9rem;
        }
        .method {
            display: inline-block;
            padding: 4px 12px;
            background: #4299e1;
            border-radius: 4px;
            font-weight: 700;
            margin-right: 10px;
        }
        .method.post {
            background: #48bb78;
        }
        .stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            gap: 15px;
            margin-top: 20px;
        }
        .stat-box {
            background: white;
            padding: 20px;
            border-radius: 12px;
            text-align: center;
            border: 2px solid #e2e8f0;
        }
        .stat-value {
            font-size: 2rem;
            font-weight: 700;
            color: #667eea;
        }
        .stat-label {
            color: #718096;
            margin-top: 5px;
            font-size: 0.9rem;
        }
        .test-btn {
            display: inline-block;
            padding: 12px 24px;
            background: #667eea;
            color: white;
            text-decoration: none;
            border-radius: 8px;
            font-weight: 600;
            margin-top: 20px;
            transition: all 0.3s;
        }
        .test-btn:hover {
            background: #764ba2;
            transform: translateY(-2px);
        }
        code {
            background: #2d3748;
            color: #48bb78;
            padding: 2px 8px;
            border-radius: 4px;
            font-family: 'Courier New', monospace;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🚀 PipWise Backend API</h1>
        <p class="subtitle">Secure Currency Exchange Rate Service</p>
        <span class="status">✅ Server Running</span>
        
        <div class="section">
            <h2>📊 Server Statistics</h2>
            <div class="stats">
                <div class="stat-box">
                    <div class="stat-value">${apiCallsToday}</div>
                    <div class="stat-label">API Calls Today</div>
                </div>
                <div class="stat-box">
                    <div class="stat-value">${25 - apiCallsToday}</div>
                    <div class="stat-label">Calls Remaining</div>
                </div>
                <div class="stat-box">
                    <div class="stat-value">${rateCache.keys().length}</div>
                    <div class="stat-label">Cached Pairs</div>
                </div>
            </div>
        </div>

        <div class="section">
            <h2>🔌 Available Endpoints</h2>
            
            <div class="endpoint">
                <span class="method">GET</span> /api/rates/:pair
            </div>
            <p style="margin: 10px 0; color: #718096;">
                Fetch exchange rate for a currency pair (e.g., EURUSD, GBPJPY)
            </p>

            <div class="endpoint">
                <span class="method">GET</span> /api/health
            </div>
            <p style="margin: 10px 0; color: #718096;">
                Check server health and statistics
            </p>

            <div class="endpoint">
                <span class="method post">POST</span> /api/cache/clear
            </div>
            <p style="margin: 10px 0; color: #718096;">
                Clear all cached exchange rates
            </p>
        </div>

        <div class="section">
            <h2>🧪 Test the API</h2>
            <p style="margin-bottom: 15px; color: #718096;">
                Try fetching the EUR/USD exchange rate:
            </p>
            <a href="/api/rates/EURUSD" class="test-btn" target="_blank">
                Test GET /api/rates/EURUSD
            </a>
            <a href="/api/health" class="test-btn" target="_blank">
                Test GET /api/health
            </a>
        </div>

        <div class="section">
            <h2>📖 Quick Start</h2>
            <p style="margin-bottom: 15px; color: #718096;">
                Use this endpoint in your frontend:
            </p>
            <div class="endpoint">
                fetch('http://localhost:${PORT}/api/rates/EURUSD')
            </div>
        </div>

        <div class="section">
            <h2>⚙️ Configuration</h2>
            <p style="color: #718096;">
                <strong>Cache TTL:</strong> 5 minutes<br>
                <strong>Daily Limit:</strong> 25 requests<br>
                <strong>API Key:</strong> ${process.env.ALPHA_VANTAGE_KEY ? "✅ Configured" : "❌ Not Set"}
            </p>
        </div>
    </div>
</body>
</html>
  `;
  res.send(html);
});

// Main route: GET /api/rates/:pair
app.get("/api/rates/:pair", async (req, res) => {
  try {
    const pair = req.params.pair.toUpperCase();

    // Validate pair format
    if (!isValidPair(pair)) {
      return res.status(400).json({
        success: false,
        error:
          "Invalid currency pair format. Expected format: EURUSD, GBPJPY, etc.",
        code: "INVALID_PAIR",
      });
    }

    // Check API key
    if (!process.env.ALPHA_VANTAGE_KEY) {
      console.error("❌ ALPHA_VANTAGE_KEY not found in environment variables");
      return res.status(500).json({
        success: false,
        error: "Server configuration error. API key not configured.",
        code: "NO_API_KEY",
      });
    }

    // Check daily API limit before attempting request
    checkDailyReset();
    if (apiCallsToday >= 25) {
      console.warn("⚠️ Daily API limit reached (25/25)");
      return res.status(429).json({
        success: false,
        error:
          "Daily API limit reached (25 requests). Please try again tomorrow or use manual mode.",
        code: "RATE_LIMIT_DAILY",
        resetTime: "midnight UTC",
      });
    }

    // Check cache first
    const cachedRate = rateCache.get(pair);
    if (cachedRate) {
      console.log(`✅ Cache hit for ${pair}`);
      return res.json({
        success: true,
        pair: pair,
        rate: cachedRate.rate,
        lastRefreshed: cachedRate.lastRefreshed,
        source: "cache",
        cacheAge: Math.floor((Date.now() - cachedRate.timestamp) / 1000) + "s",
        apiCallsToday: apiCallsToday,
      });
    }

    // Parse pair into from/to currencies
    const fromCurrency = pair.substring(0, 3);
    const toCurrency = pair.substring(3, 6);

    console.log(`🔄 Fetching live rate for ${fromCurrency}/${toCurrency}...`);

    // Fetch from Alpha Vantage
    const url = `https://www.alphavantage.co/query?function=CURRENCY_EXCHANGE_RATE&from_currency=${fromCurrency}&to_currency=${toCurrency}&apikey=${process.env.ALPHA_VANTAGE_KEY}`;

    const response = await fetch(url);
    const data = await response.json();

    // Check for API errors
    if (data["Error Message"]) {
      console.error("❌ Alpha Vantage Error:", data["Error Message"]);
      return res.status(400).json({
        success: false,
        error: "Invalid currency pair or API error",
        code: "API_ERROR",
        details: data["Error Message"],
      });
    }

    // Check for rate limit from Alpha Vantage
    if (data["Note"]) {
      console.error("⚠️ Alpha Vantage Rate Limit:", data["Note"]);
      return res.status(429).json({
        success: false,
        error: "API rate limit exceeded. Please use manual mode.",
        code: "RATE_LIMIT_API",
        details: data["Note"],
      });
    }

    // Check for information message (another rate limit format)
    if (data["Information"]) {
      console.error("⚠️ Alpha Vantage Information:", data["Information"]);
      return res.status(429).json({
        success: false,
        error: "API rate limit exceeded. Please use manual mode.",
        code: "RATE_LIMIT_API",
        details: data["Information"],
      });
    }

    // Extract rate data
    const realtimeData = data["Realtime Currency Exchange Rate"];
    if (!realtimeData) {
      console.error("❌ No rate data in response:", data);
      return res.status(503).json({
        success: false,
        error: "Unable to fetch exchange rate. Service may be unavailable.",
        code: "NO_DATA",
      });
    }

    const exchangeRate = parseFloat(realtimeData["5. Exchange Rate"]);
    const lastRefreshed = realtimeData["6. Last Refreshed"];
    const bidPrice = parseFloat(realtimeData["8. Bid Price"]);
    const askPrice = parseFloat(realtimeData["9. Ask Price"]);

    // Increment API call counter
    apiCallsToday++;
    console.log(
      `✅ Successfully fetched ${pair}: ${exchangeRate} (API calls today: ${apiCallsToday}/25)`,
    );

    // Store in cache
    const cacheData = {
      rate: exchangeRate,
      lastRefreshed: lastRefreshed,
      bidPrice: bidPrice,
      askPrice: askPrice,
      timestamp: Date.now(),
    };
    rateCache.set(pair, cacheData);

    // Return success response
    return res.json({
      success: true,
      pair: pair,
      rate: exchangeRate,
      bidPrice: bidPrice,
      askPrice: askPrice,
      lastRefreshed: lastRefreshed,
      source: "api",
      apiCallsToday: apiCallsToday,
      apiCallsRemaining: 25 - apiCallsToday,
    });
  } catch (error) {
    console.error("❌ Server error:", error.message);
    return res.status(503).json({
      success: false,
      error:
        "Service temporarily unavailable. Please try again or use manual mode.",
      code: "SERVICE_ERROR",
      details: error.message,
    });
  }
});

// Health check endpoint
app.get("/api/health", (req, res) => {
  checkDailyReset();
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    apiCallsToday: apiCallsToday,
    apiCallsRemaining: 25 - apiCallsToday,
    cacheSize: rateCache.keys().length,
    cacheKeys: rateCache.keys(),
  });
});

// Clear cache endpoint (for admin/debugging)
app.post("/api/cache/clear", (req, res) => {
  const keysCleared = rateCache.keys().length;
  rateCache.flushAll();
  res.json({
    success: true,
    message: "Cache cleared",
    keysCleared: keysCleared,
  });
});

// Start server
app.listen(PORT, () => {
  console.log("╔════════════════════════════════════════╗");
  console.log("║      PipWise Backend Server           ║");
  console.log("╚════════════════════════════════════════╝");
  console.log(`✅ Server running on port http://localhost:${PORT}`);
  console.log(`✅ Cache TTL: 5 minutes`);
  console.log(`✅ Daily API limit: 25 requests`);
  console.log(`📊 API calls today: ${apiCallsToday}/25`);
  console.log("");
  console.log("Available endpoints:");
  console.log(`   GET  /api/rates/:pair - Fetch exchange rate`);
  console.log(`   GET  /api/health - Server health check`);
  console.log(`   POST /api/cache/clear - Clear rate cache`);
  console.log("════════════════════════════════════════");
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("👋 SIGTERM received. Shutting down gracefully...");
  rateCache.flushAll();
  process.exit(0);
});
