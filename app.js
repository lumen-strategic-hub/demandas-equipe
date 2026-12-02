const GRUPO={"Em andamento":"exec","Ajustes":"exec","Em revisão (Lumen)":"exec",
  "Aguardando terceiros":"wait","Pendente de Resposta (cliente)":"wait","Acompanhar":"wait",
  "Não começou":"todo","Backlog":"todo"};
const GNOME={exec:"Em execução",wait:"Esperando alguém",todo:"Não começou"};
const DIA=8; // horas de trabalho num dia, usado no alerta
const ORDEM=["Paula","Denise","Ana","Ju","Ricardo"];
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fh=h=>{if(!h)return "0min";if(h<1){return Math.max(5,Math.round(h*60/5)*5)+"min"}return (Math.round(h*10)/10).toLocaleString("pt-BR")+"h"};
const iso=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const hoje=new Date(), HOJE=iso(hoje);
const sex=new Date(hoje); sex.setDate(hoje.getDate()+((5-hoje.getDay()+7)%7)); const SEXTA=iso(sex);
const fd=d=>d?d.slice(8,10)+"/"+d.slice(5,7):"sem prazo";
let D=[], sel="", TETO={};

const AOVIVO="https://n8nwebhook.paulamunhoz.online/webhook/demandas-equipe-ao-vivo-5127";
function carrega(j,vivo){
  TETO=j.teto||{};
  D=j.demandas.map(x=>({...x,h:x.s==="Acompanhar"?0:x.h,g:GRUPO[x.s]||"todo",late:!!x.d&&x.d<HOJE,hoje:x.d===HOJE,week:!!x.d&&x.d<=SEXTA}));
  $("upd").textContent=vivo?"Ao vivo · lido do Notion em "+j.atualizado+" · recarregue a página para atualizar":"Cópia de "+j.atualizado+" (o ao vivo não respondeu; recarregue para tentar de novo)";
  montaFiltros(); desenha();
}
$("upd").textContent="Lendo o Notion…";
fetch(AOVIVO+"?"+Date.now()).then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{if(!j.demandas)throw 0;carrega(j,true)})
  .catch(()=>fetch("data.json?"+Date.now()).then(r=>r.json()).then(j=>carrega(j,false))
  .catch(()=>{$("upd").textContent="Não foi possível carregar os dados."}));

function montaFiltros(){
  $("fP").innerHTML='<option value="">Todas as pessoas</option>'+ORDEM.map(p=>`<option>${p}</option>`).join("");
  $("fS").innerHTML='<option value="">Todos os status</option>'+Object.entries(GNOME).map(([k,v])=>`<option value="${k}">${v}</option>`).join("");
  const cl=[...new Set(D.map(x=>x.c).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"pt"));
  $("fC").innerHTML='<option value="">Todos os clientes</option><option value="-">Interno (sem cliente)</option>'+cl.map(c=>`<option>${esc(c)}</option>`).join("");
  ["fP","fS","fC","fQ","fL"].forEach(id=>$(id).addEventListener("input",()=>{sel=$("fP").value;desenha()}));
}

function desenha(){
  const semH=D.filter(x=>x.h==null).length;
  const tot=D.reduce((a,x)=>a+(x.h||0),0);
  $("kpis").innerHTML=[
    [D.length,"demandas abertas"],
    [fh(tot),"horas estimadas no total"],
    [fh(D.filter(x=>x.late).reduce((a,x)=>a+(x.h||0),0)),D.filter(x=>x.late).length+" demandas atrasadas","alert"],
    [fh(D.filter(x=>x.hoje).reduce((a,x)=>a+(x.h||0),0)),"com prazo hoje"],
    [fh(D.filter(x=>x.week).reduce((a,x)=>a+(x.h||0),0)),"vencem até sexta"],
    [semH,"sem estimativa"]
  ].map(k=>`<div class="kpi ${k[2]||""}"><b>${k[0]}</b><span>${k[1]}</span></div>`).join("");

  const P=ORDEM.map(p=>{
    const it=D.filter(x=>x.r.includes(p));
    const hp=x=>x.r[0]===p?(x.h||0):0;
    const g={exec:0,wait:0,todo:0}; it.forEach(x=>g[x.g]+=hp(x));
    return {p,n:it.length,h:it.reduce((a,x)=>a+hp(x),0),g,
      wk:it.filter(x=>x.week).reduce((a,x)=>a+hp(x),0),late:it.filter(x=>x.late).length,lateH:it.filter(x=>x.late).reduce((a,x)=>a+hp(x),0),hojeN:it.filter(x=>x.hoje).length,hojeH:it.filter(x=>x.hoje).reduce((a,x)=>a+hp(x),0),sem:it.filter(x=>x.h==null).length};
  });
  const maxWk=Math.max(1,...P.map(x=>x.wk));
  $("people").innerHTML=P.map(x=>{
    const t=x.h||1;
    return `<button class="person ${sel===x.p?"on":""}" data-p="${x.p}">
      <div class="nm">${x.p}<small>${x.n} demandas</small></div>
      <div class="hrs">${fh(x.h)} <small>em aberto</small></div>
      <div class="bar"><i style="width:${x.g.exec/t*100}%;background:var(--exec)"></i><i style="width:${x.g.wait/t*100}%;background:var(--wait)"></i><i style="width:${x.g.todo/t*100}%;background:var(--todo)"></i></div>
      <div class="today ${x.lateH+x.hojeH>DIA?"over":""}">
        <div class="lb">Para hoje</div>
        <div class="big">${fh(x.lateH+x.hojeH)}</div>
        <div class="parts">Atrasadas <b>${fh(x.lateH)}</b> (${x.late}) + hoje <b>${fh(x.hojeH)}</b> (${x.hojeN})</div>
        ${x.lateH+x.hojeH>DIA?`<div class="warn">Passa de ${DIA}h num dia: realocar datas</div>`:""}
      </div>
      <div class="week">Vence até sexta: <b>${fh(x.wk)}</b><div class="wk"><i style="width:${x.wk/maxWk*100}%"></i></div></div>
      <div class="chips">${x.sem?`<span class="chip">${x.sem} sem estimativa</span>`:""}</div>
    </button>`}).join("");
  document.querySelectorAll(".person").forEach(b=>b.onclick=()=>{sel=sel===b.dataset.p?"":b.dataset.p;$("fP").value=sel;desenha()});

  const SEMC="Interno (sem cliente)", C={};
  D.forEach(x=>{const k=x.c||SEMC, o=C[k]||(C[k]={k,n:0,nw:0,h:0,wk:0,who:{}}), v=x.h||0;
    o.n++; o.h+=v; if(x.week){o.wk+=v;o.nw++; if(v)o.who[x.r[0]]=(o.who[x.r[0]]||0)+v;}});
  const tetoDe=k=>TETO[k]!=null?TETO[k]:null;
  const CL=Object.values(C).sort((a,b)=>(tetoDe(b.k)??-1)-(tetoDe(a.k)??-1)||b.wk-a.wk);
  const maxC=Math.max(1,...CL.map(x=>Math.max(x.wk,tetoDe(x.k)||0))), selC=$("fC").value;
  const comT=CL.filter(x=>tetoDe(x.k)!=null), somaT=comT.reduce((a,x)=>a+tetoDe(x.k),0), wkCli=comT.reduce((a,x)=>a+x.wk,0), wkInt=CL.filter(x=>tetoDe(x.k)==null).reduce((a,x)=>a+x.wk,0);
  $("cliResumo").innerHTML=somaT?`Pelo que os clientes pagam, a Lumen tem <b>${fh(somaT)} por semana</b> para dedicar a eles. Esta semana há <b>${fh(wkCli)}</b> de trabalho de cliente (${Math.round(wkCli/somaT*100)}% disso) e mais <b>${fh(wkInt)}</b> de trabalho interno e de clientes sem mensalidade.`:"";
  $("cli").innerHTML=CL.map(x=>{
    const tt=tetoDe(x.k), over=tt!=null&&x.wk>tt, pct=tt?Math.round(x.wk/tt*100):null;
    const who=Object.entries(x.who).sort((a,b)=>b[1]-a[1]).map(([p,v])=>p+" "+fh(v)).join(" · ");
    return `<button class="crow ${selC===(x.k===SEMC?"-":x.k)?"on":""}" data-c="${esc(x.k===SEMC?"-":x.k)}">
      <div class="cn">${esc(x.k)}<small>${x.nw} demanda${x.nw===1?"":"s"} esta semana · ${x.n} em aberto</small></div>
      <div><div class="cbar">${tt!=null?`<b style="left:${Math.min(100,tt/maxC*100)}%"></b>`:""}<i style="width:${x.wk/maxC*100}%;background:${over?"var(--red)":"var(--gold)"}"></i></div><div class="cwho">${esc(who||"nada com prazo esta semana")}</div></div>
      <div class="cnum ${over?"late":""}">${fh(x.wk)}<small class="${over?"late":""}">${tt!=null?"de "+fh(tt)+" na semana · "+pct+"%":"esta semana · sem teto"}</small><small>${fh(x.h)} contando as próximas semanas</small></div>
    </button>`}).join("");
  document.querySelectorAll(".crow").forEach(b=>b.onclick=()=>{const liga=$("fC").value!==b.dataset.c;$("fC").value=liga?b.dataset.c:"";desenha();if(liga)$("lista").scrollIntoView({behavior:"smooth",block:"start"})});

  const hr=x=>sel&&x.r[0]!==sel?0:x.h;
  const q=$("fQ").value.trim().toLowerCase(), s=$("fS").value, c=$("fC").value, L=$("fL").value;
  const rows=D.filter(x=>(!sel||x.r.includes(sel))&&(!s||x.g===s)&&(!c||(c==="-"?!x.c:x.c===c))&&(!L||(L==='a'?x.late:L==='h'?x.hoje:(x.late||x.hoje)))&&(!q||(x.t+" "+x.c+" "+x.p).toLowerCase().includes(q)))
    .sort((a,b)=>(a.d||"9999").localeCompare(b.d||"9999")||b.pri-a.pri);
  $("count").textContent=rows.length+" demanda"+(rows.length===1?"":"s")+" · "+fh(rows.reduce((a,x)=>a+(hr(x)||0),0))+" estimadas"+(sel?" para "+sel:"");
  $("tbl").innerHTML='<div class="row head"><div>Demanda</div><div>Responsável</div><div>Status</div><div>Prazo</div><div class="num">Estim.</div></div>'+
    (rows.length?rows.map(x=>`<div class="row">
      <div><a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t)}</a><div class="meta">${esc(x.r[0]+(x.r.length>1?" (executa) + "+x.r.slice(1).join(" + "):""))}${x.c?" · "+esc(x.c):""}${x.tipo?" · "+esc(x.tipo):""}</div></div>
      <div>${esc(x.r.join(" + "))}</div>
      <div><span class="st ${x.g}">${esc(x.s)}</span></div>
      <div class="${x.late?"late":""}">${fd(x.d)}${x.late?" · atrasada":""}</div>
      <div class="num">${hr(x)==null?(x.e?"não entendi: "+esc(x.e):"—"):fh(hr(x))}${sel&&x.r[0]!==sel?'<div class="meta">só acompanha</div>':""}</div></div>`).join(""):'<div class="empty">Nenhuma demanda com esse filtro.</div>');
}

// ---------- Minha semana: registro de horas por frente ----------
const SEMANA="https://n8nwebhook.paulamunhoz.online/webhook/minha-semana-7731";
const BALDES=["Construir Lumen","Rahysa","Giovana","Outros clientes","Operação"], META="Construir Lumen", HSEM={Paula:40,Denise:30};
let SM=null, eu=(()=>{try{return localStorage.getItem("eu")||"Paula"}catch(e){return "Paula"}})();
const fm=m=>{m=Math.round(m);const s=m<0?"-":"";m=Math.abs(m);const hh=Math.floor(m/60),mm=m%60;return s+(hh?hh+"h"+(mm?String(mm).padStart(2,"0"):""):mm+"min")};
function smChama(par){
  const u=new URL(SEMANA); Object.entries({a:"get",...par,_:Date.now()}).forEach(([k,v])=>u.searchParams.set(k,v));
  return fetch(u).then(r=>r.json()).then(d=>{SM={...d,dif:Date.now()-d.agora};smDesenha()}).catch(()=>{$("smDica").textContent="Não consegui falar com o registro de horas. Recarregue a página."});
}
function smDesenha(){
  if(!SM)return;
  const agora=Date.now()-SM.dif, orc=SM.orc[eu]||{}, min={}, hj={}; let rodando=null;
  BALDES.forEach(b=>{min[b]=0;hj[b]=0});
  SM.log.filter(e=>e.p===eu).forEach(e=>{
    if(e.adj){min[e.b]+=e.adj; if(e.ini>=SM.hoje)hj[e.b]+=e.adj; return}
    const fim=e.fim||agora, ini=Math.max(e.ini,SM.seg); if(!e.fim)rodando=e;
    if(fim>ini){min[e.b]+=(fim-ini)/6e4; const ih=Math.max(ini,SM.hoje); if(fim>ih)hj[e.b]+=(fim-ih)/6e4}
  });
  BALDES.forEach(b=>{min[b]=Math.max(0,min[b]);hj[b]=Math.max(0,hj[b])});
  const tot=BALDES.reduce((a,b)=>a+min[b],0), totH=BALDES.reduce((a,b)=>a+hj[b],0);
  $("smQuem").innerHTML=Object.keys(HSEM).map(p=>`<button class="${p===eu?"on":""}" data-p="${p}">${p}</button>`).join("");
  $("smQuem").querySelectorAll("button").forEach(x=>x.onclick=()=>{eu=x.dataset.p;try{localStorage.setItem("eu",eu)}catch(e){};smDesenha()});
  $("smTot").innerHTML=`Semana: <b>${fm(tot)}</b> de ${HSEM[eu]}h · hoje <b>${fm(totH)}</b>`+(rodando?` · cronômetro em <b>${esc(rodando.b)}</b>`:" · cronômetro parado");
  const est=b=>{const o=(orc[b]||0)*60, p=o?min[b]/o:0; return {o,p,falta:o-min[b]}};
  const passou=BALDES.filter(b=>b!==META&&est(b).o&&est(b).p>=1), quase=BALDES.filter(b=>b!==META&&est(b).o&&est(b).p>=.75&&est(b).p<1), m=est(META);
  let dica="";
  if(passou.length) dica=`<b>${passou.join(" e ")}</b> já ${passou.length>1?"passaram":"passou"} do orçamento da semana.`;
  else if(quase.length) dica=`<b>${quase.join(" e ")}</b> ${quase.length>1?"estão":"está"} quase no limite: ${quase.map(b=>"faltam "+fm(est(b).falta)+" em "+b).join("; ")}.`;
  if((passou.length||quase.length)&&m.o&&m.falta>0) dica+=` Próximo foco: <b>${META}</b>, faltam ${fm(m.falta)} para a meta.`;
  if(SM.log.some(e=>e.p===eu&&e.esq&&e.ini>=SM.seg)) dica+=` Um cronômetro ficou ligado por mais de 10 horas e foi descartado: acerte com +15.`;
  $("smDica").innerHTML=dica;
  $("sm").innerHTML=BALDES.map(b=>{
    const e=est(b), run=rodando&&rodando.b===b, meta=b===META;
    let cor="var(--green)", cls="", txt="";
    if(meta){ if(!e.o){txt="sem meta definida"} else if(e.p>=1){cls="ok";txt="meta da semana batida"} else {cor="var(--exec)";txt="faltam "+fm(e.falta)+" para a meta"} }
    else if(!e.o){txt="sem orçamento definido"}
    else if(e.p>=1){cor="var(--red)";cls="over";txt="passou "+fm(-e.falta)+" do orçamento"}
    else if(e.p>=.75){cor="var(--wait)";cls="warn";txt="quase no limite: faltam "+fm(e.falta)}
    else txt="faltam "+fm(e.falta);
    return `<div class="bk ${run?"run":""}">
      <button class="go" data-b="${esc(b)}"><div class="bn">${esc(b)}<span>${run?"⏸ rodando "+fm((agora-rodando.ini)/6e4):"▶ começar"}</span></div></button>
      <div class="bh">${fm(min[b])} <small>de <u data-o="${esc(b)}" title="Mudar">${(orc[b]||0).toLocaleString("pt-BR")}h</u>${meta?" (meta)":""}</small></div>
      <div class="bbar"><i style="width:${Math.min(100,e.p*100)}%;background:${cor}"></i></div>
      <div class="bs ${cls}">${txt}${hj[b]?" · hoje "+fm(hj[b]):""}</div>
      <div class="adj">acertar: <button data-j="${esc(b)}" data-m="-15">−15</button><button data-j="${esc(b)}" data-m="15">+15</button></div>
    </div>`}).join("");
  $("sm").querySelectorAll(".go").forEach(x=>x.onclick=()=>{const b=x.dataset.b;smChama(rodando&&rodando.b===b?{a:"stop",p:eu}:{a:"start",p:eu,b})});
  $("sm").querySelectorAll("[data-j]").forEach(x=>x.onclick=()=>smChama({a:"ajuste",p:eu,b:x.dataset.j,min:x.dataset.m}));
  $("sm").querySelectorAll("[data-o]").forEach(x=>x.onclick=()=>{const v=prompt("Horas por semana para "+x.dataset.o+" ("+eu+"):",orc[x.dataset.o]);if(v!==null&&v.trim()!=="")smChama({a:"orc",p:eu,b:x.dataset.o,h:v.trim()})});
}
smChama({}); setInterval(smDesenha,30000); setInterval(()=>smChama({}),300000);
