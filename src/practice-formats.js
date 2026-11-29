(function(){
  "use strict";
  const C=window.OlympiadApp;
  if (!C) return;
  const {h,button}=C;
  const names={gap:"Слово в пропуске",tone:"Тоны по слогам",order:"Сборка фразы"};
  for(const [kind,config] of Object.entries(C.visualPractice.descriptions)) names[kind]=config.name;
  const tones=["нейтральный","первый","второй","третий","четвёртый"];
  const contours=["·","ˉ","ˊ","ˇ","ˋ"];
  const han=text=>'<span lang="zh-Hans">'+h(text)+'</span>';
  const lengthOf=(kind,part)=>kind==="tone"?Array.from(part.stem).length:part.fragments.length;
  const valuesOf=text=>(String(text).match(/[0-9]+/g)||[]).map(Number);
  const optionKey=(part,i)=>String(part.values?.[i] ?? i+1);
  function sequence(part,key){
    if (!key) return [];
    const i=part.options.findIndex((_,n)=>optionKey(part,n)===key);
    // A completed combination outside the printed choices is saved as readable digits.
    return valuesOf(i<0?key:part.options[i]);
  }
  function encode(kind,part,digits,accepted){
    const length=lengthOf(kind,part);
    if (digits.length!==length || Array.from(digits).some(v=>!Number.isInteger(v))) return "";
    const pattern=digits.join("–");
    const matches=part.options.flatMap((text,i)=>valuesOf(text).join("–")===pattern?[optionKey(part,i)]:[]);
    return matches.find(key=>accepted.includes(key)) || matches[0] || pattern;
  }
  function closest(part,keys,digits){
    const matched=seq=>seq.filter((v,i)=>digits[i]===v).length;
    return keys.map(key=>sequence(part,key)).reduce((a,b)=>matched(b)>matched(a)?b:a);
  }
  function change(kind,part,state,op,n){
    const digits=state.digits.slice();
    let at=state.at;
    if (kind==="tone"){
      const length=lengthOf(kind,part);
      if (op==="slot" && n>=0 && n<length) at=n;
      else if (op==="tone" && n>=0 && n<=4) {
        digits[at]=n;
        const next=Array.from({length},(_,i)=>i).find(i=>digits[i]==null);
        if(next!==undefined) at=next;
      } else return null;
    }else if(op==="piece" && n>=1 && n<=part.fragments.length && !digits.includes(n)){
      digits.push(n);
    }else if(op==="remove" && n>=0 && n<digits.length){
      digits.splice(n,1);
    }else return null;
    return {digits,at};
  }
  function gap(part,value,locked,correct,options){
    const word=options.find(o=>o.key===value)?.text || "";
    const style=locked && word ? (correct?" right":" mistaken") : "";
    return '<p class="gap-sentence">'+han(part.gap[0])+'<span class="gap-word'+style+'" lang="zh-Hans">'+h(word||"…")+'</span>'+han(part.gap[1])+'</p>';
  }
  function editButton(op,n,body,label,extra=""){
    return '<button type="button" class="format-button '+op+'" data-do="format-edit" data-op="'+op+'" data-value="'+n+'" aria-label="'+h(label)+'" '+extra+'>'+body+'</button>';
  }
  const shortcut=n=>'data-shortcut="'+n+'" aria-keyshortcuts="'+n+'"';
  function render(kind,part,state,locked,value,keys){
    const {digits,at}=state;
    if(kind==="tone"){
      const chars=Array.from(part.stem);
      const ref=locked && value?closest(part,keys,digits):[];
      const syllables=chars.map((c,i)=>{
        const number=digits[i], chosen=number!=null;
        const hint=chosen?(number===0?"Нейтр.":number+"-й тон"):"Выбрать";
        const grade=ref.length?(number===ref[i]?"right":"mistaken"):"";
        const label="Слог "+(i+1)+", "+c+(chosen?", "+tones[number]+" тон":"");
        return editButton("slot",i,han(c)+'<small>'+hint+'</small>',label,(locked?"disabled":"")+' data-status="'+grade+'" aria-pressed="'+(i===at && !locked)+'"');
      }).join("");
      const palette=locked?"":'<p class="format-caption">Тон слога '+(at+1)+' из '+chars.length+' · 0 — нейтральный</p><div class="format-bank">'+[1,2,3,4,0].map(n=>editButton("tone",n,'<kbd aria-hidden="true">'+n+'</kbd><span class="contour" aria-hidden="true">'+contours[n]+'</span>',tones[n]+" тон",shortcut(n)+' aria-pressed="'+(digits[at]===n)+'"')).join("")+'</div>';
      const status="Слог "+(at+1)+", "+chars[at]+". "+chars.map((c,i)=>c+" "+(digits[i]??"без тона")).join(", ");
      return '<div class="format-editor" role="group" aria-label="'+h(status)+'" tabindex="-1"><div class="syllables">'+syllables+'</div>'+palette+'</div>';
    }
    const pieces=part.fragments;
    const collected=digits.map((n,i)=>editButton("remove",i,han(pieces[n-1]||String(n)),"Убрать фрагмент "+n+(pieces[n-1]?", "+pieces[n-1]:""),locked?"disabled":"")).join("");
    const bank=locked?"":'<div class="format-bank">'+pieces.map((text,i)=>{
      const n=i+1;
      return editButton("piece",n,'<kbd aria-hidden="true">'+n+'</kbd>'+han(text),"Фрагмент "+n+", "+text,digits.includes(n)?"disabled":shortcut(n));
    }).join("")+'</div>'+button("format-edit","Убрать последний","plain undo-fragment",digits.length-1,'data-op="remove" '+(digits.length?'aria-keyshortcuts="Backspace"':"disabled"));
    const status="Ваш порядок"+(digits.length?" "+digits.join(", "):" пока пуст");
    return '<div class="format-editor" role="group" aria-label="'+h(status)+'" tabindex="-1"><p class="format-caption">Ваш порядок · '+digits.length+' из '+pieces.length+'</p><div class="assembled">'+(collected||'<span class="format-caption">'+(locked?"Без ответа":"Выберите начало высказывания")+'</span>')+'</div>'+bank+'</div>';
  }
  function explanation(kind,part,value,keys){
    if(kind==="gap"){
      const key=keys.includes(value)?value:keys[0];
      const word=part.options.find((_,i)=>optionKey(part,i)===key);
      if (keys.includes(value)) return "";
      return 'По ключу — <span lang="zh-Hans">'+h(part.gap[0])+'<b class="gap-correction">'+h(word)+'</b>'+h(part.gap[1])+'</span>';
    }
    const digits=sequence(part,value), ref=closest(part,keys,digits);
    if(kind==="tone"){
      const differences=Array.from(part.stem).flatMap((c,i)=>value && digits[i]!==ref[i]?[han(c)+" · ваш тон "+h(digits[i])+", по ключу "+ref[i]]:[]);
      return differences.join("<br>") || "Тоны по ключу — "+ref.join(" · ");
    }
    const phrase=ref.map(n=>part.fragments[n-1]);
    // Spacing preserves the source fragments, which may be words or full clauses.
    return "Порядок по ключу — "+ref.join(" → ")+'<br>'+han(phrase.join(" "));
  }
  C.practiceFormats={names,sequence,encode,change,gap,render,explanation};
})();
