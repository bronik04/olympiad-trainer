/* Adapt the source-backed SPbU questions to the shared exam and practice engine. */
(function () {
  "use strict";
  const bank = window.SPBU_BANK;
  if (!bank) return;
  function task(row, paper) {
    const self = row.origin === "self";
    const readOnly = ["disputed","unavailable"].includes(row.origin);
    const options = row.options || [];
    const answers = (row.answers || []).map(String);
    const choice = value => options.length ? String(options.indexOf(value) + 1) : value;
    const view = window.SpbuExercises.describe(row);
    const inputKind = row.correctionForms ? "correction" :
      row.title === "Составьте предложение из частей" ? "sentence" :
      /(?:провинцию|регион) и (?:её )?столицу/u.test(row.title) ? "regionCapital" :
      /пиньинь/i.test(row.title) ? "pinyin" :
      /(?:число.*цифр|количество черт)/i.test(row.title) ? "number" :
      /(?:иероглифы с|порядок частей)/i.test(row.title) ? "sequence" : "";
    const part = {label: String(row.number), stem:view.stem, options, textInput:!options.length};
    if (row.insertWord) {
      part.insertion = {word:row.insertWord, segments:row.prompt.split(/[A-D]/), keys:options.map(choice), labels:options};
    }
    if (row.errorFragments) {
      part.fragments = row.errorFragments;
      part.options = options.map((letter, i) => letter+" · "+part.fragments[i]);
    }
    const layout = {instruction:view.heading, material:view.material, materialTitle:view.materialTitle, stem:self ? view.stem : "",
      parts:self || readOnly ? [] : [part], useOriginal:!!row.image};
    if(row.reviewedKey || row.correctionForms)layout.reviewedKeys=true;
    const key = layout.parts.length ? {label:part.label, answer:choice(answers[0]),
      accepted:answers.slice(1).map(choice), textInput:part.textInput, inputKind} : null;
    if (row.correctionForms) {
      // Each form describes a complete, meaning-preserving rewrite of this prompt.
      key.correctionPattern = new RegExp("^(?:" + row.correctionForms.join("|") + ")$", "u");
      view.label = "Исправленное предложение";
    }
    return {
      id:row.id, number:row.number, topic:row.topic, category:row.topic, skill:row.kind || row.title, prompt:row.prompt,
      origin:row.origin, display:view, pieces:row.pieces, sourceOptions:readOnly ? options : null, mode:self || readOnly ? "self" : "auto",
      parts:key ? [key] : [], correctionExplanation:row.correctionExplanation,
      criteria:row.criteria?.join("\n"), explanation:row.reference, image:row.image,
      missingAudio:row.missingAudio || row.origin === "unavailable", audioAlternative:row.audioAlternative,
      transcript:row.transcript, audio:row.audio, sourceIncludesAnswers:row.sourceIncludesAnswers ?? paper.sourceIncludesAnswers,
      note:row.note, source:row.source || paper.source, page:row.page, keySource:row.keySource || paper.keySource, keyPage:row.keyPage, criteriaSource:paper.gradingSource, layout
    };
  }
  const papers = bank.papers.map(paper => ({
    ...paper, stage:paper.stage.replace(/ этап$/u, ""),
    tasks:paper.tasks.map(row => task(row,paper))
  }));
  const files = {...bank.files};
  for (const paper of papers) for (const row of paper.tasks) {
    if (row.audio) files[row.audio] = row.audio;
  }
  window.OLYMPIAD_BANK = window.ELO_BANK = {school:"spbu", papers, files, siteOnly:bank.siteOnly};
})();
