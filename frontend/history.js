// History Page State
let currentUser = null;
let currentFilter = 'all';
let currentPage = 1;
let isLoading = false;
let hasMore = true;

// Initialize history page
document.addEventListener('DOMContentLoaded', async () => {
  await initializeHistoryPage();
  setupHistoryEventListeners();
  await loadHistory();
});

// Initialize history page
async function initializeHistoryPage() {
  // Get current user
  const savedUser = localStorage.getItem('geoShareUser');
  if (!savedUser) {
    window.location.href = 'index.html';
    return;
  }
  
  currentUser = JSON.parse(savedUser);
}

// Setup event listeners for history page
function setupHistoryEventListeners() {
  // Navigation
  document.getElementById('backBtn')?.addEventListener('click', () => {
    window.location.href = 'index.html';
  });

  document.getElementById('refreshBtn')?.addEventListener('click', () => {
    refreshHistory();
  });

  // Filter tabs
  document.querySelectorAll('.filter-tab').forEach(tab => {
    tab.addEventListener('click', (e) => {
      const filter = e.target.dataset.filter;
      switchFilter(filter);
    });
  });

  // Load more
  document.getElementById('loadMoreBtn')?.addEventListener('click', () => {
    loadMoreHistory();
  });

  // Infinite scroll
  window.addEventListener('scroll', () => {
    if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 1000) {
      if (!isLoading && hasMore) {
        loadMoreHistory();
      }
    }
  });
}

// Load notification history
async function loadHistory(reset = true) {
  if (isLoading) return;
  
  isLoading = true;
  
  if (reset) {
    currentPage = 1;
    hasMore = true;
    document.getElementById('historyLoading').style.display = 'block';
    document.getElementById('emptyState').style.display = 'none';
  }

  try {
    const response = await fetch(
      `http://localhost:5000/api/notifications/history/${currentUser.email}?page=${currentPage}&limit=20`
    );

    if (!response.ok) {
      throw new Error('Failed to load history');
    }

    const data = await response.json();
    
    if (reset) {
      renderHistoryList(data.notifications);
    } else {
      appendHistoryItems(data.notifications);
    }

    // Update pagination
    hasMore = data.pagination.page < data.pagination.pages;
    updateLoadMoreButton();

    // Show empty state if no items
    if (data.notifications.length === 0 && reset) {
      document.getElementById('emptyState').style.display = 'block';
      document.getElementById('historyList').style.display = 'none';
    } else {
      document.getElementById('emptyState').style.display = 'none';
      document.getElementById('historyList').style.display = 'block';
    }

  } catch (error) {
    console.error('Load history error:', error);
    showError('Failed to load history');
    
    if (reset) {
      document.getElementById('emptyState').style.display = 'block';
      document.getElementById('historyList').style.display = 'none';
    }
  } finally {
    isLoading = false;
    document.getElementById('historyLoading').style.display = 'none';
  }
}

// Render history list
function renderHistoryList(notifications) {
  const historyList = document.getElementById('historyList');
  historyList.innerHTML = '';

  const filteredNotifications = filterNotifications(notifications);
  
  filteredNotifications.forEach(notification => {
    const historyItem = createHistoryItem(notification);
    historyList.appendChild(historyItem);
  });
}

// Append new history items
function appendHistoryItems(notifications) {
  const historyList = document.getElementById('historyList');
  const filteredNotifications = filterNotifications(notifications);
  
  filteredNotifications.forEach(notification => {
    const historyItem = createHistoryItem(notification);
    historyList.appendChild(historyItem);
  });
}

// Filter notifications
function filterNotifications(notifications) {
  if (currentFilter === 'all') return notifications;
  
  return notifications.filter(notification => {
    if (currentFilter === 'sent') {
      return notification.sender.email === currentUser.email;
    } else if (currentFilter === 'received') {
      return notification.receivers.some(r => r.email === currentUser.email);
    }
    return true;
  });
}

// Create history item element
function createHistoryItem(notification) {
  const isSent = notification.sender.email === currentUser.email;
  const timeAgo = formatTimeAgo(new Date(notification.createdAt));
  
  const item = document.createElement('div');
  item.className = 'history-item';
  
  // Get display info
  const displayUser = isSent ? 
    { name: `To: ${notification.receivers.map(r => r.name).join(', ')}`, email: 'sent' } :
    notification.sender;
  
  const initials = getUserInitials(isSent ? notification.receivers[0]?.name || 'U' : notification.sender.name);

  item.innerHTML = `
    <div class="history-header">
      <div class="history-user">
        <div class="user-avatar">${initials}</div>
        <div class="user-details">
          <h4>${displayUser.name}</h4>
          <p>${isSent ? 'Location sent' : 'Location received'}</p>
        </div>
      </div>
      <div class="history-time">
        <div class="status-badge status-${isSent ? 'sent' : 'received'}">
          ${isSent ? 'Sent' : 'Received'}
        </div>
        <div style="margin-top: var(--space-1); font-size: var(--font-size-xs);">
          ${timeAgo}
        </div>
      </div>
    </div>
    <div class="history-content">
      <div class="history-message">${notification.message}</div>
      <div class="history-actions">
        <a href="${notification.locationLink}" target="_blank" class="history-link" 
           onclick="handleLocationClick('${notification._id}')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
            <circle cx="12" cy="10" r="3"/>
          </svg>
          Open Directions
        </a>
        ${notification.location.address ? `
          <div class="location-address" style="padding: var(--space-2) var(--space-4); background: var(--gray-50); border-radius: var(--radius-md); font-size: var(--font-size-sm); color: var(--gray-600);">
            📍 ${notification.location.address}
          </div>
        ` : ''}
      </div>
    </div>
  `;

  return item;
}

// Switch filter
function switchFilter(filter) {
  currentFilter = filter;
  
  // Update active tab
  document.querySelectorAll('.filter-tab').forEach(tab => {
    tab.classList.remove('active');
  });
  document.querySelector(`[data-filter="${filter}"]`).classList.add('active');
  
  // Reload with filter
  loadHistory(true);
}

// Load more history
async function loadMoreHistory() {
  if (isLoading || !hasMore) return;
  
  currentPage++;
  await loadHistory(false);
}

// Refresh history
async function refreshHistory() {
  const refreshBtn = document.getElementById('refreshBtn');
  refreshBtn.disabled = true;
  
  try {
    await loadHistory(true);
    showSuccess('History refreshed');
  } catch (error) {
    showError('Failed to refresh history');
  } finally {
    refreshBtn.disabled = false;
  }
}

// Update load more button
function updateLoadMoreButton() {
  const loadMoreContainer = document.querySelector('.load-more-container');
  const loadMoreBtn = document.getElementById('loadMoreBtn');
  
  if (hasMore && document.getElementById('historyList').children.length > 0) {
    loadMoreContainer.style.display = 'block';
    loadMoreBtn.disabled = isLoading;
    loadMoreBtn.textContent = isLoading ? 'Loading...' : 'Load More';
  } else {
    loadMoreContainer.style.display = 'none';
  }
}

// Handle location click tracking
async function handleLocationClick(notificationId) {
  try {
    await fetch(`http://localhost:5000/api/notifications/${notificationId}/click`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userEmail: currentUser.email
      }),
    });
  } catch (error) {
    console.error('Failed to track click:', error);
  }
}

// Utility functions (reused from app.js)
function formatTimeAgo(date) {
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);
  
  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
  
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

function showError(message) {
  showNotification(message, 'error');
}

function showSuccess(message) {
  showNotification(message, 'success');
}

function showNotification(message, type = 'info') {
  // Reuse notification system from app.js
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.innerHTML = `
    <div class="notification-content">
      <span>${message}</span>
      <button class="notification-close">×</button>
    </div>
  `;

  document.body.appendChild(notification);

  const closeBtn = notification.querySelector('.notification-close');
  closeBtn.addEventListener('click', () => {
    notification.remove();
  });

  setTimeout(() => {
    if (notification.parentElement) {
      notification.remove();
    }
  }, 5000);
}