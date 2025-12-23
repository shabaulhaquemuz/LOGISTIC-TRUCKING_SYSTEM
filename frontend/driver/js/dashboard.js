// js/dashboard.js
// ============================================
// SUPPLYLINK DRIVER DASHBOARD - PREMIUM JS
// Enhanced with Voice Assistant (FIXED)
// ============================================

const API_BASE = "http://127.0.0.1:8002/api/driver";

// ============================================
// MAIN INITIALIZATION - SINGLE ENTRY POINT
// ============================================
document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("access_token");

    if (!token) {
        window.location.href = "index.html";
        return;
    }

    // Initialize driver name display
    initializeDriverInfo();

    // Load dashboard data
    loadDashboardData(token);

    // Setup logout button
    setupLogoutButton();

    // ✅ Initialize Voice Assistant (MOVED HERE)
    initializeVoiceAssistant();
});

// ============================================
// DRIVER INFO INITIALIZATION
// ============================================
function initializeDriverInfo() {
    const driverInfoRaw = localStorage.getItem("driver_info");
    if (driverInfoRaw) {
        try {
            const driverInfo = JSON.parse(driverInfoRaw);
            const name = driverInfo.full_name || "Driver";
            
            const driverNameEl = document.getElementById("driverName");
            if (driverNameEl) {
                driverNameEl.textContent = name;
            }
            
            const driverNameWelcome = document.getElementById("driverNameWelcome");
            if (driverNameWelcome) {
                driverNameWelcome.textContent = name;
            }
        } catch (e) {
            console.error("Error parsing driver info:", e);
            setDefaultDriverName();
        }
    } else {
        setDefaultDriverName();
    }
}

function setDefaultDriverName() {
    const driverNameEl = document.getElementById("driverName");
    if (driverNameEl) {
        driverNameEl.textContent = "Driver";
    }
    const driverNameWelcome = document.getElementById("driverNameWelcome");
    if (driverNameWelcome) {
        driverNameWelcome.textContent = "Driver";
    }
}

// ============================================
// LOGOUT BUTTON SETUP
// ============================================
function setupLogoutButton() {
    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            localStorage.removeItem("access_token");
            localStorage.removeItem("driver_info");
            window.location.href = "index.html";
        });
    }
}

// ============================================
// COUNTER ANIMATION (Enhanced)
// ============================================
function animateCounter(id, target, suffix = '') {
    let current = 0;
    const element = document.getElementById(id);
    if (!element) return;
    
    const duration = 1500;
    const steps = 60;
    const increment = target / steps;
    const stepTime = duration / steps;
    
    const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
            current = target;
            clearInterval(timer);
        }
        element.textContent = Math.floor(current) + suffix;
    }, stepTime);
}

// ============================================
// LOAD DASHBOARD DATA
// ============================================
async function loadDashboardData(token) {
    try {
        const res = await fetch(`${API_BASE}/dashboard`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!res.ok) {
            console.error("Error loading dashboard data");
            showErrorState();
            return;
        }

        const data = await res.json();

        setTimeout(() => {
            animateCounter('metricDeliveries', data.total_deliveries_today || 0);
            animateCounter('metricPending', data.pending_shipments || 0);
            animateCounter('metricCompleted', data.completed_shipments || 0);
            animateCounter('metricFailed', data.failed_shipments || 0);
        }, 500);

        displayCurrentShipment(data.current_shipment);
        displayLastLocation(data.last_known_location);

    } catch (err) {
        console.error("Dashboard load error:", err);
        showErrorState();
    }
}

// ============================================
// DISPLAY CURRENT SHIPMENT
// ============================================
// ============================================
// DISPLAY CURRENT SHIPMENT (WITH ID STORAGE)
// ============================================
function displayCurrentShipment(shipment) {
    const box = document.getElementById("currentShipmentBox");
    if (!box) return;

    if (shipment) {
        // Store shipment ID for voice commands
        box.setAttribute('data-shipment-id', shipment.id);
        
        box.innerHTML = `
            <div class="ship-info">
                <div class="ship-info-item">
                    <span class="ship-info-label">ID</span>
                    <span class="ship-info-value">${escapeHtml(shipment.id)}</span>
                </div>

                <div class="ship-info-item">
                    <span class="ship-info-label">Shipment Number</span>
                    <span class="ship-info-value">${escapeHtml(shipment.shipment_number)}</span>
                </div>

                <div class="ship-info-item">
                    <span class="ship-info-label">Pickup Location</span>
                    <span class="ship-info-value">${escapeHtml(shipment.pickup_location)}</span>
                </div>

                <div class="ship-info-item">
                    <span class="ship-info-label">Delivery Location</span>
                    <span class="ship-info-value">${escapeHtml(shipment.delivery_location)}</span>
                </div>

                <div class="ship-info-item">
                    <span class="ship-info-label">Status</span>
                    <span class="ship-info-value">${getStatusBadge(shipment.status)}</span>
                </div>

                <div class="ship-info-item">
                    <span class="ship-info-label">Predicted ETA (AI)</span>
                    <span class="ship-info-value">
                        ${shipment.predicted_eta_at
                            ? formatDateTime(shipment.predicted_eta_at)
                            : '<span style="color:#94a3b8;">Calculating…</span>'}
                    </span>
                </div>

            </div>
        `;
    } else {
        box.removeAttribute('data-shipment-id');
        box.innerHTML = `
            <div class="shipment-empty">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="1" y="3" width="15" height="13"></rect>
                    <polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon>
                    <circle cx="5.5" cy="18.5" r="2.5"></circle>
                    <circle cx="18.5" cy="18.5" r="2.5"></circle>
                </svg>
                <p>No active shipments right now</p>
            </div>
        `;
    }
}

// ============================================
// DISPLAY LAST KNOWN LOCATION
// ============================================
function displayLastLocation(location) {
    const box = document.getElementById("locationBox");
    if (!box) return;

    if (location) {
        box.innerHTML = `
            <div class="location-grid">
                <div class="location-item">
                    <div class="location-label">Latitude</div>
                    <div class="location-value">${escapeHtml(location.latitude)}</div>
                </div>
                <div class="location-item">
                    <div class="location-label">Longitude</div>
                    <div class="location-value">${escapeHtml(location.longitude)}</div>
                </div>
                <div class="location-item">
                    <div class="location-label">Location</div>
                    <div class="location-value">${escapeHtml(location.location_name)}</div>
                </div>
                <div class="location-item">
                    <div class="location-label">Last Update</div>
                    <div class="location-value">${formatDateTime(location.timestamp)}</div>
                </div>
            </div>
        `;
    } else {
        box.innerHTML = `
            <div class="location-empty">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <circle cx="12" cy="10" r="3"></circle>
                </svg>
                <p>No recent location updates</p>
            </div>
        `;
    }
}

// ============================================
// UTILITY FUNCTIONS
// ============================================
function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    const div = document.createElement('div');
    div.textContent = text.toString();
    return div.innerHTML;
}

function formatDateTime(timestamp) {
    if (!timestamp) return 'N/A';
    try {
        const date = new Date(timestamp);
        return date.toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
    } catch (e) {
        return timestamp;
    }
}

function getStatusBadge(status) {
    if (!status) return '<span style="color: #94a3b8;">N/A</span>';
    
    const statusLower = status.toLowerCase();
    let color = '#94a3b8';
    
    if (statusLower.includes('in_transit') || statusLower.includes('transit')) {
        color = '#3b82f6';
    } else if (statusLower.includes('delivered') || statusLower.includes('completed')) {
        color = '#10b981';
    } else if (statusLower.includes('pending') || statusLower.includes('assigned')) {
        color = '#f59e0b';
    } else if (statusLower.includes('failed') || statusLower.includes('cancelled')) {
        color = '#ef4444';
    }
    
    return `<span style="color: ${color}; font-weight: 700; text-transform: uppercase;">${escapeHtml(status)}</span>`;
}

function showErrorState() {
    const boxes = ['currentShipmentBox', 'locationBox'];
    boxes.forEach(boxId => {
        const box = document.getElementById(boxId);
        if (box) {
            box.innerHTML = `
                <div style="text-align: center; padding: 40px 20px; color: #ef4444;">
                    <svg style="width: 48px; height: 48px; margin-bottom: 12px; opacity: 0.5;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="12" cy="12" r="10"></circle>
                        <line x1="12" y1="8" x2="12" y2="12"></line>
                        <line x1="12" y1="16" x2="12.01" y2="16"></line>
                    </svg>
                    <p>Unable to load data. Please refresh the page.</p>
                </div>
            `;
        }
    });
}

// ============================================
// VOICE ASSISTANT INITIALIZATION (FIXED)
// ============================================
function initializeVoiceAssistant() {
    const micBtn = document.getElementById("startVoiceBtn");
    const output = document.getElementById("voiceOutput");

    if (!micBtn || !output) {
        console.error("❌ Voice UI elements not found");
        return;
    }

    // Check browser support
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
        output.innerText = "❌ Voice not supported in this browser";
        output.style.display = "block";
        micBtn.disabled = true;
        micBtn.style.opacity = "0.5";
        micBtn.style.cursor = "not-allowed";
        console.error("❌ Web Speech API not supported");
        return;
    }

    // Initialize recognition
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    let isListening = false;

    // Click handler
    micBtn.addEventListener("click", () => {
        if (isListening) {
            recognition.stop();
            return;
        }

        try {
            output.innerText = "🎧 Listening...";
            output.style.display = "block";
            micBtn.style.transform = "scale(1.1)";
            micBtn.style.boxShadow = "0 15px 50px rgba(255, 107, 53, 0.8)";
            isListening = true;
            recognition.start();
            console.log("🎤 Voice recognition started");
        } catch (error) {
            console.error("❌ Recognition start error:", error);
            output.innerText = "❌ Failed to start mic";
            resetMicButton();
        }
    });

    // Result handler
    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        const confidence = event.results[0][0].confidence;
        
        output.innerText = `✅ You said: "${transcript}"`;
        console.log("🎤 VOICE INPUT:", transcript);
        console.log("🎯 Confidence:", (confidence * 100).toFixed(1) + "%");
        
        // TODO: Add command processing here
        processVoiceCommand(transcript);
        
        resetMicButton();
    };

    // Error handler
    recognition.onerror = (event) => {
        console.error("❌ Voice error:", event.error);
        
        let errorMsg = "❌ Mic error: ";
        switch(event.error) {
            case 'no-speech':
                errorMsg += "No speech detected";
                break;
            case 'audio-capture':
                errorMsg += "No microphone found";
                break;
            case 'not-allowed':
                errorMsg += "Microphone permission denied";
                break;
            case 'network':
                errorMsg += "Network error";
                break;
            default:
                errorMsg += event.error;
        }
        
        output.innerText = errorMsg;
        resetMicButton();
    };

    // End handler
    recognition.onend = () => {
        console.log("🎤 Voice recognition ended");
        if (isListening) {
            resetMicButton();
        }
    };

    // Reset button state
    function resetMicButton() {
        isListening = false;
        micBtn.style.transform = "scale(1)";
        micBtn.style.boxShadow = "0 15px 40px rgba(255, 107, 53, 0.6)";
        
        // Hide output after 5 seconds
        setTimeout(() => {
            if (output.innerText !== "🎧 Listening...") {
                output.style.display = "none";
            }
        }, 5000);
    }

    console.log("✅ Voice Assistant initialized successfully");
}

// ============================================
// VOICE COMMAND PROCESSING (PLACEHOLDER)
// ============================================
// REPLACE the existing processVoiceCommand function with this:

async function processVoiceCommand(transcript) {
    const text = transcript.toLowerCase();
    const output = document.getElementById("voiceOutput");
    
    // Get current shipment ID from dashboard
    const shipmentData = getCurrentShipmentId();
    
    if (!shipmentData) {
        output.innerText = "⚠️ No active shipment found";
        output.style.display = "block";
        console.warn("No active shipment for voice command");
        return;
    }
    
    // Handle navigation commands (local only - no API call)
    if (text.includes("refresh") || text.includes("reload")) {
        console.log("🔄 Refreshing dashboard...");
        const token = localStorage.getItem("access_token");
        if (token) loadDashboardData(token);
        return;
    }
    
    if (text.includes("shipment") || text.includes("shipments")) {
        console.log("📦 Navigating to shipments...");
        window.location.href = "shipments.html";
        return;
    }
    
    if (text.includes("profile")) {
        console.log("👤 Navigating to profile...");
        window.location.href = "profile.html";
        return;
    }
    
    if (text.includes("logout") || text.includes("log out")) {
        console.log("🚪 Logging out...");
        localStorage.removeItem("access_token");
        localStorage.removeItem("driver_info");
        window.location.href = "index.html";
        return;
    }
    
    // Send status update commands to backend
    output.innerText = "⏳ Processing command...";
    output.style.display = "block";
    
    try {
        const token = localStorage.getItem("access_token");
        if (!token) {
            throw new Error("Not authenticated");
        }
        
        const response = await fetch(`${API_BASE}/voice-command`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                command: transcript,
                shipment_id: shipmentData.id
            })
        });
        
        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }
        
        const result = await response.json();
        
        // Display result
        if (result.status_updated) {
            output.innerText = `✅ ${result.message}`;
            output.style.color = "#10b981";
            
            // Refresh dashboard to show updated status
            setTimeout(() => {
                const token = localStorage.getItem("access_token");
                if (token) loadDashboardData(token);
            }, 1500);
        } else {
            output.innerText = `ℹ️ ${result.message}`;
            output.style.color = "#f59e0b";
        }
        
        console.log("🎤 Voice command result:", result);
        
    } catch (error) {
        console.error("❌ Voice command error:", error);
        output.innerText = "❌ Failed to process command";
        output.style.color = "#ef4444";
    }
}

// Helper function to extract current shipment ID from DOM
// REPLACE getCurrentShipmentId with this simpler version:

function getCurrentShipmentId() {
    const box = document.getElementById("currentShipmentBox");
    if (!box) return null;
    
    const shipmentId = box.getAttribute('data-shipment-id');
    if (shipmentId) {
        return { id: parseInt(shipmentId) };
    }
    return null;
}

// ============================================
// PAGE VISIBILITY API
// ============================================
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
        const token = localStorage.getItem("access_token");
        if (token) {
            loadDashboardData(token);
        }
    }
});

// ============================================
// KEYBOARD SHORTCUTS
// ============================================
document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'r') {
        e.preventDefault();
        const token = localStorage.getItem("access_token");
        if (token) {
            loadDashboardData(token);
        }
    }
    
    if (e.key === 'Escape' && e.shiftKey) {
        const logoutBtn = document.getElementById("logoutBtn");
        if (logoutBtn) {
            logoutBtn.click();
        }
    }
});

console.log('✅ Dashboard loaded with Voice Assistant!');