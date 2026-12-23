// TIT NEV – main app: login, live GPS map, walking navigation
const CAMPUS = [23.2604, 77.4984];
let map, me = null, meMarker, accCircle, places = [], markers = {};
let target = null, routeLine = null, routeCoords = [], steps = [], lastRouteAt = 0;
let heading = null, follow = true, satellite = false, osmLayer, satLayer;
let spokenFor = "";

/* ---------------- Auth flow ---------------- */
document.getElementById("googleBtn").onclick = () =>
  googleLogin().catch(e => (document.getElementById("loginError").textContent = "लॉगिन नहीं हुआ: " + e.message));
document.getElementById("logoutBtn").onclick = () => auth.signOut();

auth.onAuthStateChanged(async user => {
  if (!user) { show("loginScreen", true); show("phoneScreen", false); show("appScreen", false); return; }
  show("loginScreen", false);
  const ref = db.collection("users").doc(user.uid);
  let profile = null;
  try { const s = await ref.get(); profile = s.exists ? s.data() : null; } catch (e) {}
  if (!profile || !profile.phone) {
    document.getElementById("phoneHello").textContent = "नमस्ते " + (user.displayName || "") + "! आपका मोबाइल नंबर डालें।";
    show("phoneScreen", true);
    document.getElementById("phoneForm").onsubmit = async ev => {
      ev.preventDefault();
      const ph = document.getElementById("phoneInput").value.trim();
      if (!/^[6-9]\d{9}$/.test(ph)) { document.getElementById("phoneError").textContent = "सही 10 अंकों का नंबर डालें।"; return; }
      await ref.set({ name: user.displayName || "", email: user.email, phone: "+91" + ph,
        photo: user.photoURL || "", createdAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
      show("phoneScreen", false); startApp(user);
    };
  } else startApp(user);
});

/* ---------------- App ---------------- */
async function startApp(user) {
  show("appScreen", true);
  if (await isAdmin(user)) show("adminLink", true);
  if (!map) initMap();
  places = await loadPlaces();
  drawPlaces();
  startGPS();
}

function initMap() {
  map = L.map("map", { zoomControl: false, maxZoom: 21 }).setView(CAMPUS, 18);
  osmLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    { maxZoom: 21, maxNativeZoom: 19, attribution: "© OpenStreetMap" }).addTo(map);
  satLayer = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    { maxZoom: 21, maxNativeZoom: 19, attribution: "Imagery © Esri" });
  L.control.zoom({ position: "topright" }).addTo(map);
  map.on("dragstart", () => (follow = false));
  document.getElementById("layerBtn").onclick = () => {
    satellite = !satellite;
    if (satellite) { map.removeLayer(osmLayer); satLayer.addTo(map); } else { map.removeLayer(satLayer); osmLayer.addTo(map); }
    document.getElementById("layerBtn").textContent = satellite ? "🗺️ नक्शा" : "🛰️ सैटेलाइट";
  };
  document.getElementById("locateBtn").onclick = () => { follow = true; if (me) map.setView([me.lat, me.lng], 19); };
  document.getElementById("closeDetail").onclick = () => show("detail", false);
  document.getElementById("stopNav").onclick = stopNav;
  document.getElementById("search").oninput = e => renderList(e.target.value);
}

function drawPlaces() {
  Object.values(markers).forEach(m => map.removeLayer(m));
  markers = {};
  places.forEach(p => {
    const icon = L.divIcon({ className: "pin", html: `<span>${CAT_ICONS[p.cat] || "📍"}</span>`, iconSize: [40, 40], iconAnchor: [20, 40] });
    markers[p.id] = L.marker([p.lat, p.lng], { icon, title: p.hi || p.name, keyboard: true })
      .addTo(map).on("click", () => openDetail(p));
  });
  renderList("");
}

function renderList(q) {
  q = (q || "").toLowerCase();
  const ul = document.getElementById("placeList");
  ul.innerHTML = "";
  places
    .filter(p => !q || (p.name + " " + (p.hi || "") + " " + (p.desc || "")).toLowerCase().includes(q))
    .map(p => ({ p, d: me ? Geo.dist(me, p) : null }))
    .sort((a, b) => (a.d ?? 0) - (b.d ?? 0))
    .forEach(({ p, d }) => {
      const li = document.createElement("li");
      li.innerHTML = `<button type="button"><img src="${p.photo || "images/campus.jpg"}" alt="">
        <span><strong>${CAT_ICONS[p.cat] || "📍"} ${p.hi || p.name}</strong><small>${p.name}${d != null ? " · " + Geo.fmt(d) : ""}</small></span></button>`;
      li.querySelector("button").onclick = () => openDetail(p);
      ul.appendChild(li);
    });
}

function openDetail(p) {
  const ph = document.getElementById("dPhoto");
  ph.src = p.photo || "images/campus.jpg"; ph.alt = p.name + " की फोटो";
  document.getElementById("dTitle").textContent = (CAT_ICONS[p.cat] || "📍") + " " + (p.hi || p.name);
  document.getElementById("dHi").textContent = p.name;
  document.getElementById("dDesc").textContent = p.desc || "";
  document.getElementById("dTime").textContent = p.timing || "—";
  document.getElementById("dDist").textContent = me ? "आपसे दूरी: " + Geo.fmt(Geo.dist(me, p)) : "आपकी लोकेशन मिल रही है…";
  show("dWarn", p.verified === false);
  document.getElementById("goBtn").onclick = () => { show("detail", false); startNav(p); };
  show("detail", true);
  map.panTo([p.lat, p.lng]);
}

/* ---------------- Live GPS ---------------- */
function startGPS() {
  const status = document.getElementById("gpsStatus");
  if (!("geolocation" in navigator)) { status.textContent = "इस फ़ोन में GPS उपलब्ध नहीं है।"; return; }
  navigator.geolocation.watchPosition(pos => {
    const c = pos.coords;
    me = { lat: c.latitude, lng: c.longitude, acc: c.accuracy };
    if (c.heading != null && !isNaN(c.heading) && c.speed > 0.5) heading = c.heading;
    const q = c.accuracy <= 10 ? "बहुत सटीक" : c.accuracy <= 25 ? "ठीक" : "कमज़ोर – खुले में आएँ";
    status.textContent = `📡 GPS: ±${Math.round(c.accuracy)} मी (${q})`;
    status.className = "gps-status " + (c.accuracy <= 10 ? "good" : c.accuracy <= 25 ? "ok" : "bad");
    drawMe();
    if (target) updateNav();
  }, err => {
    status.textContent = err.code === 1
      ? "लोकेशन की अनुमति दें: Settings → Site settings → Location"
      : "GPS सिग्नल नहीं मिल रहा…";
    status.className = "gps-status bad";
  }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });

  // compass heading (phone direction)
  const onOri = e => {
    const h = e.webkitCompassHeading != null ? e.webkitCompassHeading : (e.absolute && e.alpha != null ? 360 - e.alpha : null);
    if (h != null) { heading = h; rotateMe(); if (target) updateArrow(); }
  };
  window.addEventListener("deviceorientationabsolute", onOri, true);
  window.addEventListener("deviceorientation", onOri, true);
}

function drawMe() {
  const ll = [me.lat, me.lng];
  if (!meMarker) {
    meMarker = L.marker(ll, { icon: L.divIcon({ className: "me", html: '<div class="me-dot"><div class="me-cone"></div></div>', iconSize: [26, 26], iconAnchor: [13, 13] }), zIndexOffset: 1000 }).addTo(map);
    accCircle = L.circle(ll, { radius: me.acc, color: "#1a73e8", weight: 1, fillOpacity: 0.12 }).addTo(map);
    map.setView(ll, 19);
  } else { meMarker.setLatLng(ll); accCircle.setLatLng(ll).setRadius(me.acc); }
  rotateMe();
  if (follow) map.panTo(ll, { animate: true });
  if (!target) renderList(document.getElementById("search").value);
}
function rotateMe() {
  const el = document.querySelector(".me-cone");
  if (el && heading != null) { el.style.display = "block"; el.style.transform = `rotate(${heading}deg)`; }
}

/* ---------------- Navigation ---------------- */
async function startNav(p) {
  target = p; follow = true; spokenFor = "";
  show("navPanel", true);
  document.getElementById("navTitle").textContent = "➡ " + (p.hi || p.name);
  if (!me) { document.getElementById("navInfo").textContent = "आपकी लोकेशन का इंतज़ार…"; return; }
  await fetchRoute();
  updateNav();
}

async function fetchRoute() {
  lastRouteAt = Date.now();
  const url = `https://routing.openstreetmap.de/routed-foot/route/v1/foot/${me.lng},${me.lat};${target.lng},${target.lat}?overview=full&geometries=geojson&steps=true`;
  routeCoords = []; steps = [];
  try {
    const r = await (await fetch(url)).json();
    if (r.routes && r.routes[0]) {
      routeCoords = r.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
      steps = r.routes[0].legs[0].steps;
    }
  } catch (e) { console.warn("routing failed", e); }
  // road ends near the building → finish with a straight walk to the exact pin
  const ll = routeCoords.length ? routeCoords : [[me.lat, me.lng]];
  ll.push([target.lat, target.lng]);
  routeCoords = ll;
  if (routeLine) map.removeLayer(routeLine);
  routeLine = L.polyline(routeCoords, { color: "#1a73e8", weight: 7, opacity: 0.85 }).addTo(map);
  map.fitBounds(routeLine.getBounds(), { padding: [60, 60], maxZoom: 19 });
}

function offRouteDistance() {
  let best = Infinity;
  for (const c of routeCoords) best = Math.min(best, Geo.dist(me, { lat: c[0], lng: c[1] }));
  return best;
}

function updateNav() {
  if (!target || !me) return;
  const d = Geo.dist(me, target);
  const walkMin = Math.max(1, Math.round(d / 1.3 / 60));
  document.getElementById("navInfo").textContent = `${Geo.fmt(d)} बाकी · लगभग ${walkMin} मिनट पैदल`;
  updateArrow();

  if (d <= Math.max(8, Math.min(me.acc, 15))) {
    document.getElementById("navStep").textContent = "🎉 आप पहुँच गए: " + (target.hi || target.name);
    speak("आप पहुँच गए। " + (target.hi || target.name));
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    return;
  }
  // re-route if user walked away from the line (at most every 15 s)
  if (routeCoords.length > 1 && offRouteDistance() > 25 && Date.now() - lastRouteAt > 15000) fetchRoute();

  // next turn instruction
  let msg = `${Geo.dirName(Geo.bearing(me, target))} दिशा में ${Geo.fmt(d)} चलें`;
  for (const s of steps) {
    const loc = { lat: s.maneuver.location[1], lng: s.maneuver.location[0] };
    const sd = Geo.dist(me, loc);
    if (sd > 8 && sd < 60 && s.maneuver.type !== "depart") {
      msg = `${Geo.fmt(sd)} बाद ${turnText(s.maneuver)}`;
      break;
    }
  }
  document.getElementById("navStep").textContent = msg;
  speak(msg);
}

function turnText(m) {
  const mod = {
    left: "बाएँ मुड़ें", right: "दाएँ मुड़ें", "slight left": "हल्का बाएँ", "slight right": "हल्का दाएँ",
    "sharp left": "तेज़ बाएँ", "sharp right": "तेज़ दाएँ", straight: "सीधे चलें", uturn: "वापस मुड़ें"
  };
  if (m.type === "arrive") return "मंज़िल के पास";
  return mod[m.modifier] || "आगे बढ़ें";
}

function updateArrow() {
  if (!me || !target) return;
  const b = Geo.bearing(me, target);
  const rel = heading != null ? b - heading : b;
  document.getElementById("navArrow").style.transform = `rotate(${rel}deg)`;
}

function stopNav() {
  target = null; steps = []; routeCoords = [];
  if (routeLine) map.removeLayer(routeLine);
  show("navPanel", false);
  if (window.speechSynthesis) speechSynthesis.cancel();
}

function speak(t) {
  if (!window.speechSynthesis || t === spokenFor) return;
  // speak only when the instruction actually changes (ignore distance-only changes under 10 m)
  const key = t.replace(/[0-9.]+/g, n => Math.round(n / 10) * 10);
  if (key === spokenFor) return;
  spokenFor = key;
  const u = new SpeechSynthesisUtterance(t); u.lang = "hi-IN"; u.rate = 0.95;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
