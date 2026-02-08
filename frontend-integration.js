// ============================================================
// UPDATED FRONTEND JAVASCRIPT FOR PIPWISE
// Backend Integration with Automatic Manual Mode Fallback
// ============================================================

// Configuration
const BACKEND_URL = 'http://localhost:3000'; // Change to your deployed backend URL
let currentMode = 'manual'; // Start in manual mode by default
let currentPrice = null;
let currentPipValue = null;
let backendAvailable = true;

// Step 3: Updated Fetch Live Data - Now calls backend instead of Alpha Vantage directly
async function fetchLiveData() {
  if (currentMode !== 'auto') {
    alert('Please switch to Automatic (API) mode first');
    return;
  }

  const pair = document.getElementById('pair').value;
  const fetchBtn = document.getElementById('fetchPriceBtn');
  
  // Don't fetch for commodities/metals (not supported by FX endpoint)
  if (pair.includes('XAU') || pair.includes('XAG') || pair.includes('XPT') || pair.includes('OIL')) {
    alert('⚠️ Live data not available for commodities/metals via this API.\n\nPlease use Manual Mode for these instruments.');
    return;
  }

  // Update button state
  fetchBtn.textContent = '⏳ Fetching...';
  fetchBtn.disabled = true;
  updateAPIStatus('connected', 'Fetching live data from server...');

  try {
    // Call our backend API instead of Alpha Vantage directly
    const response = await fetch(`${BACKEND_URL}/api/rates/${pair}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    });

    const data = await response.json();

    // Handle non-successful responses
    if (!response.ok || !data.success) {
      // Check specific error codes
      if (data.code === 'RATE_LIMIT_API' || data.code === 'RATE_LIMIT_DAILY') {
        handleAPIRateLimit(data.error);
      } else if (data.code === 'NO_API_KEY') {
        handleBackendError('Backend not configured. API key missing on server.');
      } else if (data.code === 'SERVICE_ERROR' || data.code === 'NO_DATA') {
        handleBackendError('Service temporarily unavailable. Switching to manual mode.');
      } else {
        handleBackendError(data.error || 'Unknown error occurred');
      }
      
      fetchBtn.textContent = '🔄 Fetch Live';
      fetchBtn.disabled = false;
      return;
    }

    // Successfully got data from backend
    backendAvailable = true;
    
    const exchangeRate = data.rate;
    const lastRefreshed = data.lastRefreshed;
    const source = data.source; // 'cache' or 'api'
    
    // Update current price
    currentPrice = exchangeRate;
    document.getElementById('entry').value = exchangeRate.toFixed(pipDecimals[pair]);
    
    // Calculate pip value dynamically
    const fromCurrency = pair.substring(0, 3);
    const toCurrency = pair.substring(3, 6);
    
    if (toCurrency === 'USD') {
      currentPipValue = 10; // Standard for XXX/USD pairs
    } else if (fromCurrency === 'USD') {
      const pipSize = getPipSize(pair);
      currentPipValue = (pipSize / exchangeRate) * 100000;
    } else {
      // For cross pairs, use the hardcoded value
      currentPipValue = pipValues[pair];
    }
    
    // Update status with source information
    const sourceIcon = source === 'cache' ? '📦' : '🌐';
    const statusMessage = `${sourceIcon} Rate updated from ${source} (${lastRefreshed})`;
    
    if (data.apiCallsRemaining !== undefined) {
      updateAPIStatus('connected', `✅ ${statusMessage} | ${data.apiCallsRemaining} API calls remaining today`);
    } else if (data.cacheAge) {
      updateAPIStatus('connected', `✅ ${statusMessage} | Cached ${data.cacheAge} ago`);
    } else {
      updateAPIStatus('connected', `✅ ${statusMessage}`);
    }
    
    fetchBtn.textContent = '✅ Updated!';
    
    setTimeout(() => {
      fetchBtn.textContent = '🔄 Fetch Live';
      fetchBtn.disabled = false;
    }, 2000);

  } catch (error) {
    console.error('Frontend fetch error:', error);
    
    // Network error or backend is down
    handleBackendError('Cannot connect to backend server. Switching to manual mode.');
    
    fetchBtn.textContent = '🔄 Fetch Live';
    fetchBtn.disabled = false;
  }
}

// Handle backend errors by switching to manual mode
function handleBackendError(errorMessage) {
  console.error('Backend Error:', errorMessage);
  
  backendAvailable = false;
  
  // Automatically switch to manual mode
  currentMode = 'manual';
  document.getElementById('manualMode').checked = true;
  document.getElementById('autoMode').checked = false;
  togglePriceMode();
  
  // Update status indicator
  updateAPIStatus('error', '❌ Backend Unavailable - Manual Mode Active');
  
  // Alert user with helpful message
  alert(
    '⚠️ Backend Connection Error\n\n' +
    errorMessage + '\n\n' +
    'PipWise has automatically switched to Manual Mode.\n' +
    'Please enter exchange rates manually to continue using the calculator.'
  );
}

// Handle API rate limits (same as before, but triggered by backend response)
function handleAPIRateLimit(errorMessage) {
  console.error('API Error:', errorMessage);
  
  backendAvailable = false;
  
  // Switch to manual mode
  currentMode = 'manual';
  document.getElementById('manualMode').checked = true;
  document.getElementById('autoMode').checked = false;
  togglePriceMode();
  
  // Update status indicator
  updateAPIStatus('error', 'API Limit Reached - Manual Mode Active');
  
  // Alert user
  alert(
    '⚠️ API Rate Limit Reached\n\n' +
    errorMessage + '\n\n' +
    'Switching to Manual Mode. Please enter prices manually.'
  );
}

// Check backend health on page load
async function checkBackendHealth() {
  try {
    const response = await fetch(`${BACKEND_URL}/api/health`);
    const data = await response.json();
    
    if (data.status === 'healthy') {
      backendAvailable = true;
      console.log('✅ Backend server is healthy');
      console.log(`📊 API calls today: ${data.apiCallsToday}/${data.apiCallsToday + data.apiCallsRemaining}`);
      
      // Optionally display this info to user
      if (data.apiCallsRemaining <= 5) {
        updateAPIStatus('manual', `⚠️ Only ${data.apiCallsRemaining} API calls remaining today`);
      }
      
      return true;
    }
  } catch (error) {
    console.warn('⚠️ Backend health check failed:', error.message);
    backendAvailable = false;
    updateAPIStatus('manual', 'Manual Mode - Backend offline');
    return false;
  }
}

// Optional: Auto-check backend health on page load
window.addEventListener('DOMContentLoaded', () => {
  console.log('🚀 PipWise Frontend Loaded');
  checkBackendHealth();
});

// Update the togglePriceMode to reflect backend availability
function togglePriceMode() {
  const autoMode = document.getElementById('autoMode').checked;
  const manualInputs = document.getElementById('manualInputs');
  const fetchBtn = document.getElementById('fetchPriceBtn');
  
  if (autoMode) {
    if (!backendAvailable) {
      alert('⚠️ Backend server is not available. Please use Manual Mode.');
      // Force back to manual
      document.getElementById('manualMode').checked = true;
      return;
    }
    
    currentMode = 'auto';
    manualInputs.style.display = 'none';
    fetchBtn.style.opacity = '1';
    fetchBtn.style.pointerEvents = 'auto';
    updateAPIStatus('connected', 'API Mode - Click "Fetch Live" to get prices');
  } else {
    currentMode = 'manual';
    manualInputs.style.display = 'block';
    fetchBtn.style.opacity = '0.5';
    fetchBtn.style.pointerEvents = 'none';
    updateAPIStatus('manual', 'Manual Mode Active');
  }
}

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    fetchLiveData,
    checkBackendHealth,
    handleBackendError,
    handleAPIRateLimit
  };
}
