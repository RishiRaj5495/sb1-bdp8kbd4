// App State
let currentUser = null;
let availableUsers = [];
let deferredPrompt = null;

// Initialize app
document.addEventListener('DOMContentLoaded', async () => {
  await initializeApp();
  setupEventListeners();
  checkInstallPrompt();
  requestNotificationPermission();
});

// Initialize application
async function initializeApp() {
  try {
    // Check if user is already registered
    const savedUser = localStorage.getItem('geoShareUser');
    if (savedUser) {
      currentUser = JSON.parse(savedUser);
      showActionCard();
      await loadAvailableUsers();
    } else {
      showSetupCard();
    }

    // Register service worker
    if ('serviceWorker' in navigator) {
      try {
        await navigator.serviceWorker.register('service-worker.js');
        console.log('✅ Service Worker registered');
      } catch (error) {
        console.error('❌ Service Worker registration failed:', error);
      }
    }
  } catch (error) {
    console.error('App initialization error:', error);
    showError('Failed to initialize app');
  }
}

// Setup event listeners
function setupEventListeners() {
  // Setup form
  document.getElementById('setupBtn')?.addEventListener('click', handleUserSetup);
  
  // Location sharing
  document.getElementById('shareLocationBtn')?.addEventListener('click', handleLocationShare);
  
  // Navigation
  document.getElementById('historyBtn')?.addEventListener('click', () => {
    window.location.href = 'history.html';
  });
  
  // Share another location
  document.getElementById('shareAnotherBtn')?.addEventListener('click', () => {
    showActionCard();
  });

  // Install banner
  document.getElementById('installBtn')?.addEventListener('click', handleInstall);
  document.getElementById('dismissBanner')?.addEventListener('click', () => {
    document.getElementById('installBanner').style.display = 'none';
    localStorage.setItem('installDismissed', 'true');
  });

  // Form validation
  const nameInput = document.getElementById('userName');
  const emailInput = document.getElementById('userEmail');
  
  if (nameInput && emailInput) {
    [nameInput, emailInput].forEach(input => {
      input.addEventListener('input', validateSetupForm);
      input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          handleUserSetup();
        }
      });
    });
  }
}

// User setup
async function handleUserSetup() {
  const name = document.getElementById('userName').value.trim();
  const email = document.getElementById('userEmail').value.trim();
  const setupBtn = document.getElementById('setupBtn');

  if (!name || !email) {
    showError('Please fill in all fields');
    return;
  }

  if (!isValidEmail(email)) {
    showError('Please enter a valid email address');
    return;
  }

  try {
    setupBtn.disabled = true;
    setupBtn.innerHTML = `
      <div class="spinner" style="width: 20px; height: 20px; border-width: 2px;"></div>
      Setting up...
    `;

    // Get FCM token
    const fcmToken = await getFCMToken();
    if (!fcmToken) {
      throw new Error('Failed to get notification token');
    }

    // Register user
    const response = await fetch('http://localhost:5000/api/users/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name,
        email,
        fcmToken
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Registration failed');
    }

    const result = await response.json();
    currentUser = { name, email, fcmToken };
    localStorage.setItem('geoShareUser', JSON.stringify(currentUser));

    showActionCard();
    await loadAvailableUsers();
    showSuccess('Profile setup complete!');

  } catch (error) {
    console.error('Setup error:', error);
    showError(error.message || 'Setup failed. Please try again.');
  } finally {
    setupBtn.disabled = false;
    setupBtn.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
        <circle cx="9" cy="7" r="4"/>
        <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
        <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
      </svg>
      Complete Setup
    `;
  }
}

// Load available users
async function loadAvailableUsers() {
  try {
    const response = await fetch('http://localhost:5000/api/users/');
    if (!response.ok) throw new Error('Failed to load users');
    
    const users = await response.json();
    availableUsers = users.filter(user => user.email !== currentUser?.email);
    
    renderReceiversList();
  } catch (error) {
    console.error('Load users error:', error);
    showError('Failed to load available users');
  }
}

// Render receivers list
function renderReceiversList() {
  const receiversList = document.getElementById('receiversList');
  if (!receiversList) return;

  if (availableUsers.length === 0) {
    receiversList.innerHTML = `
      <div class="receiver-item">
        <p>No other users available. Share the app with friends to get started!</p>
      </div>
    `;
    return;
  }

  receiversList.innerHTML = availableUsers.map(user => `
    <div class="receiver-item">
      <input type="checkbox" class="receiver-checkbox" data-email="${user.email}" id="user-${user.email}">
      <label for="user-${user.email}" class="receiver-info">
        <div class="receiver-name">${user.name}</div>
        <div class="receiver-email">${user.email}</div>
      </label>
    </div>
  `).join('');
}

// Handle location sharing
async function handleLocationShare() {
  const selectedReceivers = getSelectedReceivers();
  
  if (selectedReceivers.length === 0) {
    showError('Please select at least one person to share your location with');
    return;
  }

  const shareBtn = document.getElementById('shareLocationBtn');
  shareBtn.disabled = true;
  shareBtn.innerHTML = `
    <div class="spinner" style="width: 20px; height: 20px; border-width: 2px;"></div>
    Getting location...
  `;

  try {
    showLoadingOverlay('Getting your location...');

    const position = await getCurrentPosition();
    const location = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy
    };

    // Get address (optional)
    try {
      const address = await reverseGeocode(location.latitude, location.longitude);
      location.address = address;
    } catch (error) {
      console.warn('Reverse geocoding failed:', error);
    }

    updateLoadingOverlay('Sending notifications...');

    // Send notification
    const response = await fetch('http://localhost:5000/api/notifications/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: currentUser,
        receiverEmails: selectedReceivers,
        location
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to send notification');
    }

    const result = await response.json();
    hideLoadingOverlay();
    showStatusCard(result);

  } catch (error) {
    console.error('Location share error:', error);
    hideLoadingOverlay();
    showError(error.message || 'Failed to share location');
  } finally {
    shareBtn.disabled = false;
    shareBtn.innerHTML = `
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="10"/>
        <path d="M12 6v6l4 2"/>
      </svg>
      Share My Location
    `;
  }
}

// Get selected receivers
function getSelectedReceivers() {
  const checkboxes = document.querySelectorAll('.receiver-checkbox:checked');
  return Array.from(checkboxes).map(cb => cb.dataset.email);
}

// Get current position
function getCurrentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this browser'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      resolve,
      (error) => {
        let message = 'Location access denied';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            message = 'Please allow location access to share your position';
            break;
          case error.POSITION_UNAVAILABLE:
            message = 'Location information is unavailable';
            break;
          case error.TIMEOUT:
            message = 'Location request timed out';
            break;
        }
        reject(new Error(message));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000
      }
    );
  });
}

// Reverse geocoding (simple implementation)
async function reverseGeocode(lat, lng) {
  try {
    // Using a free geocoding service - in production, use Google Maps or Mapbox
    const response = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
    );
    
    if (!response.ok) throw new Error('Geocoding failed');
    
    const data = await response.json();
    return data.locality || data.city || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  } catch (error) {
    console.warn('Reverse geocoding error:', error);
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  }
}

// FCM Token management
async function getFCMToken() {
  // In a real implementation, you would use Firebase SDK here
  // For demo purposes, we'll generate a mock token
  const mockToken = 'mock_fcm_token_' + Math.random().toString(36).substring(2, 15);
  return mockToken;
}

// Request notification permission
async function requestNotificationPermission() {
  if (!('Notification' in window)) {
    console.warn('Notifications not supported');
    return false;
  }

  if (Notification.permission === 'granted') {
    return true;
  }

  if (Notification.permission === 'denied') {
    return false;
  }

  const permission = await Notification.requestPermission();
  return permission === 'granted';
}

// UI Helper Functions
function showSetupCard() {
  document.getElementById('setupCard').style.display = 'block';
  document.getElementById('actionCard').style.display = 'none';
  document.getElementById('statusCard').style.display = 'none';
}

function showActionCard() {
  document.getElementById('setupCard').style.display = 'none';
  document.getElementById('actionCard').style.display = 'block';
  document.getElementById('statusCard').style.display = 'none';
}

function showStatusCard(result) {
  document.getElementById('setupCard').style.display = 'none';
  document.getElementById('actionCard').style.display = 'none';
  document.getElementById('statusCard').style.display = 'block';
  
  const statusMessage = document.getElementById('statusMessage');
  statusMessage.textContent = result.message || 'Location shared successfully!';
}

function showLoadingOverlay(message = 'Loading...') {
  const overlay = document.getElementById('loadingOverlay');
  const spinner = overlay.querySelector('.loading-spinner p');
  spinner.textContent = message;
  overlay.style.display = 'flex';
}

function updateLoadingOverlay(message) {
  const spinner = document.querySelector('.loading-spinner p');
  if (spinner) {
    spinner.textContent = message;
  }
}

function hideLoadingOverlay() {
  document.getElementById('loadingOverlay').style.display = 'none';
}

// Form validation
function validateSetupForm() {
  const name = document.getElementById('userName').value.trim();
  const email = document.getElementById('userEmail').value.trim();
  const setupBtn = document.getElementById('setupBtn');

  if (name && isValidEmail(email)) {
    setupBtn.disabled = false;
    setupBtn.classList.remove('btn-disabled');
  } else {
    setupBtn.disabled = true;
    setupBtn.classList.add('btn-disabled');
  }
}

function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Notification functions
function showError(message) {
  showNotification(message, 'error');
}

function showSuccess(message) {
  showNotification(message, 'success');
}

function showNotification(message, type = 'info') {
  // Create notification element
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.innerHTML = `
    <div class="notification-content">
      <span>${message}</span>
      <button class="notification-close">×</button>
    </div>
  `;

  // Add styles for notifications
  if (!document.querySelector('#notification-styles')) {
    const styles = document.createElement('style');
    styles.id = 'notification-styles';
    styles.textContent = `
      .notification {
        position: fixed;
        top: var(--space-6);
        right: var(--space-6);
        max-width: 400px;
        background: white;
        border-radius: var(--radius-lg);
        box-shadow: var(--shadow-xl);
        border: 1px solid var(--gray-200);
        z-index: 400;
        animation: slideInRight 0.3s ease;
      }
      
      .notification-error {
        border-left: 4px solid var(--accent-500);
      }
      
      .notification-success {
        border-left: 4px solid var(--secondary-500);
      }
      
      .notification-content {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: var(--space-4) var(--space-6);
        gap: var(--space-4);
      }
      
      .notification-close {
        background: none;
        border: none;
        font-size: var(--font-size-xl);
        color: var(--gray-400);
        cursor: pointer;
        padding: var(--space-1);
        line-height: 1;
      }
      
      @keyframes slideInRight {
        from {
          transform: translateX(100%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }
      
      @media (max-width: 480px) {
        .notification {
          left: var(--space-4);
          right: var(--space-4);
          max-width: none;
        }
      }
    `;
    document.head.appendChild(styles);
  }

  document.body.appendChild(notification);

  // Setup close functionality
  const closeBtn = notification.querySelector('.notification-close');
  closeBtn.addEventListener('click', () => {
    notification.remove();
  });

  // Auto remove after 5 seconds
  setTimeout(() => {
    if (notification.parentElement) {
      notification.remove();
    }
  }, 5000);
}

// PWA Install
function checkInstallPrompt() {
  // Check if already installed or dismissed
  if (window.matchMedia('(display-mode: standalone)').matches || 
      localStorage.getItem('installDismissed')) {
    return;
  }

  // Listen for install prompt
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    
    // Show install banner after a delay
    setTimeout(() => {
      document.getElementById('installBanner').style.display = 'block';
    }, 3000);
  });
}

async function handleInstall() {
  if (!deferredPrompt) return;

  try {
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      console.log('✅ App installed');
      showSuccess('App installed successfully!');
    }
    
    deferredPrompt = null;
    document.getElementById('installBanner').style.display = 'none';
  } catch (error) {
    console.error('Install error:', error);
  }
}

// Utility functions
function formatTimeAgo(date) {
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);
  
  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  
  return date.toLocaleDateString();
}

function getUserInitials(name) {
  return name
    .split(' ')
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

// Handle app state from service worker messages
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'NOTIFICATION_CLICKED') {
      // Handle notification click
      const { notificationId, locationLink } = event.data;
      
      // Mark as clicked
      if (currentUser && notificationId) {
        fetch(`http://localhost:5000/api/notifications/${notificationId}/click`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userEmail: currentUser.email
          }),
        }).catch(console.error);
      }
      
      // Open location
      if (locationLink) {
        window.open(locationLink, '_blank');
      }
    }
  });
}

// Handle page visibility for activity tracking
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && currentUser) {
    // Update user activity
    fetch(`http://localhost:5000/api/users/${currentUser.email}/activity`, {
      method: 'PUT',
    }).catch(console.error);
  }
});