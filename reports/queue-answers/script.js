/* FlowDesk: phone menu and contact form (the motion effects come from kit.js) */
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
    var body = "Name: " + v("f-name") + "\nEmail: " + v("f-email") + "\n\n" + v("f-msg");
    location.href = "mailto:hello@flowdesk.test?subject=" + encodeURIComponent(v("f-topic")) + "&body=" + encodeURIComponent(body);
  });
})();
