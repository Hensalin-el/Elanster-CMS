/* DataviCloud: phone menu and the problem cards that open (Accrue's story cards). Motion comes from kit.js. */
(function () {
  var header = document.querySelector(".site-header"), btn = document.querySelector(".menu-btn");
  if (btn && header) {
    var set = function (open) { header.classList.toggle("menu-open", open); btn.setAttribute("aria-expanded", String(open)); btn.setAttribute("aria-label", open ? "Close menu" : "Open menu"); };
    btn.addEventListener("click", function () { set(btn.getAttribute("aria-expanded") !== "true"); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
    header.querySelectorAll(".nav-links a").forEach(function (a) { a.addEventListener("click", function () { set(false); }); });
  }
  document.querySelectorAll(".story .plus").forEach(function (b) {
    b.addEventListener("click", function () { var card = b.closest(".story"); var open = card.getAttribute("aria-expanded") !== "true"; card.setAttribute("aria-expanded", String(open)); b.setAttribute("aria-expanded", String(open)); });
  });
})();
