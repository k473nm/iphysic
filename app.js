const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const state={parts:[{id:1,type:"battery",x:120,y:85},{id:2,type:"lamp",x:320,y:275}],nextId:3,voltage:6,resistance:12,length:2,flip:false,showFields:true,strength:50,experiment:"oersted",optic:"reflection",angle:40,index:1.5,index1:1};
const labels={battery:"باتری",lamp:"لامپ",resistor:"مقاومت",ammeter:"آمپرسنج",voltmeter:"ولت‌سنج",ohmmeter:"اهم‌سنج"};
const symbols={battery:"＋ −",lamp:"⊗",resistor:"Ω",ammeter:"A",voltmeter:"V",ohmmeter:"Ω"};
// Interactive circuit construction kit: explicit terminals, wires and DC network solving.
const circuitState={parts:[{id:1,type:"battery",x:150,y:210,rotation:0},{id:2,type:"lamp",x:490,y:210,rotation:0}],wires:[],nextId:3,voltage:6,resistance:12,wireResistance:.2,tool:"select",selected:null,selectedWire:null,wireDraw:null,wirePointDrag:null,pendingTerminal:null,pendingPart:null,running:false};
const circuitLabels={battery:"باتری",lamp:"لامپ",resistor:"مقاومت",ammeter:"آمپرسنج",voltmeter:"ولت‌سنج",ohmmeter:"اهم‌سنج"};
if($("#circuitSvg")){
const circuitSvg=$("#circuitSvg");
const terminalPositions=p=>{const a=p.rotation%180===0?[[-34,0],[34,0]]:[[0,-34],[0,34]];return a.map(([x,y])=>({x:p.x+x,y:p.y+y,key:p.id+":"+(x<0||y<0?0:1)}));};
const partResistance=p=>p.type==="lamp"?12:p.type==="resistor"?(p.resistance||circuitState.resistance):p.type==="ammeter"?.02:p.type==="voltmeter"?1e9:p.type==="ohmmeter"?1e9:null;
function svgElement(tag,attrs,parent){const el=document.createElementNS("http://www.w3.org/2000/svg",tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));parent.appendChild(el);return el}
function drawCircuit(){
 const g=$("#circuitParts"),w=$("#circuitWires"),ar=$("#currentArrows");g.innerHTML="";w.innerHTML="";ar.innerHTML="";
 const junctionCounts=new Map();circuitState.wires.forEach((wire,i)=>{const a=findTerminal(wire.a),b=findTerminal(wire.b);if(!a||!b)return;const pts=[a,...(wire.points||[]),b];(wire.points||[]).forEach(point=>{const key=point.x+","+point.y;junctionCounts.set(key,(junctionCounts.get(key)||0)+1)});const d=pts.map((p,n)=>(n?"L":"M")+p.x+" "+p.y).join(" ");const path=svgElement("path",{d,class:"wire circuit-wire","data-wire":i,"data-wire-index":i},w);if(circuitState.tool==="delete")path.classList.add("wire-delete");if(circuitState.selectedWire===i){(wire.points||[]).forEach((point,j)=>svgElement("circle",{cx:point.x,cy:point.y,r:9,class:"wire-bend-handle","data-wire-point":j,"data-wire-index":i},w));}});junctionCounts.forEach((count,key)=>{if(count<2)return;const [x,y]=key.split(",").map(Number);svgElement("circle",{cx:x,cy:y,r:6,class:"wire-junction"},w)});
 circuitState.parts.forEach(p=>{
  const group=svgElement("g",{class:"draggable-part "+(circuitState.selected===p.id?"selected-part":""),"data-part-id":p.id,transform:"translate("+p.x+" "+p.y+")",tabindex:"0",role:"button","aria-label":circuitLabels[p.type]+"؛ برای جابه‌جایی بکش"},g);
  svgElement("rect",{x:-43,y:-42,width:86,height:84,rx:14,class:"part-hit"},group);
  const symbol=svgElement("g",{class:"component-symbol "+(p.type==="lamp"&&circuitState.running&&circuitState.lampOn?"lamp-on":""),transform:"rotate("+p.rotation+")"},group);
  if(p.type==="battery"){svgElement("path",{d:"M-9 -23 V23 M9 -12 V12",stroke:"#f5cc69","stroke-width":5},symbol);svgElement("text",{x:0,y:39,"text-anchor":"middle",class:"part-caption",transform:"rotate("+(-p.rotation)+")"},symbol).textContent="باتری"}
  else if(p.type==="lamp"){svgElement("circle",{r:23,class:"lamp-glass"},symbol);svgElement("path",{d:"M-13 -13 L13 13 M13 -13 L-13 13",class:"lamp-filament"},symbol);svgElement("text",{x:0,y:39,"text-anchor":"middle",class:"part-caption",transform:"rotate("+(-p.rotation)+")"},symbol).textContent="لامپ"}
  else if(p.type==="resistor"){svgElement("rect",{x:-26,y:-13,width:52,height:26,rx:4,class:"resistor-body"},symbol);svgElement("text",{x:0,y:5,"text-anchor":"middle",class:"resistor-mark"},symbol).textContent="R";svgElement("text",{x:0,y:39,"text-anchor":"middle",class:"part-caption",transform:"rotate("+(-p.rotation)+")"},symbol).textContent=(p.resistance||circuitState.resistance)+" Ω"}
  else{svgElement("circle",{r:22,class:"meter-body"},symbol);svgElement("text",{x:0,y:7,"text-anchor":"middle",class:"meter-mark"},symbol).textContent=p.type==="ammeter"?"A":p.type==="voltmeter"?"V":"Ω";svgElement("text",{x:0,y:39,"text-anchor":"middle",class:"part-caption",transform:"rotate("+(-p.rotation)+")"},symbol).textContent=circuitLabels[p.type]}
  terminalPositions(p).forEach(t=>{const localX=t.x-p.x,localY=t.y-p.y;const hit=svgElement("circle",{cx:localX,cy:localY,r:17,class:"terminal-hit","data-terminal":t.key},group);hit.setAttribute("aria-label","ناحیهٔ بزرگ اتصال سیم");svgElement("circle",{cx:localX,cy:localY,r:7,class:"terminal "+(circuitState.pendingTerminal===t.key?"terminal-pending":"")},group)});
 });
 $("#partCount").textContent=circuitState.parts.length+" قطعه · "+circuitState.wires.length+" سیم";
 $("#partsList").innerHTML=circuitState.parts.map(p=>'<span class="part-chip">'+circuitLabels[p.type]+' <button data-select="'+p.id+'">انتخاب</button><button data-remove="'+p.id+'" aria-label="حذف">×</button></span>').join("");
 $("#voltageOut").textContent=circuitState.voltage+" V";$("#resistanceOut").textContent=circuitState.resistance+" Ω";$("#wireOut").textContent=circuitState.wireResistance.toFixed(1)+" Ω";
}
function findTerminal(key){const [id,index]=key.split(":").map(Number),p=circuitState.parts.find(x=>x.id===id);return p?terminalPositions(p)[index]:null}
function connectedGroups(){const parent=new Map();const root=x=>{if(!parent.has(x))parent.set(x,x);if(parent.get(x)!==x)parent.set(x,root(parent.get(x)));return parent.get(x)};const join=(a,b)=>{const x=root(a),y=root(b);if(x!==y)parent.set(x,y)};circuitState.parts.forEach(p=>terminalPositions(p).forEach(t=>root(t.key)));circuitState.wires.forEach(w=>join(w.a,w.b));return {root}}
function solveCircuit(){
 const batteries=circuitState.parts.filter(p=>p.type==="battery"),loads=circuitState.parts.filter(p=>p.type!=="battery");
 if(!circuitState.running){$("#simulationStatus").textContent="آمادهٔ ساخت";return setReadings(null)}
 if(!batteries.length||!loads.length){$("#simulationStatus").textContent="مدار ناقص";return setReadings(null)}
 const {root}=connectedGroups(),battery=batteries[0],bt=terminalPositions(battery),positive=root(bt[0].key),negative=root(bt[1].key);
 const nodes=new Set();circuitState.parts.forEach(p=>{const t=terminalPositions(p);t.forEach(x=>nodes.add(root(x.key)))});
 if(positive===negative){$("#simulationStatus").textContent="اتصال کوتاه";return setReadings(null)}
 const unknown=[...nodes].filter(n=>n!==negative),index=new Map(unknown.map((n,i)=>[n,i])),n=unknown.length,m=1,N=n+m;
 const A=Array.from({length:N},()=>Array(N+1).fill(0));
 const addConductance=(a,b,g)=>{const i=index.get(a),j=index.get(b);if(i!==undefined)A[i][i]+=g;if(j!==undefined)A[j][j]+=g;if(i!==undefined&&j!==undefined){A[i][j]-=g;A[j][i]-=g}};
 circuitState.parts.filter(p=>p.type!=="battery").forEach(p=>{const t=terminalPositions(p),r=partResistance(p)+circuitState.wireResistance;if(root(t[0].key)!==root(t[1].key))addConductance(root(t[0].key),root(t[1].key),1/r)});
 const sourceRow=n,pi=index.get(positive),ni=index.get(negative);if(pi!==undefined){A[pi][sourceRow]+=1;A[sourceRow][pi]+=1}if(ni!==undefined){A[ni][sourceRow]-=1;A[sourceRow][ni]-=1}A[sourceRow][N]=circuitState.voltage;
 for(let col=0;col<N;col++){let pivot=col;for(let row=col+1;row<N;row++)if(Math.abs(A[row][col])>Math.abs(A[pivot][col]))pivot=row;if(Math.abs(A[pivot][col])<1e-10){$("#simulationStatus").textContent="مدار باز";return setReadings(null)}[A[col],A[pivot]]=[A[pivot],A[col]];const div=A[col][col];for(let k=col;k<=N;k++)A[col][k]/=div;for(let row=0;row<N;row++)if(row!==col){const f=A[row][col];for(let k=col;k<=N;k++)A[row][k]-=f*A[col][k]}}
 const voltage=node=>node===negative?0:A[index.get(node)]?.[N]??0;
 let totalPower=0;loads.forEach(p=>{const t=terminalPositions(p),v=Math.abs(voltage(root(t[0].key))-voltage(root(t[1].key))),i=v/(partResistance(p)+circuitState.wireResistance);totalPower+=v*i;p.current=i;p.voltage=v});const totalCurrent=Math.abs(A[sourceRow][N]);
 if(totalCurrent<1e-8){$("#simulationStatus").textContent="مدار باز";return setReadings(null)}
 circuitState.lampOn=circuitState.parts.some(p=>p.type==="lamp"&&(p.current||0)>.005);$("#simulationStatus").textContent="مدار در حال کار";setReadings({current:totalCurrent,voltage:circuitState.voltage,resistance:circuitState.voltage/totalCurrent,power:totalPower});drawCircuit();
}
function setReadings(v){$("#ampReading").innerHTML=(v?v.current.toFixed(3):"—")+' <small>A</small>';$("#voltReading").innerHTML=(v?v.voltage.toFixed(2):circuitState.voltage.toFixed(2))+' <small>V</small>';$("#ohmReading").innerHTML=(v?v.resistance.toFixed(2):"—")+' <small>Ω</small>';$("#powerReading").innerHTML=(v?v.power.toFixed(2):"—")+' <small>W</small>';$("#circuitExplain").textContent=v?"مدار بسته است. جریان با توجه به اختلاف پتانسیل و مقاومت معادل محاسبه شده است. لامپ‌های متصل، متناسب با جریان روشن می‌شوند.":"برای عبور جریان، باید مسیر بسته‌ای از قطب مثبت باتری، مصرف‌کننده و قطب منفی بسازی."}
function setTool(tool){circuitState.tool=tool;circuitState.wireDraw=null;$("#wirePreview").innerHTML="";circuitState.pendingPart=null;["selectTool","wireTool","deleteTool"].forEach(id=>$("#"+id).classList.toggle("active",id===({select:"selectTool",wire:"wireTool",delete:"deleteTool"}[tool])));$("#editorHint").textContent=tool==="wire"?"از ترمینال شروع بکش؛ روی میز نقطهٔ خم بساز و به ترمینال مقصد وصل کن.":tool==="delete"?"برای حذف، روی قطعه یا سیم بزن.":"قطعات را با لمس نگه‌دار و جابه‌جا کن."}
$$("[data-add]").forEach(b=>b.addEventListener("click",()=>{const type=b.dataset.add;const p={id:circuitState.nextId++,type,x:210+(circuitState.parts.length%3)*115,y:115+(Math.floor(circuitState.parts.length/3)%3)*100,rotation:0};circuitState.parts.push(p);circuitState.selected=p.id;drawCircuit();solveCircuit()}));
$("#selectTool").addEventListener("click",()=>setTool("select"));$("#wireTool").addEventListener("click",()=>setTool("wire"));$("#deleteTool").addEventListener("click",()=>setTool("delete"));
$("#rotatePart").addEventListener("click",()=>{const p=circuitState.parts.find(x=>x.id===circuitState.selected);if(p){p.rotation=(p.rotation+90)%180;drawCircuit();solveCircuit()}});
$("#clearWires").addEventListener("click",()=>{circuitState.wires=[];circuitState.wireDraw=null;circuitState.selectedWire=null;circuitState.pendingTerminal=null;circuitState.pendingPart=null;drawCircuit();solveCircuit()});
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
circuitSvg.addEventListener("dblclick",e=>{const path=e.target.closest("[data-wire]");if(!path||circuitState.tool!=="select")return;const index=Number(path.dataset.wire),wire=circuitState.wires[index];if(!wire)return;const pt=pointOnSvg(e);wire.points=wire.points||[];wire.points.push({x:pt.x,y:pt.y});circuitState.selectedWire=index;$("#connectionHint").textContent="خم جدید اضافه شد؛ دستگیره را بکش تا زاویهٔ سیم را تنظیم کنی.";drawCircuit();e.preventDefault()});
circuitSvg.addEventListener("pointerdown",e=>{const bend=e.target.closest("[data-wire-point]");if(bend){circuitState.wirePointDrag={wire:Number(bend.dataset.wireIndex),point:Number(bend.dataset.wirePoint)};circuitSvg.setPointerCapture(e.pointerId);e.preventDefault();return}const wirePath=e.target.closest("[data-wire]");if(wirePath&&circuitState.tool==="delete"){circuitState.wires.splice(Number(wirePath.dataset.wire),1);drawCircuit();solveCircuit();return}if(wirePath&&circuitState.tool==="select"){circuitState.selectedWire=Number(wirePath.dataset.wire);$("#connectionHint").textContent="نقاط سفید سیم را بکش تا مسیر و زاویهٔ آن را تغییر بده. برای افزودن خم، دوبار روی سیم کلیک کن.";drawCircuit();return}const term=e.target.closest("[data-terminal]");if(term){const key=term.dataset.terminal;if(circuitState.tool==="wire"){if(!circuitState.wireDraw){circuitState.wireDraw={a:key,points:[],cursor:pointOnSvg(e)};$("#connectionHint").textContent="سیم در حال ترسیم است؛ روی فضای میز بزن تا نقطهٔ خم اضافه کنی و در پایان ترمینال مقصد را انتخاب کن."}else if(circuitState.wireDraw.a!==key){circuitState.wires.push({a:circuitState.wireDraw.a,b:key,points:circuitState.wireDraw.points});circuitState.wireDraw=null;$("#wirePreview").innerHTML="";$("#connectionHint").textContent="سیم وصل شد. برای تغییر مسیر، سیم را انتخاب و دستگیره‌هایش را جابه‌جا کن."}drawCircuit();solveCircuit();e.preventDefault();return} }
 const partGroup=e.target.closest(".draggable-part");if(!partGroup){if(circuitState.tool==="wire"&&circuitState.wireDraw){const pt=pointOnSvg(e);circuitState.wireDraw.points.push({x:pt.x,y:pt.y});$("#connectionHint").textContent="نقطهٔ خم اضافه شد؛ می‌توانی نقطه‌های بیشتری بسازی و در پایان ترمینال مقصد را انتخاب کنی.";e.preventDefault();return}circuitState.selectedWire=null;return}const id=Number(partGroup.dataset.partId);if(circuitState.tool==="wire"){if(circuitState.pendingPart===null){circuitState.pendingPart=id;$("#connectionHint").textContent="قطعهٔ اول انتخاب شد؛ حالا قطعهٔ دوم را لمس کن."}else autoConnectParts(circuitState.pendingPart,id);return}if(circuitState.tool==="delete"){circuitState.parts=circuitState.parts.filter(p=>p.id!==id);circuitState.wires=circuitState.wires.filter(w=>!w.a.startsWith(id+":")&&!w.b.startsWith(id+":"));drawCircuit();solveCircuit();return}if(circuitState.tool!=="select")return;circuitState.selected=id;const part=circuitState.parts.find(p=>p.id===id),pt=pointOnSvg(e);drag={part,dx:pt.x-part.x,dy:pt.y-part.y};circuitSvg.setPointerCapture(e.pointerId);drawCircuit();e.preventDefault()});
circuitSvg.addEventListener("pointermove",e=>{const pt=pointOnSvg(e);if(circuitState.wireDraw){circuitState.wireDraw.cursor=pt;const preview=$("#wirePreview");preview.innerHTML="";const start=findTerminal(circuitState.wireDraw.a),points=[start,...circuitState.wireDraw.points,pt];const d=points.map((p,n)=>(n?"L":"M")+p.x+" "+p.y).join(" ");svgElement("path",{d,class:"wire-preview"},preview);return}if(circuitState.wirePointDrag){const wire=circuitState.wires[circuitState.wirePointDrag.wire];if(wire){wire.points[circuitState.wirePointDrag.point]={x:pt.x,y:pt.y};drawCircuit()}return}if(!drag)return;drag.part.x=Math.max(50,Math.min(710,pt.x-drag.dx));drag.part.y=Math.max(55,Math.min(405,pt.y-drag.dy));drawCircuit()});
function endDrag(e){if(circuitState.wireDraw&&e){const target=e.target.closest("[data-terminal]");if(target&&target.dataset.terminal!==circuitState.wireDraw.a){circuitState.wires.push({a:circuitState.wireDraw.a,b:target.dataset.terminal,points:circuitState.wireDraw.points});circuitState.wireDraw=null;$("#wirePreview").innerHTML="";$("#connectionHint").textContent="سیم با کشیدن ماوس وصل شد؛ برای خم‌دادن مسیر، سیم را انتخاب کن و دستگیره‌ها را جابه‌جا کن.";drawCircuit();solveCircuit();return}}if(drag){drag=null;solveCircuit()}if(circuitState.wirePointDrag){circuitState.wirePointDrag=null;solveCircuit()}}circuitSvg.addEventListener("pointerup",endDrag);circuitSvg.addEventListener("pointercancel",endDrag);
[["voltage","voltage"],["resistance","resistance"],["wireLength","wireResistance"]].forEach(([id,key])=>$("#"+id).addEventListener("input",e=>{circuitState[key]=key==="wireResistance"?Number(e.target.value)/10:Number(e.target.value);if(key==="resistance"){const p=circuitState.parts.find(x=>x.id===circuitState.selected&&x.type==="resistor");if(p)p.resistance=circuitState.resistance}drawCircuit();solveCircuit()}));
["currentDirection","electronDirection"].forEach(id=>$("#"+id).addEventListener("change",()=>{drawCircuit()}));
function loadCircuitPreset(kind){
 const battery={id:1,type:"battery",x:120,y:230,rotation:kind==="parallel"?90:0};
 const first={id:2,type:"lamp",x:410,y:135,rotation:0};
 const second={id:3,type:"lamp",x:410,y:325,rotation:0};
 const a="1:0",b="1:1",c="2:0",d="2:1",e="3:0",f="3:1";
 const wires=kind==="parallel"?[
  {a:a,b:c,points:[{x:250,y:196},{x:250,y:135}]},
  {a:a,b:e,points:[{x:250,y:196},{x:250,y:325}]},
  {a:b,b:d,points:[{x:570,y:264},{x:570,y:135}]},
  {a:b,b:f,points:[{x:570,y:264},{x:570,y:325}]}
 ]:[
  {a:a,b:c,points:[{x:245,y:135}]},
  {a:d,b:e,points:[]},
  {a:f,b:b,points:[{x:245,y:325}]}
 ];
 Object.assign(circuitState,{parts:[battery,first,second],wires:wires,nextId:4,selected:null,selectedWire:null,wireDraw:null,running:false,tool:"select"});
 $("#runCircuit").textContent="▶ اجرای شبیه‌سازی";setTool("select");drawCircuit();solveCircuit();
 $("#connectionHint").textContent=kind==="parallel"?"مدار موازی واقعی آماده است: دو شاخهٔ مستقل بین دو شینهٔ مشترک بسته شده‌اند. هر دو لامپ مستقیماً بین قطب مثبت و منفی باتری قرار دارند؛ جریان بین شاخه‌ها تقسیم می‌شود.":"مدار سری آماده است: جریان از هر دو لامپ عبور می‌کند. حالا قطعات را جابه‌جا کن یا سیم‌ها را تغییر بده.";
}
$("#seriesPreset").addEventListener("click",()=>loadCircuitPreset("series"));
$("#parallelPreset").addEventListener("click",()=>loadCircuitPreset("parallel"));
$("#resetCircuit").addEventListener("click",()=>{Object.assign(circuitState,{parts:[{id:1,type:"battery",x:150,y:210,rotation:0},{id:2,type:"lamp",x:490,y:210,rotation:0}],wires:[],nextId:3,voltage:6,resistance:12,wireResistance:.2,tool:"select",selected:null,selectedWire:null,wireDraw:null,wirePointDrag:null,pendingTerminal:null,running:false});$("#voltage").value=6;$("#resistance").value=12;$("#wireLength").value=2;$("#runCircuit").textContent="▶ اجرای شبیه‌سازی";setTool("select");drawCircuit();solveCircuit()});
drawCircuit();setReadings(null);
}
if($("#magnetSvg")){
const magnetState={experiment:"field",strength:65,flip:false,showFields:true,compass:{x:530,y:120},current:2,turns:35,motion:0,distance:65,samePoles:false,core:true};
const magnetInfo={
field:["میدان آهن‌ربای میله‌ای","قطب‌نما در هر نقطه جهت میدان را نشان می‌دهد. بیرون آهن‌ربا، میدان از N به S است.","خطوط میدان در بیرون آهن‌ربا از قطب شمال به قطب جنوب رسم می‌شوند و یکدیگر را قطع نمی‌کنند."],
oersted:["آزمایش اورستد","اورستد مشاهده کرد جریان الکتریکی می‌تواند عقربهٔ قطب‌نما را منحرف کند. با معکوس‌کردن جریان، جهت میدان نیز عوض می‌شود.","جریان الکتریکی در اطراف سیم مستقیم، میدان مغناطیسی دایره‌ای ایجاد می‌کند."],
faraday:["آزمایش القای فارادی","حرکت نسبی آهن‌ربا و سیم‌پیچ باعث تغییر شار مغناطیسی می‌شود. تغییر سریع‌تر شار، ولتاژ القایی بیشتری ایجاد می‌کند.","تغییر شار مغناطیسی عبوری از سیم‌پیچ می‌تواند ولتاژ القایی ایجاد کند."],
electromagnet:["آهن‌ربای الکتریکی","با عبور جریان از سیم‌پیچ میدان مغناطیسی ایجاد می‌شود. هستهٔ آهنی می‌تواند میدان را تقویت کند.","افزایش جریان و تعداد دور سیم‌پیچ، میدان آهن‌ربای الکتریکی را تقویت می‌کند."],poles:["جذب و دفع قطب‌ها","قطب‌های هم‌نام یکدیگر را دفع و قطب‌های ناهم‌نام یکدیگر را جذب می‌کنند.","با تغییر قطب روبه‌رو، نوع برهم‌کنش از جذب به دفع یا برعکس تبدیل می‌شود."]};
function magnetControlMarkup(){
 const k=magnetState.experiment;
 if(k==="field")return '<label class="field-label" for="magStrength">قدرت آهن‌ربا <output id="magStrengthOut">'+magnetState.strength+'٪</output></label><input id="magStrength" type="range" min="10" max="100" value="'+magnetState.strength+'"><label class="switch-row"><span>معکوس‌کردن قطب‌ها</span><input type="checkbox" id="flipPoles" '+(magnetState.flip?'checked':'')+'></label><label class="switch-row"><span>نمایش خطوط میدان</span><input type="checkbox" id="fieldLines" '+(magnetState.showFields?'checked':'')+'></label><p class="control-hint">قطب‌نما را در ناحیهٔ شبیه‌سازی بکش و تغییر جهت آن را بررسی کن.</p>';
 if(k==="oersted")return '<label class="switch-row"><span>عبور جریان از سیم</span><input type="checkbox" id="oerstedCurrent" '+(magnetState.current>0?'checked':'')+'></label><label class="field-label" for="magCurrent">شدت جریان <output id="magCurrentOut">'+magnetState.current.toFixed(1)+' A</output></label><input id="magCurrent" type="range" min="0" max="5" step=".1" value="'+magnetState.current+'"><button class="secondary-btn" id="reverseCurrent" type="button">معکوس‌کردن جهت جریان</button>';
 if(k==="faraday")return '<label class="field-label" for="magMotion">سرعت حرکت آهن‌ربا <output id="magMotionOut">'+magnetState.motion+'٪</output></label><input id="magMotion" type="range" min="-100" max="100" value="'+magnetState.motion+'"><label class="field-label" for="coilTurns">تعداد دور سیم‌پیچ <output id="coilTurnsOut">'+magnetState.turns+'</output></label><input id="coilTurns" type="range" min="10" max="100" step="5" value="'+magnetState.turns+'"><button class="secondary-btn" id="moveMagnet" type="button">حرکت رفت‌وبرگشتی آهن‌ربا</button>';
 if(k==="poles")return '<label class="field-label" for="poleDistance">فاصلهٔ دو آهن‌ربا <output id="poleDistanceOut">'+magnetState.distance+'٪</output></label><input id="poleDistance" type="range" min="15" max="100" value="'+magnetState.distance+'"><label class="switch-row"><span>قطب‌های هم‌نام روبه‌روی هم</span><input type="checkbox" id="samePoles" '+(magnetState.samePoles?'checked':'')+'></label>';
 return '<label class="field-label" for="coilTurns">تعداد دور سیم‌پیچ <output id="coilTurnsOut">'+magnetState.turns+'</output></label><input id="coilTurns" type="range" min="5" max="100" step="5" value="'+magnetState.turns+'"><label class="field-label" for="coilCurrent">شدت جریان <output id="coilCurrentOut">'+magnetState.current.toFixed(1)+' A</output></label><input id="coilCurrent" type="range" min="0" max="5" step=".1" value="'+magnetState.current+'"><label class="switch-row"><span>هستهٔ آهنی</span><input type="checkbox" id="ironCore" checked></label>';
}
function renderMagnet(){
 const k=magnetState.experiment,info=magnetInfo[k],g=$("#fieldPaths"),overlay=$("#experimentOverlay");
 $("#magnetTitle").textContent=info[0];$("#magnetSubtitle").textContent=k==="field"?"قطب‌نما را روی صفحه جابه‌جا کن.":"پارامترها را تغییر بده و نتیجه را مشاهده کن.";
 $("#magnetFact").textContent=info[2];$("#magnetExplanation").textContent=info[1];$("#magnetControls").innerHTML=magnetControlMarkup();
 $$("[data-exp]").forEach(x=>x.classList.toggle("active",x.dataset.exp===k));
 const flip=magnetState.flip;$("#magNorth").setAttribute("fill",flip?"#477fd5":"#ef6578");$("#magSouth").setAttribute("fill",flip?"#ef6578":"#477fd5");$("#northText").textContent=flip?"S":"N";$("#southText").textContent=flip?"N":"S";
 $("#magnetObject").setAttribute("opacity",k==="oersted"||k==="electromagnet"||k==="poles"?"0":"1");$("#magnetObject").removeAttribute("transform");g.innerHTML="";overlay.innerHTML="";
 if(k==="field"&&magnetState.showFields){for(let i=0;i<7;i++){const y=90+i*37,s=30+i*11,p=document.createElementNS("http://www.w3.org/2000/svg","path");p.setAttribute("d","M250 202 C "+(150-s)+" "+(y-80)+" "+(570+s)+" "+(y-80)+" 470 202 C "+(570+s)+" "+(y+80)+" "+(150-s)+" "+(y+80)+" 250 202");p.setAttribute("class","field-path");p.setAttribute("opacity",String(.2+magnetState.strength/125));g.appendChild(p)}}
 if(k==="poles"){const left=115+(100-magnetState.distance)*.45,right=605-(100-magnetState.distance)*.45,flip=magnetState.samePoles;overlay.innerHTML='<g><rect x="'+left+'" y="175" width="95" height="58" rx="8" fill="#477fd5"/><rect x="'+(left+95)+'" y="175" width="95" height="58" rx="8" fill="#ef6578"/><text x="'+(left+47)+'" y="213" fill="white" text-anchor="middle" font-size="23">S</text><text x="'+(left+142)+'" y="213" fill="white" text-anchor="middle" font-size="23">N</text><rect x="'+right+'" y="175" width="95" height="58" rx="8" fill="'+(flip?"#ef6578":"#477fd5")+'"/><rect x="'+(right+95)+'" y="175" width="95" height="58" rx="8" fill="'+(flip?"#477fd5":"#ef6578")+'"/><text x="'+(right+47)+'" y="213" fill="white" text-anchor="middle" font-size="23">'+(flip?"N":"S")+'</text><text x="'+(right+142)+'" y="213" fill="white" text-anchor="middle" font-size="23">'+(flip?"S":"N")+'</text><text x="380" y="115" fill="'+(flip?"#ff9aa8":"#58dfc5")+'" text-anchor="middle" font-size="23" font-weight="bold">'+(flip?"دفع":"جذب")+'</text></g>';$("#compassNeedle").setAttribute("transform","translate(380 330)");}
 else if(k==="oersted"){overlay.innerHTML='<path d="M80 205 H640" stroke="#f4cb69" stroke-width="5"/><text x="90" y="180" fill="#f4cb69" font-size="15">سیم حامل جریان</text>';$("#compassNeedle").setAttribute("transform","translate(360 120) rotate("+(magnetState.current*18*(flip?-1:1))+")")}
 else if(k==="faraday"){const dx=magnetState.motion*.65;$("#magnetObject").setAttribute("transform","translate("+dx+" 0)");overlay.innerHTML='<g fill="none" stroke="#53d8e8" stroke-width="4">'+Array.from({length:7},(_,i)=>'<path d="M'+(500+i*9)+' 150 q 35 50 0 100"/>').join("")+'</g><text x="525" y="285" fill="#53d8e8" font-size="15">سیم‌پیچ</text>';$("#compassNeedle").setAttribute("transform","translate(530 120)")}
 else if(k==="electromagnet"){overlay.innerHTML='<rect x="260" y="150" width="200" height="105" rx="15" fill="'+(magnetState.core?"#8b9eae":"#203d53")+'" opacity="'+(magnetState.core?".42":".12")+'" stroke="#b8d4e5" stroke-width="3"/>'+Array.from({length:Math.max(3,Math.round(magnetState.turns/5))},(_,i)=>'<path d="M'+(270+i*8)+' 145 q -22 55 0 115" stroke="#e9b65c" stroke-width="3" fill="none"/>').join("")+'<text x="360" y="295" fill="#e9b65c" font-size="15" text-anchor="middle">سیم‌پیچ '+magnetState.turns+' دور</text>';$("#compassNeedle").setAttribute("transform","translate(530 120) rotate("+(magnetState.current*magnetState.turns*.12)+")")}
 else {const dx=magnetState.compass.x-360,dy=magnetState.compass.y-202;const angle=Math.atan2(3*dx*dy,2*dx*dx-dy*dy)*180/Math.PI+(flip?180:0);$("#compassNeedle").setAttribute("transform","translate("+magnetState.compass.x+" "+magnetState.compass.y+") rotate("+angle+")");}
 const field=k==="electromagnet"?magnetState.current*magnetState.turns*(magnetState.core?1.8:1)/100:k==="oersted"?magnetState.current/5:k==="poles"?(100-magnetState.distance)/100:magnetState.strength/100;
 $("#fieldValue").textContent=k==="poles"?(magnetState.samePoles?"دفع":"جذب"):Math.round(field*100)+"٪";$("#compassValue").textContent=k==="poles"?Math.round(100-magnetState.distance)+"٪":(k==="oersted"?Math.round(magnetState.current*18):k==="electromagnet"?Math.round(magnetState.current*magnetState.turns*.12):flip?180:0)+"°";
 if(k==="faraday")$("#magnetReadouts").innerHTML='<div class="reading"><span>سرعت حرکت</span><strong>'+Math.abs(magnetState.motion)+'٪</strong></div><div class="reading"><span>ولتاژ القایی (نمایشی)</span><strong>'+Math.abs(magnetState.motion/10).toFixed(1)+' V</strong></div>';
 else if(k==="poles")$("#magnetReadouts").innerHTML='<div class="reading"><span>نوع برهم‌کنش</span><strong>'+(magnetState.samePoles?"دفع":"جذب")+'</strong></div><div class="reading"><span>فاصلهٔ تنظیم‌شده</span><strong>'+magnetState.distance+'٪</strong></div>';else $("#magnetReadouts").innerHTML='<div class="reading"><span>شدت نسبی میدان</span><strong id="fieldValue">'+Math.round(field*100)+'٪</strong></div><div class="reading"><span>جهت قطب‌نما</span><strong id="compassValue">'+(flip?180:0)+'°</strong></div>';
 $("#experimentContent").innerHTML="<h3>"+info[0]+"</h3><p>"+info[1]+"</p>";if($("#magnetTip"))$("#magnetTip").textContent=k==="field"?"قطب‌نما را بکش؛ سوزن جهت میدان را در هر نقطه نشان می‌دهد.":k==="poles"?"قطب‌های روبه‌رو را عوض کن و جذب و دفع را مقایسه کن.":k==="oersted"?"جریان را قطع و وصل کن و جهت آن را برعکس کن.":k==="faraday"?"سرعت حرکت آهن‌ربا و تعداد دور سیم‌پیچ را تغییر بده.":"جریان و تعداد دور سیم‌پیچ را تغییر بده.";bindMagnetControls();
}
function bindMagnetControls(){
 const on=(id,ev,fn)=>{const e=$("#"+id);if(e)e.addEventListener(ev,fn)};
 on("magStrength","input",e=>{magnetState.strength=+e.target.value;renderMagnet()});on("flipPoles","change",e=>{magnetState.flip=e.target.checked;renderMagnet()});on("fieldLines","change",e=>{magnetState.showFields=e.target.checked;renderMagnet()});
 on("magCurrent","input",e=>{magnetState.current=+e.target.value;renderMagnet()});on("oerstedCurrent","change",e=>{magnetState.current=e.target.checked?2:0;renderMagnet()});on("reverseCurrent","click",()=>{magnetState.flip=!magnetState.flip;renderMagnet()});
 on("magMotion","input",e=>{magnetState.motion=+e.target.value;renderMagnet()});on("moveMagnet","click",()=>{magnetState.motion=magnetState.motion>=0?-70:70;renderMagnet()});on("coilTurns","input",e=>{magnetState.turns=+e.target.value;renderMagnet()});on("coilCurrent","input",e=>{magnetState.current=+e.target.value;renderMagnet()});on("poleDistance","input",e=>{magnetState.distance=+e.target.value;renderMagnet()});on("samePoles","change",e=>{magnetState.samePoles=e.target.checked;renderMagnet()});on("ironCore","change",e=>{magnetState.core=e.target.checked;renderMagnet()});
}
$$("[data-exp]").forEach(x=>x.addEventListener("click",()=>{magnetState.experiment=x.dataset.exp;renderMagnet()}));
$("#resetMagnet").addEventListener("click",()=>{Object.assign(magnetState,{experiment:"field",strength:65,flip:false,showFields:true,compass:{x:530,y:120},current:2,turns:35,motion:0,distance:65,samePoles:false,core:true});renderMagnet()});
let compassDrag=false;$("#magnetSvg").addEventListener("pointerdown",e=>{if(magnetState.experiment==="field"&&e.target.closest("#compassNeedle")){compassDrag=true;$("#magnetSvg").setPointerCapture(e.pointerId);e.preventDefault()}});
$("#magnetSvg").addEventListener("pointermove",e=>{if(!compassDrag)return;const s=$("#magnetSvg"),p=s.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(s.getScreenCTM().inverse());magnetState.compass.x=Math.max(45,Math.min(675,q.x));magnetState.compass.y=Math.max(45,Math.min(365,q.y));$("#compassNeedle").setAttribute("transform","translate("+magnetState.compass.x+" "+magnetState.compass.y+")")});
["pointerup","pointercancel"].forEach(t=>$("#magnetSvg").addEventListener(t,()=>compassDrag=false));
}

if($("#inductionDistance")){
 const distance=$("#inductionDistance"),out=$("#inductionDistanceOut"),near=$("#inductionNear"),far=$("#inductionFar"),result=$("#inductionResult"),nearPole=$("#inducedNear"),farPole=$("#inducedFar"),field=$("#inductionField");
 function drawInduction(){
  const d=+distance.value,close=d<45;
  out.textContent=close?"نزدیک":d<75?"متوسط":"دور";
  nearPole.textContent=close?"N":"—";farPole.textContent=close?"S":"—";
  nearPole.setAttribute("opacity",close?"1":".25");farPole.setAttribute("opacity",close?"1":".25");
  field.setAttribute("opacity",String(Math.max(.08,1-d/110)));
  result.textContent=close?"در فاصلهٔ کم، میلهٔ آهنی به‌طور موقت قطب‌دار می‌شود؛ سر نزدیک به قطب S آهن‌ربا، قطب N القایی پیدا می‌کند. با دورکردن آهن‌ربا، در آهن نرم این اثر تا حد زیادی از بین می‌رود.":"با افزایش فاصله، اثر میدان ضعیف‌تر می‌شود؛ در فاصلهٔ زیاد، القای قابل‌توجهی در میله دیده نمی‌شود.";
 }
 distance.addEventListener("input",drawInduction);
 near.addEventListener("click",()=>{distance.value=10;drawInduction()});
 far.addEventListener("click",()=>{distance.value=100;drawInduction()});
 drawInduction();
}
if($("#runStroking")){
 let strokes=0;
 const magnet=$("#strokingMagnet"),label=$("#strokingLabel"),progress=$("#strokingProgress"),result=$("#strokingResult");
 function drawStroking(){
  const x=strokes%2===0?95:345;
  magnet.setAttribute("transform","translate("+x+" 35)");
  label.textContent=strokes===0?"میلهٔ فولادی هنوز مغناطیس نشده است":strokes<4?"با تکرار مالش در یک جهت، اثر مغناطیسی بیشتر می‌شود":"میلهٔ فولادی خاصیت آهن‌ربایی بیشتری پیدا کرده است";
  progress.style.width=Math.min(100,strokes*20)+"%";
  result.textContent=strokes===0?"قطب N آهن‌ربا را در یک جهت روی فولاد بکش و هنگام برگشت، آهن‌ربا را از سطح دور کن.":strokes<5?"یک بار مالش انجام شد. برای مدل آموزشی، حرکت را در همان جهت تکرار کن؛ در عمل، میزان مغناطیس‌شدن به جنس فولاد و شرایط آن بستگی دارد.":"در این نمایش، چند بار مالش هم‌جهت انجام شده است. فولاد می‌تواند بخشی از خاصیت مغناطیسی خود را حفظ کند.";
 }
 $("#runStroking").addEventListener("click",()=>{strokes=Math.min(5,strokes+1);drawStroking()});
 $("#resetStroking").addEventListener("click",()=>{strokes=0;drawStroking()});
 drawStroking();
}

if($("#opticDrawing")){
const opticData={
reflection:["بازتاب نور","زاویهٔ تابش و زاویهٔ بازتاب نسبت به خط عمود بر سطح سنجیده می‌شوند و با یکدیگر برابرند."],
refraction:["شکست نور","وقتی نور با زاویه وارد محیطی با ضریب شکست متفاوت می‌شود، سرعت و معمولاً جهت انتشار آن تغییر می‌کند. قانون اسنل: n₁ sinθ₁ = n₂ sinθ₂."],
prism:["منشور","نور سفید در منشور به دلیل تفاوت میزان شکست طول موج‌های مختلف، به رنگ‌های گوناگون تجزیه می‌شود."],
lens:["عدسی همگرا","پرتوهای موازی محور اصلی پس از عبور از عدسی همگرا در نقطهٔ کانونی به هم می‌رسند."],
dispersion:["طیف نور سفید","نور سفید ترکیبی از رنگ‌های طیف مرئی است؛ قرمز کمتر و بنفش بیشتر از بسیاری از رنگ‌های دیگر در شیشه می‌شکند."]};
function drawOptics(){
 const a=state.angle*Math.PI/180,n1=state.index1,n2=state.index;
 const sinR=n1*Math.sin(a)/n2;
 const totalInternal=sinR>1;
 const r=totalInternal?null:Math.asin(Math.max(-1,Math.min(1,sinR)));
 $("#angleOut").textContent=state.angle+"°";
 $("#refractiveOut").textContent=n2.toFixed(2);
 if($("#refractive1Out"))$("#refractive1Out").textContent=n1.toFixed(2);
 $("#opticTitle").textContent=opticData[state.optic][0];
 $("#opticSubtitle").textContent=state.optic==="reflection"?"زاویه تابش و بازتاب را مقایسه کن.":state.optic==="refraction"?"زاویه تابش و ضریب شکست هر دو محیط را تغییر بده.":"پارامترهای آزمایش را تغییر بده.";
 const g=$("#opticDrawing");let html='<line class="surface" x1="30" y1="180" x2="610" y2="180"/><line class="normal" x1="320" y1="25" x2="320" y2="335"/>';
 if(state.optic==="reflection"){const dx=125*Math.sin(a),dy=125*Math.cos(a);html+='<path class="ray" d="M'+(320-dx)+' '+(180-dy)+' L320 180 L'+(320+dx)+' '+(180-dy)+'"/><text class="ray-label" x="80" y="70">پرتو تابش</text><text class="ray-label" x="440" y="70">پرتو بازتاب</text>'}
 else if(state.optic==="refraction"){const dx=125*Math.sin(a),dy=125*Math.cos(a);html+='<rect x="0" y="181" width="640" height="179" fill="#2a91b933"/><path class="ray" d="M'+(320-dx)+' '+(180-dy)+' L320 180"/>';
 if(totalInternal){html+='<path class="ray" d="M320 180 L'+(320+dx)+' '+(180-dy)+'" stroke="#f6bd60"/><text class="ray-label" x="40" y="225">بازتاب کلی داخلی</text>'}
 else{const rx=125*Math.sin(r),ry=125*Math.cos(r);html+='<path class="ray" d="M320 180 L'+(320+rx)+' '+(180+ry)+'"/><text class="ray-label" x="40" y="45">محیط اول · n₁='+n1.toFixed(2)+'</text><text class="ray-label" x="40" y="225">محیط دوم · n₂='+n2.toFixed(2)+'</text><text class="ray-label" x="430" y="290">زاویه شکست '+(r*180/Math.PI).toFixed(1)+'°</text>'}}
 else if(state.optic==="prism"||state.optic==="dispersion"){html+='<path d="M230 75 L420 180 L230 285 Z" fill="#58d8e833" stroke="#5ad9e8" stroke-width="3"/><path class="ray" d="M30 180 H230"/>';["#f35c65","#f6a64e","#f4e36b","#52d68b","#4ca9ee","#9a83ff"].forEach((c,i)=>html+='<path d="M420 180 L610 '+(95+i*34)+'" stroke="'+c+'" stroke-width="4" fill="none"/>')}
 else{html+='<path d="M300 75 Q360 180 300 285 Q260 180 300 75Z" fill="#52d9e833" stroke="#52d9e8" stroke-width="3"/>';for(let i=-2;i<=2;i++){html+='<path d="M25 '+(180+i*28)+' H300 Q440 '+(180+i*6)+' 610 '+(180+i*3)+'" stroke="#f5d16b" stroke-width="3" fill="none"/>'}}
 g.innerHTML=html;
 if(state.optic==="refraction"){
   const detail=totalInternal?"زاویهٔ بحرانی برای این دو محیط رد شده است؛ پرتو به محیط دوم وارد نمی‌شود و بازتاب کلی داخلی رخ می‌دهد.":"زاویهٔ شکست برابر "+(r*180/Math.PI).toFixed(1)+" درجه است. با تغییر زاویهٔ تابش یا ضریب شکست هر محیط، مسیر پرتو تغییر می‌کند.";
   $("#opticExplain").textContent="قانون اسنل: n₁ sin(θ₁) = n₂ sin(θ₂). "+detail;
 }else $("#opticExplain").textContent=opticData[state.optic][1]+(state.optic==="reflection"?" در این تنظیم، هر دو زاویه "+state.angle+" درجه‌اند.":"");
}

}
