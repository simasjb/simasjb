/* The Salted Vine — interactions */
(function () {
  "use strict";

  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Age gate ---------- */
  var gate = document.getElementById("ageGate");
  var ageYes = document.getElementById("ageYes");
  var ageNo = document.getElementById("ageNo");

  function hideGate() {
    gate.classList.add("is-hidden");
    document.body.style.overflow = "";
  }

  try {
    if (sessionStorage.getItem("tb-age-ok") === "1") {
      gate.classList.add("is-hidden");
    } else {
      document.body.style.overflow = "hidden";
    }
  } catch (e) {
    document.body.style.overflow = "hidden";
  }

  ageYes.addEventListener("click", function () {
    try { sessionStorage.setItem("tb-age-ok", "1"); } catch (e) { /* private mode */ }
    hideGate();
  });

  ageNo.addEventListener("click", function () {
    var card = gate.querySelector(".age-gate__card");
    card.innerHTML =
      '<p class="age-gate__mark" aria-hidden="true">🏖️</p>' +
      "<h1>Catch you in a few years!</h1>" +
      "<p>Until then, the waves at the Pismo pier are free and all-ages.</p>" +
      '<div class="age-gate__actions"><a class="btn btn--primary" href="https://www.pismobeach.org" rel="noopener">Explore Pismo Beach</a></div>';
  });

  /* ---------- Sticky header ---------- */
  var header = document.getElementById("siteHeader");
  function onScroll() {
    header.classList.toggle("is-scrolled", window.scrollY > 40);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile nav ---------- */
  var navToggle = document.getElementById("navToggle");
  var navMenu = document.getElementById("navMenu");

  navToggle.addEventListener("click", function () {
    var open = navMenu.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(open));
  });

  navMenu.addEventListener("click", function (e) {
    if (e.target.closest("a")) {
      navMenu.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && navMenu.classList.contains("is-open")) {
      navMenu.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.focus();
    }
  });

  /* ---------- Scroll reveal ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ---------- Animated counters ---------- */
  var counters = document.querySelectorAll("[data-count]");

  function animateCounter(el) {
    var target = parseInt(el.getAttribute("data-count"), 10);
    if (prefersReducedMotion) {
      el.textContent = target;
      return;
    }
    var duration = 1400;
    var start = null;
    function step(ts) {
      if (!start) start = ts;
      var progress = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(eased * target);
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  if ("IntersectionObserver" in window) {
    var countObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            countObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.6 }
    );
    counters.forEach(function (el) { countObserver.observe(el); });
  } else {
    counters.forEach(function (el) {
      el.textContent = el.getAttribute("data-count");
    });
  }

  /* ---------- Tap list filter ---------- */
  var chips = document.querySelectorAll(".chip");
  var tapCards = document.querySelectorAll("#tapCards .card");

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      chips.forEach(function (c) {
        c.classList.remove("is-active");
        c.setAttribute("aria-selected", "false");
      });
      chip.classList.add("is-active");
      chip.setAttribute("aria-selected", "true");

      var filter = chip.getAttribute("data-filter");
      tapCards.forEach(function (card) {
        var match = filter === "all" || card.getAttribute("data-style") === filter;
        card.classList.toggle("is-filtered", !match);
      });
    });
  });

  /* ---------- Forms (demo handlers — wire to a backend later) ---------- */
  function handleForm(formId, statusId, message) {
    var form = document.getElementById(formId);
    var status = document.getElementById(statusId);
    if (!form || !status) return;

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var emailInput = form.querySelector('input[type="email"]');
      if (!form.checkValidity()) {
        status.textContent = "Please fill in the required fields.";
        form.reportValidity();
        return;
      }
      if (emailInput && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value)) {
        status.textContent = "That email doesn't look quite right.";
        emailInput.focus();
        return;
      }
      status.textContent = message;
      form.reset();
    });
  }

  handleForm(
    "reserveForm",
    "formStatus",
    "🌊 Message sent! We'll get back to you shortly — or just paddle in."
  );
  handleForm(
    "newsForm",
    "newsStatus",
    "🤙 You're on the list — first Surf Report is on its way!"
  );

  /* ---------- Footer year ---------- */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
