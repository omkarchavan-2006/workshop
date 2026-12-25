/* 1. Settings. Put your Firebase keys here; while they start with "YOUR" the site runs in demo mode. */
const firebaseConfig = { apiKey: "YOUR_API_KEY", authDomain: "YOUR_PROJECT.firebaseapp.com", projectId: "YOUR_PROJECT_ID", appId: "YOUR_APP_ID" };
const WHATSAPP = "91XXXXXXXXXX"; // shop number: country code + number, no + or spaces
const DEMO = firebaseConfig.apiKey.startsWith("YOUR");
const STAFF_CODE = "pandhare123"; // new staff must type this to create an account. Change it.
const LOW = 10, CATS = ["Pipes", "Cement & mortar", "Fittings"];

/* 2. Data layer */
let db;
if (!DEMO) {
  firebase.initializeApp(firebaseConfig);
  const auth = firebase.auth(), fs = firebase.firestore();
  db = {
    watch: (n, cb) => fs.collection(n).onSnapshot(s => cb(s.docs.map(d => ({ id: d.id, ...d.data() }))), () => toast("Could not load " + n + ". Check your Firestore rules.")),
    save: (n, o) => { const { id, ...r } = o; return id ? fs.collection(n).doc(id).set(r) : fs.collection(n).add(r); },
    del: (n, id) => fs.collection(n).doc(id).delete(),
    login: (e, p) => auth.signInWithEmailAndPassword(e, p),
    signup: (e, p) => auth.createUserWithEmailAndPassword(e, p),
    logout: () => auth.signOut(),
    onUser: cb => auth.onAuthStateChanged(cb)
  };
} else {
  const now = Date.now(), day = 864e5;
  const seed = {
    products: [["Cement, 50 kg bag", "Cement & mortar", 390, 120], ["Mortar pan, heavy", "Cement & mortar", 520, 34], ["GI pipe 1 inch, 6 m", "Pipes", 1150, 9], ["PVC pipe 2 inch, 3 m", "Pipes", 310, 40], ["PVC elbow 2 inch", "Fittings", 48, 4], ["Brass ball valve, 1 inch", "Fittings", 260, 25]]
      .map((p, i) => ({ id: "p" + i, sort: i, name: p[0], category: p[1], price: p[2], stock: p[3] })),
    jobs: [
      { id: "j4", no: 104, customer: "Rahul Traders", work: "Mortar mixer, gearbox noise", status: "progress", created: now },
      { id: "j3", no: 103, customer: "S. Deshmukh", work: "2-inch pipe threading, 12 lengths", status: "received", created: now },
      { id: "j2", no: 102, customer: "Patil Constructions", work: "Water pump, seal replacement", status: "ready", created: now - day },
      { id: "j1", no: 101, customer: "Anand Plumbing", work: "Pipe cutter sharpening", status: "delivered", created: now - 3 * day }],
    bills: [
      { id: "b2", job: 102, customer: "Patil Constructions", amount: 3200, paid: false },
      { id: "b4", job: 104, customer: "Rahul Traders", amount: 5600, paid: false },
      { id: "b1", job: 101, customer: "Anand Plumbing", amount: 650, paid: true },
      { id: "b0", job: 99, customer: "Earlier this month", amount: 17750, paid: true, old: true }]
  };
  const cbs = {}, ucbs = [];
  let u = JSON.parse(sessionStorage.getItem("pd_user") || "null");
  const get = n => JSON.parse(localStorage.getItem("pd_" + n) || "null") || seed[n];
  const put = (n, l) => { localStorage.setItem("pd_" + n, JSON.stringify(l)); (cbs[n] || []).forEach(f => f(l)); };
  const setU = x => { u = x; sessionStorage.setItem("pd_user", JSON.stringify(x)); ucbs.forEach(f => f(u)); };
  db = {
    watch: (n, cb) => { (cbs[n] = cbs[n] || []).push(cb); cb(get(n)); },
    save: async (n, o) => { const l = get(n); if (o.id) l[l.findIndex(x => x.id === o.id)] = o; else l.push({ ...o, id: "" + Date.now() + Math.random() }); put(n, l); },
    del: async (n, id) => put(n, get(n).filter(x => x.id !== id)),
    login: async e => setU({ email: e }),
    signup: async e => setU({ email: e }),
    logout: async () => setU(null),
    onUser: cb => { ucbs.push(cb); cb(u); }
  };
}

/* 3. Helpers and state */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rs = n => "₹ " + Number(n).toLocaleString("en-IN");
const wa = (t, to = WHATSAPP) => `https://wa.me/${to}?text=${encodeURIComponent(t)}`;
let tt; const toast = m => { const t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("show"), 2200); };

const data = { products: [], jobs: [], bills: [] };
let user = null, route = "home", jf = "all", pf = "", staffStarted = false, lm = "in";
const STAFF = ["jobs", "sproducts", "bills"];
const R = {
  home: ["Pandhare", "Mortar & Pipeline Workshop"],
  services: ["Services", "Leave it with us, we call you with a quote"],
  products: ["Products", "Prices shown here, pay at the counter"],
  jobs: ["Service jobs", "Tap a job to update its status"],
  sproducts: ["Products", "Prices and stock for the public catalogue"],
  bills: ["Bills", "Send a bill to the customer on WhatsApp"],
  login: ["Staff login", "Log in to manage jobs, products and bills"]
};
const SV = [["Mortar mixer repair", "Gearbox, motor and drum repairs for site mixers. Quote after inspection."], ["Pump servicing", "Seal replacement, bearing checks and testing. Quote after inspection."], ["Pipe cutting and threading", "Cut to length and threaded while you wait, for small orders. Quote after inspection."], ["Tool sharpening", "Pipe cutters, chisels and blades. Quote after inspection."]];
const ST = { received: ["Received", "Start work", "progress"], progress: ["In progress", "Mark ready", "ready"], ready: ["Ready for pickup", "Mark delivered", "delivered"] };
const cats = () => [...CATS, ...new Set(data.products.map(p => p.category).filter(c => !CATS.includes(c)))];
const stock = n => n <= 0 ? "Out of stock" : n <= LOW ? "Low stock" : "In stock";
const chips = (items, cur, k) => `<div class="chips">${items.map(([v, l]) => `<button class="pill${v === cur ? " on" : ""}" data-a="f${k}" data-v="${esc(v)}">${esc(l)}</button>`).join("")}</div>`;
const dayLabel = ts => { const d = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(ts).setHours(0, 0, 0, 0)) / 864e5); return d <= 0 ? "Today" : d === 1 ? "Yesterday" : new Date(ts).toLocaleDateString("en-IN", { day: "numeric", month: "short" }); };

/* 4. Views */
const V = {
  home: () => `<h2 class="hero">Pipes, mortar and machine repair under one roof.</h2>
    <p class="lead">Buy materials at the counter, or leave your equipment with us for servicing.</p>
    <div class="row"><a class="btn" href="#/products">See products</a><a class="btn o" href="#/services">Our services</a></div>
    <div class="two">
      <section class="card"><h3>How servicing works</h3><ol>
        <li>Drop off your equipment at the workshop.</li><li>We inspect it and send you a quote on WhatsApp.</li>
        <li>We repair it and message you when it is ready.</li><li>Collect it and pay at the counter.</li><li>on the location service available.</li></ol></section>
      <section class="card"><h3>Visit us</h3><p class="m">Alandi</p><p class="m">Mon to Sat, 9 am to 7 pm</p>
        <a class="wa" target="_blank" rel="noopener" href="${wa("Hi Pandhare")}">Chat on WhatsApp</a></section>
    </div>`,
  services: () => `<div class="g s4">${SV.map(([t, d]) => `<article class="card"><h3>${t}</h3><p class="m">${d}</p><a class="wa" target="_blank" rel="noopener" href="${wa("Hi Pandhare, I would like a quote for: " + t)}">Ask on WhatsApp</a></article>`).join("")}</div>`,
  products: () => chips([["", "All"], ...cats().map(c => [c, c])], pf, "p") + `<div class="g s6">${data.products.filter(p => !pf || p.category === pf).map(p => `
    <article class="card pc"><h3>${esc(p.name)}</h3><div class="price">${rs(p.price)}</div><div class="stk${p.stock <= LOW ? " low" : ""}">${stock(p.stock)}</div>
    <a class="wa f" target="_blank" rel="noopener" href="${wa("Hi Pandhare, is this available: " + p.name)}">Ask on WhatsApp</a></article>`).join("") || '<p class="card m">No products yet.</p>'}</div>`,
  jobs: () => chips([["all", "All"], ["received", "Received"], ["progress", "In progress"], ["ready", "Ready"]], jf, "j") +
    `<div class="jobs">${data.jobs.filter(j => j.status !== "delivered" && (jf === "all" || j.status === jf)).map(j => `
    <article class="job ${j.status}"><i class="rad"></i><div class="jm">JOB ${j.no} · ${dayLabel(j.created)}</div><h3>${esc(j.customer)}</h3><p class="m">${esc(j.work)}</p>
    <div class="jb"><span class="st">${ST[j.status][0]}</span><button class="bt" data-a="adv" data-id="${j.id}">${ST[j.status][1]}</button></div></article>`).join("") || '<p class="card m">No jobs here. Tap + New job to add one.</p>'}</div>
    <button class="fab" data-a="nj">+ New job</button>`,
  sproducts: () => `<div class="col"><div class="card list">${data.products.map(p => `
    <button class="li" data-a="ep" data-id="${p.id}"><div><h3>${esc(p.name)}</h3><small class="${p.stock <= LOW ? "low" : ""}">Stock ${p.stock}${p.stock <= LOW ? " · low, reorder soon" : ""}</small></div><span class="amt">${rs(p.price)}</span></button>`).join("") || '<p class="m li">No products yet.</p>'}</div>
    <button class="add" data-a="ap">+ Add product</button></div>`,
  bills: () => {
    const sum = f => data.bills.filter(f).reduce((a, b) => a + Number(b.amount), 0);
    const list = data.bills.filter(b => !b.old).sort((a, b) => a.paid - b.paid || a.job - b.job);
    return `<div class="col"><div class="stats"><div class="card"><span class="m">Unpaid</span><b>${rs(sum(b => !b.paid))}</b></div><div class="card"><span class="m">Paid this month</span><b>${rs(sum(b => b.paid))}</b></div></div>
    <div class="card list">${list.map(b => `<div class="li" ${b.paid ? "" : `data-a="paid" data-id="${b.id}"`}><div><h3>${esc(b.customer)}</h3><small>Job ${b.job} · ${b.paid ? "Paid" : "Unpaid"}</small></div>
      <div class="amt">${rs(b.amount)}${b.paid ? "" : `<br><a class="wa" target="_blank" rel="noopener" href="${wa(`Hello ${b.customer}, your bill for Job ${b.job} at Pandhare is ${rs(b.amount)}. Thank you.`, "")}">Send on WhatsApp</a>`}</div></div>`).join("") || '<p class="m li">No bills yet.</p>'}</div></div>`;
  },
  login: () => lm === "up"
    ? `<form id="lf" class="card lf"><h3>Create staff account</h3><label>Email<input id="le" type="email" required autocomplete="username"></label>
    <label>Password (6 or more characters)<input id="lp" type="password" minlength="6" required autocomplete="new-password"></label>
    <label>Confirm password<input id="lp2" type="password" minlength="6" required autocomplete="new-password"></label>
    <label>Staff code<input id="lc" type="password" required></label><p id="lerr" class="err" role="alert"></p>
    <div class="row"><button class="btn">Create account</button><button type="button" class="link" data-a="lm">I already have an account</button></div></form>`
    : `<form id="lf" class="card lf"><h3>Staff login</h3><label>Email<input id="le" type="email" required autocomplete="username"></label>
    <label>Password<input id="lp" type="password" required autocomplete="current-password"></label><p id="lerr" class="err" role="alert"></p>
    <div class="row"><button class="btn">Log in</button><button type="button" class="link" data-a="lm">Create staff account</button></div></form>`
};

function draw() {
  const staff = STAFF.includes(route), act = staff || route === "login" ? "staff" : route;
  $("title").textContent = R[route][0]; $("sub").textContent = R[route][1];
  if (route === "login" && lm === "up") { $("title").textContent = "Create account"; $("sub").textContent = "For Pandhare staff only"; }
  document.title = route === "home" ? "Pandhare" : R[route][0] + " · Pandhare";
  document.querySelectorAll("#pills a").forEach(a => a.classList.toggle("on", a.dataset.r === act));
  $("logout").hidden = !user; $("tabs").hidden = !staff;
  document.querySelectorAll("#tabs a").forEach(a => a.classList.toggle("on", a.dataset.r === route));
  $("app").innerHTML = V[route]();
}

function go() {
  const h = location.hash.replace(/^#\/?/, "") || "home";
  let r = { staff: "jobs", "staff/products": "sproducts", "staff/bills": "bills" }[h] || h;
  if (!R[r]) r = "home";
  if (STAFF.includes(r) && !user) r = "login"; else if (r === "login" && user) r = "jobs";
  if (r !== "login") lm = "in";
  route = r; draw(); scrollTo(0, 0);
}

/* 5. Dialog form */
function ask(title, fields, onSave, onDel) {
  const d = $("dlg");
  d.innerHTML = `<form><h3>${title}</h3>${fields.map(f => `<label>${f.l}<input name="${f.n}" type="${f.t || "text"}" value="${esc(f.v)}" ${f.r ? "required" : ""} ${f.t === "number" ? 'min="0" step="any"' : ""} ${f.list ? 'list="cl"' : ""}></label>`).join("")}
    <datalist id="cl">${cats().map(c => `<option value="${esc(c)}">`).join("")}</datalist>
    <div class="row"><button class="btn">Save</button><button type="button" class="btn o" data-x>Cancel</button>${onDel ? '<button type="button" class="btn o red" data-d>Delete</button>' : ""}</div></form>`;
  d.showModal();
  d.querySelector("form").onsubmit = e => { e.preventDefault(); const o = Object.fromEntries(new FormData(e.target)); d.close(); onSave(o); };
  d.querySelector("[data-x]").onclick = () => d.close();
  if (onDel) d.querySelector("[data-d]").onclick = () => { d.close(); onDel(); };
}
const fail = () => toast("Could not save. Check that you are logged in.");

function editP(p) {
  ask(p ? "Edit product" : "Add product",
    [{ n: "name", l: "Name", v: p?.name, r: 1 }, { n: "category", l: "Category", v: p?.category, r: 1, list: 1 }, { n: "price", l: "Price (₹)", v: p?.price, t: "number", r: 1 }, { n: "stock", l: "Stock", v: p?.stock, t: "number", r: 1 }],
    o => db.save("products", { ...(p || { sort: Date.now() }), name: o.name.trim(), category: o.category.trim(), price: +o.price, stock: +o.stock }).then(() => toast("Saved")).catch(fail),
    p && (() => confirm("Delete this product?") && db.del("products", p.id).then(() => toast("Deleted")).catch(fail)));
}

/* 6. Actions */
const A = {
  lm: () => { lm = lm === "in" ? "up" : "in"; draw(); },
  fp: t => { pf = t.dataset.v; draw(); },
  fj: t => { jf = t.dataset.v; draw(); },
  adv: t => { const j = data.jobs.find(x => x.id === t.dataset.id); db.save("jobs", { ...j, status: ST[j.status][2] }).catch(fail); },
  ap: () => editP(),
  ep: t => editP(data.products.find(x => x.id === t.dataset.id)),
  paid: t => { const b = data.bills.find(x => x.id === t.dataset.id); if (confirm("Mark this bill as paid?")) db.save("bills", { ...b, paid: true }).catch(fail); },
  nj: () => ask("New job", [{ n: "customer", l: "Customer", r: 1 }, { n: "work", l: "Work to do", r: 1 }, { n: "amount", l: "Bill amount (₹), optional", t: "number" }], async o => {
    const no = Math.max(100, ...data.jobs.map(j => j.no)) + 1;
    try {
      await db.save("jobs", { no, customer: o.customer.trim(), work: o.work.trim(), status: "received", created: Date.now() });
      if (+o.amount > 0) await db.save("bills", { job: no, customer: o.customer.trim(), amount: +o.amount, paid: false });
      toast("Job added");
    } catch (e) { fail(); }
  })
};

document.addEventListener("click", e => {
  if (e.target.closest("a")) return;
  const t = e.target.closest("[data-a]");
  if (t && A[t.dataset.a]) A[t.dataset.a](t);
});
document.addEventListener("submit", async e => {
  if (e.target.id !== "lf") return;
  e.preventDefault();
  const er = $("lerr"), em = $("le").value.trim(), pw = $("lp").value;
  er.textContent = "";
  try {
    if (lm === "up") {
      if (pw !== $("lp2").value) { er.textContent = "Passwords do not match. Type the same password twice."; return; }
      if ($("lc").value !== STAFF_CODE) { er.textContent = "Staff code is wrong. Ask the owner for the code."; return; }
      await db.signup(em, pw); toast("Account created");
    } else await db.login(em, pw);
  } catch (err) {
    er.textContent = lm === "up"
      ? ({ "auth/email-already-in-use": "This email already has an account. Log in instead.", "auth/weak-password": "Password must be at least 6 characters." }[err.code] || "Could not create the account. Check the email and try again.")
      : "Email or password is wrong. Check them and try again.";
  }
});
$("logout").onclick = async () => { await db.logout(); toast("Logged out"); location.hash = "#/home"; };
addEventListener("hashchange", go);

/* 7. Start */
const upd = (k, sorter) => l => { data[k] = l.sort(sorter); if (route !== "login") draw(); };
db.watch("products", upd("products", (a, b) => a.sort - b.sort));
db.onUser(u => {
  user = u;
  if (u && !staffStarted) {
    staffStarted = true;
    db.watch("jobs", upd("jobs", (a, b) => b.no - a.no));
    db.watch("bills", upd("bills", () => 0));
  }
  go();
});
if (DEMO) setTimeout(() => toast("Demo mode: data stays in this browser. Add Firebase keys to go live."), 600);

/* 8. Stars */
(function () {
  const c = $("stars"), x = c.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let w, h, s = [];
  const build = () => {
    w = c.width = innerWidth; h = c.height = innerHeight;
    s = Array.from({ length: Math.round(w * h / 7000) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.1 + .3, p: Math.random() * 6.3, v: Math.random() * .002 + .0006 }));
  };
  const draw = t => {
    x.clearRect(0, 0, w, h);
    for (const a of s) {
      x.globalAlpha = Math.max(.08, still ? .6 : .45 + .55 * Math.sin(t * a.v + a.p)) * (1 - a.y / h * .75);
      x.fillStyle = "#fff"; x.beginPath(); x.arc(a.x, a.y, a.r, 0, 6.283); x.fill();
    }
    if (!still) requestAnimationFrame(draw);
  };
  build(); addEventListener("resize", () => { build(); if (still) draw(0); }); requestAnimationFrame(draw);
})();
