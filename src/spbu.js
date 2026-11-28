(function () {
  "use strict";
  const C = window.EloApp;
  if (!C || C.school !== "spbu") return;
  const {h, R, linkFile, gradeName} = C;
  const archiveURL = "https://sch-olymp.spbu.ru/";
  C.pages.sources = () => {
    const files = Object.keys(C.files).filter(name => !name.startsWith("assets/"));
    return `<section class="page-title"><h1>Источники и материалы</h1><p>Бланки, решения и критерии Олимпиады школьников СПбГУ по китайскому языку.</p></section>
      <div class="sources-intro"><div><h2>Материалы организатора</h2><p><a href="${archiveURL}" target="_blank" rel="noopener">Олимпиада школьников СПбГУ ↗</a> · <a href="https://docs.spbu.ru/s/egmbKzWYPcAdGcc" target="_blank" rel="noopener">Архив 2025/26 ↗</a></p></div></div>
      <p class="source-credit">Учебные записи финала 2025/26 синтезированы по опубликованным СПбГУ расшифровкам. Голос — <a href="https://huggingface.co/myshell-ai/MeloTTS-Chinese" target="_blank" rel="noopener">MeloTTS Chinese</a>.</p>
      ${files.length ? C.years.map(year => '<details class="season"><summary><strong>'+h(R.year(year))+'</strong></summary><ul class="source-list">'+
        files.filter(rel => rel.startsWith(year+"/")).sort().map(rel => "<li>"+linkFile(rel, rel.split("/").slice(1).join(" · "))+"</li>").join("")+"</ul></details>").join("") : ""}`;
  };
  C.spbuQuestion = ({t, p, run, review, route, mode, source, navigation, interactive, finish}) => {
    const insertion = t.layout.parts[0]?.insertion;
    const heading = insertion ? 'Куда вставить <span lang="zh-Hans">'+h(insertion.word)+'</span>?' : h(t.layout.instruction);
    const stage = p.stage === "Заключительный" ? "Финал" : "Отбор";
    const item = t.origin === "trainer" ? '<p class="answer-origin">Ответ составлен для тренажёра</p>' : "";
    const pieces = t.pieces?.length ? '<div class="spbu-pieces" lang="zh-Hans" aria-label="Графемы из бланка">'+t.pieces.map(c=>"<span>"+h(c)+"</span>").join("")+"</div>" : "";
    const original = linkFile(t.source, (t.sourceIncludesAnswers || /ответ/i.test(t.source)) ? "Бланк с ответами ↗" : "Открыть бланк ↗",t.page);
    const answerSource = t.keySource && t.keySource !== t.source && linkFile(t.keySource, "Официальное решение ↗", t.keyPage);
    const rubric = p.gradingSource && linkFile(p.gradingSource, "Критерии организатора ↗");
    const info = `<aside class="spbu-info"><small>${h(p.stage)} этап</small><h2>${stage} ${h(R.year(p.year))}</h2>
      <dl><div><dt>Участники</dt><dd>${h(gradeName(p.grade))}</dd></div><div><dt>Комплект</dt><dd>${h(p.variant)}</dd></div><div><dt>Тема</dt><dd>${h(t.topic)}</dd></div></dl>
      ${original || '<a href="#/sources">Источники СПбГУ</a>'}${review && answerSource || ""}${rubric || ""}</aside>`;
    return `<section class="spbu-work"><a class="back" href="${route}">← ${review?"К результатам":run.mode==="exam"?"К вариантам":"К темам"}</a>
      <header class="spbu-head"><h1>Олимпиада школьников СПбГУ</h1><span>Китайский язык</span></header>
      <div class="spbu-grid">${info}<div><div class="spbu-session lesson-top"><span>${h(mode)} · ${h(R.year(p.year))}</span>${navigation}</div>
      <article class="exercise spbu-card" aria-labelledby="exercise-title" ${review?"":'tabindex="-1"'}>
      <header><p class="spbu-number">Задание ${h(t.number)}</p><h2 id="exercise-title">${heading}</h2>${t.pieceHint ? '<p class="spbu-instruction">'+h(t.pieceHint)+'</p>' : ""}</header>
      ${source ? '<div class="lesson-material">'+source+'</div>' : ""}${pieces}${item}
      <div class="interactive">${interactive}</div></article>${finish ? '<div class="lesson-foot">'+finish+'</div>' : ""}</div></div></section>`;
  };
})();
