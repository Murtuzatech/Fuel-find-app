/* ================================================================
   FUELFIND PRO — app.js
   Complete JavaScript logic for the Petrol Pump Finder App

   TABLE OF CONTENTS:
   1.  Data       — Petrol pump sample listings array
   2.  State      — App-level variables
   3.  Splash     — Role selection & navigation (enterApp, goBack)
   4.  Rendering  — Pump cards render & gauge update
   5.  Search     — Real-time text search filter
   6.  Filters    — Chip filter logic (available, nearby, 24hr, CNG)
   7.  User Actions — Call pump, Open route, Locate me
   8.  Owner Form — Form toggle, scroll, submit/publish
   9.  Toast      — Notification popup system
   10. Init       — Run on page load
================================================================ */


/* ================================================================
   1. DATA — PETROL PUMP SAMPLE LISTINGS
   - Yeh array sab petrol pumps ka data hold karta hai
   - Phase 2 mein yeh data MongoDB se aayega (backend API)
   - Har pump object mein: id, name, location, phone,
     distance (km), timing, fuel type, avail (true/false)
================================================================ */
const pumpsData = [
  {
    id:       1,
    name:     "Star Petrol Pump",
    location: "Gandhi Chowk, Nagpur",
    phone:    "9812345670",
    distance: 0.5,
    timing:   "24 Hours",
    fuel:     "Petrol & Diesel",
    avail:    true            /* true = fuel available right now */
  },
  {
    id:       2,
    name:     "Hindustan Fuel Station",
    location: "Ring Road, Wardha",
    phone:    "9845670123",
    distance: 1.1,
    timing:   "6 AM – 10 PM",
    fuel:     "Petrol",
    avail:    false           /* false = fuel khatam ho gaya */
  },
  {
    id:       3,
    name:     "Murtaza Fuel Centre",
    location: "Station Road, Amravati",
    phone:    "9123456780",
    distance: 1.8,
    timing:   "6 AM – 11 PM",
    fuel:     "All Fuels",
    avail:    true
  },
  {
    id:       4,
    name:     "HP Speed Pump",
    location: "NH-7 Bypass, Yavatmal",
    phone:    "9856741230",
    distance: 2.4,
    timing:   "24 Hours",
    fuel:     "Petrol & Diesel",
    avail:    true
  },
  {
    id:       5,
    name:     "Bharat CNG Station",
    location: "Dharampeth, Nagpur",
    phone:    "9701234567",
    distance: 3.2,
    timing:   "7 AM – 9 PM",
    fuel:     "CNG",
    avail:    false
  }
];


/* ================================================================
   2. STATE — APP-LEVEL VARIABLES
   - currentFilter : currently selected filter chip type
   - petrolAvail   : owner form mein selected availability (yes/no)
   - searchTimeout : for debounced search
================================================================ */
let currentFilter = 'all';    /* Default: show all pumps */
let petrolAvail   = true;     /* Default: availability = yes */
let searchTimeout = null;     /* For debounced search */


/* ================================================================
   3. SPLASH — ROLE SELECTION & NAVIGATION
================================================================ */
/* Handle login form submission */
function handleLogin(event) {
  event.preventDefault();
  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;

  // Dummy authentication - in real app, check against server
  if (username && password) {
    // For demo, assume login successful and enter as user
    enterApp('user');
  } else {
    toast('Please enter valid credentials', 'error');
  }
}
/**
 * enterApp(role)
 * ─────────────────────────────────────────────────────────────
 * Jab user splash screen par "User" ya "Owner" tile click kare
 * tab yeh function call hota hai.
 *
 * Steps:
 *   1. Splash screen hide karo
 *   2. Main app container show karo
 *   3. Nav badge update karo (User / Owner)
 *   4. Role ke hisaab se sahi panel show karo
 *   5. User panel ke liye pumps render karo
 *
 * @param {string} role - 'user' ya 'owner'
 */
function enterApp(role) {
  /* Step 1 & 2: Splash hide, app show */
  document.getElementById('splash').style.display    = 'none';
  document.getElementById('app').style.display       = 'flex';
  document.getElementById('app').style.flexDirection = 'column';

  /* Nav badge elements */
  const chip  = document.getElementById('navChip');
  const label = document.getElementById('navLabel');

  if (role === 'user') {
    /* ── USER ROLE ── */
    chip.className    = 'nav-chip user'; /* Blue chip style */
    label.textContent = 'User';

    /* Show user panel, hide owner panel */
    document.getElementById('user-panel').style.display        = 'flex';
    document.getElementById('user-panel').style.flexDirection  = 'column';
    document.getElementById('owner-panel').style.display       = 'none';

    /* Render all pumps and update gauge count */
    renderPumps(pumpsData);
    updateGauge(pumpsData);

  } else {
    /* ── OWNER ROLE ── */
    chip.className    = 'nav-chip owner'; /* Orange chip style */
    label.textContent = 'Owner';

    /* Show owner panel, hide user panel */
    document.getElementById('user-panel').style.display        = 'none';
    document.getElementById('owner-panel').style.display       = 'flex';
    document.getElementById('owner-panel').style.flexDirection = 'column';
  }
}


/**
 * goBack()
 * ─────────────────────────────────────────────────────────────
 * User "← Exit" button dabaye tab wapas splash screen par le jao.
 * App hide hota hai, splash wapas show hota hai.
 */
function goBack() {
  document.getElementById('splash').style.display = 'flex';
  document.getElementById('app').style.display    = 'none';
}


/* ================================================================
   4. RENDERING — PUMP CARDS & GAUGE UPDATE
================================================================ */

/**
 * fuelEmoji(fuel)
 * ─────────────────────────────────────────────────────────────
 * Fuel type string ke basis par icon emoji return karta hai.
 * Yeh icon har pump card ke left side pe dikhta hai.
 *
 * @param  {string} fuel - fuel type string
 * @return {string}       emoji character
 */
function fuelEmoji(fuel) {
  if (fuel.includes('CNG')) return '🟢'; /* CNG = green circle */
  if (fuel.includes('All')) return '⛽'; /* All fuels = pump icon */
  return '🔴';                           /* Petrol/Diesel = red circle */
}


/**
 * renderPumps(list)
 * ─────────────────────────────────────────────────────────────
 * Pump objects ki array leke HTML cards generate karta hai
 * aur #pumpList container mein inject karta hai.
 *
 * Har card mein hota hai:
 *   - Fuel icon (color coded)
 *   - Pump name + location
 *   - Available / Khatam status pill
 *   - Timing, fuel type, distance meta row
 *   - Call Karo + Route Dekho action buttons
 *
 * @param {Array} list - Array of pump objects to display
 */
function renderPumps(list) {
  const container = document.getElementById('pumpList');

  /* Update the "X results" count in the list header */
  document.getElementById('listCount').textContent =
    `${list.length} result${list.length !== 1 ? 's' : ''}`;

  /* If no results: show empty state message */
  if (!list.length) {
    container.innerHTML = `
      <div class="empty">
        <span class="empty-icon">🔍</span>
        <p>Koi pump nahi mila. Search badlo ya filter hatao.</p>
      </div>`;
    return; /* Stop here, don't render cards */
  }

  /* Map each pump object to an HTML card string */
  container.innerHTML = list.map((pump, index) => `

    <!-- Pump Card: animation-delay stagger = cards appear one by one -->
    <div class="pump-card" style="animation-delay:${index * 0.06}s">

      <!-- TOP ROW: Icon + Name/Location + Status pill -->
      <div class="pump-card-top">

        <!-- Fuel type icon (green border if available, red if not) -->
        <div class="pump-fuel-icon ${pump.avail ? 'avail' : 'unavail'}">
          ${fuelEmoji(pump.fuel)}
        </div>

        <!-- Pump name and address -->
        <div class="pump-card-info">
          <div class="pump-card-name">${pump.name}</div>
          <div class="pump-card-loc">📍 ${pump.location}</div>
        </div>

        <!-- Availability status badge -->
        <div class="status-pill ${pump.avail ? 'on' : 'off'}">
          ${pump.avail ? '● Available' : '✕ Khatam'}
        </div>

      </div>

      <!-- META ROW: Timing + Fuel type + Distance -->
      <div class="pump-card-meta">
        <div class="meta-item"><span class="meta-icon">🕐</span>${pump.timing}</div>
        <div class="meta-item"><span class="meta-icon">⛽</span>${pump.fuel}</div>
        <!-- Distance badge floats to the right via margin-left:auto in CSS -->
        <div class="dist-pill">📏 ${pump.distance} km</div>
      </div>

      <!-- Divider line -->
      <div class="pump-card-divider"></div>

      <!-- ACTION BUTTONS: Call + Route (side by side) -->
      <div class="pump-card-actions">
        <button class="action-btn call"
          onclick="callPump('${pump.phone}', '${pump.name}')">
          📞 Call Karo
        </button>
        <button class="action-btn route"
          onclick="openRoute('${pump.location}')">
          🗺 Route Dekho
        </button>
      </div>

    </div>
  `).join(''); /* Join all card strings into one HTML string */
}


/**
 * updateGauge(list)
 * ─────────────────────────────────────────────────────────────
 * Banner mein "X pumps have fuel right now" count update karta hai.
 * Sirf available pumps count karta hai (avail: true).
 *
 * @param {Array} list - Full pumps array
 */
function updateGauge(list) {
  const availableCount = list.filter(pump => pump.avail).length;
  document.getElementById('availCount').textContent = availableCount;
}


/* ================================================================
   5. SEARCH — REAL-TIME TEXT FILTER
================================================================ */

/**
 * filterPumps()
 * ─────────────────────────────────────────────────────────────
 * Search input mein type karte hi call hoti hai (oninput event).
 * Debounced search: 300ms delay to avoid excessive filtering.
 * Query ko pump name aur location ke against match karta hai.
 * Match hone wale pumps ko applyFilter() se pass karta hai.
 */
function filterPumps() {
  /* Clear previous timeout */
  clearTimeout(searchTimeout);

  /* Set new debounced timeout */
  searchTimeout = setTimeout(() => {
    const query = document.getElementById('searchInput').value.toLowerCase();

    /* Filter pumps where name OR location contains the query */
    const matchedPumps = pumpsData.filter(pump =>
      pump.name.toLowerCase().includes(query) ||
      pump.location.toLowerCase().includes(query)
    );

    /* Apply the current active chip filter on top of search results */
    applyFilter(matchedPumps);
  }, 300); /* 300ms debounce delay */
}


/* ================================================================
   6. CHIP FILTERS — AVAILABLE / NEARBY / 24HR / CNG
================================================================ */

/**
 * setFilter(type, element)
 * ─────────────────────────────────────────────────────────────
 * Jab koi filter chip click ho tab:
 *   1. currentFilter update karo
 *   2. Saare chips se .active class hatao
 *   3. Clicked chip ko .active class do
 *   4. Full list par naya filter apply karo
 *
 * @param {string}      type    - Filter type: 'all'|'available'|'nearby'|'open24'|'cng'
 * @param {HTMLElement} element - The clicked chip element
 */
function setFilter(type, element) {
  currentFilter = type;

  /* Remove active from all chips */
  document.querySelectorAll('.chip').forEach(chip => chip.classList.remove('active'));

  /* Highlight the clicked chip */
  element.classList.add('active');

  /* Re-render pumps with this filter */
  applyFilter(pumpsData);
}


/**
 * applyFilter(list)
 * ─────────────────────────────────────────────────────────────
 * currentFilter ke hisaab se list ko filter/sort karta hai
 * aur renderPumps() ko call karta hai.
 *
 * Filter types:
 *   all       → saare pumps dikhao (no filter)
 *   available → sirf jin mein fuel hai (avail: true)
 *   nearby    → distance ke hisaab se sort (closest first)
 *   open24    → sirf "24 Hours" timing wale pumps
 *   cng       → sirf CNG pumps
 *
 * @param {Array} list - Pumps array to filter (can be pre-filtered by search)
 */
function applyFilter(list) {
  let result = list; /* Default: show as-is */

  if (currentFilter === 'available') {
    /* Only pumps where fuel is available */
    result = list.filter(pump => pump.avail);

  } else if (currentFilter === 'nearby') {
    /* Sort by distance ascending (closest first) */
    result = [...list].sort((a, b) => a.distance - b.distance);

  } else if (currentFilter === 'open24') {
    /* Only pumps with "24" in their timing string */
    result = list.filter(pump => pump.timing.includes('24'));

  } else if (currentFilter === 'cng') {
    /* Only CNG fuel stations */
    result = list.filter(pump => pump.fuel.includes('CNG'));
  }
  /* 'all' case: result stays as the full list */

  renderPumps(result);
}


/* ================================================================
   7. USER ACTIONS — CALL / ROUTE / LOCATE
================================================================ */

/**
 * callPump(phone, name)
 * ─────────────────────────────────────────────────────────────
 * "Call Karo" button click hone par:
 *   1. Toast notification dikhao
 *   2. 600ms baad browser phone dialer open karo (tel: link)
 *
 * @param {string} phone - Phone number string
 * @param {string} name  - Pump name (for toast message)
 */
function callPump(phone, name) {
  toast(`📞 ${name} ko call kiya ja raha hai...`, 'info');

  setTimeout(() => {
    window.open(`tel:${phone}`); /* Opens native phone app */
  }, 600);
}


/**
 * openRoute(location)
 * ─────────────────────────────────────────────────────────────
 * "Route Dekho" button click hone par Google Maps open karo
 * pump ki location search ke saath.
 *
 * @param {string} location - Pump address string
 */
function openRoute(location) {
  toast('🗺 Route open ho raha hai...', 'info');

  setTimeout(() => {
    /* Encode location for URL safety and open Google Maps */
    window.open(
      `https://www.google.com/maps/search/${encodeURIComponent(location)}`,
      '_blank' /* New tab mein open karo */
    );
  }, 500);
}


/**
 * locateMe()
 * ─────────────────────────────────────────────────────────────
 * "📍 Near Me" button click hone par browser GPS use karta hai.
 * Phase 3 mein yeh coordinates se nearest pumps sort karega.
 * Abhi sirf permission check karta hai.
 */
function locateMe() {
  toast('📍 Location detect ho rahi hai...', 'info');

  if (navigator.geolocation) {
    /* Browser GPS ko access karo */
    navigator.geolocation.getCurrentPosition(
      /* Success callback: location mili */
      () => toast('✅ Location mili! Nearest pumps load ho rahe hain.', 'success'),
      /* Error callback: permission denied ya GPS off */
      () => toast('⚠️ Permission do location ke liye', 'error')
    );
  } else {
    /* Browser GPS support nahi karta */
    toast('⚠️ Aapka browser geolocation support nahi karta', 'error');
  }
}


/* ================================================================
   8. OWNER FORM — TOGGLE / SCROLL / SUBMIT
================================================================ */

/**
 * setAvail(value)
 * ─────────────────────────────────────────────────────────────
 * Owner form mein "Haan Available" ya "Nahi Khatam" button
 * click hone par availability state update karta hai.
 *
 * CSS .active class ke saath green/red color switch hota hai.
 *
 * @param {boolean} value - true = available, false = not available
 */
function setAvail(value) {
  petrolAvail = value; /* Global state update */

  /* Toggle .active class on both buttons */
  document.getElementById('btnYes').classList.toggle('active',  value);   /* Yes = active jab true */
  document.getElementById('btnNo').classList.toggle('active',  !value);   /* No  = active jab false */
}


/**
 * scrollToForm()
 * ─────────────────────────────────────────────────────────────
 * Active listing card ka "Edit" button click hone par
 * smoothly form tak scroll karo.
 */
function scrollToForm() {
  document.getElementById('ownerForm').scrollIntoView({
    behavior: 'smooth',
    block: 'start'
  });
}


/**
 * submitPump()
 * ─────────────────────────────────────────────────────────────
 * "🚀 Publish & Update Karo" button click hone par:
 *
 *   Step 1: Saare form fields ka value padhna
 *   Step 2: Validation — required fields empty to nahi?
 *   Step 3: Show loading state
 *   Step 4: Upsert logic:
 *             - Agar pump naam pehle se pumpsData mein hai → update karo
 *             - Nahi hai → naya pump add karo
 *   Step 5: Hide loading state
 *   Step 6: Active listing preview card update karo
 *   Step 7: Success toast dikhao
 */
function submitPump() {

  /* ── Step 1: Read all form field values ── */
  const name     = document.getElementById('f_name').value.trim();
  const location = document.getElementById('f_location').value.trim();
  const phone    = document.getElementById('f_phone').value.trim();
  const distance = parseFloat(document.getElementById('f_distance').value) || 0.5;
  const timing   = document.getElementById('f_timing').value.trim() || 'Open Now';
  const fuel     = document.getElementById('f_fuel').value;

  /* ── Step 2: Validation ── */
  if (!name || !location || !phone) {
    toast('⚠️ Naam, location aur phone number zaroori hai!', 'error');
    return; /* Stop execution, don't submit */
  }

  /* ── Step 3: Show loading state ── */
  const publishBtn = document.querySelector('.btn-publish');
  publishBtn.classList.add('loading');
  publishBtn.innerHTML = '<span class="loading-spinner"></span>Publishing...';

  /* Simulate network delay for professional UX */
  setTimeout(() => {

    /* ── Step 4: Upsert into pumpsData array ── */
    /* Check agar same naam ka pump pehle se exist karta hai */
    const existingIndex = pumpsData.findIndex(pump => pump.name === name);

    /* New pump object with all form values */
    const updatedPump = {
      id:       existingIndex >= 0 ? pumpsData[existingIndex].id : Date.now(), /* Keep old id or generate new */
      name,
      location,
      phone,
      distance,
      timing,
      fuel,
      avail: petrolAvail /* Use the toggle state */
    };

    if (existingIndex >= 0) {
      pumpsData[existingIndex] = updatedPump; /* Existing pump update */
    } else {
      pumpsData.push(updatedPump);            /* New pump add */
    }

    /* ── Step 5: Hide loading state ── */
    publishBtn.classList.remove('loading');
    publishBtn.innerHTML = '🚀 Publish & Update Karo';

    /* ── Step 6: Update Active Listing Preview Card ── */
    document.getElementById('listingName').textContent   = name;
    document.getElementById('listingStatus').textContent =
      `${location} • ${petrolAvail ? '✅ Available' : '❌ Khatam'}`;

    /* ── Step 7: Show success toast ── */
    toast('🚀 Pump successfully published! Users dekh sakte hain.', 'success');

  }, 1500); /* 1.5 second delay for professional feel */
}


/* ================================================================
   9. TOAST NOTIFICATION SYSTEM
   - Ek simple popup notification system
   - Screen ke bottom mein slide-up animation ke saath dikhta hai
   - 3.2 seconds baad automatically hide ho jata hai
================================================================ */

/* Timer variable — old toast clear karne ke liye */
let toastTimer;

/**
 * toast(message, type)
 * ─────────────────────────────────────────────────────────────
 * Ek notification popup dikhao screen ke bottom par.
 *
 * CSS classes se color change hota hai:
 *   .success → green  (kaam ho gaya)
 *   .error   → red    (kuch galat hua)
 *   .info    → amber  (information / loading)
 *
 * @param {string} message - Text to display in the toast
 * @param {string} type    - 'success' | 'error' | 'info'
 */
function toast(message, type = 'success') {
  const toastEl = document.getElementById('toast');

  /* Set message text and apply color class + .show (triggers CSS animation) */
  toastEl.textContent = message;
  toastEl.className   = `toast ${type} show`;

  /* Clear any existing timer so previous toast doesn't hide this one */
  clearTimeout(toastTimer);

  /* Auto-hide after 3.2 seconds */
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('show'); /* Slide back down */
  }, 3200);
}


/* ================================================================
   10. INITIALISATION — RUNS ON PAGE LOAD
   - Jab page first load ho:
       1. pumpsData ko render karo (all 5 pumps)
       2. Gauge count update karo (available pumps)
================================================================ */
renderPumps(pumpsData);
updateGauge(pumpsData);