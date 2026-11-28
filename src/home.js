(function () {
  "use strict";
  const app = window.EloApp;
  if (!app) return;
  const grades = ["7", "8", "9", "10", "11"];
  app.grades = grades;
  let selected = "8";

  function total(grade) {
    const count = app.papers.filter(paper => app.R.matches(paper, {grade})).length;
    return app.R.numeral(count, ["вариант", "варианта", "вариантов"]) + " в архиве";
  }

  app.pages.home = grade => {
    if (grades.includes(grade)) selected = grade;
    return `<div class="elo-home">
      <section class="home-heading">
        <h1>Евразийская лингвистическая олимпиада</h1>
        <p>Выберите свой класс для занятий по китайскому языку.</p>
        <div class="home-grades" role="group" aria-label="Класс">
          ${grades.map(n => `<button type="button" data-do="home-grade" data-value="${n}" aria-pressed="${n === selected}">${n}<span> класс</span></button>`).join("")}
        </div>
      </section>
      <section class="home-spread" aria-labelledby="home-group">
        <div class="home-band" aria-live="polite" aria-atomic="true"><strong id="home-group">Для ${selected} класса</strong><span id="home-total">${total(selected)}</span></div>
        <div class="home-leaves">
          <article><div class="home-leaf-title"><span lang="zh-Hans" aria-hidden="true">练</span><h2>Практика по темам</h2></div>
            <p>Соберите раунд из заданий по грамматике, лексике или иероглифике.</p>
            <a class="primary" data-destination="practice" href="#/practice/grade/${selected}">Выбрать темы <span aria-hidden="true">→</span></a></article>
          <article><div class="home-leaf-title"><span lang="zh-Hans" aria-hidden="true">卷</span><h2>Полный вариант</h2></div>
            <p>Пройдите отборочный или заключительный этап за один из прошлых лет.</p>
            <a class="outline" data-destination="archive" href="#/archive/grade/${selected}">К вариантам <span aria-hidden="true">→</span></a></article>
        </div>
      </section>
      <a class="home-progress" href="#/progress"><b>Мой прогресс</b><span>Попытки и разбор ошибок</span><span aria-hidden="true">→</span></a>
    </div>`;
  };

  app.handlers["home-grade"] = grade => {
    if (!grades.includes(grade)) return;
    selected = grade;
    history.replaceState(null, "", "#/home/" + grade);
    for (const button of app.main.querySelectorAll('[data-do="home-grade"]')) {
      button.setAttribute("aria-pressed", String(button.dataset.value === grade));
    }
    document.getElementById("home-group").textContent = "Для " + grade + " класса";
    document.getElementById("home-total").textContent = total(grade);
    for (const link of app.main.querySelectorAll("[data-destination]")) {
      link.hash = "#/" + link.dataset.destination + "/grade/" + grade;
    }
  };
})();
