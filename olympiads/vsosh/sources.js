(function () {
  "use strict";
  const app = window.OlympiadApp;
  if (!app) return;

  const folder = "https://vos.olimpiada.ru/upload/files/Arhive_tasks/2024-25/reg/chin/";
  app.pages.sources = () => `
    <section class="page-title"><h1>Источники и материалы</h1><p>ВсОШ по китайскому языку</p></section>
    <section><h2>Региональный этап 2024/25 · 9–11 классы</h2>
      <ul class="source-list">
        <li><a href="${folder}tasks-chin-9-11-test-pism-reg-24-25.pdf" target="_blank" rel="noopener">Бланк заданий</a></li>
        <li><a href="${folder}anskrit-chin-9-11-test-pism-reg-24-25.pdf" target="_blank" rel="noopener">Ключи и критерии</a></li>
      </ul>
    </section>${app.sourceFileList()}`;
})();
