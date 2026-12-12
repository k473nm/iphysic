const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const state={parts:[{id:1,type:"battery",x:120,y:85},{id:2,type:"lamp",x:320,y:275}],nextId:3,voltage:6,resistance:12,length:2,flip:false,showFields:true,strength:50,experiment:"oersted",optic:"reflection",angle:40,index:1.5};
const labels={battery:"باتری",lamp:"لامپ",resistor:"مقاومت",ammeter:"آمپرسنج",voltmeter:"ولت‌سنج",ohmmeter:"اهم‌سنج"};
const symbols={battery:"＋ −",lamp:"⊗",resistor:"Ω",ammeter:"A",voltmeter:"V",ohmmeter:"Ω"};
function circuit(){
 const V=state.voltage,R=state.resistance+state.length*0.15,I=V/R,P=V*I;
 $("#voltageOut").textContent=V+" V";$("#resistanceOut").textContent=R.toFixed(1)+" Ω";$("#wireOut").textContent=state.length+" m";
 $("#ampReading").innerHTML=I.toFixed(2)+' <small>A</small>';$("#voltReading").innerHTML=V.toFixed(2)+' <small>V</small>';$("#ohmReading").innerHTML=R.toFixed(1)+' <small>Ω</small>';$("#powerReading").innerHTML=P.toFixed(2)+' <small>W</small>';
 const types=state.parts.map(p=>p.type),has=t=>types.includes(t);
 $("#circuitExplain").textContent=has("ohmmeter")?"اهم‌سنج برای اندازه‌گیری مقاومت باید به قطعهٔ موردنظر و در مدارِ بدون برق متصل شود؛ نمایش اینجا آموزشی و مفهومی است.":has("voltmeter")?"ولت‌سنج اختلاف پتانسیل دو سر قطعه را اندازه می‌گیرد و به صورت موازی بسته می‌شود.":has("ammeter")?"آمپرسنج شدت جریان را اندازه می‌گیرد و در مسیر جریان به صورت سری قرار می‌گیرد.":"قطعات را با لمس و کشیدن جابه‌جا کن؛ سیم‌ها مسیر بین اجزا را دنبال می‌کنند. با بلندترشدن سیم، مقاومت آن بیشتر و جریان کمتر می‌شود. قانون اهم: I = V ÷ R.";
 const g=$("#circuitParts"),w=$("#circuitWires");g.innerHTML="";w.innerHTML="";
 const parts=state.parts;
 if(parts.length>1){
   const points=parts.map(p=>({x:p.x||320,y:p.y||180}));
   const route=[];
   points.forEach((p,i)=>{
     const next=points[(i+1)%points.length];
     route.push("M"+(p.x+31)+" "+p.y+" L"+(next.x-31)+" "+next.y);
   });
   w.innerHTML=route.map(d=>'<path class="wire" d="'+d+'"/>').join("");
 }
 const shape={
 battery:'<path d="M-12 -22 V22 M8 -13 V13" stroke="#f4cc68" stroke-width="5"/>',
 lamp:'<circle r="23"/><path d="M-13 -13 L13 13 M13 -13 L-13 13"/>',
 resistor:'<rect x="-29" y="-15" width="58" height="30" rx="5"/>',
 ammeter:'<circle r="23"/>',
 voltmeter:'<circle r="23"/>',
 ohmmeter:'<circle r="23"/>'
 };
 parts.forEach(p=>{
   const x=p.x??320,y=p.y??180;
   g.insertAdjacentHTML("beforeend",'<g class="draggable-part" data-part-id="'+p.id+'" transform="translate('+x+' '+y+')" tabindex="0" role="button" aria-label="برای جابه‌جایی '+labels[p.type]+' را بکش"><rect class="drag-hit" x="-35" y="-35" width="70" height="70" rx="12"/><g class="component-symbol">'+shape[p.type]+'</g><text class="component-label" text-anchor="middle" y="48">'+symbols[p.type]+'</text><circle class="drag-handle" cx="25" cy="-25" r="5"/></g>');
 });
 const arrows=$("#currentArrows");arrows.innerHTML="";
 if($("#currentDirection").checked||$("#electronDirection").checked){
   const forward=$("#currentDirection").checked;
   arrows.innerHTML='<text x="320" y="25" fill="#f6cb68" text-anchor="middle" font-size="13">'+(forward?"جهت جریان قراردادی":"جهت حرکت الکترون‌ها")+'</text>';
 }
 $("#partsList").innerHTML=parts.map(p=>'<span class="part-chip">'+labels[p.type]+' <button data-remove="'+p.id+'" aria-label="حذف '+labels[p.type]+'">×</button></span>').join("");
 $("#partCount").textContent=parts.length+" جزء";
}
const circuitSvg=$("#circuitSvg");
let draggingPart=null;
function svgPoint(event){
 const point=circuitSvg.createSVGPoint();point.x=event.clientX;point.y=event.clientY;
 return point.matrixTransform(circuitSvg.getScreenCTM().inverse());
}
circuitSvg.addEventListener("pointerdown",event=>{
 const group=event.target.closest(".draggable-part");if(!group)return;
 const part=state.parts.find(p=>p.id===Number(group.dataset.partId));if(!part)return;
 draggingPart={part,group,pointerId:event.pointerId};
 group.classList.add("is-dragging");group.setPointerCapture(event.pointerId);
 event.preventDefault();
});
circuitSvg.addEventListener("pointermove",event=>{
 if(!draggingPart||draggingPart.pointerId!==event.pointerId)return;
 const point=svgPoint(event);
 draggingPart.part.x=Math.max(42,Math.min(598,point.x));
 draggingPart.part.y=Math.max(48,Math.min(312,point.y));
 draggingPart.group.setAttribute("transform","translate("+draggingPart.part.x+" "+draggingPart.part.y+")");
 const parts=state.parts,w=$("#circuitWires");w.innerHTML="";
 if(parts.length>1)parts.forEach((p,i)=>{
   const next=parts[(i+1)%parts.length];
   w.insertAdjacentHTML("beforeend",'<path class="wire" d="M'+((p.x??320)+31)+' '+(p.y??180)+' L'+((next.x??320)-31)+' '+(next.y??180)+'"/>');
 });
});
function finishDrag(event){
 if(!draggingPart||draggingPart.pointerId!==event.pointerId)return;
 draggingPart.group.classList.remove("is-dragging");draggingPart=null;
}
circuitSvg.addEventListener("pointerup",finishDrag);
circuitSvg.addEventListener("pointercancel",finishDrag);
$$("[data-add]").forEach(b=>b.addEventListener("click",()=>{const i=state.parts.length;state.parts.push({id:state.nextId++,type:b.dataset.add,x:180+(i%3)*140,y:115+(Math.floor(i/3)%2)*130});circuit()}));
$("#partsList").addEventListener("click",e=>{const b=e.target.closest("[data-remove]");if(b){state.parts=state.parts.filter(p=>p.id!==Number(b.dataset.remove));circuit()}});
[["voltage","voltage"],["resistance","resistance"],["wireLength","length"]].forEach(([id,key])=>$("#"+id).addEventListener("input",e=>{state[key]=Number(e.target.value);circuit()}));
["currentDirection","electronDirection"].forEach(id=>$("#"+id).addEventListener("change",circuit));
$("#resetCircuit").addEventListener("click",()=>{state.parts=[{id:1,type:"battery",x:120,y:85},{id:2,type:"lamp",x:320,y:275}];state.nextId=3;state.voltage=6;state.resistance=12;state.length=2;$("#voltage").value=6;$("#resistance").value=12;$("#wireLength").value=2;$("#currentDirection").checked=true;$("#electronDirection").checked=false;circuit()});
function magnet(){
 const flip=$("#flipPoles").checked,show=$("#fieldLines").checked,group=$("#fieldPaths");$("#northText").textContent=flip?"S":"N";$("#southText").textContent=flip?"N":"S";const poleRects=$("#magnetStage").querySelectorAll("rect");poleRects[0].setAttribute("fill",flip?"#477fd5":"#ef6578");poleRects[1].setAttribute("fill",flip?"#ef6578":"#477fd5");$("#magStrengthOut").textContent=state.strength+"٪";
 group.innerHTML="";if(show){for(let i=0;i<5;i++){const y=55+i*48,offset=i*12;group.insertAdjacentHTML("beforeend",'<path class="field-path" d="M'+(190-offset)+' '+y+' C '+(100-offset)+' '+(y-80)+' 520 '+(y-80)+' '+(430+offset)+' '+y+'"/><path class="field-path" d="M'+(430+offset)+' '+y+' C 520 '+(y+80)+' '+(100-offset)+' '+(y+80)+' '+(190-offset)+' '+y+'"/>')}}}
$("#flipPoles").addEventListener("change",magnet);$("#fieldLines").addEventListener("change",magnet);$("#magStrength").addEventListener("input",e=>{state.strength=Number(e.target.value);magnet()});
const expData={
oersted:["آزمایش اورستد","هانس کریستین اورستد مشاهده کرد که عبور جریان الکتریکی از سیم می‌تواند عقربهٔ قطب‌نما را منحرف کند. این مشاهده ارتباط میان الکتریسیته و مغناطیس را آشکار کرد.","سیم حامل جریان　↝　قطب‌نمای منحرف‌شده"],
faraday:["آزمایش فارادی","مایکل فارادی نشان داد تغییر میدان مغناطیسی در نزدیکی یک سیم‌پیچ می‌تواند جریان القایی ایجاد کند. حرکت نسبی آهن‌ربا و سیم‌پیچ در این پدیده اهمیت دارد.","حرکت آهن‌ربا　↔　سیم‌پیچ　⚡"],
electromagnet:["آهن‌ربای الکتریکی","با عبور جریان از سیم‌پیچ، میدان مغناطیسی ایجاد می‌شود. قرار دادن هستهٔ آهنی درون سیم‌پیچ می‌تواند میدان را تقویت کند. با قطع جریان، اثر آهن‌رباییِ سیم‌پیچ بسیار کاهش می‌یابد.","باتری　→　سیم‌پیچ　→　میدان مغناطیسی"],
compass:["قطب‌نما","عقربهٔ مغناطیسی قطب‌نما در راستای میدان مغناطیسی قرار می‌گیرد. قطب شمال‌جوی سوزن به سمت ناحیه‌ای نزدیک قطب جنوب مغناطیسی زمین جهت می‌گیرد.","سوزن مغناطیسی　🧭　جهت میدان"]};
function showExperiment(key){state.experiment=key;$$("[data-exp]").forEach(b=>b.classList.toggle("active",b.dataset.exp===key));const d=expData[key];$("#experimentContent").innerHTML="<h3>"+d[0]+"</h3><p>"+d[1]+"</p><div class='experiment-visual'>"+d[2]+"</div>"}
$$("[data-exp]").forEach(b=>b.addEventListener("click",()=>showExperiment(b.dataset.exp)));
const opticData={
reflection:["بازتاب نور","زاویهٔ تابش و زاویهٔ بازتاب نسبت به خط عمود بر سطح سنجیده می‌شوند و با یکدیگر برابرند."],
refraction:["شکست نور","وقتی نور با زاویه وارد محیطی با ضریب شکست متفاوت می‌شود، سرعت و معمولاً جهت انتشار آن تغییر می‌کند. قانون اسنل: n₁ sinθ₁ = n₂ sinθ₂."],
prism:["منشور","نور سفید در منشور به دلیل تفاوت میزان شکست طول موج‌های مختلف، به رنگ‌های گوناگون تجزیه می‌شود."],
lens:["عدسی همگرا","پرتوهای موازی محور اصلی پس از عبور از عدسی همگرا در نقطهٔ کانونی به هم می‌رسند."],
dispersion:["طیف نور سفید","نور سفید ترکیبی از رنگ‌های طیف مرئی است؛ قرمز کمتر و بنفش بیشتر از بسیاری از رنگ‌های دیگر در شیشه می‌شکند."]};
function drawOptics(){
 const a=state.angle*Math.PI/180,rad=state.index;$("#angleOut").textContent=state.angle+"°";$("#refractiveOut").textContent=rad.toFixed(2);$("#opticTitle").textContent=opticData[state.optic][0];$("#opticSubtitle").textContent=state.optic==="reflection"?"زاویه تابش و بازتاب را مقایسه کن.":"پارامترهای آزمایش را تغییر بده.";
 const g=$("#opticDrawing");let html='<line class="surface" x1="30" y1="180" x2="610" y2="180"/><line class="normal" x1="320" y1="25" x2="320" y2="335"/>';
 if(state.optic==="reflection"){const dx=125*Math.sin(a),dy=125*Math.cos(a);html+='<path class="ray" d="M'+(320-dx)+' '+(180-dy)+' L320 180 L'+(320+dx)+' '+(180-dy)+'"/><text class="ray-label" x="80" y="70">پرتو تابش</text><text class="ray-label" x="440" y="70">پرتو بازتاب</text>'}
 else if(state.optic==="refraction"){const r=Math.asin(Math.min(.99,Math.sin(a)/rad)),dx=125*Math.sin(a),dy=125*Math.cos(a),rx=125*Math.sin(r),ry=125*Math.cos(r);html+='<rect x="0" y="181" width="640" height="179" fill="#2a91b933"/><path class="ray" d="M'+(320-dx)+' '+(180-dy)+' L320 180 L'+(320+rx)+' '+(180+ry)+'"/><text class="ray-label" x="40" y="45">هوا</text><text class="ray-label" x="40" y="225">محیط شفاف</text>'}
 else if(state.optic==="prism"||state.optic==="dispersion"){html+='<path d="M230 75 L420 180 L230 285 Z" fill="#58d8e833" stroke="#5ad9e8" stroke-width="3"/><path class="ray" d="M30 180 H230"/>';["#f35c65","#f6a64e","#f4e36b","#52d68b","#4ca9ee","#9a83ff"].forEach((c,i)=>html+='<path d="M420 180 L610 '+(95+i*34)+'" stroke="'+c+'" stroke-width="4" fill="none"/>')}
 else{html+='<path d="M300 75 Q360 180 300 285 Q260 180 300 75Z" fill="#52d9e833" stroke="#52d9e8" stroke-width="3"/>';for(let i=-2;i<=2;i++){html+='<path d="M25 '+(180+i*28)+' H300 Q440 '+(180+i*6)+' 610 '+(180+i*3)+'" stroke="#f5d16b" stroke-width="3" fill="none"/>'}}
 g.innerHTML=html;$("#opticExplain").textContent=opticData[state.optic][1]+(state.optic==="reflection"?" در این تنظیم، هر دو زاویه "+state.angle+" درجه‌اند.":"");
}
$$("[data-optic]").forEach(b=>b.addEventListener("click",()=>{state.optic=b.dataset.optic;$$("[data-optic]").forEach(x=>x.classList.toggle("active",x===b));drawOptics()}));
$("#angle").addEventListener("input",e=>{state.angle=Number(e.target.value);drawOptics()});$("#refractive").addEventListener("input",e=>{state.index=Number(e.target.value);drawOptics()});
$("#themeBtn").addEventListener("click",()=>{document.body.classList.toggle("light");$("#themeBtn").textContent=document.body.classList.contains("light")?"☾":"☼";localStorage.setItem("iphysic-theme",document.body.classList.contains("light")?"light":"dark")});
if(localStorage.getItem("iphysic-theme")==="light"){document.body.classList.add("light");$("#themeBtn").textContent="☾"}
$("#menuBtn").addEventListener("click",()=>$("#mainNav").classList.toggle("open"));$$(".main-nav a").forEach(a=>a.addEventListener("click",()=>$("#mainNav").classList.remove("open")));
circuit();magnet();drawOptics();showExperiment("oersted");
if ("serviceWorker" in navigator) {
  let appRegistration;
  let reloadingForUpdate = false;
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  function showUpdateNotice() {
    if (document.getElementById("appUpdateNotice")) return;
    const notice = document.createElement("div");
    notice.id = "appUpdateNotice";
    notice.dir = "rtl";
    notice.innerHTML = '<span><strong>نسخهٔ جدید iPhysic آماده است.</strong><small>برای دریافت تغییرات، برنامه را تازه‌سازی کن.</small></span><button type="button">به‌روزرسانی</button>';
    Object.assign(notice.style, {
      position:"fixed",zIndex:"9999",insetInline:"14px",bottom:"18px",
      display:"flex",alignItems:"center",justifyContent:"space-between",
      gap:"12px",flexWrap:"wrap",padding:"13px 16px",borderRadius:"15px",
      background:"#123149",color:"#f4fbff",border:"1px solid #39d5e8",
      boxShadow:"0 12px 35px #0007",font:"600 13px Vazirmatn,sans-serif"
    });
    const button=notice.querySelector("button");
    Object.assign(button.style,{border:"0",borderRadius:"9px",padding:"9px 13px",background:"linear-gradient(100deg,#39d5e8,#4b9dff)",color:"#061528",font:"700 12px Vazirmatn,sans-serif"});
    notice.querySelector("small").style.cssText="display:block;color:#b8d2e3;font-size:11px;margin-top:3px";
    button.addEventListener("click",()=>{
      if(appRegistration?.waiting) appRegistration.waiting.postMessage({type:"SKIP_WAITING"});
      else window.location.reload();
    });
    document.body.appendChild(notice);
  }

  navigator.serviceWorker.addEventListener("controllerchange",()=>{
    if(reloadingForUpdate)return;
    reloadingForUpdate=true;
    window.location.reload();
  });

  window.addEventListener("load",async()=>{
    try{
      appRegistration=await navigator.serviceWorker.register("./sw.js?v=4",{updateViaCache:"none"});
      const check=async()=>{
        await appRegistration.update();
        if(appRegistration.waiting && navigator.serviceWorker.controller) showUpdateNotice();
      };
      if(appRegistration.waiting && navigator.serviceWorker.controller) showUpdateNotice();
      appRegistration.addEventListener("updatefound",()=>{
        const worker=appRegistration.installing;
        if(!worker)return;
        worker.addEventListener("statechange",()=>{
          if(worker.state==="installed" && navigator.serviceWorker.controller) showUpdateNotice();
        });
      });
      if(isStandalone) await check();
      window.addEventListener("focus",()=>check().catch(()=>{}));
      document.addEventListener("visibilitychange",()=>{
        if(document.visibilityState==="visible")check().catch(()=>{});
      });
    }catch(error){console.error("iPhysic update check failed:",error);}
  });
}
