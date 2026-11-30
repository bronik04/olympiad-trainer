(function(){
  "use strict";
  const C=window.OlympiadApp;
  if (!C) return;
  const {R,byTask,h,button,taskCount,linkFile,localFile,runHref}=C;
  const F=C.practiceFormats, V=C.visualPractice;
  const decision = {correct:"Верно",wrong:"На повторение",self:"Ждёт самопроверки",skipped:"Без ответа",unavailable:"Нет записи",disputed:"Без оценки"};
  function wordScore(t,run,checkedOnly=false) {
    if (!t.wordScoreLimit) return "";
    let indices=R.partIndices(t,run);
    if (checkedOnly && !run.marks[t.id]) indices=indices.filter(i=>run.steps?.[t.id]?.checked?.[i]);
    const {points}=R.evaluate(t,run.answers[t.id],indices);
    return "Баллы за задание — "+points+" из "+t.wordScoreLimit;
  }
  C.createSessionFeedback = function({model,partValue,labelFor,expected,conflict,describe,images}) {
    function reference(t) {
      const {p}=byTask.get(t.id);
      const rels=[t.source,t.keySource,t.criteriaSource,...(p.sources||[]).filter(s=>/ответ|решени|ключ|критери/i.test(s.split("/").at(-1)))];
      const wording=model(t).parts?.some(part=>part.insertion) ? '<p>'+h(model(t).instruction)+'</p>' : "";
      const links = [...new Set(rels.filter(rel => rel && localFile(rel)))];
      if (!links.length && !wording) return "";
      const list = links.map(rel => `<li>${linkFile(rel,null,rel===t.source?t.page:rel===t.keySource?t.keyPage:0)}</li>`).join("");
      return `<details class="ref-links"><summary>${links.length ? "Источники задания" : "Формулировка задания"}</summary>${wording}${list ? `<ul>${list}</ul>` : ""}</details>`;
    }
    function verdict(t,i,value,format,run) {
      if(conflict(t,i))return `<p class="quick-verdict" role="status"><strong>Расхождение в ключе · без оценки</strong><span>${h(model(t).parts[i].conflictNote || "Этот пункт исключён из автоматической оценки.")}</span></p>`;
      if (t.wordScoreLimit) {
        const {matched,unmatched}=R.wordMatches(t.parts[i],value);
        const title=matched.length?"Зачтено — "+matched.join("、"):value?"Ответ не засчитан":"Пункт пропущен";
        const tone=matched.length?"positive":value?"negative":"neutral";
        const other=unmatched.length?"<span>Вне ключа тренажёра — "+h(unmatched.join("、"))+"</span>":"";
        const score=run.mode==="practice" && !run.finished?"<span>"+h(wordScore(t,run,true))+"</span>":"";
        return `<p class="quick-verdict ${tone}" role="status"><strong>${h(title)}</strong>${other}<span>Пример из ключа организаторов — ${h(t.parts[i].answer)}</span>${score}</p>`;
      }
      const ok=R.partCorrect(t,i,value);
      if (t.parts[i].inputKind === "correction") {
        const result = ok ? "Верно" : value ? "Ответ не засчитан" : "Пункт пропущен";
        return `<p class="quick-verdict ${ok?"positive":value?"negative":"neutral"}" role="status"><strong>${result}</strong>${ok?"":"<span>Возможный ответ — "+h(t.parts[i].answer)+"</span>"}</p>`;
      }
      const part=model(t).parts[i], keys=expected(t,i);
      const answer=describe(part,keys);
      const message=ok?"Верно":value?"Неверно":"Пункт пропущен";
      const tone=ok?"positive":value?"negative":"neutral";
      let sentence="";
      if (format) {
        const solution=describe(part,[ok?String(value):keys[0]]);
        const detail=V.descriptions[format]
          ? V.feedback(format,part,solution,value?describe(part,[String(value)]):"")
          : F.explanation(format,part,value,keys);
        return `<p class="quick-verdict ${tone}" role="status"><strong>${message}</strong>${detail?'<span class="format-explanation">'+detail+'</span>':""}</p>`;
      }
      if (part.insertion) {
        const {word,segments,labels,keys:positions}=part.insertion;
        const chosen=ok ? String(value) : keys[0];
        const position=positions.includes(chosen) ? chosen : R.normalized(chosen);
        const inserted=labels ? '<mark>'+h(word)+'</mark>' : h(word);
        const resolved=segments.map((s,j)=>h(s)+(positions[j]===position?inserted:"")).join("");
        sentence='<span class="resolved-sentence" lang="zh-Hans">'+resolved+'</span>';
      }
      const fragmentNote=part.fragments && t.explanation ? '<span class="format-explanation preserve">'+h(t.explanation)+'</span>' : "";
      return `<p class="quick-verdict ${tone}" role="status"><strong>${message}</strong>${ok?"":`<span>Верный ответ — ${h(answer)}</span>`}${sentence}${fragmentNote}</p>`;
    }
    function studyNotes(t,showTranscript=true) {
      return `${t.explanation?`<div class="preserve">${h(t.explanation)}</div>`:""}${images(t.keyImages,t.keyImageTitle || "Фрагмент официального решения")}${showTranscript && t.transcript && !t.origin?`<details><summary>Текст аудиозаписи</summary><div class="preserve">${h(t.transcript)}</div></details>`:""}${reference(t)}`;
    }
    function detailed(t,run,showTranscript=true) {
      const rows=R.partIndices(t,run).map(i=>{
        const part=model(t).parts[i], chosen=partValue(run.answers[t.id],i), keys=expected(t,i), ok=R.partCorrect(t,i,chosen);
        if(conflict(t,i))return `<li><b>${h(labelFor(t,i))}</b><span>Расхождение в ключе</span><span>${h(part.conflictNote || "Пункт исключён из оценки.")}</span></li>`;
        return `<li><b>${h(labelFor(t,i))}</b><span>${chosen?h(describe(part,[String(chosen)])):"Пропущено"}</span><strong class="${ok?"positive":chosen?"negative":"neutral"}">${ok?"Верно":"По ключу — "+h(describe(part,keys))}</strong></li>`;
      }).join("");
      const score=wordScore(t,run);
      return `<details class="explanation"><summary>Разбор задания</summary>${score?"<p>"+h(score)+"</p>":""}<ol class="answer-review">${rows}</ol>${studyNotes(t,showTranscript)}</details>`;
    }
    function selfFeedback(t,run,showTranscript=true) {
      const status=run.marks[t.id]?.status;
      const title=status==="correct"?"Самооценка · справился":status==="wrong"?"Самооценка · повторить":"Самопроверка";
      const entries=t.layout?.parts?.length ? R.partIndices(t,run) : [0];
      const notes=new Map();
      for(const i of entries){
        const response=run.answers[t.id];
        const html=C.solutionNote(t,i,Array.isArray(response)?partValue(response,i):response || "");
        if(html && !notes.has(html))notes.set(html,labelFor(t,i));
      }
      const selfNotes=[...notes].map(([html,label])=>(notes.size>1?'<h3 class="part-label">Пункт '+h(label)+'</h3>':"")+html).join("");
      return `<section class="feedback writing-check"><h2>${title}</h2>${t.criteria?`<div class="criteria preserve">${h(t.criteria)}</div>`:""}${t.answer?`<p class="preserve">${h(t.answer)}</p>`:""}${selfNotes}${studyNotes(t,showTranscript)}
        ${R.hasAnswer(run.answers[t.id])?`<div class="self-assess">${button("self","Справился",status==="correct"?"primary":"outline","correct")}${button("self","Нужно повторить",status==="wrong"?"primary":"outline","wrong")}</div>`:""}</section>`;
    }
    return {verdict,detailed,selfFeedback,results,decision};
  };
  function results(run){
    const sum=R.responseSummary(run,byTask);
    const autoTasks=run.mode==="exam" && C.olympiad.wholeTaskScore?run.ids.filter(id=>byTask.get(id).t.mode==="auto" && run.marks[id]?.status!=="unavailable"):[];
    const whole=autoTasks.length?"<p>Целиком верно выполнено "+autoTasks.filter(id=>run.marks[id]?.status==="correct").length+" из "+autoTasks.length+" заданий с проверкой по ключу.</p>":"";
    return `<section class="page-title"><h1>Результаты</h1><p>${h(run.title)} · ${taskCount(run.ids.length)}</p>${whole}</section>
      <div class="progress-strip">${[["correct","Верно"],["wrong","Ошибки"],["self","Ждут самопроверки"],["skipped","Без ответа"],...(sum.unavailable?[["unavailable","Нет записи"]]:[]),...(sum.disputed?[["disputed","Без оценки"]]:[])].map(([k,label])=>`<div><strong>${sum[k]}</strong><span>${label}</span></div>`).join("")}</div>
      ${sum.self?`<div class="repeat"><div><h2>Самопроверка</h2><p>Сверьте свою работу с материалами задания и отметьте результат.</p></div>${button("pending","Открыть работу","primary")}</div>`:""}
      <div class="result-actions">${button("repeat-run","Повторить ошибки",sum.wrong?"primary":"outline","",sum.wrong?"":"disabled")}${sum.skipped?button("repeat-skips","Потренировать пропущенные","outline"):""}${button("again","Решить заново","outline")}</div>
      <div class="section-head"><h2>Разбор по заданиям</h2></div><div class="review-list">${run.ids.map((id,i)=>{
        const {t}=byTask.get(id),m=run.marks[id]?.status||"skipped";
        const outcomes=R.responses(t,run), partial=outcomes.length>1 && outcomes.some(r=>r.status==="skipped") && outcomes.some(r=>r.status==="correct" || r.status==="wrong");
        const label=partial?"Верно "+outcomes.filter(r=>r.status==="correct").length+" · ошибок "+outcomes.filter(r=>r.status==="wrong").length+" · пропущено "+outcomes.filter(r=>r.status==="skipped").length:decision[m];
        const score=wordScore(t,run);
        return `<a href="${runHref(run.id)}/review/${i}"><strong>${h(run.mode==="exam"?t.number:i+1)}</strong><span>${h(t.skill||t.topic)}</span><small class="status ${partial?"partial":m}">${label}${score?" · "+h(score):""}</small></a>`;
      }).join("")}</div><div class="result-actions">${C.compareLink(run)}${C.shareControls()}<a href="#/progress">Все мои попытки</a></div>`;
  }
})();
