const $=id=>document.getElementById(id),F=$('fp'),V=$('fv');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const num=s=>{s=String(s??'').trim();if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');return Number(s)||0};
const br=n=>n.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const show=n=>n?String(n).replace('.',','):'';
const stones={'1,5mm':.037,'1,75mm':.058,'2mm':.067,'2,5mm':.107,'3mm':.147,'navete 2,5x5':.28,'navete 10x5':6.31,'carré 4mm':.37,'carré 5mm':.595,'zircônia esmeralda carré 4x4':1.945,'zircônia esmeralda carré 5x5':3.61,'rubi rosé sintético carré 5x5':2.655,'rubi sintético carré 4x4':2.7,'rubi sintético carré 5x5':3.915,'safira sintética carré 4x4':2.565,'safira sintética carré 5x5':3.428,'nano paraíba verde carré 4x4':2.44,'nano paraíba verde carré 5x5':3.636,'zircônia tanzanita carré 5x5':2.996};
const DEF={prata:14,resina:2.3,tarraxa:6.44,corrente:34.17,mult:2.5,fixo:20,fixoMin:10,taxa:10,reinv:50,emb:6,mao:5,maq:2,man:2,ins:3,cur:2,rev:.6,anu:30,car:30,eu:40};
const NAMES={prata:'Prata (R$/g)',resina:'Resina (R$/g)',tarraxa:'Tarraxa, par',corrente:'Corrente 45 cm',mult:'Multiplicador do material',fixo:'Fixo no preço ideal',fixoMin:'Fixo no preço mínimo',taxa:'Taxa no preço (%)',reinv:'Reinvestimento extra (%)',emb:'Embalagem',mao:'Mão de obra',maq:'Máquinas novas',man:'Manutenção',ins:'Insumos',cur:'Cursos',rev:'Revestimento',anu:'Anúncios (%)',car:'Contas no cartão (%)',eu:'Para mim (%)'};
const MAT=['prata','resina','pedra','tarraxa','corrente'],FIX=['emb','mao','maq','man','ins','cur','rev'],SPL=['anu','car','eu'];
const LAB={...NAMES,prata:'Prata',resina:'Resina',pedra:'Pedras',tarraxa:'Tarraxa',corrente:'Corrente',anu:'Anúncios',car:'Cartão',eu:'Para mim'};
let cfg={...DEF},P=[],S=[],col=null,pst=[],items=[],editP=null,editV=null;

function cost(p){const c={prata:num(p.metal)*cfg.prata,resina:num(p.resina)*cfg.resina,pedra:num(p.extra)+(p.pedras||[]).reduce((a,[n,q])=>a+(stones[n]||0)*q,0),tarraxa:p.tarraxa?cfg.tarraxa:0,corrente:p.corrente?cfg.corrente:0};c.t=MAT.reduce((a,k)=>a+c[k],0);return c}
const price=(p,f)=>(cost(p).t*cfg.mult+f)*(1+cfg.taxa/100);
function calc(v){let r=Math.max(0,num(v.liq)-num(v.frete));const mat=MAT.reduce((a,k)=>a+v.cu[k],0),fix=FIX.reduce((a,k)=>a+v.fx[k],0);
const take=x=>{const y=Math.min(r,x);r-=y;return y};const a=take(mat),b=take(fix),c=take(mat*v.reinv/100),o={};
MAT.forEach(k=>o[k]=mat?v.cu[k]*(a+c)/mat:0);FIX.forEach(k=>o[k]=fix?v.fx[k]*b/fix:0);SPL.forEach(k=>o[k]=r*v.split[k]/100);
o.falta=mat*(1+v.reinv/100)+fix-a-b-c;return o}

const chips=(el,list,rm)=>{el.innerHTML=list.map((x,i)=>`<button type="button" data-i="${i}">${esc(x[1])}× ${esc(x[0])} ✕</button>`).join(' ');el.onclick=e=>{const i=e.target.dataset.i;if(i!=null){list.splice(i,1);rm()}}};
const drawP=()=>chips($('plist'),pst,drawP);
const drawV=()=>chips($('vlist'),items,()=>{sug();drawV()});
function sug(){V.total.value=br(items.reduce((a,[n,q])=>{const p=P.find(p=>p.nome===n);return a+(p?(num(p.meu)||price(p,cfg.fixo))*q:0)},0))}
$('pn').innerHTML=Object.keys(stones).map(n=>`<option>${n}</option>`).join('');
$('padd').onclick=()=>{pst.push([$('pn').value,num($('pq').value)||1]);drawP()};
$('vadd').onclick=()=>{if(!$('vn').value)return;items.push([$('vn').value,num($('vq').value)||1]);drawV();sug()};

const btns=(id,t)=>`<td><button data-e="${esc(id)}" data-t="${t}">Editar</button> <button data-d="${esc(id)}">Excluir</button></td>`;
const head=a=>'<tr>'+a.map(x=>`<th>${x}</th>`).join('')+'</tr>';
const td=(x,c='')=>`<td class="${c}">${x}</td>`;
function draw(){
$('vn').innerHTML=P.map(p=>`<option>${esc(p.nome)}</option>`).join('');
$('tp').innerHTML=head(['Peça',...MAT.map(k=>LAB[k]),'Custo total','Preço mínimo','Preço ideal','Preço que defini',''])+P.map(p=>{const c=cost(p);return'<tr>'+td(esc(p.nome))+MAT.map(k=>td(br(c[k]))).join('')+td(br(c.t),'hi')+td(br(price(p,cfg.fixoMin)))+td(br(price(p,cfg.fixo)),'hi')+td(p.meu?br(num(p.meu)):'')+btns(p.id,'p')+'</tr>'}).join('');
const keys=[...MAT,...FIX,...SPL],tot={},geral={},sum={total:0,liq:0,frete:0,qtd:0};keys.forEach(k=>tot[k]=geral[k]=0);
const meses=[...new Set([today().slice(0,7),mes,...S.map(v=>String(v.data).slice(0,7))])].filter(Boolean).sort().reverse();
document.querySelectorAll('.mes').forEach(e=>{e.innerHTML=meses.map(m=>`<option value="${esc(m)}">${esc(nomeMes(m))}</option>`).join('')+'<option value="">Todos os meses</option>';e.value=mes});
$('tv').innerHTML=head(['Cliente','Data','Peças','Qtd','Total','Com desconto e taxas','Frete',...keys.map(k=>LAB[k]),'Faltou',''])+[...S].sort((a,b)=>String(b.data).localeCompare(a.data)).map(v=>{const done=String(v.liq).trim()!=='',o=done?calc(v):null;const dentro=!mes||String(v.data).startsWith(mes);if(o)keys.forEach(k=>{geral[k]+=o[k];if(dentro)tot[k]+=o[k]});if(!dentro)return'';
sum.total+=num(v.total);sum.liq+=done?num(v.liq):0;sum.frete+=num(v.frete);sum.qtd+=v.itens.reduce((a,i)=>a+num(i[1]),0);
return'<tr>'+td(esc(v.cliente))+td(esc(String(v.data).split('-').reverse().join('/')))+td(esc(v.itens.map(i=>i[1]+'× '+i[0]).join(', ')))+td(v.itens.reduce((a,i)=>a+num(i[1]),0))+td(br(num(v.total)))+td(done?br(num(v.liq)):'<span class="warn">preencher</span>','hi')+td(br(num(v.frete)))+keys.map(k=>td(o?br(o[k]):'')).join('')+td(o&&o.falta>.005?br(o.falta):'','warn')+btns(v.id,'v')+'</tr>'}).join('');
$('tv').insertAdjacentHTML('beforeend','<tr>'+td('Total')+td('')+td('')+td(sum.qtd)+td(br(sum.total))+td(br(sum.liq),'hi')+td(br(sum.frete))+keys.map(k=>td(br(tot[k]))).join('')+td('')+td('')+'</tr>');
$('td').innerHTML=head(['Destino',...(mes?[esc(nomeMes(mes))+' (R$)']:[]),'Total geral (R$)'])+keys.map(k=>'<tr>'+td(LAB[k])+(mes?td(br(tot[k]),'hi'):'')+td(br(geral[k]))+'</tr>').join('')}
document.addEventListener('change',e=>{if(e.target.classList.contains('mes')){mes=e.target.value;draw()}});

function fillCfg(){$('campos').innerHTML=Object.keys(DEF).map(k=>`<label>${NAMES[k]}<input name="${k}" inputmode="decimal" value="${String(cfg[k]).replace('.',',')}"></label>`).join('')}
const fail=()=>$('msg').textContent='Não consegui salvar. Confira a conexão e tente de novo.';
const save=async(id,d)=>{if(!col)return fail(),false;try{await col.doc(id).set(d);$('msg').textContent='Salvo.';return true}catch(e){fail();return false}};
const today=()=>new Date().toLocaleDateString('sv');
let mes=today().slice(0,7);
const nomeMes=m=>{const[a,n]=m.split('-');return new Date(a,n-1,1).toLocaleDateString('pt-BR',{month:'long',year:'numeric'})};
F.onreset=()=>{pst=[];editP=null;drawP()};
V.onreset=()=>{items=[];editV=null;drawV();setTimeout(()=>V.data.value=today())};
F.onsubmit=async e=>{e.preventDefault();const nome=F.nome.value.trim();if(P.some(p=>p.nome===nome&&p.id!==editP))return $('msg').textContent='Já existe uma peça com esse nome.';
if(await save(editP||'p'+Date.now(),{t:'p',nome,resina:num(F.resina.value),metal:num(F.metal.value),extra:num(F.extra.value),meu:num(F.meu.value),tarraxa:F.tarraxa.checked,corrente:F.corrente.checked,pedras:pst.map(([n,q])=>({n,q}))}))F.reset()};
V.onsubmit=async e=>{e.preventDefault();if(!items.length)return $('msg').textContent='Some ao menos uma peça à venda.';
const old=S.find(v=>v.id===editV),same=old&&JSON.stringify(old.itens)===JSON.stringify(items);let cu,fx,n=0;
if(same){cu=old.cu;fx={...old.fx}}else{cu={};fx={};MAT.forEach(k=>cu[k]=0);for(const[nm,q]of items){const p=P.find(p=>p.nome===nm);if(!p)return $('msg').textContent='Peça não encontrada no catálogo: '+nm;const c=cost(p);MAT.forEach(k=>cu[k]+=c[k]*q)}}
items.forEach(i=>n+=i[1]);if(!same)FIX.forEach(k=>fx[k]=cfg[k]*n);fx.emb=V.emb.value.trim()===''?cfg.emb*n:num(V.emb.value);
const liq=V.liq.value.trim()===''?'':num(V.liq.value);
if(await save(editV||'v'+Date.now(),{t:'v',cliente:V.cliente.value.trim(),data:V.data.value,itens:items.map(([n,q])=>({n,q})),total:num(V.total.value),liq,frete:num(V.frete.value),cu,fx,reinv:same?old.reinv:cfg.reinv,split:same?old.split:{anu:cfg.anu,car:cfg.car,eu:cfg.eu}})){mes=V.data.value.slice(0,7);V.reset();draw()}};
$('fa').onsubmit=async e=>{e.preventDefault();const d={t:'c'};Object.keys(DEF).forEach(k=>d[k]=num(e.target[k].value));if(Math.abs(d.anu+d.car+d.eu-100)>.01)return $('msg').textContent='Anúncios, cartão e você precisam somar 100%.';await save('ajustes',d)};
document.addEventListener('click',async e=>{const b=e.target,d=b.dataset;
if(d.d){if(!b.dataset.ok){b.dataset.ok=1;b.textContent='Confirmar exclusão';return}try{await col.doc(d.d).delete()}catch(x){fail()}}
if(d.t==='p'){const p=P.find(p=>p.id===d.e);F.reset();editP=p.id;['nome','resina','metal','extra','meu'].forEach(k=>F[k].value=k==='nome'?p.nome:show(p[k]));F.tarraxa.checked=p.tarraxa;F.corrente.checked=p.corrente;pst=p.pedras.map(x=>[...x]);drawP();F.scrollIntoView()}
if(d.t==='v'){const v=S.find(v=>v.id===d.e);V.reset();editV=v.id;items=v.itens.map(x=>[...x]);V.cliente.value=v.cliente;V.data.value=v.data;V.total.value=br(v.total);V.liq.value=v.liq===''?'':br(v.liq);V.frete.value=show(v.frete);V.emb.value=br(v.fx.emb);setTimeout(()=>V.data.value=v.data);drawV();V.scrollIntoView()}});

[['Vendas',1],['Destinos',2],['Peças',0],['Ajustes',3]].forEach(([nome,s])=>{
  const b=document.createElement('button');
  b.textContent=nome;
  b.onclick=()=>{
    [...$('nav').children].forEach(x=>x.classList.toggle('on',x===b));
    [0,1,2,3].forEach(j=>$('s'+j).classList.toggle('on',j===s));
  };
  $('nav').append(b);
});
$('nav').firstChild.click();V.data.value=today();fillCfg();draw();
$('nav').firstChild.click();V.data.value=today();fillCfg();draw();
// Fora do Claude, os dados ficam salvos só neste navegador (localStorage).
function local(){const K='lovitta-dados';let dados,aviso;
try{dados=JSON.parse(localStorage.getItem(K))}catch(e){}
dados=dados||{...window.DADOS_INICIAIS};
const emit=()=>aviso({docs:Object.entries(dados).map(([id,d])=>({id,data:()=>d}))});
const grava=()=>{localStorage.setItem(K,JSON.stringify(dados));emit()};
$('backup').hidden=false;
$('exp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(dados)],{type:'application/json'}));a.download='lovitta-backup.json';a.click()};
$('imp').onchange=async e=>{try{const n=JSON.parse(await e.target.files[0].text());if(!Object.values(n).every(d=>d.t))throw 0;dados=n;grava()}catch(x){$('msg').textContent='Esse arquivo não é uma cópia válida.'}};
return{doc:id=>({set:async d=>{dados[id]=d;grava()},delete:async()=>{delete dados[id];grava()}}),onSnapshot:f=>{aviso=f;emit()}}}
(async()=>{if(window.claude){const db=await window.claude.use('db'),user=await window.claude.use('user');
if(!db||!user)return $('msg').textContent='Abra esta página conectado à sua conta para carregar e salvar os dados.';
col=db.collection('data/users/'+await user.id())}else col=local();
col.onSnapshot(s=>{P=[];S=[];s.docs.forEach(x=>{const d={...x.data(),id:x.id};const pair=a=>(a||[]).map(i=>[i.n,i.q]);
if(d.t==='p'){d.pedras=pair(d.pedras);P.push(d)}else if(d.t==='v'){d.itens=pair(d.itens);S.push(d)}else if(d.t==='c'){cfg={...DEF,...d};if(!$('fa').contains(document.activeElement))fillCfg()}});
P.sort((a,b)=>a.nome.localeCompare(b.nome));draw();$('msg').textContent=''},()=>$('msg').textContent='Não consegui carregar os dados. Abra a página de novo.')})();
