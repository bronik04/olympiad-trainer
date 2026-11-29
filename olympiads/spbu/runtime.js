(function () {
  "use strict";
  const app = window.OlympiadApp;
  if (!app) return;

  app.describeSolution = (task, index, answer) => {
    if (task.correctionExplanation) return {explanation: task.correctionExplanation};
    if (task.mode === "self") return window.SpbuAuthored?.[task.id];
    return window.SpbuCulture?.describe(task, index, answer) ||
      window.SpbuExplanations?.describe(task, index, answer);
  };
})();
