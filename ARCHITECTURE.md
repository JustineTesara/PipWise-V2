# PipWise Backend Architecture

## System Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                         FRONTEND (Browser)                          │
│                                                                     │
│  ┌──────────────┐         ┌──────────────┐       ┌──────────────┐ │
│  │ Auto Mode    │         │ Manual Mode  │       │ Calculator   │ │
│  │ (API fetch)  │ ◄─────► │ (User input) │ ────► │              │ │
│  └──────┬───────┘         └──────────────┘       └──────────────┘ │
│         │                                                           │
│         │ fetch('/api/rates/EURUSD')                               │
│         ▼                                                           │
└─────────┼───────────────────────────────────────────────────────────┘
          │
          │ HTTP Request
          │
┌─────────▼───────────────────────────────────────────────────────────┐
│                    BACKEND (Node.js/Express)                        │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │                    GET /api/rates/:pair                      │  │
│  └────────────────────────┬─────────────────────────────────────┘  │
│                           │                                         │
│                           ▼                                         │
│                  ┌─────────────────┐                                │
│                  │ Validate Pair   │                                │
│                  │ Check API Key   │                                │
│                  └────────┬────────┘                                │
│                           │                                         │
│                           ▼                                         │
│                  ┌─────────────────┐                                │
│              ┌──►│  Check Cache?   │◄──┐                            │
│              │   └────────┬────────┘   │                            │
│              │            │            │                            │
│         CACHE HIT    CACHE MISS        │                            │
│              │            │            │                            │
│              │            ▼            │                            │
│              │   ┌─────────────────┐  │                            │
│              │   │ Check API Limit │  │                            │
│              │   └────────┬────────┘  │                            │
│              │            │            │                            │
│              │      API AVAILABLE      │                            │
│              │            │            │                            │
│              │            ▼            │                            │
│              │   ┌─────────────────┐  │                            │
│              │   │ Call Alpha      │  │                            │
│              │   │ Vantage API     │  │                            │
│              │   └────────┬────────┘  │                            │
│              │            │            │                            │
│              │            ▼            │                            │
│              │   ┌─────────────────┐  │                            │
│              └───│  Store in Cache │──┘                            │
│                  └────────┬────────┘                                │
│                           │                                         │
│                           ▼                                         │
│                  ┌─────────────────┐                                │
│                  │ Return Response │                                │
│                  │ to Frontend     │                                │
│                  └─────────────────┘                                │
│                                                                     │
└─────────────────────────────┬───────────────────────────────────────┘
                              │
                              │ JSON Response
                              │
┌─────────────────────────────▼───────────────────────────────────────┐
│                         FRONTEND (Browser)                          │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │                   Handle Response                            │  │
│  └────────┬─────────────────────────────────┬───────────────────┘  │
│           │                                 │                       │
│      SUCCESS                            ERROR                       │
│           │                                 │                       │
│           ▼                                 ▼                       │
│  ┌─────────────────┐            ┌─────────────────────────┐        │
│  │ Update Entry    │            │ Switch to Manual Mode   │        │
│  │ Update Pip Value│            │ Show Error Message      │        │
│  │ Calculate Trade │            │ Allow Manual Input      │        │
│  └─────────────────┘            └─────────────────────────┘        │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

## Cache Flow

```
Request for EURUSD arrives
         │
         ▼
   Check cache for "EURUSD"
         │
         ├──► FOUND (< 5 min old)
         │    └──► Return cached rate
         │         (NO API CALL)
         │
         └──► NOT FOUND or EXPIRED
              └──► Fetch from Alpha Vantage
                   │
                   ├──► SUCCESS
                   │    ├──► Store in cache (5 min TTL)
                   │    └──► Return rate
                   │
                   └──► ERROR
                        └──► Return error to frontend
                             └──► Frontend switches to manual mode
```

## Error Handling Flow

```
Frontend Request
       │
       ▼
┌──────────────┐
│   Backend    │
└──────┬───────┘
       │
       ├──► Invalid Pair (400)
       │    └──► Frontend: Show error, stay in auto mode
       │
       ├──► No API Key (500)
       │    └──► Frontend: Switch to manual mode
       │
       ├──► Rate Limit (429)
       │    └──► Frontend: Switch to manual mode
       │
       ├──► Service Error (503)
       │    └──► Frontend: Switch to manual mode
       │
       └──► Network Error (catch)
            └──► Frontend: Switch to manual mode
```

## Data Flow

### 1. User Clicks "Fetch Live"

```javascript
// Frontend
fetchLiveData()
  → fetch('http://localhost:3000/api/rates/EURUSD')
```

### 2. Backend Processes Request

```javascript
// Backend
GET /api/rates/EURUSD
  → Validate: "EURUSD" ✓
  → Check cache: MISS
  → Check API limit: 5/25 ✓
  → Fetch from Alpha Vantage
  → Parse rate: 1.08567
  → Store in cache (5 min)
  → Return JSON response
```

### 3. Frontend Updates UI

```javascript
// Frontend
Success response received
  → currentPrice = 1.08567
  → Update entry field
  → Calculate pip value
  → Update status: "✅ Rate updated"
  → Enable calculate button
```

### 4. User Calculates Trade

```javascript
// Frontend
calculate()
  → Use currentPrice (1.08567)
  → Use currentPipValue
  → Calculate lot size
  → Display results
```

## Cache Efficiency Example

**Scenario: 10 users trading EUR/USD**

Without caching:

```
User 1 requests EURUSD → API call #1
User 2 requests EURUSD → API call #2
User 3 requests EURUSD → API call #3
...
User 10 requests EURUSD → API call #10

Result: 10 API calls in 1 minute
Daily limit reached in 2.5 minutes! ❌
```

With caching (5 min):

```
User 1 requests EURUSD at 14:00 → API call #1 → Cached
User 2 requests EURUSD at 14:01 → Cache hit (no call)
User 3 requests EURUSD at 14:02 → Cache hit (no call)
...
User 10 requests EURUSD at 14:04 → Cache hit (no call)

Result: 1 API call for 10 users
Can serve 250 users per day! ✅
```

## Security Flow

```
1. Developer stores API key in .env
   └──► .env added to .gitignore
        └──► API key NEVER committed to Git ✅

2. Backend reads API key from environment
   └──► process.env.ALPHA_VANTAGE_KEY
        └──► Only accessible server-side ✅

3. Frontend makes request to backend
   └──► No API key in frontend code ✅
        └──► No API key in browser network tab ✅

4. Backend calls Alpha Vantage with key
   └──► API key only travels backend → Alpha Vantage ✅
        └──► API key never exposed to client ✅
```

## Deployment Architecture

```
┌─────────────────────┐
│   User's Browser    │
│  (Frontend HTML)    │
└──────────┬──────────┘
           │
           │ HTTPS
           │
┌──────────▼──────────┐
│   Backend Server    │
│  (Node.js/Express)  │
│                     │
│  ┌───────────────┐  │
│  │ .env file     │  │
│  │ API_KEY=xxx   │  │
│  └───────────────┘  │
└──────────┬──────────┘
           │
           │ HTTPS
           │
┌──────────▼──────────┐
│  Alpha Vantage API  │
│  (External Service) │
└─────────────────────┘
```

---

## Key Benefits

✅ **Security**: API key never exposed to frontend  
✅ **Performance**: 5-minute cache reduces API calls by ~95%  
✅ **Reliability**: Automatic fallback to manual mode on errors  
✅ **Rate Limit Protection**: Stays within free tier 25 requests/day  
✅ **User Experience**: Calculator always works, even if backend fails

---

**Built for PipWise - Professional Forex Trading Calculator**
