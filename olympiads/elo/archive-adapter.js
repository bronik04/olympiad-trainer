// The ЕЛО importer supplies a classic script so the bank also works from disk.
(function () {
  const bank = window.ELO_BANK;
  if (!bank) return;
  // In these finals criterion B specifies 250–300 characters; the prompt only gives grading thresholds.
  const rubricTargets = new Set(["elo-2020-final-10-11-1-writing-writing", "elo-2020-final-10-11-2-writing-writing"]);
  for (const paper of bank.papers) {
    for (const task of paper.tasks) {
      if (rubricTargets.has(task.id)) task.layout.writingVolume = {min:250, max:300};
    }
  }
  window.OLYMPIAD_BANK = bank;
})();
