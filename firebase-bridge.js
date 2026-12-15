// Connects the app to Firebase Authentication + Realtime Database.
// Loads the Firebase SDK from Google's CDN. If it cannot load (offline, blocked), the app
// keeps running in local demo mode.
import { firebaseConfig } from "./firebase-config.js";
const V = "10.14.1", B = `https://www.gstatic.com/firebasejs/${V}/`;

(async () => {
  try {
    const [{ initializeApp }, A, D] = await Promise.all([
      import(B + "firebase-app.js"), import(B + "firebase-auth.js"), import(B + "firebase-database.js")
    ]);
    const app = initializeApp(firebaseConfig), auth = A.getAuth(app), db = D.getDatabase(app);
    try { const { isSupported, getAnalytics } = await import(B + "firebase-analytics.js"); if (await isSupported()) getAnalytics(app); } catch (e) {}

    const ref = p => (p === "/" ? D.ref(db) : D.ref(db, p));
    let hold = false, cb = null, ready = false;

    async function emit(u) {
      if (!cb) return;
      if (!u) { cb(null); return; }
      const [profile, admin] = await Promise.all([
        D.get(ref("users/" + u.uid)).then(s => s.val()).catch(() => null),
        D.get(ref("admins/" + u.uid)).then(s => s.val() === true).catch(() => false)
      ]);
      cb({ uid: u.uid, email: u.email, profile, admin });
    }
    A.onAuthStateChanged(auth, u => { if (ready && !hold) emit(u); });

    const FB = {
      ready: true,
      TS: D.serverTimestamp(),
      onSession(f) { cb = f; auth.authStateReady().then(() => { ready = true; emit(auth.currentUser); }); },
      async signUp(email, pw, profile) {
        hold = true;
        try {
          const c = await A.createUserWithEmailAndPassword(auth, email, pw), id = c.user.uid;
          await D.update(ref("/"), {
            ["users/" + id]: { ...profile, t: D.serverTimestamp() },
            ["sellers/" + id]: { shop: profile.shop, ph: profile.ph || "", seller: false }
          });
          hold = false; await emit(c.user);
        } catch (e) { hold = false; throw e; }
      },
      login: (email, pw) => A.signInWithEmailAndPassword(auth, email, pw),
      logout: () => A.signOut(auth),
      watch: (p, f) => D.onValue(ref(p), s => f(s.val()), e => { console.warn("Firebase read denied:", p, e.code); f(null); }),
      set: (p, v) => D.set(ref(p), v),
      update: (p, o) => D.update(ref(p), o),
      remove: p => D.remove(ref(p)),
      async push(p, v) { const x = D.push(ref(p)); await D.set(x, v); return x.key; }
    };
    window.DUKA_FB = FB;
    window.dispatchEvent(new Event("duka-fb"));
  } catch (e) {
    console.warn("Firebase unavailable, running in local demo mode.", e);
  }
})();
