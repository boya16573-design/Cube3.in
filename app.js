"use strict";
const CFG = window.CARE_CONFIG || {};
const LIVE = !!(CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase);
const sb = LIVE ? window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey) : null;
const CATS = ["Cancer","Heart","Kidney","Liver","Accident","Child health","Surgery","Other"];
const CURS = ["INR","USD","EUR","GBP","AED","CAD","AUD","SGD","NGN","KES","BDT","PKR"];
let user = null, isAdmin = false, renderId = 0;

// Languages. English text is the key; anything missing falls back to English.
// Long legal pages stay in English. Have a native speaker review these translations.
const LANGS = {en:"English", hi:"हिन्दी", te:"తెలుగు", ...(window.EXTRA_LANGS || {})};
let LANG = "en";
try { LANG = localStorage.careLang || "en"; } catch { /* storage unavailable */ }
if (!LANGS[LANG]) LANG = "en";
const T = {
  ...(window.EXTRA_T || {}),
  hi: {
    "Campaigns":"अभियान","Safety":"सुरक्षा","My campaigns":"मेरे अभियान","Review":"समीक्षा","Log in":"लॉग इन","Account":"खाता",
    "Start a campaign":"अभियान शुरू करें",
    "Help someone get the treatment they need":"किसी को ज़रूरी इलाज दिलाने में मदद करें",
    "Families share their medical needs, we check the documents, and people anywhere in the world can help.":"परिवार अपनी चिकित्सा ज़रूरतें साझा करते हैं, हम दस्तावेज़ जाँचते हैं, और दुनिया भर के लोग मदद कर सकते हैं।",
    "How we check campaigns":"हम अभियानों की जाँच कैसे करते हैं","Search name, hospital or country":"नाम, अस्पताल या देश खोजें",
    "All categories":"सभी श्रेणियाँ","No campaigns match your search.":"आपकी खोज से कोई अभियान नहीं मिला।",
    "No campaigns yet. Yours can be the first.":"अभी कोई अभियान नहीं है। पहला आपका हो सकता है।",
    "Their story":"उनकी कहानी","Messages":"संदेश","Updates from the family":"परिवार की ओर से अपडेट","Share":"शेयर करें",
    "Report this campaign":"इस अभियान की शिकायत करें","Post message":"संदेश भेजें","Your name":"आपका नाम","Message":"संदेश",
    "Send report":"शिकायत भेजें","What our reviewer checked":"हमारे समीक्षक ने क्या जाँचा",
    "Treatment confirmed with the hospital":"अस्पताल से इलाज की पुष्टि की गई","Family identity checked":"परिवार की पहचान जाँची गई",
    "These checks lower the risk of fraud. They are not a guarantee.":"ये जाँचें धोखाधड़ी का जोखिम घटाती हैं, पर गारंटी नहीं हैं।",
    "Never send money to anyone who asks in a message. This site does not collect money.":"संदेश में पैसे माँगने वाले किसी को भी पैसे न भेजें। यह साइट पैसे नहीं लेती।",
    "Cube3 Care reviews campaigns but cannot guarantee them. Use your own judgement before helping anyone.":"Cube3 Care अभियानों की समीक्षा करता है, पर उनकी गारंटी नहीं दे सकता। किसी की मदद करने से पहले अपने विवेक का उपयोग करें।",
    "Terms and privacy":"शर्तें और गोपनीयता","Post an update":"अपडेट डालें","estimated treatment cost":"अनुमानित इलाज खर्च"
  },
  te: {
    "Campaigns":"ప్రచారాలు","Safety":"భద్రత","My campaigns":"నా ప్రచారాలు","Review":"సమీక్ష","Log in":"లాగిన్","Account":"ఖాతా",
    "Start a campaign":"ప్రచారం ప్రారంభించండి",
    "Help someone get the treatment they need":"అవసరమైన చికిత్స పొందడానికి ఎవరికైనా సహాయం చేయండి",
    "Families share their medical needs, we check the documents, and people anywhere in the world can help.":"కుటుంబాలు తమ వైద్య అవసరాలను పంచుకుంటాయి, మేము పత్రాలను తనిఖీ చేస్తాము, ప్రపంచంలో ఎక్కడి వారైనా సహాయం చేయవచ్చు.",
    "How we check campaigns":"మేము ప్రచారాలను ఎలా తనిఖీ చేస్తాము","Search name, hospital or country":"పేరు, ఆసుపత్రి లేదా దేశం వెతకండి",
    "All categories":"అన్ని వర్గాలు","No campaigns match your search.":"మీ శోధనకు సరిపోయే ప్రచారాలు లేవు.",
    "No campaigns yet. Yours can be the first.":"ఇంకా ప్రచారాలు లేవు. మొదటిది మీదే కావచ్చు.",
    "Their story":"వారి కథ","Messages":"సందేశాలు","Updates from the family":"కుటుంబం నుండి అప్‌డేట్‌లు","Share":"షేర్ చేయండి",
    "Report this campaign":"ఈ ప్రచారాన్ని నివేదించండి","Post message":"సందేశం పంపండి","Your name":"మీ పేరు","Message":"సందేశం",
    "Send report":"నివేదిక పంపండి","What our reviewer checked":"మా సమీక్షకుడు తనిఖీ చేసినవి",
    "Treatment confirmed with the hospital":"ఆసుపత్రితో చికిత్స నిర్ధారించబడింది","Family identity checked":"కుటుంబ గుర్తింపు తనిఖీ చేయబడింది",
    "These checks lower the risk of fraud. They are not a guarantee.":"ఈ తనిఖీలు మోసం ప్రమాదాన్ని తగ్గిస్తాయి, కానీ హామీ కావు.",
    "Never send money to anyone who asks in a message. This site does not collect money.":"సందేశంలో డబ్బు అడిగే ఎవరికీ డబ్బు పంపకండి. ఈ సైట్ డబ్బు స్వీకరించదు.",
    "Cube3 Care reviews campaigns but cannot guarantee them. Use your own judgement before helping anyone.":"Cube3 Care ప్రచారాలను సమీక్షిస్తుంది, కానీ వాటికి హామీ ఇవ్వలేదు. ఎవరికైనా సహాయం చేసే ముందు మీ స్వంత విచక్షణను ఉపయోగించండి.",
    "Terms and privacy":"నిబంధనలు మరియు గోప్యత","Post an update":"అప్‌డేట్ పోస్ట్ చేయండి","estimated treatment cost":"అంచనా చికిత్స ఖర్చు"
  }
};
const t = s => (T[LANG] && T[LANG][s]) || s;
function applyStatic() {
  document.documentElement.lang = LANG;
  document.documentElement.dir = ["ar", "ur"].includes(LANG) ? "rtl" : "ltr";
  document.querySelectorAll("[data-t]").forEach(el => { el.dataset.en ??= el.textContent; el.textContent = t(el.dataset.en); });
  const hasMe = document.getElementById("authLink");
  hasMe.textContent = t(user ? "Account" : "Log in");
}

// Preview-mode placeholders. They are not real people.
const EXAMPLES = [
  {id:"ex1",patient_name:"Example Patient A",title:"Example: heart surgery for a young child",category:"Child health",country:"India",hospital:"Example Hospital",currency:"INR",goal_amount:500000},
  {id:"ex2",patient_name:"Example Patient B",title:"Example: six months of dialysis treatment",category:"Kidney",country:"Kenya",hospital:"Example Clinic",currency:"KES",goal_amount:600000},
  {id:"ex3",patient_name:"Example Patient C",title:"Example: rehabilitation after a road accident",category:"Accident",country:"United Kingdom",hospital:"Example Centre",currency:"GBP",goal_amount:8000}
].map(c => ({...c, status:"approved", example:true,
  story:"This is example text that shows how a campaign page looks. It is not a real appeal. A real story explains the diagnosis, the treatment the doctors recommend, and what it costs."}));

// All user content goes through textContent / text nodes, never innerHTML.
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false));
  return el;
}
const money = (n, cur) => new Intl.NumberFormat(undefined, {style:"currency", currency:cur, maximumFractionDigits:0}).format(n);
const check = ({data, error}) => { if (error) throw error; return data; };
const opts = list => list.map(v => h("option", {value:v}, v));

const costLine = c => h("div", null, h("strong", null, money(c.goal_amount, c.currency)), " " + t("estimated treatment cost"));

function photo(c) {
  const box = h("div", {class:"photo"}, c.patient_name.replace(/^Example Patient /, "").charAt(0).toUpperCase());
  if (LIVE && c.photo_path)
    sb.storage.from("med-photos").createSignedUrl(c.photo_path, 3600).then(({data}) => {
      if (data) box.replaceChildren(h("img", {src:data.signedUrl, alt:"Photo for " + c.patient_name}));
    });
  return box;
}

const card = c => h("article", {class:"card"}, photo(c), h("div", {class:"body"},
  h("span", {class:"tag"}, c.example ? "Example, not a real appeal" : c.category),
  h("h3", null, h("a", {href:"#/c/" + c.id}, c.title)),
  h("div", {class:"meta"}, `${c.patient_name} · ${c.hospital}, ${c.country}`),
  costLine(c)));

// Wraps a form submit: disables the button and shows errors under the form.
function form(onSubmit, ...kids) {
  const msg = h("div", {class:"msg", role:"alert"});
  return h("form", {class:"form", onsubmit: async e => {
    e.preventDefault();
    const btns = [...e.target.querySelectorAll("button")];
    btns.forEach(b => b.disabled = true); msg.textContent = "";
    try { await onSubmit(e.target, e.submitter, msg); }
    catch (err) { msg.textContent = err.message || String(err); }
    btns.forEach(b => b.disabled = false);
  }}, ...kids, msg);
}
const field = (label, el, hint) => h("label", null, label, hint ? h("small", null, " " + hint) : null, el);
const needLive = () => h("div", {class:"empty"}, h("h2", null, "Preview mode"),
  h("p", null, "Accounts and submissions turn on once the site owner connects a database in config.js."));
const needLogin = () => h("div", {class:"empty"}, h("p", null, "Please log in to continue."), h("a", {class:"btn", href:"#/login"}, "Log in or sign up"));

async function home() {
  const list = LIVE
    ? check(await sb.from("med_campaigns").select("*").eq("status", "approved").order("created_at", {ascending:false}).limit(200))
    : EXAMPLES;
  const grid = h("div", {class:"grid"});
  const q = h("input", {type:"search", placeholder:t("Search name, hospital or country"), "aria-label":"Search campaigns"});
  const cat = h("select", {"aria-label":"Category"}, h("option", {value:""}, t("All categories")), opts(CATS));
  const draw = () => {
    const term = q.value.trim().toLowerCase();
    const hits = list.filter(c => (!cat.value || c.category === cat.value) &&
      `${c.title} ${c.patient_name} ${c.hospital} ${c.country}`.toLowerCase().includes(term));
    grid.replaceChildren(...(hits.length ? hits.map(card) :
      [h("div", {class:"empty"}, list.length ? t("No campaigns match your search.") : t("No campaigns yet. Yours can be the first."))]));
  };
  q.addEventListener("input", draw); cat.addEventListener("change", draw); draw();
  const step = (n, title, text) => h("div", {class:"step"}, h("span", {class:"num"}, n), h("h3", null, title), h("p", null, text));
  return [h("section", {class:"hero"},
      h("span", {class:"eyebrow"}, "Verified medical stories"),
      h("h1", null, t("Help someone get the treatment they need")),
      h("p", {class:"lead"}, t("Families share their medical needs, we check the documents, and people anywhere in the world can help.")),
      h("div", {class:"row"}, h("a", {class:"btn", href:"#/start"}, t("Start a campaign")), h("a", {class:"btn alt", href:"#/safety"}, t("How we check campaigns"))),
      h("ul", {class:"chips"}, ["Hospital confirmed", "Family identity checked", "We never handle your money"].map(x => h("li", null, x)))),
    h("section", {class:"steps"},
      step("1", "Share the need", "A family tells the patient's story and uploads a doctor's letter and cost estimate."),
      step("2", "We verify it", "A reviewer phones the hospital and checks the family's identity before anything goes live."),
      step("3", "People show up", "Supporters read, share the story and send messages. Families post progress updates.")),
    h("div", {class:"filters"}, q, cat), grid];
}

// Mirrors med_no_contacts in the database, to give a friendly error first.
const hasContacts = t => /@|https?:\/\/|www\.|wa\.me|t\.me\/|(\d[ ().-]*){9,}/i.test(t);
const NO_CONTACTS = "Please remove phone numbers, emails, UPI IDs and links.";

async function messages(c) {
  if (!LIVE) return h("section", null, h("h2", null, t("Messages")), h("p", {class:"meta"}, "Supporters and the family can talk here once the site is connected."));
  const list = check(await sb.from("med_messages").select("*").eq("campaign_id", c.id).order("created_at", {ascending:false}).limit(100));
  const item = m => h("li", {class:"message"},
    h("strong", null, m.display_name), " ",
    m.role !== "supporter" ? h("span", {class:"tag"}, m.role === "family" ? "Family" : "Reviewer") : null, " ",
    h("span", {class:"meta"}, new Date(m.created_at).toLocaleDateString()),
    h("div", {class:"story"}, m.body),
    user && (isAdmin || m.user_id === user.id) ? h("button", {class:"danger small", type:"button", onclick: async () => {
      try { check(await sb.from("med_messages").delete().eq("id", m.id)); render(); } catch (e) { alert(e.message); }
    }}, "Delete") : null);
  let write = null;
  if (c.status === "approved") write = !user ? h("p", null, h("a", {href:"#/login"}, t("Log in")), " to leave a message.")
    : form(async f => {
      const display_name = f.display_name.value.trim(), body = f.body.value.trim();
      if (hasContacts(display_name) || hasContacts(body)) throw new Error(NO_CONTACTS);
      check(await sb.from("med_messages").insert({campaign_id:c.id, display_name, body}));
      render();
    }, field(t("Your name"), h("input", {name:"display_name", required:true, minlength:2, maxlength:40}), "shown publicly"),
      field(t("Message"), h("textarea", {name:"body", required:true, maxlength:500}), "encouragement or questions"),
      h("div", {class:"row"}, h("button", null, t("Post message"))));
  return h("section", null, h("h2", null, t("Messages")),
    h("p", {class:"warn"}, t("Never send money to anyone who asks in a message. This site does not collect money.")),
    write, list.length ? h("ul", {class:"messages"}, list.map(item)) : h("p", {class:"meta"}, "No messages yet."));
}

function checks(c) {
  if (c.example || !["approved","closed"].includes(c.status)) return null;
  const rows = [[c.checked_hospital, "Treatment confirmed with the hospital"], [c.checked_identity, "Family identity checked"]];
  return h("div", null, h("h3", null, t("What our reviewer checked")),
    h("ul", null, rows.filter(r => r[0]).map(r => h("li", null, t(r[1])))),
    h("p", {class:"meta"}, t("These checks lower the risk of fraud. They are not a guarantee.")));
}

// Progress updates from the family. Only the family or a reviewer can post.
async function updates(c) {
  if (!LIVE || c.example) return null;
  const list = check(await sb.from("med_updates").select("*").eq("campaign_id", c.id).order("created_at", {ascending:false}).limit(50));
  const mayPost = c.status === "approved" && user && (c.owner_id === user.id || isAdmin);
  if (!list.length && !mayPost) return null;
  return h("section", null, h("h2", null, t("Updates from the family")),
    mayPost ? form(async f => {
      const body = f.body.value.trim();
      if (hasContacts(body)) throw new Error(NO_CONTACTS);
      check(await sb.from("med_updates").insert({campaign_id:c.id, body}));
      render();
    }, field(t("Post an update"), h("textarea", {name:"body", required:true, maxlength:2000}), "for example: surgery done, discharged, next steps"),
      h("div", {class:"row"}, h("button", null, t("Post an update")))) : null,
    h("ul", {class:"messages"}, list.map(u => h("li", {class:"message"},
      h("span", {class:"meta"}, new Date(u.created_at).toLocaleDateString()),
      h("div", {class:"story"}, u.body),
      isAdmin ? h("button", {class:"danger small", type:"button", onclick: async () => {
        try { check(await sb.from("med_updates").delete().eq("id", u.id)); render(); } catch (e) { alert(e.message); }
      }}, "Delete") : null))));
}

async function detail(id) {
  const c = LIVE
    ? check(await sb.from("med_campaigns").select("*").eq("id", id).maybeSingle())
    : EXAMPLES.find(x => x.id === id);
  if (!c) return [h("h1", null, "Campaign not found"), h("a", {href:"#/"}, "Back to campaigns")];
  const share = h("button", {class:"alt", type:"button", onclick: async () => {
    try {
      if (navigator.share) await navigator.share({title:c.title, url:location.href});
      else { await navigator.clipboard.writeText(location.href); share.textContent = "Link copied"; }
    } catch { /* share sheet closed */ }
  }}, t("Share"));
  const whatsapp = h("a", {class:"btn alt", target:"_blank", rel:"noopener noreferrer",
    href:"https://wa.me/?text=" + encodeURIComponent(c.title + " " + location.href)}, "WhatsApp");
  const report = LIVE && c.status === "approved" ? h("details", null, h("summary", null, t("Report this campaign")),
    !user ? h("p", null, h("a", {href:"#/login"}, t("Log in")), " to report a campaign. This helps us stop abuse.") : form(async (f, _, msg) => {
      check(await sb.from("med_reports").insert({campaign_id:c.id, reason:f.reason.value.trim()}));
      f.reset(); msg.textContent = "Thank you. We will look into it.";
    }, field("What looks wrong?", h("textarea", {name:"reason", required:true, minlength:10, maxlength:1000})),
      h("div", {class:"row"}, h("button", {class:"danger"}, t("Send report"))))) : null;
  return [h("div", {class:"two"},
    h("div", null,
      h("span", {class:"tag " + c.status}, c.example ? "Example, not a real appeal" : c.status === "approved" ? c.category : c.status),
      h("h1", null, c.title),
      h("p", {class:"meta"}, `For ${c.patient_name} · ${c.hospital}, ${c.country}`),
      photo(c), h("h2", null, t("Their story")), h("p", {class:"story"}, c.story),
      await updates(c), await messages(c), report),
    h("aside", {class:"panel"}, costLine(c), h("div", {class:"row"}, share, c.example ? null : whatsapp), checks(c),
      h("p", {class:"warn"}, t("Never send money to anyone who asks in a message. This site does not collect money."))))];
}

// Cloudflare Turnstile. Active only when config.js has a site key; Supabase checks the token.
function captchaBox() {
  if (!CFG.turnstileSiteKey) return null;
  const box = h("div", {class:"captcha"});
  if (!window.turnstile && !document.getElementById("ts-script"))
    document.head.append(h("script", {id:"ts-script", src:"https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit", async:true, defer:true}));
  let tries = 0;
  const wait = setInterval(() => {
    if (++tries > 100) return clearInterval(wait);
    if (!window.turnstile || !box.isConnected) return;
    clearInterval(wait);
    box.dataset.wid = window.turnstile.render(box, {sitekey:CFG.turnstileSiteKey,
      callback: tok => { box.dataset.token = tok; },
      "expired-callback": () => { box.dataset.token = ""; },
      "error-callback": () => { box.dataset.token = ""; }});
  }, 100);
  return box;
}
function resetCaptcha(box) {
  if (!box || !window.turnstile || !box.dataset.wid) return;
  box.dataset.token = ""; window.turnstile.reset(box.dataset.wid);
}

function login() {
  if (!LIVE) return [needLive()];
  if (user) return [h("h1", null, "Your account"), h("p", null, user.email),
    h("button", {type:"button", onclick: async () => { await sb.auth.signOut(); location.hash = "#/"; }}, "Log out")];
  const captcha = captchaBox();
  return [h("h1", null, "Log in or sign up"), form(async (f, btn, msg) => { try {
    const cred = {email:f.email.value.trim(), password:f.password.value};
    const captchaToken = captcha ? captcha.dataset.token : undefined;
    if (captcha && !captchaToken) throw new Error("Please complete the security check first.");
    if (btn.value === "up" && !f.terms.checked) throw new Error("Tick the box to accept the terms before signing up.");
    if (btn.value === "up") {
      const data = check(await sb.auth.signUp({...cred, options:{emailRedirectTo: location.origin + location.pathname, captchaToken}}));
      if (!data.session) { resetCaptcha(captcha); msg.textContent = "Check your email to confirm your account, then log in."; return; }
    } else check(await sb.auth.signInWithPassword({...cred, options:{captchaToken}}));
    location.hash = "#/my";
  } catch (e) { resetCaptcha(captcha); throw e; } }, field("Email", h("input", {name:"email", type:"email", required:true, autocomplete:"email"})),
    field("Password", h("input", {name:"password", type:"password", required:true, minlength:8, autocomplete:"current-password"}), "at least 8 characters"),
    h("label", {class:"check"}, h("input", {type:"checkbox", name:"terms"}), h("span", null, "I accept the ", h("a", {href:"#/terms", target:"_blank"}, "terms and privacy notice"), " (needed to sign up).")),
    captcha,
    h("div", {class:"row"}, h("button", {value:"in"}, "Log in"), h("button", {value:"up", class:"alt"}, "Sign up")))];
}

async function sha256(file) {
  const b = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}
const ext = file => ({"application/pdf":"pdf","image/jpeg":"jpg","image/png":"png","image/webp":"webp"})[file.type];
async function upload(bucket, path, file, maxMB) {
  if (!ext(file)) throw new Error(file.name + ": this file type is not accepted.");
  if (file.size > maxMB * 1048576) throw new Error(`${file.name} is larger than ${maxMB} MB.`);
  check(await sb.storage.from(bucket).upload(path, file, {contentType:file.type}));
}

function start() {
  if (!LIVE) return [needLive()];
  if (!user) return [needLogin()];
  const input = (name, attrs) => h("input", {name, required:true, ...attrs});
  return [h("h1", null, "Start a campaign"),
    h("p", {class:"lead"}, "Our team checks every campaign before it appears. This site does not collect money. Documents you upload are seen only by you and our reviewers."),
    form(async f => {
      const docs = [...f.docs.files], pic = f.photo.files[0];
      if (hasContacts(f.title.value) || hasContacts(f.story.value)) throw new Error(NO_CONTACTS);
      if (!docs.length || docs.length > 5) throw new Error("Attach between 1 and 5 medical documents.");
      for (const d of [...docs, pic].filter(Boolean)) if (!ext(d)) throw new Error(d.name + ": this file type is not accepted.");
      if (docs.some(d => d.size > 5 * 1048576)) throw new Error("Each document must be 5 MB or smaller.");
      const id = crypto.randomUUID(), dir = `${user.id}/${id}`;
      const photo_path = pic ? `${dir}/photo.${ext(pic)}` : null;
      // Files first, so a campaign never reaches review without its documents.
      if (pic) await upload("med-photos", photo_path, pic, 3);
      for (let i = 0; i < docs.length; i++) await upload("med-docs", `${dir}/doc${i + 1}.${ext(docs[i])}`, docs[i], 5);
      check(await sb.from("med_campaigns").insert({
        id, photo_path, consent:f.consent.checked,
        patient_name:f.patient_name.value.trim(), title:f.title.value.trim(), story:f.story.value.trim(),
        category:f.category.value, country:f.country.value.trim(), hospital:f.hospital.value.trim(),
        currency:f.currency.value, goal_amount:Number(f.goal_amount.value)
      }));
      try {  // fingerprints let reviewers spot reused files; never block the submission
        const rows = [];
        for (const [file, kind] of [...docs.map(d => [d, "doc"]), ...(pic ? [[pic, "photo"]] : [])])
          rows.push({campaign_id:id, sha256:await sha256(file), kind});
        check(await sb.from("med_file_hashes").insert(rows));
      } catch { /* ignore */ }
      location.hash = "#/my";
    },
    field("Patient name", input("patient_name", {minlength:2, maxlength:80})),
    field("Campaign title", input("title", {minlength:10, maxlength:120})),
    field("Their story", h("textarea", {name:"story", required:true, minlength:100, maxlength:5000}), "diagnosis, treatment, costs (100+ characters)"),
    field("Category", h("select", {name:"category"}, opts(CATS))),
    field("Country", input("country", {minlength:2, maxlength:60})),
    field("Hospital", input("hospital", {minlength:2, maxlength:120})),
    field("Currency", h("select", {name:"currency"}, opts(CURS))),
    field("Estimated treatment cost", input("goal_amount", {type:"number", min:1, step:1})),
    field("Photo", h("input", {name:"photo", type:"file", accept:"image/jpeg,image/png,image/webp"}), "optional, shown publicly, up to 3 MB"),
    field("Medical documents", h("input", {name:"docs", type:"file", multiple:true, required:true, accept:"application/pdf,image/jpeg,image/png"}), "doctor's letter and cost estimate; private; up to 5 files, 5 MB each"),
    h("label", {class:"check"}, h("input", {type:"checkbox", name:"consent", required:true}),
      "Everything here is true. The patient (or their parent or guardian) agrees to publish this story and photo, and to let reviewers see the documents. I accept the terms."),
    h("p", null, h("a", {href:"#/terms", target:"_blank"}, "Read the terms")),
    h("div", {class:"row"}, h("button", null, "Submit for review")))];
}

async function mine() {
  if (!LIVE) return [needLive()];
  if (!user) return [needLogin()];
  const list = check(await sb.from("med_campaigns").select("*").eq("owner_id", user.id).order("created_at", {ascending:false}));
  return [h("h1", null, "My campaigns"), list.length ? h("div", {class:"grid"}, list.map(c => h("article", {class:"card"}, h("div", {class:"body"},
    h("span", {class:"tag " + c.status}, c.status),
    h("h3", null, h("a", {href:"#/c/" + c.id}, c.title)),
    c.review_note ? h("p", null, "Reviewer: " + c.review_note) : null,
    costLine(c),
    ["pending","rejected"].includes(c.status) ? h("button", {class:"danger", type:"button", onclick: async () => {
      if (!confirm("Delete this campaign and its files?")) return;
      try {
        const dir = `${user.id}/${c.id}`;
        const files = check(await sb.storage.from("med-docs").list(dir));
        if (files.length) check(await sb.storage.from("med-docs").remove(files.map(x => `${dir}/${x.name}`)));
        if (c.photo_path) check(await sb.storage.from("med-photos").remove([c.photo_path]));
        check(await sb.from("med_campaigns").delete().eq("id", c.id));
        render();
      } catch (e) { alert(e.message); }
    }}, "Delete") : null))))
    : h("div", {class:"empty"}, h("p", null, "You have not started a campaign."), h("a", {class:"btn", href:"#/start"}, "Start one"))];
}

function reviewCard(c, reports, dupes, titles) {
  const docs = h("div", {class:"row"});
  const showDocs = h("button", {type:"button", class:"alt", onclick: async () => {
    try {
      const dir = `${c.owner_id}/${c.id}`;
      const files = check(await sb.storage.from("med-docs").list(dir));
      const links = await Promise.all(files.map(async x => {
        const d = check(await sb.storage.from("med-docs").createSignedUrl(`${dir}/${x.name}`, 300));
        return h("a", {href:d.signedUrl, target:"_blank", rel:"noopener noreferrer"}, x.name);
      }));
      docs.replaceChildren(...(links.length ? links : ["No documents found."]));
    } catch (e) { docs.textContent = e.message; }
  }}, "Show documents (links last 5 minutes)");
  return h("article", {class:"panel"},
    h("span", {class:"tag " + c.status}, c.status),
    h("h3", null, h("a", {href:"#/c/" + c.id}, c.title)),
    h("p", {class:"meta"}, `${c.patient_name} · ${c.hospital}, ${c.country} · cost ${money(c.goal_amount, c.currency)}`),
    dupes.length ? h("p", {class:"warn"}, "Warning: the same file was also uploaded for: " + dupes.map(id => titles[id] || id).join("; ")) : null,
    reports.map(r => h("p", {class:"msg"}, "Report: " + r.reason)),
    h("details", null, h("summary", null, "Read story"), h("p", {class:"story"}, c.story)),
    showDocs, docs,
    form(async (f, _, msg) => {
      const status = f.status.value;
      const done = {checked_hospital:f.hospital_ok.checked, checked_identity:f.identity_ok.checked};
      if (status === "approved" && !Object.values(done).every(Boolean)) throw new Error("Complete both checks before approving.");
      check(await sb.from("med_campaigns").update({status, ...done, review_note:f.note.value.trim() || null}).eq("id", c.id).select().single());
      msg.textContent = "Saved.";
      updateBadge();
    },
    [["hospital_ok", c.checked_hospital, "I phoned the hospital on a number I found myself; patient, treatment and cost match"],
     ["identity_ok", c.checked_identity, "I checked the family's ID and their link to the patient"]
    ].map(([name, on, label]) => h("label", {class:"check"}, h("input", {type:"checkbox", name, checked:on}), label)),
    h("details", null, h("summary", null, "Warning signs of fraud"), h("ul", null,
      ["Documents look edited, or dates and names do not match", "The hospital has no record of the patient", "Photo or story appears elsewhere online",
       "The same file appears on another campaign", "Pressure to approve urgently"].map(x => h("li", null, x)))),
    field("Status", h("select", {name:"status"}, ["pending","approved","rejected","closed"].map(s => h("option", {value:s, selected:s === c.status}, s)))),
    field("Note to the family", h("input", {name:"note", maxlength:500, value:c.review_note || ""}), "visible on their campaign record"),
    h("div", {class:"row"}, h("button", null, "Save"))));
}

async function updateBadge() {
  const link = document.getElementById("adminLink");
  link.hidden = !isAdmin;
  if (!isAdmin) return;
  const [p, r] = await Promise.all([
    sb.from("med_campaigns").select("id", {count:"exact", head:true}).eq("status", "pending"),
    sb.from("med_reports").select("id", {count:"exact", head:true})]);
  const n = (p.count || 0) + (r.count || 0);
  link.textContent = t("Review") + (n ? ` (${n})` : "");
}

async function admin() {
  if (!isAdmin) return [h("h1", null, "Reviewers only")];
  const list = check(await sb.from("med_campaigns").select("*").order("created_at", {ascending:false}).limit(200));
  const reports = check(await sb.from("med_reports").select("*"));
  const hashes = check(await sb.from("med_file_hashes").select("campaign_id,sha256"));
  const audit = check(await sb.from("med_audit").select("*").order("created_at", {ascending:false}).limit(50));
  const titles = Object.fromEntries(list.map(c => [c.id, c.title]));
  const byHash = {};
  for (const x of hashes) (byHash[x.sha256] ??= new Set()).add(x.campaign_id);
  const dupesOf = id => [...new Set(hashes.filter(x => x.campaign_id === id).flatMap(x => [...byHash[x.sha256]]).filter(o => o !== id))];
  const rank = {pending:0, approved:1, rejected:2, closed:3};
  list.sort((a, b) => rank[a.status] - rank[b.status]);
  return [h("h1", null, "Review campaigns"), h("div", {class:"grid"},
    list.map(c => reviewCard(c, reports.filter(r => r.campaign_id === c.id), dupesOf(c.id), titles))),
    h("h2", null, "Decision log"),
    audit.length ? h("ul", null, audit.map(e => h("li", null,
      `${new Date(e.created_at).toLocaleString()} · ${titles[e.campaign_id] || e.campaign_id} · ${e.old_status} to ${e.new_status} · hospital ${e.hospital_checked ? "checked" : "not checked"}, identity ${e.identity_checked ? "checked" : "not checked"} · by ${String(e.admin_id).slice(0, 8)}`)))
      : h("p", {class:"meta"}, "No decisions yet.")];
}

const section = (t, ...items) => [h("h2", null, t), h("ul", null, items.map(i => h("li", null, i)))];
function terms() {
  return [h("h1", null, t("Terms and privacy")),
    h("p", {class:"meta"}, "Last updated 15 December 2026. By using this site you accept these terms."),
    section("What we are",
      "Cube3 Care is a platform where users publish medical stories and messages. We are not a charity, hospital, bank or payment company.",
      "Stories, documents, updates and messages come from users, who are responsible for them.",
      "Cube3 Care does not collect, hold or send money, and does not ask anyone for money."),
    section("Fraud and responsibility",
      "Reviewers make limited checks. We do not guarantee that any campaign, user or document is true or genuine.",
      "If you choose to help someone, you do so voluntarily, outside this site, and at your own risk.",
      "To the fullest extent the law allows, Cube3 Care is not responsible for loss caused by false, fraudulent or fake campaigns, users or messages, or by anything that happens outside this site.",
      "These terms do not remove any right or duty that cannot be excluded by law."),
    section("Rules for users",
      "Give true information and have permission to share the patient's details.",
      "Do not ask for or send money through messages, or post contact details.",
      "We may remove content, close campaigns, and report suspected fraud to the police or other authorities."),
    section("Privacy",
      "We store your email, campaign details, documents, file fingerprints, messages and reports to run and review the site, and a log of reviewer decisions.",
      "Stories, approved photos, updates and messages are public. Documents are visible to you and reviewers.",
      "Supabase hosts our data. Contact us to see, correct or delete your data.")];
}

function safety() {
  return [h("h1", null, "Safety and trust"),
    section("How a campaign is checked",
      "The family uploads a doctor's letter and a cost estimate.",
      "A reviewer confirms these with the hospital, using a phone number they find themselves, and checks the family's identity.",
      "Reviewers are warned when the same file appears on more than one campaign.",
      "A campaign appears on the site only after both checks are done."),
    section("Before you help anyone",
      "Read the story and the family's updates, and check the hospital.",
      "Never send money to a private number or account that someone messages to you. This site never asks for money.",
      "Report anything that looks wrong using the link on the campaign page."),
    section("If you think you were cheated",
      "Contact your bank or payment provider at once.",
      "In India, call the cyber fraud helpline 1930 or file at cybercrime.gov.in. Elsewhere, contact your local police.",
      "Report the campaign here so we can take it down."),
    section("Privacy",
      "Medical documents are private to the uploader and reviewers.",
      "The story and photo are public once approved. Leave out addresses, phone numbers and ID numbers.",
      "To have an approved campaign removed, contact the site team.")];
}

async function render() {
  const mineId = ++renderId, view = document.getElementById("view");
  const [, page = "", id] = location.hash.split("/");
  const pages = {"":home, c:() => detail(id), login, start, my:mine, admin, safety, terms};
  let out;
  try { out = await (pages[page] || home)(); }
  catch (e) { out = [h("div", {class:"empty"}, "Something went wrong: " + (e.message || e))]; }
  if (mineId !== renderId) return;
  view.replaceChildren(...out.flat());
}

async function setUser(u) {
  user = u || null; isAdmin = false;
  if (user) isAdmin = (await sb.rpc("is_med_admin")).data === true;
  applyStatic();
  await updateBadge();
}

(async function boot() {
  if (CFG.contactEmail) document.getElementById("contact").append("Contact: ", h("a", {href:"mailto:" + CFG.contactEmail}, CFG.contactEmail));
  if (!LIVE) {
    const b = document.getElementById("banner");
    b.hidden = false; b.textContent = "Preview mode: these are example campaigns, not real people.";
  } else {
    await setUser((await sb.auth.getSession()).data.session?.user);
    // Deferred: calling Supabase inside this callback can deadlock the client.
    sb.auth.onAuthStateChange((_e, s) => setTimeout(async () => {
      if ((s?.user?.id || null) === (user?.id || null)) return;
      await setUser(s?.user); render();
    }, 0));
  }
  const sel = document.getElementById("lang");
  sel.append(...Object.entries(LANGS).map(([k, v]) => h("option", {value:k, selected:k === LANG}, v)));
  sel.addEventListener("change", () => {
    LANG = sel.value;
    try { localStorage.careLang = LANG; } catch { /* storage unavailable */ }
    applyStatic(); if (LIVE) updateBadge(); render();
  });
  applyStatic();
  addEventListener("hashchange", () => { render(); scrollTo(0, 0); });
  render();
})();
