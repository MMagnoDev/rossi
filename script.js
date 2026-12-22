(function () {
  'use strict';

  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Header scroll state */
  var header = document.getElementById('site-header');
  function syncHeader() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 40);
  }
  syncHeader();

  /* Top-to-Bottom Page Transition Curtain */
  var curtain = document.getElementById('page-curtain');
  var mainEl = document.querySelector('main');
  var isNavigating = false;

  function revealEnteredPage() {
    sessionStorage.removeItem('wb_page_transition');
    if (document.documentElement.classList.contains('is-page-entering')) {
      if (curtain && !prefersReducedMotion) {
        window.requestAnimationFrame(function () {
          window.requestAnimationFrame(function () {
            curtain.classList.add('is-leaving');
            document.documentElement.classList.remove('is-page-entering');
            if (mainEl) mainEl.classList.add('is-page-settled');
            window.setTimeout(function () {
              curtain.classList.remove('is-leaving');
            }, 680);
          });
        });
      } else {
        document.documentElement.classList.remove('is-page-entering');
        if (mainEl) mainEl.classList.add('is-page-settled');
      }
    }
  }

  revealEnteredPage();

  window.addEventListener('pageshow', function (e) {
    if (e.persisted) {
      isNavigating = false;
      document.documentElement.classList.remove('is-page-entering');
      if (curtain) {
        curtain.classList.remove('is-covering', 'is-leaving');
      }
      if (mainEl) mainEl.classList.add('is-page-settled');
    }
  });

  function isInternalPageLink(anchor) {
    if (!anchor || !anchor.href) return false;
    if (anchor.target && anchor.target !== '_self') return false;
    if (anchor.hasAttribute('download')) return false;
    var rawHref = anchor.getAttribute('href') || '';
    if (!rawHref || rawHref.charAt(0) === '#' || rawHref.indexOf('mailto:') === 0 || rawHref.indexOf('tel:') === 0) {
      return false;
    }
    try {
      var targetUrl = new URL(anchor.href, window.location.href);
      if (targetUrl.origin !== window.location.origin) return false;
      if (targetUrl.pathname === window.location.pathname && targetUrl.hash) return false;
      return true;
    } catch (err) {
      return false;
    }
  }

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var anchor = e.target.closest ? e.target.closest('a') : null;
    if (!anchor || !isInternalPageLink(anchor)) return;
    if (prefersReducedMotion || !curtain) return;

    e.preventDefault();
    if (isNavigating) return;
    isNavigating = true;

    closeMegaMenu();
    closeDrawer();

    sessionStorage.setItem('wb_page_transition', '1');
    curtain.classList.remove('is-leaving', 'is-covering');
    void curtain.offsetWidth;
    curtain.classList.add('is-covering');

    var dest = anchor.href;
    window.setTimeout(function () {
      window.location.href = dest;
    }, 500);
  });

  /* Mega-Menu Dropdown (Departamentos) */
  var deptBtn = document.getElementById('dept-dropdown-btn');
  var megaMenu = document.getElementById('mega-menu');

  function closeMegaMenu() {
    if (!deptBtn || !megaMenu) return;
    megaMenu.classList.remove('is-open');
    megaMenu.setAttribute('aria-hidden', 'true');
    deptBtn.setAttribute('aria-expanded', 'false');
    if (header) header.classList.remove('is-menu-open');
  }

  function openMegaMenu() {
    if (!deptBtn || !megaMenu) return;
    megaMenu.classList.add('is-open');
    megaMenu.setAttribute('aria-hidden', 'false');
    deptBtn.setAttribute('aria-expanded', 'true');
    if (header) header.classList.add('is-menu-open');
  }

  if (deptBtn && megaMenu) {
    deptBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var expanded = deptBtn.getAttribute('aria-expanded') === 'true';
      if (expanded) {
        closeMegaMenu();
      } else {
        openMegaMenu();
      }
    });

    document.addEventListener('click', function (e) {
      if (!megaMenu.classList.contains('is-open')) return;
      if (!megaMenu.contains(e.target) && !deptBtn.contains(e.target)) {
        closeMegaMenu();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && megaMenu.classList.contains('is-open')) {
        closeMegaMenu();
        deptBtn.focus();
      }
    });
  }

  /* Lenis smooth scroll + composite parallax */
  var lenisInstance = null;
  var parallaxEls = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));

  var heroInner = document.querySelector('.hero-inner');

  function updateParallax() {
    if (prefersReducedMotion) return;
    var vh = window.innerHeight || 900;

    if (heroInner) {
      var scrollRatio = Math.min(1, Math.max(0, window.scrollY / vh));
      heroInner.style.transform = 'translate3d(0, ' + (scrollRatio * -48).toFixed(2) + 'px, 0)';
      heroInner.style.opacity = (1 - scrollRatio * 0.55).toFixed(3);
    }

    for (var i = 0; i < parallaxEls.length; i++) {
      var el = parallaxEls[i];
      var speed = parseFloat(el.getAttribute('data-parallax')) || 0;
      var rect = el.parentElement ? el.parentElement.getBoundingClientRect() : el.getBoundingClientRect();
      var progress = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
      var offset = Math.max(-56, Math.min(56, progress * speed * -110));
      el.style.transform = 'translate3d(0, ' + offset.toFixed(2) + 'px, 0)';
    }
  }

  if (!prefersReducedMotion && typeof window.Lenis === 'function') {
    lenisInstance = new window.Lenis({
      lerp: 0.12,
      smoothWheel: true,
      wheelMultiplier: 1
    });

    lenisInstance.on('scroll', function () {
      syncHeader();
      updateParallax();
    });

    function raf(time) {
      lenisInstance.raf(time);
      window.requestAnimationFrame(raf);
    }
    window.requestAnimationFrame(raf);
  } else {
    window.addEventListener('scroll', function () {
      syncHeader();
      updateParallax();
    }, { passive: true });
    updateParallax();
  }

  /* Smooth anchor scrolling via Lenis */
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      var id = anchor.getAttribute('href');
      if (!id || id.length < 2) return;
      var target = document.querySelector(id);
      if (!target) return;
      if (lenisInstance) {
        e.preventDefault();
        lenisInstance.scrollTo(target, { offset: -76 });
      }
    });
  });

  /* Mobile navigation drawer */
  var menuToggle = document.getElementById('menu-toggle');
  var mobileDrawer = document.getElementById('mobile-drawer');

  function closeDrawer() {
    if (!menuToggle || !mobileDrawer) return;
    mobileDrawer.classList.remove('is-open');
    mobileDrawer.hidden = true;
    menuToggle.setAttribute('aria-expanded', 'false');
  }

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', function () {
      var open = menuToggle.getAttribute('aria-expanded') === 'true';
      if (open) {
        closeDrawer();
      } else {
        mobileDrawer.hidden = false;
        mobileDrawer.classList.add('is-open');
        menuToggle.setAttribute('aria-expanded', 'true');
      }
    });

    mobileDrawer.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        closeDrawer();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mobileDrawer.classList.contains('is-open')) {
        closeDrawer();
        menuToggle.focus();
      }
    });
  }

  /* Approach interactive tabs with synced CSS animationend auto-advance */
  var approachTabs = Array.prototype.slice.call(document.querySelectorAll('.approach-tab'));
  var approachStat = document.getElementById('approach-stat');
  var approachStatSub = document.getElementById('approach-stat-sub');
  var approachImage = document.getElementById('approach-image');
  var approachData = {
    'panel-conferencia': {
      stat: '1SP335897',
      sub: 'Registro ativo no Conselho Regional de Contabilidade',
      img: 'assets/abordagem-conferencia.webp',
      alt: 'Mesa de trabalho contábil com documentos impressos, caneta e óculos de leitura em luz natural'
    },
    'panel-legislacao': {
      stat: '+8 anos',
      sub: 'Prática contínua em rotinas fiscais e tributárias',
      img: 'assets/abordagem-legislacao.webp',
      alt: 'Escritório de assessoria tributária com livros jurídicos, notebook e luminária em madeira nobre'
    },
    'panel-decisao': {
      stat: '6 áreas',
      sub: 'Departamentos integrados em relatórios gerenciais',
      img: 'assets/abordagem-decisao.webp',
      alt: 'Reunião executiva analisando demonstrativos gerenciais e indicadores financeiros'
    }
  };
  var activeTabIndex = 0;

  if (approachImage) {
    Object.keys(approachData).forEach(function (k) {
      var pre = new Image();
      pre.src = approachData[k].img;
    });
  }

  function activateTab(index) {
    if (!approachTabs.length) return;
    activeTabIndex = (index + approachTabs.length) % approachTabs.length;
    var activeTab = approachTabs[activeTabIndex];
    var panelId = activeTab.getAttribute('data-panel');

    approachTabs.forEach(function (t, idx) {
      var active = idx === activeTabIndex;
      t.classList.remove('is-active');
      if (active) {
        void t.offsetWidth;
        t.classList.add('is-active');
      }
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    if (panelId && approachData[panelId]) {
      if (approachStat) approachStat.textContent = approachData[panelId].stat;
      if (approachStatSub) approachStatSub.textContent = approachData[panelId].sub;
      if (approachImage && approachImage.getAttribute('src') !== approachData[panelId].img) {
        approachImage.classList.add('is-swapping');
        window.setTimeout(function () {
          approachImage.src = approachData[panelId].img;
          approachImage.alt = approachData[panelId].alt;
          approachImage.classList.remove('is-swapping');
        }, 180);
      }
    }
  }

  approachTabs.forEach(function (tab, idx) {
    tab.addEventListener('click', function () {
      activateTab(idx);
    });
    var bar = tab.querySelector('.tab-progress');
    if (bar) {
      bar.addEventListener('animationend', function () {
        if (!prefersReducedMotion && tab.classList.contains('is-active')) {
          activateTab(activeTabIndex + 1);
        }
      });
    }
  });

  /* Services filter, auto-cycle progress bar, search & expandable scope */
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll('.filter-btn'));
  var searchInput = document.getElementById('service-search');
  var serviceItems = document.querySelectorAll('.service-item');
  var emptyState = document.getElementById('services-empty');
  var resetFiltersBtn = document.getElementById('reset-filters');
  var cycleCategories = ['contabil-fiscal', 'tributario-legal', 'pessoal-gerencial'];
  var activeCategory = 'contabil-fiscal';

  function applyServiceFilters() {
    var query = searchInput ? searchInput.value.trim().toLowerCase() : '';
    var visibleCount = 0;

    serviceItems.forEach(function (item) {
      var category = item.getAttribute('data-category') || '';
      var text = item.textContent.toLowerCase();
      var matchesCategory = activeCategory === 'todos' || category === activeCategory;
      var matchesQuery = !query || text.indexOf(query) !== -1;
      var show = matchesCategory && matchesQuery;
      item.hidden = !show;
      if (show) visibleCount += 1;
    });

    if (emptyState) {
      emptyState.hidden = visibleCount > 0;
    }
  }

  function setActiveCategory(cat) {
    activeCategory = cat;
    filterButtons.forEach(function (b) {
      var pressed = b.getAttribute('data-filter') === cat;
      b.setAttribute('aria-pressed', 'false');
      if (pressed) {
        void b.offsetWidth;
        b.setAttribute('aria-pressed', 'true');
      }
    });
    applyServiceFilters();
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var cat = btn.getAttribute('data-filter') || 'todos';
      setActiveCategory(cat);
    });

    var bar = btn.querySelector('.filter-progress');
    if (bar) {
      bar.addEventListener('animationend', function () {
        if (prefersReducedMotion) return;
        if (btn.getAttribute('aria-pressed') !== 'true') return;
        var idx = cycleCategories.indexOf(activeCategory);
        if (idx === -1) return;
        var nextCat = cycleCategories[(idx + 1) % cycleCategories.length];
        setActiveCategory(nextCat);
      });
    }
  });

  if (searchInput) {
    searchInput.addEventListener('input', function () {
      if (searchInput.value.trim()) {
        activeCategory = 'todos';
        filterButtons.forEach(function (b) {
          b.setAttribute('aria-pressed', b.getAttribute('data-filter') === 'todos' ? 'true' : 'false');
        });
      }
      applyServiceFilters();
    });
  }

  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', function () {
      if (searchInput) searchInput.value = '';
      setActiveCategory('todos');
      if (searchInput) searchInput.focus();
    });
  }

  applyServiceFilters();

  document.querySelectorAll('.service-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var targetId = btn.getAttribute('aria-controls');
      var panel = targetId ? document.getElementById(targetId) : null;
      if (!panel) return;
      var expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
      panel.hidden = expanded;
      btn.textContent = expanded ? 'Ver escopo técnico' : 'Ocultar escopo';
    });
  });

  /* Calculadora Tributária (CLT vs MEI vs Simples Nacional vs Lucro Presumido) */
  var calcRevenue = document.getElementById('calc-revenue');
  var calcRange = document.getElementById('calc-range');
  var calcActivity = document.getElementById('calc-activity');
  var calcBestRegime = document.getElementById('calc-best-regime');
  var calcBestNote = document.getElementById('calc-best-note');
  var calcCta = document.getElementById('calc-cta');
  var brlFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

  function formatBRL(v) {
    return brlFormatter.format(Math.max(0, Math.round(v)));
  }

  function calcINSS(salary) {
    var brackets = [
      { limit: 1518.00, rate: 0.075 },
      { limit: 2793.88, rate: 0.09 },
      { limit: 4190.83, rate: 0.12 },
      { limit: 8157.41, rate: 0.14 }
    ];
    var total = 0;
    var prev = 0;
    for (var i = 0; i < brackets.length; i++) {
      if (salary <= prev) break;
      var taxable = Math.min(salary, brackets[i].limit) - prev;
      total += taxable * brackets[i].rate;
      prev = brackets[i].limit;
    }
    return total;
  }

  function calcIRRF(base) {
    if (base <= 2259.20) return 0;
    if (base <= 2826.65) return Math.max(0, base * 0.075 - 169.44);
    if (base <= 3751.05) return Math.max(0, base * 0.15 - 381.44);
    if (base <= 4664.68) return Math.max(0, base * 0.225 - 662.77);
    return Math.max(0, base * 0.275 - 896.00);
  }

  function calcSimplesRate(rbt12, anexo) {
    var tables = {
      'comercio': [
        { max: 180000, rate: 0.04, ded: 0 },
        { max: 360000, rate: 0.073, ded: 5940 },
        { max: 720000, rate: 0.095, ded: 13860 },
        { max: 1800000, rate: 0.107, ded: 22500 },
        { max: 3600000, rate: 0.143, ded: 87300 },
        { max: 4800000, rate: 0.19, ded: 378000 }
      ],
      'servicos-iii': [
        { max: 180000, rate: 0.06, ded: 0 },
        { max: 360000, rate: 0.112, ded: 9360 },
        { max: 720000, rate: 0.135, ded: 17640 },
        { max: 1800000, rate: 0.16, ded: 35640 },
        { max: 3600000, rate: 0.21, ded: 125640 },
        { max: 4800000, rate: 0.33, ded: 648000 }
      ],
      'servicos-v': [
        { max: 180000, rate: 0.155, ded: 0 },
        { max: 360000, rate: 0.18, ded: 4500 },
        { max: 720000, rate: 0.195, ded: 9900 },
        { max: 1800000, rate: 0.205, ded: 17100 },
        { max: 3600000, rate: 0.23, ded: 62100 },
        { max: 4800000, rate: 0.305, ded: 540000 }
      ]
    };
    var rows = tables[anexo] || tables['servicos-iii'];
    var r = Math.max(1, rbt12);
    for (var i = 0; i < rows.length; i++) {
      if (r <= rows[i].max || i === rows.length - 1) {
        return Math.max(0.04, (r * rows[i].rate - rows[i].ded) / r);
      }
    }
    return 0.06;
  }

  function updateCalculator() {
    if (!calcRevenue || !calcActivity) return;
    var rev = Math.max(0, parseFloat(calcRevenue.value) || 0);
    var act = calcActivity.value;

    if (rev <= 0) {
      ['clt', 'mei', 'simples', 'presumido'].forEach(function (k) {
        document.getElementById('tax-' + k).textContent = 'R$ 0';
        document.getElementById('rate-' + k).textContent = '0%';
        document.getElementById('net-' + k).textContent = 'R$ 0';
        var card = document.querySelector('.calc-card[data-regime="' + k + '"]');
        if (card) card.classList.remove('is-best', 'is-ineligible');
      });
      if (calcBestRegime) calcBestRegime.textContent = 'Informe um valor';
      if (calcBestNote) calcBestNote.textContent = 'Digite um faturamento mensal acima de R$ 0 para comparar os regimes.';
      return;
    }

    var inssClt = calcINSS(rev);
    var irrfClt = calcIRRF(rev - inssClt);
    var taxClt = inssClt + irrfClt;
    var netClt = rev - taxClt;

    var meiEligible = rev <= 6750;
    var taxMei = meiEligible ? (act === 'comercio' ? 76.90 : 80.90) : 0;
    var netMei = meiEligible ? Math.max(0, rev - taxMei) : 0;

    var simplesRate = calcSimplesRate(rev * 12, act);
    var proLaboreInss = 1518 * 0.11;
    var taxSimples = rev * simplesRate + proLaboreInss;
    var netSimples = Math.max(0, rev - taxSimples);

    var presumidoRate = act === 'comercio' ? 0.0593 : 0.1433;
    var taxPresumido = rev * presumidoRate + proLaboreInss;
    var netPresumido = Math.max(0, rev - taxPresumido);

    var results = [
      { key: 'clt', name: 'CLT', tax: taxClt, net: netClt, eligible: true, badge: 'Pessoa Física' },
      { key: 'mei', name: 'MEI', tax: taxMei, net: netMei, eligible: meiEligible, badge: meiEligible ? 'Elegível' : 'Acima do teto' },
      { key: 'simples', name: 'Simples Nacional', tax: taxSimples, net: netSimples, eligible: true, badge: act === 'comercio' ? 'Anexo I' : (act === 'servicos-v' ? 'Anexo V' : 'Anexo III') },
      { key: 'presumido', name: 'Lucro Presumido', tax: taxPresumido, net: netPresumido, eligible: true, badge: act === 'comercio' ? 'Federais' : 'Federais + ISS' }
    ];

    var best = results[0];
    results.forEach(function (r) {
      if (r.eligible && r.net > best.net) best = r;
    });

    results.forEach(function (r) {
      var card = document.querySelector('.calc-card[data-regime="' + r.key + '"]');
      var badge = document.getElementById('badge-' + r.key);
      if (badge) badge.textContent = r.key === best.key ? 'Mais vantajoso' : r.badge;
      if (card) {
        card.classList.toggle('is-best', r.key === best.key);
        card.classList.toggle('is-ineligible', !r.eligible);
      }
      if (!r.eligible) {
        document.getElementById('tax-' + r.key).textContent = 'Indisponível';
        document.getElementById('rate-' + r.key).textContent = '—';
        document.getElementById('net-' + r.key).textContent = 'Acima de R$ 6.750';
      } else {
        document.getElementById('tax-' + r.key).textContent = formatBRL(r.tax);
        document.getElementById('rate-' + r.key).textContent = ((r.tax / rev) * 100).toFixed(1).replace('.', ',') + '%';
        document.getElementById('net-' + r.key).textContent = formatBRL(r.net);
      }
    });

    if (calcBestRegime) calcBestRegime.textContent = best.name;
    var diffClt = best.net - netClt;
    if (calcBestNote) {
      calcBestNote.textContent = diffClt > 50
        ? 'Economia estimada de ' + formatBRL(diffClt) + '/mês (' + formatBRL(diffClt * 12) + '/ano) frente à CLT.'
        : 'Estimativa orientativa sujeita à análise de pró-labore, Fator R e ISS municipal.';
    }
  }

  if (calcRevenue && calcRange && calcActivity) {
    calcRevenue.addEventListener('input', function () {
      var v = Math.min(100000, Math.max(1500, parseFloat(calcRevenue.value) || 1500));
      calcRange.value = v;
      updateCalculator();
    });
    calcRange.addEventListener('input', function () {
      calcRevenue.value = calcRange.value;
      updateCalculator();
    });
    calcActivity.addEventListener('change', updateCalculator);
    updateCalculator();
  }

  if (calcCta) {
    calcCta.addEventListener('click', function () {
      var deptSelect = document.getElementById('departamento');
      if (deptSelect) deptSelect.value = 'tributario';
    });
  }

  /* Progressive reveal on scroll */
  var reveals = document.querySelectorAll('.reveal');
  if (!prefersReducedMotion && 'IntersectionObserver' in window && reveals.length) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

    reveals.forEach(function (el) {
      observer.observe(el);
    });
  } else {
    reveals.forEach(function (el) {
      el.classList.add('is-visible');
    });
  }

  /* Consultation form */
  var form = document.getElementById('contact-form');
  var submitBtn = document.getElementById('submit-btn');
  var submitSpinner = document.getElementById('submit-spinner');
  var submitLabel = document.getElementById('submit-label');
  var formStatus = document.getElementById('form-status');
  var formStatusText = document.getElementById('form-status-text');
  var formResetBtn = document.getElementById('form-reset-btn');

  function setFieldError(id, msg) {
    var input = document.getElementById(id);
    var errEl = document.getElementById('err-' + id);
    if (input) {
      if (msg) {
        input.setAttribute('aria-invalid', 'true');
      } else {
        input.removeAttribute('aria-invalid');
      }
    }
    if (errEl) {
      errEl.textContent = msg || '';
    }
  }

  function showStatus(msg, isError) {
    if (!formStatus || !formStatusText) return;
    formStatusText.textContent = msg;
    formStatus.classList.toggle('is-error', Boolean(isError));
    formStatus.hidden = false;
  }

  function setLoading(loading) {
    if (!submitBtn || !submitSpinner || !submitLabel) return;
    submitBtn.disabled = loading;
    submitSpinner.hidden = !loading;
    submitLabel.textContent = loading ? 'Enviando…' : 'Enviar solicitação';
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (formStatus) formStatus.hidden = true;

      var nome = document.getElementById('nome');
      var email = document.getElementById('email');
      var depto = document.getElementById('departamento');
      var msg = document.getElementById('mensagem');

      var firstInvalid = null;

      if (!nome.value.trim()) {
        setFieldError('nome', 'Informe seu nome completo.');
        firstInvalid = firstInvalid || nome;
      } else {
        setFieldError('nome', '');
      }

      var emailVal = email.value.trim();
      if (!emailVal || emailVal.indexOf('@') === -1 || emailVal.indexOf('.') === -1) {
        setFieldError('email', 'Informe um e-mail válido.');
        firstInvalid = firstInvalid || email;
      } else {
        setFieldError('email', '');
      }

      if (!depto.value) {
        setFieldError('departamento', 'Selecione o departamento de interesse.');
        firstInvalid = firstInvalid || depto;
      } else {
        setFieldError('departamento', '');
      }

      if (!msg.value.trim() || msg.value.trim().length < 10) {
        setFieldError('mensagem', 'Descreva brevemente sua demanda (mínimo de 10 caracteres).');
        firstInvalid = firstInvalid || msg;
      } else {
        setFieldError('mensagem', '');
      }

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      var endpoint = (form.getAttribute('data-endpoint') || '').trim();
      setLoading(true);

      if (!endpoint) {
        window.setTimeout(function () {
          setLoading(false);
          showStatus('Nenhuma mensagem foi enviada: este formulário ainda não está conectado a um servidor de recebimento.', true);
        }, 350);
        return;
      }

      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: nome.value.trim(),
          email: emailVal,
          empresa: (document.getElementById('empresa').value || '').trim(),
          departamento: depto.value,
          mensagem: msg.value.trim()
        })
      })
        .then(function (res) {
          if (!res.ok) throw new Error('Falha no servidor (' + res.status + ')');
          setLoading(false);
          form.reset();
          showStatus('Solicitação recebida pela equipe da Rossi Contabilidade.', false);
        })
        .catch(function (err) {
          setLoading(false);
          showStatus('Não foi possível enviar a solicitação (' + err.message + '). Tente novamente.', true);
        });
    });

    if (formResetBtn) {
      formResetBtn.addEventListener('click', function () {
        if (formStatus) formStatus.hidden = true;
      });
    }
  }
})();
