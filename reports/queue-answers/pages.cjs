// builds pricing.html and contact.html from the shared shell of index.html
const fs = require("fs"); const d = __dirname;
const src = fs.readFileSync(d + "/index.html", "utf8");
const head = src.split("<main")[0]; const foot = "</main>" + src.split("</main>")[1];
const page = (title, desc, cur, body) => head.replace(/<title>.*?<\/title>/, `<title>${title}</title>`).replace(/<meta name="description" content=".*?">/, `<meta name="description" content="${desc}">`).replace(`<li><a href="${cur}">`, `<li><a href="${cur}" aria-current="page">`) + '<main id="main" class="frame">\n' + body + "\n" + foot;
const pricing = `  <section class="page-hero" aria-labelledby="p-title">
    <div class="wrap"><span class="label" data-reveal="fade">Pricing</span><h1 id="p-title" data-reveal="rise">Free for small teams. <span class="soft">$12 per user after that.</span></h1><p data-reveal="rise" data-delay="120">Start on the free plan with up to 5 people. Move to the Team plan when you grow; it is billed monthly and you can cancel any time.</p></div>
  </section>
  <section class="band alt" aria-labelledby="plans-title">
    <div class="wrap section">
      <div class="sec-head"><span class="label" data-reveal="fade">Plans</span><h2 id="plans-title" data-reveal="rise">Two plans. No setup call.</h2></div>
      <div class="plans" data-stagger="rise">
        <div class="plan" id="free"><span class="mono">Free</span><div class="price"><b>$0</b><span>for up to 5 people</span></div><p>For a small team that wants tasks, timelines, workload and reports in one place.</p><a class="btn" href="mailto:hello@flowdesk.test?subject=Start%20on%20the%20free%20plan">Start on the free plan</a></div>
        <div class="plan pick" id="team"><span class="mono">Team</span><div class="price"><b>$12</b><span>per user per month, billed monthly</span></div><p>For teams of more than 5 people. Cancel any time.</p><a class="btn btn-primary" href="contact.html#demo">Book a demo</a></div>
      </div>
      <p class="fine"><span>Billed monthly.</span><span>Cancel any time.</span><span>Data exported as CSV on request.</span></p>
    </div>
  </section>
  <section class="band" aria-labelledby="pfaq-title">
    <div class="wrap section faq">
      <div class="sec-head"><span class="label" data-reveal="fade">FAQ</span><h2 id="pfaq-title" data-reveal="rise">Billing questions</h2></div>
      <div class="faq-list" data-stagger="fade">
        <details><summary>Who can use the free plan?</summary><p class="ans">Teams of up to 5 people.</p></details>
        <details><summary>How is the Team plan billed?</summary><p class="ans">$12 per user per month, billed monthly.</p></details>
        <details><summary>Can we cancel?</summary><p class="ans">Yes, any time.</p></details>
        <details><summary>What happens to our data?</summary><p class="ans">You can ask for your data as a CSV export.</p></details>
      </div>
    </div>
  </section>
  <section class="band dark" aria-labelledby="pcta-title">
    <div class="wrap section cta"><h2 id="pcta-title" data-reveal="rise">Not sure which plan fits? Talk it through with us.</h2><div class="hero-actions"><a class="btn btn-primary" href="contact.html#demo">Book a demo</a></div></div>
  </section>`;
const contact = `  <section class="page-hero" aria-labelledby="c-title">
    <div class="wrap"><span class="label" data-reveal="fade">Contact</span><h1 id="c-title" data-reveal="rise">Book a demo or ask a question.</h1><p data-reveal="rise" data-delay="120">Write to us, call, or send the form below. It opens an email to hello@flowdesk.test with your details filled in.</p></div>
  </section>
  <section class="band" aria-labelledby="demo-title" id="demo">
    <div class="wrap section contact-grid">
      <div class="contact-list" data-stagger="rise">
        <div><span class="mono">Email</span><a href="mailto:hello@flowdesk.test">hello@flowdesk.test</a></div>
        <div><span class="mono">Phone</span><a href="tel:+442079460958">+44 20 7946 0958</a></div>
        <div><span class="mono">Address</span><address>14 Mill Street, Leith, Edinburgh</address></div>
      </div>
      <form class="form" id="contact-form" action="mailto:hello@flowdesk.test" method="post" enctype="text/plain" data-reveal="rise">
        <h2 id="demo-title" style="font-size:var(--t-h3);font-weight:500">Send us a message</h2>
        <div class="field"><label for="f-name">Name</label><input id="f-name" name="name" autocomplete="name" required></div>
        <div class="field"><label for="f-email">Email</label><input id="f-email" name="email" type="email" autocomplete="email" required></div>
        <div class="field"><label for="f-topic">Topic</label><select id="f-topic" name="topic"><option>Book a demo</option><option>Start on the free plan</option><option>Another question</option></select></div>
        <div class="field"><label for="f-msg">Message</label><textarea id="f-msg" name="message"></textarea></div>
        <button class="btn btn-primary" type="submit">Send email</button>
        <p class="note">This opens your email app. Nothing is stored on this site.</p>
      </form>
    </div>
  </section>`;
fs.writeFileSync(d + "/pricing.html", page("FlowDesk pricing — free for up to 5 people", "FlowDesk is free for teams of up to 5 people. The Team plan is $12 per user per month, billed monthly. Cancel any time.", "pricing.html", pricing));
fs.writeFileSync(d + "/contact.html", page("Contact FlowDesk — book a demo", "Book a FlowDesk demo or ask a question: hello@flowdesk.test, +44 20 7946 0958, 14 Mill Street, Leith, Edinburgh.", "contact.html", contact));
const js = `/* FlowDesk: phone menu and contact form (the motion effects come from kit.js) */
(function () {
  var header = document.querySelector(".site-header"), btn = document.querySelector(".menu-btn");
  if (btn && header) {
    var set = function (open) { header.classList.toggle("menu-open", open); btn.setAttribute("aria-expanded", String(open)); btn.setAttribute("aria-label", open ? "Close menu" : "Open menu"); };
    btn.addEventListener("click", function () { set(btn.getAttribute("aria-expanded") !== "true"); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
    header.querySelectorAll(".nav-links a").forEach(function (a) { a.addEventListener("click", function () { set(false); }); });
  }
  var form = document.getElementById("contact-form");
  if (form) form.addEventListener("submit", function (e) {
    e.preventDefault(); if (!form.reportValidity()) return;
    var v = function (id) { return (document.getElementById(id) || {}).value || ""; };
    var body = "Name: " + v("f-name") + "\\nEmail: " + v("f-email") + "\\n\\n" + v("f-msg");
    location.href = "mailto:hello@flowdesk.test?subject=" + encodeURIComponent(v("f-topic")) + "&body=" + encodeURIComponent(body);
  });
})();
`;
fs.writeFileSync(d + "/script.js", js);
// the queue answer: every file as a FILE block, then the tool calls
const files = [["index.html", "index.html"], ["pricing.html", "pricing.html"], ["contact.html", "contact.html"], ["css/style.css", "style.css"], ["js/script.js", "script.js"]];
const calls = { calls: [{ name: "run_checks", args: {} }, { name: "test_behaviour", args: {} }, { name: "look_at_site", args: { page: "index.html", width: 1440, scroll: 0 } }, { name: "look_at_site", args: { page: "index.html", width: 1440, scroll: 0.25 } }, { name: "look_at_site", args: { page: "index.html", width: 1440, scroll: 0.55 } }, { name: "look_at_site", args: { page: "index.html", width: 390, scroll: 0 } }] };
const out = "Plan written above; building all three pages now, then checking them in the browser.\n" + JSON.stringify(calls) + "\n" + files.map(([p, f]) => `=== FILE: ${p} ===\n${fs.readFileSync(d + "/" + f, "utf8")}`).join("\n");
fs.writeFileSync(d + "/a3.txt", out);
console.log("a3", out.length);
