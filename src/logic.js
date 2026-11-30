/* Pure rules, also used by the Node checks. */
(function (scope) {
  "use strict";
  const plural = (n, one, few, many) => {
    const tail = n % 100, last = n % 10;
    return last === 1 && tail !== 11 ? one : last >= 2 && last <= 4 && (tail < 12 || tail > 14) ? few : many;
  };
  const numeral = (n, forms) => n + " " + plural(n, ...forms);
  const year = value => value.slice(0, 4) + "/" + value.slice(-2);
  function inGrade(group, selected) {
    if (!selected) return true;
    const bounds = group.split(/[-–—]/).map(Number);
    return Number(selected) >= bounds[0] && Number(selected) <= (bounds[1] || bounds[0]);
  }
  function matches(paper, filters) {
    return (!filters.year || paper.year === filters.year) && (!filters.stage || paper.stage === filters.stage) && inGrade(paper.grade, filters.grade);
  }
  function normalized(value) {
    return String(value ?? "").normalize("NFKC").toLocaleLowerCase("ru").trim().replace(/[ \t\n\r\u00a0]+/g, " ");
  }
  function comparable(value, unordered = false) {
    const s = normalized(value);
    if (!/^\d+(?:[\s,;.、/|\-]+\d+)*$/u.test(s)) return s;
    const tokens = s.match(/\d+/g);
    if (unordered) tokens.sort((a,b) => Number(a) - Number(b));
    return tokens.join("|");
  }
  function same(value, expected, accepted = [], unordered = false) {
    return !!normalized(value) && [expected, ...accepted].some(key => comparable(value, unordered) === comparable(key, unordered));
  }
  // Numeric pinyin lets a student enter tones on a keyboard without diacritics.
  function pinyinKey(text) {
    const marks = ["", "\u0304", "\u0301", "\u030c", "\u0300", ""];
    return text.replace(/u:|v/g,"ü").replace(/([a-zü]+)([0-5])/g, (_,syllable,digit) => {
      const match = /a|e/.exec(syllable) || /o(?=u)/.exec(syllable) || /[aeiouü](?!.*[aeiouü])/.exec(syllable);
      if (!match) return syllable + digit;
      const at = match.index + 1;
      return (syllable.slice(0,at) + marks[Number(digit)] + syllable.slice(at)).normalize("NFC");
    }).replace(/[\s'’]+/g,"");
  }
  function wordMatches(part, answer) {
    const keys = new Set([part.answer, ...(part.accepted || [])].map(normalized));
    const words = new Set(normalized(answer).split(/[\s,;、/|。.!?]+/u).filter(Boolean));
    const matched = [], unmatched = [];
    for (const word of words) (keys.has(word) ? matched : unmatched).push(word);
    return {matched, unmatched};
  }
  function partCorrect(task, index, answer) {
    const part = task.parts[index];
    if (task.wordScoreLimit) return wordMatches(part, answer).matched.length > 0;
    if (part.textInput && part.inputKind === "regionCapital") {
      const value = normalized(answer);
      return [part.answer, ...(part.accepted || [])].some(key => {
        const expected = normalized(key);
        if (value === expected) return !!value;
        const names = expected.split(/\s*,\s*/u);
        if (names.length !== 2) return false;
        const [region, capital] = names;
        if (!value.startsWith(region) || !value.endsWith(capital)) return false;
        // Match only the separator between the two names, keeping internal hyphens intact.
        const separator = value.slice(region.length, value.length - capital.length);
        return /^(?:\s+|\s*[,、;:/|–—-]\s*)$/u.test(separator);
      });
    }
    const clean = text => {
      const value = normalized(text);
      if (!part.textInput) return value;
      if (part.inputKind === "pinyin") return pinyinKey(value);
      if (part.inputKind === "number") return value.replace(/\s+/g,"");
      if (part.inputKind === "sequence") return value.replace(/[\s,，、;]+/g,"");
      if (part.inputKind === "sentence" || part.inputKind === "correction") return value.replace(/[\s,、;:!?。“”‘’「」『』《》"]/gu,"").replace(/\.$/u,"");
      if (!/\p{Script=Han}/u.test(value)) return value;
      return value.replace(/(?<=\p{Script=Han}) +(?=\p{Script=Han})/gu, "").replace(/[。.!！?？]$/u,"");
    };
    const value = clean(answer);
    return !!value && (part.correctionPattern?.test(value) || same(value, clean(part.answer), (part.accepted || []).map(clean), !!part.unordered));
  }
  function evaluate(task, answer, indices) {
    if (task.mode !== "auto") return null;
    if (task.wordScoreLimit) {
      const lists = task.parts.map((part, i) => wordMatches(part, answer?.[i]).matched);
      const selected = indices ? indices.map(i => lists[i]) : lists;
      const points = Math.min(task.wordScoreLimit, new Set(selected.flat()).size);
      // A repeat of individual prompts can be completed with one word for each selected prompt.
      const scoped = selected.length > 0 && selected.length < lists.length;
      const correct = points === task.wordScoreLimit || (scoped && selected.every(words => words.length));
      return {correct, details:lists.map(words => words.length > 0), points};
    }
    if (task.parts?.length) {
      const details = task.parts.map((part, i) => {
        const label = task.layout?.parts?.[i]?.label || part.label;
        if (task.layout?.conflictParts?.includes(label)) return null;
        return partCorrect(task, i, answer?.[i]);
      });
      const graded = indices ? indices.map(i => details[i]) : details;
      return {correct: graded.every(result => result !== false) && graded.includes(true), details};
    }
    return {correct: same(answer, task.answer, task.accepted || [], !!task.unordered)};
  }
  function partIndices(task, run) {
    const indices = (task.layout?.parts || task.parts || []).map((_, i) => i);
    const selected = run.partScope?.[task.id];
    return Array.isArray(selected) ? indices.filter(i => selected.includes(i)) : indices;
  }

  function partOutcomes(task, run) {
    const indices = partIndices(task, run);
    const answer = run.answers[task.id];
    const {details} = evaluate(task, answer, indices);
    return details.map((ok, i) => {
      if (!indices.includes(i)) return "outside";
      if (ok === null) return "disputed";
      if (!hasAnswer(answer?.[i])) return "skipped";
      return ok ? "correct" : "wrong";
    });
  }

  function autoStatus(task, run) {
    const result=evaluate(task,run.answers[task.id],partIndices(task,run));
    if(result.correct)return "correct";
    if(result.details && !partOutcomes(task,run).some(status=>status==="wrong" || status==="correct"))return "skipped";
    return "wrong";
  }

  // Merge only graded responses. A later attempt can cover just one original letter.
  function learningProgress(runs, byTask) {
    const evidence = new Map();
    for (const run of runs) {
      for (const [id, mark] of Object.entries(run.marks)) {
        const task = byTask.get(id)?.t;
        if (!task || !["correct", "wrong"].includes(mark.status)) continue;
        const statuses = task.mode === "auto" && task.parts?.length ? partOutcomes(task, run) : [mark.status];
        const latest = evidence.get(id) || [];
        statuses.forEach((status, i) => {
          if (!["correct", "wrong"].includes(status)) return;
          if (!latest[i] || latest[i].time <= mark.time) latest[i] = {time:mark.time, status};
        });
        if (latest.length) evidence.set(id, latest);
      }
    }
    const ids = [], partScope = {};
    let correct = 0;
    for (const [id, latest] of evidence) {
      const task = byTask.get(id).t;
      const wrong = latest.flatMap((entry, i) => entry.status === "wrong" ? [i] : []);
      if (wrong.length) {
        ids.push(id);
        if (task.mode === "auto" && task.parts?.length) partScope[id] = wrong;
      } else if (task.mode !== "auto" || !task.parts?.length ||
          evaluate(task, []).details.every((v, i) => v === null || latest[i]?.status === "correct")) {
        correct++;
      }
    }
    return {checked:evidence.size, correct, ids, partScope};
  }

  function hasAnswer(value) {
    return Array.isArray(value) ? value.some(v => normalized(v)) : !!normalized(value);
  }
  function filled(task, answer) {
    return task.parts?.length && task.mode === "auto" ? task.parts.every((_, i) => normalized(answer?.[i])) : hasAnswer(answer);
  }
  function sample(items, count, random = Math.random) {
    const pool = items.slice();
    for (let i = 0; i < Math.min(pool.length, count); i++) {
      const next = i + Math.floor(random() * (pool.length - i));
      [pool[i], pool[next]] = [pool[next], pool[i]];
    }
    return pool.slice(0, count);
  }
  // Draw one task per selected kind each pass, redistributing spare places as pools empty.
  function mixedSample(groups, count, random = Math.random) {
    const pools = groups.filter(group => group.length).map(group => sample(group, count, random));
    const limit = Math.max(count, pools.length);
    const chosen = [];
    while (chosen.length < limit) {
      const available = pools.filter(pool => pool.length);
      if (!available.length) break;
      for (const pool of sample(available, limit - chosen.length, random)) chosen.push(pool.pop());
    }
    return sample(chosen, chosen.length, random);
  }
  function category(topic = "") {
    const t = topic.toLowerCase();
    if (/аудир|слух|аудио/.test(t)) return "Аудирование";
    if (/устн|говорен|монолог|устная/.test(t)) return "Говорение";
    if (/творч|письм|сочинен|эссе/.test(t)) return "Письмо";
    if (/фонет|слог|(?:^|[^а-яё])тон|пиньин|транскрип|инициал|финал|паллади|произношен/.test(t)) return "Фонетика";
    if (/иероглиф|черт|черты|графем|ключи|график|написание/.test(t)) return "Иероглифика";
    if (/текст|чтени|прочитан/.test(t)) return "Чтение";
    if (/страновед|культур|реалии|географ|истори|литератур|праздник|обычаи/.test(t)) return "Страноведение";
    if (/идиом|чэнъюй|фразеолог|пословиц|лексик|словосочет|сочета|синоним|антоним|смысл|значени|толкован|завершение фраз|перевод|тематич|лишн|омоним|словообразов/.test(t)) return "Лексика и перевод";
    if (/граммат|предлог|послелог|местоимен|нареч|суффикс|отриц|структур|служеб|сч[её]тн|частиц|модифик|морфем|член|глагол|синтакс|ошиб|подстанов|пропуск|предложен|порядок|союз|дополнени|сравнени|прилагател|числител/.test(t)) return "Грамматика";
    return "Другие задания";
  }
function choiceText(task, label, value) {
  if (!/^\d+$/.test(value ?? "") || !task.parts?.length) return "";
  const normalizedLabel = s => s.toUpperCase().replace(/[АВСЕ]/g,c=>({"А":"A","В":"B","С":"C","Е":"E"})[c]);
  const lines = task.prompt.split("\n");
  const marker = /^\s*([A-EАВСЕ])\s*[.．。)）、:：]/i;
  function options(line) {
    if (!line || /[A-EАВСЕ]\s*[。．]/i.test(line.replace(marker,""))) return [];
    const markers = [...line.matchAll(/(?:^|\s)(\d{1,2})[)）]\s*/gu)];
    if (markers.length<2 || markers.some((m,i)=>Number(m[1])!==i+1)) return [];
    const values = markers.map((m,i)=>line.slice(m.index+m[0].length,markers[i+1]?.index ?? line.length).trim());
    if(values.some(s=>!s || s.length>140))return [];
    return values;
  }
  const local=lines.filter(l=>{const m=l.match(marker);return m && normalizedLabel(m[1])===normalizedLabel(label);});
  if(local.length!==1)return "";
  const at=lines.indexOf(local[0]);
  const continuation=lines[at+1]?.trim();
  const nextLines=lines.slice(at+1).filter(line=>line.trim().length);
  // A wrapped row may contain more choices than the first line; leave it to the source.
  if (continuation && /^\d+[)）]/u.test(continuation)) return "";
  const own=options(local[0]);
  if(own.length && (nextLines.length===0 || marker.test(nextLines[0]) || !nextLines[0].includes(")"))) return own[Number(value)-1] || "";
  const common=lines.filter(l=>/^\s*1[)）]/u.test(l));
  if(common.length!==1 || lines.indexOf(common[0])>=at) return "";
  return options(common[0])[Number(value)-1] || "";
}

  // A response is one answerable field. Official task marks remain available in the review.
  function responses(task, run) {
    const id=task.id, value=run.answers[id], mark=run.marks[id]?.status;
    const indexed=partIndices(task,run);
    const scalar=!indexed.length || (task.mode==="self" && typeof value==="string" && value.length>0);
    const outcomes=task.mode==="auto" && task.parts?.length ? partOutcomes(task,run) : null;
    return (scalar?[null]:indexed).map(i=>{
      const answered=hasAnswer(i===null?value:value?.[i]);
      let status;
      if(task.origin==="disputed" || outcomes?.[i]==="disputed") status="disputed";
      else if(!answered && (task.origin==="unavailable" || task.missingAudio && !task.audioAlternative)) status="unavailable";
      else if(!answered) status="skipped";
      else status=outcomes?.[i] || mark || (task.mode==="auto" ? (evaluate(task,value).correct?"correct":"wrong") : "self");
      return {i,status};
    });
  }
  function responseSummary(run,bank) {
    const sum={total:0,answered:0,correct:0,wrong:0,skipped:0,self:0,unavailable:0,disputed:0};
    for(const id of run.ids) for(const {status} of responses(bank.get(id).t,run)) {
      sum[status]++;
      if(status==="disputed" || status==="unavailable")continue;
      sum.total++;
      if(status!=="skipped")sum.answered++;
    }
    return sum;
  }
  function responsePlan(run,bank,status) {
    const ids=[],partScope={};
    for(const id of run.ids) {
      const matches=responses(bank.get(id).t,run).filter(r=>r.status===status);
      if(!matches.length)continue;
      ids.push(id);
      if(matches[0].i!==null)partScope[id]=matches.map(r=>r.i);
    }
    return {ids,partScope};
  }
  // Skipping a later drill does not erase an answer already checked in another attempt.
  function responseHistory(runs,bank) {
    const latest=new Map();
    for(const run of runs) for(const id of run.ids) {
      const task=bank.get(id)?.t;
      const mark=run.marks[id];
      const step=run.mode==="practice" ? run.steps?.[id] : null;
      if(!task || (!mark && !step))continue;
      for(const response of responses(task,run)) {
        const {i}=response;
        const check=step?.lastCheck?.[i];
        if (!mark && !check && !step?.checked?.[i]) continue;
        // A retry unlocks the field. Keep its last verdict while a new answer is drafted.
        const useCheck=check && (step.checked?.[i] || !mark || response.status==="skipped");
        const status=useCheck ? check.status : response.status;
        const time=useCheck ? check.time : (mark?.time ?? run.updated ?? 0);
        if(!["correct","wrong","skipped"].includes(status))continue;
        const key=id+"/"+i, prev=latest.get(key);
        if(!prev || (status!=="skipped" && (prev.status==="skipped" || time>=prev.time)))latest.set(key,{id,i,time,status});
      }
    }
    const groups={wrong:new Map(),skipped:new Map()};
    const counts={correct:0,wrong:0,skipped:0};
    for(const {id,i,status} of latest.values()){
      counts[status]++;
      if(status==="correct")continue;
      const group=groups[status];
      if(!group.has(id))group.set(id,[]);
      if(i!==null)group.get(id).push(i);
    }
    const plan=group=>({ids:[...group.keys()],partScope:Object.fromEntries([...group].filter(([,indices])=>indices.length))});
    return {...counts,mistakes:plan(groups.wrong),blanks:plan(groups.skipped)};
  }

  function summary(run) {
    const result = {correct:0, wrong:0, skipped:0, self:0, unavailable:0};
    for (const id of run.ids) {
      const mark = run.marks[id]?.status;
      if (mark === "disputed") result.disputed = (result.disputed || 0) + 1;
      else if (mark && mark in result) result[mark]++;
      else if (run.finished) result.skipped++;
    }
    return result;
  }
  function latestMarks(runs) {
    const marks = new Map();
    for (const run of runs) for (const [id, mark] of Object.entries(run.marks)) {
      if (!["correct", "wrong"].includes(mark.status)) continue;
      if (!marks.has(id) || marks.get(id).time <= mark.time) marks.set(id, mark);
    }
    return marks;
  }
  const api = {responses, responseSummary, responsePlan, responseHistory, partCorrect, wordMatches, plural, numeral, year, matches, normalized, evaluate, hasAnswer, filled, sample, mixedSample, category, choiceText, summary, latestMarks, partIndices, partOutcomes, autoStatus, learningProgress};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else scope.OlympiadRules = scope.EloRules = api;
})(globalThis);
