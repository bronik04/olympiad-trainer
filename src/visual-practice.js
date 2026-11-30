(function(){
  "use strict";
  const C=window.OlympiadApp;
  if(!C)return;
  const {h}=C;
  const descriptions={
    pairs:{name:"Пары антонимов",title:"Какое слово противоположно по смыслу?",hint:"Выберите слово для пары."},
    clock:{name:"Время на циферблате",title:"Который час?",hint:"Прочитайте время по стрелкам и выберите запись на китайском."},
    radical:{name:"Графема в иероглифе",title:"Где спрятана графема?",hint:"Выберите иероглиф. После проверки увидите черты графемы."},
    reading:{name:"Опора в тексте",title:"Что об этом сказано в тексте?",hint:"Прочитайте утверждение и выберите ответ."}
  };
  const han=text=>'<span lang="zh-Hans">'+h(text)+'</span>';
  function taskText(text, wrap=false) {
    if (/\p{Script=Han}/u.test(text) && !/[\p{Script=Cyrillic}\p{Script=Latin}]/u.test(text)) return han(text);
    const markup=h(text).replace(/\p{Script=Han}[\p{Script=Han}，。！？、；：“”《》]*/gu, word =>
      '<span lang="zh-Hans">'+word+'</span>');
    return wrap ? "<span>"+markup+"</span>" : markup;
  }
  const readingLabels={"对":"Верно","不对":"Неверно","没说":"Не сказано"};
  function option(kind,text){
    if(kind==="reading" && readingLabels[text]) return "<span>"+han(text)+" · "+h(readingLabels[text])+"</span>";
    if(kind==="clock") return han(text.trim().replace(/[.。]+$/u,"").replace(/\s+/gu,""));
    if(kind==="pairs" || kind==="radical") return han(text);
    return taskText(text,true);
  }
  function pair(part,right,reveal,previous){
    const left=part.pairWord || part.stem, context=part.pairContext;
    const sentence=context?'<p class="pair-context" lang="zh-Hans">'+h(context.before)+'<b>'+h(context.target)+'</b>'+h(context.after)+'</p>':"";
    return sentence+ '<div class="word-pair">'+han(left)+'<span class="pair-arrow" aria-hidden="true">↔</span><span class="pair-partner'+(reveal?' resolved':'')+'" lang="zh-Hans">'+h(right||"…")+'</span></div>'+
      (part.pairNote?'<p class="resource-note">'+h(part.pairNote)+'</p>':"")+
      (previous?'<p class="previous-pair">Предыдущая пара · '+han(previous.join(" ↔ "))+'</p>':"");
  }
  const ticks=Array.from({length:60},(_,i)=>'<line x1="0" y1="'+(i%5?-78:-74)+'" x2="0" y2="-81" transform="rotate('+i*6+')" stroke="'+(i%5?'#b4aa96':'#514a3b')+'" stroke-width="'+(i%5?1:2)+'"/>').join("");
  const numerals=Array.from({length:12},(_,i)=>{
    const n=i+1, angle=n*Math.PI/6;
    return '<text x="'+(63*Math.sin(angle)).toFixed(2)+'" y="'+(4.5-63*Math.cos(angle)).toFixed(2)+'">'+n+'</text>';
  }).join("");
  function timeText(part){const [hour,minute]=part.time;return hour+":"+String(minute).padStart(2,"0");}
  function clock(part,reveal){
    const [hour,minute]=part.time, time=timeText(part);
    const period=part.stem.includes(":")?(hour>=12?"После полудня":"До полудня"):"";
    return `<div class="clock-prompt"><svg class="practice-dial" viewBox="-90 -90 180 180" role="img" aria-label="Время на часах ${time}">
      <circle r="85" fill="#fcf9ed" stroke="#a89d86" stroke-width="1.5"/><g stroke-linecap="round">${ticks}</g>
      <g fill="#49483d" font-size="13" text-anchor="middle">${numerals}</g>
      <g stroke-linecap="round"><line x1="0" y1="4" x2="0" y2="-38" stroke="#282a23" stroke-width="5.5" transform="rotate(${(hour%12)*30+minute/2})"/>
      <line x1="0" y1="7" x2="0" y2="-55" stroke="#922e25" stroke-width="3.5" transform="rotate(${minute*6})"/></g><circle r="4" fill="#292b24"/></svg>
      <div class="clock-details">${reveal?'<strong>'+time+'</strong>':''}${period?'<span>'+period+'</span>':''}<details class="clock-source"><summary>Условие из бланка</summary>${h(part.stem)}</details></div></div>`;
  }
  function passage(text,quotes){
    const spans=quotes.map(quote=>({at:text.indexOf(quote),quote})).sort((a,b)=>a.at-b.at);
    let out="", start=0;
    for(const {at,quote} of spans){
      if(at<start)continue;
      out+=taskText(text.slice(start,at))+"<mark>"+taskText(quote)+"</mark>";
      start=at+quote.length;
    }
    return out+taskText(text.slice(start));
  }
  function feedback(kind,part,solution,chosen){
    if(kind==="pairs") return chosen && chosen!==solution?"Ваш выбор — "+han(chosen):"";
    if(kind==="clock") return "По ключу — "+option(kind,solution);
    if(kind==="radical"){
      const {symbol,note,image}=part.alternativeComponents?.[solution] || part.component;
      return '<span class="component-result"><img width="104" height="104" src="'+h(image)+'" alt="'+h(solution+", выделена графема "+symbol)+'"><span>'+han(solution+" · "+symbol)+'<small>'+h(note)+'</small></span></span>';
    }
    const evidence=part.evidence;
    const quotes=evidence.quotes.map(quote=>han("«"+quote+"»")).join(" ");
    return h(readingLabels[solution]||solution)+" · "+h(evidence.note)+(quotes?'<br>'+quotes:'');
  }
  C.visualPractice={descriptions,taskText,option,pair,clock,passage,feedback};
})();
