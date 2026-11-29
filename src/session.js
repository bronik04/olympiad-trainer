(function(){
  "use strict";
  const C = window.EloApp;
  if (!C) return;
  const {R,main,byTask,h,button,taskCount,linkFile,localFile,pages,handlers,runs,save,start,render,runHref,stamp} = C;
  const F=C.practiceFormats, V=C.visualPractice;
  const runNow = () => runs.get(C.path()[1]);
  const question = (run,index) => byTask.get(run.ids[index]);
  const decision = {correct:"Верно",wrong:"На повторение",self:"Ждёт самопроверки",skipped:"Без ответа",unavailable:"Нет записи",disputed:"Без оценки"};
  const images = (list, caption) => [list || []].flat().filter(Boolean).map((src,i) =>
    `<figure><a href="${h(src)}" target="_blank" rel="noopener"><img loading="lazy" src="${h(src)}" alt="${h(caption)}${i?" (продолжение)":""}"></a></figure>`).join("");
  const answerKeys = "1234567890-";
  const partValue = (value,i) => Array.isArray(value) ? value[i] || "" : "";

  function setMark(run,id,status) {
    run.marks[id] = {status,time:Date.now()};
  }
  function grade(run,id) {
    const {t} = byTask.get(id), answer = run.answers[id];
    if (t.origin === "disputed") setMark(run,id,"disputed");
    else if (!R.hasAnswer(answer)) setMark(run,id,t.missingAudio && !t.audioAlternative ? "unavailable" : "skipped");
    else if (t.mode === "self") setMark(run,id,"self");
    else setMark(run,id,R.autoStatus(t,run));
  }
  function model(t) {
    return t.layout || {instruction:t.prompt,parts:(t.parts||[]).map(p=>({stem:"",label:p.label,options:[]})),useOriginal:!!t.images};
  }
  function partsFor(t,run) {
    // Old writing attempts saved the whole response as one piece of text.
    if (t.mode==="self" && typeof run.answers[t.id]==="string" && run.answers[t.id].length) return [];
    return model(t).parts || [];
  }
  function stepFor(run,t) {
    const steps = run.steps ||= {};
    return steps[t.id] ||= {at:0,checked:{}};
  }
  function formatState(step,i,part,value) {
    return step.drafts?.[i] || {digits:F.sequence(part,value),at:0};
  }
  function labelFor(t,i) {
    return model(t).parts?.[i]?.label || t.parts?.[i]?.label || String.fromCharCode(65+i);
  }
  function opts(part) {
    if (part.insertion) return part.insertion.keys.map((k,i)=>({key:String(k),text:"Позиция "+(part.insertion.labels?.[i] ?? k)}));
    if (part.options?.length) return part.options.map((text,i)=>{
      const value=String(part.values?.[i] ?? i+1);
      const duplicate=part.values && part.values.filter(number=>String(number)===value).length>1;
      return {key:duplicate?value+"@"+(i+1):value,text:String(text)};
    });
    return (part.numbers||[]).map(value=>({key:String(value),text:String(value)}));
  }
  function expected(t,i) {
    const key = t.parts[i];
    return [...new Set([key.answer,...(key.accepted||[])].map(String))];
  }
  function conflict(t,i) {
    return model(t).conflictParts?.includes(labelFor(t,i));
  }
  function describe(part, keys) {
    const options = opts(part);
    return keys.map(k=>options.find(o=>o.key===k)?.text || k).join(" / ");
  }
  function partNavigation(run,review) {
    return `<details class="question-map"><summary>Задание ${run.at+1} из ${run.ids.length}</summary><div>${run.ids.map((id,i)=>{
      const {t}=byTask.get(id), mark=run.marks[id], current=i===run.at;
      const state=mark?decision[mark.status]:R.hasAnswer(run.answers[id])?"Есть ответ":"Без ответа";
      return button(review?"review-jump":"jump",run.mode==="exam"?String(t.number):String(i+1),"cell "+(mark?mark.status:"")+(current?" current":""),i,`aria-label="Задание ${h(t.number)}, ${h(state)}"${current?' aria-current="step"':""}`);
    }).join("")}</div></details>`;
  }
  function reference(t) {
    const {p}=byTask.get(t.id);
    const rels=[t.source,t.keySource,t.criteriaSource,...(p.sources||[]).filter(s=>/ответ|решени|ключ|критери/i.test(s.split("/").at(-1)))];
    const wording=model(t).parts?.some(part=>part.insertion) ? '<p>'+h(model(t).instruction)+'</p>' : "";
    const links = [...new Set(rels.filter(rel => rel && localFile(rel)))];
    if (!links.length && !wording) return "";
    const list = links.map(rel => `<li>${linkFile(rel,null,rel===t.source?t.page:rel===t.keySource?t.keyPage:0)}</li>`).join("");
    return `<details class="ref-links"><summary>${links.length ? "Источники задания" : "Формулировка задания"}</summary>${wording}${list ? `<ul>${list}</ul>` : ""}</details>`;
  }
  function currentQuotes(t,run){
    const step=stepFor(run,t), i=step.at;
    if(C.eloSources?.checksTogether(t,run) && !run.marks[t.id])return [];
    return step.checked[i] || run.marks[t.id] || conflict(t,i) ? model(t).parts[i]?.evidence?.quotes || [] : [];
  }
  function material(t,run,review,includeSource=true) {
    const m=model(t);
    const sections=[];
    if(includeSource && t.audio && localFile(t.audio))sections.push(`<section class="media-source"><h2>${t.origin && t.transcript?"Учебная озвучка":"Аудиозапись"}</h2>${t.origin && t.transcript?'<p class="resource-note">Синтез речи по официальной расшифровке СПбГУ.</p>':""}<audio controls data-run="${h(run.id)}" preload="metadata" src="${h(localFile(t.audio))}" aria-label="Аудиозапись задания"></audio></section>`);
    if (includeSource && t.origin && t.transcript && (review || run.mode==="practice")) sections.push('<details class="reading-source"><summary>'+(review?"Расшифровка аудирования":"Показать текст записи")+'</summary><div lang="zh-Hans" class="reading-text preserve">'+h(t.transcript)+'</div></details>');
    const sharedList=m.material?.startsWith("Все пункты задания\n");
    const materialText=sharedList?m.material.slice("Все пункты задания\n".length):m.material;
    const guided=run.mode==="practice" && m.practiceFormat==="reading";
    if(includeSource && materialText)sections.push(`<details class="reading-source" open><summary>${h(m.materialTitle || (sharedList?"Все пункты задания":t.audioAlternative?"Текст аудиозаписи":/чтен|текст/i.test(t.topic+" "+m.instruction)?"Текст задания":"Материал задания"))}</summary><div class="reading-text preserve"${guided?' data-guided-passage lang="zh-Hans"':""}>${t.display?.gap?C.spbuGaps(materialText,t.display):guided && !review?V.passage(materialText,currentQuotes(t,run)):h(materialText)}</div></details>`);
    if((m.useOriginal && !(run.mode==="practice" && m.parts?.every(p=>p.pairContext))) || (t.mode==="self" && (t.images?.length || t.image))) {
      const scans=images(t.images||t.image,(t.display?.imageTitle || "Фрагмент бланка")+" · задание "+t.number);
      sections.push(`<details class="reading-source" open><summary>${h(t.display?.imageTitle || "Фрагмент задания")}</summary>${scans || `<div class="reading-text preserve">${h(t.prompt)}</div>`}</details>`);
    }
    if(t.note && (includeSource || !t.missingAudio))sections.push(`<p class="resource-note">${h(t.note)}</p>`);
    else if(includeSource && t.missingAudio)sections.push('<p class="resource-note">Аудиозапись отсутствует в этом комплекте.</p>');
    return sections.join("");
  }
  function stem(text) {
    if(!text)return "";
    const chars=[...String(text).trim()];
    if(chars.length<=4 && chars.every(c=>/\p{Script=Han}/u.test(c))){
      return `<div class="han-stem" lang="zh-Hans" aria-label="${h(text)}">${chars.map(c=>`<span aria-hidden="true">${h(c)}</span>`).join("")}</div>`;
    }
    return `<div class="part-stem preserve">${h(text)}</div>`;
  }
  function insertionControls(t,i,value,locked,reveal,active) {
    const {word,segments,keys,labels}=model(t).parts[i].insertion;
    if (labels && reveal) return ""; // The verdict renders the completed sentence.
    const solutions=reveal && !conflict(t,i) ? expected(t,i) : [];
    const solution=solutions.includes(String(value)) ? String(value) : solutions[0];
    const sentence=segments.map((segment,j)=>{
      const text='<span lang="zh-Hans">'+h(segment)+'</span>';
      if (j===keys.length) return text;
      const key=String(keys[j]), chosen=String(value)===key, good=solutions.includes(key);
      const style=good?" right":chosen?(reveal && !conflict(t,i)?" mistaken":" chosen"):"";
      const shortcut=locked ? "" : ' data-shortcut="'+h(key)+'"'+(active?' aria-keyshortcuts="'+h(key)+'"':"");
      const filled=key===solution;
      const marker=labels?.[j] ?? key;
      const label="Позиция "+marker+(filled?" · "+word:"");
      return text+`<button type="button" class="answer-option slot${style}" data-do="choose" data-value="${h(key)}" data-part="${i}" aria-label="${h(label)}" aria-pressed="${chosen}"${shortcut} ${locked?"disabled":""}>${filled?'<span lang="zh-Hans">'+h(word)+'</span>':h(marker)}</button>`;
    }).join("");
    const prompt=model(t).instruction.includes(word) ? "" : '<p class="insertion-word">Слово для вставки <b lang="zh-Hans">（'+h(word)+'）</b></p>';
    const hint=labels ? '<p class="spbu-instruction">Выберите место в предложении. С клавиатуры — A–D или 1–4.</p>' : "";
    return `${prompt}${hint}<div class="choices insertion-line" role="group" aria-label="Выберите место для ${h(word)}, пункт ${h(labelFor(t,i))}">${sentence}</div>`;
  }
  function controls(t,i,value,locked,reveal,active,format,canCommit) {
    const part=model(t).parts[i];
    if (t.display?.errorSegments) return C.spbuFragments(t,i,value,locked,reveal ? expected(t,i) : [],active);
    if (part.textInput) {
      const checkLabel=t.parts?.[i]?.inputKind==="correction"?"Проверка":"Проверить";
      const check=canCommit?button("commit-part",checkLabel,"primary","",value.trim()?"":"disabled"):"";
      return `<div class="spbu-entry"><label class="manual-response">${h(t.display?.label || "Ваш ответ")}<input type="text"${t.display?.numeric?' inputmode="numeric"':""} data-response="${i}" data-text-answer value="${h(value)}" autocomplete="off" spellcheck="false" ${locked?"readonly":""}></label>${check}</div>`;
    }
    if(part.insertion) return insertionControls(t,i,value,locked,reveal,active);
    const options=opts(part);
    if(!options.length){
      return `<label class="manual-response">Номер ответа<input type="text" inputmode="numeric" data-response="${i}" value="${h(value)}" ${locked?"readonly":""}></label>`;
    }
    const keys = reveal && !conflict(t,i) ? expected(t,i) : [];
    const compact = options.every(o=>[...o.text].length<=4);
    const count = new Set(options.map(o=>o.text)).size;
    const choiceLabel = t.display ? '<p class="spbu-choice-label">Варианты ответа</p>' : "";
    return `${choiceLabel}<div class="choices ${compact?"compact":""}" role="group" aria-label="Варианты ответа, пункт ${h(labelFor(t,i))}">${options.map((o,index)=>{
      const shortcut=locked && !active ? "" : answerKeys[index];
      const picked=String(value)===o.key;
      const good=keys.includes(o.key);
      const style=good?" right":reveal&&picked&&!conflict(t,i)?" mistaken":picked?" chosen":"";
      const text=count===options.length?o.text:o.key+") "+o.text;
      const hotkey=shortcut ? ` data-shortcut="${shortcut}"${active && !locked?` aria-keyshortcuts="${shortcut}"`:""}` : "";
      return `<button type="button" class="answer-option${style}" data-do="choose" data-value="${h(o.key)}" data-part="${i}" aria-pressed="${picked}"${hotkey} ${locked?"disabled":""}>${shortcut?`<kbd aria-hidden="true">${shortcut}</kbd>`:""}<span>${V.option(format,text)}</span></button>`;
    }).join("")}</div>`;
  }
  function writing(t,i,value,locked) {
    const label=i===null?"Ваш ответ":"Ответ "+labelFor(t,i);
    const slot=i===null?"text":i, rule=C.writingVolume?.ruleFor(t,i), id=`writing-volume-${t.id}-${slot}`;
    return `<label class="written-response"><span>${h(label)}</span><textarea data-response="${slot}" rows="${i===null?5:2}"${rule?` aria-describedby="${h(id)}"`:""} ${locked?"readonly":""}>${h(value)}</textarea></label>`+
      (rule?C.writingVolume.render(id,rule,value):"");
  }
  function verdict(t,i,value,format) {
    if(conflict(t,i))return `<p class="quick-verdict" role="status"><strong>Расхождение в ключе · без оценки</strong><span>${h(model(t).parts[i].conflictNote || "Этот пункт исключён из автоматической оценки.")}</span></p>`;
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
      const {word,segments,labels}=part.insertion;
      const chosen=ok ? R.normalized(value) : keys[0];
      const inserted=labels ? '<mark>'+h(word)+'</mark>' : h(word);
      const resolved=segments.map((s,j)=>h(s)+(part.insertion.keys[j]===chosen?inserted:"")).join("");
      sentence='<span class="resolved-sentence" lang="zh-Hans">'+resolved+'</span>';
    }
    const fragmentNote=part.fragments && t.explanation ? '<span class="format-explanation preserve">'+h(t.explanation)+'</span>' : "";
    return `<p class="quick-verdict ${tone}" role="status"><strong>${message}</strong>${ok?"":`<span>Верный ответ — ${h(answer)}</span>`}${sentence}${fragmentNote}</p>`;
  }
  function studyNotes(t,showTranscript=true) {
    return `${t.explanation?`<div class="preserve">${h(t.explanation)}</div>`:""}${images(t.keyImages,"Фрагмент официального решения")}${showTranscript && t.transcript && !t.origin?`<details><summary>Текст аудиозаписи</summary><div class="preserve">${h(t.transcript)}</div></details>`:""}${reference(t)}`;
  }
  function detailed(t,run,showTranscript=true) {
    const rows=R.partIndices(t,run).map(i=>{
      const part=model(t).parts[i], chosen=partValue(run.answers[t.id],i), keys=expected(t,i), ok=R.partCorrect(t,i,chosen);
      if(conflict(t,i))return `<li><b>${h(labelFor(t,i))}</b><span>Расхождение в ключе</span><span>${h(part.conflictNote || "Пункт исключён из оценки.")}</span></li>`;
      return `<li><b>${h(labelFor(t,i))}</b><span>${chosen?h(describe(part,[String(chosen)])):"Пропущено"}</span><strong class="${ok?"positive":chosen?"negative":"neutral"}">${ok?"Верно":"По ключу — "+h(describe(part,keys))}</strong></li>`;
    }).join("");
    return `<details class="explanation"><summary>Разбор задания</summary><ol class="answer-review">${rows}</ol>${studyNotes(t,showTranscript)}</details>`;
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
  function sequence(run,t,indices,step) {
    const outcomes=t.mode==="auto"?R.partOutcomes(t,run):null;
    const answers=run.answers[t.id];
    const labels={pending:"Без ответа",current:"Текущий пункт",correct:"Верно",wrong:"Неверно",
      skipped:"Пропущено",disputed:"Без оценки",written:"Ответ записан"};
    const segments=indices.map(i=>{
      const current=i===step.at;
      let state=current?"current":"pending";
      if(outcomes && (step.checked[i] || run.marks[t.id]))state=outcomes[i];
      if(!outcomes && R.hasAnswer(partValue(answers,i)))state="written";
      else if(!outcomes && i<step.at)state="skipped";
      return `<li class="${state}"${current?' aria-current="step"':""}><span class="visually-hidden">Пункт ${h(labelFor(t,i))} · ${labels[state]}</span></li>`;
    }).join("");
    return `<div class="step-line"><span>Пункт ${h(labelFor(t,step.at))} <small>· ${indices.indexOf(step.at)+1} из ${indices.length}</small></span><ol aria-label="Ход задания">${segments}</ol></div>`;
  }
  function interactive(run,review,t=question(run,run.at).t,grouped=false) {
    const m=model(t),parts=partsFor(t,run), mark=run.marks[t.id];
    const val=run.answers[t.id] || "", exam=run.mode==="exam", locked=review || !!mark;
    const paged=!exam && !review && parts.length>0;
    const checkTogether=grouped && C.eloSources?.checksTogether(t,run);
    const step=stepFor(run,t);
    const indices=parts.length ? R.partIndices(t,run) : [];
    if (!indices.includes(step.at)) step.at=indices[0] ?? 0;
    const i=step.at, lastPart=i===indices.at(-1), lastTask=adjacent(run,1)<0;
    const isWriting=t.mode==="self", checked=locked || !!step.checked[i];
    const list=paged && !grouped?[i]:indices;
    const format=!exam && m.practiceFormat;
    const blocks=list.map(j=>{
      const part=parts[j], value=partValue(val,j);
      const partChecked=locked || (!checkTogether && !!step.checked[j]);
      const reveal=!isWriting && (review || (paged && partChecked));
      const ungraded=!!m.practiceFormat && conflict(t,j);
      const frozen=locked || (paged && partChecked);
      const active=j===i && t.id===run.ids[run.at];
      const examGroup=grouped ? ` tabindex="-1" role="group" aria-label="Пункт ${h(labelFor(t,j))}"${exam && !review?' data-exam-part':""}${active?' aria-current="step"':""}` : exam && !review ? ` data-exam-part tabindex="-1" role="group" aria-label="Пункт ${h(labelFor(t,j))}"${j===i?' aria-current="step"':""}` : "";
      const hasBank=part.textInput && (t.display?.wordBank?.length || t.display?.words?.length || t.display?.sequence?.length);
      let prompt=hasBank?C.wordEditor.render(t,value,frozen):part.insertion?"":t.display?C.spbuStem(t, stem):stem(part.stem), response;
      if (format==="tone" || format==="order") {
        prompt="";
        response=F.render(format,part,formatState(step,j,part,value),frozen,value,expected(t,j));
      }else{
        if(format==="gap") prompt=F.gap(part,value,reveal,expected(t,j).includes(value),opts(part));
        if(format==="pairs"){
          const previous=paged?indices.slice(0,indices.indexOf(j)).reverse().find(n=>step.checked[n] && expected(t,n).includes(partValue(val,n))):undefined;
          const lastPair=previous===undefined?null:[parts[previous].pairWord || parts[previous].stem,describe(parts[previous],[partValue(val,previous)])];
          const key=reveal && !expected(t,j).includes(value)?expected(t,j)[0]:value;
          prompt=V.pair(part,key?describe(part,[key]):"",reveal,lastPair);
        }
        if(format==="clock") prompt=V.clock(part,reveal);
        if(format==="radical") prompt='<p class="radical-name">Найдите графему <b>«'+h(part.stem.trim().replace(/[.。]+$/u,""))+'»</b>.</p>';
        response=isWriting?writing(t,j,value,locked):controls(t,j,value,frozen,reveal,!review && (grouped?active:(paged || j===i)),format,paged && !frozen && !checkTogether);
      }
      if(ungraded)response=(grouped || exam) && !locked?'<p class="resource-note">'+(grouped?"Пункт исключён из оценки.":"Пункт без оценки.")+'</p>':"";
      const keyNote=part.keyNote && reveal ? '<p class="resource-note">'+h(part.keyNote)+'</p>' : "";
      const original=(format==="tone" || format==="order") && !review ? `<details class="format-original"><summary>Как в бланке</summary><p>${h(m.instruction)}</p><div class="preserve">${h(part.stem)}</div><ol>${part.options.map(o=>"<li>"+h(o)+"</li>").join("")}</ol></details>` : "";
      let actions="";
      if(grouped && paged && !isWriting && !checkTogether){
        if(!partChecked && format && !ungraded && !part.textInput)actions+=button("commit-part","Проверить ответ","outline","",value?"":"disabled");
        if(!partChecked)actions+=button("skip-part",ungraded?"Отметить как просмотренный":"Пропустить пункт","plain");
        if(partChecked && format && !ungraded && value && !expected(t,j).includes(value))actions+=button("retry-part","Попробовать снова","plain");
      }
      return `<section class="answer-block" data-item="${j}"${examGroup}>${(paged && !grouped) || t.origin?"":`<h3 class="part-label">Пункт ${h(labelFor(t,j))}</h3>`}${prompt}${response}${reveal || (ungraded && !grouped && !exam)?verdict(t,j,value,format):""}${reveal && !conflict(t,j)?C.solutionNote(t,j,value):""}${keyNote}${original}${actions?'<div class="elo-part-actions">'+actions+'</div>':""}</section>`;
    }).join("");
    let body = blocks;
    if(!parts.length) {
      const old=typeof val==="string" && val && m.parts?.length;
      body=`${t.display?C.spbuStem(t, stem):m.stem?stem(m.stem):""}${old?`<div class="preserve old-prompts">${m.parts.map((p,j)=>h(labelFor(t,j)+". "+p.stem)).join("\n")}</div>`:""}${writing(t,null,val,locked)}`;
    }
    if(isWriting && C.writingMail)body+=C.writingMail.render(t,val);
    if(grouped){
      if(!parts.length)body='<section class="answer-block" data-item="0" tabindex="-1">'+body+'</section>';
      if(locked)body+=isWriting?selfFeedback(t,run,false):detailed(t,run,false);
      else if(isWriting && !exam)body+=button("check","Перейти к самопроверке","outline","",R.hasAnswer(val)?"":"disabled");
      else if(checkTogether)body+=button("check-answers","Проверить ответы","primary","",R.hasAnswer(val)?"":"disabled");
      return body;
    }
    const nextTask=review ? (lastTask?`<a class="primary" href="${runHref(run.id)}">К результатам</a>`:button("review-next","Следующее задание","primary")) :
      (lastTask?button("end-last","К результатам","primary"):button("next","Следующее задание","primary"));
    let next=nextTask;
    if(!review && !exam) {
      if(paged && !lastPart) {
        next=(isWriting || checked)?button("part-next","Дальше","primary"):"";
      }
      if(isWriting && !locked && (!paged || lastPart))next=button("check","Перейти к самопроверке","primary","",R.hasAnswer(val)?"":"disabled");
      if(!isWriting && paged && !checked) {
        next=!parts[i].textInput && (format || partValue(val,i) || !opts(parts[i]).length) ? button("commit-part","Проверить ответ","primary","",partValue(val,i)?"":"disabled") : "";
      }
      if (format && checked && !conflict(t,i) && partValue(val,i) && !expected(t,i).includes(partValue(val,i))) next+=button("retry-part","Попробовать снова","plain");
      if(!locked && (!paged || !checked)){
        if(format && paged && conflict(t,i)) next=button("skip-part",lastPart && lastTask?"К результатам":"Дальше","primary");
        else next+=button(paged?"skip-part":"skip","Пропустить","plain");
      }
    }
    const prev=paged && i!==indices[0]?button("part-prev","Назад","plain"):run.at>0?button(review?"review-prev":"prev","Назад","plain"):"";
    return `${paged && !t.origin?sequence(run,t,indices,step):""}${body}
      ${locked && isWriting?selfFeedback(t,run):locked && !isWriting && (!paged || lastPart)?detailed(t,run):""}
      <div class="lesson-turn"><div>${prev}</div><div>${next}</div></div>`;
  }
  function questionView(run,review=false) {
    const {t,p}=question(run,run.at), m=model(t);
    const route=review?runHref(run.id):run.mode==="exam"?"#/archive":"#/practice";
    const mode=review?"Разбор":run.mode==="exam"?"Полный вариант":"Практика";
    if (C.spbuGroups?.has(t.id)) return C.spbuGroups.page({t,p,run,review,route,mode,navigation:partNavigation(run,review)});
    if (C.eloSources?.has(t.id)) return C.eloSources.page({t,p,run,review,route,mode,navigation:partNavigation(run,review)});
    const source=material(t,run,review);
    if (C.spbuQuestion) {
      let content;
      if (["unavailable","disputed"].includes(t.origin)) {
        const last = run.at === run.ids.length-1;
        const next = review ? (last ? '<a href="'+runHref(run.id)+'" class="primary">К результатам</a>' : button("review-next","Дальше","primary"))
          : button(last?"end-last":"next",last?"К результатам":"Дальше","primary");
        const showReason = review || run.finished || run.mode==="practice";
        const reason = t.origin === "disputed" && showReason ? '<p class="answer-origin"><strong>Расхождение в бланке · без оценки</strong></p><details class="reading-source"><summary>Почему пункт исключён</summary><p>'+h(t.explanation)+'</p>'+C.solutionNote(t,0,"")+'</details>' : "";
        const options = t.sourceOptions?.length ? '<ol class="source-list">'+t.sourceOptions.map(value=>"<li>"+h(value)+"</li>").join("")+"</ol>" : "";
        content='<p class="preserve">'+h(t.prompt)+'</p>'+options+reason+'<div class="lesson-turn"><div>'+(run.at>0?button(review?"review-prev":"prev","Назад","plain"):"")+'</div>'+next+'</div>';
      } else content=interactive(run,review);
      return C.spbuQuestion({t,p,run,review,route,mode,source,navigation:partNavigation(run,review),
        interactive:content,finish:review?"":button("finish",run.mode==="exam"?"Сдать вариант":"Завершить раунд","plain")});
    }
    const fullBrief=t.mode==="self" && m.instruction.length>160;
    const positionPractice=run.mode==="practice" && !review && m.parts?.length && m.parts.every(p=>p.insertion);
    const singleWord=positionPractice && m.parts.every(p=>p.insertion.word===m.parts[0].insertion.word);
    const format=run.mode==="practice" && m.practiceFormat;
    const titles={tone:"Какие тоны у этого слова?",order:"Как собрать высказывание?"};
    const visual=V.descriptions[format];
    const heading=(!review && (visual?.title || titles[format])) || (positionPractice ? (singleWord?"Где поставить "+m.parts[0].insertion.word+"?":"Где поставить слово?") : fullBrief?(t.topic==="Говорение"?"Устное задание":m.material?"Вопрос по тексту":"Письменное задание"):m.instruction);
    const hints={tone:"Выберите тон каждого слога цифрами 0–4. Нажмите на иероглиф, чтобы изменить тон.",order:"Выбирайте фрагменты по порядку. Нажатие на фрагмент в собранной фразе убирает его.",gap:"Выберите слово и прочитайте предложение. До проверки слово можно заменить."};
    const shortcutHint=(visual?.hint || hints[format] || "Клавиша на кнопке выбирает ответ.")+' <kbd>Пробел</kbd> или <kbd>Enter</kbd> — '+(format?"проверить и продолжить.":"дальше.");
    return `<div class="lesson"><div class="lesson-top"><div><a href="${route}">${review?"К результатам":run.mode==="exam"?"К вариантам":"К темам"}</a><span>${mode}</span></div>${partNavigation(run,review)}</div>
      <article class="exercise" aria-labelledby="exercise-title"${!review && t.mode==="auto"?' aria-describedby="exercise-keys"':""}${review?"":' tabindex="-1"'}><header><h1 id="exercise-title" class="${heading.length>105?"long-title":""}">${h(heading)}</h1>
      ${!review && t.mode==="auto"?`<p id="exercise-keys" class="shortcut-hint">${shortcutHint}</p>`:""}</header>
      ${fullBrief?`<div class="writing-brief preserve">${h(m.instruction)}</div>`:""}${m.lengthHint?`<p class="length-hint">${h(m.lengthHint)}</p>`:""}
      ${m.requirements?`<details class="reading-source"><summary>Требования к работе</summary><div class="reading-text preserve">${h(m.requirements)}</div></details>`:""}
      ${source?`<div class="lesson-material">${source}</div>`:""}
      <div class="interactive">${interactive(run,review)}</div></article>
      <div class="lesson-foot"><span>${h(stamp(p))} · № ${h(t.number)}</span>${review?"":button("finish",run.mode==="exam"?"Сдать вариант":"Завершить раунд","plain")}</div></div>`;
  }
  function firstEditableBlank(run){
    for(const id of run.ids){
      if(run.marks[id])continue;
      const blank=R.responses(byTask.get(id).t,run).find(({i,status})=>status==="skipped" && !run.steps?.[id]?.checked?.[i]);
      if(blank)return {id,i:blank.i};
    }
  }
  handlers["return-to-blanks"]=()=>{
    const run=runNow(), blank=firstEditableBlank(run);
    if(!blank)return;
    run.at=run.ids.indexOf(blank.id);
    if(blank.i!==null)stepFor(run,byTask.get(blank.id).t).at=blank.i;
    window.addEventListener("hashchange",()=>{
      const row=main.querySelector('[data-item="'+blank.i+'"]');
      if(row){row.tabIndex=-1;row.focus({preventScroll:true});row.scrollIntoView({block:"nearest"});}
    },{once:true});
    save(run);location.hash=runHref(run.id);
  };
  function confirmView(run){
    const sum=R.responseSummary(run,byTask);
    const missing=firstEditableBlank(run);
    return `<section class="finish-box"><h1>${run.mode==="exam"?"Сдать вариант?":"Завершить раунд?"}</h1><p>Отвечено на ${sum.answered} из ${sum.total} пунктов. ${sum.skipped?"Без ответа — "+sum.skipped+".":"Все доступные пункты заполнены."} ${sum.unavailable?"Без записи — "+sum.unavailable+".":""} После завершения откроется разбор.</p><div>${button("submit","Завершить и проверить","primary")}${missing?button("return-to-blanks","Вернуться к пропускам","outline"):'<a class="outline" href="'+runHref(run.id)+'">Вернуться к заданиям</a>'}</div></section>`;
  }
  function results(run){
    const sum=R.responseSummary(run,byTask);
    const autoTasks=run.mode==="exam" && C.school==="elo"?run.ids.filter(id=>byTask.get(id).t.mode==="auto" && run.marks[id]?.status!=="unavailable"):[];
    const whole=autoTasks.length?"<p>Целиком верно выполнено "+autoTasks.filter(id=>run.marks[id]?.status==="correct").length+" из "+autoTasks.length+" заданий с проверкой по ключу.</p>":"";
    return `<section class="page-title"><h1>Результаты</h1><p>${h(run.title)} · ${taskCount(run.ids.length)}</p>${whole}</section>
      <div class="progress-strip">${[["correct","Верно"],["wrong","Ошибки"],["self","Ждут самопроверки"],["skipped","Без ответа"],...(sum.unavailable?[["unavailable","Нет записи"]]:[]),...(sum.disputed?[["disputed","Без оценки"]]:[])].map(([k,label])=>`<div><strong>${sum[k]}</strong><span>${label}</span></div>`).join("")}</div>
      ${sum.self?`<div class="repeat"><div><h2>Самопроверка</h2><p>Сверьте свою работу с материалами задания и отметьте результат.</p></div>${button("pending","Открыть работу","primary")}</div>`:""}
      <div class="result-actions">${button("repeat-run","Повторить ошибки",sum.wrong?"primary":"outline","",sum.wrong?"":"disabled")}${sum.skipped?button("repeat-skips","Потренировать пропущенные","outline"):""}${button("again","Решить заново","outline")}</div>
      <div class="section-head"><h2>Разбор по заданиям</h2></div><div class="review-list">${run.ids.map((id,i)=>{
        const {t}=byTask.get(id),m=run.marks[id]?.status||"skipped";
        const outcomes=R.responses(t,run), partial=outcomes.length>1 && outcomes.some(r=>r.status==="skipped") && outcomes.some(r=>r.status==="correct" || r.status==="wrong");
        const label=partial?"Верно "+outcomes.filter(r=>r.status==="correct").length+" · ошибок "+outcomes.filter(r=>r.status==="wrong").length+" · пропущено "+outcomes.filter(r=>r.status==="skipped").length:decision[m];
        return `<a href="${runHref(run.id)}/review/${i}"><strong>${h(run.mode==="exam"?t.number:i+1)}</strong><span>${h(t.skill||t.topic)}</span><small class="status ${partial?"partial":m}">${label}</small></a>`;
      }).join("")}</div><div class="result-actions">${C.compareLink(run)}${C.shareControls()}<a href="#/progress">Все мои попытки</a></div>`;
  }
  pages.run=(id,sub,i)=>{
    const run=runs.get(id);
    if(!run)return `<div class="empty"><h1>Попытка не найдена</h1><p>Сохранённые попытки доступны в браузере, где вы их начали.</p><a href="#/archive">Выбрать вариант</a></div>`;
    if(run.finished){
      if(sub==="review"){
        const n=Number(i);run.at=Number.isInteger(n)&&n>=0&&n<run.ids.length?n:0;
        return questionView(run,true);
      }
      return results(run);
    }
    if(sub==="finish")return confirmView(run);
    return questionView(run)+C.shareControls();
  };
  function jump(index){
    const run=runNow();if(!run||run.finished)return;
    if (C.spbuGroups?.focusIndex(run,Number(index)) || C.eloSources?.focusIndex(run,Number(index))) return;
    run.at=Math.min(run.ids.length-1,Math.max(0,Number(index)||0));
    save(run);render(true);
  }
  function review(index){
    const run=runNow();if(!run?.finished)return;
    location.hash=runHref(run.id)+"/review/"+Math.min(run.ids.length-1,Math.max(0,Number(index)||0));
  }
  handlers.jump=jump;handlers["review-jump"]=review;
  function adjacent(run,delta) {
    const index=run.at+delta;
    return index>=0 && index<run.ids.length?index:-1;
  }
  handlers.prev=()=>jump(adjacent(runNow(),-1));handlers.next=()=>jump(adjacent(runNow(),1));
  handlers["review-prev"]=()=>review(adjacent(runNow(),-1));handlers["review-next"]=()=>review(adjacent(runNow(),1));
  handlers.finish=()=>{const run=runNow();if(run && !run.finished)location.hash=runHref(run.id)+"/finish";};
  function refreshArea(run,focus) {
    if(C.eloSources?.refresh(run,focus))return;
    const area=main.querySelector(".interactive");
    if(!area)return;
    const openClock=area.querySelector(".clock-source[open]")?.closest("[data-item]")?.dataset.item;
    area.innerHTML=interactive(run,run.finished);
    if(openClock!==undefined)area.querySelector(`[data-item="${openClock}"] .clock-source`)?.setAttribute("open","");
    const passage=main.querySelector("[data-guided-passage]");
    if(passage && !run.finished){
      const {t}=question(run,run.at), quotes=currentQuotes(t,run);
      passage.innerHTML=V.passage(model(t).material,quotes);
      if(focus===".quick-verdict" && quotes.length)passage.closest("details").open=true;
    }
    if(focus){
      const el=area.querySelector(focus);
      if(el){if(!el.matches("button,textarea,input"))el.tabIndex=-1;el.focus({preventScroll:true});}
    }
  }
  function savePart(run,t,i,value) {
    const values=Array.isArray(run.answers[t.id])?run.answers[t.id].slice():[];
    values[i]=value;
    run.answers[t.id]=values;
  }
  function checkStep(run,t,i) {
    const step=stepFor(run,t);
    step.checked[i]=true;
    if(R.partIndices(t,run).every(j=>step.checked[j]))grade(run,t.id);
    save(run);
    refreshArea(run,".quick-verdict");
  }
  function activateExamPart(block) {
    if (!block || block.closest("[data-elo-sheet]") || block.getAttribute("aria-current")==="step") return;
    const run=runNow();
    const {t}=question(run,run.at);
    const area=block.closest(".interactive");
    const previous=area.querySelector("[data-exam-part][aria-current]");
    if (previous) {
      previous.removeAttribute("aria-current");
      for (const option of previous.querySelectorAll("[aria-keyshortcuts]")) option.removeAttribute("aria-keyshortcuts");
    }
    block.setAttribute("aria-current","step");
    for (const option of block.querySelectorAll("[data-shortcut]")) option.setAttribute("aria-keyshortcuts",option.dataset.shortcut);
    stepFor(run,t).at=Number(block.dataset.item);
    save(run);
  }
  main.addEventListener("focusin", event => activateExamPart(event.target.closest("[data-exam-part]")));

  main.addEventListener("keydown", event => {
    const target=event.target;
    const exercise=target.closest(".exercise[tabindex]");
    if (!exercise || exercise.hasAttribute("data-source-sheet") || event.defaultPrevented || event.isComposing || event.keyCode===229 ||
        event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || target.isContentEditable) return;
    if (target.matches("input[data-text-answer]") && event.key === "Enter") {
      const action = exercise.querySelector('[data-do="commit-part"]:enabled, .lesson-turn :is([data-do="next"],[data-do="end-last"]):enabled');
      if (action && !event.repeat) { event.preventDefault(); action.click(); }
      return;
    }
    // Leave native activation, typing, media playback and disclosure controls intact.
    if (target.closest('input, textarea, select, audio, video, summary, a, [role="textbox"], [contenteditable="true"]')) return;
    const focusedButton=target.closest("button");
    if (focusedButton && !focusedButton.matches(".answer-option,.format-button")) return;
    const part=exercise.querySelector('[data-exam-part][aria-current="step"]') || exercise.querySelector(".answer-block");
    const run=runNow();
    if (!run || run.finished) return;

    if (event.key==="Backspace" && part?.querySelector(".undo-fragment:enabled")) {
      event.preventDefault();
      if (!event.repeat) part.querySelector(".undo-fragment").click();
      return;
    }
    let shortcut = event.key;
    if (C.school === "spbu" && part?.querySelector(".spbu-fragments, .insertion-line") && /^[a-d]$/i.test(shortcut)) {
      shortcut = String("ABCD".indexOf(shortcut.toUpperCase())+1);
    }
    if (shortcut.length===1 && answerKeys.includes(shortcut)) {
      const option=part?.querySelector(`button[data-shortcut="${shortcut}"]:enabled`);
      if (!option) return;
      event.preventDefault();
      if (event.repeat) return;
      option.click();
      if (run.mode==="exam") {
        part.focus({preventScroll:true});
        option.scrollIntoView({block:"nearest"});
      } else {
        exercise.querySelector(".quick-verdict")?.scrollIntoView({block:"nearest"});
      }
      return;
    }
    if (event.key!=="Enter" && event.key!==" ") return;
    // Tab can focus any answer. Enter/Space must still select that answer natively.
    if (focusedButton && (focusedButton.matches(".format-button") || focusedButton.getAttribute("aria-pressed")!=="true")) return;
    const following=part?.nextElementSibling;
    const nextPart=following?.matches("[data-exam-part]") ? following : null;
    const next=exercise.querySelector('.lesson-turn :is([data-do="commit-part"],[data-do="part-next"],[data-do="next"],[data-do="end-last"],[data-do="skip-part"].primary):enabled');
    if (!nextPart && !next) return;
    event.preventDefault();
    if (event.repeat) return;
    if (nextPart) {
      nextPart.focus({preventScroll:true});
      nextPart.scrollIntoView({block:"nearest"});
    } else {
      next.click();
    }
  });
  handlers.choose=(key,el)=>{
    const run=runNow();if(!run || run.finished)return;
    const {t}=question(run,run.at),i=Number(el.dataset.part),part=partsFor(t,run)[i];
    if(!part || (model(t).practiceFormat && conflict(t,i)) || run.marks[t.id] || !opts(part).some(o=>o.key===key))return;
    const step=stepFor(run,t);
    const checkTogether=C.eloSources?.checksTogether(t,run);
    if(run.mode==="practice" && (step.at!==i || (!checkTogether && step.checked[i])))return;
    if(run.mode==="exam") activateExamPart(el.closest("[data-exam-part]"));
    savePart(run,t,i,key);
    if(run.mode==="practice"){
      const format=model(t).practiceFormat;
      if(format || checkTogether){
        save(run);refreshArea(run,format==="gap"?".gap-sentence":'.answer-option[aria-pressed="true"]');
      }else checkStep(run,t,i);
      return;
    }
    save(run);
    // Keep a long exam page and its media in place while changing one selection.
    const group=el.closest(".choices");
    for(const btn of group.querySelectorAll(".answer-option")){
      const selected=btn===el;
      btn.classList.toggle("chosen",selected);
      btn.setAttribute("aria-pressed",String(selected));
    }
    if (!el.closest(".exercise").contains(document.activeElement)) el.closest("[data-exam-part]").focus({preventScroll:true});
  };
  handlers["format-edit"]=(raw,el)=>{
    const run=runNow();
    if(!run || run.finished || run.mode!=="practice") return;
    const {t}=question(run,run.at), kind=model(t).practiceFormat, step=stepFor(run,t), i=step.at;
    if(!["tone","order"].includes(kind) || run.marks[t.id] || step.checked[i] || Number(el.closest("[data-item]")?.dataset.item)!==i) return;
    const part=model(t).parts[i], value=partValue(run.answers[t.id],i), n=Number(raw);
    if(!Number.isInteger(n)) return;
    const draft=F.change(kind,part,formatState(step,i,part,value),el.dataset.op,n);
    if(!draft) return;
    (step.drafts ||= {})[i]=draft;
    savePart(run,t,i,F.encode(kind,part,draft.digits,expected(t,i)));
    save(run);refreshArea(run,".format-editor");
  };
  handlers["retry-part"]=()=>{
    const run=runNow();
    if(!run || run.finished || run.mode!=="practice") return;
    const {t}=question(run,run.at), step=stepFor(run,t), i=step.at, value=partValue(run.answers[t.id],i);
    if(!model(t).practiceFormat || conflict(t,i) || !step.checked[i] || !value || expected(t,i).includes(value)) return;
    delete run.marks[t.id];delete step.checked[i];
    if(step.drafts) delete step.drafts[i];
    savePart(run,t,i,"");save(run);refreshArea(run,".step-line");
  };
  handlers["commit-part"]=()=>{
    const run=runNow();if(!run || run.finished || run.mode!=="practice")return;
    const {t}=question(run,run.at),step=stepFor(run,t);
    if(!run.marks[t.id] && !step.checked[step.at] && partValue(run.answers[t.id],step.at))checkStep(run,t,step.at);
  };
  function moveStep(delta) {
    const run=runNow();if(!run || run.finished)return;
    const {t}=question(run,run.at),step=stepFor(run,t);
    const indices=R.partIndices(t,run);
    step.at=indices[Math.max(0,Math.min(indices.indexOf(step.at)+delta,indices.length-1))];
    save(run);
    refreshArea(run,".step-line");
    const row=main.querySelector(".step-line");
    if(row && row.getBoundingClientRect().top<0)row.scrollIntoView({block:"start"});
  }
  handlers["part-next"]=()=>moveStep(1);
  handlers["part-prev"]=()=>moveStep(-1);
  handlers["skip-part"]=()=>{
    const run=runNow();if(!run || run.finished || run.mode!=="practice")return;
    const {t}=question(run,run.at),step=stepFor(run,t);
    if(run.marks[t.id])return;
    if(t.mode==="auto"){
      if(step.drafts) delete step.drafts[step.at];
      savePart(run,t,step.at,"");
      step.checked[step.at]=true;
      if(R.partIndices(t,run).every(j=>step.checked[j]))grade(run,t.id);
    }
    if(main.querySelector("[data-elo-sheet]")){save(run);refreshArea(run,".quick-verdict");return;}
    if(step.at!==R.partIndices(t,run).at(-1)){moveStep(1);return;}
    if(t.mode==="self")grade(run,t.id);
    save(run);
    if(run.marks[t.id]?.status==="self"){refreshArea(run,".writing-check");return;}
    const next=adjacent(run,1);if(next>=0)jump(next);else handlers["end-last"]();
  };
  handlers["end-last"]=()=>{
    const run=runNow();
    if(run.mode==="practice" && run.ids.every(id=>run.marks[id])) handlers.submit();
    else handlers.finish();
  };
  handlers.check=()=>{
    const run=runNow();if(!run||run.mode!=="practice"||run.finished)return;
    const {t}=question(run,run.at);
    if(t.mode!=="self" || !R.hasAnswer(run.answers[t.id]) || run.marks[t.id])return;
    grade(run,t.id);save(run);if(C.eloSources?.refresh(run,".writing-check"))return;render();
    main.querySelector(".feedback")?.scrollIntoView({block:"nearest"});
  };
  function checkReading(allowSkips){
    const run=runNow();if(!run || run.finished)return;
    const {t}=question(run,run.at);
    if(!C.eloSources?.checksTogether(t,run) || run.marks[t.id] || !R.hasAnswer(run.answers[t.id]))return;
    if(!allowSkips && C.eloSources.warnBeforeChecking?.(t,run))return;
    grade(run,t.id);
    save(run);
    refreshArea(run,".quick-verdict");
  }
  handlers["check-answers"]=()=>checkReading(false);
  handlers["check-with-skips"]=()=>checkReading(true);
  handlers.skip=()=>{
    const run=runNow();if(!run||run.finished)return;
    const next=adjacent(run,1);if(next<0) handlers.finish();else jump(next);
  };
  handlers.self=status=>{
    const run=runNow();if(!run||!["correct","wrong"].includes(status))return;
    const {t}=question(run,run.at);
    if(t.mode!=="self"||!run.marks[t.id]||!R.hasAnswer(run.answers[t.id]))return;
    setMark(run,t.id,status);save(run);if(!C.eloSources?.refresh(run,".writing-check"))render();
  };
  handlers.submit=()=>{
    const run=runNow();if(!run||run.finished)return;
    for(const id of run.ids){
      if(!run.marks[id])grade(run,id);
    }
    run.finished=true;
    save(run);
    if(location.hash===runHref(run.id)) render(true);
    else location.hash=runHref(run.id);
  };
  handlers.pending=()=>{const run=runNow();review(run.ids.findIndex(id=>run.marks[id]?.status==="self"));};
  handlers["repeat-run"]=()=>{
    const plan=R.responsePlan(runNow(),byTask,"wrong");
    start("practice","Работа над ошибками",plan.ids,null,plan.partScope);
  };
  handlers["repeat-skips"]=()=>{
    const plan=R.responsePlan(runNow(),byTask,"skipped");
    start("practice","Пропущенные пункты",plan.ids,null,plan.partScope);
  };
  handlers.again=()=>{
    const run=runNow();
    start(run.mode,run.title,run.ids,run.paperId,run.partScope,run.assignment);
  };
  Object.assign(C,{labelFor,describe});
  C.sessionParts={interactive,material,currentQuotes,stepFor,partsFor};
  main.addEventListener("input",e=>{
    const el=e.target, slot=el.dataset.response;
    if(slot===undefined)return;
    const run=runNow();if(!run||run.finished)return;
    const {t}=question(run,run.at);if(run.marks[t.id])return;
    if(el.matches("[data-text-answer]")) C.wordEditor?.sync(el);
    if(el.matches("textarea"))C.writingVolume?.update(el,t);
    if(slot==="text")run.answers[t.id]=el.value;
    else{
      const values=Array.isArray(run.answers[t.id])?run.answers[t.id].slice():[];
      values[Number(slot)]=el.value;run.answers[t.id]=values;
    }
    save(run);
    const section=el.closest("[data-elo-task]") || main;
    if(t.mode==="self")C.writingMail?.update(section,t,run.answers[t.id]);
    const check=section.querySelector('[data-do="check"],[data-do="check-answers"]');
    if(check)check.disabled=!R.hasAnswer(run.answers[t.id]);
    const commit=(el.closest("[data-item]") || section).querySelector('[data-do="commit-part"]');
    if(commit)commit.disabled=!el.value.trim();
  });
})();
