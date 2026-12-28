// ---------- Utilidades ----------
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const num=s=>{s=String(s??'').trim();if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');return Number(s)||0};
const br=n=>n.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const virgula=n=>n?String(n).replace('.',','):'';
const hoje=()=>new Date().toLocaleDateString('sv');
const nomeMes=m=>{const[a,n]=m.split('-');return new Date(a,n-1,1).toLocaleDateString('pt-BR',{month:'long',year:'numeric'})};
const aviso=t=>$('msg').textContent=t;
const td=(x,c='')=>`<td class="${c}">${x}</td>`;
const linha=cols=>`<tr>${cols}</tr>`;
const titulos=a=>linha(a.map(x=>`<th>${x}</th>`).join(''));
const botoes=(tipo,id)=>td(`<button data-editar="${tipo}" data-id="${esc(id)}">Editar</button> <button data-excluir="${tipo}" data-id="${esc(id)}">Excluir</button>`);

// ---------- Regras ----------
const REVENDA={idealMult:2.5,idealFixo:10,minMult:2,minFixo:8};
const PADRAO={prata:14,resina:2.3,tarraxa:6.44,corrente:34.17,mult:2.5,fixo:20,fixoMin:10,taxa:10,reinv:50,revReinv:20,emb:6,mao:5,maq:2,man:2,ins:3,cur:2,rev:.6,anu:30,car:30,eu:40};
const ROTULOS={prata:'Prata (R$/g)',resina:'Resina (R$/g)',tarraxa:'Tarraxa, par',corrente:'Corrente 45 cm',mult:'Multiplicador do material',fixo:'Fixo no preço ideal',fixoMin:'Fixo no preço mínimo',taxa:'Taxa no preço (%)',reinv:'Reinvestimento próprio (%)',revReinv:'Reinvestimento na revenda (%)',emb:'Embalagem',mao:'Mão de obra',maq:'Máquinas novas',man:'Manutenção',ins:'Insumos',cur:'Cursos',rev:'Revestimento',anu:'Anúncios (%)',car:'Contas no cartão (%)',eu:'Para mim (%)'};
const MATERIAIS=['prata','resina','pedra','tarraxa','corrente','revenda'];
const FIXOS=['emb','mao','maq','man','ins','cur','rev'];
const FIXOS_REVENDA=['maq','cur']; // além da embalagem
const PARTES=['anu','car','eu'];
const COLUNAS=[...MATERIAIS,...FIXOS,...PARTES];
const NOMES={...ROTULOS,prata:'Prata',resina:'Resina',pedra:'Pedras',tarraxa:'Tarraxa',corrente:'Corrente',revenda:'Custo revenda',anu:'Anúncios',car:'Cartão',eu:'Para mim'};
const PEDRAS_PADRAO={'1,5mm':.037,'1,75mm':.058,'2mm':.067,'2,5mm':.107,'3mm':.147,'navete 2,5x5':.28,'navete 10x5':6.31,'carré 4mm':.37,'carré 5mm':.595,'zircônia esmeralda carré 4x4':1.945,'zircônia esmeralda carré 5x5':3.61,'rubi rosé sintético carré 5x5':2.655,'rubi sintético carré 4x4':2.7,'rubi sintético carré 5x5':3.915,'safira sintética carré 4x4':2.565,'safira sintética carré 5x5':3.428,'nano paraíba verde carré 4x4':2.44,'nano paraíba verde carré 5x5':3.636,'zircônia tanzanita carré 5x5':2.996};

// ---------- Estado ----------
let cfg={...PADRAO},pedras={...PEDRAS_PADRAO},pecas=[],vendas=[],banco=null;
let pedrasDaPeca=[],itensDaVenda=[],mes=hoje().slice(0,7);
const editando={peca:null,revenda:null,venda:null,pedra:null};
const FV=$('fv'),FP=$('fp'),FR=$('fr'),FS=$('fs'),FA=$('fa');

// ---------- Cálculos ----------
function custo(p){
  const c=Object.fromEntries(MATERIAIS.map(k=>[k,0]));
  if(p.rev)c.revenda=num(p.custo);
  else Object.assign(c,{prata:num(p.metal)*cfg.prata,resina:num(p.resina)*cfg.resina,
    // "extra": valor de pedras das peças cadastradas antes da lista de pedras
    pedra:num(p.extra)+p.pedras.reduce((a,[n,q])=>a+(pedras[n]||0)*q,0),
    tarraxa:p.tarraxa?cfg.tarraxa:0,corrente:p.corrente?cfg.corrente:0});
  c.t=MATERIAIS.reduce((a,k)=>a+c[k],0);
  return c;
}
const preco=(p,mult,fixo)=>(custo(p).t*mult+fixo)*(1+cfg.taxa/100);
const ideal=p=>p.rev?preco(p,REVENDA.idealMult,REVENDA.idealFixo):preco(p,cfg.mult,cfg.fixo);
const minimo=p=>p.rev?preco(p,REVENDA.minMult,REVENDA.minFixo):preco(p,cfg.mult,cfg.fixoMin);

// Separa: material, depois destinos fixos, depois reinvestimento; a sobra é dividida
function dividir(v){
  let resto=Math.max(0,num(v.liq)-num(v.frete));
  const soma=(obj,chaves)=>chaves.reduce((a,k)=>a+(obj[k]||0),0);
  const separar=x=>{const y=Math.min(resto,x);resto-=y;return y};
  const mat=soma(v.cu,MATERIAIS),fixo=soma(v.fx,FIXOS),extra=mat*v.reinv/100;
  const a=separar(mat),b=separar(fixo),c=separar(extra),r={};
  MATERIAIS.forEach(k=>r[k]=mat?(v.cu[k]||0)*(a+c)/mat:0);
  FIXOS.forEach(k=>r[k]=fixo?(v.fx[k]||0)*b/fixo:0);
  PARTES.forEach(k=>r[k]=resto*v.split[k]/100);
  r.falta=mat+extra+fixo-a-b-c;
  return r;
}

// ---------- Telas ----------
function fichas(id,lista,depois){
  $(id).innerHTML=lista.map(([n,q],i)=>`<button type="button" data-i="${i}">${q}× ${esc(n)} ✕</button>`).join(' ');
  $(id).onclick=e=>{const i=e.target.dataset.i;if(i!=null){lista.splice(i,1);fichas(id,lista,depois);depois?.()}};
}
function opcoes(id,nomes){
  const atual=$(id).value;
  $(id).innerHTML=nomes.map(n=>`<option>${esc(n)}</option>`).join('');
  if(nomes.includes(atual))$(id).value=atual;
}
function somarTotal(){
  FV.elements.total.value=br(itensDaVenda.reduce((a,[n,q])=>{const p=pecas.find(p=>p.nome===n);return p?a+(num(p.meu)||ideal(p))*q:a},0));
}

function desenharPecas(){
  const proprios=MATERIAIS.filter(k=>k!=='revenda');
  opcoes('vn',pecas.map(p=>p.nome));
  opcoes('pn',Object.keys(pedras));
  $('tp').innerHTML=titulos(['Peça',...proprios.map(k=>NOMES[k]),'Custo total','Preço mínimo','Preço ideal','Preço que defini',''])+
    pecas.filter(p=>!p.rev).map(p=>{const c=custo(p);return linha(td(esc(p.nome))+proprios.map(k=>td(br(c[k]))).join('')+td(br(c.t),'hi')+td(br(minimo(p)))+td(br(ideal(p)),'hi')+td(p.meu?br(num(p.meu)):'')+botoes('peca',p.id))}).join('');
  $('tr').innerHTML=titulos(['Peça','Custo','Reinvestimento','Preço mínimo','Preço ideal','Preço que defini',''])+
    pecas.filter(p=>p.rev).map(p=>linha(td(esc(p.nome))+td(br(num(p.custo)))+td((p.reinv??cfg.revReinv)+'%')+td(br(minimo(p)))+td(br(ideal(p)),'hi')+td(p.meu?br(num(p.meu)):'')+botoes('revenda',p.id))).join('');
  $('ts').innerHTML=titulos(['Pedra','Preço (R$)',''])+Object.entries(pedras).map(([n,v])=>linha(td(esc(n))+td(virgula(v))+botoes('pedra',n))).join('');
}

function desenharVendas(){
  const meses=[...new Set([hoje().slice(0,7),mes,...vendas.map(v=>v.data.slice(0,7))])].filter(Boolean).sort().reverse();
  document.querySelectorAll('.mes').forEach(s=>{s.innerHTML=meses.map(m=>`<option value="${m}">${nomeMes(m)}</option>`).join('')+'<option value="">Todos os meses</option>';s.value=mes});
  const doMes=Object.fromEntries(COLUNAS.map(k=>[k,0])),geral={...doMes},soma={qtd:0,total:0,liq:0,frete:0};
  const linhas=[...vendas].sort((a,b)=>b.data.localeCompare(a.data)).map(v=>{
    const pago=String(v.liq).trim()!=='',r=pago?dividir(v):null,visivel=v.data.startsWith(mes);
    if(r)COLUNAS.forEach(k=>{geral[k]+=r[k];if(visivel)doMes[k]+=r[k]});
    if(!visivel)return'';
    const qtd=v.itens.reduce((a,i)=>a+num(i[1]),0);
    soma.qtd+=qtd;soma.total+=num(v.total);soma.liq+=num(v.liq);soma.frete+=num(v.frete);
    return linha(td(esc(v.cliente))+td(v.data.split('-').reverse().join('/'))+td(esc(v.itens.map(([n,q])=>q+'× '+n).join(', ')))+td(qtd)+td(br(num(v.total)))+td(pago?br(num(v.liq)):'<span class="warn">preencher</span>','hi')+td(br(num(v.frete)))+COLUNAS.map(k=>td(r?br(r[k]):'')).join('')+td(r&&r.falta>.005?br(r.falta):'','warn')+botoes('venda',v.id));
  }).join('');
  $('tv').innerHTML=titulos(['Cliente','Data','Peças','Qtd','Total','Com desconto e taxas','Frete',...COLUNAS.map(k=>NOMES[k]),'Faltou',''])+linhas+
    linha(td('Total')+td('')+td('')+td(soma.qtd)+td(br(soma.total))+td(br(soma.liq),'hi')+td(br(soma.frete))+COLUNAS.map(k=>td(br(doMes[k]))).join('')+td('')+td(''));
  $('td').innerHTML=titulos(['Destino',...(mes?[nomeMes(mes)+' (R$)']:[]),'Total geral (R$)'])+
    COLUNAS.map(k=>linha(td(NOMES[k])+(mes?td(br(doMes[k]),'hi'):'')+td(br(geral[k])))).join('');
}
const desenhar=()=>{desenharPecas();desenharVendas()};
const desenharAjustes=()=>$('campos').innerHTML=Object.keys(PADRAO).map(k=>`<label>${ROTULOS[k]}<input name="${k}" inputmode="decimal" value="${String(cfg[k]).replace('.',',')}"></label>`).join('');

// ---------- Salvar ----------
async function gravar(id,dados){
  try{await banco.doc(id).set(dados);aviso('Salvo.');return true}
  catch(e){aviso('Não consegui salvar. Confira a conexão e tente de novo.');return false}
}
function aoEnviar(form,fn){form.onsubmit=e=>{e.preventDefault();fn(form.elements)}}
const repetido=(nome,id)=>pecas.some(p=>p.nome===nome&&p.id!==id)&&aviso('Já existe uma peça com esse nome.');

aoEnviar(FP,async f=>{
  const nome=f.nome.value.trim(),id=editando.peca;
  if(repetido(nome,id))return;
  const extra=pedrasDaPeca.length?0:(pecas.find(p=>p.id===id)?.extra||0);
  if(await gravar(id||'p'+Date.now(),{t:'p',nome,extra,resina:num(f.resina.value),metal:num(f.metal.value),meu:num(f.meu.value),tarraxa:f.tarraxa.checked,corrente:f.corrente.checked,pedras:pedrasDaPeca.map(([n,q])=>({n,q}))}))FP.reset();
});
aoEnviar(FR,async f=>{
  const nome=f.nome.value.trim(),id=editando.revenda;
  if(repetido(nome,id))return;
  const reinv=f.reinv.value.trim()===''?null:num(f.reinv.value);
  if(await gravar(id||'r'+Date.now(),{t:'p',rev:true,nome,reinv,custo:num(f.custo.value),meu:num(f.meu.value)}))FR.reset();
});
aoEnviar(FV,async f=>{
  if(!itensDaVenda.length)return aviso('Some ao menos uma peça à venda.');
  const antiga=vendas.find(v=>v.id===editando.venda);
  const mesmosItens=antiga&&JSON.stringify(antiga.itens)===JSON.stringify(itensDaVenda);
  let cu,fx,reinv,split,qtd=0;
  itensDaVenda.forEach(([,q])=>qtd+=q);
  if(mesmosItens){({cu,reinv,split}=antiga);fx={...antiga.fx}}
  else{
    cu=Object.fromEntries(MATERIAIS.map(k=>[k,0]));fx=Object.fromEntries(FIXOS.map(k=>[k,0]));
    let material=0,extra=0;
    for(const[nome,q]of itensDaVenda){
      const p=pecas.find(p=>p.nome===nome);
      if(!p)return aviso('Peça não encontrada: '+nome);
      const c=custo(p);
      MATERIAIS.forEach(k=>cu[k]+=c[k]*q);
      material+=c.t*q;extra+=c.t*q*(p.rev?(p.reinv??cfg.revReinv):cfg.reinv)/100;
      (p.rev?FIXOS_REVENDA:FIXOS).forEach(k=>fx[k]+=cfg[k]*q);
    }
    reinv=material?extra/material*100:0;
    split={anu:cfg.anu,car:cfg.car,eu:cfg.eu};
  }
  fx.emb=f.emb.value.trim()===''?cfg.emb*qtd:num(f.emb.value);
  const data=f.data.value,liq=f.liq.value.trim()===''?'':num(f.liq.value);
  if(await gravar(editando.venda||'v'+Date.now(),{t:'v',data,liq,cu,fx,reinv,split,cliente:f.cliente.value.trim(),total:num(f.total.value),frete:num(f.frete.value),itens:itensDaVenda.map(([n,q])=>({n,q}))})){mes=data.slice(0,7);FV.reset();desenhar()}
});
const listaPedras=()=>Object.entries(pedras).map(([n,v])=>({n,v}));
const pedraEmUso=n=>pecas.some(p=>p.pedras?.some(([x])=>x===n));
aoEnviar(FS,async f=>{
  const n=f.pedra.value.trim(),v=num(f.valor.value),antes=editando.pedra;
  if(!n||v<=0)return aviso('Informe o nome e um preço maior que zero.');
  if(n!==antes&&n in pedras)return aviso('Já existe uma pedra com esse nome.');
  if(antes&&n!==antes&&pedraEmUso(antes))return aviso('Essa pedra está em uso: altere só o preço.');
  const lista=listaPedras(),i=lista.findIndex(x=>x.n===antes);
  lista.splice(i<0?lista.length:i,1,{n,v});
  if(await gravar('pedras',{t:'s',lista}))FS.reset();
});
aoEnviar(FA,async f=>{
  const novo={t:'c'};
  Object.keys(PADRAO).forEach(k=>novo[k]=num(f[k].value));
  if(Math.abs(novo.anu+novo.car+novo.eu-100)>.01)return aviso('Anúncios, cartão e você precisam somar 100%.');
  await gravar('ajustes',novo);
});

// ---------- Editar, excluir e limpar ----------
const editar={
  peca(id){const p=pecas.find(p=>p.id===id),f=FP.elements;FP.reset();editando.peca=id;f.nome.value=p.nome;['resina','metal','meu'].forEach(k=>f[k].value=virgula(p[k]));f.tarraxa.checked=p.tarraxa;f.corrente.checked=p.corrente;pedrasDaPeca=p.pedras.map(x=>[...x]);fichas('plist',pedrasDaPeca);return FP},
  revenda(id){const p=pecas.find(p=>p.id===id),f=FR.elements;FR.reset();editando.revenda=id;f.nome.value=p.nome;f.custo.value=virgula(p.custo);f.reinv.value=p.reinv??'';f.meu.value=virgula(p.meu);return FR},
  pedra(n){FS.reset();editando.pedra=n;FS.elements.pedra.value=n;FS.elements.valor.value=virgula(pedras[n]);return FS},
  venda(id){const v=vendas.find(v=>v.id===id),f=FV.elements;FV.reset();editando.venda=id;itensDaVenda=v.itens.map(x=>[...x]);f.cliente.value=v.cliente;f.total.value=br(v.total);f.liq.value=v.liq===''?'':br(v.liq);f.frete.value=virgula(v.frete);f.emb.value=br(v.fx.emb);setTimeout(()=>f.data.value=v.data);fichas('vlist',itensDaVenda,somarTotal);return FV}
};
async function excluir(tipo,id){
  if(tipo==='pedra'){
    if(pedraEmUso(id))return aviso('Tire essa pedra das peças antes de excluir.');
    return gravar('pedras',{t:'s',lista:listaPedras().filter(x=>x.n!==id)});
  }
  try{await banco.doc(id).delete()}catch(e){aviso('Não consegui excluir.')}
}
document.addEventListener('click',e=>{
  const b=e.target,d=b.dataset;
  if(d.editar)editar[d.editar](d.id).scrollIntoView();
  if(d.excluir){
    if(!d.ok){d.ok=1;b.textContent='Confirmar exclusão';return}
    excluir(d.excluir,d.id);
  }
});
FP.onreset=()=>{editando.peca=null;pedrasDaPeca=[];fichas('plist',pedrasDaPeca)};
FR.onreset=()=>editando.revenda=null;
FS.onreset=()=>editando.pedra=null;
FV.onreset=()=>{editando.venda=null;itensDaVenda=[];fichas('vlist',itensDaVenda);setTimeout(()=>FV.elements.data.value=hoje())};
$('padd').onclick=()=>{if(!$('pn').value)return;pedrasDaPeca.push([$('pn').value,num($('pq').value)||1]);fichas('plist',pedrasDaPeca)};
$('vadd').onclick=()=>{if(!$('vn').value)return;itensDaVenda.push([$('vn').value,num($('vq').value)||1]);fichas('vlist',itensDaVenda,somarTotal);somarTotal()};
document.addEventListener('change',e=>{if(e.target.classList.contains('mes')){mes=e.target.value;desenharVendas()}});

// ---------- Abas ----------
function abas(id,chave,alternar){
  const lista=[...$(id).children];
  lista.forEach(b=>b.onclick=()=>lista.forEach(x=>{x.classList.toggle('on',x===b);alternar($(x.dataset[chave]),x===b)}));
  lista[0].click();
}
abas('abas','aba',(el,ativa)=>el.classList.toggle('on',ativa));
abas('tipos','tipo',(el,ativa)=>el.hidden=!ativa);

// ---------- Início ----------
function receber({docs}){
  pecas=[];vendas=[];cfg={...PADRAO};pedras={...PEDRAS_PADRAO};
  const pares=a=>(a||[]).map(i=>[i.n,i.q]);
  docs.forEach(doc=>{
    const d={...doc.data(),id:doc.id};
    if(d.t==='p')pecas.push({...d,pedras:pares(d.pedras)});
    else if(d.t==='v')vendas.push({...d,itens:pares(d.itens)});
    else if(d.t==='c')cfg={...PADRAO,...d};
    else if(d.t==='s')pedras=Object.fromEntries(d.lista.map(x=>[x.n,x.v]));
  });
  pecas.sort((a,b)=>a.nome.localeCompare(b.nome));
  if(!FA.contains(document.activeElement))desenharAjustes();
  desenhar();aviso('');
}
FV.elements.data.value=hoje();
desenharAjustes();desenhar();
nuvem().then(b=>{banco=b;banco.onSnapshot(receber)});
