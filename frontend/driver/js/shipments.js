/* ============================================
   SUPPLYLINK SHIPMENTS - ENHANCED UI
   Premium animations and visual effects
   Connected with Driver Backend API
   ============================================ */

const API_BASE = "http://127.0.0.1:8002/api/driver";

/* ============================================
   AUTHENTICATION & API HELPERS
   ============================================ */

function getDriverToken() {
  return (
    localStorage.getItem("driver_token") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    null
  );
}

async function apiFetch(path, options = {}) {
  const token = getDriverToken();

  const headers = {
    ...(options.headers || {}),
    Authorization: token ? `Bearer ${token}` : "",
  };

  const config = {
    ...options,
    headers,
  };

  const url = API_BASE + path;

  try {
    const res = await fetch(url, config);

    if (res.status === 401) {
      showErrorToast("Session expired. Please login again.");
      setTimeout(() => (window.location.href = "index.html"), 1200);
      return;
    }

    const text = await res.text();
    const json = text ? JSON.parse(text) : null;

    if (!res.ok) {
      const msg =
        (json && (json.detail || json.message)) ||
        res.statusText ||
        `HTTP ${res.status}`;
      throw new Error(msg);
    }

    return json;
  } catch (err) {
    console.error("apiFetch error:", err);
    showErrorToast(err.message || "Request failed");
    throw err;
  }
}

/* ============================================
   ENHANCED TOAST SYSTEM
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
  t.className = `toast ${type}`;
  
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
    position: relative;
    overflow: hidden;
  `;

  // Add shimmer effect
  const shimmer = document.createElement('div');
  shimmer.style.cssText = `
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
    animation: shimmer 2s infinite;
  `;
  t.appendChild(shimmer);

  const icon = type === "error" 
    ? `<svg style="width: 22px; height: 22px; flex-shrink: 0; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="15" y1="9" x2="9" y2="15"></line>
        <line x1="9" y1="9" x2="15" y2="15"></line>
      </svg>`
    : `<svg style="width: 22px; height: 22px; flex-shrink: 0; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <polyline points="20 6 9 17 4 12"></polyline>
      </svg>`;

  const content = document.createElement('div');
  content.style.cssText = 'position: relative; z-index: 1; display: flex; align-items: center; gap: 12px;';
  content.innerHTML = `${icon}<span style="flex: 1;">${escapeHtml(msg)}</span>`;
  t.appendChild(content);
  
  t.style.background =
    type === "error"
      ? "linear-gradient(135deg, rgba(217, 83, 79, 0.95), rgba(183, 28, 28, 0.95))"
      : "linear-gradient(135deg, rgba(92, 184, 92, 0.95), rgba(56, 142, 60, 0.95))";

  container.appendChild(t);

  // Click to dismiss
  t.addEventListener('click', () => {
    t.style.opacity = "0";
    t.style.transform = "translateX(120px) scale(0.9)";
    setTimeout(() => {
      if (t.parentNode) {
        container.removeChild(t);
      }
    }, 400);
  });

  // Animate in
  requestAnimationFrame(() => {
    setTimeout(() => {
      t.style.opacity = "1";
      t.style.transform = "translateX(0) scale(1)";
    }, 10);
  });

  // Auto dismiss
  setTimeout(() => {
    if (t.parentNode) {
      t.style.opacity = "0";
      t.style.transform = "translateX(120px) scale(0.9)";
      setTimeout(() => {
        if (t.parentNode) {
          container.removeChild(t);
        }
      }, 400);
    }
  }, 4000);
}

function showErrorToast(msg) {
  showToast(msg, "error");
}

function showSuccessToast(msg) {
  showToast(msg, "success");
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

function getStatusClass(status) {
  if (!status) return 'unknown';
  const statusLower = status.toLowerCase().replace(/ /g, '_');
  return statusLower;
}

function formatStatus(status) {
  if (!status) return 'Unknown';
  return status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

function updateStatsCounters(shipments) {
  const totalCount = document.getElementById('totalCount');
  const activeCount = document.getElementById('activeCount');
  
  if (totalCount && activeCount) {
    const total = shipments.length;
    const active = shipments.filter(s => {
      const status = s.status.toLowerCase();
      return !status.includes('delivered') && !status.includes('failed') && !status.includes('cancelled');
    }).length;
    
    animateValue(totalCount, 0, total, 1000);
    animateValue(activeCount, 0, active, 1000);
  }
}

function animateValue(element, start, end, duration) {
  if (!element) return;
  
  const range = end - start;
  const startTime = performance.now();
  
  const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);
  
  function updateValue(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const easedProgress = easeOutQuart(progress);
    
    const currentValue = Math.floor(start + (range * easedProgress));
    element.textContent = currentValue;
    
    if (progress < 1) {
      requestAnimationFrame(updateValue);
    } else {
      element.textContent = end;
    }
  }
  
  requestAnimationFrame(updateValue);
}

/* ============================================
   ENHANCED LOADING STATE
   ============================================ */

function showLoadingState(container) {
  container.innerHTML = `
    <div style="
      text-align: center;
      padding: 80px 40px;
      background: linear-gradient(135deg, rgba(20, 25, 45, 0.6), rgba(15, 20, 40, 0.8));
      backdrop-filter: blur(30px);
      -webkit-backdrop-filter: blur(30px);
      border-radius: 24px;
      border: 1px solid rgba(255, 107, 53, 0.2);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
      animation: fadeInUp 0.4s ease-out;
    ">
      <div style="
        width: 60px;
        height: 60px;
        border: 4px solid rgba(235, 67, 4, 0.2);
        border-top-color: #EB4304;
        border-right-color: #DC8360;
        border-radius: 50%;
        margin: 0 auto 24px;
        animation: spin 1.2s cubic-bezier(0.5, 0, 0.5, 1) infinite;
        filter: drop-shadow(0 4px 12px rgba(235, 67, 4, 0.3));
      "></div>
      <p style="
        font-size: 18px;
        font-weight: 600;
        margin-bottom: 8px;
        background: linear-gradient(135deg, #ff6b35 0%, #f7931e 100%);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
      ">Loading Your Shipments</p>
      <p style="opacity: 0.6; font-size: 14px; color: #94a3b8;">Please wait while we fetch your data...</p>
    </div>
  `;
}

/* ============================================
   ENHANCED ERROR STATE
   ============================================ */

function showErrorState(container, errorMsg) {
  container.innerHTML = `
    <div style="
      text-align: center;
      padding: 80px 40px;
      background: linear-gradient(135deg, rgba(217, 83, 79, 0.15), rgba(183, 28, 28, 0.1));
      backdrop-filter: blur(30px);
      -webkit-backdrop-filter: blur(30px);
      border-radius: 24px;
      border: 1px solid rgba(217, 83, 79, 0.3);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
      animation: fadeInUp 0.6s ease-out;
    ">
      <svg style="
        width: 80px;
        height: 80px;
        margin: 0 auto 24px;
        opacity: 0.5;
        color: #d9534f;
        filter: drop-shadow(0 4px 12px rgba(217, 83, 79, 0.3));
        animation: shake 0.5s ease-in-out;
      " viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="15" y1="9" x2="9" y2="15"></line>
        <line x1="9" y1="9" x2="15" y2="15"></line>
      </svg>
      <p style="
        font-size: 22px;
        margin-bottom: 12px;
        color: #d9534f;
        font-weight: 700;
      ">Failed to Load Shipments</p>
      <p style="
        opacity: 0.7;
        font-size: 15px;
        margin-bottom: 32px;
        color: #94a3b8;
        max-width: 400px;
        margin-left: auto;
        margin-right: auto;
      ">${escapeHtml(errorMsg || 'An unexpected error occurred. Please try again.')}</p>
      <button onclick="location.reload()" style="
        padding: 14px 32px;
        background: linear-gradient(135deg, #EB4304, #DC8360);
        color: white;
        border: none;
        border-radius: 14px;
        font-weight: 700;
        font-size: 15px;
        font-family: 'Outfit', sans-serif;
        cursor: pointer;
        transition: all 0.3s ease;
        box-shadow: 0 8px 24px rgba(235, 67, 4, 0.4);
        text-transform: uppercase;
        letter-spacing: 0.5px;
      " onmouseover="this.style.transform='translateY(-2px)';this.style.boxShadow='0 12px 32px rgba(235, 67, 4, 0.6)';" onmouseout="this.style.transform='translateY(0)';this.style.boxShadow='0 8px 24px rgba(235, 67, 4, 0.4)';">
        🔄 Retry
      </button>
    </div>
  `;
}

/* ============================================
   RENDER SHIPMENTS WITH PREMIUM ANIMATIONS
   ============================================ */

async function loadShipments() {
  const listContainer = document.getElementById("shipmentsList");
  const emptyMsg = document.getElementById("emptyMsg");
  
  if (!listContainer) return;

  // Show enhanced loading state
  showLoadingState(listContainer);

  try {
    const shipments = await apiFetch("/shipments", { method: "GET" });

    if (!Array.isArray(shipments) || shipments.length === 0) {
      listContainer.innerHTML = "";
      if (emptyMsg) {
        emptyMsg.style.display = "block";
        emptyMsg.style.animation = "fadeInUp 0.8s ease-out";
      }
      
      updateStatsCounters([]);
      return;
    }

    // Hide empty message
    if (emptyMsg) {
      emptyMsg.style.display = "none";
    }

    // Update stats counters with animation
    updateStatsCounters(shipments);

    // Clear and render shipments with staggered animation
    listContainer.innerHTML = "";

    shipments.forEach((s, index) => {
      const item = document.createElement("div");
      item.className = "shipment-card";
      item.style.animationDelay = `${index * 0.05}s`;

      const statusClass = getStatusClass(s.status);
      const formattedStatus = formatStatus(s.status);
      const isCOD = s.cod_amount && parseFloat(s.cod_amount) > 0;

      item.innerHTML = `
        <div class="shipment-header">
          <div class="shipment-id">
            <strong>#${escapeHtml(s.shipment_number || s.id)}</strong>
          </div>
          <span class="status-badge badge-${statusClass}">
            ${formattedStatus}
          </span>
        </div>
        
        <div class="shipment-body">
          <div class="row">
            <span class="label">📍 Pickup Location:</span>
            <span class="value">${escapeHtml(s.pickup_location || 'N/A')}</span>
          </div>
          <div class="row">
            <span class="label">🎯 Delivery Location:</span>
            <span class="value">${escapeHtml(s.delivery_location || 'N/A')}</span>
          </div>
          ${s.customer_name ? `
            <div class="row">
              <span class="label">👤 Customer:</span>
              <span class="value">${escapeHtml(s.customer_name)}</span>
            </div>
          ` : ''}
          ${isCOD ? `
            <div class="row">
              <span class="label">💰 COD Amount:</span>
              <span class="value">
                ₹${parseFloat(s.cod_amount).toFixed(2)}
                <span class="cod-badge">COD</span>
              </span>
            </div>
          ` : ''}
        </div>
        
        <div class="shipment-footer">
          <button class="btn-view" data-id="${s.id}">
            <span>View Details</span>
            <svg style="width: 18px; height: 18px; transition: transform 0.3s ease;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </button>
        </div>
      `;

      // Enhanced button interaction
      const viewBtn = item.querySelector(".btn-view");
      const btnArrow = viewBtn.querySelector("svg");
      
      viewBtn.addEventListener("mouseenter", () => {
        if (btnArrow) {
          btnArrow.style.transform = "translateX(4px)";
        }
      });
      
      viewBtn.addEventListener("mouseleave", () => {
        if (btnArrow) {
          btnArrow.style.transform = "translateX(0)";
        }
      });
      
      // FIND THIS SECTION in your shipments.js (around line 380-430)
      // and REPLACE the viewBtn.addEventListener section with this:

      viewBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        
        // ===== ADD THESE DEBUG LOGS =====
        console.log("=== VIEW DETAILS CLICKED ===");
        console.log("Full shipment object:", s);
        console.log("Shipment ID:", s.id);
        console.log("Shipment Number:", s.shipment_number);
        console.log("Target URL:", `shipment_details.html?id=${s.id}`);
        console.log("============================");
        // ================================
        
        // Enhanced loading state
        viewBtn.style.opacity = "0.6";
        viewBtn.style.cursor = "wait";
        viewBtn.innerHTML = `
          <div style="
            width: 16px;
            height: 16px;
            border: 2px solid rgba(255, 255, 255, 0.3);
            border-top-color: white;
            border-radius: 50%;
            animation: spin 0.8s linear infinite;
          "></div>
          <span>Loading...</span>
        `;
        
        // Navigate with slight delay for visual feedback
        setTimeout(() => {
          console.log("Now navigating to:", `shipment_details.html?id=${s.id}`);
          window.location.href = `shipment_details.html?id=${s.id}`;
        }, 300);
      });

      // Make entire card clickable with ripple effect
      item.addEventListener("click", (e) => {
        if (e.target.closest('.btn-view')) return;
        
        // Add ripple effect
        const ripple = document.createElement('div');
        const rect = item.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        ripple.style.cssText = `
          position: absolute;
          left: ${x}px;
          top: ${y}px;
          width: 0;
          height: 0;
          border-radius: 50%;
          background: rgba(255, 107, 53, 0.3);
          transform: translate(-50%, -50%);
          animation: ripple 0.6s ease-out;
          pointer-events: none;
        `;
        
        item.style.position = 'relative';
        item.appendChild(ripple);
        
        setTimeout(() => {
          ripple.remove();
          window.location.href = `shipment_details.html?id=${s.id}`;
        }, 300);
      });

      listContainer.appendChild(item);
    });

    // Show success toast with count
    showSuccessToast(`✓ ${shipments.length} shipment${shipments.length !== 1 ? 's' : ''} loaded successfully`);
    
  } catch (err) {
    showErrorState(listContainer, err.message || 'Unable to connect to server');
  }
}

/* ============================================
   INJECT ENHANCED STYLES
   ============================================ */
(function injectStyles() {
  const style = document.createElement('style');
  style.textContent = `
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    
    @keyframes fadeInUp {
      from {
        opacity: 0;
        transform: translateY(30px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
    
    @keyframes shake {
      0%, 100% { transform: translateX(0); }
      25% { transform: translateX(-10px); }
      75% { transform: translateX(10px); }
    }
    
    @keyframes shimmer {
      to { left: 100%; }
    }
    
    @keyframes ripple {
      to {
        width: 500px;
        height: 500px;
        opacity: 0;
      }
    }
    
    /* Smooth page transitions */
    body {
      transition: opacity 0.3s ease-out;
    }
    
    /* Enhanced scrollbar */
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
   INITIALIZATION WITH PAGE TRANSITION
   ============================================ */

window.addEventListener("load", () => {
  // Add smooth page fade-in
  document.body.style.opacity = '0';
  requestAnimationFrame(() => {
    document.body.style.transition = 'opacity 0.5s ease-out';
    document.body.style.opacity = '1';
  });
  
  // Load shipments
  loadShipments();
  
  console.log('✨ Shipments page loaded with enhanced UI');
});

// Keyboard shortcuts for better UX
document.addEventListener('keydown', (e) => {
  // Escape to go back to dashboard
  if (e.key === 'Escape') {
    window.location.href = 'dashboard.html';
  }
  
  // Ctrl/Cmd + R to refresh (with custom behavior)
  if ((e.ctrlKey || e.metaKey) && e.key === 'r') {
    e.preventDefault();
    location.reload();
  }
});

// Handle page visibility for better performance
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    console.log('Page visible - data is current');
  }
});

// Add smooth scroll behavior
document.documentElement.style.scrollBehavior = 'smooth';

console.log('🚚 SupplyLink Shipments - Enhanced UI Loaded');