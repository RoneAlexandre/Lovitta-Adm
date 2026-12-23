// Aba "Revenda". Carregar no index.html DEPOIS do app.js.
const REV={idealMult:2.5,idealFixo:10,minMult:2,minFixo:8,reinvPadrao:20};

DEF.revReinv=REV.reinvPadrao; cfg.revReinv??=REV.reinvPadrao;
NAMES.revReinv='Reinvestimento padrão na revenda (%)';
MAT.push('revenda'); LAB.revenda='Custo revenda';

const comTaxa=v=>v*(1+cfg.taxa/100);
const ideal=p=>comTaxa(num(p.custo)*REV.idealMult+REV.idealFixo);
const minimo=p=>comTaxa(num(p.custo)*REV.minMult+REV.minFixo);

const custoBase=cost;
cost=p=>{const c=custoBase(p);if(p.rev)MAT.forEach(k=>c[k]=0);c.revenda=p.rev?num(p.custo):0;c.t=MAT.reduce((a,k)=>a+c[k],0);return c};
const calcBase=calc;
calc=v=>calcBase({...v,cu:{revenda:0,...v.cu}});

// Sub-abas dentro de Peças
const s0=$('s0'),propria=document.createElement('div'),revenda=document.createElement('div'),sub=document.createElement('nav');
propria.append(...s0.childNodes);
revenda.innerHTML=`<form class="form" id="fr">
<label>Nome da peça<input name="nome" required></label>
<label>Preço de custo (R$)<input name="custo" inputmode="decimal" required></label>
<label>Reinvestimento (%)<input name="reinv" inputmode="decimal" placeholder="padrão"></label>
<label>Preço que defini (R$)<input name="meu" inputmode="decimal"></label>
<div class="full"><button class="p">Salvar peça</button> <button type="reset">Limpar</button></div>
</form><div class="wrap"><table id="tr"></table></div>`;
s0.append(sub,propria,revenda);
['Fabricação própria','Revenda'].forEach((nome,i)=>{const b=document.createElement('button');b.type='button';b.textContent=nome;
b.onclick=()=>{[...sub.children].forEach(x=>x.classList.toggle('on',x===b));propria.hidden=i!==0;revenda.hidden=i!==1};sub.append(b)});
sub.firstChild.click();

const desenhaBase=draw;
draw=()=>{const todas=P;P=todas.filter(p=>!p.rev);desenhaBase();P=todas;
[...$('tp').rows].forEach(r=>r.deleteCell(MAT.length));
$('vn').innerHTML=P.map(p=>`<option>${esc(p.nome)}</option>`).join('');
$('tr').innerHTML=head(['Peça','Custo','Reinvestimento','Preço mínimo','Preço ideal','Preço que defini',''])+P.filter(p=>p.rev).map(p=>'<tr>'+td(esc(p.nome))+td(br(num(p.custo)))+td((p.reinv??cfg.revReinv)+'%')+td(br(minimo(p)))+td(br(ideal(p)),'hi')+td(p.meu?br(num(p.meu)):'')+btns(p.id,'r')+'</tr>').join('')};

sug=()=>{V.total.value=br(items.reduce((a,[n,q])=>{const p=P.find(p=>p.nome===n);return p?a+(num(p.meu)||(p.rev?ideal(p):price(p,cfg.fixo)))*q:a},0))};

const FR=$('fr');let editR=null;
FR.onreset=()=>{editR=null};
FR.onsubmit=async e=>{e.preventDefault();const nome=FR.nome.value.trim();
if(P.some(p=>p.nome===nome&&p.id!==editR))return $('msg').textContent='Já existe uma peça com esse nome.';
const reinv=FR.reinv.value.trim()===''?null:num(FR.reinv.value);
if(await save(editR||'r'+Date.now(),{t:'p',rev:true,nome,custo:num(FR.custo.value),reinv,meu:num(FR.meu.value)}))FR.reset()};
document.addEventListener('click',e=>{if(e.target.dataset.t!=='r')return;const p=P.find(p=>p.id===e.target.dataset.e);FR.reset();editR=p.id;
FR.nome.value=p.nome;FR.custo.value=show(p.custo);FR.reinv.value=p.reinv??'';FR.meu.value=show(p.meu);FR.scrollIntoView()});

// Venda: revenda separa só embalagem, máquinas novas e cursos, e usa o reinvestimento de cada peça
V.onsubmit=async e=>{e.preventDefault();if(!items.length)return $('msg').textContent='Some ao menos uma peça à venda.';
const old=S.find(v=>v.id===editV),same=old&&JSON.stringify(old.itens)===JSON.stringify(items);
let cu={},fx={},n=0,reinv;items.forEach(i=>n+=i[1]);
if(same){cu=old.cu;fx={...old.fx};reinv=old.reinv}else{let mat=0,extra=0;MAT.forEach(k=>cu[k]=0);FIX.forEach(k=>fx[k]=0);
for(const[nm,q]of items){const p=P.find(p=>p.nome===nm);if(!p)return $('msg').textContent='Peça não encontrada no catálogo: '+nm;
const c=cost(p);MAT.forEach(k=>cu[k]+=c[k]*q);mat+=c.t*q;extra+=c.t*q*(p.rev?(p.reinv??cfg.revReinv):cfg.reinv)/100;
(p.rev?['maq','cur']:FIX).forEach(k=>fx[k]+=cfg[k]*q)}reinv=mat?extra/mat*100:0}
fx.emb=V.emb.value.trim()===''?cfg.emb*n:num(V.emb.value);
const liq=V.liq.value.trim()===''?'':num(V.liq.value);
if(await save(editV||'v'+Date.now(),{t:'v',cliente:V.cliente.value.trim(),data:V.data.value,itens:items.map(([n,q])=>({n,q})),total:num(V.total.value),liq,frete:num(V.frete.value),cu,fx,reinv,split:same?old.split:{anu:cfg.anu,car:cfg.car,eu:cfg.eu}})){mes=V.data.value.slice(0,7);V.reset();draw()}};

fillCfg();draw();
