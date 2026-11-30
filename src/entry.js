/* The chooser only needs the catalog. The existing entry URL also serves saved exercise routes. */
(function () {
  "use strict";
  const main = document.getElementById("main");
  document.querySelector(".skip").addEventListener("click", event => {
    event.preventDefault();
    main.focus({preventScroll:true});
    main.scrollIntoView({block:"start"});
  });
  const school = document.documentElement.dataset.olympiad;
  const olympiads = window.OLYMPIAD_CATALOG;
  const olympiad = olympiads?.[school];
  const path = () => location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(part => {
    try { return decodeURIComponent(part); } catch { return ""; }
  });

  function showLoadError(catalog) {
    const title = catalog ? "Каталог олимпиад не загрузился" : "Банк заданий не загрузился";
    const help = location.protocol === "file:"
      ? "Откройте страницу из полной папки тренажёра вместе с её файлами данных."
      : "Проверьте подключение к интернету и попробуйте ещё раз.";
    main.innerHTML = '<section class="page-title"><h1>'+title+'</h1><p>'+help+'</p>'+
      '<button type="button" class="primary">Повторить загрузку</button>'+
      (catalog ? '' : ' <a class="outline" href="#/home">Выбрать олимпиаду</a>')+'</section>';
    main.querySelector("button").addEventListener("click", () => location.reload());
  }
  if (!olympiad) {
    showLoadError(true);
    return;
  }

  const shell = window.OlympiadShell = {
    R: window.OlympiadRules, main, school, olympiad, olympiads, path,
    homeSchool: Object.keys(olympiads).find(id => olympiads[id].entry === "index.html"),
    grades: Object.keys(olympiad.grades), handlers:{}, pages:{}, filters:{},
    runHref: id => "#/run/" + encodeURIComponent(id),
    h: value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch])
  };
  main.addEventListener("click", event => {
    const button = event.target.closest("[data-do]");
    if (button && Object.hasOwn(shell.handlers,button.dataset.do)) shell.handlers[button.dataset.do](button.dataset.value,button);
  });

  function loadTrainer() {
    const assets = document.getElementById("trainer-assets").content;
    for (const link of assets.querySelectorAll("link")) document.head.append(link.cloneNode(true));
    // Download together, execute classic scripts in bank/adapter/core order, including on file://.
    return Promise.all(Array.from(assets.querySelectorAll("script"), source => new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.async = false;
      script.onload = resolve;
      script.onerror = reject;
      script.src = source.getAttribute("src");
      document.head.append(script);
    })));
  }

  let loading, trainerReady = false, navigation = 0;
  async function openRoute(reset = false) {
    if (reset && location.hash === "#main") return;
    const ticket = ++navigation;
    const [route = olympiad.defaultRoute, target, grade] = location.hash === "#main" ? [] : path();
    if (route === "home") {
      if (trainerReady) { shell.render(reset); return; }
      main.innerHTML = shell.pages.home(target, grade);
      for (const link of document.querySelectorAll(".mast nav [aria-current]")) link.removeAttribute("aria-current");
      shell.updateMast("home");
      if (reset) { main.focus({preventScroll:true}); window.scrollTo(0,0); }
      return;
    }
    if (!loading) {
      main.innerHTML = '<p role="status">Загружаем задания…</p>';
      loading = loadTrainer().then(() => { trainerReady = !!shell.render; });
    }
    try { await loading; }
    catch { if (ticket === navigation) showLoadError(false); return; }
    if (ticket !== navigation) return;
    if (trainerReady) shell.render(reset);
    else showLoadError(false);
  }
  window.addEventListener("hashchange", () => openRoute(true));
  window.addEventListener("DOMContentLoaded", () => openRoute(), {once:true});
})();
