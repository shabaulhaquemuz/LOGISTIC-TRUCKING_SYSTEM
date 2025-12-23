/* =========================================================
   script.js — Full Pro Upgrade (Modular, Robust, Performant)
   Works with backend base: http://127.0.0.1:8003
   Token key: "admin_token"
   ========================================================= */

/* -----------------------------
   CONFIG
   ----------------------------- */
const BASE_URL = "http://127.0.0.1:8003";
const TOKEN_KEY = "admin_token";

// Auto-refresh intervals (ms)
const DASHBOARD_REFRESH_MS = 30_000; // 30s - configurable

// Simple cache TTL
const CACHE_TTL_MS = 60_000; // 60s

/* -----------------------------
   Tiny Toaster (non-blocking)
   ----------------------------- */
const Toaster = (() => {
  let container = null;
  function ensure() {
    if (container) return container;
    container = document.createElement("div");
    container.id = "toaster-container";
    Object.assign(container.style, {
      position: "fixed",
      right: "18px",
      top: "18px",
      zIndex: 99999,
      display: "flex",
      flexDirection: "column",
      gap: "8px",
      maxWidth: "320px",
    });
    document.body.appendChild(container);
    return container;
  }
  function show(msg, type = "info", ttl = 3500) {
    const c = ensure();
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = msg;
    Object.assign(el.style, {
      background: type === "error" ? "#2b0000" : type === "success" ? "#08320a" : "#111",
      color: "#fff",
      padding: "10px 12px",
      borderRadius: "8px",
      boxShadow: "0 6px 18px rgba(0,0,0,0.5)",
      fontSize: "13px",
      opacity: "0",
      transform: "translateY(-6px)",
      transition: "opacity .22s ease, transform .22s ease",
    });
    c.appendChild(el);
    // animate in
    requestAnimationFrame(() => {
      el.style.opacity = "1";
      el.style.transform = "translateY(0)";
    });
    // remove
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateY(-6px)";
      setTimeout(() => el.remove(), 240);
    }, ttl);
  }
  return { show, ensure };
})();

/* -----------------------------
   Simple Local Cache (in-memory)
   - stores value and expiry
   ----------------------------- */
const SimpleCache = (() => {
  const map = new Map();
  function set(key, value, ttl = CACHE_TTL_MS) {
    map.set(key, { value, expiry: Date.now() + ttl });
  }
  function get(key) {
    const entry = map.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiry) {
      map.delete(key);
      return null;
    }
    return entry.value;
  }
  function del(key) { map.delete(key); }
  function clear() { map.clear(); }
  return { set, get, del, clear };
})();

/* -----------------------------
   Auth helpers
   ----------------------------- */
function getToken() { return localStorage.getItem(TOKEN_KEY); }
function setToken(token) { localStorage.setItem(TOKEN_KEY, token); }
function clearToken() { localStorage.removeItem(TOKEN_KEY); }

function logout() {
  clearToken();
  SimpleCache.clear();
  // redirect to login
  if (!window.location.pathname.endsWith("index.html") && window.location.pathname !== "/") {
    window.location.href = "index.html";
  } else {
    window.location.reload();
  }
}

/* -----------------------------
   Centralized API service
   - automatically attaches Authorization header
   - handles 401 -> logout
   - robust JSON parsing
   - returns parsed JSON or throws Error
   ----------------------------- */
async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };

  if (!options.noAuth && token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  // set JSON header for non-FormData bodies with an object body
  if (options.body && !(options.body instanceof FormData) && !(typeof options.body === "string")) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(options.body);
  }

  const cfg = { ...options, headers };

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, cfg);
  } catch (err) {
    Toaster.show("Network error. Check backend.", "error");
    throw new Error("NetworkError");
  }

  if (res.status === 401) {
    // token invalid/expired
    clearToken();
    Toaster.show("Session expired. Please login.", "error");
    setTimeout(() => { window.location.href = "index.html"; }, 700);
    throw new Error("Unauthorized");
  }

  // No content
  if (res.status === 204) return null;

  const text = await res.text().catch(() => "");
  let json = null;
  if (text) {
    try { json = JSON.parse(text); } catch { json = null; }
  }

  if (!res.ok) {
    const message = (json && (json.detail || json.message || json.error)) || res.statusText || `HTTP ${res.status}`;
    throw new Error(message);
  }

  return json;
}

/* -----------------------------
   Small utils
   ----------------------------- */
function escapeHtml(str) {
  if (str == null) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatStatus(s) {
  if (!s) return "—";
  return String(s).replace(/_/g, " ").toUpperCase();
}

function formatDate(dateString) {
  if (!dateString) return "—";
  try {
    const d = new Date(dateString);
    if (isNaN(d)) return dateString;
    return d.toLocaleString();
  } catch {
    return dateString;
  }
}

function getIdFromQuery() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");
  return id ? Number(id) : null;
}

/* -----------------------------
   Page controllers (modular)
   Each controller only runs when its DOM elements exist.
   ----------------------------- */

/* ===== LOGIN CONTROLLER ===== */
const LoginController = (() => {
  function init() {
    const form = document.getElementById("loginForm");
    if (!form) return;
    form.addEventListener("submit", handleLogin);
    // if already logged in, redirect
    if (getToken()) window.location.href = "dashboard.html";
  }

  async function handleLogin(e) {
    e.preventDefault();
    const username = (document.getElementById("username") || {}).value || "";
    const password = (document.getElementById("password") || {}).value || "";
    const msgEl = document.getElementById("message");

    if (!username || !password) {
      if (msgEl) { msgEl.textContent = "Enter username and password."; msgEl.className = "message error"; msgEl.style.display = "block"; }
      Toaster.show("Please enter credentials.", "error");
      return;
    }

    try {
      // API expects x-www-form-urlencoded
      const body = new URLSearchParams();
      body.append("username", username);
      body.append("password", password);

      const res = await fetch(`${BASE_URL}/admin/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString()
      });

      if (!res.ok) {
        const txt = await res.text().catch(() => "");
        let err = `Login failed (${res.status})`;
        try { const j = txt ? JSON.parse(txt) : null; err = (j && (j.detail || j.message)) || err; } catch {}
        Toaster.show(err, "error");
        if (msgEl) { msgEl.textContent = err; msgEl.className = "message error"; msgEl.style.display = "block"; }
        return;
      }

      const data = await res.json();
      const token = data.access_token || data.token || data.auth_token;
      if (!token) {
        Toaster.show("No token returned by server.", "error");
        return;
      }
      setToken(token);
      Toaster.show("Login successful.", "success");
      setTimeout(() => { window.location.href = "dashboard.html"; }, 500);
    } catch (err) {
      console.error("Login error:", err);
      Toaster.show(err.message || "Login failed", "error");
    }
  }

  return { init };
})();

/* ===== GLOBAL ADMIN INFO ===== */
async function loadAdminInfo() {
  const el = document.getElementById("adminName");
  if (!el) return;
  try {
    const admin = await apiFetch("/admin/me");
    el.textContent = admin.full_name || admin.email || "Admin";
  } catch (err) {
    console.warn("Admin info load failed:", err.message);
    el.textContent = "Admin";
  }
}

/* ===== DASHBOARD CONTROLLER ===== */
const DashboardController = (() => {
  let refreshTimer = null;

  // quick guard: only init when dashboard elements exist
  function isDashboard() {
    return !!document.getElementById("statTotalShipments");
  }

  async function loadDashboardStats() {
    if (!isDashboard()) return; // do nothing on other pages

    try {
      // Try cached first (shipments or drivers can be cached separately)
      let cachedShipments = SimpleCache.get("shipments");
      let cachedDrivers = SimpleCache.get("drivers");

      // fetch both if missing
      const [shipments, drivers] = await Promise.all([
        cachedShipments ? Promise.resolve(cachedShipments) : apiFetch("/admin/shipments"),
        cachedDrivers ? Promise.resolve(cachedDrivers) : apiFetch("/admin/drivers")
      ]);

      // cache
      if (!cachedShipments) SimpleCache.set("shipments", shipments);
      if (!cachedDrivers) SimpleCache.set("drivers", drivers);

      // store globally for other controllers if needed
      window._shipments = shipments || [];
      window._drivers = drivers || [];

      // Stats
      const total = (shipments || []).length;
      const inTransit = (shipments || []).filter(s => (s.status || "").toUpperCase() === "IN_TRANSIT").length;
      const delivered = (shipments || []).filter(s => (s.status || "").toUpperCase() === "DELIVERED").length;
      const activeDrivers = (drivers || []).filter(d => d.is_active).length;

      // set in DOM
      const setIf = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      setIf("statTotalShipments", total);
      setIf("statInTransit", inTransit);
      setIf("statDelivered", delivered);
      setIf("statActiveDrivers", activeDrivers);

      // recent shipments: latest by id (fallback when created_at missing)
      const tbody = document.getElementById("recentShipmentsBody");
      if (tbody) {
        tbody.innerHTML = "";
        const recent = (shipments || []).slice().sort((a,b) => (b.id - a.id)).slice(0, 6);
        if (!recent.length) {
          tbody.innerHTML = `<tr><td colspan="5">No shipments found.</td></tr>`;
        } else {
          const frag = document.createDocumentFragment();
          recent.forEach(s => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
              <td>${s.id}</td>
              <td>${escapeHtml(s.pickup_location || "—")}</td>
              <td>${escapeHtml(s.delivery_location || "—")}</td>
              <td>${formatStatus(s.status)}</td>
              <td>${s.driver_id ? `<a href="driver-details.html?id=${s.driver_id}">#${s.driver_id}</a>` : "—"}</td>
            `;
            frag.appendChild(tr);
          });
          tbody.appendChild(frag);
        }
      }

    } catch (err) {
      console.error("Dashboard load failed:", err);
      // show a non-blocking toast; do not alert
      Toaster.show("Failed to load dashboard data.", "error");
    }
  }

  function startAutoRefresh() {
    if (!isDashboard()) return;
    stopAutoRefresh();
    refreshTimer = setInterval(() => {
      // clear shipments cache to ensure fresh data for dashboard (optionally keep for perf)
      SimpleCache.del("shipments");
      SimpleCache.del("drivers");
      loadDashboardStats();
    }, DASHBOARD_REFRESH_MS);
  }
  function stopAutoRefresh() {
    if (refreshTimer) {
      clearInterval(refreshTimer);
      refreshTimer = null;
    }
  }

  function init() {
    // run only when on dashboard
    if (!isDashboard()) return;
    loadDashboardStats();
    startAutoRefresh();
  }

  return { init, load: loadDashboardStats, start: startAutoRefresh, stop: stopAutoRefresh };
})();

/* ===== SHIPMENTS CONTROLLER ===== */
const ShipmentsController = (() => {
  // guard
  function isShipmentsPage() {
    return !!document.getElementById("shipmentsTableBody");
  }

  async function loadShipments() {
    if (!isShipmentsPage()) return;
    try {
      // prefer cache for short TTL
      let shipments = SimpleCache.get("shipments");
      if (!shipments) {
        shipments = await apiFetch("/admin/shipments");
        SimpleCache.set("shipments", shipments);
      }
      window._shipments = shipments || [];
      renderShipmentsTable(window._shipments);
    } catch (err) {
      console.error("loadShipments:", err);
      Toaster.show("Failed to load shipments.", "error");
      const tbody = document.getElementById("shipmentsTableBody");
      if (tbody) tbody.innerHTML = `<tr><td colspan="6">Failed to load shipments.</td></tr>`;
    }
  }

  function renderShipmentsTable(shipments) {
    const tbody = document.getElementById("shipmentsTableBody");
    if (!tbody) return;
    tbody.innerHTML = "";

    if (!shipments || shipments.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6">No shipments found.</td></tr>`;
      return;
    }

    // use document fragment for speed
    const frag = document.createDocumentFragment();
    shipments.forEach(s => {
      const tr = document.createElement("tr");
      const driverCell = s.driver_id ? `<a href="driver-details.html?id=${s.driver_id}">#${s.driver_id}</a>` : "—";
      tr.innerHTML = `
        <td>${s.id}</td>
        <td>${escapeHtml(s.pickup_location || "—")}</td>
        <td>${escapeHtml(s.delivery_location || "—")}</td>
        <td>${formatStatus(s.status)}</td>
        <td>${driverCell}</td>
        <td><a class="view-btn" href="shipment-details.html?id=${s.id}">View</a></td>
      `;
      frag.appendChild(tr);
    });

    tbody.appendChild(frag);
  }

  function filterShipments() {
    const qEl = document.getElementById("shipmentSearch");
    if (!qEl) return;
    const raw = qEl.value.trim();
    if (!window._shipments) window._shipments = [];
    if (!raw) {
      renderShipmentsTable(window._shipments);
      return;
    }

    const tokens = raw.split(/\s+/).map(t => t.trim().toLowerCase()).filter(Boolean);
    const filtered = window._shipments.filter(s => tokens.every(tok => matchShipmentToken(s, tok)));
    renderShipmentsTable(filtered);
  }

  function matchShipmentToken(s, tok) {
    const t = tok.toLowerCase();
    if (t.startsWith("#") || t.startsWith("id:")) {
      const id = Number(t.replace("#", "").replace("id:", ""));
      return Number(s.id) === id;
    }
    if (t.startsWith("driver:") || t.startsWith("d:") || t.startsWith("driver#")) {
      const id = Number(t.replace("driver:", "").replace("d:", "").replace("driver#", "").replace("#", ""));
      return Number(s.driver_id) === id;
    }
    if (t.startsWith("status:")) {
      const val = t.split(":")[1].toUpperCase();
      return (s.status || "").toUpperCase() === val;
    }
    // generic match
    const fields = [
      (s.pickup_location || "").toLowerCase(),
      (s.delivery_location || "").toLowerCase(),
      (s.cargo_type || "").toLowerCase(),
      (s.status || "").toLowerCase(),
      String(s.id || "").toLowerCase(),
      String(s.driver_id || "").toLowerCase()
    ];
    return fields.some(f => f.includes(t));
  }

  function init() {
    if (!isShipmentsPage()) return;
    // wire search
    const s = document.getElementById("shipmentSearch");
    if (s) s.addEventListener("input", debounce(filterShipments, 180));
    loadShipments();
  }

  return { init, load: loadShipments, filter: filterShipments };
})();

/* ===== SHIPMENT DETAILS CONTROLLER ===== */
const ShipmentDetailsController = (() => {
  function isShipmentDetails() {
    return !!document.getElementById("ship_id");
  }

  async function loadShipmentDetails() {
    if (!isShipmentDetails()) return;
    const id = getIdFromQuery();
    if (!id) {
      Toaster.show("Shipment ID missing from URL.", "error");
      return;
    }
    try {
      const s = await apiFetch(`/admin/shipments/${id}`);
      window._currentShipment = s;

      const put = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val ?? "—";
      };

      put("ship_id", s.id);
      put("ship_type", s.cargo_type || s.type || "—");
      put("ship_status", formatStatus(s.status));
      put("ship_driver", s.driver_id ? `#${s.driver_id}` : (s.driver_name ? s.driver_name : "—"));
      put("ship_origin", s.pickup_location || "—");
      put("ship_destination", s.delivery_location || "—");
      put("ship_weight", s.weight != null ? `${s.weight}` : "—");
      put("ship_created", formatDate(s.created_at || s.created || s.createdAt));
    } catch (err) {
      console.error("loadShipmentDetails:", err);
      Toaster.show("Failed to load shipment details.", "error");
    }
  }

  async function loadDriversForAssign() {
    if (!isShipmentDetails()) return;
    try {
      let drivers = SimpleCache.get("drivers");
      if (!drivers) {
        drivers = await apiFetch("/admin/drivers");
        SimpleCache.set("drivers", drivers);
      }
      window._drivers = drivers || [];
      const sel = document.getElementById("assignDriverSelect");
      if (!sel) return;
      sel.innerHTML = `<option value="">Select a driver...</option>`;
      drivers.forEach(d => {
        const opt = document.createElement("option");
        opt.value = d.id;
        opt.textContent = `${d.full_name || d.email || d.id} (${d.id}) ${d.is_active ? "" : "—inactive"}`;
        sel.appendChild(opt);
      });
    } catch (err) {
      console.error("loadDriversForAssign:", err);
      Toaster.show("Failed to load drivers for assign.", "error");
    }
  }

  async function assignDriverToShipment() {
    if (!isShipmentDetails()) return;
    const id = getIdFromQuery();
    const sel = document.getElementById("assignDriverSelect");
    if (!sel) { Toaster.show("Driver select not found.", "error"); return; }
    const driverId = sel.value ? Number(sel.value) : null;
    if (!driverId) { Toaster.show("Choose a driver.", "error"); return; }
    try {
      const updated = await apiFetch(`/admin/shipments/${id}/assign-driver`, {
        method: "POST",
        body: { driver_id: driverId }
      });
      window._currentShipment = updated;
      Toaster.show("Driver assigned successfully.", "success");
      // refresh local caches/tables
      SimpleCache.del("shipments");
      ShipmentsController.load();
      DashboardController.load();
      loadShipmentDetails();
    } catch (err) {
      console.error("assignDriver:", err);
      Toaster.show(err.message || "Failed to assign driver.", "error");
    }
  }

  async function updateShipmentStatus() {
    if (!isShipmentDetails()) return;
    const id = getIdFromQuery();
    const sel = document.getElementById("updateStatusSelect");
    if (!sel) { Toaster.show("Status selector not found.", "error"); return; }
    const status = sel.value;
    if (!status) { Toaster.show("Choose a status.", "error"); return; }
    try {
      const updated = await apiFetch(`/admin/shipments/${id}/status`, {
        method: "PUT",
        body: { status }
      });
      window._currentShipment = updated;
      Toaster.show("Shipment status updated.", "success");
      SimpleCache.del("shipments");
      ShipmentsController.load();
      DashboardController.load();
      loadShipmentDetails();
    } catch (err) {
      console.error("updateShipmentStatus:", err);
      Toaster.show(err.message || "Failed to update status.", "error");
    }
  }

  function init() {
    if (!isShipmentDetails()) return;
    // wire UI buttons (defensive)
    const assignBtn = document.getElementById("assignDriverBtn");
    if (assignBtn) assignBtn.addEventListener("click", assignDriverToShipment);
    const updateBtn = document.getElementById("updateStatusBtn");
    if (updateBtn) updateBtn.addEventListener("click", updateShipmentStatus);

    loadShipmentDetails();
    loadDriversForAssign();
  }

  return { init, load: loadShipmentDetails, assign: assignDriverToShipment, update: updateShipmentStatus };
})();

/* ===== DRIVERS CONTROLLER ===== */
const DriversController = (() => {
  function isDriversPage() {
    return !!document.getElementById("driversTableBody");
  }

  async function loadDrivers() {
    if (!isDriversPage()) return;
    try {
      let drivers = SimpleCache.get("drivers");
      if (!drivers) {
        drivers = await apiFetch("/admin/drivers");
        SimpleCache.set("drivers", drivers);
      }
      window._drivers = drivers || [];
      renderDriversTable(window._drivers);
    } catch (err) {
      console.error("loadDrivers:", err);
      Toaster.show("Failed to load drivers.", "error");
      const tbody = document.getElementById("driversTableBody");
      if (tbody) tbody.innerHTML = `<tr><td colspan="6">Failed to load drivers.</td></tr>`;
    }
  }

  function renderDriversTable(drivers) {
    const tbody = document.getElementById("driversTableBody");
    if (!tbody) return;
    tbody.innerHTML = "";
    if (!drivers || drivers.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6">No drivers found.</td></tr>`;
      return;
    }
    const frag = document.createDocumentFragment();
    drivers.forEach(d => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${d.id}</td>
        <td>${escapeHtml(d.full_name || d.name || "—")}</td>
        <td>${escapeHtml(d.email || "—")}</td>
        <td>${d.is_active ? "Active" : "Inactive"}</td>
        <td>${d.is_active ? "Yes" : "No"}</td>
        <td><a class="view-btn" href="driver-details.html?id=${d.id}">View</a></td>
      `;
      frag.appendChild(tr);
    });
    tbody.appendChild(frag);
  }

  function filterDrivers() {
    const qEl = document.getElementById("driverSearch");
    if (!qEl) return;
    const raw = qEl.value.trim();
    if (!window._drivers) window._drivers = [];
    if (!raw) { renderDriversTable(window._drivers); return; }
    const tokens = raw.split(/\s+/).map(t => t.toLowerCase());
    const filtered = window._drivers.filter(d => tokens.every(tok => matchDriverToken(d, tok)));
    renderDriversTable(filtered);
  }

  function matchDriverToken(d, tok) {
    const t = tok.toLowerCase();
    if (t.startsWith("#") || t.startsWith("id:")) {
      const id = Number(t.replace("#", "").replace("id:", ""));
      return Number(d.id) === id;
    }
    if (t.startsWith("name:")) return (d.full_name || d.name || "").toLowerCase().includes(t.split(":")[1]);
    if (t.startsWith("email:")) return (d.email || "").toLowerCase().includes(t.split(":")[1]);
    const fields = [(d.full_name || d.name || "").toLowerCase(), (d.email || "").toLowerCase(), (d.phone || "").toLowerCase()];
    return fields.some(f => f.includes(t));
  }

  function init() {
    if (!isDriversPage()) return;
    const s = document.getElementById("driverSearch");
    if (s) s.addEventListener("input", debounce(filterDrivers, 180));
    loadDrivers();
  }

  return { init, load: loadDrivers, filter: filterDrivers };
})();

/* ===== DRIVER DETAILS CONTROLLER ===== */
const DriverDetailsController = (() => {
  function isDriverDetails() {
    return !!document.getElementById("driver_id");
  }

  async function loadDriverDetails() {
    if (!isDriverDetails()) return;
    const id = getIdFromQuery();
    if (!id) { Toaster.show("Driver ID missing.", "error"); return; }
    try {
      const d = await apiFetch(`/admin/drivers/${id}`);
      window._currentDriver = d;
      const put = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val ?? "—"; };
      put("driver_id", d.id);
      put("driver_name", d.full_name || d.name || "—");
      put("driver_email", d.email || "—");
      put("driver_phone", d.phone || "—");
      put("driver_status", d.is_active ? "Active" : "Inactive");
      put("driver_created", formatDate(d.created_at || d.created || d.createdAt));
      put("driver_approved", d.is_active ? "Yes" : "No");
      const sel = document.getElementById("driverStatusSelect");
      if (sel) sel.value = d.is_active ? "true" : "false";
    } catch (err) {
      console.error("loadDriverDetails:", err);
      Toaster.show("Failed to load driver details.", "error");
    }
  }

  async function updateDriverStatus() {
    if (!isDriverDetails()) return;
    const id = getIdFromQuery();
    const sel = document.getElementById("driverStatusSelect");
    if (!sel) { Toaster.show("Status selector missing.", "error"); return; }
    const isActive = sel.value === "true";
    try {
      const updated = await apiFetch(`/admin/drivers/${id}/status`, { method: "PUT", body: { is_active: isActive } });
      window._currentDriver = updated;
      Toaster.show("Driver status updated.", "success");
      DriversController.load();
      loadDriverDetails();
      DashboardController.load();
    } catch (err) {
      console.error("updateDriverStatus:", err);
      Toaster.show(err.message || "Failed to update driver status.", "error");
    }
  }

  async function approveDriver() {
    if (!isDriverDetails()) return;
    const id = getIdFromQuery();
    try {
      const updated = await apiFetch(`/admin/drivers/${id}/approve`, { method: "POST" });
      window._currentDriver = updated;
      Toaster.show("Driver approved.", "success");
      DriversController.load(); loadDriverDetails(); DashboardController.load();
    } catch (err) {
      console.error("approveDriver:", err);
      Toaster.show(err.message || "Failed to approve driver.", "error");
    }
  }

  async function deactivateDriver() {
    if (!isDriverDetails()) return;
    const id = getIdFromQuery();
    try {
      const updated = await apiFetch(`/admin/drivers/${id}/deactivate`, { method: "POST" });
      window._currentDriver = updated;
      Toaster.show("Driver deactivated.", "success");
      DriversController.load(); loadDriverDetails(); DashboardController.load();
    } catch (err) {
      console.error("deactivateDriver:", err);
      Toaster.show(err.message || "Failed to deactivate driver.", "error");
    }
  }

  function init() {
    if (!isDriverDetails()) return;
    // wire buttons
    const updateBtn = document.getElementById("driverStatusUpdateBtn");
    if (updateBtn) updateBtn.addEventListener("click", updateDriverStatus);
    const approveBtn = document.getElementById("approveDriverBtn");
    if (approveBtn) approveBtn.addEventListener("click", approveDriver);
    const deactivateBtn = document.getElementById("deactivateDriverBtn");
    if (deactivateBtn) deactivateBtn.addEventListener("click", deactivateDriver);

    loadDriverDetails();
  }

  return { init, load: loadDriverDetails, approve: approveDriver, deactivate: deactivateDriver, update: updateDriverStatus };
})();

/* -----------------------------
   Utility: debounce
   ----------------------------- */
function debounce(fn, wait = 200) {
  let t = null;
  return function (...args) {
    clearTimeout(t);
    t = setTimeout(() => fn.apply(this, args), wait);
  };
}

/* -----------------------------
   Initialize everything (auto-detect pages)
   Called once when script loads
   ----------------------------- */
function bootstrap() {
  // attach global logout if button exists
  const logoutBtn = document.querySelector(".logout-btn");
  if (logoutBtn) logoutBtn.addEventListener("click", logout);

  // init controllers (they will no-op if not on their page)
  LoginController.init();
  loadAdminInfo(); // attempt load admin name early
  DashboardController.init();
  ShipmentsController.init();
  ShipmentDetailsController.init();
  DriversController.init();
  DriverDetailsController.init();

  // global escape hotkey for toaster debug (optional)
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      Toaster.show("Escape pressed", "info", 800);
    }
  });

  // ensure clickables remain clickable: event delegation for dynamic content
  // Example: any dynamically created .view-btn will work
  document.addEventListener("click", (ev) => {
    const t = ev.target;
    // handle delegation for view links — let default navigate
    // handle delegation for any dynamic buttons by data-action attribute
    const btn = t.closest("[data-action]");
    if (btn) {
      const action = btn.getAttribute("data-action");
      // map actions
      switch (action) {
        case "assign-driver": ShipmentDetailsController.assign && ShipmentDetailsController.assign(); break;
        case "update-shipment-status": ShipmentDetailsController.update && ShipmentDetailsController.update(); break;
        case "update-driver-status": DriverDetailsController.update && DriverDetailsController.update(); break;
        case "approve-driver": DriverDetailsController.approve && DriverDetailsController.approve(); break;
        case "deactivate-driver": DriverDetailsController.deactivate && DriverDetailsController.deactivate(); break;
        default:
          // allow other handlers
          break;
      }
    }
  }, { passive: true });
}

// run bootstrap immediately (script is loaded with defer in your HTML)
bootstrap();

/* -----------------------------
   Expose legacy functions for inline HTML compatibility
   (keeps same function names you used)
   ----------------------------- */
window.initLoginPage = LoginController.init;
window.loginAdmin = null; // handled inside controller
window.getToken = getToken;
window.setToken = setToken;
window.clearToken = clearToken;
window.logout = logout;
window.fetchAPI = apiFetch;

window.checkAuth = function() {
  const token = getToken();
  const path = window.location.pathname;
  const isLogin = path.endsWith("index.html") || path === "/" || path.endsWith("/");
  if (!token && !isLogin) {
    window.location.href = "index.html";
    return false;
  }
  return true;
};
window.protectRoute = window.checkAuth;

window.loadAdminInfo = loadAdminInfo;
window.loadDashboardStats = DashboardController.load;

window.loadShipments = ShipmentsController.load;
window.filterShipments = ShipmentsController.filter;
window.getIdFromQuery = getIdFromQuery;
window.loadShipmentDetails = ShipmentDetailsController.load;
window.loadDriversForAssign = ShipmentDetailsController.loadDriversForAssign;
window.assignDriverToShipment = ShipmentDetailsController.assign;
window.updateShipmentStatus = ShipmentDetailsController.update;

window.loadDrivers = DriversController.load;
window.filterDrivers = DriversController.filter;

window.loadDriverDetails = DriverDetailsController.load;
window.updateDriverStatus = DriverDetailsController.update;
window.approveDriver = DriverDetailsController.approve;
window.deactivateDriver = DriverDetailsController.deactivate;

/* -----------------------------
   End of script.js
   ----------------------------- */

