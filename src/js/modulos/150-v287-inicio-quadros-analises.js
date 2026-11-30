/* V287 — Primeira tela com os quadros das análises.
   As oito análises (Base de IBS/CBS, Cálculo 2026 a 2033 por item, Análise por NCM, Apuração assistida da CBS,
   Fornecedores e clientes, Validação de atividades por CNAE, Enquadramento recomendado e Dashboard) saem do menu
   lateral e passam a ser quadros na tela Carregar XML/PDF, cada um com o nome e o indicador principal; o clique
   no quadro abre a tela completa de sempre. O botão Início, na barra do título (fixa no topo), volta aos quadros
   de qualquer tela.
   Só muda o caminho até as telas: os itens do menu continuam existindo, escondidos, e é neles que o quadro
   clica — título, bloqueio de visitante, impressão e Excel ficam como estavam. Os indicadores são lidos das
   mesmas funções das telas (V260, V277, V256/V264); nada é gravado nos documentos nem nos campos. */
(function(){
  if (window.V287_CARREGADO) return;
  const side=document.getElementById('v123-sidebar'),painel=document.getElementById('load'),barra=document.getElementById('v123-topbar');
  if(!side||!painel||!barra)return;
  const $id=i=>document.getElementById(i);
  const S=()=>(typeof state!=='undefined'&&state)||{};
  const QUADROS=[
    ['ibs','Base de IBS/CBS'],['calculoitem','Cálculo 2026 a 2033 por item'],['ncmanalise','Análise por NCM — Reforma Tributária'],
    ['apuracaocbs','Apuração assistida da CBS'],['fornecedores','Fornecedores e clientes'],['cnae','Validação de atividades por CNAE'],
    ['enquadramento','Enquadramento recomendado'],['dashboard','Dashboard da análise fiscal']];
  const CHAVES=QUADROS.map(q=>q[0]);
  /* acima deste número de itens, a projeção e a apuração não são calculadas na primeira tela (levariam segundos
     com a tela parada); o quadro avisa e o valor aparece ao abrir a tela */
  const LIMITE=3000;
  const ROTULO_INICIO='Início · Carregar XML/PDF',SEM_CARGA='Carregue os documentos',PROCESSANDO='Processando os documentos';
  const CASA='M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10';

  const st=document.createElement('style');st.id='v287-style';st.textContent=`
html body #v123-sidebar .v287-fora{display:none!important}
#v287-quadros{margin:0 0 18px}
#v287-quadros .v287-cab{display:flex;align-items:baseline;gap:6px 14px;flex-wrap:wrap;margin:0;padding:10px 16px;background:#0F2A4A;border-left:4px solid #F26B21;-webkit-print-color-adjust:exact;print-color-adjust:exact}
html body #load #v287-quadros .v287-cab h3{margin:0;font-size:16px;line-height:1.25;color:#fff!important}
html body #load #v287-quadros .v287-cab p{margin:0;font-size:12.5px;line-height:1.35;color:#D5E1EE!important}
#v287-quadros .v287-grade{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:10px}
html body #load #v287-quadros .v287-q{-webkit-appearance:none;appearance:none;display:flex;flex-direction:column;align-items:flex-start;gap:3px;width:100%;min-width:0;min-height:112px;height:auto;margin:0;padding:11px 13px 10px;text-align:left;font:inherit;letter-spacing:0;text-transform:none;white-space:normal;cursor:pointer;background:#fff!important;color:#142536!important;border:1px solid #DCE3EE!important;border-top:3px solid #0F2A4A!important;border-radius:0!important;box-shadow:none;transition:box-shadow .12s,border-color .12s}
html body #load #v287-quadros .v287-q:hover,html body #load #v287-quadros .v287-q:focus-visible{border-top-color:#F26B21!important;box-shadow:0 2px 10px rgba(15,42,74,.18)}
html body #load #v287-quadros .v287-q:focus-visible{outline:2px solid #2456C8;outline-offset:2px}
#v287-quadros .v287-n{display:flex;align-items:flex-start;gap:7px;font-weight:700;font-size:13px;line-height:1.25;color:#0F2A4A}
#v287-quadros .v287-n .v260-ico{margin:0;width:16px;height:16px;flex:none}
#v287-quadros .v287-v{display:block;margin-top:4px;font-size:19px;font-weight:700;line-height:1.2;color:#142536;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
#v287-quadros .v287-d{display:block;font-size:11.5px;line-height:1.35;color:#5B6B7C}
#v287-quadros .v287-a{margin-top:auto;padding-top:6px;font-size:11.5px;font-weight:700;color:#C2410C}
html body #load #v287-quadros .v287-q.alerta{border-top-color:#D97706!important}
html body #load #v287-quadros.v287-vazio .v287-q{border-top-color:#A9B9C8!important}
#v287-quadros.v287-vazio .v287-n{color:#5B6B7C}#v287-quadros.v287-vazio .v287-v{color:#8A9BAC}
html body #load #v287-quadros .v287-q.v287-travado{filter:grayscale(1);opacity:.55;cursor:not-allowed}
/* com os quadros no alto, o quadro de carga continua com a faixa laranja que tinha por ser o primeiro da tela */
#load>#v287-quadros+.card{border-top:4px solid #f26a21}
/* nas telas próprias do SPED Fiscal e da EFD Contribuições aparece só a carga da escrituração */
#load[data-v263-modo="spedfiscal"] #v287-quadros,#load[data-v263-modo="efdcontrib"] #v287-quadros{display:none!important}
html body #v123-topbar #v287-inicio{flex:none;margin-left:auto;display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 13px;border:1px solid #F26B21!important;border-radius:0!important;background:#F26B21!important;color:#fff!important;font:700 13px system-ui,-apple-system,"Segoe UI",sans-serif;white-space:nowrap;cursor:pointer}
html body #v123-topbar #v287-inicio svg{width:15px;height:15px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
html body #v123-topbar #v287-inicio:hover{background:#D9590F!important;border-color:#D9590F!important}
html body #v123-topbar #v287-inicio:focus-visible{outline:2px solid #2456C8;outline-offset:2px}
html body #v123-topbar #v287-inicio.v287-aqui{background:transparent!important;border-color:#B8CAD8!important;color:#5B6B7C!important;cursor:default}
html body #v123-topbar #v287-inicio.v287-travado{filter:grayscale(1);opacity:.6;cursor:not-allowed}
/* na Consulta, as pesquisas já ocupam a direita da barra: o botão vem logo depois delas */
html body.v219-modo-consulta #v123-topbar #v287-inicio{margin-left:0}
/* o título cede espaço ao botão em vez de empurrá-lo para fora da barra */
html body:not(.v219-modo-consulta) #v123-topbar .v123-page-title{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
@media(max-width:900px){#v287-quadros .v287-grade{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:520px){#v287-quadros .v287-grade{grid-template-columns:1fr}html body #v123-topbar #v287-inicio span{display:none}html body #v123-topbar #v287-inicio{padding:0 10px}}
@media print{#v287-quadros,#v287-inicio{display:none!important}}`;
  document.head.appendChild(st);

  /* ---------- menu lateral: as análises saem; "Carregar XML/PDF" vira o Início, no alto ---------- */
  const link=k=>side.querySelector('.v123-link[data-v123-key="'+k+'"]');
  function menu(){
    for(const k of CHAVES){const l=link(k);if(l&&!l.classList.contains('v287-fora'))l.classList.add('v287-fora')}
    /* título de grupo que ficou sem nenhum item visível (Análise e Painéis) sai junto */
    for(const t of side.querySelectorAll('.v123-side-section')){
      const itens=[];for(let e=t.nextElementSibling;e&&!e.classList.contains('v123-side-section');e=e.nextElementSibling)if(e.classList.contains('v123-link'))itens.push(e);
      const some=itens.length>0&&itens.every(e=>e.classList.contains('v287-fora'));
      if(t.classList.contains('v287-fora')!==some)t.classList.toggle('v287-fora',some);
    }
    const ini=link('documentos');if(!ini)return;
    const primeiro=side.querySelector('.v123-side-section');
    if(primeiro&&ini.nextElementSibling!==primeiro&&!ini.dataset.v287)side.insertBefore(ini,primeiro);
    ini.dataset.v287='1';
    const txt=ini.querySelector(':scope > .v260-txt');
    if(txt){if(txt.textContent!==ROTULO_INICIO)txt.textContent=ROTULO_INICIO}
    else for(const n of ini.childNodes)if(n.nodeType===3&&n.textContent.trim()&&n.textContent!==ROTULO_INICIO){n.textContent=ROTULO_INICIO;break}
    const p=ini.querySelector(':scope > .v260-ico path');if(p&&p.getAttribute('d')!==CASA)p.setAttribute('d',CASA);
  }

  /* ---------- quadros ---------- */
  const sec=document.createElement('section');sec.id='v287-quadros';sec.className='v287-vazio';sec.setAttribute('aria-label','Análises');
  sec.innerHTML='<div class="v287-cab"><h3>Análises</h3><p>Clique em um quadro para abrir a tela completa. O botão Início, na barra do título, volta para cá.</p></div><div class="v287-grade">'
    +QUADROS.map(q=>'<button type="button" class="v287-q" data-v287-abrir="'+q[0]+'"><span class="v287-n"><span></span></span><b class="v287-v">—</b><small class="v287-d">'+SEM_CARGA+'</small><span class="v287-a" aria-hidden="true">Abrir ›</span></button>').join('')+'</div>';
  QUADROS.forEach((q,i)=>{sec.querySelectorAll('.v287-n > span')[i].textContent=q[1]});
  const quadro=k=>sec.querySelector('[data-v287-abrir="'+k+'"]');
  /* os quadros ficam sempre no alto da primeira tela, antes do quadro de carga: assim não mudam de lugar quando
     o processamento termina e aparecem sem rolar a tela (o quadro de carga, sozinho, ocupa a altura da janela) */
  painel.insertBefore(sec,painel.firstChild);
  function abrir(k){
    const l=link(k);if(!l)return false;
    l.click();estado();
    setTimeout(()=>{try{window.scrollTo(0,0)}catch(e){}estado()},40);
    return true;
  }
  sec.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-v287-abrir]');if(b)abrir(b.dataset.v287Abrir)});

  /* ---------- botão Início ---------- */
  const ini=document.createElement('button');ini.type='button';ini.id='v287-inicio';
  ini.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+CASA+'"/></svg><span>Início</span>';
  barra.appendChild(ini);
  const emCasa=()=>painel.classList.contains('active')&&(painel.dataset.v263Modo||'xml')==='xml'&&!document.body.classList.contains('v219-modo-consulta');
  /* o botão nunca fica travado de verdade: já no Início, o clique só leva ao alto da tela (assim, mesmo que a
     marcação "você está aqui" atrase, sempre dá para voltar). Vale a marcação da última leitura junto com a tela
     de agora: vindo do SPED Fiscal ou da EFD Contribuições, a tela de carga já voltou ao modo XML quando o clique
     chega aqui (V261), mas o título e o item do menu ainda são os da escrituração */
  function inicio(){
    if(ini.classList.contains('v287-aqui')&&emCasa()){try{window.scrollTo(0,0)}catch(e){}estado();return true}
    const l=link('documentos');if(!l)return false;
    l.click();
    if(!l.classList.contains('v229-locked')&&window.classificadorV261&&window.classificadorV261.modo)window.classificadorV261.modo('xml');
    estado();
    setTimeout(()=>{try{window.scrollTo(0,0)}catch(e){}tick()},40);
    return true;
  }
  ini.addEventListener('click',inicio);
  function estado(){
    const casa=emCasa(),l=link('documentos'),travado=!!(l&&l.classList.contains('v229-locked'));
    if(ini.classList.contains('v287-aqui')!==casa){ini.classList.toggle('v287-aqui',casa);ini.setAttribute('aria-disabled',String(casa))}
    ini.classList.toggle('v287-travado',travado&&!casa);
    const t=casa?'Você está no Início':travado?'Acesso completo após entrar com cadastro':'Voltar ao Início: carga de documentos e quadros das análises';
    if(ini.title!==t){ini.title=t;ini.setAttribute('aria-label',casa?'Início (tela atual)':'Início')}
    /* o título encurtado pela largura da barra continua legível ao passar o mouse */
    const tt=$id('v123-title');if(tt&&tt.title!==tt.textContent)tt.title=tt.textContent;
    for(const k of CHAVES){
      const q=quadro(k),m=link(k),tr=!!(m&&m.classList.contains('v229-locked'));
      if(q.classList.contains('v287-travado')!==tr){q.classList.toggle('v287-travado',tr);q.title=tr?'Acesso completo após entrar com cadastro':''}
      const ico=m&&m.querySelector(':scope > .v260-ico'),n=q.querySelector('.v287-n');
      if(ico&&!n.querySelector('.v260-ico'))n.insertBefore(ico.cloneNode(true),n.firstChild);
    }
    return casa;
  }

  /* ---------- indicadores ---------- */
  const inteiro=v=>new Intl.NumberFormat('pt-BR').format(Number(v)||0);
  const real=v=>'R$ '+new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(v)||0);
  const plural=(n,um,varios)=>inteiro(n)+' '+(Number(n)===1?um:varios);
  /* mesma leitura do campo de CNAEs feita pela validação (V156): um por linha, vírgula ou ponto e vírgula */
  const cnaes=()=>new Set(String(($id('cnaesEmpresa')||{}).value||'').split(/[;,\n]+/).map(v=>v.replace(/\D/g,'')).filter(Boolean)).size;
  function leves(itens,docs){
    const V=window.classificadorV260,I=V&&V.indicadores?V.indicadores(itens):{itens:itens.length,valor:null,emitentes:null,ncms:null,revisao:0},n=cnaes();
    const ou=(v,f)=>v===null||v===undefined?'—':f(v);
    return {
      ibs:{v:plural(I.itens,'item','itens'),d:ou(I.valor,x=>real(x)+' em valor dos itens')},
      ncmanalise:{v:ou(I.ncms,x=>inteiro(x)+' NCM'),d:I.revisao?inteiro(I.revisao)+' em revisão (Motor × Classificador divergem)':'0 em revisão',tom:I.revisao?'alerta':''},
      fornecedores:{v:ou(I.emitentes,x=>plural(x,'emitente','emitentes')),d:'CNPJ/CPF distintos'},
      cnae:{v:inteiro(n)+' CNAE',d:n?(n===1?'informado para validar':'informados para validar'):'nenhum CNAE informado no quadro de carga',tom:n?'':'alerta'},
      enquadramento:{v:plural(I.itens,'item','itens'),d:'validação de CST e cClassTrib'},
      dashboard:{v:plural(docs.length,'documento','documentos'),d:plural(I.itens,'item consolidado','itens consolidados')}
    };
  }
  /* IBS + CBS de 2033: o mesmo total do indicador da tela Cálculo 2026 a 2033 por item, sem filtros */
  function projecao(itens){
    const V=window.classificadorV277;if(!V||!V.projetar||!V.totalizar)return null;
    const T=V.totalizar(V.projetar(itens));
    if(!T.itens)return {v:'—',d:'nenhum item entrou no cálculo; veja o motivo na tela'};
    return {v:real(T.anos[7].ibscbs),d:'IBS + CBS estimados em 2033'};
  }
  /* valor apurado de todos os períodos: o mesmo do quadro Apuração da tela Apuração assistida da CBS */
  function apuracao(itens){
    const A=window.classificadorV256,Q=window.classificadorV264;if(!A||!A.previa||!Q||!Q.apurar)return null;
    const ap=A.previa(itens);
    if(!ap.periodos.length)return {v:'—',d:'nenhum documento com operação e data de emissão identificadas'};
    const a=Q.apurar(ap,null,'');
    return {v:real(Math.abs(a.valor)),d:'apuração prévia (débitos − créditos) · '+a.resultado+((a.debitosEstimados||a.creditosEstimados)?' · inclui estimativa':'')};
  }
  const PESADOS={calculoitem:[projecao,'a projeção é calculada ao abrir a tela'],apuracaocbs:[apuracao,'a apuração é calculada ao abrir a tela']};
  function pesado(k,itens){
    if(itens.length>LIMITE)return {v:plural(itens.length,'item','itens'),d:'carga grande: '+PESADOS[k][1]};
    let r=null;try{r=PESADOS[k][0](itens)}catch(e){r=null}
    return r||{v:'—',d:'abra a tela para ver o valor'};
  }
  function indicadores(itens,docs){
    itens=itens||[];docs=docs||[];
    const r=leves(itens,docs);for(const k in PESADOS)r[k]=pesado(k,itens);
    return r;
  }
  function escrever(k,x){
    const q=quadro(k);if(!q||!x)return;
    const v=q.querySelector('.v287-v'),d=q.querySelector('.v287-d');
    if(v.textContent!==x.v)v.textContent=x.v;if(d.textContent!==x.d)d.textContent=x.d;
    if(q.classList.contains('alerta')!==(x.tom==='alerta'))q.classList.toggle('alerta',x.tom==='alerta');
    const rot=QUADROS[CHAVES.indexOf(k)][1]+': '+x.v+', '+x.d+'. Abrir.';if(q.getAttribute('aria-label')!==rot)q.setAttribute('aria-label',rot);
  }
  const todos=(v,d)=>{for(const k of CHAVES)escrever(k,{v,d})};

  let bruta='',dados='',chegada='',estavaEmCasa=false,chegou=false,ficha=0,contagem=null,contagemDe='';
  const crono=()=>{try{return localStorage.getItem('classificador.v168.cronograma')||''}catch(e){return ''}};
  /* forcar: calcula tudo na hora, sem esperar a carga assentar (usado pelos testes e ao pedir atualização) */
  function tick(forcar){
    menu();
    const casa=estado(),s=S(),itens=s.items||[],docs=s.docs||[];
    const rodando=typeof V14!=='undefined'&&!!(V14&&V14.rodando);
    const agora=[itens.length,docs.length,s.runId].join('|'),firme=forcar===true||(agora===bruta&&!rodando);bruta=agora;
    if(!casa){estavaEmCasa=false;return null}
    if(!estavaEmCasa){estavaEmCasa=true;chegou=true}
    if(!itens.length||!firme){
      ficha++;dados='';
      sec.classList.add('v287-vazio');
      todos('—',itens.length||rodando?PROCESSANDO:SEM_CARGA);
      return null;
    }
    sec.classList.remove('v287-vazio');
    const ass=[agora,($id('regimeEmpresa')||{}).value||'',String(($id('cnpjEmpresa')||{}).value||'').replace(/\D/g,''),crono()].join('|');
    const mudou=ass!==dados,refazer=forcar===true||mudou||chegou;chegou=false;
    /* contagens (itens, valor, emitentes, NCM): refeitas quando a carga muda ou a cada volta ao Início; o quadro
       do CNAE é lido a cada vez, porque o campo de CNAEs muda sem nova carga */
    if(refazer||!contagem||contagemDe!==agora){contagem=leves(itens,docs);contagemDe=agora}
    else contagem.cnae=leves([],[]).cnae;
    for(const k in contagem)escrever(k,contagem[k]);
    if(!refazer)return contagem;
    dados=ass;const minha=++ficha;
    if(forcar===true){const r=Object.assign({},contagem);for(const k in PESADOS){r[k]=pesado(k,itens);escrever(k,r[k])}return r}
    /* projeção e apuração: um quadro por vez, cada um em sua vez na fila do navegador, para a tela não parar.
       Carga nova mostra "calculando"; na volta ao Início com a mesma carga, o número anterior fica até o novo sair */
    const fila=Object.keys(PESADOS);if(mudou)for(const k of fila)escrever(k,{v:'…',d:'calculando'});
    const proximo=()=>{
      if(minha!==ficha)return;
      if(!emCasa()){dados='';return}
      const k=fila.shift();if(!k)return;
      escrever(k,pesado(k,itens));setTimeout(proximo,30);
    };
    setTimeout(proximo,30);
    return contagem;
  }
  tick();
  /* a marcação do botão e dos quadros acompanha o clique na hora; os números são lidos logo depois */
  document.addEventListener('click',()=>{estado();setTimeout(tick,90)});
  setInterval(tick,1500);
  window.classificadorV287={abrir,inicio,emCasa,indicadores,atualizar:()=>tick(true),quadros:()=>CHAVES.map(k=>{const q=quadro(k);return {chave:k,nome:q.querySelector('.v287-n > span').textContent,valor:q.querySelector('.v287-v').textContent,dica:q.querySelector('.v287-d').textContent}}),CHAVES,LIMITE,ROTULO_INICIO,SEM_CARGA};
  window.V287_CARREGADO=true;
})();
