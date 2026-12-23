// TIT NEV – admin panel: manage places (with GPS pinning) and see users
let amap, pinMarker, placeMarkers = [];
const $ = id => document.getElementById(id);

$("logoutBtn").onclick = () => auth.signOut().then(() => (location.href = "index.html"));

auth.onAuthStateChanged(async user => {
  if (!user) {
    $("adminMsg").innerHTML = 'एडमिन पैनल के लिए लॉगिन करें. <button id="aLogin" class="btn">Gmail से लॉगिन</button>';
    $("aLogin").onclick = () => googleLogin();
    return;
  }
  if (!(await isAdmin(user))) {
    $("adminMsg").textContent = `${user.email} एडमिन नहीं है। एडमिन से संपर्क करें।`;
    return;
  }
  $("adminMsg").textContent = "स्वागत है, " + (user.displayName || user.email);
  show("adminArea", true);
  initAdminMap();
  refreshPlaces();
  loadUsers();
});

// tabs
document.querySelectorAll(".tab").forEach(t => t.onclick = () => {
  document.querySelectorAll(".tab").forEach(x => x.classList.toggle("active", x === t));
  ["placesTab", "usersTab"].forEach(id => show(id, id === t.dataset.tab));
});

function initAdminMap() {
  amap = L.map("adminMap", { maxZoom: 21 }).setView([23.2604, 77.4984], 18);
  L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    { maxZoom: 21, maxNativeZoom: 19, attribution: "Imagery © Esri" }).addTo(amap);
  amap.on("click", e => setPin(e.latlng.lat, e.latlng.lng));
}

function setPin(lat, lng) {
  $("fLat").value = lat.toFixed(7); $("fLng").value = lng.toFixed(7);
  if (!pinMarker) pinMarker = L.marker([lat, lng], { draggable: true }).addTo(amap)
    .on("dragend", e => { const p = e.target.getLatLng(); $("fLat").value = p.lat.toFixed(7); $("fLng").value = p.lng.toFixed(7); });
  else pinMarker.setLatLng([lat, lng]);
}

// Average several GPS readings for an accurate pin
$("hereBtn").onclick = () => {
  const readings = []; const msg = $("hereMsg");
  msg.textContent = "📡 GPS पढ़ रहे हैं… कृपया स्थिर खड़े रहें";
  const id = navigator.geolocation.watchPosition(p => {
    const c = p.coords;
    msg.textContent = `रीडिंग ${readings.length + 1}: ±${Math.round(c.accuracy)} मी`;
    if (c.accuracy <= 20) readings.push(c);
    if (readings.length >= 6) {
      navigator.geolocation.clearWatch(id);
      // weight each reading by 1/accuracy²
      let w = 0, la = 0, ln = 0, best = 99;
      readings.forEach(r => { const k = 1 / (r.accuracy * r.accuracy); w += k; la += r.latitude * k; ln += r.longitude * k; best = Math.min(best, r.accuracy); });
      setPin(la / w, ln / w); amap.setView([la / w, ln / w], 20);
      msg.textContent = `✅ पिन लगा (सटीकता लगभग ±${Math.round(best)} मी)`;
    }
  }, e => (msg.textContent = "GPS त्रुटि: " + e.message), { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
  setTimeout(() => { navigator.geolocation.clearWatch(id); if (readings.length < 6 && readings.length) {
    const r = readings.sort((a, b) => a.accuracy - b.accuracy)[0]; setPin(r.latitude, r.longitude);
    msg.textContent = `पिन लगा (±${Math.round(r.accuracy)} मी) – और सटीकता के लिए खुले में दोबारा करें`; } }, 30000);
};

$("placeForm").onsubmit = async e => {
  e.preventDefault();
  const data = {
    name: $("fName").value.trim(), hi: $("fHi").value.trim(), cat: $("fCat").value,
    desc: $("fDesc").value.trim(), timing: $("fTime").value.trim(), photo: $("fPhoto").value.trim(),
    lat: parseFloat($("fLat").value), lng: parseFloat($("fLng").value), verified: true,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };
  const id = $("fId").value || data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  await db.collection("places").doc(id).set(data, { merge: true });
  resetForm(); refreshPlaces();
  alert("सेव हो गया ✅");
};

$("resetForm").onclick = resetForm;
function resetForm() {
  $("placeForm").reset(); $("fId").value = ""; $("formTitle").textContent = "नया स्थान जोड़ें"; $("hereMsg").textContent = "";
}

$("importBtn").onclick = async () => {
  if (!confirm("डिफ़ॉल्ट 10 स्थान Firestore में जोड़ें?")) return;
  const batch = db.batch();
  DEFAULT_PLACES.forEach(p => { const { id, ...rest } = p; batch.set(db.collection("places").doc(id), rest, { merge: true }); });
  await batch.commit(); refreshPlaces();
};

async function refreshPlaces() {
  const snap = await db.collection("places").get();
  const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  placeMarkers.forEach(m => amap.removeLayer(m)); placeMarkers = [];
  const ul = $("adminList"); ul.innerHTML = list.length ? "" : "<li>अभी कोई स्थान नहीं – ऊपर से डिफ़ॉल्ट स्थान जोड़ें।</li>";
  list.forEach(p => {
    placeMarkers.push(L.circleMarker([p.lat, p.lng], { radius: 7, color: p.verified ? "#1b7a3a" : "#e67e22" })
      .bindTooltip(p.hi || p.name).addTo(amap));
    const li = document.createElement("li");
    li.innerHTML = `<span>${CAT_ICONS[p.cat] || "📍"} <strong>${p.hi || p.name}</strong> ${p.verified ? "✅" : "⚠️ अनुमानित"}</span>
      <span><button class="chip" data-a="edit">✏️</button> <button class="chip danger" data-a="del">🗑</button></span>`;
    li.querySelector('[data-a="edit"]').onclick = () => editPlace(p);
    li.querySelector('[data-a="del"]').onclick = async () => {
      if (confirm(p.name + " हटाएँ?")) { await db.collection("places").doc(p.id).delete(); refreshPlaces(); }
    };
    ul.appendChild(li);
  });
}

function editPlace(p) {
  $("formTitle").textContent = "बदलें: " + (p.hi || p.name);
  $("fId").value = p.id; $("fName").value = p.name || ""; $("fHi").value = p.hi || ""; $("fCat").value = p.cat || "other";
  $("fDesc").value = p.desc || ""; $("fTime").value = p.timing || ""; $("fPhoto").value = p.photo || "";
  setPin(p.lat, p.lng); amap.setView([p.lat, p.lng], 20);
  $("placeForm").scrollIntoView({ behavior: "smooth" });
}

async function loadUsers() {
  const snap = await db.collection("users").get();
  $("userRows").innerHTML = snap.docs.map(d => {
    const u = d.data();
    return `<tr><td>${u.name || ""}</td><td>${u.email || ""}</td><td>${u.phone || ""}</td></tr>`;
  }).join("") || '<tr><td colspan="3">अभी कोई यूज़र नहीं</td></tr>';
}
