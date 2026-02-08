# PipWise Backend Setup Guide

Complete backend solution for secure currency rate fetching with caching and automatic fallback.

## 📋 Features

✅ **Secure API Key Management** - API key stored in environment variables, never exposed to frontend  
✅ **Server-Side Caching** - 5-minute cache to minimize API calls (stay within 25/day limit)  
✅ **Rate Limit Protection** - Tracks daily API usage and prevents exceeding limits  
✅ **Automatic Fallback** - Frontend automatically switches to manual mode on errors  
✅ **Error Handling** - Comprehensive error responses with specific error codes  
✅ **Health Monitoring** - Health check endpoint to monitor server status  

---

## 🚀 Quick Start

### 1. Install Dependencies

```bash
# Navigate to your backend directory
cd pipwise-backend

# Install required packages
npm install
```

### 2. Configure Environment Variables

```bash
# Copy the example environment file
cp .env.example .env

# Edit .env and add your Alpha Vantage API key
# Get free API key at: https://www.alphavantage.co/support/#api-key
```

Edit `.env`:
```env
ALPHA_VANTAGE_KEY=YOUR_ACTUAL_API_KEY_HERE
PORT=3000
```

### 3. Start the Server

```bash
# Production
npm start

# Development (with auto-reload)
npm run dev
```

You should see:
```
╔════════════════════════════════════════╗
║      PipWise Backend Server           ║
╚════════════════════════════════════════╝
✅ Server running on port 3000
✅ Cache TTL: 5 minutes
✅ Daily API limit: 25 requests
📊 API calls today: 0/25
```

---

## 🔌 API Endpoints

### Get Exchange Rate
```http
GET /api/rates/:pair
```

**Example:**
```bash
curl http://localhost:3000/api/rates/EURUSD
```

**Success Response (200):**
```json
{
  "success": true,
  "pair": "EURUSD",
  "rate": 1.08567,
  "bidPrice": 1.08565,
  "askPrice": 1.08569,
  "lastRefreshed": "2024-02-08 14:30:00",
  "source": "api",
  "apiCallsToday": 1,
  "apiCallsRemaining": 24
}
```

**Cache Hit Response (200):**
```json
{
  "success": true,
  "pair": "EURUSD",
  "rate": 1.08567,
  "lastRefreshed": "2024-02-08 14:30:00",
  "source": "cache",
  "cacheAge": "127s",
  "apiCallsToday": 1
}
```

**Error Response (429 - Rate Limit):**
```json
{
  "success": false,
  "error": "Daily API limit reached (25 requests). Please try again tomorrow or use manual mode.",
  "code": "RATE_LIMIT_DAILY",
  "resetTime": "midnight UTC"
}
```

### Health Check
```http
GET /api/health
```

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-02-08T14:30:00.000Z",
  "apiCallsToday": 5,
  "apiCallsRemaining": 20,
  "cacheSize": 3,
  "cacheKeys": ["EURUSD", "GBPUSD", "USDJPY"]
}
```

### Clear Cache
```http
POST /api/cache/clear
```

**Response:**
```json
{
  "success": true,
  "message": "Cache cleared",
  "keysCleared": 3
}
```

---

## 🎨 Frontend Integration

### Update Your HTML

Replace the frontend `fetchLiveData()` function with the new backend integration code from `frontend-integration.js`.

**Key Changes:**
1. Calls `http://localhost:3000/api/rates/:pair` instead of Alpha Vantage directly
2. Automatically switches to manual mode on backend errors
3. Displays cache status and API call count
4. Handles all error scenarios gracefully

### Configuration

In your frontend JavaScript, update the backend URL:

```javascript
// Development
const BACKEND_URL = 'http://localhost:3000';

// Production (update to your deployed backend URL)
const BACKEND_URL = 'https://your-backend-domain.com';
```

---

## 🛡️ Security Best Practices

### ✅ DO:
- Store API key in `.env` file
- Add `.env` to `.gitignore`
- Use environment variables for sensitive data
- Deploy backend separately from frontend
- Use HTTPS in production

### ❌ DON'T:
- Commit `.env` file to version control
- Hardcode API keys anywhere
- Expose API keys in frontend code
- Use HTTP in production

### .gitignore

Add this to your `.gitignore`:
```
.env
node_modules/
*.log
```

---

## 🚢 Deployment

### Option 1: Heroku

```bash
# Install Heroku CLI, then:
heroku create pipwise-backend
heroku config:set ALPHA_VANTAGE_KEY=your_key_here
git push heroku main
```

### Option 2: Railway

1. Connect your GitHub repo
2. Add environment variable: `ALPHA_VANTAGE_KEY`
3. Deploy automatically

### Option 3: DigitalOcean / AWS / VPS

```bash
# SSH into your server
git clone your-repo
cd pipwise-backend
npm install
npm install -g pm2

# Create .env file with your API key
echo "ALPHA_VANTAGE_KEY=your_key" > .env

# Start with PM2 (keeps running after logout)
pm2 start server.js --name pipwise
pm2 save
pm2 startup
```

---

## 🧪 Testing

### Test the Backend

```bash
# Test health endpoint
curl http://localhost:3000/api/health

# Test rate fetch
curl http://localhost:3000/api/rates/EURUSD

# Test cache (run same request twice within 5 minutes)
curl http://localhost:3000/api/rates/EURUSD
# Should see "source": "cache" on second request

# Test invalid pair
curl http://localhost:3000/api/rates/INVALID
```

### Frontend Testing Checklist

- [ ] Automatic mode fetches rates successfully
- [ ] Cached rates display correctly
- [ ] Manual mode accepts user input
- [ ] Automatic fallback to manual mode on backend error
- [ ] API call counter displays correctly
- [ ] Error messages are user-friendly

---

## 📊 Caching Strategy

**Cache Duration:** 5 minutes (300 seconds)

**Why 5 minutes?**
- Forex rates don't change dramatically in 5 minutes
- Minimizes API calls (25/day limit on free tier)
- Still provides reasonably fresh data

**Example:**
```
User A requests EURUSD at 14:00 → API call #1 → Cached
User B requests EURUSD at 14:02 → Cache hit (no API call)
User C requests EURUSD at 14:04 → Cache hit (no API call)
User D requests EURUSD at 14:06 → API call #2 (cache expired)
```

---

## 🐛 Troubleshooting

### "Cannot connect to backend server"
- ✅ Check if server is running (`npm start`)
- ✅ Verify `BACKEND_URL` in frontend matches server port
- ✅ Check CORS is enabled in server

### "API key not configured"
- ✅ Verify `.env` file exists
- ✅ Check `ALPHA_VANTAGE_KEY` is set correctly
- ✅ Restart server after changing `.env`

### "Daily API limit reached"
- ✅ Wait until midnight UTC for reset
- ✅ Use manual mode temporarily
- ✅ Upgrade to Alpha Vantage premium plan

### Cache not working
- ✅ Check `node-cache` is installed
- ✅ Verify cache TTL is 300 seconds
- ✅ Check server logs for cache hits/misses

---

## 📦 Dependencies

```json
{
  "express": "^4.18.2",      // Web server framework
  "cors": "^2.8.5",          // Enable cross-origin requests
  "node-cache": "^5.1.2",    // In-memory caching
  "dotenv": "^16.3.1"        // Environment variable management
}
```

---

## 📝 Error Codes Reference

| Code | HTTP Status | Meaning | Action |
|------|-------------|---------|--------|
| `INVALID_PAIR` | 400 | Invalid currency pair format | Check pair format (e.g., EURUSD) |
| `NO_API_KEY` | 500 | API key not configured on server | Configure ALPHA_VANTAGE_KEY in .env |
| `RATE_LIMIT_DAILY` | 429 | 25 daily requests exceeded | Use manual mode or wait for reset |
| `RATE_LIMIT_API` | 429 | Alpha Vantage rate limit | Use manual mode or wait |
| `API_ERROR` | 400 | Invalid pair or API error | Check pair is valid forex pair |
| `NO_DATA` | 503 | No data in API response | Service issue, use manual mode |
| `SERVICE_ERROR` | 503 | Server error | Check server logs |

---

## 🔄 Automatic Frontend Fallback

The frontend automatically handles errors:

1. **Backend Offline** → Switch to manual mode
2. **API Limit Reached** → Switch to manual mode  
3. **Invalid API Key** → Switch to manual mode
4. **Service Error** → Switch to manual mode

This ensures PipWise **always remains functional** even if the backend fails.

---

## 📞 Support

For issues or questions:
- Check the troubleshooting section above
- Review server logs: `npm start` or `pm2 logs pipwise`
- Test endpoints with `curl` or Postman

---

## 📄 License

MIT License - Feel free to use in your projects!

---

**Built with ❤️ for PipWise Forex Trading Calculator**
