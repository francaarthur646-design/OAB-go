(function(){
var root=document.getElementById('tab-mat');if(!root)return;
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function norm(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[_\-.]+/g,' ')}

var MATS=[
['Processo Civil',/proc\w*\s*civil|processual\s*civil|\bcpc\b/],
['Processo Penal',/proc\w*\s*penal|processual\s*penal|\bcpp\b/],
['Processo do Trabalho',/proc\w*\s*(do\s*)?trabalho|processual\s*do\s*trabalho/],
['Ética',/etica|estatuto|eoab/],
['Constitucional',/constitucion|constituicao/],
['Tributário',/tributari/],
['Civil',/civil/],
['Penal',/penal/],
['Trabalho',/trabalh/],
['Administrativo',/administrativ/],
['Empresarial',/empresarial|comercial/],
['Consumidor',/consumidor|\bcdc\b/],
['Criança e Adolescente',/\beca\b|crianca|adolescente/],
['Ambiental',/ambiental/],
['Direitos Humanos',/direitos?\s*humanos|\bdh\b/],
['Eleitoral',/eleitoral/],
['Internacional',/internacional/],
['Filosofia do Direito',/filosofia/],
['Previdenciário',/previdenci/],
['Financeiro',/financeiro/],
['CEISC',/ceisc/],
['OAB',/oab/]];
var MN=MATS.map(function(m){return m[0]}).concat('Sem matéria');
function mt(s){var n=norm(s);for(var i=0;i<MATS.length;i++)if(MATS[i][1].test(n))return MATS[i][0];return 'Sem matéria'}
function tp(s){var n=norm(s);if(/simulad/.test(n))return 'Simulado';if(/mapa/.test(n))return 'Mapa mental';if(/questo|questao|banco/.test(n))return 'Questões';if(/apostila|material|resumo/.test(n))return 'Apostila';return ''}

var st=document.createElement('style');
st.textContent='#matSetup,#matView{display:none!important}.seg{display:flex;gap:6px;margin:0 0 12px}.seg .btn{flex:1;background:var(--panel);color:var(--ink);border-color:var(--line)}.seg .btn.on{background:var(--green);color:var(--panel);border-color:var(--green)}.fr{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px}.fr select{flex:1;min-width:120px;padding:8px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--ink)}'+
'.rd{position:fixed;inset:0;z-index:60;background:var(--bg);display:flex;flex-direction:column;padding-top:env(safe-area-inset-top,0px)}'+
'.rd-bar{display:flex;align-items:center;gap:6px;padding:6px 8px;background:var(--panel);border-bottom:1px solid var(--line)}'+
'.rd-bar button{min-width:44px;min-height:44px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink);font-size:1.1rem}'+
'.rd-t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.8rem;color:var(--ink-soft)}'+
'.rd-sc{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:8px 0 calc(24px + env(safe-area-inset-bottom,0px))}'+
'.rd-p{margin:0 auto 8px;background:var(--panel);box-shadow:0 0 0 1px var(--line);position:relative;display:flex;align-items:center;justify-content:center;color:var(--ink-soft);font-size:.8rem;contain:layout paint}'+
'.rd-p canvas{display:block}'+
'.rd-a{position:absolute;left:0;top:0;pointer-events:none}.rd.dr .rd-a{pointer-events:auto}.rd.dr.tn .rd-a,.rd.pn .rd-a,.rd.pn .rd-sc,.rd.dr:not(.tn) .rd-a,.rd.dr:not(.tn) .rd-sc{touch-action:none}'+
'.rd-tl{display:flex;gap:4px;padding:4px 8px;background:var(--panel);border-bottom:1px solid var(--line)}'+
'.rd-tl button{flex:1;min-height:42px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink);font-size:1.05rem;padding:0}'+
'.rd-tl button.on{background:var(--green-soft);border-color:var(--green)}'+
'.rd-m{position:fixed;inset:0;z-index:70;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:20px}'+
'.rd-mc{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:16px;display:grid;gap:10px;width:100%;max-width:340px}';
document.head.appendChild(st);
var f0=document.getElementById('matFrame');if(f0)f0.remove();
var box=el('div');root.appendChild(box);

/* ---------- Leitor de PDF (PDF.js, só as páginas próximas da tela) ---------- */
var PJ='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/',pjP=null;
function loadPdfJs(){
if(window.pdfjsLib)return Promise.resolve(window.pdfjsLib);
return pjP||(pjP=new Promise(function(ok,no){
var s=document.createElement('script');s.src=PJ+'pdf.min.js';
s.onload=function(){pdfjsLib.GlobalWorkerOptions.workerSrc=PJ+'pdf.worker.min.js';ok(pdfjsLib)};
s.onerror=function(){pjP=null;no()};document.head.appendChild(s);
}));
}
var PL='https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js',plP=null;
function loadPL(){if(window.PDFLib)return Promise.resolve();return plP||(plP=new Promise(function(ok,no){var s=document.createElement('script');s.src=PL;s.onload=ok;s.onerror=function(){plP=null;no()};document.head.appendChild(s)}))}
function hex(h){var n=parseInt(h.slice(1),16);return PDFLib.rgb((n>>16)/255,((n>>8)&255)/255,(n&255)/255)}
function flat(r,A){
return loadPL().then(function(){return r.blob.arrayBuffer()}).then(function(buf){return PDFLib.PDFDocument.load(buf,{ignoreEncryption:true})}).then(function(pd){
return pd.embedFont(PDFLib.StandardFonts.Helvetica).then(function(font){
var pgs=pd.getPages();
A.forEach(function(n){var pg=pgs[n.p-1];if(!pg)return;var b=pg.getCropBox(),W=b.width,H=b.height;
function X(v){return b.x+v*W}function Y(v){return b.y+(1-v)*H}
if(n.t==='x'){var sz=n.s*W;n.txt.split('\n').forEach(function(l,i){pg.drawText(l.replace(/[^\x20-\x7E\xA0-\xFF]/g,'?'),{x:X(n.x),y:Y(n.y)-sz*.82-i*sz*1.2,size:sz,font:font,color:hex(n.c)})})}
else for(var k=0;k<n.pts.length;k++){var a=n.pts[k],c=n.pts[k+1]||[a[0]+.0005,a[1]];pg.drawLine({start:{x:X(a[0]),y:Y(a[1])},end:{x:X(c[0]),y:Y(c[1])},thickness:n.w*W,color:hex(n.c),opacity:n.t==='h'?.35:1,lineCap:n.t==='h'?PDFLib.LineCapStyle.Butt:PDFLib.LineCapStyle.Round})}
});
return pd.save()})})}
function nativeOpen(r){var u=URL.createObjectURL(r.blob);if(!window.open(u,'_blank'))location.href=u}
function openRec(r){
if(!/pdf/i.test(r.type||'')&&!/\.pdf$/i.test(r.name)){nativeOpen(r);return}
var url=URL.createObjectURL(r.blob);
loadPdfJs().then(function(lib){return lib.getDocument({url:url}).promise})
.then(function(doc){reader(r,doc,url)})
.catch(function(){URL.revokeObjectURL(url);nativeOpen(r)});
}
function reader(r,doc,url){
var N=doc.numPages,key='oab_pg_'+r.id,zoom=1,ratio=1.414,GAP=8,pages=[],queue=[],busy=false,closed=false,cur=1,tick=0;
var ov=el('div','rd'),bar=el('div','rd-bar'),sc=el('div','rd-sc'),tl=el('div','rd-tl');
var bx=el('button','','✕'),ttl=el('div','rd-t',r.name.replace(/\.[^.]+$/,'')),pg=el('button','',''),bm=el('button','','−'),bp=el('button','','+');
pg.style.minWidth='84px';pg.style.fontSize='.85rem';
[bx,ttl,pg,bm,bp].forEach(function(x){bar.appendChild(x)});ov.appendChild(bar);ov.appendChild(tl);ov.appendChild(sc);document.body.appendChild(ov);
history.pushState({rd:1},'');
var sm='';try{sm=localStorage.getItem('oab_ptr')||''}catch(z){}
var mode=sm||'b',auto=!sm,penT=0,pnT=0;
var WD={p:[.002,.0035,.007],h:[.018,.03,.045]},wi={p:1,h:1},er=null,btT=0,ant='p',fbR=function(){};
var A=[],cs=null,tool='',ci=0,sT=0,tt=ttl.textContent,PAL={h:['#facc15','#4ade80','#f472b6','#38bdf8'],p:['#ef4444','#3b82f6','#16a34a','#111111']};
function col(){return(tool==='h'?PAL.h:PAL.p)[ci]}
function flash(m){ttl.textContent=m;setTimeout(function(){ttl.textContent=tt},1600)}
function saveAnn(){var s=db.transaction('a','readwrite').objectStore('a');if(A.length)s.put({id:r.id,a:A});else s.delete(r.id)}
function sched(){clearTimeout(sT);sT=setTimeout(function(){saveAnn();flash('✓ Anotações salvas')},700)}
function paint(p){var a=p&&p.a;if(!a||!a.width)return;var W=a.width,H=a.height,x=a.getContext('2d');x.clearRect(0,0,W,H);
A.concat(cs&&cs.p===p.n?[cs]:[]).forEach(function(n){if(n.p!==p.n)return;x.save();
if(n.t==='x'){x.font=(n.s*W)+'px Helvetica,Arial,sans-serif';x.fillStyle=n.c;x.textBaseline='top';n.txt.split('\n').forEach(function(l,i){x.fillText(l,n.x*W,n.y*H+i*n.s*W*1.2)})}
else{x.strokeStyle=n.c;x.lineWidth=n.w*W;x.lineCap=n.t==='h'?'butt':'round';x.lineJoin='round';x.globalAlpha=n.t==='h'?.35:1;x.beginPath();x.moveTo(n.pts[0][0]*W,n.pts[0][1]*H);
if(n.pts.length===1)x.lineTo(n.pts[0][0]*W+.1,n.pts[0][1]*H);n.pts.forEach(function(q){x.lineTo(q[0]*W,q[1]*H)});x.stroke()}
x.restore()})}
function add(n){A.push(n);paint(pages[n.p-1]);sched()}
function dseg(px,py,ax,ay,bx,by){var dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/l)):0;return Math.hypot(px-ax-t*dx,py-ay-t*dy)}
function erase(p,q){var W=p.w,H=p.offsetHeight,best=-1,bd=1e9;
A.forEach(function(n,i){if(n.p!==p.n)return;var d=1e9;
if(n.t==='x'){var sz=n.s*W,ls=n.txt.split('\n'),wd=Math.max.apply(0,ls.map(function(l){return l.length}))*sz*.55,x=q[0]*W,y=q[1]*H;d=(x>=n.x*W-8&&x<=n.x*W+wd+8&&y>=n.y*H-8&&y<=n.y*H+ls.length*sz*1.2+8)?0:1e9}
else for(var k=0;k<n.pts.length;k++){var a=n.pts[k],b=n.pts[k+1]||a;d=Math.min(d,dseg(q[0]*W,q[1]*H,a[0]*W,a[1]*H,b[0]*W,b[1]*H)-n.w*W/2)}
if(d<bd){bd=d;best=i}});
if(best>=0&&bd<18){var pn=A[best].p;A.splice(best,1);paint(pages[pn-1]);sched()}}
function mkA(p){var a=document.createElement('canvas');a.className='rd-a';
function pt(e){var b=a.getBoundingClientRect();return[(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height]}
a.onpointerdown=function(e){if(!tool||!allow(e))return;var q=pt(e);
if(tool==='e'||(e.pointerType==='pen'&&((e.buttons&34)||Date.now()-btT<250))){er=e.pointerId;try{a.setPointerCapture(er)}catch(z){}erase(p,q);return}
if(tool==='x'){var cc=col();ask('Texto da anotação','',function(v){if(v.trim())add({p:p.n,t:'x',c:cc,s:.03,x:q[0],y:q[1],txt:v.trim()})},1);return}
try{a.setPointerCapture(e.pointerId)}catch(z){}
cs={p:p.n,id:e.pointerId,t:tool,c:col(),w:WD[tool][wi[tool]],pts:[q]};paint(p)};
a.onpointermove=function(e){if(er===e.pointerId){erase(p,pt(e));return}
if(!cs||cs.p!==p.n||e.pointerId!==cs.id)return;var q=pt(e);if(cs.t==='h')cs.pts=[cs.pts[0],[q[0],cs.pts[0][1]]];else cs.pts.push(q);paint(p)};
a.onpointerup=a.onpointercancel=function(e){if(er===e.pointerId){er=null;return}
if(cs&&e.pointerId===cs.id){var n=cs;cs=null;delete n.id;add(n)}};
return a}
var TB=[['✋',''],['🖍','h'],['✏️','p'],['T','x'],['🧽','e']],bts=[],cb=el('button','','●'),un=el('button','','↶'),sv=el('button','','💾'),md=el('button','','✒️');
function setTool(t){tool=t;ov.classList.toggle('dr',!!t);bts.forEach(function(b){b.classList.toggle('on',b.t===t)});cb.style.color=(t==='h'?PAL.h:PAL.p)[ci];fbR()}
TB.forEach(function(d){var b=el('button','',d[0]);b.t=d[1];b.onclick=function(){setTool(tool===d[1]?'':d[1])};bts.push(b);tl.appendChild(b)});
cb.onclick=function(){ci=(ci+1)%4;setTool(tool)};
un.onclick=function(){var n=A.pop();if(n){paint(pages[n.p-1]);sched()}};
sv.onclick=function(){menu()};
[md,cb,un,sv].forEach(function(b){tl.appendChild(b)});setTool('');
function allow(e){var t=e.pointerType;if(t==='pen'||t==='mouse')return true;if(mode==='p')return false;return Date.now()-penT>1200&&Math.max(e.width||0,e.height||0)<=32}
function setMode(m){mode=m;try{localStorage.setItem('oab_ptr',m)}catch(z){}updMode()}
function updMode(){md.textContent=mode==='p'?'✒️':'☝️';ov.classList.toggle('tn',mode==='b')}
md.onclick=function(){auto=false;setMode(mode==='p'?'b':'p');flash(mode==='p'?'Só a caneta desenha; o dedo rola':'Caneta e dedo fino desenham')};
['pointerover','pointermove','pointerdown'].forEach(function(ev){ov.addEventListener(ev,function(e){if(e.pointerType!=='pen')return;penT=Date.now();ov.classList.add('pn');clearTimeout(pnT);pnT=setTimeout(function(){ov.classList.remove('pn')},900);if(auto){auto=false;setMode('p');flash('Caneta detectada: só ela desenha')}},true)});
updMode();
/* ---------- barra flutuante ---------- */
var fb=el('div'),open=false,fx=8,fy=140,vv=window.visualViewport;
fb.style.cssText='position:fixed;z-index:65;transform-origin:0 0;display:flex;flex-direction:column;gap:6px;padding:6px;background:var(--panel);border:1px solid var(--line);border-radius:16px;box-shadow:var(--shadow);user-select:none';
ov.appendChild(fb);ov.addEventListener('contextmenu',function(e){e.preventDefault()});
function place(){var k=vv?vv.scale:1,l=vv?vv.offsetLeft:0,t=vv?vv.offsetTop:0,W=vv?vv.width*k:innerWidth,H=vv?vv.height*k:innerHeight;
fx=Math.max(0,Math.min(fx,W-fb.offsetWidth));fy=Math.max(0,Math.min(fy,H-fb.offsetHeight));
fb.style.left=(l+fx/k)+'px';fb.style.top=(t+fy/k)+'px';fb.style.transform='scale('+(1/k)+')'}
function btn(row,txt,on,fn){var b=el('button','',txt);b.style.cssText='width:44px;height:44px;border-radius:12px;font-size:1.1rem;color:var(--ink);border:2px solid '+(on?'var(--gold)':'var(--line)')+';background:var(--bg)';b.onclick=fn;row.appendChild(b);return b}
function line(){var d=el('div');d.style.cssText='display:flex;gap:4px';fb.appendChild(d);return d}
fbR=function(){fb.textContent='';var h=line();
var grip=btn(h,'✥',false,null);grip.style.touchAction='none';
grip.onpointerdown=function(e){var k=vv?vv.scale:1,sx=e.clientX,sy=e.clientY,ox=fx,oy=fy;grip.setPointerCapture(e.pointerId);
grip.onpointermove=function(m){fx=ox+(m.clientX-sx)*k;fy=oy+(m.clientY-sy)*k;place()};
grip.onpointerup=grip.onpointercancel=function(){grip.onpointermove=null}};
btn(h,open?'✕':'🛠',false,function(){open=!open;fbR()});
btn(h,tool==='e'?'✏️':'🧽',tool==='e',function(){if(tool==='e')setTool(ant);else{ant=tool||'p';setTool('e')}});
if(open){var r=line();[['✋',''],['✏️','p'],['🖍','h'],['T','x'],['🧽','e']].forEach(function(d){btn(r,d[0],tool===d[1],function(){setTool(d[1])})});
if(tool==='p'||tool==='h'||tool==='x'){var c=line();PAL[tool==='h'?'h':'p'].forEach(function(cor,i){var b=btn(c,'',i===ci,function(){ci=i;setTool(tool)});b.style.background=cor})}
if(tool==='p'||tool==='h'){var g=line();[6,11,18].forEach(function(px,i){var b=btn(g,'',i===wi[tool],function(){wi[tool]=i;fbR()});var dot=el('span');dot.style.cssText='display:inline-block;width:'+px+'px;height:'+px+'px;border-radius:50%;background:var(--ink)';b.appendChild(dot)})}}
place()};
if(vv){vv.addEventListener('resize',place);vv.addEventListener('scroll',place)}
fbR();
/* ---------- dois dedos movem e ampliam com a ferramenta ativa ---------- */
var tc=new Map(),g=null,raf2=0,inr=0;
function mid(){var a=Array.from(tc.values());if(a.length===1)return{x:a[0].x,y:a[0].y,d:0};return{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2,d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}}
function limpa(){g=null;cancelAnimationFrame(raf2);raf2=0;pages.forEach(function(p){p.o=null;p.style.transform='';p.style.contain=''})}
function comeca(n,t){var m=mid();g={n:n,on:n===2,x:m.x,y:m.y,x0:m.x,y0:m.y,d0:m.d,d:m.d,dx:0,dy:0,vx:0,vy:0,t:t,sl:sc.scrollLeft,st:sc.scrollTop,z:false}}
function razao(){if(g.n===1)return 1;var k=g.d/(g.d0||1);if(Math.abs(k-1)>.08)g.z=true;return g.z?Math.min(3/zoom,Math.max(.6/zoom,k)):1}
function quadro(){raf2=0;if(!g)return;sc.scrollLeft=g.sl-=g.dx;sc.scrollTop=g.st-=g.dy;g.dx=g.dy=0;g.sl=Math.max(0,Math.min(g.sl,sc.scrollWidth-sc.clientWidth));g.st=Math.max(0,Math.min(g.st,sc.scrollHeight-sc.clientHeight));
var k=razao();if(k!==1)pages.forEach(function(p){if(!p.vis)return;var b=p.getBoundingClientRect();if(!p.o)p.o=[g.x-b.left,g.y-b.top];p.style.contain='none';p.style.transformOrigin=p.o[0]+'px '+p.o[1]+'px';p.style.transform='scale('+k+')'})}
sc.addEventListener('pointerdown',function(e){if(e.pointerType==='pen'){cancelAnimationFrame(inr);limpa();return}if(e.pointerType!=='touch'||!tool||mode!=='p')return;cancelAnimationFrame(inr);tc.set(e.pointerId,{x:e.clientX,y:e.clientY});
if(Date.now()-penT<700||Math.max(e.width||0,e.height||0)>40||tc.size>2){limpa();return}
comeca(tc.size,e.timeStamp)},true);
sc.addEventListener('pointermove',function(e){if(!tc.has(e.pointerId))return;tc.set(e.pointerId,{x:e.clientX,y:e.clientY});
if(!g||tc.size!==g.n)return;if(Date.now()-penT<700){limpa();return}var m=mid();
if(!g.on){if(Math.hypot(m.x-g.x0,m.y-g.y0)<10)return;g.on=true;g.x=m.x;g.y=m.y;g.t=e.timeStamp;return}
var dt=Math.max(8,e.timeStamp-g.t),dx=m.x-g.x,dy=m.y-g.y;g.t=e.timeStamp;g.dx+=dx;g.dy+=dy;g.vx=.7*g.vx+.3*dx/dt*16;g.vy=.7*g.vy+.3*dy/dt*16;g.x=m.x;g.y=m.y;g.d=m.d;if(!raf2)raf2=requestAnimationFrame(quadro)},true);
function fim(e){if(!tc.delete(e.pointerId)||!g)return;cancelAnimationFrame(raf2);quadro();var k=razao(),h=g;g=null;
pages.forEach(function(p){p.o=null;p.style.transform='';p.style.contain=''});
if(k!==1){var b=sc.getBoundingClientRect(),fx=h.x-b.left,fy=h.y-b.top,l=sc.scrollLeft,t=sc.scrollTop;zoom*=k;layout();sc.scrollLeft=(l+fx)*k-fx;sc.scrollTop=(t+fy)*k-fy;return}
if(e.timeStamp-h.t>80)return;var vx=h.vx,vy=h.vy,x=sc.scrollLeft,y=sc.scrollTop;
(function desliza(){vx*=.94;vy*=.94;if(Math.abs(vx)+Math.abs(vy)<.5)return;sc.scrollLeft=x-=vx;sc.scrollTop=y-=vy;inr=requestAnimationFrame(desliza)})()}
sc.addEventListener('pointerup',fim,true);sc.addEventListener('pointercancel',fim,true);
function ask(t,v,cb,multi){var m=el('div','rd-m'),c=el('div','rd-mc'),i=el(multi?'textarea':'input');i.value=v||'';if(multi)i.rows=3;else i.type='text';
i.style.cssText='width:100%;padding:9px 10px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font:inherit;font-size:1rem';
var ok=el('button','btn','OK'),no=el('button','btn','Cancelar');
function fim(go){m.remove();if(go)cb(i.value)}
ok.onclick=function(){fim(1)};no.onclick=function(){fim(0)};
c.appendChild(el('div','event-title',t));c.appendChild(i);c.appendChild(ok);c.appendChild(no);m.appendChild(c);ov.appendChild(m);setTimeout(function(){i.focus()},60)}
function menu(){var m=el('div','rd-m'),c=el('div','rd-mc');
function b(t,f){var x=el('button','btn',t);x.onclick=function(){m.remove();if(f)f()};c.appendChild(x)}
c.appendChild(el('div','event-title','Salvar PDF com anotações'));
b('Salvar cópia na biblioteca',function(){out(1)});b('Baixar arquivo PDF',function(){out(0)});b('Cancelar');
m.appendChild(c);ov.appendChild(m)}
function out(lib){if(!A.length){alert('Faça alguma marcação antes de salvar.');return}
ttl.textContent='Gerando PDF…';
flat(r,A).then(function(by){var bl=new Blob([by],{type:'application/pdf'}),nm=r.name.replace(/\.pdf$/i,'')+' (anotado).pdf';
if(lib){var t=db.transaction('f','readwrite');t.objectStore('f').add({name:nm,size:bl.size,type:'application/pdf',tipo:r.tipo,materia:r.materia,blob:bl,added:Date.now()});t.oncomplete=function(){load();flash('✓ Cópia salva na biblioteca')};t.onerror=function(){flash('Sem espaço para salvar')}}
else{var u=URL.createObjectURL(bl),a=document.createElement('a');a.href=u;a.download=nm;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},4000);flash('✓ PDF gerado')}
}).catch(function(){ttl.textContent=tt;alert('Não consegui gerar o PDF. Verifique a internet e tente de novo.')})}
var lq=db.transaction('a').objectStore('a').get(r.id);
lq.onsuccess=function(){if(lq.result){A=lq.result.a||[];pages.forEach(function(p){if(p.done)paint(p)})}};
function pageW(){return Math.max(120,(sc.clientWidth-16)*zoom)}
function setPg(n){cur=Math.min(N,Math.max(1,n));pg.textContent=cur+' / '+N}
function strip(p){[p.c,p.a].forEach(function(c){if(c){c.width=c.height=0;if(c.parentNode)c.parentNode.removeChild(c)}})}
function drop(p){p.vis=false;p.done=0;strip(p)}
function want(p){if(p.done||p.q)return;p.q=1;queue.push(p);pump()}
function pump(){
if(busy||closed||!queue.length)return;
var p=queue.shift();p.q=0;
if(!p.vis||p.done){pump();return}
busy=true;var t=tick;
doc.getPage(p.n).then(function(page){
var w=p.w,s=w/page.getViewport({scale:1}).width,d=Math.min(window.devicePixelRatio||1,2),vp=page.getViewport({scale:s*d});
var c=p.c||(p.c=document.createElement('canvas'));c.width=vp.width;c.height=vp.height;
c.style.width=w+'px';c.style.height=(vp.height/d)+'px';
return page.render({canvasContext:c.getContext('2d',{alpha:false}),viewport:vp}).promise.then(function(){
if(t!==tick||closed||!p.vis){drop(p);return}
p.style.height=c.style.height;p.textContent='';p.appendChild(c);var o=p.a||(p.a=mkA(p));o.width=c.width;o.height=c.height;o.style.width=c.style.width;o.style.height=c.style.height;p.appendChild(o);paint(p);p.done=1;
});
}).catch(function(){}).then(function(){busy=false;pump()});
}
var io=new IntersectionObserver(function(es){es.forEach(function(e){var p=e.target;if(e.isIntersecting){p.vis=true;want(p)}else drop(p)})},{root:sc,rootMargin:'150% 0px'});
function layout(){
tick++;var w=pageW();
pages.forEach(function(p){p.w=w;p.style.width=w+'px';p.style.height=(w*ratio)+'px';p.done=0;strip(p);if(!p.textContent)p.textContent=p.n});
queue=[];pages.forEach(function(p){if(p.vis)want(p)});
}
function hOf(){var p=pages[0];return p.offsetHeight+GAP}
function goto(n){sc.scrollTop=(Math.min(N,Math.max(1,n))-1)*hOf()}
for(var i=1;i<=N;i++){var p=el('div','rd-p',i);p.n=i;pages.push(p);sc.appendChild(p)}
doc.getPage(1).then(function(pg1){var v=pg1.getViewport({scale:1});ratio=v.height/v.width;layout();
var sv=0;try{sv=+localStorage.getItem(key)||0}catch(e){}
if(sv>1)goto(sv);setPg(sv||1);pages.forEach(function(p){io.observe(p)});
});
var raf=0;
sc.addEventListener('scroll',function(){if(raf)return;raf=requestAnimationFrame(function(){raf=0;setPg(Math.floor((sc.scrollTop+sc.clientHeight/3)/hOf())+1)})},{passive:true});
function zoomTo(z){var n=cur;zoom=Math.min(3,Math.max(.6,z));layout();goto(n)}
bm.onclick=function(){zoomTo(zoom-.25)};bp.onclick=function(){zoomTo(zoom+.25)};
pg.onclick=function(){ask('Ir para a página (1 a '+N+')',cur,function(v){v=parseInt(v,10);if(v>0)goto(v)})};
var rt=0;function onRs(){clearTimeout(rt);rt=setTimeout(function(){var n=cur;layout();goto(n)},200)}
window.addEventListener('resize',onRs);
function close(fromPop){
if(closed)return;closed=true;
try{localStorage.setItem(key,cur)}catch(e){}clearTimeout(sT);try{saveAnn()}catch(e){}
io.disconnect();window.removeEventListener('resize',onRs);window.removeEventListener('popstate',onPop);if(vv){vv.removeEventListener('resize',place);vv.removeEventListener('scroll',place)}
pages.forEach(strip);
ov.remove();doc.destroy();URL.revokeObjectURL(url);
if(!fromPop&&history.state&&history.state.rd)history.back();
}
function onPop(){close(true)}
window.addEventListener('popstate',onPop);
bx.onclick=function(){close(false)};
}

/* ---------- Armazenamento no aparelho ---------- */
var db,recs=[],seg='Materiais',q='',pend=null,lst;
function openDb(cb){
if(!window.indexedDB){box.textContent='Este navegador não permite guardar arquivos no aparelho.';return}
var r=indexedDB.open('rota_oab_lib',2);
r.onupgradeneeded=function(){var d=r.result;if(!d.objectStoreNames.contains('f'))d.createObjectStore('f',{keyPath:'id',autoIncrement:true});if(!d.objectStoreNames.contains('a'))d.createObjectStore('a',{keyPath:'id'})};
r.onsuccess=function(){db=r.result;cb()};
r.onerror=function(){box.textContent='Não foi possível abrir o armazenamento do aparelho.'};
}
function load(){
var o=[],c=db.transaction('f').objectStore('f').openCursor();
c.onsuccess=function(){var x=c.result;if(x){o.push(x.value);x.continue()}else{recs=o;render()}};
}
function del(id){var t=db.transaction(['f','a'],'readwrite');t.objectStore('f').delete(id);t.objectStore('a').delete(id);t.oncomplete=load}

function exportBackup(btn){
btn.disabled=true;btn.textContent='Preparando backup...';
Promise.all(recs.slice().map(function(r){
return new Promise(function(resolve,reject){
var rd=new FileReader();
rd.onload=function(){var g=db.transaction('a').objectStore('a').get(r.id);g.onsuccess=function(){resolve({name:r.name,size:r.size,type:r.type,tipo:r.tipo,materia:r.materia,added:r.added,data:rd.result,ann:g.result?g.result.a:null})};g.onerror=reject};
rd.onerror=reject;rd.readAsDataURL(r.blob);
});
})).then(function(files){
var backup={app:'ROTA_OAB',version:1,createdAt:new Date().toISOString(),total:files.length,records:files};
var url=URL.createObjectURL(new Blob([JSON.stringify(backup)],{type:'application/json'}));
var a=document.createElement('a');a.href=url;a.download='backup-rota-oab-'+new Date().toISOString().slice(0,10)+'.json';
document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
btn.disabled=false;btn.textContent='⬇ Exportar backup';alert('Backup exportado com sucesso!');
}).catch(function(err){console.error(err);btn.disabled=false;btn.textContent='⬇ Exportar backup';alert('Erro ao gerar backup.')});
}

function importBackup(file){
if(!file)return;
var reader=new FileReader();
reader.onload=function(){
try{
var backup=JSON.parse(reader.result);
if(backup.app!=='ROTA_OAB'||backup.version!==1||!Array.isArray(backup.records))throw new Error('Arquivo de backup inválido.');
if(!confirm('Foram encontrados '+backup.records.length+' documentos. Deseja restaurar a biblioteca? Os documentos existentes serão preservados.'))return;
var existing={};
recs.forEach(function(r){existing[r.name+'|'+r.size+'|'+r.tipo+'|'+r.materia]=true});
var items=backup.records.filter(function(r){var k=r.name+'|'+r.size+'|'+r.tipo+'|'+r.materia;if(existing[k])return false;existing[k]=true;return true});
var t=db.transaction(['f','a'],'readwrite'),store=t.objectStore('f'),sa=t.objectStore('a');
items.forEach(function(r){
var parts=r.data.split(','),bin=atob(parts[1]),bytes=new Uint8Array(bin.length);
for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
var rq=store.add({name:r.name,size:r.size,type:r.type,tipo:r.tipo,materia:r.materia,blob:new Blob([bytes],{type:r.type||'application/octet-stream'}),added:r.added||Date.now()});rq.onsuccess=function(){if(r.ann&&r.ann.length)sa.put({id:rq.result,a:r.ann})};
});
t.oncomplete=function(){alert('Restauração concluída! '+items.length+' documento(s) adicionado(s).');load()};
t.onerror=function(){alert('Erro ao restaurar. Verifique o espaço disponível.')};
}catch(err){console.error(err);alert('Não foi possível ler o backup. Verifique se o arquivo é válido.')}
};
reader.onerror=function(){alert('Erro ao ler o arquivo de backup.')};
reader.readAsText(file);
}
function pick(dir){
var i=document.createElement('input');i.type='file';i.multiple=true;if(dir)i.webkitdirectory=true;
i.onchange=function(){
var fs=[].slice.call(i.files).filter(function(f){return !/^\.|^thumbs\.db$/i.test(f.name)});
if(!fs.length)return;
pend=fs.map(function(f){
var p=f.webkitRelativePath||f.name,m=mt(f.name);
if(m==='Sem matéria')m=mt(p);
return{f:f,tipo:tp(f.name)||tp(p)||'Apostila',materia:m};
});
render();
};
i.click();
}
function sel(opts,v,fn){var s=document.createElement('select');opts.forEach(function(o){s.appendChild(new Option(o,o))});s.value=v;s.onchange=function(){fn(s.value)};return s}

function save(){
var seen={};recs.forEach(function(r){seen[r.name+'|'+r.size+'|'+r.tipo+'|'+r.materia]=1});
var t=db.transaction('f','readwrite'),s=t.objectStore('f');
pend.forEach(function(p){
var k=p.f.name+'|'+p.f.size+'|'+p.tipo+'|'+p.materia;
if(seen[k])return;seen[k]=1;
s.add({name:p.f.name,size:p.f.size,type:p.f.type,tipo:p.tipo,materia:p.materia,blob:p.f,added:Date.now()});
});
t.oncomplete=function(){pend=null;load()};
t.onerror=function(){alert('Não foi possível salvar. Verifique o espaço livre no aparelho.');pend=null;load()};
}

function review(){
box.appendChild(el('div','event-title',pend.length+' arquivo(s) para importar'));
var h=el('div','meta-text','Confira o tipo e a matéria detectados e corrija o que precisar.');h.style.margin='4px 0 10px';box.appendChild(h);
pend.forEach(function(p){
var row=el('div','event'),bd=el('div','event-body'),a=el('div','fr');
bd.appendChild(el('div','event-title',p.f.name));
a.appendChild(sel(['Apostila','Mapa mental','Questões','Simulado'],p.tipo,function(v){p.tipo=v}));
a.appendChild(sel(MN,p.materia,function(v){p.materia=v}));
bd.appendChild(a);row.appendChild(bd);box.appendChild(row);
});
var r=el('div','row'),ok=el('button','btn','Salvar no aparelho'),no=el('button','btn','Cancelar');
ok.onclick=save;no.onclick=function(){pend=null;render()};
r.appendChild(ok);r.appendChild(no);box.appendChild(r);
}

function drawList(){
lst.innerHTML='';
var tipos=seg==='Materiais'?['Apostila','Mapa mental']:seg==='Questões'?['Questões']:['Simulado'];
var rs=recs.filter(function(r){return tipos.indexOf(r.tipo)>=0&&(!q||norm(r.name).indexOf(norm(q))>=0)});
if(!rs.length){lst.appendChild(el('div','empty-state','Nenhum arquivo aqui ainda. Use os botões de importar.'));return}
var g={};
rs.forEach(function(r){var k=r.materia||'Sem matéria';(g[k]=g[k]||[]).push(r)});
Object.keys(g).sort(function(a,b){return a.localeCompare(b,'pt')}).forEach(function(k){
var d=document.createElement('details');d.className='tools';d.style.marginTop='10px';
if(q||seg==='Simulados')d.open=true;
d.appendChild(el('summary','',k+' ('+g[k].length+')'));
g[k].sort(function(a,b){return a.tipo.localeCompare(b.tipo)||a.name.localeCompare(b.name,'pt',{numeric:true})}).forEach(function(r){
var row=el('div','event'),bd=el('div','event-body'),a=el('div','fr');
bd.appendChild(el('div','event-title',r.name.replace(/\.[^.]+$/,'')));
bd.appendChild(el('div','meta-text',r.tipo+' · '+(r.size/1048576).toFixed(1)+' MB'));
var o=el('button','btn','Abrir'),x=el('button','mini','🗑');
o.onclick=function(){openRec(r)};
x.onclick=function(){if(confirm('Excluir este arquivo do aparelho?'))del(r.id)};
a.appendChild(o);a.appendChild(x);bd.appendChild(a);row.appendChild(bd);d.appendChild(row);
});
lst.appendChild(d);
});
}

function render(){
box.innerHTML='';
if(pend){review();return}
var s=el('div','seg');
['Materiais','Questões','Simulados'].forEach(function(n){
var b=el('button','btn'+(n===seg?' on':''),n);b.onclick=function(){seg=n;render()};s.appendChild(b);
});
box.appendChild(s);
var imp=el('div','quick'),
b1=el('button','btn','📥 Importar arquivos'),
b2=el('button','btn','📂 Importar pasta'),
b3=el('button','btn','⬇ Exportar backup'),
b4=el('button','btn','⬆ Restaurar backup');
b1.onclick=function(){pick(false)};
b2.onclick=function(){pick(true)};
b3.onclick=function(){exportBackup(b3)};
b4.onclick=function(){
var input=document.createElement('input');input.type='file';input.accept='.json,application/json';
input.onchange=function(){if(input.files.length)importBackup(input.files[0])};
input.click();
};
imp.appendChild(b1);imp.appendChild(b2);imp.appendChild(b3);imp.appendChild(b4);
box.appendChild(imp);
var inp=el('input');inp.type='text';inp.placeholder='Buscar pelo nome...';inp.value=q;
inp.style.cssText='width:100%;padding:9px 12px;margin-bottom:6px;border-radius:8px;border:1px solid var(--line);background:var(--panel);color:var(--ink)';
inp.oninput=function(){q=inp.value;drawList()};
box.appendChild(inp);
lst=el('div');box.appendChild(lst);
var n=el('div','meta-text','Os arquivos ficam guardados só neste aparelho e não entram no backup de texto.');n.style.marginTop='14px';box.appendChild(n);
drawList();
}

openDb(load);
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
})();
