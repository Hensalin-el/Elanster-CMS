(function () {
  "use strict";
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  function setMenu(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    nav.classList.toggle("is-open", open);
  }
  if (toggle && nav) {
    toggle.addEventListener("click", function () { setMenu(toggle.getAttribute("aria-expanded") !== "true"); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") { setMenu(false); toggle.focus(); }
    });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  }

  var here = location.pathname.split("/").pop() || "index.html";
  var links = document.querySelectorAll("#site-nav a");
  for (var i = 0; i < links.length; i++) {
    if (links[i].getAttribute("href") === here) links[i].setAttribute("aria-current", "page");
  }

  var track = document.querySelector("[data-quotes]");
  if (track) {
    var step = function (dir) {
      var card = track.querySelector(".quote");
      var w = card ? card.getBoundingClientRect().width + 18 : 320;
      track.scrollBy({ left: dir * w, behavior: "smooth" });
    };
    var prev = document.querySelector("[data-quotes-prev]");
    var next = document.querySelector("[data-quotes-next]");
    if (prev) prev.addEventListener("click", function () { step(-1); });
    if (next) next.addEventListener("click", function () { step(1); });
  }

  var form = document.querySelector("[data-mailto-form]");
  if (form) {
    var status = form.querySelector(".form-status");
    var to = form.getAttribute("data-to");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true, body = [], first = null;
      var fields = form.querySelectorAll(".field");
      for (var j = 0; j < fields.length; j++) {
        var f = fields[j], input = f.querySelector("input,select,textarea");
        var bad = input.hasAttribute("required") && !input.value.trim();
        if (input.type === "email" && input.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.value)) bad = true;
        f.classList.toggle("is-bad", bad);
        input.setAttribute("aria-invalid", bad ? "true" : "false");
        if (bad && !first) first = input;
        if (bad) ok = false;
        body.push(f.querySelector("label").textContent + ": " + input.value);
      }
      if (!ok) {
        status.className = "form-status is-bad";
        status.textContent = "Please fix the marked fields.";
        if (first) first.focus();
        return;
      }
      if (!to) {
        status.className = "form-status is-bad";
        status.textContent = "No email address is set for this form yet. The owner must add one before it can send.";
        return;
      }
      status.className = "form-status is-ok";
      status.textContent = "Opening your email app with the message ready. Press send there.";
      window.location.href = "mailto:" + to + "?subject=" + encodeURIComponent("Book a call") + "&body=" + encodeURIComponent(body.join("\n"));
    });
  }
})();
(function () {
  "use strict";
  var wrap = document.querySelector("[data-layers]"); if (!wrap) return;
  var art = wrap.querySelector(".layers-art"), steps = wrap.querySelectorAll(".lstep");
  if (!art || !steps.length || !("IntersectionObserver" in window)) { for (var i = 0; i < steps.length; i++) steps[i].classList.add("is-on"); return; }
  steps[0].classList.add("is-on");
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      for (var i = 0; i < steps.length; i++) steps[i].classList.toggle("is-on", steps[i] === e.target);
      art.setAttribute("data-active", e.target.getAttribute("data-layer"));
    });
  }, { rootMargin: "-42% 0px -42% 0px" });
  for (var j = 0; j < steps.length; j++) io.observe(steps[j]);
})();
