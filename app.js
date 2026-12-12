const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const state={parts:[{id:1,type:"battery",x:120,y:85},{id:2,type:"lamp",x:320,y:275}],nextId:3,voltage:6,resistance:12,length:2,flip:false,showFields:true,strength:50,experiment:"oersted",optic:"reflection",angle:40,index:1.5};
const labels={battery:"باتری",lamp:"لامپ",resistor:"مقاومت",ammeter:"آمپرسنج",voltmeter:"ولت‌سنج",ohmmeter:"اهم‌سنج"};
const symbols={battery:"＋ −",lamp:"⊗",resistor:"Ω",ammeter:"A",voltmeter:"V",ohmmeter:"Ω"};
// Interactive circuit construction kit: explicit terminals, wires and DC network solving.
const circuitState={parts:[{id:1,type:"battery",x:150,y:210,rotation:0},{id:2,type:"lamp",x:490,y:210,rotation:0}],wires:[],nextId:3,voltage:6,resistance:12,wireResistance:.2,tool:"select",selected:null,pendingTerminal:null,pendingPart:null,running:false};
const circuitLabels={battery:"باتری",lamp:"لامپ",resistor:"مقاومت",ammeter:"آمپرسنج",voltmeter:"ولت‌سنج",ohmmeter:"اهم‌سنج"};
if($("#circuitSvg")){
const circuitSvg=$("#circuitSvg");
const terminalPositions=p=>{const a=p.rotation%180===0?[[-34,0],[34,0]]:[[0,-34],[0,34]];return a.map(([x,y])=>({x:p.x+x,y:p.y+y,key:p.id+":"+(x<0||y<0?0:1)}));};
const partResistance=p=>p.type==="lamp"?12:p.type==="resistor"?(p.resistance||circuitState.resistance):p.type==="ammeter"?.02:p.type==="voltmeter"?1e9:p.type==="ohmmeter"?1e9:null;
function svgElement(tag,attrs,parent){const el=document.createElementNS("http://www.w3.org/2000/svg",tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));parent.appendChild(el);return el}
function drawCircuit(){
 const g=$("#circuitParts"),w=$("#circuitWires"),ar=$("#currentArrows");g.innerHTML="";w.innerHTML="";ar.innerHTML="";
 circuitState.wires.forEach((wire,i)=>{const a=findTerminal(wire.a),b=findTerminal(wire.b);if(!a||!b)return;const mid=(a.x+b.x)/2;const path=svgElement("path",{d:"M"+a.x+" "+a.y+" L"+mid+" "+a.y+" L"+mid+" "+b.y+" L"+b.x+" "+b.y,class:"wire circuit-wire","data-wire":i},w);if(circuitState.tool==="delete")path.classList.add("wire-delete");});
 circuitState.parts.forEach(p=>{
  const group=svgElement("g",{class:"draggable-part "+(circuitState.selected===p.id?"selected-part":""),"data-part-id":p.id,transform:"translate("+p.x+" "+p.y+") rotate("+p.rotation+")",tabindex:"0",role:"button","aria-label":circuitLabels[p.type]+"؛ برای جابه‌جایی بکش"},g);
  svgElement("rect",{x:-43,y:-42,width:86,height:84,rx:14,class:"part-hit"},group);
  const symbol=svgElement("g",{class:"component-symbol "+(p.type==="lamp"&&circuitState.running&&circuitState.lampOn?"lamp-on":"")},group);
  if(p.type==="battery"){svgElement("path",{d:"M-9 -23 V23 M9 -12 V12",stroke:"#f5cc69","stroke-width":5},symbol);svgElement("text",{x:0,y:39,"text-anchor":"middle",class:"part-caption"},symbol).textContent="باتری"}
  else if(p.type==="lamp"){svgElement("circle",{r:23,class:"lamp-glass"},symbol);svgElement("path",{d:"M-13 -13 L13 13 M13 -13 L-13 13",class:"lamp-filament"},symbol);svgElement("text",{x:0,y:39,"text-anchor":"middle",class:"part-caption"},symbol).textContent="لامپ"}
  else if(p.type==="resistor"){svgElement("rect",{x:-26,y:-13,width:52,height:26,rx:4,class:"resistor-body"},symbol);svgElement("text",{x:0,y:5,"text-anchor":"middle",class:"resistor-mark"},symbol).textContent="R";svgElement("text",{x:0,y:39,"text-anchor":"middle",class:"part-caption"},symbol).textContent=(p.resistance||circuitState.resistance)+" Ω"}
  else{svgElement("circle",{r:22,class:"meter-body"},symbol);svgElement("text",{x:0,y:7,"text-anchor":"middle",class:"meter-mark"},symbol).textContent=p.type==="ammeter"?"A":p.type==="voltmeter"?"V":"Ω";svgElement("text",{x:0,y:39,"text-anchor":"middle",class:"part-caption"},symbol).textContent=circuitLabels[p.type]}
  terminalPositions(p).forEach(t=>{const localX=t.x-p.x,localY=t.y-p.y;const hit=svgElement("circle",{cx:localX,cy:localY,r:17,class:"terminal-hit","data-terminal":t.key},group);hit.setAttribute("aria-label","ناحیهٔ بزرگ اتصال سیم");svgElement("circle",{cx:localX,cy:localY,r:7,class:"terminal "+(circuitState.pendingTerminal===t.key?"terminal-pending":"")},group)});
 });
 $("#partCount").textContent=circuitState.parts.length+" قطعه · "+circuitState.wires.length+" سیم";
 $("#partsList").innerHTML=circuitState.parts.map(p=>'<span class="part-chip">'+circuitLabels[p.type]+' <button data-select="'+p.id+'">انتخاب</button><button data-remove="'+p.id+'" aria-label="حذف">×</button></span>').join("");
 $("#voltageOut").textContent=circuitState.voltage+" V";$("#resistanceOut").textContent=circuitState.resistance+" Ω";$("#wireOut").textContent=circuitState.wireResistance.toFixed(1)+" Ω";
}
function findTerminal(key){const [id,index]=key.split(":").map(Number),p=circuitState.parts.find(x=>x.id===id);return p?terminalPositions(p)[index]:null}
function connectedGroups(){const parent=new Map();const root=x=>{if(!parent.has(x))parent.set(x,x);if(parent.get(x)!==x)parent.set(x,root(parent.get(x)));return parent.get(x)};const join=(a,b)=>{const x=root(a),y=root(b);if(x!==y)parent.set(x,y)};circuitState.parts.forEach(p=>terminalPositions(p).forEach(t=>root(t.key)));circuitState.wires.forEach(w=>join(w.a,w.b));return {root}}
function solveCircuit(){
 const batteries=circuitState.parts.filter(p=>p.type==="battery"),loads=circuitState.parts.filter(p=>["lamp","resistor"].includes(p.type));
 if(!circuitState.running){$("#simulationStatus").textContent="آمادهٔ ساخت";return setReadings(null)}
 if(!batteries.length||!loads.length){$("#simulationStatus").textContent="مدار ناقص";return setReadings(null)}
 const {root}=connectedGroups(),battery=batteries[0],bt=terminalPositions(battery),positive=root(bt[0].key),negative=root(bt[1].key);
 const nodes=new Set();circuitState.parts.filter(p=>p.type==="battery"||["lamp","resistor"].includes(p.type)).forEach(p=>{const t=terminalPositions(p);t.forEach(x=>nodes.add(root(x.key)))});
 if(positive===negative){$("#simulationStatus").textContent="اتصال کوتاه";return setReadings(null)}
 const unknown=[...nodes].filter(n=>n!==negative),index=new Map(unknown.map((n,i)=>[n,i])),n=unknown.length,m=1,N=n+m;
 const A=Array.from({length:N},()=>Array(N+1).fill(0));
 const addConductance=(a,b,g)=>{const i=index.get(a),j=index.get(b);if(i!==undefined)A[i][i]+=g;if(j!==undefined)A[j][j]+=g;if(i!==undefined&&j!==undefined){A[i][j]-=g;A[j][i]-=g}};
 circuitState.parts.filter(p=>["lamp","resistor"].includes(p.type)).forEach(p=>{const t=terminalPositions(p),r=partResistance(p)+circuitState.wireResistance;if(root(t[0].key)!==root(t[1].key))addConductance(root(t[0].key),root(t[1].key),1/r)});
 const sourceRow=n,pi=index.get(positive),ni=index.get(negative);if(pi!==undefined){A[pi][sourceRow]+=1;A[sourceRow][pi]+=1}if(ni!==undefined){A[ni][sourceRow]-=1;A[sourceRow][ni]-=1}A[sourceRow][N]=circuitState.voltage;
 for(let col=0;col<N;col++){let pivot=col;for(let row=col+1;row<N;row++)if(Math.abs(A[row][col])>Math.abs(A[pivot][col]))pivot=row;if(Math.abs(A[pivot][col])<1e-10){$("#simulationStatus").textContent="مدار باز";return setReadings(null)}[A[col],A[pivot]]=[A[pivot],A[col]];const div=A[col][col];for(let k=col;k<=N;k++)A[col][k]/=div;for(let row=0;row<N;row++)if(row!==col){const f=A[row][col];for(let k=col;k<=N;k++)A[row][k]-=f*A[col][k]}}
 const voltage=node=>node===negative?0:A[index.get(node)]?.[N]??0;
 let totalPower=0;loads.forEach(p=>{const t=terminalPositions(p),v=Math.abs(voltage(root(t[0].key))-voltage(root(t[1].key))),i=v/(partResistance(p)+circuitState.wireResistance);totalPower+=v*i;p.current=i;p.voltage=v});const totalCurrent=Math.abs(A[sourceRow][N]);
 if(totalCurrent<1e-8){$("#simulationStatus").textContent="مدار باز";return setReadings(null)}
 circuitState.lampOn=circuitState.parts.some(p=>p.type==="lamp"&&(p.current||0)>.005);$("#simulationStatus").textContent="مدار در حال کار";setReadings({current:totalCurrent,voltage:circuitState.voltage,resistance:circuitState.voltage/totalCurrent,power:totalPower});drawCircuit();
}
function setReadings(v){$("#ampReading").innerHTML=(v?v.current.toFixed(3):"—")+' <small>A</small>';$("#voltReading").innerHTML=(v?v.voltage.toFixed(2):circuitState.voltage.toFixed(2))+' <small>V</small>';$("#ohmReading").innerHTML=(v?v.resistance.toFixed(2):"—")+' <small>Ω</small>';$("#powerReading").innerHTML=(v?v.power.toFixed(2):"—")+' <small>W</small>';$("#circuitExplain").textContent=v?"مدار بسته است. جریان با توجه به اختلاف پتانسیل و مقاومت معادل محاسبه شده است. لامپ‌های متصل، متناسب با جریان روشن می‌شوند.":"برای عبور جریان، باید مسیر بسته‌ای از قطب مثبت باتری، مصرف‌کننده و قطب منفی بسازی."}
function setTool(tool){circuitState.tool=tool;circuitState.pendingPart=null;["selectTool","wireTool","deleteTool"].forEach(id=>$("#"+id).classList.toggle("active",id===({select:"selectTool",wire:"wireTool",delete:"deleteTool"}[tool])));$("#editorHint").textContent=tool==="wire"?"اکنون دو ترمینال را به‌ترتیب انتخاب کن.":tool==="delete"?"برای حذف، روی قطعه یا سیم بزن.":"قطعات را با لمس نگه‌دار و جابه‌جا کن."}
$$("[data-add]").forEach(b=>b.addEventListener("click",()=>{const type=b.dataset.add;const p={id:circuitState.nextId++,type,x:210+(circuitState.parts.length%3)*115,y:115+(Math.floor(circuitState.parts.length/3)%3)*100,rotation:0};circuitState.parts.push(p);circuitState.selected=p.id;drawCircuit();solveCircuit()}));
$("#selectTool").addEventListener("click",()=>setTool("select"));$("#wireTool").addEventListener("click",()=>setTool("wire"));$("#deleteTool").addEventListener("click",()=>setTool("delete"));
$("#rotatePart").addEventListener("click",()=>{const p=circuitState.parts.find(x=>x.id===circuitState.selected);if(p){p.rotation=(p.rotation+90)%180;drawCircuit();solveCircuit()}});
$("#clearWires").addEventListener("click",()=>{circuitState.wires=[];circuitState.pendingTerminal=null;circuitState.pendingPart=null;drawCircuit();solveCircuit()});
$("#runCircuit").addEventListener("click",()=>{circuitState.running=!circuitState.running;$("#runCircuit").textContent=circuitState.running?"Ⅱ توقف شبیه‌سازی":"▶ اجرای شبیه‌سازی";solveCircuit()});
$("#partsList").addEventListener("click",e=>{const rm=e.target.closest("[data-remove]"),sel=e.target.closest("[data-select]");if(rm){const id=Number(rm.dataset.remove);circuitState.parts=circuitState.parts.filter(p=>p.id!==id);circuitState.wires=circuitState.wires.filter(w=>!w.a.startsWith(id+":")&&!w.b.startsWith(id+":"));if(circuitState.selected===id)circuitState.selected=null;drawCircuit();solveCircuit()}if(sel){circuitState.selected=Number(sel.dataset.select);drawCircuit()}});
let drag=null;
function pointOnSvg(e){const p=circuitSvg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(circuitSvg.getScreenCTM().inverse())}
function autoConnectParts(firstId,secondId){
 const first=circuitState.parts.find(p=>p.id===firstId),second=circuitState.parts.find(p=>p.id===secondId);if(!first||!second||first===second)return;
 const used=new Set(circuitState.wires.flatMap(w=>[w.a,w.b])),aa=terminalPositions(first).filter(t=>!used.has(t.key)),bb=terminalPositions(second).filter(t=>!used.has(t.key));
 if(!aa.length||!bb.length){$("#connectionHint").textContent="ترمینال آزادی باقی نمانده؛ سیم یا قطعه‌ای را حذف کن.";return}
 let best=null;aa.forEach(x=>bb.forEach(y=>{const d=Math.hypot(x.x-y.x,x.y-y.y);if(!best||d<best.d)best={a:x,b:y,d}}));
 circuitState.wires.push({a:best.a.key,b:best.b.key});circuitState.pendingPart=null;$("#connectionHint").textContent="سیم وصل شد. برای بستن مدار، بار دیگر دو قطعه را انتخاب کن تا ترمینال‌های آزادشان وصل شوند.";drawCircuit();solveCircuit();
}
circuitSvg.addEventListener("pointerdown",e=>{const wirePath=e.target.closest("[data-wire]");if(wirePath&&circuitState.tool==="delete"){circuitState.wires.splice(Number(wirePath.dataset.wire),1);drawCircuit();solveCircuit();return}const term=e.target.closest("[data-terminal]");if(term){const key=term.dataset.terminal;if(circuitState.tool==="wire"){if(!circuitState.pendingTerminal){circuitState.pendingTerminal=key;$("#connectionHint").textContent="ترمینال اول انتخاب شد؛ حالا ترمینال مقصد را انتخاب کن."}else if(circuitState.pendingTerminal!==key){circuitState.wires.push({a:circuitState.pendingTerminal,b:key});circuitState.pendingTerminal=null;$("#connectionHint").textContent="اتصال ثبت شد. برای اتصال بعدی دو ترمینال دیگر را انتخاب کن."}drawCircuit();solveCircuit();e.preventDefault();return} }
 const partGroup=e.target.closest(".draggable-part");if(!partGroup)return;const id=Number(partGroup.dataset.partId);if(circuitState.tool==="wire"){if(circuitState.pendingPart===null){circuitState.pendingPart=id;$("#connectionHint").textContent="قطعهٔ اول انتخاب شد؛ حالا قطعهٔ دوم را لمس کن."}else autoConnectParts(circuitState.pendingPart,id);return}if(circuitState.tool==="delete"){circuitState.parts=circuitState.parts.filter(p=>p.id!==id);circuitState.wires=circuitState.wires.filter(w=>!w.a.startsWith(id+":")&&!w.b.startsWith(id+":"));drawCircuit();solveCircuit();return}if(circuitState.tool!=="select")return;circuitState.selected=id;const part=circuitState.parts.find(p=>p.id===id),pt=pointOnSvg(e);drag={part,dx:pt.x-part.x,dy:pt.y-part.y};circuitSvg.setPointerCapture(e.pointerId);drawCircuit();e.preventDefault()});
circuitSvg.addEventListener("pointermove",e=>{if(!drag)return;const pt=pointOnSvg(e);drag.part.x=Math.max(50,Math.min(710,pt.x-drag.dx));drag.part.y=Math.max(55,Math.min(405,pt.y-drag.dy));drawCircuit()});
function endDrag(){if(drag){drag=null;solveCircuit()}}circuitSvg.addEventListener("pointerup",endDrag);circuitSvg.addEventListener("pointercancel",endDrag);
[["voltage","voltage"],["resistance","resistance"],["wireLength","wireResistance"]].forEach(([id,key])=>$("#"+id).addEventListener("input",e=>{circuitState[key]=key==="wireResistance"?Number(e.target.value)/10:Number(e.target.value);if(key==="resistance"){const p=circuitState.parts.find(x=>x.id===circuitState.selected&&x.type==="resistor");if(p)p.resistance=circuitState.resistance}drawCircuit();solveCircuit()}));
["currentDirection","electronDirection"].forEach(id=>$("#"+id).addEventListener("change",()=>{drawCircuit()}));
$("#resetCircuit").addEventListener("click",()=>{Object.assign(circuitState,{parts:[{id:1,type:"battery",x:150,y:210,rotation:0},{id:2,type:"lamp",x:490,y:210,rotation:0}],wires:[],nextId:3,voltage:6,resistance:12,wireResistance:.2,tool:"select",selected:null,pendingTerminal:null,running:false});$("#voltage").value=6;$("#resistance").value=12;$("#wireLength").value=2;$("#runCircuit").textContent="▶ اجرای شبیه‌سازی";setTool("select");drawCircuit();solveCircuit()});
drawCircuit();setReadings(null);
}
if($("#magnetSvg")){
const magnetState={experiment:"field",strength:50,flip:false,showFields:true,compass:{x:530,y:120},current:2,turns:20,motion:0};
const magnetInfo={
field:["میدان آهن‌ربای میله‌ای","قطب‌نما در هر نقطه جهت میدان را نشان می‌دهد. بیرون آهن‌ربا، میدان از N به S است.","خطوط میدان در بیرون آهن‌ربا از قطب شمال به قطب جنوب رسم می‌شوند و یکدیگر را قطع نمی‌کنند."],
oersted:["آزمایش اورستد","اورستد مشاهده کرد جریان الکتریکی می‌تواند عقربهٔ قطب‌نما را منحرف کند. با معکوس‌کردن جریان، جهت میدان نیز عوض می‌شود.","جریان الکتریکی در اطراف سیم مستقیم، میدان مغناطیسی دایره‌ای ایجاد می‌کند."],
faraday:["آزمایش القای فارادی","حرکت نسبی آهن‌ربا و سیم‌پیچ باعث تغییر شار مغناطیسی می‌شود. تغییر سریع‌تر شار، ولتاژ القایی بیشتری ایجاد می‌کند.","تغییر شار مغناطیسی عبوری از سیم‌پیچ می‌تواند ولتاژ القایی ایجاد کند."],
electromagnet:["آهن‌ربای الکتریکی","با عبور جریان از سیم‌پیچ میدان مغناطیسی ایجاد می‌شود. هستهٔ آهنی می‌تواند میدان را تقویت کند.","افزایش جریان و تعداد دور سیم‌پیچ، میدان آهن‌ربای الکتریکی را تقویت می‌کند."]};
function magnetControlMarkup(){
 const k=magnetState.experiment;
 if(k==="field")return '<label class="field-label" for="magStrength">قدرت آهن‌ربا <output id="magStrengthOut">'+magnetState.strength+'٪</output></label><input id="magStrength" type="range" min="10" max="100" value="'+magnetState.strength+'"><label class="switch-row"><span>معکوس‌کردن قطب‌ها</span><input type="checkbox" id="flipPoles" '+(magnetState.flip?'checked':'')+'></label><label class="switch-row"><span>نمایش خطوط میدان</span><input type="checkbox" id="fieldLines" '+(magnetState.showFields?'checked':'')+'></label>';
 if(k==="oersted")return '<label class="switch-row"><span>عبور جریان از سیم</span><input type="checkbox" id="oerstedCurrent" '+(magnetState.current>0?'checked':'')+'></label><label class="field-label" for="magCurrent">شدت جریان <output id="magCurrentOut">'+magnetState.current.toFixed(1)+' A</output></label><input id="magCurrent" type="range" min="0" max="5" step=".1" value="'+magnetState.current+'"><button class="secondary-btn" id="reverseCurrent" type="button">معکوس‌کردن جهت جریان</button>';
 if(k==="faraday")return '<label class="field-label" for="magMotion">سرعت حرکت آهن‌ربا <output id="magMotionOut">'+magnetState.motion+'٪</output></label><input id="magMotion" type="range" min="-100" max="100" value="'+magnetState.motion+'"><button class="secondary-btn" id="moveMagnet" type="button">حرکت رفت‌وبرگشتی آهن‌ربا</button>';
 return '<label class="field-label" for="coilTurns">تعداد دور سیم‌پیچ <output id="coilTurnsOut">'+magnetState.turns+'</output></label><input id="coilTurns" type="range" min="5" max="100" step="5" value="'+magnetState.turns+'"><label class="field-label" for="coilCurrent">شدت جریان <output id="coilCurrentOut">'+magnetState.current.toFixed(1)+' A</output></label><input id="coilCurrent" type="range" min="0" max="5" step=".1" value="'+magnetState.current+'">';
}
function renderMagnet(){
 const k=magnetState.experiment,info=magnetInfo[k],g=$("#fieldPaths"),overlay=$("#experimentOverlay");
 $("#magnetTitle").textContent=info[0];$("#magnetSubtitle").textContent=k==="field"?"قطب‌نما را روی صفحه جابه‌جا کن.":"پارامترها را تغییر بده و نتیجه را مشاهده کن.";
 $("#magnetFact").textContent=info[2];$("#magnetExplanation").textContent=info[1];$("#magnetControls").innerHTML=magnetControlMarkup();
 $$("[data-exp]").forEach(x=>x.classList.toggle("active",x.dataset.exp===k));
 const flip=magnetState.flip;$("#magNorth").setAttribute("fill",flip?"#477fd5":"#ef6578");$("#magSouth").setAttribute("fill",flip?"#ef6578":"#477fd5");$("#northText").textContent=flip?"S":"N";$("#southText").textContent=flip?"N":"S";
 $("#magnetObject").setAttribute("opacity",k==="oersted"||k==="electromagnet"?".12":"1");$("#magnetObject").removeAttribute("transform");g.innerHTML="";overlay.innerHTML="";
 if(k==="field"&&magnetState.showFields){for(let i=0;i<7;i++){const y=90+i*37,s=30+i*11,p=document.createElementNS("http://www.w3.org/2000/svg","path");p.setAttribute("d","M250 202 C "+(150-s)+" "+(y-80)+" "+(570+s)+" "+(y-80)+" 470 202 C "+(570+s)+" "+(y+80)+" "+(150-s)+" "+(y+80)+" 250 202");p.setAttribute("class","field-path");p.setAttribute("opacity",String(.2+magnetState.strength/125));g.appendChild(p)}}
 if(k==="oersted"){overlay.innerHTML='<path d="M80 205 H640" stroke="#f4cb69" stroke-width="5"/><text x="90" y="180" fill="#f4cb69" font-size="15">سیم حامل جریان</text>';$("#compassNeedle").setAttribute("transform","translate(360 120) rotate("+(magnetState.current*18*(flip?-1:1))+")")}
 else if(k==="faraday"){const dx=magnetState.motion*.65;$("#magnetObject").setAttribute("transform","translate("+dx+" 0)");overlay.innerHTML='<g fill="none" stroke="#53d8e8" stroke-width="4">'+Array.from({length:7},(_,i)=>'<path d="M'+(500+i*9)+' 150 q 35 50 0 100"/>').join("")+'</g><text x="525" y="285" fill="#53d8e8" font-size="15">سیم‌پیچ</text>';$("#compassNeedle").setAttribute("transform","translate(530 120)")}
 else if(k==="electromagnet"){overlay.innerHTML='<rect x="260" y="150" width="200" height="105" rx="15" fill="#8b9eae" opacity=".28" stroke="#b8d4e5" stroke-width="3"/>'+Array.from({length:Math.max(3,Math.round(magnetState.turns/5))},(_,i)=>'<path d="M'+(270+i*8)+' 145 q -22 55 0 115" stroke="#e9b65c" stroke-width="3" fill="none"/>').join("")+'<text x="360" y="295" fill="#e9b65c" font-size="15" text-anchor="middle">سیم‌پیچ '+magnetState.turns+' دور</text>';$("#compassNeedle").setAttribute("transform","translate(530 120) rotate("+(magnetState.current*magnetState.turns*.12)+")")}
 else $("#compassNeedle").setAttribute("transform","translate("+magnetState.compass.x+" "+magnetState.compass.y+") rotate("+(flip?180:0)+")");
 const field=k==="electromagnet"?magnetState.current*magnetState.turns/100:k==="oersted"?magnetState.current/5:magnetState.strength/100;
 $("#fieldValue").textContent=Math.round(field*100)+"٪";$("#compassValue").textContent=(k==="oersted"?Math.round(magnetState.current*18):k==="electromagnet"?Math.round(magnetState.current*magnetState.turns*.12):flip?180:0)+"°";
 if(k==="faraday")$("#magnetReadouts").innerHTML='<div class="reading"><span>سرعت حرکت</span><strong>'+Math.abs(magnetState.motion)+'٪</strong></div><div class="reading"><span>ولتاژ القایی (نمایشی)</span><strong>'+Math.abs(magnetState.motion/10).toFixed(1)+' V</strong></div>';
 else $("#magnetReadouts").innerHTML='<div class="reading"><span>شدت نسبی میدان</span><strong id="fieldValue">'+Math.round(field*100)+'٪</strong></div><div class="reading"><span>جهت قطب‌نما</span><strong id="compassValue">'+(flip?180:0)+'°</strong></div>';
 $("#experimentContent").innerHTML="<h3>"+info[0]+"</h3><p>"+info[1]+"</p>";bindMagnetControls();
}
function bindMagnetControls(){
 const on=(id,ev,fn)=>{const e=$("#"+id);if(e)e.addEventListener(ev,fn)};
 on("magStrength","input",e=>{magnetState.strength=+e.target.value;renderMagnet()});on("flipPoles","change",e=>{magnetState.flip=e.target.checked;renderMagnet()});on("fieldLines","change",e=>{magnetState.showFields=e.target.checked;renderMagnet()});
 on("magCurrent","input",e=>{magnetState.current=+e.target.value;renderMagnet()});on("oerstedCurrent","change",e=>{magnetState.current=e.target.checked?2:0;renderMagnet()});on("reverseCurrent","click",()=>{magnetState.flip=!magnetState.flip;renderMagnet()});
 on("magMotion","input",e=>{magnetState.motion=+e.target.value;renderMagnet()});on("moveMagnet","click",()=>{magnetState.motion=magnetState.motion>=0?-70:70;renderMagnet()});on("coilTurns","input",e=>{magnetState.turns=+e.target.value;renderMagnet()});on("coilCurrent","input",e=>{magnetState.current=+e.target.value;renderMagnet()});
}
$$("[data-exp]").forEach(x=>x.addEventListener("click",()=>{magnetState.experiment=x.dataset.exp;renderMagnet()}));
$("#resetMagnet").addEventListener("click",()=>{Object.assign(magnetState,{experiment:"field",strength:50,flip:false,showFields:true,compass:{x:530,y:120},current:2,turns:20,motion:0});renderMagnet()});
let compassDrag=false;$("#magnetSvg").addEventListener("pointerdown",e=>{if(magnetState.experiment==="field"&&e.target.closest("#compassNeedle")){compassDrag=true;$("#magnetSvg").setPointerCapture(e.pointerId);e.preventDefault()}});
$("#magnetSvg").addEventListener("pointermove",e=>{if(!compassDrag)return;const s=$("#magnetSvg"),p=s.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(s.getScreenCTM().inverse());magnetState.compass.x=Math.max(45,Math.min(675,q.x));magnetState.compass.y=Math.max(45,Math.min(365,q.y));$("#compassNeedle").setAttribute("transform","translate("+magnetState.compass.x+" "+magnetState.compass.y+")")});
["pointerup","pointercancel"].forEach(t=>$("#magnetSvg").addEventListener(t,()=>compassDrag=false));
}
if($("#opticDrawing")){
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
$("#angle").addEventListener("input",e=>{state.angle=Number(e.target.value);drawOptics()});$("[data-angle]").forEach(b=>b.addEventListener("click",()=>{state.angle=Number(b.dataset.angle);$("#angle").value=state.angle;drawOptics()}));$("#refractive").addEventListener("input",e=>{state.index=Number(e.target.value);drawOptics()});
}
$("#themeBtn").addEventListener("click",()=>{document.body.classList.toggle("light");$("#themeBtn").textContent=document.body.classList.contains("light")?"☾":"☼";localStorage.setItem("iphysic-theme",document.body.classList.contains("light")?"light":"dark")});
if(localStorage.getItem("iphysic-theme")==="light"){document.body.classList.add("light");$("#themeBtn").textContent="☾"}
$("#menuBtn").addEventListener("click",()=>$("#mainNav").classList.toggle("open"));$$(".main-nav a").forEach(a=>a.addEventListener("click",()=>$("#mainNav").classList.remove("open")));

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
      appRegistration=await navigator.serviceWorker.register("./sw.js?v=7",{updateViaCache:"none"});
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
