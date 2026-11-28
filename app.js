/* ==========================================================================
   JanDrishti UP - Main Citizen Map, Reporting & Hotspot Feed Controller (app.js)
   Requires: Leaflet.js & data-store.js
   ========================================================================== */

// 1. Initialize Interactive Map Centered on Uttar Pradesh (Lucknow Default)
const map = L.map('map').setView([26.8467, 80.9462], 12);

L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
  attribution: '&copy; OpenStreetMap contributors &copy; CARTO | JanDrishti UP',
  maxZoom: 19
}).addTo(map);

// State Variables
let markersLayer = L.layerGroup().addTo(map);
let tempDraftPin = null;
let uploadedPhotoDataUrl = null;
let currentFilter = 'all';
let markerMap = {};

// 2. Render Map Pins, Pulsing Hotspot Zones & Sidebar Feed
function renderAll() {
  const allIssues = getIssues();
  markersLayer.clearLayers();
  markerMap = {};

  const filtered = currentFilter === 'all'
    ? allIssues
    : allIssues.filter(i => i.category === currentFilter);

  filtered.forEach(issue => {
    const cfg = CATEGORY_CONFIG[issue.category] || CATEGORY_CONFIG.pothole;
    const isResolved = issue.status === 'Resolved';
    const isHotspot = issue.upvotes >= 15 && !isResolved;
    const pinColor = isResolved ? '#64748b' : cfg.color;

    // Draw translucent hotspot radius zone for escalated locations
    if (isHotspot) {
      L.circle([issue.lat, issue.lng], {
        color: cfg.color,
        fillColor: cfg.color,
        fillOpacity: 0.16,
        radius: 450,
        weight: 1.5
      }).addTo(markersLayer);
    }

    // Build Custom Pin Classes (connects with map-markers.css)
    const pinVariantClass = isResolved ? 'pin-resolved' : `pin-${issue.category}`;
    const pulseClass = isHotspot ? `hotspot-pulse-marker hotspot-${issue.category}` : '';

    const markerHtml = `
      <div class="civic-pin ${pinVariantClass} ${pulseClass}">
        <div class="civic-pin-core"></div>
      </div>
    `;

    const customIcon = L.divIcon({
      html: markerHtml,
      className: '',
      iconSize: [28, 28],
      iconAnchor: [14, 28],
      popupAnchor: [0, -26]
    });

    const photoHtml = issue.photo
      ? `<img src="${issue.photo}" class="popup-img" alt="Civic Issue Evidence" />`
      : '';

    const popupContent = `
      <div style="min-width: 220px; font-family: 'Inter', sans-serif;">
        <span style="font-size: 10px; font-weight: 700; text-transform: uppercase; color: ${pinColor};">
          ${cfg.label} &bull; ${cfg.dept}
        </span>
        <h4 style="margin: 4px 0; font-size: 13.5px; color: #0f172a;">${issue.title}</h4>
        ${photoHtml}
        <p style="font-size: 12px; color: #475569; margin: 4px 0 8px;">${issue.desc || 'Geo-tagged civic report submitted by resident.'}</p>
        <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #e2e8f0; padding-top: 6px; font-size: 11px;">
          <strong>${issue.status}</strong>
          <button onclick="handleUpvote(${issue.id})" style="background: #0f294a; color: white; border: none; padding: 4px 9px; border-radius: 5px; cursor: pointer; font-weight: 600;">
            ▲ ${issue.upvotes}
          </button>
        </div>
      </div>
    `;

    const marker = L.marker([issue.lat, issue.lng], { icon: customIcon })
      .bindPopup(popupContent)
      .addTo(markersLayer);

    markerMap[issue.id] = marker;
  });

  renderFeed(filtered);
  updateKPIs(allIssues);
}

// 3. Render Priority Hotspot Feed in Sidebar
function renderFeed(issues) {
  const listEl = document.getElementById('issueList');
  if (!listEl) return;
  listEl.innerHTML = '';

  const sorted = [...issues].sort((a, b) => b.upvotes - a.upvotes);

  sorted.forEach((issue, idx) => {
    const cfg = CATEGORY_CONFIG[issue.category] || CATEGORY_CONFIG.pothole;
    const isResolved = issue.status === 'Resolved';
    const statusLabel = isResolved
      ? '✅ RESOLVED'
      : (issue.upvotes >= 15 ? '🔥 HOTSPOT' : issue.status);

    const card = document.createElement('div');
    card.className = 'issue-card animate-card';
    card.style.animationDelay = `${Math.min(idx * 0.06, 0.4)}s`;
    card.innerHTML = `
      <div class="issue-header">
        <span class="category-tag ${cfg.tagClass}">${cfg.label}</span>
        <span class="status-badge">${statusLabel}</span>
      </div>
      <div class="issue-title">${issue.title}</div>
      <div style="font-size: 0.78rem; color: #475569;">${issue.desc || 'Geo-pinned civic report awaiting ward action.'}</div>
      <div class="issue-meta">
        <span><i class="fa-regular fa-clock"></i> ${issue.time} &bull; ${cfg.dept}</span>
        <button class="upvote-btn" onclick="event.stopPropagation(); handleUpvote(${issue.id})">
          ▲ Verify (${issue.upvotes})
        </button>
      </div>
    `;

    card.addEventListener('click', () => {
      map.flyTo([issue.lat, issue.lng], 15, { duration: 1.1 });
      if (markerMap[issue.id]) {
        markerMap[issue.id].openPopup();
      }
    });

    listEl.appendChild(card);
  });
}

// 4. Update Top Sidebar KPI Counters
function updateKPIs(allIssues) {
  const active = allIssues.filter(i => i.status !== 'Resolved').length;
  const hotspots = allIssues.filter(i => i.upvotes >= 15 && i.status !== 'Resolved').length;
  const resolved = allIssues.filter(i => i.status === 'Resolved').length + 142;

  const totalEl = document.getElementById('statTotal');
  const hotspotEl = document.getElementById('statHotspots');
  const resolvedEl = document.getElementById('statResolved');

  if (totalEl) totalEl.textContent = active;
  if (hotspotEl) hotspotEl.textContent = hotspots;
  if (resolvedEl) resolvedEl.textContent = resolved;
}

// 5. Interactive Map Click to Drop a New Pin
map.on('click', function(e) {
  setPinCoordinates(e.latlng.lat, e.latlng.lng);
  const reportBtn = document.querySelectorAll('.tab-btn')[0];
  if (reportBtn) switchTab('reportTab', reportBtn);
});

function setPinCoordinates(lat, lng) {
  document.getElementById('latInput').value = lat.toFixed(5);
  document.getElementById('lngInput').value = lng.toFixed(5);

  if (tempDraftPin) map.removeLayer(tempDraftPin);

  tempDraftPin = L.marker([lat, lng], { draggable: true })
    .addTo(map)
    .bindPopup('<strong>New Issue Location</strong><br>Drag marker to fine-tune exact spot.')
    .openPopup();

  tempDraftPin.on('dragend', function(ev) {
    const pos = ev.target.getLatLng();
    document.getElementById('latInput').value = pos.lat.toFixed(5);
    document.getElementById('lngInput').value = pos.lng.toFixed(5);
  });
}

// 6. Auto-Detect Citizen GPS Location
function detectUserLocation() {
  if (!navigator.geolocation) {
    alert('Geolocation is not supported by your browser.');
    return;
  }
  navigator.geolocation.getCurrentPosition(
    pos => {
      const { latitude, longitude } = pos.coords;
      map.flyTo([latitude, longitude], 16, { duration: 1.2 });
      setPinCoordinates(latitude, longitude);
    },
    () => {
      alert('Unable to access GPS. Please click directly on the map to drop a pin.');
    }
  );
}

// 7. Client-Side Photo Compression & Preview (Saves LocalStorage space)
function handlePhotoPreview(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      const canvas = document.createElement('canvas');
      const MAX_WIDTH = 640;
      const scale = Math.min(1, MAX_WIDTH / img.width);
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;

      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      uploadedPhotoDataUrl = canvas.toDataURL('image/jpeg', 0.72);
      const preview = document.getElementById('photoPreview');
      if (preview) {
        preview.src = uploadedPhotoDataUrl;
        preview.style.display = 'inline-block';
      }
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

// 8. Handle Form Submission & Duplicate Proximity Check
const issueForm = document.getElementById('issueForm');
if (issueForm) {
  issueForm.addEventListener('submit', function(e) {
    e.preventDefault();

    const lat = parseFloat(document.getElementById('latInput').value);
    const lng = parseFloat(document.getElementById('lngInput').value);

    if (isNaN(lat) || isNaN(lng)) {
      alert('Please click on the map or use GPS to select the exact issue location first.');
      return;
    }

    const category = document.getElementById('issueCategory').value;
    const districtSelect = document.getElementById('districtJump');
    const districtName = districtSelect
      ? (districtSelect.value.split(',')[3] || 'Uttar Pradesh')
      : 'Uttar Pradesh';

    const newIssue = {
      id: Date.now(),
      district: districtName,
      category: category,
      title: document.getElementById('issueTitle').value.trim(),
      desc: document.getElementById('issueDesc').value.trim(),
      lat: lat,
      lng: lng,
      upvotes: 1,
      status: 'Newly Pinned',
      time: 'Just now',
      photo: uploadedPhotoDataUrl
    };

    addIssue(newIssue);

    if (tempDraftPin) {
      map.removeLayer(tempDraftPin);
      tempDraftPin = null;
    }

    this.reset();
    uploadedPhotoDataUrl = null;
    const preview = document.getElementById('photoPreview');
    if (preview) preview.style.display = 'none';

    renderAll();

    const feedBtn = document.querySelectorAll('.tab-btn')[1];
    if (feedBtn) switchTab('feedTab', feedBtn);

    map.flyTo([lat, lng], 15, { duration: 1.1 });
    if (markerMap[newIssue.id]) {
      markerMap[newIssue.id].openPopup();
    }
  });
}

// 9. Citizen Upvote / Verification Action
function handleUpvote(id) {
  upvoteIssueById(id);
  renderAll();
}

// 10. UP District Quick-Jump Navigation
const districtJumpEl = document.getElementById('districtJump');
if (districtJumpEl) {
  districtJumpEl.addEventListener('change', function() {
    const [lat, lng, zoom] = this.value.split(',').map(Number);
    map.flyTo([lat, lng], zoom, { duration: 1.2 });
  });
}

// 11. Sidebar Tab & Category Filter Switchers
function switchTab(tabId, btnEl) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
  const target = document.getElementById(tabId);
  if (target) target.classList.add('active');
  if (btnEl) btnEl.classList.add('active');
}

function filterIssues(cat, pillEl) {
  currentFilter = cat;
  document.querySelectorAll('.pill').forEach(el => el.classList.remove('active'));
  if (pillEl) pillEl.classList.add('active');
  renderAll();
}

// Boot Map & Feed on Load
renderAll();
