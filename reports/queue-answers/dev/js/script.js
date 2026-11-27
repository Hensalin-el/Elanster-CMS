/* Daily Devotionals: phone menu, the roles chooser (CoinCraft's plan chooser) and its Write / Approve switch. Motion comes from kit.js. */
(function () {
  var header = document.querySelector(".site-header"), btn = document.querySelector(".menu-btn");
  if (btn && header) {
    var set = function (open) { header.classList.toggle("menu-open", open); btn.setAttribute("aria-expanded", String(open)); btn.setAttribute("aria-label", open ? "Close menu" : "Open menu"); };
    btn.addEventListener("click", function () { set(btn.getAttribute("aria-expanded") !== "true"); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
    header.querySelectorAll(".nav-links a").forEach(function (a) { a.addEventListener("click", function () { set(false); }); });
  }
  var ROLES = {
    editor: { t: "Editor · Writes and schedules", yes: ["Create and draft devotions", "Schedule devotions", "Bulk import CSV / Excel", "View all saved lists"], no: ["Publish content", "Manage users"] },
    admin: { t: "Admin · Reviews and publishes", yes: ["Approve the team’s work", "Publish devotions", "Delete devotions", "Manage users"], no: [] },
    super: { t: "Super Admin · Looks after templates", yes: ["Add and manage templates", "Works in a separate portal", "Kept out of the members list"], no: [] }
  };
  var roles = [].slice.call(document.querySelectorAll(".role")), title = document.getElementById("inc-title"), list = document.getElementById("inc-list");
  function pick(r) {
    roles.forEach(function (x) { x.setAttribute("aria-checked", String(x === r)); });
    var d = ROLES[r.getAttribute("data-role")]; if (!d || !title || !list) return;
    title.textContent = d.t;
    list.innerHTML = d.yes.map(function (s) { return "<li>" + s + "</li>"; }).join("") + d.no.map(function (s) { return '<li class="no">' + s + "</li>"; }).join("");
  }
  roles.forEach(function (r) {
    r.addEventListener("click", function () { pick(r); });
    r.addEventListener("keydown", function (e) { var i = roles.indexOf(r); if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); var n = roles[(i + 1) % roles.length]; n.focus(); pick(n); } if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); var p = roles[(i + roles.length - 1) % roles.length]; p.focus(); pick(p); } });
  });
  // Write shows the role that writes; Approve the roles that approve (CoinCraft's yearly / monthly switch)
  var tabs = [].slice.call(document.querySelectorAll(".switch [data-filter]"));
  tabs.forEach(function (t) { t.addEventListener("click", function () {
    tabs.forEach(function (x) { x.setAttribute("aria-selected", String(x === t)); });
    var g = t.getAttribute("data-filter"); var first = null;
    roles.forEach(function (r) { var on = r.getAttribute("data-group") === g; r.style.opacity = on ? "1" : ".45"; if (on && !first) first = r; });
    if (first) pick(first);
  }); });
})();
