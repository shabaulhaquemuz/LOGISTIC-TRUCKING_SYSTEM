/* ============================================
   SUPPLYLINK DRIVER PROFILE - ENHANCED UI
   Premium animations and visual effects
   Connected with Driver Backend API
   ============================================ */

const API_BASE = "http://127.0.0.1:8002/api/driver";

/* ============================================
   AUTHENTICATION & TOKEN HELPERS
   ============================================ */

function getDriverToken() {
  return (
    localStorage.getItem("driver_token") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    null
  );
}

/* ============================================
   UTILITY FUNCTIONS
   ============================================ */

function escapeHtml(text) {
  if (text === null || text === undefined) return '';
  const div = document.createElement('div');
  div.textContent = text.toString();
  return div.innerHTML;
}

function getUserInitials(fullName) {
  if (!fullName) return '👤';
  
  const names = fullName.trim().split(' ').filter(n => n.length > 0);
  
  if (names.length === 0) return '👤';
  if (names.length === 1) return names[0][0].toUpperCase();
  
  // Get first letter of first name and last name
  return (names[0][0] + names[names.length - 1][0]).toUpperCase();
}

function animateValue(element, start, end, duration, suffix = '') {
  if (!element) return;
  
  const range = end - start;
  const startTime = performance.now();
  
  const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);
  
  function updateValue(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const easedProgress = easeOutQuart(progress);
    
    const currentValue = Math.floor(start + (range * easedProgress));
    element.textContent = currentValue + suffix;
    
    if (progress < 1) {
      requestAnimationFrame(updateValue);
    } else {
      element.textContent = end + suffix;
    }
  }
  
  requestAnimationFrame(updateValue);
}

function animateTextIn(element, text, delay = 0) {
  if (!element) return;
  
  element.style.opacity = '0';
  element.style.transform = 'translateY(10px)';
  element.textContent = text;
  
  setTimeout(() => {
    element.style.transition = 'all 0.5s ease';
    element.style.opacity = '1';
    element.style.transform = 'translateY(0)';
  }, delay);
}

/* ============================================
   FETCH DRIVER STATS FROM API
   ============================================ */

async function fetchDriverStats(token) {
  try {
    const response = await fetch(`${API_BASE}/dashboard`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      console.warn('Could not fetch driver stats');
      return null;
    }

    const data = await response.json();
    return {
      totalDeliveries: data.total_deliveries_today || 0,
      completedShipments: data.completed_shipments || 0,
      totalShipments: data.total_deliveries_today || 0,
      failedShipments: data.failed_shipments || 0
    };
  } catch (error) {
    console.warn('Error fetching driver stats:', error);
    return null;
  }
}

function calculateSuccessRate(stats) {
  if (!stats || stats.totalShipments === 0) return 0;
  
  const successRate = (stats.completedShipments / stats.totalShipments) * 100;
  return Math.round(successRate);
}

/* ============================================
   POPULATE PROFILE DATA
   ============================================ */

function populateProfileData(driver) {
  // Populate basic info with animations
  animateTextIn(document.getElementById("driverNameTop"), driver.full_name, 0);
  animateTextIn(document.getElementById("fullName"), driver.full_name, 100);
  animateTextIn(document.getElementById("email"), driver.email, 200);
  animateTextIn(document.getElementById("phone"), driver.phone ?? "N/A", 300);
  animateTextIn(document.getElementById("driverId"), driver.id, 400);

  // Set avatar initials with animation
  const avatarEl = document.getElementById("profileAvatar");
  if (avatarEl) {
    const initials = getUserInitials(driver.full_name);
    avatarEl.style.opacity = '0';
    avatarEl.style.transform = 'scale(0.8)';
    avatarEl.textContent = initials;
    
    setTimeout(() => {
      avatarEl.style.transition = 'all 0.6s cubic-bezier(0.4, 0, 0.2, 1)';
      avatarEl.style.opacity = '1';
      avatarEl.style.transform = 'scale(1)';
    }, 500);
  }
}

/* ============================================
   POPULATE STATS
   ============================================ */

async function populateStats(token, driver) {
  const totalDeliveriesEl = document.getElementById("totalDeliveries");
  const successRateEl = document.getElementById("successRate");

  // Fetch stats from API
  const stats = await fetchDriverStats(token);

  if (stats) {
    // Animate total deliveries counter
    if (totalDeliveriesEl) {
      setTimeout(() => {
        animateValue(totalDeliveriesEl, 0, stats.totalDeliveries, 1500);
      }, 600);
    }

    // Animate success rate
    if (successRateEl) {
      const rate = calculateSuccessRate(stats);
      setTimeout(() => {
        animateValue(successRateEl, 0, rate, 1500, '%');
      }, 800);
    }
  } else {
    // Fallback: Use data from driver_info if available
    const totalDeliveries = driver.total_deliveries || driver.deliveries_count || 0;
    const successRate = driver.success_rate || 95; // Default fallback

    if (totalDeliveriesEl) {
      setTimeout(() => {
        animateValue(totalDeliveriesEl, 0, totalDeliveries, 1500);
      }, 600);
    }

    if (successRateEl) {
      setTimeout(() => {
        animateValue(successRateEl, 0, successRate, 1500, '%');
      }, 800);
    }
  }
}

/* ============================================
   TOAST SYSTEM
   ============================================ */

function createToastContainer() {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 99999;
      display: flex;
      flex-direction: column;
      gap: 12px;
      pointer-events: none;
    `;
    document.body.appendChild(container);
  }
  return container;
}

function showToast(msg, type = "success") {
  const container = createToastContainer();
  const t = document.createElement("div");
  
  t.style.cssText = `
    padding: 16px 24px;
    border-radius: 14px;
    color: #fff;
    font-size: 15px;
    font-weight: 600;
    box-shadow: 0 12px 40px rgba(0,0,0,0.5);
    opacity: 0;
    transform: translateX(120px) scale(0.9);
    transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border: 1px solid rgba(255, 255, 255, 0.15);
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 280px;
    pointer-events: auto;
    cursor: pointer;
  `;

  const icon = type === "error" 
    ? `<svg style="width: 22px; height: 22px; flex-shrink: 0;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="15" y1="9" x2="9" y2="15"></line>
        <line x1="9" y1="9" x2="15" y2="15"></line>
      </svg>`
    : `<svg style="width: 22px; height: 22px; flex-shrink: 0;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <polyline points="20 6 9 17 4 12"></polyline>
      </svg>`;

  t.innerHTML = `${icon}<span>${escapeHtml(msg)}</span>`;
  
  t.style.background = type === "error"
    ? "linear-gradient(135deg, rgba(217, 83, 79, 0.95), rgba(183, 28, 28, 0.95))"
    : "linear-gradient(135deg, rgba(92, 184, 92, 0.95), rgba(56, 142, 60, 0.95))";

  container.appendChild(t);

  t.addEventListener('click', () => {
    t.style.opacity = "0";
    t.style.transform = "translateX(120px) scale(0.9)";
    setTimeout(() => {
      if (t.parentNode) container.removeChild(t);
    }, 400);
  });

  requestAnimationFrame(() => {
    setTimeout(() => {
      t.style.opacity = "1";
      t.style.transform = "translateX(0) scale(1)";
    }, 10);
  });

  setTimeout(() => {
    if (t.parentNode) {
      t.style.opacity = "0";
      t.style.transform = "translateX(120px) scale(0.9)";
      setTimeout(() => {
        if (t.parentNode) container.removeChild(t);
      }, 400);
    }
  }, 4000);
}

function showSuccessToast(msg) {
  showToast(msg, "success");
}

function showErrorToast(msg) {
  showToast(msg, "error");
}

/* ============================================
   NAVIGATION FUNCTIONS
   ============================================ */

function goDashboard() {
  // Add fade-out effect before navigation
  document.body.style.transition = 'opacity 0.3s ease-out';
  document.body.style.opacity = '0';
  
  setTimeout(() => {
    window.location.href = "dashboard.html";
  }, 300);
}

function handleLogout() {
  // Clear all stored data
  localStorage.removeItem("access_token");
  localStorage.removeItem("driver_token");
  localStorage.removeItem("token");
  localStorage.removeItem("driver_info");
  
  showSuccessToast("Logged out successfully");
  
  // Add fade-out effect
  document.body.style.transition = 'opacity 0.3s ease-out';
  document.body.style.opacity = '0';
  
  setTimeout(() => {
    window.location.href = "index.html";
  }, 800);
}

/* ============================================
   INJECT ENHANCED STYLES
   ============================================ */

(function injectStyles() {
  const style = document.createElement('style');
  style.textContent = `
    /* Smooth scrollbar */
    ::-webkit-scrollbar {
      width: 10px;
    }
    
    ::-webkit-scrollbar-track {
      background: rgba(15, 20, 40, 0.5);
    }
    
    ::-webkit-scrollbar-thumb {
      background: linear-gradient(135deg, #ff6b35, #f7931e);
      border-radius: 5px;
    }
    
    ::-webkit-scrollbar-thumb:hover {
      background: linear-gradient(135deg, #f7931e, #ff6b35);
    }
    
    /* Focus visible for accessibility */
    *:focus-visible {
      outline: 2px solid #ff6b35;
      outline-offset: 2px;
    }
  `;
  document.head.appendChild(style);
})();

/* ============================================
   INITIALIZATION
   ============================================ */

document.addEventListener("DOMContentLoaded", () => {
  // Page fade-in effect
  document.body.style.opacity = '0';
  requestAnimationFrame(() => {
    document.body.style.transition = 'opacity 0.5s ease-out';
    document.body.style.opacity = '1';
  });

  // Get token and driver info
  const token = getDriverToken();
  const driverRaw = localStorage.getItem("driver_info");

  // If not logged in → redirect to login
  if (!token || !driverRaw) {
    showErrorToast("Please login to continue");
    setTimeout(() => {
      window.location.href = "index.html";
    }, 1500);
    return;
  }

  let driver;
  try {
    driver = JSON.parse(driverRaw);
  } catch (error) {
    console.error("Error parsing driver info:", error);
    showErrorToast("Invalid session data");
    setTimeout(() => {
      window.location.href = "index.html";
    }, 1500);
    return;
  }

  // Populate profile data with animations
  populateProfileData(driver);

  // Fetch and populate stats
  populateStats(token, driver);

  // Setup logout button
  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", handleLogout);
  }

  // Show success message
  setTimeout(() => {
    showSuccessToast(`Welcome, ${driver.full_name}!`);
  }, 1000);

  console.log('✨ Profile page loaded with enhanced UI');
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  // Escape to go back to dashboard
  if (e.key === 'Escape') {
    goDashboard();
  }
  
  // Ctrl/Cmd + L to logout
  if ((e.ctrlKey || e.metaKey) && e.key === 'l') {
    e.preventDefault();
    handleLogout();
  }
});

// Handle page visibility for better UX
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    console.log('Profile page is now visible');
  }
});

console.log('👤 SupplyLink Driver Profile - Enhanced UI Loaded');