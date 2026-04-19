/* ================================================================
   FUELFIND PRO — app.js
   TABLE OF CONTENTS
   1.  Data          — Pump listings, registered users store
   2.  State         — App variables
   3.  Screen Router — showScreen()
   4.  Auth Helpers  — switchTab, togglePass, forgotPassword
   5.  User Auth     — userLogin(), userRegister()
   6.  Owner Auth    — ownerLogin(), ownerRegister()
   7.  Logout
   8.  Rendering     — renderPumps(), updateGauge()
   9.  Search        — filterPumps()
   10. Filters       — setFilter(), applyFilter()
   11. User Actions  — callPump(), openRoute(), locateMe()
   12. Emergency     — openEmergency(), closeEmergency(), all actions
   13. Location      — getUserLocation(), copy, whatsapp, maps
   14. Owner Form    — setAvail(), scrollToOwnerForm(), submitPump()
   15. Toast
   16. Init
================================================================ */


/* ================================================================
   1. DATA
================================================================ */

/* Sample pump listings (Phase 2: replace with MongoDB API) */
const pumpsData = [
  { id:1, name:"Star Petrol Pump",       location:"Gandhi Chowk, Nagpur",   phone:"9812345670", distance:0.5, timing:"24 Hours",     fuel:"Petrol & Diesel", avail:true  },
  { id:2, name:"Hindustan Fuel Station", location:"Ring Road, Wardha",      phone:"9845670123", distance:1.1, timing:"6 AM – 10 PM", fuel:"Petrol",          avail:false },
  { id:3, name:"Murtaza Fuel Centre",    location:"Station Road, Amravati", phone:"9123456780", distance:1.8, timing:"6 AM – 11 PM", fuel:"All Fuels",       avail:true  },
  { id:4, name:"HP Speed Pump",          location:"NH-7 Bypass, Yavatmal",  phone:"9856741230", distance:2.4, timing:"24 Hours",     fuel:"Petrol & Diesel", avail:true  },
  { id:5, name:"Bharat CNG Station",     location:"Dharampeth, Nagpur",     phone:"9701234567", distance:3.2, timing:"7 AM – 9 PM",  fuel:"CNG",             avail:false },
];

/*
  In-browser "database" stored in localStorage
  Key: 'ff_users'  → array of { role, name, email, phone, password, pumpName?, pumpAddr? }
  Key: 'ff_session'→ { role, name, email, pumpName? }
*/
function getUsers()    { return JSON.parse(localStorage.getItem('ff_users')  || '[]'); }
function saveUsers(u)  { localStorage.setItem('ff_users', JSON.stringify(u)); }
function getSession()  { return JSON.parse(localStorage.getItem('ff_session') || 'null'); }
function saveSession(s){ localStorage.setItem('ff_session', JSON.stringify(s)); }
function clearSession(){ localStorage.removeItem('ff_session'); }


/* ================================================================
   2. STATE
================================================================ */
let currentFilter   = 'all';
let petrolAvail     = true;
let userLatitude    = null;
let userLongitude   = null;
let userLocationStr = 'Detecting location…';


/* ================================================================
   3. SCREEN ROUTER
   All navigation goes through showScreen()
================================================================ */

/**
 * showScreen(id)
 * Hide all .screen elements, then show the one with given id
 * @param {string} id - e.g. 'screen-splash', 'screen-user-login'
 */
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(id);
  if (target) {
    target.classList.add('active');
    window.scrollTo(0, 0);
  }
}


/* ================================================================
   4. AUTH HELPERS
================================================================ */

/**
 * switchTab(role, tab)
 * Login ↔ Register tab toggle
 * @param {string} role - 'user' | 'owner'
 * @param {string} tab  - 'login' | 'register'
 */
function switchTab(role, tab) {
  if (role === 'user') {
    document.getElementById('uTabLogin').classList.toggle('active',    tab === 'login');
    document.getElementById('uTabRegister').classList.toggle('active', tab === 'register');
    document.getElementById('uFormLogin').classList.toggle('hidden',    tab !== 'login');
    document.getElementById('uFormRegister').classList.toggle('hidden', tab !== 'register');
  } else {
    document.getElementById('oTabLogin').classList.toggle('active',    tab === 'login');
    document.getElementById('oTabRegister').classList.toggle('active', tab === 'register');
    document.getElementById('oFormLogin').classList.toggle('hidden',    tab !== 'login');
    document.getElementById('oFormRegister').classList.toggle('hidden', tab !== 'register');
  }
}

/**
 * togglePass(inputId, btn)
 * Show / hide password field
 */
function togglePass(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const isText = input.type === 'text';
  input.type   = isText ? 'password' : 'text';
  btn.textContent = isText ? '👁' : '🙈';
}

/**
 * forgotPassword(role)
 * Placeholder — Phase 2 mein email reset link bhejega
 */
function forgotPassword(role) {
  toast('📧 Password reset link bheja jayega aapki Gmail par (Phase 2)', 'info');
}

/* Simple email format check */
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/* Simple password strength check (min 6 chars) */
function isValidPass(pass) { return pass.length >= 6; }


/* ================================================================
   5. USER AUTH — LOGIN & REGISTER
================================================================ */

/**
 * userLogin()
 * Validate credentials → match against localStorage users → go to User Dashboard
 */
function userLogin() {
  const email = document.getElementById('uLoginEmail').value.trim().toLowerCase();
  const pass  = document.getElementById('uLoginPass').value;

  /* Basic validation */
  if (!email || !pass) { toast('⚠️ Email aur password dono bhari karo', 'error'); return; }
  if (!isValidEmail(email)) { toast('⚠️ Valid Gmail address dalo', 'error'); return; }

  const users = getUsers();
  const user  = users.find(u => u.email === email && u.password === pass && u.role === 'user');

  if (!user) {
    toast('❌ Email ya password galat hai', 'error');
    return;
  }

  /* Save session */
  saveSession({ role:'user', name:user.name, email:user.email });

  /* Update dashboard UI */
  document.getElementById('navUserName').textContent = user.name.split(' ')[0];

  /* Go to user dashboard */
  showScreen('screen-user-dashboard');
  renderPumps(pumpsData);
  updateGauge(pumpsData);
  getUserLocation();

  /* Clear form */
  document.getElementById('uLoginEmail').value = '';
  document.getElementById('uLoginPass').value  = '';

  toast(`👋 Welcome back, ${user.name.split(' ')[0]}!`, 'success');
}

/**
 * userRegister()
 * Validate all fields → check email not already used → save → go to User Dashboard
 */
function userRegister() {
  const name  = document.getElementById('uRegName').value.trim();
  const email = document.getElementById('uRegEmail').value.trim().toLowerCase();
  const phone = document.getElementById('uRegPhone').value.trim();
  const pass  = document.getElementById('uRegPass').value;
  const conf  = document.getElementById('uRegPassConfirm').value;

  /* Validation checks */
  if (!name)               { toast('⚠️ Apna naam likho', 'error'); return; }
  if (!isValidEmail(email)){ toast('⚠️ Valid Gmail address dalo', 'error'); return; }
  if (!phone || phone.length < 10) { toast('⚠️ Valid phone number dalo', 'error'); return; }
  if (!isValidPass(pass))  { toast('⚠️ Password kam se kam 6 characters ka hona chahiye', 'error'); return; }
  if (pass !== conf)       { toast('⚠️ Dono passwords match nahi karte', 'error'); return; }

  const users = getUsers();

  /* Check duplicate email */
  if (users.find(u => u.email === email)) {
    toast('⚠️ Is Gmail se pehle se account bana hua hai', 'error'); return;
  }

  /* Save new user */
  const newUser = { role:'user', name, email, phone, password:pass };
  users.push(newUser);
  saveUsers(users);

  /* Save session */
  saveSession({ role:'user', name, email });

  /* Update dashboard UI */
  document.getElementById('navUserName').textContent = name.split(' ')[0];

  /* Navigate */
  showScreen('screen-user-dashboard');
  renderPumps(pumpsData);
  updateGauge(pumpsData);
  getUserLocation();

  /* Clear form */
  ['uRegName','uRegEmail','uRegPhone','uRegPass','uRegPassConfirm'].forEach(id => {
    document.getElementById(id).value = '';
  });

  toast(`🎉 Account ban gaya! Welcome, ${name.split(' ')[0]}!`, 'success');
}


/* ================================================================
   6. OWNER AUTH — LOGIN & REGISTER
================================================================ */

/**
 * ownerLogin()
 * Validate → match localStorage owner → go to Owner Dashboard
 */
function ownerLogin() {
  const email = document.getElementById('oLoginEmail').value.trim().toLowerCase();
  const pass  = document.getElementById('oLoginPass').value;

  if (!email || !pass)       { toast('⚠️ Email aur password dono dalo', 'error'); return; }
  if (!isValidEmail(email))  { toast('⚠️ Valid Gmail address dalo', 'error'); return; }

  const users = getUsers();
  const owner = users.find(u => u.email === email && u.password === pass && u.role === 'owner');

  if (!owner) {
    toast('❌ Email ya password galat hai', 'error');
    return;
  }

  /* Session */
  saveSession({ role:'owner', name:owner.name, email:owner.email, pumpName:owner.pumpName, pumpAddr:owner.pumpAddr });

  /* Update owner dashboard UI */
  populateOwnerDashboard(owner);

  showScreen('screen-owner-dashboard');

  /* Clear form */
  document.getElementById('oLoginEmail').value = '';
  document.getElementById('oLoginPass').value  = '';

  toast(`👋 Welcome back, ${owner.name.split(' ')[0]}!`, 'success');
}

/**
 * ownerRegister()
 * Validate → save → go to Owner Dashboard
 */
function ownerRegister() {
  const name     = document.getElementById('oRegName').value.trim();
  const email    = document.getElementById('oRegEmail').value.trim().toLowerCase();
  const phone    = document.getElementById('oRegPhone').value.trim();
  const pumpName = document.getElementById('oRegPumpName').value.trim();
  const pumpAddr = document.getElementById('oRegPumpAddr').value.trim();
  const pass     = document.getElementById('oRegPass').value;
  const conf     = document.getElementById('oRegPassConfirm').value;

  if (!name)               { toast('⚠️ Apna naam likho', 'error'); return; }
  if (!isValidEmail(email)){ toast('⚠️ Valid Gmail address dalo', 'error'); return; }
  if (!phone || phone.length < 10) { toast('⚠️ Valid phone number dalo', 'error'); return; }
  if (!pumpName)           { toast('⚠️ Pump ka naam dalo', 'error'); return; }
  if (!pumpAddr)           { toast('⚠️ Pump ki address dalo', 'error'); return; }
  if (!isValidPass(pass))  { toast('⚠️ Password kam se kam 6 characters ka hona chahiye', 'error'); return; }
  if (pass !== conf)       { toast('⚠️ Dono passwords match nahi karte', 'error'); return; }

  const users = getUsers();
  if (users.find(u => u.email === email)) {
    toast('⚠️ Is Gmail se pehle se account bana hua hai', 'error'); return;
  }

  const newOwner = { role:'owner', name, email, phone, pumpName, pumpAddr, password:pass };
  users.push(newOwner);
  saveUsers(users);

  saveSession({ role:'owner', name, email, pumpName, pumpAddr });

  /* Pre-fill owner form with registered pump info */
  document.getElementById('f_name').value     = pumpName;
  document.getElementById('f_location').value = pumpAddr;
  document.getElementById('f_phone').value    = phone;

  populateOwnerDashboard(newOwner);

  showScreen('screen-owner-dashboard');

  ['oRegName','oRegEmail','oRegPhone','oRegPumpName','oRegPumpAddr','oRegPass','oRegPassConfirm'].forEach(id => {
    document.getElementById(id).value = '';
  });

  toast(`🎉 Pump registered! Welcome, ${name.split(' ')[0]}!`, 'success');
}

/**
 * populateOwnerDashboard(owner)
 * Owner dashboard mein naam, email, pump info fill karo
 */
function populateOwnerDashboard(owner) {
  document.getElementById('navOwnerName').textContent  = owner.name.split(' ')[0];
  document.getElementById('ownerHeroName').textContent = owner.name;
  document.getElementById('ownerHeroEmail').textContent= owner.email;

  if (owner.pumpName) {
    document.getElementById('lpName').textContent = owner.pumpName;
    document.getElementById('lpSub').textContent  = owner.pumpAddr || 'Address not set';
    /* Pre-fill form */
    document.getElementById('f_name').value     = owner.pumpName;
    document.getElementById('f_location').value = owner.pumpAddr || '';
  }
}


/* ================================================================
   7. LOGOUT
================================================================ */
function logout() {
  clearSession();
  /* Clear all form inputs */
  ['uLoginEmail','uLoginPass','oLoginEmail','oLoginPass'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  showScreen('screen-splash');
  toast('👋 Logged out successfully', 'info');
}


/* ================================================================
   8. RENDERING — PUMP CARDS & GAUGE
================================================================ */

function fuelEmoji(fuel) {
  if (fuel.includes('CNG')) return '🟢';
  if (fuel.includes('All')) return '⛽';
  return '🔴';
}

/**
 * renderPumps(list)
 * Inject HTML pump cards into #pumpList
 */
function renderPumps(list) {
  const container = document.getElementById('pumpList');
  if (!container) return;

  document.getElementById('listCount').textContent =
    `${list.length} result${list.length !== 1 ? 's' : ''}`;

  if (!list.length) {
    container.innerHTML = `
      <div class="pump-empty">
        <span class="pump-empty-icon">🔍</span>
        <p>No pump found. Try a different search or filter.</p>
      </div>`;
    return;
  }

  container.innerHTML = list.map((p, i) => `
    <div class="pump-card" style="animation-delay:${i * 0.06}s">
      <div class="pc-top">
        <div class="pc-icon ${p.avail ? 'avail' : 'unavail'}">${fuelEmoji(p.fuel)}</div>
        <div class="pc-info">
          <div class="pc-name">${p.name}</div>
          <div class="pc-loc">📍 ${p.location}</div>
        </div>
        <div class="pc-pill ${p.avail ? 'on' : 'off'}">${p.avail ? '● Available' : '✕ Khatam'}</div>
      </div>
      <div class="pc-meta">
        <div class="pc-meta-item">🕐 ${p.timing}</div>
        <div class="pc-meta-item">⛽ ${p.fuel}</div>
        <div class="pc-dist">📏 ${p.distance} km</div>
      </div>
      <div class="pc-divider"></div>
      <div class="pc-actions">
        <button class="pc-action call"  onclick="callPump('${p.phone}','${p.name}')">📞 Call</button>
        <button class="pc-action route" onclick="openRoute('${p.location}')">🗺 Route</button>
      </div>
    </div>
  `).join('');
}

/**
 * updateGauge(list)
 * Update the available count in gauge banner
 */
function updateGauge(list) {
  const el = document.getElementById('availCount');
  if (el) el.textContent = list.filter(p => p.avail).length;
}


/* ================================================================
   9. SEARCH
================================================================ */
function filterPumps() {
  const q = document.getElementById('searchInput').value.toLowerCase();
  const matched = pumpsData.filter(p =>
    p.name.toLowerCase().includes(q) || p.location.toLowerCase().includes(q)
  );
  applyFilter(matched);
}


/* ================================================================
   10. CHIP FILTERS
================================================================ */
function setFilter(type, el) {
  currentFilter = type;
  document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
  applyFilter(pumpsData);
}

function applyFilter(list) {
  let result = list;
  if      (currentFilter === 'available') result = list.filter(p => p.avail);
  else if (currentFilter === 'nearby')    result = [...list].sort((a,b) => a.distance - b.distance);
  else if (currentFilter === 'open24')    result = list.filter(p => p.timing.includes('24'));
  else if (currentFilter === 'cng')       result = list.filter(p => p.fuel.includes('CNG'));
  renderPumps(result);
}


/* ================================================================
   11. USER ACTIONS
================================================================ */
function callPump(phone, name) {
  toast(`📞 Calling ${name}…`, 'info');
  setTimeout(() => window.open(`tel:${phone}`), 600);
}

function openRoute(location) {
  toast('🗺 Opening route…', 'info');
  setTimeout(() => window.open(`https://www.google.com/maps/search/${encodeURIComponent(location)}`, '_blank'), 500);
}

function locateMe() {
  toast('📍 Detecting your location…', 'info');
  getUserLocation();
}


/* ================================================================
   12. EMERGENCY — MODAL & QUICK ACTIONS
================================================================ */

/** Open emergency modal, fill nearest pump, detect location */
function openEmergency() {
  document.getElementById('emgModal').classList.add('open');
  document.body.style.overflow = 'hidden';
  fillNearestPump();

  const locEl = document.getElementById('emgLocText');
  if (userLatitude) {
    locEl.textContent = `📍 ${userLocationStr}`;
  } else {
    locEl.textContent = 'Detecting location…';
    getUserLocation();
  }
}

/** Close modal */
function closeEmergency() {
  document.getElementById('emgModal').classList.remove('open');
  document.body.style.overflow = '';
}

/** Close when overlay (outside modal) is clicked */
function closeEmgOutside(event) {
  if (event.target === document.getElementById('emgModal')) closeEmergency();
}

/** Auto-fill nearest available pump in modal */
function fillNearestPump() {
  const available = pumpsData.filter(p => p.avail).sort((a,b) => a.distance - b.distance);
  if (!available.length) {
    document.getElementById('mNearestName').textContent = 'No pump available now';
    document.getElementById('mNearestLoc').textContent  = 'Try later';
    document.getElementById('mNearestTime').textContent = '';
    return;
  }
  const n = available[0];
  document.getElementById('mNearestName').textContent = n.name;
  document.getElementById('mNearestLoc').textContent  = `📍 ${n.location} — ${n.distance} km`;
  document.getElementById('mNearestTime').textContent = `🕐 ${n.timing}`;
  document.getElementById('mNearestCall').onclick  = () => { dialNumber(n.phone); closeEmergency(); };
  document.getElementById('mNearestRoute').onclick = () => emergencyFuelRoute(n.location);
}

/** Call nearest available pump */
function emergencyFuelCall() {
  const available = pumpsData.filter(p => p.avail).sort((a,b) => a.distance - b.distance);
  if (!available.length) { toast('❌ No pump available now', 'error'); return; }
  const n = available[0];
  toast(`📞 Emergency! Calling ${n.name}…`, 'info');
  setTimeout(() => window.open(`tel:${n.phone}`), 700);
}

/** Open route to nearest pump or specific location */
function emergencyFuelRoute(location) {
  const loc = location || (pumpsData.filter(p => p.avail)[0]?.location || 'petrol pump near me');
  toast('🗺 Opening route…', 'info');
  setTimeout(() => window.open(`https://www.google.com/maps/search/${encodeURIComponent(loc)}`, '_blank'), 500);
  closeEmergency();
}

function requestFuelDelivery() {
  toast('🛵 Searching fuel delivery near you…', 'info');
  setTimeout(() => window.open('https://www.google.com/search?q=fuel+delivery+service+near+me', '_blank'), 700);
}

function callTowTruck() {
  toast('🚛 Searching tow truck near you…', 'info');
  setTimeout(() => window.open('https://www.google.com/search?q=tow+truck+near+me', '_blank'), 700);
}

function callPolice()    { toast('👮 Calling Police (100)…', 'info');      setTimeout(() => window.open('tel:100'), 500); }
function callAmbulance() { toast('🚑 Calling Ambulance (108)…', 'info');   setTimeout(() => window.open('tel:108'), 500); }
function callMechanic()  { toast('🔧 Searching mechanic near you…', 'info'); setTimeout(() => window.open('https://www.google.com/search?q=car+mechanic+near+me','_blank'), 700); }

/** Dial any number */
function dialNumber(number) {
  toast(`📞 Dialing ${number}…`, 'info');
  setTimeout(() => window.open(`tel:${number}`), 500);
}

/** Share location tile → open modal and scroll to location box */
function shareLocation() {
  openEmergency();
  setTimeout(() => {
    const box = document.querySelector('.loc-box');
    if (box) box.scrollIntoView({ behavior:'smooth', block:'center' });
  }, 500);
}


/* ================================================================
   13. GPS LOCATION
================================================================ */
function getUserLocation() {
  if (!navigator.geolocation) {
    userLocationStr = 'Geolocation not supported by this browser';
    return;
  }
  navigator.geolocation.getCurrentPosition(
    pos => {
      userLatitude    = pos.coords.latitude.toFixed(5);
      userLongitude   = pos.coords.longitude.toFixed(5);
      userLocationStr = `Lat: ${userLatitude}, Long: ${userLongitude}`;
      const locEl = document.getElementById('emgLocText');
      if (locEl) locEl.textContent = `📍 ${userLocationStr}`;
      toast('📍 Location detected!', 'success');
    },
    () => toast('⚠️ Please allow location permission', 'error')
  );
}

function copyLocation() {
  const text = userLatitude
    ? `My location: https://www.google.com/maps?q=${userLatitude},${userLongitude}`
    : 'Location not detected yet. Please allow location permission.';
  navigator.clipboard?.writeText(text)
    .then(() => toast('📋 Location link copied!', 'success'))
    .catch(() => toast('❌ Could not copy. Try manually.', 'error'));
}

function shareWhatsapp() {
  if (!userLatitude) { toast('⚠️ Detect location first', 'error'); getUserLocation(); return; }
  const msg = encodeURIComponent(`🆘 I need help! My location:\nhttps://www.google.com/maps?q=${userLatitude},${userLongitude}\n\nSent via FuelFind App`);
  toast('💬 Opening WhatsApp…', 'info');
  setTimeout(() => window.open(`https://wa.me/?text=${msg}`, '_blank'), 500);
}

function openMapsLink() {
  if (!userLatitude) { toast('⚠️ Detect location first', 'error'); getUserLocation(); return; }
  toast('🗺 Opening Google Maps…', 'info');
  setTimeout(() => window.open(`https://www.google.com/maps?q=${userLatitude},${userLongitude}`, '_blank'), 500);
}


/* ================================================================
   14. OWNER FORM
================================================================ */
function setAvail(val) {
  petrolAvail = val;
  document.getElementById('btnYes').classList.toggle('active',  val);
  document.getElementById('btnNo').classList.toggle('active',  !val);
}

function scrollToOwnerForm() {
  document.getElementById('ownerFormCard').scrollIntoView({ behavior:'smooth', block:'start' });
}

function submitPump() {
  const name     = document.getElementById('f_name').value.trim();
  const location = document.getElementById('f_location').value.trim();
  const phone    = document.getElementById('f_phone').value.trim();
  const distance = parseFloat(document.getElementById('f_distance').value) || 0.5;
  const timing   = document.getElementById('f_timing').value.trim() || 'Open Now';
  const fuel     = document.getElementById('f_fuel').value;

  if (!name || !location || !phone) {
    toast('⚠️ Name, address and phone are required', 'error'); return;
  }

  /* Collect selected emergency services */
  const services = [];
  if (document.getElementById('chk_24hr').checked)  services.push('24hr Fuel');
  if (document.getElementById('chk_tow').checked)   services.push('Towing');
  if (document.getElementById('chk_air').checked)   services.push('Air Pump');
  if (document.getElementById('chk_water').checked) services.push('Water');
  if (document.getElementById('chk_mech').checked)  services.push('Mechanic');
  if (document.getElementById('chk_wc').checked)    services.push('Washroom');

  /* Upsert into pumpsData */
  const idx = pumpsData.findIndex(p => p.name === name);
  const obj = { id: idx >= 0 ? pumpsData[idx].id : Date.now(), name, location, phone, distance, timing, fuel, avail: petrolAvail, services };
  if (idx >= 0) pumpsData[idx] = obj; else pumpsData.push(obj);

  /* Update listing preview */
  document.getElementById('lpName').textContent = name;
  document.getElementById('lpSub').textContent  = `${location} · ${petrolAvail ? '✅ Available' : '❌ Khatam'} · 🆘 ${services.length} services`;

  toast('🚀 Pump details published!', 'success');
}


/* ================================================================
   15. TOAST
================================================================ */
let _toastTimer;
function toast(msg, type = 'success') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className   = `toast ${type} show`;
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
}


/* ================================================================
   16. INIT — ON PAGE LOAD
   Check if a session exists → auto-login to correct dashboard
================================================================ */
(function init() {
  const session = getSession();
  if (session) {
    /* Resume session */
    if (session.role === 'user') {
      document.getElementById('navUserName').textContent = session.name.split(' ')[0];
      showScreen('screen-user-dashboard');
      renderPumps(pumpsData);
      updateGauge(pumpsData);
      getUserLocation();
    } else if (session.role === 'owner') {
      populateOwnerDashboard(session);
      showScreen('screen-owner-dashboard');
    }
  } else {
    showScreen('screen-splash');
  }
})();