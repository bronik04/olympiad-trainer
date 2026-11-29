(function () {
  "use strict";
  const C = window.OlympiadApp;
  if (!C) return;
  const {R, papers, years, filters, h, field, button, paperCount, taskCount, gradeName} = C;
  const stages = C.olympiad.stages;

  function writeArchiveLink() {
    const {grade, year, stage} = filters.archive;
    const stageKey = stages.find(s => s.label === stage)?.id;
    const segments = ["archive", "grade", grade || "all", year || "latest"];
    if (stageKey) segments.push(stageKey);
    const hash = "#/" + segments.map(encodeURIComponent).join("/");
    if (location.hash !== hash) history.replaceState(history.state, "", hash);
  }
  C.writeArchiveLink = writeArchiveLink;

  function paperRow(paper, draft, showGrade) {
    const noAudio = paper.tasks.filter(t => t.missingAudio && !t.audioAlternative).length;
    const details = [
      showGrade ? gradeName(paper.grade) : "",
      paper.demo && paper.variant !== "Демоверсия" ? "Демоверсия" : "",
      noAudio ? taskCount(noAudio) + " без записи" : ""
    ].filter(Boolean);
    return `<div class="archive-paper">
      <div><b>${h(paper.variant || "Основной вариант")}</b>${details.length ? `<small>${h(details.join(" · "))}</small>` : ""}</div>
      <span class="archive-length">${taskCount(paper.tasks.length)}</span>
      ${button("exam", draft ? "Продолжить" : "Решать", "text-link", paper.id)}
    </div>`;
  }

  function sampleCard(group) {
    const candidates = group.flatMap(paper => paper.tasks
      .filter(t => t.mode === "auto" && !t.missingAudio && t.layout?.instruction)
      .map(task => ({paper, task})));
    if (!candidates.length) return "";
    const example = candidates.find(({task}) => task.pieces?.join("") === "火艸隹") || candidates.find(({task}) => task.pieces?.length) || candidates.find(({task}) =>
      /(?:сколько черт|количество черт)/i.test(task.layout.instruction) &&
      /^\p{Script=Han}$/u.test(task.layout.parts?.[0]?.stem || "")
    ) || candidates[0];
    const {paper, task} = example;
    const stem = task.layout.parts?.[0]?.stem || "";
    const origins = new Map([["Заключительный","финала"], ["Отборочный","отбора"]]);
    const caption = origins.has(paper.stage) ? "Пример из " + origins.get(paper.stage) : "Пример задания · " + paper.stage + " ·";
    return `<aside class="archive-sample">
      ${/^\p{Script=Han}$/u.test(stem) ? `<span class="archive-glyph" lang="zh-Hans">${h(stem)}</span>` : ""}
      <div><small>${h(caption)} ${h(R.year(paper.year))} · № ${h(task.number)}</small><h3>${h(task.layout.instruction)}</h3></div>
      ${button("sample","Попробовать","text-link",task.id)}
    </aside>`;
  }

  C.pages.archive = (scope, grade, year) => {
    const f = filters.archive;
    if (scope === "grade") {
      f.grade = C.grades.includes(grade) ? grade : "";
      f.year = years.includes(year) ? year : "";
      f.stage = stages.find(s => s.id === C.path()[4])?.label || "";
    }
    const byYear = new Map();
    for (const paper of papers) {
      if (!R.matches(paper, {grade:f.grade, stage:f.stage})) continue;
      if (!byYear.has(paper.year)) byYear.set(paper.year, []);
      byYear.get(paper.year).push(paper);
    }
    const available = years.filter(y => byYear.has(y));
    if (!byYear.has(f.year)) f.year = available[0] || "";
    writeArchiveLink();
    const group = byYear.get(f.year) || [];
    const drafts = C.sortRuns().filter(run => run.mode === "exam" && !run.finished);
    const previous = drafts.find(run => {
      const paper = C.byPaper.get(run.paperId);
      return paper && paper.year !== f.year && R.matches(paper, {grade:f.grade, stage:f.stage});
    });
    const seasons = available.map(y => {
      const count = byYear.get(y).length;
      return `<button type="button" class="archive-year" data-do="archive-year" data-value="${h(y)}"
        aria-pressed="${y === f.year}" aria-label="${h(R.year(y) + ", " + paperCount(count))}">
        <span>${h(R.year(y))}</span><small>${count}</small></button>`;
    }).join("");
    const sections = stages.map(({label}) => {
      const list = group.filter(p => p.stage === label);
      return list.length ? `<section class="archive-stage"><h3>${h(label)}</h3><div class="archive-papers">
        ${list.map(p => paperRow(p, drafts.some(run => run.paperId === p.id), !f.grade)).join("")}
      </div></section>` : "";
    }).join("");
    return `<div class="annual-archive">
      <header class="archive-header"><div><p>Китайский язык · ${h(C.olympiad.short)}</p><h1>Архив по годам</h1></div>
        ${field("Класс","grade",C.grades.map(n => [n, n+" класс"]),f.grade,"Все классы")}
      </header>
      <div class="archive-layout"><nav class="archive-years" aria-label="Учебный год">
        <h2>Учебный год</h2><div class="archive-year-list">${seasons}</div>
      </nav><div class="archive-content">
        <div class="archive-season-heading"><div>${f.year ? `<h2>${h(R.year(f.year))}</h2><span>${paperCount(group.length)}</span>` : ""}</div>
          ${field("Этап","stage",stages.map(s => s.label),f.stage,"Все этапы")}
        </div>
        ${group.length ? sections + sampleCard(group) : '<p class="empty">Для выбранных условий нет вариантов.</p>'}
        ${previous ? `<a class="archive-resume" href="${C.runHref(previous.id)}">Продолжить попытку · ${h(previous.title)}</a>` : ""}
      </div></div></div>`;
  };

  C.handlers["archive-year"] = year => {
    if (!years.includes(year)) return;
    filters.archive.year = year;
    writeArchiveLink();
    C.render();
    C.main.querySelector('.archive-year[aria-pressed="true"]')?.focus({preventScroll:true});
  };
})();
