(function () {
  "use strict";

  /* ---------- утилиты ---------- */
  var CART_KEY = "bh_cart";
  var DELIVERY_FEE = 300;
  var FREE_FROM = 1500;

  function money(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₽";
  }

  function digits(s) {
    return String(s || "").replace(/\D/g, "");
  }

  function loadCart() {
    try {
      var v = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
      return Array.isArray(v) ? v : [];
    } catch (e) {
      return [];
    }
  }

  var cart = loadCart();

  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (e) {}
  }

  function count() {
    return cart.reduce(function (s, i) {
      return s + i.qty;
    }, 0);
  }

  function subtotal() {
    return cart.reduce(function (s, i) {
      return s + i.qty * i.price;
    }, 0);
  }

  function deliveryMethod() {
    var r = document.querySelector('input[name="delivery"]:checked');
    return r ? r.value : "pickup";
  }

  function deliveryFee() {
    if (deliveryMethod() !== "delivery") return 0;
    return subtotal() >= FREE_FROM ? 0 : DELIVERY_FEE;
  }

  function total() {
    return subtotal() + deliveryFee();
  }

  /* ---------- мобильное меню ---------- */
  var burger = document.getElementById("burger");
  var nav = document.getElementById("nav");
  if (burger && nav) {
    burger.addEventListener("click", function () {
      nav.classList.toggle("open");
      burger.classList.toggle("active");
    });
    Array.prototype.forEach.call(nav.querySelectorAll("a"), function (a) {
      a.addEventListener("click", function () {
        nav.classList.remove("open");
        burger.classList.remove("active");
      });
    });
  }

  /* ---------- табы меню ---------- */
  Array.prototype.forEach.call(document.querySelectorAll("[data-tabs]"), function (box) {
    var tabs = box.querySelectorAll("[data-tab]");
    var panels = box.querySelectorAll("[data-panel]");
    Array.prototype.forEach.call(tabs, function (tab) {
      tab.addEventListener("click", function () {
        var key = tab.getAttribute("data-tab");
        Array.prototype.forEach.call(tabs, function (t) {
          t.classList.toggle("is-active", t === tab);
        });
        Array.prototype.forEach.call(panels, function (p) {
          p.classList.toggle("is-active", p.getAttribute("data-panel") === key);
        });
      });
    });
  });

  /* ---------- открытие вкладки меню по якорю (#burgers, #snack…) ---------- */
  function activateTabByHash() {
    var box = document.querySelector("[data-tabs]");
    if (!box || !location.hash) return;
    var tab = box.querySelector('[data-tab="' + location.hash.slice(1) + '"]');
    if (tab) tab.click();
  }

  /* ---------- корзина: отрисовка ---------- */
  var placed = false;

  function renderDrawer() {
    var list = document.querySelector("[data-cart-items]");
    if (!list) return;
    if (!cart.length) {
      list.innerHTML = '<div class="cart-empty">Пока пусто — добавьте бургер из меню.</div>';
      return;
    }
    list.innerHTML = "";
    cart.forEach(function (item, idx) {
      var row = document.createElement("div");
      row.className = "cart-item";
      row.innerHTML =
        '<div class="cart-item__info"><b>' +
        item.name +
        "</b><span>" +
        money(item.price) +
        " × " +
        item.qty +
        '</span></div><div class="cart-item__ctrl"><button type="button" data-minus="' +
        idx +
        '" aria-label="Убрать одну порцию">−</button><span>' +
        item.qty +
        '</span><button type="button" data-plus="' +
        idx +
        '" aria-label="Добавить порцию">+</button></div>';
      list.appendChild(row);
    });
  }

  function renderSummary() {
    var list = document.querySelector("[data-summary-list]");
    if (!list) return;
    if (!cart.length) {
      list.innerHTML = '<div class="cart-empty">Корзина пуста.</div>';
    } else {
      list.innerHTML = "";
      cart.forEach(function (item) {
        var row = document.createElement("div");
        row.className = "summary-item";
        row.innerHTML =
          "<span>" +
          item.name +
          ' <span class="qty">× ' +
          item.qty +
          "</span></span><b>" +
          money(item.price * item.qty) +
          "</b>";
        list.appendChild(row);
      });
    }
    var sub = document.querySelector("[data-summary-subtotal]");
    var del = document.querySelector("[data-summary-delivery]");
    var tot = document.querySelector("[data-summary-total]");
    if (sub) sub.textContent = money(subtotal());
    if (del) {
      if (!cart.length) del.textContent = "—";
      else if (deliveryMethod() !== "delivery") del.textContent = "самовывоз";
      else del.textContent = deliveryFee() ? money(DELIVERY_FEE) : "бесплатно";
    }
    if (tot) tot.textContent = money(total());

    var payTotal = document.querySelector("[data-pay-total]");
    if (payTotal) payTotal.textContent = money(total());

    var emptyBox = document.querySelector("[data-checkout-empty]");
    var content = document.querySelector("[data-checkout-content]");
    if (emptyBox && content && !placed) {
      var empty = !cart.length;
      emptyBox.classList.toggle("hidden", !empty);
      content.classList.toggle("hidden", empty);
    }
  }

  function renderAll() {
    var n = count();
    Array.prototype.forEach.call(document.querySelectorAll("[data-cart-count]"), function (el) {
      el.textContent = n;
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-cart-total]"), function (el) {
      el.textContent = money(subtotal());
    });
    var floating = document.querySelector(".floating-cart");
    if (floating) floating.classList.toggle("show", n > 0);
    renderDrawer();
    renderSummary();
  }

  /* ---------- корзина: действия ---------- */
  var toastTimer = null;
  function toast(text) {
    var el = document.querySelector(".toast");
    if (!el) {
      el = document.createElement("div");
      el.className = "toast";
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("show");
    }, 1800);
  }

  function addItem(dataset) {
    var id = dataset.id || dataset.name;
    var found = cart.filter(function (i) {
      return i.id === id;
    })[0];
    if (found) {
      found.qty += 1;
    } else {
      cart.push({
        id: id,
        name: dataset.name,
        price: parseInt(dataset.price, 10),
        qty: 1,
      });
    }
    saveCart();
    renderAll();
    toast("Добавлено: " + dataset.name);
  }

  Array.prototype.forEach.call(document.querySelectorAll(".js-add"), function (btn) {
    btn.addEventListener("click", function () {
      addItem(btn.dataset);
    });
  });

  var panel = document.querySelector("[data-cart-panel]");
  var overlay = document.querySelector("[data-cart-overlay]");

  function openCart(open) {
    if (!panel) return;
    panel.classList.toggle("open", open);
    if (overlay) overlay.classList.toggle("show", open);
    document.body.classList.toggle("cart-open", open);
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-cart-toggle]"), function (btn) {
    btn.addEventListener("click", function () {
      openCart(true);
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-cart-close]"), function (btn) {
    btn.addEventListener("click", function () {
      openCart(false);
    });
  });
  if (overlay) {
    overlay.addEventListener("click", function () {
      openCart(false);
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") openCart(false);
  });

  if (panel) {
    panel.addEventListener("click", function (e) {
      var plus = e.target.closest("[data-plus]");
      var minus = e.target.closest("[data-minus]");
      if (!plus && !minus) return;
      if (plus) {
        cart[parseInt(plus.dataset.plus, 10)].qty += 1;
      } else {
        var i = parseInt(minus.dataset.minus, 10);
        cart[i].qty -= 1;
        if (cart[i].qty <= 0) cart.splice(i, 1);
      }
      saveCart();
      renderAll();
    });
  }

  /* ---------- оформление заказа ---------- */
  var checkoutForm = document.getElementById("checkout-form");
  var paymentForm = document.getElementById("payment-form");
  var successBox = document.querySelector("[data-checkout-success]");

  function setStep(n) {
    Array.prototype.forEach.call(document.querySelectorAll("[data-step-chip]"), function (chip) {
      var s = parseInt(chip.getAttribute("data-step-chip"), 10);
      chip.classList.toggle("is-active", s === n);
      chip.classList.toggle("is-done", s < n);
    });
  }

  function showError(box, show) {
    if (box) box.classList.toggle("show", show);
  }

  function mark(el, bad) {
    if (el) el.classList.toggle("error", !!bad);
  }

  if (checkoutForm && paymentForm && successBox) {
    var addressWrap = checkoutForm.querySelector(".js-address-fields");
    var addressInput = document.getElementById("co-address");

    function syncDelivery() {
      var delivery = deliveryMethod() === "delivery";
      if (addressWrap) addressWrap.classList.toggle("hidden", !delivery);
      if (addressInput) addressInput.required = delivery;
      renderSummary();
    }

    Array.prototype.forEach.call(document.querySelectorAll('input[name="delivery"]'), function (r) {
      r.addEventListener("change", syncDelivery);
    });

    syncDelivery();

    Array.prototype.forEach.call(checkoutForm.querySelectorAll("input, textarea"), function (el) {
      el.addEventListener("input", function () {
        el.classList.remove("error");
      });
    });

    checkoutForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = document.getElementById("co-name");
      var phone = document.getElementById("co-phone");
      var email = document.getElementById("co-email");
      var bad = false;

      if (!name.value.trim() || name.value.trim().length < 2) {
        mark(name, true);
        bad = true;
      }
      if (digits(phone.value).length < 10) {
        mark(phone, true);
        bad = true;
      }
      if (email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
        mark(email, true);
        bad = true;
      }
      if (deliveryMethod() === "delivery" && (!addressInput || addressInput.value.trim().length < 5)) {
        mark(addressInput, true);
        bad = true;
      }

      showError(checkoutForm.querySelector("[data-form-error]"), bad);
      if (bad) {
        var first = checkoutForm.querySelector(".error");
        if (first) first.focus();
        return;
      }

      checkoutForm.classList.add("hidden");
      paymentForm.classList.remove("hidden");
      setStep(2);
      renderSummary();
      paymentForm.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    /* --- оплата (демо) --- */
    var cardNumber = document.getElementById("card-number");
    var cardExp = document.getElementById("card-exp");
    var cardCvc = document.getElementById("card-cvc");
    var cardHolder = document.getElementById("card-holder");
    var payBtn = document.getElementById("pay-btn");
    var payError = paymentForm.querySelector("[data-pay-error]");

    if (cardNumber) {
      cardNumber.addEventListener("input", function () {
        var d = digits(cardNumber.value).slice(0, 16);
        cardNumber.value = d.replace(/(\d{4})(?=\d)/g, "$1 ");
      });
    }
    if (cardExp) {
      cardExp.addEventListener("input", function () {
        var d = digits(cardExp.value).slice(0, 4);
        cardExp.value = d.length > 2 ? d.slice(0, 2) + "/" + d.slice(2) : d;
      });
    }
    if (cardCvc) {
      cardCvc.addEventListener("input", function () {
        cardCvc.value = digits(cardCvc.value).slice(0, 3);
      });
    }

    Array.prototype.forEach.call(paymentForm.querySelectorAll("input"), function (el) {
      el.addEventListener("input", function () {
        el.classList.remove("error");
      });
    });

    var fillTest = document.getElementById("fill-test-card");
    if (fillTest) {
      fillTest.addEventListener("click", function () {
        cardNumber.value = "4242 4242 4242 4242";
        cardExp.value = "12/29";
        cardCvc.value = "123";
        cardHolder.value = "IVAN IVANOV";
        [cardNumber, cardExp, cardCvc, cardHolder].forEach(function (el) {
          el.classList.remove("error");
        });
        showError(payError, false);
      });
    }

    paymentForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var bad = false;
      if (digits(cardNumber.value).length !== 16) {
        mark(cardNumber, true);
        bad = true;
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExp.value.trim())) {
        mark(cardExp, true);
        bad = true;
      }
      if (digits(cardCvc.value).length !== 3) {
        mark(cardCvc, true);
        bad = true;
      }
      showError(payError, bad);
      if (bad) return;

      if (payBtn.disabled) return;
      payBtn.disabled = true;
      var original = payBtn.innerHTML;
      payBtn.textContent = "Обработка платежа…";

      setTimeout(function () {
        placed = true;
        var orderNo = "BH-" + String(Math.floor(100000 + Math.random() * 900000));
        var orderNumEl = document.querySelector("[data-order-num]");
        if (orderNumEl) orderNumEl.textContent = orderNo;

        var text = document.querySelector("[data-success-text]");
        if (text) {
          text.textContent =
            deliveryMethod() === "delivery"
              ? "Курьер свяжется с вами по телефону перед доставкой. Оплата прошла в тестовом режиме."
              : "Заказ будет ждать вас по адресу: Староваганьковский пер., 19с3. Мы позвоним для подтверждения. Оплата прошла в тестовом режиме.";
        }

        cart = [];
        saveCart();

        var emptyBox = document.querySelector("[data-checkout-empty]");
        var content = document.querySelector("[data-checkout-content]");
        if (emptyBox) emptyBox.classList.add("hidden");
        if (content) content.classList.add("hidden");
        successBox.classList.remove("hidden");
        setStep(3);
        renderAll();
        window.scrollTo({ top: 0, behavior: "smooth" });
        payBtn.disabled = false;
        payBtn.innerHTML = original;
      }, 1300);
    });
  }

  activateTabByHash();
  window.addEventListener("hashchange", activateTabByHash);
  /* ---------- PWA: установка приложения ---------- */
  var installPrompt = null;
  var installBanner = document.querySelector("[data-install-banner]");
  var installModal = document.querySelector("[data-install-modal]");

  function isStandalone() {
    return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
  }

  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }

  function installDismissed() {
    try {
      return localStorage.getItem("bh_install_dismissed") === "1";
    } catch (e) {
      return false;
    }
  }

  function hideInstallBanner() {
    if (!installBanner) return;
    installBanner.hidden = true;
    document.body.classList.remove("install-banner-on");
  }

  function showInstallBanner() {
    if (!installBanner || isStandalone() || installDismissed()) return;
    installBanner.hidden = false;
    document.body.classList.add("install-banner-on");
  }

  function openInstallModal() {
    if (!installModal) return;
    var ios = isIOS();
    var a = installModal.querySelector("[data-install-steps-android]");
    var i = installModal.querySelector("[data-install-steps-ios]");
    if (a) a.hidden = ios;
    if (i) i.hidden = !ios;
    installModal.hidden = false;
  }

  function closeInstallModal() {
    if (installModal) installModal.hidden = true;
  }

  function promptInstall() {
    if (installPrompt) {
      var p = installPrompt;
      installPrompt = null;
      p.prompt();
      if (p.userChoice) {
        p.userChoice.then(function (res) {
          if (res && res.outcome === "accepted") hideInstallBanner();
        }).catch(function () {});
      }
    } else {
      openInstallModal();
    }
  }

  if (isStandalone()) document.documentElement.classList.add("is-standalone");

  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    installPrompt = e;
    showInstallBanner();
  });

  window.addEventListener("appinstalled", function () {
    installPrompt = null;
    hideInstallBanner();
    try {
      localStorage.setItem("bh_install_dismissed", "1");
    } catch (e) {}
  });

  if (installBanner) {
    var installAction = installBanner.querySelector("[data-install-action]");
    if (installAction) installAction.addEventListener("click", promptInstall);
    var installClose = installBanner.querySelector("[data-install-close]");
    if (installClose) {
      installClose.addEventListener("click", function () {
        hideInstallBanner();
        try {
          localStorage.setItem("bh_install_dismissed", "1");
        } catch (e) {}
      });
    }
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-install-open]"), function (btn) {
    btn.addEventListener("click", function () {
      if (installPrompt) promptInstall();
      else openInstallModal();
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll("[data-install-close-modal]"), function (btn) {
    btn.addEventListener("click", closeInstallModal);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeInstallModal();
  });

  // iOS Safari не умеет beforeinstallprompt — покажем баннер сами
  if (isIOS() && !isStandalone() && !installDismissed()) {
    setTimeout(function () {
      if (!installPrompt) showInstallBanner();
    }, 6000);
  }

  /* ---------- PWA: service worker и обновления ---------- */
  var swRegistration = null;
  var updateRequested = false;
  var updateBar = document.querySelector("[data-update-bar]");

  if (updateBar) {
    var updateReload = updateBar.querySelector("[data-update-reload]");
    if (updateReload) {
      updateReload.addEventListener("click", function () {
        if (swRegistration && swRegistration.waiting) {
          updateRequested = true;
          swRegistration.waiting.postMessage({ type: "SKIP_WAITING" });
        } else {
          location.reload();
        }
      });
    }
  }

  if ("serviceWorker" in navigator && location.protocol === "https:" && location.hostname !== "appassets.local") {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").then(function (reg) {
        swRegistration = reg;
        if (reg.waiting && navigator.serviceWorker.controller && updateBar) updateBar.hidden = false;
        reg.addEventListener("updatefound", function () {
          var nw = reg.installing;
          if (!nw) return;
          nw.addEventListener("statechange", function () {
            if (nw.state === "installed" && navigator.serviceWorker.controller && updateBar) {
              updateBar.hidden = false;
            }
          });
        });
      }).catch(function () {});
      navigator.serviceWorker.addEventListener("controllerchange", function () {
        if (updateRequested) location.reload();
      });
    });
  }

  renderAll();
})();
