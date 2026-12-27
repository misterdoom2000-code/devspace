const byId = (id) => document.getElementById(id);

function showErr(err) {
  const bar = byId("err-bar");
  if (!err) {
    bar.classList.add("hidden");
    bar.textContent = "";
    return;
  }
  const msg = "Error: " + (err.message || String(err));
  bar.textContent = msg;
  bar.classList.remove("hidden");
  const st = byId("auth-status");
  if (st) st.textContent = msg;
}

function toCodeName(raw) {
  let clean = String(raw || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
  if (!clean) return "";
  if (/^[0-9]/.test(clean)) clean = "dev_" + clean;
  return clean.slice(0, 28);
}

try {
  const proto = new Array("https:", "").join("/");
  const cdnHost = new Array("www", "gstatic", "com").join(".");
  const sdkBase = new Array(proto, cdnHost, "firebasejs", "10.14.1").join("/");

  const { initializeApp } = await import(new Array(sdkBase, "firebase-app.js").join("/"));
  const {
    getAuth,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut
  } = await import(new Array(sdkBase, "firebase-auth.js").join("/"));
  const {
    getFirestore,
    doc,
    setDoc,
    getDoc,
    addDoc,
    deleteDoc,
    collection,
    query,
    where,
    getDocs,
    onSnapshot,
    updateDoc,
    arrayUnion,
    arrayRemove
  } = await import(new Array(sdkBase, "firebase-firestore.js").join("/"));

  const pid = "devspace-6914";
  const firebaseConfig = {
    apiKey: "AIzaSyB7q3LLSyoOF7m82LZIJ4_E9Nia11GjQXY",
    authDomain: new Array(pid, "firebaseapp", "com").join("."),
    databaseURL: new Array(proto, new Array(pid + "-default-rtdb", "firebaseio", "com").join(".")).join("/"),
    projectId: pid,
    storageBucket: new Array(pid, "firebasestorage", "app").join("."),
    messagingSenderId: "588830851569",
    appId: "1:588830851569:web:e53e595f560b9c5e370450",
    measurementId: "G-N6JHDP69TS"
  };

  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);

  const CHANNEL_TEMPLATES = new Array(
    "general", "anuncios", "reglas", "devlog", "art-2d",
    "modelos-3d", "audio-sfx", "ui-ux", "scripts", "bugs",
    "playtest", "ideas", "lore", "recursos", "builds"
  );
  const READONLY_CHANNELS = new Array("anuncios", "reglas");
  const EXTRA_EMOJIS = new Array("🚀", "🐛", "🎮", "❤️", "👀");
  const ROLE_LIST = new Array("Miembro", "Programación", "Arte", "Audio", "QA");

  const svgNs = new Array(proto, new Array("www", "w3", "org").join("."), "2000", "svg").join("/");
  const DEFAULT_AVATAR =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      "<svg xmlns='" + svgNs + "' width='64' height='64'><rect width='64' height='64' fill='%23273247'/><text x='50%' y='56%' dominant-baseline='middle' text-anchor='middle' fill='%23ffffff' font-family='sans-serif' font-size='26'>D</text></svg>"
    );

  function safeUrl(raw) {
    const s = (raw || "").trim();
    if (!s) return "";
    try {
      const u = new URL(s);
      return u.protocol === "https:" || u.protocol === "http:" ? u.href : "";
    } catch {
      return "";
    }
  }

  function isImageUrl(u) {
    return /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(u || "");
  }

  function cleanChannel(raw) {
    return String(raw || "")
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 24);
  }

  function makeEl(tag, opts, text) {
    const node = document.createElement(tag);
    if (opts) {
      Object.keys(opts).forEach((k) => {
        if (k === "cls") node.className = opts[k];
        else if (k.startsWith("on")) node.addEventListener(k.slice(2), opts[k]);
        else node.setAttribute(k, opts[k]);
      });
    }
    if (text !== undefined && text !== null && text !== "") {
      node.textContent = String(text);
    }
    return node;
  }

  function playTone(freq) {
    if (!profile.sounds) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.value = 0.04;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.09);
    } catch {}
  }

  function preloadImages(urls) {
    const clean = urls.map(safeUrl).filter(Boolean);
    if (!clean.length) return Promise.resolve();
    const tasks = clean.map((src) => new Promise((resolve) => {
      const img = new Image();
      const timer = setTimeout(resolve, 1800);
      img.onload = () => { clearTimeout(timer); resolve(); };
      img.onerror = () => { clearTimeout(timer); resolve(); };
      img.src = src;
    }));
    return Promise.all(tasks);
  }

  let toastTimer = null;
  function notify(msg) {
    if (!profile.showToasts) return;
    const el = byId("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2200);
  }

  async function runLoaderScreen(label, imageUrls) {
    if (!profile.animations) return;
    const screen = byId("splash-screen");
    const word = byId("splash-word");
    const sub = byId("splash-sub");
    word.innerHTML = "";
    "DevSpace".split("").forEach((ch, i) => {
      const span = makeEl("span", { cls: "splash-letter" + (i >= 3 ? " accent" : "") }, ch);
      span.style.animationDelay = i * 55 + "ms";
      word.appendChild(span);
    });
    sub.textContent = label || "Cargando fotos y canales...";
    screen.classList.remove("hidden", "fade-out");
    const minWait = new Promise((r) => setTimeout(r, 950));
    await Promise.all(new Array(minWait, preloadImages(imageUrls || new Array())));
    sub.textContent = "Listo";
    screen.classList.add("fade-out");
    setTimeout(() => screen.classList.add("hidden"), 340);
  }

  const fontLink = makeEl("link", {
    rel: "stylesheet",
    href: new Array(proto, new Array("fonts", "googleapis", "com").join("."), "css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap").join("/")
  });
  document.head.appendChild(fontLink);
  document.body.style.fontFamily = "'Plus Jakarta Sans', system-ui, sans-serif";

  let codeNameEdited = false;
  byId("reg-nickname").addEventListener("input", () => {
    if (!codeNameEdited) byId("reg-codename").value = toCodeName(byId("reg-nickname").value);
  });
  byId("reg-codename").addEventListener("input", () => {
    codeNameEdited = byId("reg-codename").value.trim().length > 0;
  });

  let me = null;
  let lastSplashUid = null;
  let profile = {
    username: "",
    codename: "",
    avatar: "",
    bio: "",
    status: localStorage.getItem("ds-status") || "Programando",
    showEmail: false,
    publicPortfolio: true,
    showStatus: true,
    animations: localStorage.getItem("ds-anim") !== "0",
    showToasts: localStorage.getItem("ds-toast") !== "0",
    sounds: localStorage.getItem("ds-sound") !== "0",
    compact: localStorage.getItem("ds-compact") === "1"
  };
  let groups = new Array();
  let gid = null;
  let activeChannel = "general";
  let replyTarget = null;
  let noteKey = "estilo";
  let chatRows = new Array();
  let lastChatCount = 0;
  let taskRows = new Array();
  let bugRows = new Array();
  let unreadMap = new Object();
  let unsubsGroup = new Array();
  let unsubsGlobal = new Array();
  let notesObj = { estilo: "", paleta: "", links: "" };

  const baseTheme = { bg: "#0f1116", panel: "#171b24", accent: "#4f8cff" };
  let myTheme = Object.assign(new Object(), baseTheme, JSON.parse(localStorage.getItem("ds-theme") || "{}"));

  function paintTheme() {
    document.documentElement.style.setProperty("--bg", myTheme.bg);
    document.documentElement.style.setProperty("--panel", myTheme.panel);
    document.documentElement.style.setProperty("--accent", myTheme.accent);
    document.body.classList.toggle("no-anim", !profile.animations);
    document.body.classList.toggle("compact-chat", !!profile.compact);
    byId("pick-bg").value = myTheme.bg;
    byId("pick-panel").value = myTheme.panel;
    byId("pick-accent").value = myTheme.accent;
  }
  paintTheme();

  function paintAccountPreview() {
    const box = byId("cfg-preview");
    if (!box) return;
    box.innerHTML = "";
    const row = makeEl("div", { cls: "msg-row" });
    const av = safeUrl(byId("acc-avatar").value || profile.avatar) || DEFAULT_AVATAR;
    row.appendChild(makeEl("img", { cls: "avatar-sm", src: av, alt: "Vista previa" }));
    const body = makeEl("div", { cls: "msg-body" });
    const nick = (byId("acc-username").value || profile.username || "Alex Dev").trim();
    const cname = toCodeName(byId("acc-codename").value || profile.codename || nick);
    body.appendChild(makeEl("small", null, nick + (cname ? " (" + cname + ")" : "") + " · Hoy 12:00"));
    body.appendChild(makeEl("div", { cls: "prewrap" }, "Así se verán tus mensajes en #general."));
    row.appendChild(body);
    box.appendChild(row);
  }

  new Array("bg", "panel", "accent").forEach((k) => {
    byId("pick-" + k).addEventListener("input", (e) => {
      myTheme[k] = e.target.value;
      localStorage.setItem("ds-theme", JSON.stringify(myTheme));
      paintTheme();
      paintAccountPreview();
    });
  });

  new Array("acc-username", "acc-codename", "acc-avatar").forEach((id) => {
    const node = byId(id);
    if (node) node.addEventListener("input", paintAccountPreview);
  });

  byId("export-theme-btn").addEventListener("click", async () => {
    const code = ("DS-" + myTheme.bg.slice(1) + "-" + myTheme.panel.slice(1) + "-" + myTheme.accent.slice(1)).toUpperCase();
    try { await navigator.clipboard.writeText(code); } catch {}
    prompt("Código de tema:", code);
});
byId("import-theme-btn").addEventListener("click", () => {
const raw = (prompt("Pega código (ej. DS-0F1116-171B24-4F8CFF):") || "").trim();
const m = raw.match(/^DS-([0-9A-Fa-f]{6})-([0-9A-Fa-f]{6})-([0-9A-Fa-f]{6})$/);
if (!m) return notify("Código de tema inválido.");
myTheme = { bg: "#" + m.at(1), panel: "#" + m.at(2), accent: "#" + m.at(3) };
localStorage.setItem("ds-theme", JSON.stringify(myTheme));
paintTheme();
notify("Tema importado.");
});
function displayName() {
if (profile.username) {
return profile.codename ? profile.username + " (" + profile.codename + ")" : profile.username;
}
if (me && me.email) return me.email.split("@").at(0);
return "Dev";
}
function paintProfileDock() {
byId("dock-avatar").src = safeUrl(profile.avatar) || DEFAULT_AVATAR;
byId("dock-username").textContent = displayName();
byId("dock-status").textContent = profile.showStatus ? profile.status : "Estado oculto";
byId("status-select").value = profile.status;
}
document.querySelectorAll(".cfg-tab").forEach((btn) => {
btn.addEventListener("click", () => {
document.querySelectorAll(".cfg-tab").forEach((b) => b.classList.add("sec"));
btn.classList.remove("sec");
document.querySelectorAll(".cfg-pane").forEach((p) => p.classList.add("hidden"));
byId("cfg-" + btn.dataset.cfg).classList.remove("hidden");
});
});
byId("copy-codename-btn").addEventListener("click", async () => {
const cname = toCodeName(byId("acc-codename").value || profile.codename || profile.username) || "dev_user";
const lang = byId("copy-lang-select").value;
const prefix = lang === "luau" ? "local " : (lang === "js" ? "const " : "var ");
const line = prefix + cname + ' = "' + (profile.username || cname) + '"';
try { await navigator.clipboard.writeText(line); } catch {}
notify("Copiado: " + line);
});
if (byId("replay-splash-btn")) {
byId("replay-splash-btn").addEventListener("click", () => {
profile.animations = true;
if (byId("pref-anims")) byId("pref-anims").checked = true;
paintTheme();
const imgs = groups.map((g) => g.icon).concat(new Array(profile.avatar));
runLoaderScreen("Cargando imágenes y servidores...", imgs);
});
}
byId("account-btn").addEventListener("click", () => {
byId("acc-username").value = profile.username || "";
byId("acc-codename").value = profile.codename || toCodeName(profile.username);
byId("acc-avatar").value = profile.avatar || "";
byId("acc-bio").value = profile.bio || "";
byId("priv-email").checked = !!profile.showEmail;
byId("priv-portfolio").checked = profile.publicPortfolio !== false;
byId("priv-status").checked = profile.showStatus !== false;
if (byId("pref-anims")) byId("pref-anims").checked = profile.animations !== false;
if (byId("pref-toasts")) byId("pref-toasts").checked = profile.showToasts !== false;
if (byId("pref-sounds")) byId("pref-sounds").checked = profile.sounds !== false;
if (byId("pref-compact")) byId("pref-compact").checked = !!profile.compact;
paintAccountPreview();
byId("account-drawer").classList.toggle("hidden");
});
byId("close-account").addEventListener("click", () => byId("account-drawer").classList.add("hidden"));
byId("save-account-btn").addEventListener("click", async () => {
if (!me) return;
profile.username = byId("acc-username").value.trim().slice(0, 28);
profile.codename = toCodeName(byId("acc-codename").value || profile.username);
profile.avatar = safeUrl(byId("acc-avatar").value);
profile.bio = byId("acc-bio").value.trim().slice(0, 140);
profile.showEmail = byId("priv-email").checked;
profile.publicPortfolio = byId("priv-portfolio").checked;
profile.showStatus = byId("priv-status").checked;
if (byId("pref-anims")) profile.animations = byId("pref-anims").checked;
if (byId("pref-toasts")) profile.showToasts = byId("pref-toasts").checked;
if (byId("pref-sounds")) profile.sounds = byId("pref-sounds").checked;
if (byId("pref-compact")) profile.compact = byId("pref-compact").checked;
localStorage.setItem("ds-anim", profile.animations ? "1" : "0");
localStorage.setItem("ds-toast", profile.showToasts ? "1" : "0");
localStorage.setItem("ds-sound", profile.sounds ? "1" : "0");
localStorage.setItem("ds-compact", profile.compact ? "1" : "0");
paintTheme();
try {
await setDoc(doc(db, "users", me.uid), Object.assign({ email: me.email, ms: Date.now() }, profile), { merge: true });
paintProfileDock();
byId("account-drawer").classList.add("hidden");
notify("Configuración guardada.");
} catch (err) {
showErr(err);
}
});
byId("members-btn").addEventListener("click", async () => {
const drawer = byId("members-drawer");
drawer.classList.toggle("hidden");
if (drawer.classList.contains("hidden")) return;
const box = byId("members-list");
box.innerHTML = "";
const active = groups.find((x) => x.id === gid);
const ids = (active && Array.isArray(active.members)) ? active.members : new Array();
const rolesMap = (active && active.roles) || new Object();
const isOwner = !!(active && me && active.ownerId === me.uid);
if (!ids.length) {
box.appendChild(makeEl("small", null, "Sin miembros en este grupo."));
return;
}
for (let i = 0; i < ids.length; i += 1) {
const uid = ids.at(i);
const snap = await getDoc(doc(db, "users", uid)).catch(() => null);
const u = snap && snap.exists() ? snap.data() : { username: "Miembro", status: "" };
const card = makeEl("div", { cls: "member-card" });
card.appendChild(makeEl("img", { cls: "avatar-sm", src: safeUrl(u.avatar) || DEFAULT_AVATAR, alt: "Avatar" }));
const meta = makeEl("div", { cls: "dock-meta" });
const title = (u.username || "Dev") + (u.codename ? " · " + u.codename : "");
meta.appendChild(makeEl("strong", null, title));
const role = uid === active.ownerId ? "Propietario" : (rolesMap[uid] || "Miembro");
const sub = u.showStatus === false ? "Estado oculto" : (u.status || "Programando");
meta.appendChild(makeEl("small", null, role + " · " + sub));
if (isOwner && uid !== active.ownerId) {
const sel = makeEl("select", { cls: "mini" });
ROLE_LIST.forEach((r) => {
const opt = makeEl("option", { value: r }, r);
if (r === role) opt.selected = true;
sel.appendChild(opt);
});
sel.addEventListener("change", () => {
const upd = new Object();
upd["roles." + uid] = sel.value;
updateDoc(doc(db, "groups", gid), upd).catch(showErr);
notify("Rol actualizado.");
});
meta.appendChild(sel);
}
card.appendChild(meta);
box.appendChild(card);
}
});
byId("close-members").addEventListener("click", () => byId("members-drawer").classList.add("hidden"));
byId("group-settings-btn").addEventListener("click", () => {
const active = groups.find((x) => x.id === gid);
if (!active || active.ownerId !== me.uid) return;
byId("gs-name").value = active.name || "";
byId("gs-icon").value = active.icon || "";
byId("group-settings-drawer").classList.toggle("hidden");
});
byId("close-group-settings").addEventListener("click", () => byId("group-settings-drawer").classList.add("hidden"));
byId("save-group-settings").addEventListener("click", async () => {
const active = groups.find((x) => x.id === gid);
if (!active || active.ownerId !== me.uid) return;
const newName = byId("gs-name").value.trim();
if (!newName) return;
try {
await updateDoc(doc(db, "groups", gid), {
name: newName,
icon: safeUrl(byId("gs-icon").value)
});
byId("group-settings-drawer").classList.add("hidden");
notify("Grupo actualizado.");
} catch (err) {
showErr(err);
}
});
function renderTemplates() {
const grid = byId("template-grid");
grid.innerHTML = "";
CHANNEL_TEMPLATES.forEach((tpl) => {
grid.appendChild(makeEl("button", {
type: "button",
cls: "mini sec",
onclick: async () => {
const active = groups.find((x) => x.id === gid);
if (!active || active.ownerId !== me.uid) return;
try {
await updateDoc(doc(db, "groups", gid), { channels: arrayUnion(tpl) });
activeChannel = tpl;
paintChannels(active);
openGroup(gid);
notify("Canal #" + tpl + " listo.");
} catch (err) {
showErr(err);
}
}
}, "+ #" + tpl));
});
}
renderTemplates();
byId("add-channel-btn").addEventListener("click", async () => {
const active = groups.find((x) => x.id === gid);
if (!active || active.ownerId !== me.uid) return;
const slug = cleanChannel(prompt("Nombre del nuevo canal (ej. animaciones):"));
if (!slug) return;
try {
await updateDoc(doc(db, "groups", gid), { channels: arrayUnion(slug) });
activeChannel = slug;
openGroup(gid);
notify("Canal #" + slug + " creado.");
} catch (err) {
showErr(err);
}
});
document.querySelectorAll(".tab-btn").forEach((btn) => {
btn.addEventListener("click", () => {
document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
btn.classList.add("active");
document.querySelectorAll(".tab-view").forEach((v) => v.classList.add("hidden"));
byId("view-" + btn.dataset.tab).classList.remove("hidden");
});
});
function authMsg(err) {
const c = (err && err.code) || "";
if (c === "auth/email-already-in-use") return "Ese correo ya existe. Pulsa Entrar.";
if (c === "auth/invalid-email") return "Correo inválido.";
if (c === "auth/weak-password") return "Mínimo 6 caracteres.";
if (c === "auth/invalid-credential") return "Correo o contraseña incorrectos.";
if (c === "auth/operation-not-allowed") return "Activa Correo/Contraseña en Firebase Auth.";
return (err && err.message) || "Error de acceso.";
}
byId("auth-form").addEventListener("submit", async (e) => {
e.preventDefault();
byId("auth-status").textContent = "Entrando...";
try {
await signInWithEmailAndPassword(auth, byId("email").value.trim(), byId("password").value);
byId("auth-status").textContent = "";
} catch (err) {
byId("auth-status").textContent = authMsg(err);
}
});
byId("register-btn").addEventListener("click", async () => {
const mail = byId("email").value.trim();
const pass = byId("password").value;
const nick = byId("reg-nickname").value.trim().slice(0, 28);
const codeName = toCodeName(byId("reg-codename").value || nick);
if (!mail || pass.length < 6) {
byId("auth-status").textContent = "Escribe correo y clave de 6+ caracteres.";
return;
}
if (!nick || !codeName) {
byId("auth-status").textContent = "Escribe tu nickname para generar tu name de código.";
return;
}
byId("auth-status").textContent = "Creando cuenta...";
try {
const res = await createUserWithEmailAndPassword(auth, mail, pass);
profile.username = nick;
profile.codename = codeName;
byId("auth-status").textContent = "";
await setDoc(doc(db, "users", res.user.uid), Object.assign({ email: res.user.email, ms: Date.now() }, profile));
paintProfileDock();
} catch (err) {
byId("auth-status").textContent = authMsg(err);
}
});
byId("logout-btn").addEventListener("click", () => signOut(auth));
byId("status-select").addEventListener("change", (e) => {
profile.status = e.target.value;
localStorage.setItem("ds-status", profile.status);
paintProfileDock();
if (me) setDoc(doc(db, "users", me.uid), { status: profile.status }, { merge: true }).catch(() => {});
});
byId("new-group-btn").addEventListener("click", async () => {
const name = (prompt("Nombre del grupo:") || "").trim();
if (!name) return;
const code = Math.random().toString(36).slice(2, 8).toUpperCase();
try {
showErr(null);
const ref = await addDoc(collection(db, "groups"), {
name: name,
code: code,
icon: "",
channels: new Array("general", "devlog"),
ownerId: me.uid,
members: new Array(me.uid),
roles: new Object(),
notes: { estilo: "", paleta: "", links: "" },
pins: new Object()
});
activeChannel = "general";
openGroup(ref.id);
notify("Grupo creado.");
} catch (err) {
showErr(err);
}
});
byId("join-group-btn").addEventListener("click", async () => {
const code = (prompt("Código del grupo:") || "").trim().toUpperCase();
if (!code) return;
try {
showErr(null);
const snap = await getDocs(query(collection(db, "groups"), where("code", "==", code)));
if (snap.empty) return notify("Código no encontrado.");
const d = snap.docs.at(0);
await updateDoc(doc(db, "groups", d.id), { members: arrayUnion(me.uid) });
activeChannel = "general";
openGroup(d.id);
notify("Te uniste al grupo.");
} catch (err) {
showErr(err);
}
});
byId("cancel-reply-btn").addEventListener("click", () => {
replyTarget = null;
byId("reply-banner").classList.add("hidden");
});
function paintServerRail() {
const list = byId("server-list");
list.innerHTML = "";
groups.forEach((g) => {
const btn = makeEl("button", {
type: "button",
cls: "rail-btn sec" + (g.id === gid ? " active" : ""),
title: g.name,
"data-tip": g.name,
onclick: () => {
activeChannel = "general";
openGroup(g.id);
}
});
const iconUrl = safeUrl(g.icon);
if (iconUrl) btn.appendChild(makeEl("img", { src: iconUrl, alt: g.name }));
else btn.textContent = String(g.name || "DS").slice(0, 2).toUpperCase();
list.appendChild(btn);
});
}
function paintChannels(active) {
const strip = byId("channel-strip");
strip.innerHTML = "";
const isOwner = !!(active && me && active.ownerId === me.uid);
const chs = (active && Array.isArray(active.channels) && active.channels.length)
? active.channels
: new Array("general");
if (chs.indexOf(activeChannel) === -1) activeChannel = chs.at(0);
unreadMap[activeChannel] = 0;
chs.forEach((ch) => {
const chip = makeEl("div", { cls: "ch-chip" });
const count = unreadMap[ch] || 0;
const label = count > 0 ? "#" + ch + " (" + count + ")" : "#" + ch;
chip.appendChild(makeEl("button", {
type: "button",
cls: "ch-pill" + (ch === activeChannel ? " active" : ""),
onclick: () => {
activeChannel = ch;
unreadMap[ch] = 0;
openGroup(gid);
}
}, label));
if (isOwner && ch !== "general") {
chip.appendChild(makeEl("button", {
type: "button",
cls: "mini sec ch-del",
title: "Quitar canal",
onclick: async () => {
if (!confirm("¿Quitar el canal #" + ch + "?")) return;
await updateDoc(doc(db, "groups", gid), { channels: arrayRemove(ch) }).catch(showErr);
if (activeChannel === ch) activeChannel = "general";
notify("Canal #" + ch + " quitado.");
}
}, "×"));
}
strip.appendChild(chip);
});
const readOnly = READONLY_CHANNELS.indexOf(activeChannel) !== -1 && !isOwner;
byId("header-context").textContent = "#" + activeChannel;
byId("readonly-badge").classList.toggle("hidden", !readOnly);
byId("chat-text").disabled = readOnly;
byId("chat-send-btn").disabled = readOnly;
byId("chat-text").placeholder = readOnly
? "Canal de solo lectura para propietarios."
: "Enter para enviar · Shift+Enter nueva línea · @codename · #canal";
}
function paintPinnedBanner(active) {
const box = byId("pinned-banner");
const pins = (active && active.pins) || new Object();
const pin = pins[activeChannel];
if (!pin || !pin.text) {
box.classList.add("hidden");
box.innerHTML = "";
return;
}
box.innerHTML = "";
box.appendChild(makeEl("span", {
style: "cursor:pointer;",
onclick: () => jumpToMessage(pin.msgId)
}, "Fijado · " + pin.author + ": " + pin.text));
const isOwner = !!(active && me && active.ownerId === me.uid);
if (isOwner) {
box.appendChild(makeEl("button", {
type: "button",
cls: "mini sec",
onclick: () => {
const upd = new Object();
upd["pins." + activeChannel] = null;
updateDoc(doc(db, "groups", gid), upd).catch(showErr);
}
}, "Quitar"));
}
box.classList.remove("hidden");
}
function dayLabel(ms) {
if (!ms) return "Sin fecha";
const d = new Date(ms);
const now = new Date();
const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
const target = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
if (target === today) return "Hoy";
if (target === today - 86400000) return "Ayer";
return d.toLocaleDateString("es-CL");
}
function jumpToMessage(msgId) {
if (!msgId) return;
const node = byId("msg-" + msgId);
if (!node) return;
node.scrollIntoView({ behavior: "smooth", block: "center" });
node.classList.add("mention");
setTimeout(() => node.classList.remove("mention"), 1200);
}
function appendRichBody(parent, text) {
const raw = String(text || "");
const fence = String.fromCharCode(96, 96, 96);
const segments = raw.split(fence);
segments.forEach((seg, idx) => {
if (idx % 2 === 1) {
const pre = makeEl("pre", { cls: "codebox" }, seg.trim());
const btn = makeEl("button", {
type: "button",
cls: "mini sec copy-btn",
onclick: async () => {
try { await navigator.clipboard.writeText(seg.trim()); } catch {}
notify("Código copiado.");
}
}, "Copiar");
pre.appendChild(btn);
parent.appendChild(pre);
return;
}
if (!seg) return;
const line = makeEl("div", { cls: "prewrap" });
seg.split(/(\s+)/).forEach((tok) => {
if (/^#[a-z0-9-_]+$/i.test(tok)) {
const chName = tok.slice(1).toLowerCase();
line.appendChild(makeEl("button", {
type: "button",
cls: "mini sec ch-link",
onclick: () => {
activeChannel = chName;
openGroup(gid);
}
}, tok));
} else {
line.appendChild(document.createTextNode(tok));
}
const u = safeUrl(tok);
if (u && isImageUrl(u)) {
const img = makeEl("img", { cls: "cover", src: u, alt: "Imagen", style: "max-width:320px;margin-top:6px;cursor:pointer;" });
img.addEventListener("click", () => window.open(u, "_blank", "noopener,noreferrer"));
parent.appendChild(img);
}
});
parent.appendChild(line);
});
}
function renderChat() {
const box = byId("chat-list");
const wasNearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 90;
box.innerHTML = "";
const active = groups.find((x) => x.id === gid);
const isOwner = !!(active && me && active.ownerId === me.uid);
const needle = byId("chat-search") ? byId("chat-search").value.trim().toLowerCase() : "";
const rows = chatRows.filter((m) => {
if ((m.channel || "general") !== activeChannel) return false;
if (!needle) return true;
return String(m.text || "").toLowerCase().indexOf(needle) !== -1 ||
String(m.author || "").toLowerCase().indexOf(needle) !== -1;
});
if (!rows.length) {
box.appendChild(makeEl("small", null, "Sin mensajes en #" + activeChannel + " todavía. Escribe el primero abajo."));
return;
}
const myTag = profile.codename ? "@" + profile.codename.toLowerCase() : "";
let prevDay = "";
let prevAuthorId = "";
let prevMs = 0;
rows.forEach((m) => {
const dLabel = dayLabel(m.ms);
if (dLabel !== prevDay) {
prevDay = dLabel;
prevAuthorId = "";
box.appendChild(makeEl("div", { cls: "day-sep" }, dLabel));
}
const grouped = prevAuthorId && m.authorId === prevAuthorId && Math.abs((m.ms || 0) - prevMs) < 300000 && !m.replyTo;
prevAuthorId = m.authorId || "";
prevMs = m.ms || 0;
const isMention = !!(myTag && String(m.text || "").toLowerCase().indexOf(myTag) !== -1);
const item = makeEl("div", {
id: "msg-" + m.id,
cls: "item msg-item" + (isMention ? " mention" : "") + (grouped ? " grouped" : "")
});
const row = makeEl("div", { cls: "msg-row" });
if (!grouped) {
row.appendChild(makeEl("img", { cls: "avatar-sm", src: safeUrl(m.avatar) || DEFAULT_AVATAR, alt: "Avatar" }));
} else {
row.appendChild(makeEl("div", { cls: "avatar-spacer" }));
}
const body = makeEl("div", { cls: "msg-body" });
const top = makeEl("div", { cls: "cluster spread" });
if (!grouped) {
const timeStr = m.ms ? new Date(m.ms).toLocaleTimeString(new Array(), { hour: "2-digit", minute: "2-digit" }) : "";
const labelParts = new Array(m.author || "Dev");
if (m.status) labelParts.push(m.status);
if (timeStr) labelParts.push(timeStr);
if (m.edited) labelParts.push("editado");
top.appendChild(makeEl("small", null, labelParts.join(" · ")));
} else {
top.appendChild(makeEl("span"));
}
const controls = makeEl("div", { cls: "cluster hover-actions" });
controls.appendChild(makeEl("button", {
type: "button",
cls: "mini sec",
onclick: () => {
replyTarget = { msgId: m.id, author: m.author || "Dev", text: String(m.text || "").slice(0, 70) };
byId("reply-text").textContent = "Respondiendo a " + replyTarget.author + ": " + replyTarget.text;
byId("reply-banner").classList.remove("hidden");
byId("chat-text").focus();
}
}, "Responder"));
controls.appendChild(makeEl("button", {
type: "button",
cls: "mini sec",
onclick: async () => {
try {
await addDoc(collection(db, "groups", gid, "tasks"), {
title: String(m.text || "").slice(0, 90),
col: "todo",
ms: Date.now()
});
notify("Enviado a Tareas.");
} catch (err) { showErr(err); }
}
}, "A tarea"));
controls.appendChild(makeEl("button", {
type: "button",
cls: "mini sec",
onclick: () => {
const picked = EXTRA_EMOJIS.at(Math.floor(Math.random() * EXTRA_EMOJIS.length));
const rx = m.rx || new Object();
const upd = new Object();
upd["rx." + picked] = (rx[picked] || 0) + 1;
updateDoc(doc(db, "groups", gid, "chat", m.id), upd).catch(showErr);
}
}, "+"));
if (isOwner) {
controls.appendChild(makeEl("button", {
type: "button",
cls: "mini sec",
onclick: () => {
const upd = new Object();
upd["pins." + activeChannel] = { msgId: m.id, author: m.author || "Dev", text: String(m.text || "").slice(0, 120) };
updateDoc(doc(db, "groups", gid), upd).catch(showErr);
notify("Mensaje fijado.");
}
}, "Fijar"));
}
if (me && m.authorId === me.uid && !m.poll) {
controls.appendChild(makeEl("button", {
type: "button",
cls: "mini sec",
onclick: () => {
const nextTxt = prompt("Editar mensaje:", m.text || "");
if (nextTxt === null) return;
const trimmed = nextTxt.trim();
if (!trimmed) return;
updateDoc(doc(db, "groups", gid, "chat", m.id), { text: trimmed, edited: true }).catch(showErr);
notify("Mensaje editado.");
}
}, "Editar"));
}
if (me && (m.authorId === me.uid || isOwner)) {
controls.appendChild(makeEl("button", {
type: "button",
cls: "mini sec",
onclick: () => {
if (!confirm("¿Borrar este mensaje?")) return;
deleteDoc(doc(db, "groups", gid, "chat", m.id)).catch(showErr);
}
}, "Borrar"));
}
top.appendChild(controls);
body.appendChild(top);
if (m.replyTo) {
body.appendChild(makeEl("div", {
cls: "reply-quote",
style: "cursor:pointer;",
onclick: () => jumpToMessage(m.replyTo.msgId)
}, m.replyTo.author + ": " + m.replyTo.text));
}
if (m.poll && Array.isArray(m.poll.options)) {
body.appendChild(makeEl("strong", null, m.poll.question));
const total = m.poll.options.reduce((acc, o) => acc + (o.votes || 0), 0);
m.poll.options.forEach((opt, idx) => {
const pct = total ? Math.round(((opt.votes || 0) / total) * 100) : 0;
const btn = makeEl("button", {
type: "button",
cls: "mini sec",
style: "text-align:left;",
onclick: () => {
const nextOpts = m.poll.options.map((x, i) =>
i === idx ? { label: x.label, votes: (x.votes || 0) + 1 } : x
);
updateDoc(doc(db, "groups", gid, "chat", m.id), {
poll: { question: m.poll.question, options: nextOpts }
}).catch(showErr);
}
}, opt.label + " · " + (opt.votes || 0) + " (" + pct + "%)");
body.appendChild(btn);
});
} else {
appendRichBody(body, m.text || "");
}
const rx = m.rx || new Object();
const rxRow = makeEl("div", { cls: "cluster" });
const baseKeys = new Array("👍", "🔥", "✅");
Object.keys(rx).forEach((k) => {
if (k === "up" || k === "fire" || k === "ok") return;
if (baseKeys.indexOf(k) === -1 && rx[k] > 0) baseKeys.push(k);
});
baseKeys.forEach((emoji) => {
const legacyKey = emoji === "👍" ? "up" : (emoji === "🔥" ? "fire" : (emoji === "✅" ? "ok" : emoji));
const count = rx[emoji] || rx[legacyKey] || 0;
rxRow.appendChild(makeEl("button", {
type: "button",
cls: "mini sec",
onclick: () => {
const upd = new Object();
upd["rx." + emoji] = count + 1;
updateDoc(doc(db, "groups", gid, "chat", m.id), upd).catch(showErr);
}
}, emoji + " " + count));
});
body.appendChild(rxRow);
row.appendChild(body);
item.appendChild(row);
box.appendChild(item);
});
if (wasNearBottom) {
box.scrollTop = box.scrollHeight;
if (byId("scroll-down-btn")) byId("scroll-down-btn").classList.add("hidden");
} else if (byId("scroll-down-btn")) {
byId("scroll-down-btn").classList.remove("hidden");
}
}
if (byId("chat-search")) byId("chat-search").addEventListener("input", renderChat);
if (byId("scroll-down-btn")) {
byId("scroll-down-btn").addEventListener("click", () => {
const box = byId("chat-list");
box.scrollTop = box.scrollHeight;
byId("scroll-down-btn").classList.add("hidden");
});
}
if (byId("poll-btn")) {
byId("poll-btn").addEventListener("click", async () => {
if (!needGroup()) return;
const q = (prompt("Pregunta de la encuesta:") || "").trim();
if (!q) return;
const rawOpts = (prompt("Opciones separadas por coma:", "Sí, No, Ajustar") || "")
.split(",")
.map((s) => s.trim())
.filter(Boolean)
.slice(0, 5);
if (rawOpts.length < 2) return notify("Escribe al menos 2 opciones.");
await addDoc(collection(db, "groups", gid, "chat"), {
channel: activeChannel,
text: q,
poll: { question: q, options: rawOpts.map((label) => ({ label: label, votes: 0 })) },
author: displayName(),
authorId: me.uid,
avatar: safeUrl(profile.avatar),
rx: new Object(),
ms: Date.now()
}).catch(showErr);
playTone(620);
});
}
let typingTimer = null;
byId("chat-text").addEventListener("input", () => {
const area = byId("chat-text");
area.style.height = "auto";
area.style.height = Math.min(area.scrollHeight, 150) + "px";
if (!gid || !me) return;
const upd = new Object();
upd["typing." + me.uid] = { name: displayName(), ch: activeChannel, until: Date.now() + 4000 };
updateDoc(doc(db, "groups", gid), upd).catch(() => {});
clearTimeout(typingTimer);
typingTimer = setTimeout(() => {
const clr = new Object();
clr["typing." + me.uid] = null;
updateDoc(doc(db, "groups", gid), clr).catch(() => {});
}, 3500);
});
byId("chat-text").addEventListener("keydown", (e) => {
if (e.key === "Enter" && !e.shiftKey) {
e.preventDefault();
byId("chat-form").requestSubmit();
}
});
function renderTasks() {
new Array("todo", "doing", "done").forEach((c) => { byId("col-" + c).innerHTML = ""; });
const needle = byId("task-search").value.trim().toLowerCase();
let done = 0;
taskRows.forEach((t) => {
if (t.col === "done") done += 1;
if (needle && String(t.title || "").toLowerCase().indexOf(needle) === -1) return;
const item = makeEl("div", { cls: "item" });
item.appendChild(makeEl("div", null, t.title));
const acts = makeEl("div", { cls: "cluster" });
new Array(
new Array("todo", "Por hacer"),
new Array("doing", "Haciendo"),
new Array("done", "Listo")
).forEach((pair) => {
const colKey = pair.at(0);
const colLabel = pair.at(1);
if (t.col !== colKey) {
acts.appendChild(makeEl("button", {
type: "button",
cls: "mini sec",
onclick: () => updateDoc(doc(db, "groups", gid, "tasks", t.id), { col: colKey }).catch(showErr)
}, colLabel));
}
});
item.appendChild(acts);
(byId("col-" + t.col) || byId("col-todo")).appendChild(item);
});
const pct = taskRows.length ? Math.round((done / taskRows.length) * 100) : 0;
byId("milestone-bar").style.width = pct + "%";
byId("milestone-stats").textContent = done + " / " + taskRows.length + " tareas listas (" + pct + "%)";
}
byId("task-search").addEventListener("input", renderTasks);
function renderBugs() {
const list = byId("bug-list");
list.innerHTML = "";
const mode = byId("bug-filter").value;
const filtered = bugRows.filter((b) => {
if (mode === "open") return !b.fixed;
if (mode === "fixed") return !!b.fixed;
return true;
});
if (!filtered.length) list.appendChild(makeEl("small", null, "Sin bugs para este filtro."));
filtered.forEach((b) => {
const card = makeEl("div", { cls: "card" });
const head = makeEl("div", { cls: "cluster spread" });
head.appendChild(makeEl("strong", null, b.what));
const badges = makeEl("div", { cls: "cluster" });
badges.appendChild(makeEl("span", {
cls: "badge" + (b.sev === "Alta" ? " bad" : (b.sev === "Media" ? " warn" : ""))
}, b.sev));
badges.appendChild(makeEl("span", {
cls: "badge" + (b.fixed ? " ok" : "")
}, b.fixed ? "Arreglado" : "Abierto"));
head.appendChild(badges);
card.appendChild(head);
card.appendChild(makeEl("div", { cls: "prewrap" }, b.steps));
card.appendChild(makeEl("button", {
type: "button",
cls: "mini sec fit",
onclick: () => updateDoc(doc(db, "groups", gid, "bugs", b.id), { fixed: !b.fixed }).catch(showErr)
}, b.fixed ? "Reabrir" : "Marcar arreglado"));
list.appendChild(card);
});
}
byId("bug-filter").addEventListener("change", renderBugs);
function stopGroupListeners() {
unsubsGroup.forEach((fn) => fn());
unsubsGroup = new Array();
}
function clearGroupViews() {
chatRows = new Array();
renderChat();
byId("pinned-banner").classList.add("hidden");
byId("adv-grid").innerHTML = "";
taskRows = new Array();
bugRows = new Array();
renderTasks();
renderBugs();
byId("ver-list").innerHTML = "";
byId("asset-list").innerHTML = "";
byId("note-editor").value = "";
}
function needGroup() {
if (!gid) {
notify("Primero crea un grupo (+ Grupo) o únete con un código.");
return false;
}
return true;
}
function makeAdvanceCard(a, interactive) {
const card = makeEl("article", { cls: "card" });
const top = makeEl("div", { cls: "cluster spread" });
top.appendChild(makeEl("strong", null, a.title));
const rightMeta = makeEl("div", { cls: "cluster" });
rightMeta.appendChild(makeEl("span", {
cls: "badge" + (a.state === "Listo" ? " ok" : (a.state === "En pruebas" ? " warn" : ""))
}, a.state || "Prototipo"));
if (interactive && gid && me && a.authorId === me.uid) {
rightMeta.appendChild(makeEl("button", {
type: "button",
cls: "mini sec",
onclick: async () => {
if (!confirm("¿Borrar este avance?")) return;
await deleteDoc(doc(db, "groups", gid, "advances", a.id)).catch(showErr);
await deleteDoc(doc(db, "portfolio", a.id)).catch(() => {});
notify("Avance borrado.");
}
}, "Borrar"));
}
top.appendChild(rightMeta);
card.appendChild(top);
card.appendChild(makeEl("small", null, a.author || ""));
const beforeUrl = safeUrl(a.before);
const afterUrl = safeUrl(a.after);
if (beforeUrl && afterUrl) {
const wrap = makeEl("div", { cls: "compare-box" });
const cmp = makeEl("div", { cls: "compare" });
cmp.appendChild(makeEl("img", { src: beforeUrl, alt: "Antes" }));
const afterWrap = makeEl("div", { cls: "after-wrap" });
afterWrap.appendChild(makeEl("img", { src: afterUrl, alt: "Después" }));
cmp.appendChild(afterWrap);
const slider = makeEl("input", {
type: "range",
min: "0",
max: "100",
value: "50",
cls: "compare-slider",
oninput: (e) => { afterWrap.style.width = e.target.value + "%"; }
});
wrap.appendChild(cmp);
wrap.appendChild(slider);
wrap.appendChild(makeEl("small", null, "Desliza para comparar Antes / Después"));
card.appendChild(wrap);
} else if (afterUrl) {
card.appendChild(makeEl("img", { cls: "cover", src: afterUrl, alt: a.title }));
}
if (a.text) card.appendChild(makeEl("div", { cls: "prewrap" }, a.text));
if (interactive && gid) {
const rx = a.reactions || { aprobado: 0, ajustar: 0, idea: 0 };
const rxRow = makeEl("div", { cls: "cluster" });
new Array(
new Array("aprobado", "Aprobado"),
new Array("ajustar", "Ajustar"),
new Array("idea", "Buena idea")
).forEach((pair) => {
const key = pair.at(0);
const label = pair.at(1);
rxRow.appendChild(makeEl("button", {
type: "button",
cls: "mini sec",
onclick: () => {
const upd = new Object();
upd["reactions." + key] = (rx[key] || 0) + 1;
updateDoc(doc(db, "groups", gid, "advances", a.id), upd).catch(showErr);
if (a.isPublic) updateDoc(doc(db, "portfolio", a.id), upd).catch(() => {});
}
}, label + " (" + (rx[key] || 0) + ")"));
});
card.appendChild(rxRow);
const cList = makeEl("div", { cls: "stack-sm" });
(a.comments || new Array()).forEach((c) => {
cList.appendChild(makeEl("small", null, c.author + ": " + c.text));
});
card.appendChild(cList);
const cInput = makeEl("input", { type: "text", placeholder: "Comentar...", cls: "grow" });
const cForm = makeEl("form", {
cls: "cluster",
onsubmit: async (e) => {
e.preventDefault();
const txt = cInput.value.trim();
if (!txt) return;
cInput.value = "";
await updateDoc(doc(db, "groups", gid, "advances", a.id), {
comments: arrayUnion({ author: displayName(), text: txt })
}).catch(showErr);
}
});
cForm.appendChild(cInput);
cForm.appendChild(makeEl("button", { type: "submit", cls: "mini" }, "Enviar"));
card.appendChild(cForm);
}
return card;
}
function paintTyping(active) {
const line = byId("typing-line");
if (!line) return;
const map = (active && active.typing) || new Object();
const now = Date.now();
const names = new Array();
Object.keys(map).forEach((uid) => {
if (me && uid === me.uid) return;
const entry = map[uid];
if (entry && entry.ch === activeChannel && entry.until > now) {
names.push(entry.name);
}
});
if (!names.length) {
line.classList.add("hidden");
line.textContent = "";
} else {
line.textContent = names.join(", ") + " está escribiendo...";
line.classList.remove("hidden");
}
}
function openGroup(nextId) {
gid = nextId || null;
stopGroupListeners();
paintServerRail();
const active = groups.find((x) => x.id === gid);
const isOwner = !!(active && me && active.ownerId === me.uid);
byId("active-group-title").textContent = active ? active.name : "Sin grupo";
byId("group-code-pill").textContent = active ? "Código: " + active.code : "Sin código";
byId("owner-badge").classList.toggle("hidden", !isOwner);
byId("group-settings-btn").classList.toggle("hidden", !isOwner);
byId("add-channel-btn").classList.toggle("hidden", !isOwner);
if (!isOwner) byId("group-settings-drawer").classList.add("hidden");
paintChannels(active);
paintPinnedBanner(active);
paintTyping(active);
notesObj = (active && active.notes) || { estilo: "", paleta: "", links: "" };
byId("note-editor").value = notesObj[noteKey] || "";
if (!gid) {
clearGroupViews();
return;
}
lastChatCount = 0;
unsubsGroup.push(onSnapshot(collection(db, "groups", gid, "chat"), (snap) => {
const nextRows = snap.docs
.map((d) => Object.assign({ id: d.id }, d.data()))
.sort((a, b) => (a.ms || 0) - (b.ms || 0));
if (lastChatCount > 0 && nextRows.length > lastChatCount) {
const newest = nextRows.at(nextRows.length - 1);
const ch = newest.channel || "general";
if (ch !== activeChannel) {
unreadMap[ch] = (unreadMap[ch] || 0) + 1;
paintChannels(groups.find((x) => x.id === gid));
}
if (me && newest.authorId !== me.uid) playTone(480);
}
lastChatCount = nextRows.length;
chatRows = nextRows;
renderChat();
}, showErr));
unsubsGroup.push(onSnapshot(collection(db, "groups", gid, "advances"), (snap) => {
const grid = byId("adv-grid");
grid.innerHTML = "";
const rows = snap.docs
.map((d) => Object.assign({ id: d.id }, d.data()))
.sort((a, b) => (b.ms || 0) - (a.ms || 0));
if (!rows.length) grid.appendChild(makeEl("small", null, "Aún no hay avances."));
rows.forEach((a) => grid.appendChild(makeAdvanceCard(a, true)));
}, showErr));
unsubsGroup.push(onSnapshot(collection(db, "groups", gid, "tasks"), (snap) => {
taskRows = snap.docs
.map((d) => Object.assign({ id: d.id }, d.data()))
.sort((a, b) => (a.ms || 0) - (b.ms || 0));
renderTasks();
}, showErr));
unsubsGroup.push(onSnapshot(collection(db, "groups", gid, "versions"), (snap) => {
const list = byId("ver-list");
list.innerHTML = "";
const rows = snap.docs
.map((d) => Object.assign({ id: d.id }, d.data()))
.sort((a, b) => (b.ms || 0) - (a.ms || 0));
if (!rows.length) list.appendChild(makeEl("small", null, "Sin versiones todavía."));
rows.forEach((v) => {
const card = makeEl("div", { cls: "card" });
const top = makeEl("div", { cls: "cluster spread" });
top.appendChild(makeEl("strong", null, v.num + " · " + v.date));
const buildUrl = safeUrl(v.link);
if (buildUrl) top.appendChild(makeEl("a", { href: buildUrl, target: "_blank", rel: "noopener noreferrer" }, "Probar build"));
card.appendChild(top);
card.appendChild(makeEl("div", { cls: "prewrap" }, v.notes));
const ckMap = v.checks || new Object();
const ckRow = makeEl("div", { cls: "cluster" });
Object.keys(ckMap).forEach((k) => {
const entry = ckMap[k] || { label: k, state: "Pendiente" };
const label = entry.label || k;
const state = entry.state || "Pendiente";
const next = state === "Pendiente" ? "Pasó" : (state === "Pasó" ? "Falló" : "Pendiente");
const bCls = state === "Pasó" ? "badge ok" : (state === "Falló" ? "badge bad" : "badge");
const btn = makeEl("button", {
type: "button",
cls: "mini sec",
onclick: () => {
const upd = new Object();
upd["checks." + k] = { label: label, state: next };
updateDoc(doc(db, "groups", gid, "versions", v.id), upd).catch(showErr);
}
});
btn.appendChild(makeEl("span", null, label + ": "));
btn.appendChild(makeEl("span", { cls: bCls }, state));
ckRow.appendChild(btn);
});
card.appendChild(ckRow);
list.appendChild(card);
});
}, showErr));
unsubsGroup.push(onSnapshot(collection(db, "groups", gid, "bugs"), (snap) => {
bugRows = snap.docs
.map((d) => Object.assign({ id: d.id }, d.data()))
.sort((a, b) => (b.ms || 0) - (a.ms || 0));
renderBugs();
}, showErr));
unsubsGroup.push(onSnapshot(collection(db, "groups", gid, "assets"), (snap) => {
const list = byId("asset-list");
list.innerHTML = "";
const rows = snap.docs
.map((d) => Object.assign({ id: d.id }, d.data()))
.sort((a, b) => (b.ms || 0) - (a.ms || 0));
if (!rows.length) list.appendChild(makeEl("small", null, "Sin assets todavía."));
rows.forEach((as) => {
const card = makeEl("div", { cls: "card" });
card.appendChild(makeEl("strong", null, as.name));
card.appendChild(makeEl("span", { cls: "badge ok" }, as.lic));
const u = safeUrl(as.link);
if (u) card.appendChild(makeEl("a", { href: u, target: "_blank", rel: "noopener noreferrer" }, u));
list.appendChild(card);
});
}, showErr));
}
byId("chat-form").addEventListener("submit", async (e) => {
e.preventDefault();
if (!needGroup()) return;
const active = groups.find((x) => x.id === gid);
const isOwner = !!(active && me && active.ownerId === me.uid);
if (READONLY_CHANNELS.indexOf(activeChannel) !== -1 && !isOwner) {
return notify("Este canal es de solo lectura.");
}
const txt = byId("chat-text").value.trim();
if (!txt) return;
byId("chat-text").value = "";
byId("chat-text").style.height = "auto";
const shownAuthor = profile.showEmail ? displayName() + " (" + me.email + ")" : displayName();
const payload = {
channel: activeChannel,
text: txt,
author: shownAuthor,
authorId: me.uid,
avatar: safeUrl(profile.avatar),
status: profile.showStatus ? profile.status : "",
rx: new Object(),
ms: Date.now()
};
if (replyTarget) {
payload.replyTo = replyTarget;
replyTarget = null;
byId("reply-banner").classList.add("hidden");
}
try {
await addDoc(collection(db, "groups", gid, "chat"), payload);
playTone(620);
} catch (err) {
showErr(err);
}
});
byId("adv-form").addEventListener("submit", async (e) => {
e.preventDefault();
if (!needGroup()) return;
const item = {
title: byId("adv-title").value.trim(),
state: byId("adv-state").value,
after: safeUrl(byId("adv-after").value),
before: safeUrl(byId("adv-before").value),
text: byId("adv-text").value.trim(),
isPublic: byId("adv-public").checked && profile.publicPortfolio !== false,
author: displayName(),
authorId: me.uid,
reactions: { aprobado: 0, ajustar: 0, idea: 0 },
comments: new Array(),
ms: Date.now()
};
try {
const ref = await addDoc(collection(db, "groups", gid, "advances"), item);
if (item.isPublic) await setDoc(doc(db, "portfolio", ref.id), item);
byId("adv-form").reset();
byId("adv-public").checked = true;
notify("Avance publicado.");
} catch (err) {
showErr(err);
}
});
byId("task-form").addEventListener("submit", async (e) => {
e.preventDefault();
if (!needGroup()) return;
await addDoc(collection(db, "groups", gid, "tasks"), {
title: byId("task-title").value.trim(),
col: byId("task-col").value,
ms: Date.now()
}).catch(showErr);
byId("task-title").value = "";
notify("Tarea agregada.");
});
byId("ver-form").addEventListener("submit", async (e) => {
e.preventDefault();
if (!needGroup()) return;
const checks = new Object();
byId("ver-checks").value
.split(",")
.map((s) => s.trim())
.filter(Boolean)
.forEach((label, idx) => {
checks["c" + idx] = { label: label, state: "Pendiente" };
});
await addDoc(collection(db, "groups", gid, "versions"), {
num: byId("ver-num").value.trim(),
link: safeUrl(byId("ver-link").value),
notes: byId("ver-notes").value.trim(),
date: new Date().toLocaleDateString("es-CL"),
checks: checks,
ms: Date.now()
}).catch(showErr);
byId("ver-num").value = "";
byId("ver-link").value = "";
byId("ver-notes").value = "";
notify("Versión publicada.");
});
byId("bug-form").addEventListener("submit", async (e) => {
e.preventDefault();
if (!needGroup()) return;
await addDoc(collection(db, "groups", gid, "bugs"), {
what: byId("bug-what").value.trim(),
sev: byId("bug-sev").value,
steps: byId("bug-steps").value.trim(),
fixed: false,
ms: Date.now()
}).catch(showErr);
byId("bug-what").value = "";
byId("bug-steps").value = "";
notify("Bug guardado.");
});
byId("asset-form").addEventListener("submit", async (e) => {
e.preventDefault();
if (!needGroup()) return;
const link = safeUrl(byId("asset-link").value);
if (!link) return notify("Usa una URL que empiece con https o http.");
await addDoc(collection(db, "groups", gid, "assets"), {
name: byId("asset-name").value.trim(),
lic: byId("asset-lic").value,
link: link,
ms: Date.now()
}).catch(showErr);
byId("asset-form").reset();
notify("Asset agregado.");
});
document.querySelectorAll(".note-tab").forEach((btn) => {
btn.addEventListener("click", () => {
document.querySelectorAll(".note-tab").forEach((b) => b.classList.add("sec"));
btn.classList.remove("sec");
noteKey = btn.dataset.note;
byId("note-editor").value = notesObj[noteKey] || "";
});
});
byId("save-note-btn").addEventListener("click", async () => {
if (!needGroup()) return;
const upd = new Object();
upd["notes." + noteKey] = byId("note-editor").value;
await updateDoc(doc(db, "groups", gid), upd).catch(showErr);
notify("Nota guardada.");
});
byId("board-form").addEventListener("submit", async (e) => {
e.preventDefault();
await addDoc(collection(db, "board"), {
title: byId("board-title").value.trim(),
engine: byId("board-engine").value,
desc: byId("board-desc").value.trim(),
author: displayName(),
ms: Date.now()
}).catch(showErr);
byId("board-form").reset();
notify("Publicado en el tablón.");
});
document.addEventListener("keydown", (e) => {
if (e.key === "Escape") {
byId("account-drawer").classList.add("hidden");
byId("members-drawer").classList.add("hidden");
byId("group-settings-drawer").classList.add("hidden");
replyTarget = null;
byId("reply-banner").classList.add("hidden");
}
});
onAuthStateChanged(auth, async (user) => {
me = user;
stopGroupListeners();
unsubsGlobal.forEach((fn) => fn());
unsubsGlobal = new Array();
showErr(null);
byId("auth-view").classList.toggle("hidden", !!user);
byId("app-view").classList.toggle("hidden", !user);
if (!user) {
gid = null;
lastSplashUid = null;
groups = new Array();
clearGroupViews();
paintServerRail();
return;
}
const uSnap = await getDoc(doc(db, "users", user.uid)).catch(() => null);
if (uSnap && uSnap.exists()) {
profile = Object.assign(profile, uSnap.data());
}
paintTheme();
paintProfileDock();
unsubsGlobal.push(onSnapshot(
query(collection(db, "groups"), where("members", "array-contains", user.uid)),
(snap) => {
groups = snap.docs.map((d) => Object.assign({ id: d.id }, d.data()));
paintServerRail();
if (lastSplashUid !== user.uid) {
lastSplashUid = user.uid;
const imgs = groups.map((g) => g.icon).concat(new Array(profile.avatar));
runLoaderScreen("Cargando fotos y servidores...", imgs);
}
if (!gid || !groups.some((g) => g.id === gid)) {
openGroup(groups.length ? groups.at(0).id : null);
} else {
const active = groups.find((x) => x.id === gid);
byId("active-group-title").textContent = active ? active.name : "Sin grupo";
byId("group-code-pill").textContent = active ? "Código: " + active.code : "Sin código";
paintChannels(active);
paintPinnedBanner(active);
paintTyping(active);
notesObj = (active && active.notes) || { estilo: "", paleta: "", links: "" };
}
},
showErr
));
unsubsGlobal.push(onSnapshot(collection(db, "board"), (snap) => {
const box = byId("board-list");
box.innerHTML = "";
const rows = snap.docs
.map((d) => Object.assign({ id: d.id }, d.data()))
.sort((a, b) => (b.ms || 0) - (a.ms || 0));
if (!rows.length) box.appendChild(makeEl("small", null, "Sin publicaciones todavía."));
rows.forEach((b) => {
const card = makeEl("div", { cls: "card" });
card.appendChild(makeEl("strong", null, b.title));
card.appendChild(makeEl("span", { cls: "badge" }, b.engine));
card.appendChild(makeEl("div", { cls: "prewrap" }, b.desc));
card.appendChild(makeEl("small", null, "Por: " + b.author));
box.appendChild(card);
});
}, showErr));
unsubsGlobal.push(onSnapshot(collection(db, "portfolio"), (snap) => {
const grid = byId("portfolio-grid");
grid.innerHTML = "";
const rows = snap.docs
.map((d) => Object.assign({ id: d.id }, d.data()))
.sort((a, b) => (b.ms || 0) - (a.ms || 0));
if (!rows.length) grid.appendChild(makeEl("small", null, "Sin avances públicos todavía."));
rows.forEach((p) => grid.appendChild(makeAdvanceCard(p, false)));
}, showErr));
});
} catch (bootErr) {
showErr(bootErr);
}
