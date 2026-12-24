// Cadastro de pedras. Carregar no index.html DEPOIS do app.js (e do revenda.js).
let editPedra=null,listaAtual='';
const caixa=document.createElement('div');
caixa.innerHTML=`<h2>Pedras</h2><form class="form" id="fpe">
<label>Nome da pedra<input name="pedra" required></label>
<label>Preço por unidade (R$)<input name="valor" inputmode="decimal" required></label>
<div class="full"><button class="p">Salvar pedra</button> <button type="reset">Limpar</button></div>
</form><div class="wrap"><table id="tpe"></table></div>`;
$('s3').append(caixa);
const FPE=$('fpe'),campo=n=>FPE.elements.namedItem(n);

const usada=n=>P.some(p=>(p.pedras||[]).some(x=>x[0]===n));
const gravaPedras=lista=>save('pedras',{t:'s',lista});
const listar=()=>Object.entries(stones).map(([n,v])=>({n,v}));

// Lê a lista salva no navegador e atualiza a tabela e o campo "Pedra"
function carregaPedras(){
  let salvo;try{salvo=JSON.parse(localStorage.getItem('lovitta-dados'))?.pedras}catch(e){}
  if(salvo){Object.keys(stones).forEach(k=>delete stones[k]);salvo.lista.forEach(x=>stones[x.n]=x.v)}
  const agora=JSON.stringify(stones);
  if(agora!==listaAtual){listaAtual=agora;$('pn').innerHTML=Object.keys(stones).map(n=>`<option>${esc(n)}</option>`).join('')}
}

const desenhaAntes=draw;
draw=()=>{carregaPedras();desenhaAntes();
  $('tpe').innerHTML=head(['Pedra','Preço (R$)',''])+listar().map(x=>'<tr>'+td(esc(x.n))+td(show(x.v)||'0')+
    `<td><button type="button" data-pe="${esc(x.n)}">Editar</button> <button type="button" data-px="${esc(x.n)}">Excluir</button></td></tr>`).join('')};

FPE.onreset=()=>{editPedra=null};
FPE.onsubmit=async e=>{e.preventDefault();
  const n=campo('pedra').value.trim(),v=num(campo('valor').value);
  if(!n||v<=0)return $('msg').textContent='Informe o nome e um preço maior que zero.';
  if(n!==editPedra&&n in stones)return $('msg').textContent='Já existe uma pedra com esse nome.';
  if(editPedra&&n!==editPedra&&usada(editPedra))return $('msg').textContent='Essa pedra está em uso: altere só o preço, ou cadastre outra.';
  const lista=listar(),i=lista.findIndex(x=>x.n===editPedra);
  if(i<0)lista.push({n,v});else lista[i]={n,v};
  if(await gravaPedras(lista))FPE.reset()};

document.addEventListener('click',async e=>{const b=e.target,{pe,px}=b.dataset;
  if(pe!=null){editPedra=pe;campo('pedra').value=pe;campo('valor').value=show(stones[pe]);FPE.scrollIntoView()}
  if(px!=null){
    if(usada(px))return $('msg').textContent='Essa pedra está em uma peça. Tire-a da peça antes de excluir.';
    if(!b.dataset.ok){b.dataset.ok=1;b.textContent='Confirmar exclusão';return}
    await gravaPedras(listar().filter(x=>x.n!==px));FPE.reset()}});

draw();
