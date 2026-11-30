(function () {
  "use strict";
  const app = window.OlympiadApp;
  if (!app) return;

  const folder = "https://vos.olimpiada.ru/upload/files/Arhive_tasks/2024-25/reg/chin/";
  app.pages.sources = () => `
    <section class="page-title"><h1>Источники и материалы</h1><p>ВсОШ по китайскому языку</p></section>
    <section><h2>Задания по сезонам</h2>
      <p><a href="https://vserosolimp.edsoo.ru/china" target="_blank" rel="noopener">Федеральный архив заданий и методических материалов</a></p>
      <ul class="source-list">${app.years.map(year => `<li><a href="https://olimpiada.ru/activity/5303/tasks/${year.slice(0, 4)}" target="_blank" rel="noopener">Китайский язык · ${app.h(app.R.year(year))}</a></li>`).join("")}</ul>
    </section>
    <section><h2>Доступность материалов</h2>
      <p>Финал 2019/20 отменили. Для устного регионального тура 2020/21 удалось найти <a href="https://vos.olimpiada.ru/upload/files/Arhive_tasks/2020-21/reg/chin/krit-chin-9-11-ustn-reg-20-21.pdf" target="_blank" rel="noopener">критерии жюри</a>. Бланк с темой пока отсутствует.</p>
      <p>Аудирование финалов 2016/17 и 2017/18 можно выполнить по официальным расшифровкам. У финалов 2015/16 и 2020/21 отсутствуют и запись, и расшифровка.</p>
    </section>
    <section><h2>Региональный этап 2024/25 · 9–11 классы</h2>
      <ul class="source-list">
        <li><a href="${folder}tasks-chin-9-11-test-pism-reg-24-25.pdf" target="_blank" rel="noopener">Бланк заданий</a></li>
        <li><a href="${folder}anskrit-chin-9-11-test-pism-reg-24-25.pdf" target="_blank" rel="noopener">Ключи и критерии</a></li>
      </ul>
    </section>${app.sourceFileList()}`;
})();
