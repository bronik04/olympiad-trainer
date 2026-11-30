(function () {
  "use strict";
  const app = window.OlympiadApp;
  if (!app) return;

  // The learner can also type, paste, or edit any part of the same answer.
  app.exerciseView ??= {};
  function tokenBank(task, locked) {
    const {tokens} = task.layout;
    if (!tokens?.length) return;
    const stem = task.layout.parts?.[0]?.stem;
    const buttons = tokens.map(token =>
      app.button("hse-insert", token, "format-button", token, locked ? "disabled" : "")
    );
    return (stem ? '<div class="part-stem" lang="zh-Hans">'+app.h(stem)+'</div>' : "") +
      '<div class="format-bank" lang="zh-Hans" role="group" aria-label="Фрагменты для ответа">'+buttons.join("")+'</div>';
  }
  app.exerciseView.wordBank = (task, value, locked) => tokenBank(task, locked);
  app.exerciseView.stem = (task, renderStem, part, locked) => {
    if (task.mode === "self") return tokenBank(task, locked);
  };
  app.handlers["hse-insert"] = (token, button) => {
    const block = button.closest("[data-item], .interactive");
    const field = block?.querySelector("[data-response]");
    if (!field || field.readOnly || button.disabled) return;
    field.setRangeText(token, field.selectionStart, field.selectionEnd, "end");
    field.dispatchEvent(new Event("input", {bubbles:true}));
  };

  const archive = "https://olymp.hse.ru/mirror/pubs/share/";
  app.pages.sources = () => `
    <section class="page-title"><h1>Источники и материалы</h1><p>Высшая проба по китайскому языку</p></section>
    <section><h2>Заключительный этап 2025/26 · 11 класс</h2>
      <p>Время по регламенту ВШЭ — 180 минут. Аудирование — 40 минут и 25 баллов, знание языка — 50 минут и 45 баллов, письменная часть — 90 минут и 30 баллов. Тренажёр показывает результат по пунктам. Для оценки по 100-балльной шкале используются критерии ВШЭ.</p>
      <ul class="source-list">
        <li><a href="${archive}1128782649.pdf" target="_blank" rel="noopener">Бланк заданий ВШЭ</a></li>
        <li><a href="${archive}1134690625.pdf" target="_blank" rel="noopener">Ответы и критерии ВШЭ</a></li>
        <li><a href="${archive}1128782652.mp3" target="_blank" rel="noopener">Полная аудиозапись ВШЭ</a></li>
      </ul>
      <p>Краткие пояснения и дополнительные формулировки ответов подготовлены для тренажёра. Схема написания 撇 использует контуры Hanzi Writer Data / Make Me a Hanzi. <a href="assets/components/ARPHICPL.txt">Лицензия Arphic Public License</a>.</p>
    </section>${app.sourceFileList()}`;
})();
