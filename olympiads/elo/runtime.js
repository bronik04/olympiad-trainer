(function () {
  "use strict";
  const app = window.OlympiadApp;
  if (!app) return;

  const explanations = [window.EloNumbersStrokes, window.EloVocabulary, window.EloPhonetics,
    window.EloListening, window.EloReading, window.EloExplanations];
  app.describeSolution = (task, index, answer) => {
    for (const provider of explanations) {
      const note = provider?.describe(task, index, answer);
      if (note) return note;
    }
  };

  const videos = [
    ["2025/26 · Отборочный этап · 9 и 10–11 классы", "https://disk.yandex.ru/i/ZDL09ZW69j4bkw"],
    ["2025/26 · Заключительный этап · 9 и 10–11 классы", "https://disk.yandex.ru/i/VTiSzg-tKmCQ5Q"],
    ["2025/26 · Заключительный этап · 7–8 классы", "https://disk.yandex.ru/i/SMKygfYLcPoxug"],
    ["2024/25 · Заключительный этап · 10–11 классы", "https://disk.yandex.ru/i/VZ-ejMDrP1bYFw"]
  ];
  app.pages.sources = () => {
    const intro = app.bank.siteOnly
      ? "Задания и записи для аудирования взяты из материалов ЕЛО по китайскому языку."
      : "Оригинальные бланки, ответы, критерии и аудиозаписи из архива ЕЛО по китайскому языку.";
    const videoLinks = videos.map(([label, url]) =>
      '<li><a href="'+url+'" target="_blank" rel="noopener">'+app.h(label)+'</a></li>').join("");
    return '<section class="page-title"><h1>Источники и материалы</h1><p>'+intro+'</p></section>'+
      '<div class="sources-intro"><div><h2>Архив организаторов</h2><p>'+
      '<a href="https://elo.linguanet.ru/" target="_blank" rel="noopener">Сайт ЕЛО МГЛУ</a> · '+
      '<a href="https://disk.yandex.ru/d/w2EN19ckpMFUZw" target="_blank" rel="noopener">Архив МГЛУ</a> · '+
      '<a href="https://olimpiada.ru/activity/5003/tasks" target="_blank" rel="noopener">Олимпиада.ру</a></p></div>'+
      '<details><summary>Видеоразборы МГЛУ</summary><ul>'+videoLinks+'</ul></details></div>'+
      '<p class="source-credit">Контуры иероглифов — Hanzi Writer Data, Make Me a Hanzi и Arphic Technology. '+
      '<a href="assets/components/ARPHICPL.txt">Лицензия Arphic Public License</a>.</p>'+app.sourceFileList();
  };
})();
