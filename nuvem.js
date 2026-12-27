// Guarda os dados no Supabase. Carregar no index.html ANTES do app.js.
const SUPA_URL='https://cprkwqffemxjfnlpkbmn.supabase.co';
const SUPA_KEY='sb_publishable_ATN3tSJytAtd6psPEshYqg_vLo9l439'; // chave pública

async function nuvem(){
  const aviso=t=>document.getElementById('msg').textContent=t;
  if(!window.supabase){aviso('Sem conexão com o Supabase. Verifique a internet e abra de novo.');throw new Error('supabase')}
  const sb=window.supabase.createClient(SUPA_URL,SUPA_KEY);

  // Guarda uma cópia do que já existia neste aparelho, antes de usar a nuvem
  if(!localStorage.getItem('lovitta-antigo'))localStorage.setItem('lovitta-antigo',localStorage.getItem('lovitta-dados')||'{}');

  // Tela de login
  let {data:{session}}=await sb.auth.getSession();
  if(!session){
    const tela=document.createElement('div');
    tela.style.cssText='position:fixed;inset:0;z-index:50;background:var(--bg);display:grid;place-content:center;padding:20px';
    tela.innerHTML=`<form class="form" style="grid-template-columns:minmax(240px,320px)">
      <label>E-mail<input name="email" type="email" autocomplete="username" required></label>
      <label>Senha<input name="senha" type="password" autocomplete="current-password" required></label>
      <button class="p">Entrar</button><p role="alert"></p></form>`;
    document.body.append(tela);
    const f=tela.querySelector('form');
    session=await new Promise(ok=>f.onsubmit=async e=>{e.preventDefault();
      const {data,error}=await sb.auth.signInWithPassword({email:f.elements.namedItem('email').value,password:f.elements.namedItem('senha').value});
      if(error)return tela.querySelector('p').textContent='Não entrou. Confira e-mail, senha e internet.';
      tela.remove();ok(data.session)});
  }

  const tabela=()=>sb.from('registros');
  const confere=r=>{if(r.error)throw r.error;return r.data};
  let dados={},ouvinte;

  async function baixar(){
    const tudo={};
    for(let i=0;;i+=1000){
      const linhas=confere(await tabela().select('id,dados').order('id').range(i,i+999));
      linhas.forEach(l=>tudo[l.id]=l.dados);
      if(linhas.length<1000)break;
    }
    dados=tudo;
  }
  const enviar=async obj=>{
    const linhas=Object.entries(obj).map(([id,d])=>({user_id:session.user.id,id,dados:d}));
    if(linhas.length)confere(await tabela().upsert(linhas,{onConflict:'user_id,id'}));
  };
  const emitir=()=>{
    localStorage.setItem('lovitta-dados',JSON.stringify(dados)); // o pedras.js lê daqui
    ouvinte({docs:Object.entries(dados).map(([id,d])=>({id,data:()=>d}))});
  };

  try{
    await baixar();
    if(!Object.keys(dados).length){ // primeira vez: sobe o que este aparelho já tinha
      let antigo=JSON.parse(localStorage.getItem('lovitta-antigo'));
      if(!Object.keys(antigo).length)antigo=window.DADOS_INICIAIS||{};
      await enviar(antigo);dados={...antigo};
    }
  }catch(e){aviso('Não consegui carregar os dados: '+e.message);throw e}

  // Cópia de segurança e saída
  const caixa=document.getElementById('backup');
  if(caixa){
    caixa.hidden=false;
    document.getElementById('exp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(dados)],{type:'application/json'}));a.download='lovitta-backup.json';a.click()};
    document.getElementById('imp').onchange=async e=>{
      try{const n=JSON.parse(await e.target.files[0].text());
        if(!Object.values(n).every(d=>d.t))throw new Error('formato');
        await enviar(n);await baixar();emitir();aviso('Cópia restaurada.');
      }catch(x){aviso('Não consegui restaurar esse arquivo.')}
    };
    const sair=document.createElement('button');sair.type='button';sair.textContent='Sair da conta';
    sair.onclick=async()=>{await sb.auth.signOut();localStorage.removeItem('lovitta-dados');location.reload()};
    caixa.append(sair);
  }

  // Ao voltar para o app, busca o que foi salvo em outro aparelho
  document.addEventListener('visibilitychange',async()=>{
    if(document.visibilityState==='visible'){try{await baixar();emitir()}catch(e){aviso('Sem conexão para atualizar.')}}
  });

  return{
    doc:id=>({
      set:async d=>{await enviar({[id]:d});dados[id]=d;emitir()},
      delete:async()=>{confere(await tabela().delete().eq('id',id));delete dados[id];emitir()}
    }),
    onSnapshot:f=>{ouvinte=f;emitir()}
  };
}
