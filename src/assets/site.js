// Enquiry form: sends to the address set in Pages CMS (Contact & settings) and shows a thank-you line.
// Without an address the form opens the visitor's email app instead.
(function () {
  var f = document.querySelector(".form");
  if (!f) return;
  var endpoint = f.dataset.endpoint;
  var status = f.querySelector(".status");
  var opened = Date.now();
  f.addEventListener("submit", function (e) {
    if (f.website && f.website.value) { e.preventDefault(); return; }
    if (!endpoint) return;
    e.preventDefault();
    var btn = f.querySelector("button");
    btn.disabled = true;
    status.textContent = "Sending…";
    fetch(endpoint, { method: "POST", mode: "no-cors", body: (function () { var d = new URLSearchParams(new FormData(f)); d.set("k", "ab-" + new Date().getFullYear()); d.set("t", String(Date.now() - opened)); return d; })() })
      .then(function (r) {
        if (!r.ok && r.type !== "opaque") throw new Error();
        f.reset();
        status.textContent = "Thank you. You'll get an email from me in a moment.";
      })
      .catch(function () {
        status.textContent = "That didn't go through. Please write to " + (document.querySelector(".enquire a[href^='mailto']") || {}).textContent + ".";
      })
      .finally(function () { btn.disabled = false; });
  });
})();
