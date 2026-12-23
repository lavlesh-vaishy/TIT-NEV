// Shared helpers: Firebase init, auth, places loading, geo maths
firebase.initializeApp(window.FIREBASE_CONFIG);
const auth = firebase.auth();
const db = firebase.firestore();

const Geo = {
  R: 6371000,
  rad: d => d * Math.PI / 180,
  deg: r => r * 180 / Math.PI,
  // distance in metres between two lat/lng points (haversine)
  dist(a, b) {
    const dLat = this.rad(b.lat - a.lat), dLng = this.rad(b.lng - a.lng);
    const x = Math.sin(dLat / 2) ** 2 +
      Math.cos(this.rad(a.lat)) * Math.cos(this.rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * this.R * Math.asin(Math.sqrt(x));
  },
  // compass bearing 0-360 from a to b
  bearing(a, b) {
    const y = Math.sin(this.rad(b.lng - a.lng)) * Math.cos(this.rad(b.lat));
    const x = Math.cos(this.rad(a.lat)) * Math.sin(this.rad(b.lat)) -
      Math.sin(this.rad(a.lat)) * Math.cos(this.rad(b.lat)) * Math.cos(this.rad(b.lng - a.lng));
    return (this.deg(Math.atan2(y, x)) + 360) % 360;
  },
  dirName(b) {
    const n = ["उत्तर", "उत्तर-पूर्व", "पूर्व", "दक्षिण-पूर्व", "दक्षिण", "दक्षिण-पश्चिम", "पश्चिम", "उत्तर-पश्चिम"];
    return n[Math.round(b / 45) % 8];
  },
  fmt(m) { return m < 1000 ? Math.round(m) + " मीटर" : (m / 1000).toFixed(2) + " कि.मी."; }
};

async function loadPlaces() {
  try {
    const snap = await db.collection("places").get();
    if (!snap.empty) return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (e) { console.warn("Firestore places unavailable, using defaults", e); }
  return window.DEFAULT_PLACES;
}

async function isAdmin(user) {
  if (!user || !user.email) return false;
  try {
    const d = await db.collection("admins").doc(user.email).get();
    return d.exists;
  } catch (e) { return false; }
}

function googleLogin() {
  const provider = new firebase.auth.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return auth.signInWithPopup(provider).catch(err => {
    if (err.code === "auth/popup-blocked" || err.code === "auth/operation-not-supported-in-this-environment") {
      return auth.signInWithRedirect(provider);
    }
    throw err;
  });
}

function show(id, on) { document.getElementById(id).classList.toggle("hidden", !on); }
