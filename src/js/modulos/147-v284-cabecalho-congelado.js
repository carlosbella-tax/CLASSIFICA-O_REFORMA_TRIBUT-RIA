/* V284 — Cabeçalho das colunas congelado em todas as tabelas quando a tela é rolada.
   As tabelas que têm quadro próprio de rolagem (NF-e, Base de IBS/CBS, Cálculo por item...) já prendem o
   cabeçalho no topo do quadro. As demais rolam junto com a página e o cabeçalho sumia: o quadro que dá a
   rolagem horizontal impede o "sticky" de enxergar a janela. Aqui, quando o cabeçalho de uma tabela passa
   para baixo da barra do título e ainda há linhas dela na tela, uma faixa fixa logo abaixo da barra repete
   esse cabeçalho, coluna por coluna, na mesma largura e acompanhando a rolagem horizontal. A faixa sai junto
   com o fim da tabela. Ela é só uma repetição visual: o clique nela é repassado ao cabeçalho
   original, nenhum dado é alterado e ela não entra na impressão nem nas exportações (não é uma tabela).
   Também traz o estilo da faixa do título do Dashboard e da explicação do quadro 2 (V183). */
(function(){
  if (window.V284_CARREGADO) return;
  const FORA='#v278-folha,#v271-folha,#v123-sidebar,.v284-fixo';
  const COPIAR=['color','fontFamily','fontSize','fontWeight','fontStyle','letterSpacing','textTransform','textAlign','lineHeight','whiteSpace','wordBreak','overflowWrap','paddingTop','paddingRight','paddingBottom','paddingLeft','cursor'];
  const st=document.createElement('style');st.id='v284-cabecalho-style';
  st.textContent=[
    /* acima dos cabeçalhos das tabelas (até 60) e abaixo da barra do título (70) e do menu (71) */
    '.v284-fixo{position:fixed;z-index:65;overflow:hidden;display:none;box-shadow:0 3px 5px -2px #0000004d;border-bottom:1px solid #8D8D8D;box-sizing:content-box}',
    '.v284-fixo.v284-on{display:block}',
    '.v284-faixa{position:absolute;top:0;left:0}',
    '.v284-cel{position:absolute;box-sizing:border-box;overflow:hidden;display:flex;flex-direction:column;justify-content:center;border:0 solid transparent}',
    '.v284-cel>div{min-width:0}',
    /* Dashboard: título e resumo da carga em branco sobre faixa azul; subtítulos do quadro 2 legíveis */
    '#v183-dashboard#v183-dashboard .v284-cab{margin:-2px 0 14px;padding:14px 18px;background:#0F2A4A!important;border-left:4px solid #F26B21}',
    '#v183-dashboard#v183-dashboard .v284-cab h3,#v183-dashboard#v183-dashboard .v284-cab p{color:#fff!important;margin:0}',
    '#v183-dashboard#v183-dashboard .v284-cab h3{font-size:19px;line-height:1.25}',
    '#v183-dashboard#v183-dashboard .v284-cab p{margin-top:5px!important;font-size:13.5px;line-height:1.4}',
    /* títulos dos quadros 1 e 2 no mesmo padrão: branco sobre azul */
    '#v183-dashboard#v183-dashboard .v183-bloco>h4{margin:0 0 10px;padding:8px 12px;background:#0F2A4A!important;color:#fff!important}',
    '#v183-dashboard#v183-dashboard h5{color:#0F2A4A!important}',
    '#v183-dashboard .v284-oque{margin:8px 0 4px;padding:10px 14px;background:#F4F7FB;border-left:3px solid #2456C8}',
    '#v183-dashboard .v284-oque p{margin:0 0 5px;font-size:12.5px;line-height:1.5}#v183-dashboard .v284-oque p:last-child{margin-bottom:0}',
    '@media print{.v284-fixo{display:none!important}#v183-dashboard .v284-cab,#v183-dashboard .v183-bloco>h4{-webkit-print-color-adjust:exact;print-color-adjust:exact}'+
    /* no papel o título continua maior que o resumo da carga */
    '#v183-dashboard#v183-dashboard .v284-cab{padding:9px 14px;margin-bottom:10px}#v183-dashboard#v183-dashboard .v284-cab h3{font-size:15px!important;font-weight:700!important}#v183-dashboard#v183-dashboard .v284-cab p{font-size:10.5px!important;font-weight:400!important}}'
  ].join('');
  document.head.appendChild(st);

  /* onde a faixa fica (px a partir do topo da janela), ou null quando ela não deve aparecer.
     topoCabecalho: onde o cabeçalho da tabela está agora; baseRegiao: onde terminam as linhas visíveis.
     A faixa fica no limite enquanto houver linhas abaixo dela; no fim da tabela sobe junto com a última
     linha, que passa por baixo dela como as demais, e some quando a tabela termina */
  function alvo(topoCabecalho,baseRegiao,alturaCabecalho,limite){
    if(!(topoCabecalho<limite-0.5))return null;
    const topo=Math.min(limite,baseRegiao-alturaCabecalho);
    return topo+alturaCabecalho>limite+2?Math.round(topo):null;
  }
  /* limite: base da barra do título, que é fixa no topo; sem ela, o topo da janela */
  function limite(){
    const b=document.getElementById('v123-topbar');if(!b)return 0;
    const q=b.getBoundingClientRect();
    return q.height>0&&q.bottom>0&&q.top<=1?Math.round(q.bottom):0;
  }
  const transparente=c=>!c||c==='transparent'||/^rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*0\s*\)$/.test(c);
  function fundo(e){
    for(;e&&e.nodeType===1;e=e.parentElement){const c=getComputedStyle(e).backgroundColor;if(!transparente(c))return c}
    return '#fff';
  }
  /* a tabela está mesmo na tela? Fora ficam a tela que não está aberta e o grupo recolhido (<details> fechado),
     que o navegador continua medindo como se estivesse aberto */
  function naTela(t){
    if(!t.isConnected||t.offsetParent===null)return false;
    for(let d=t.parentElement&&t.parentElement.closest('details');d;d=d.parentElement&&d.parentElement.closest('details'))if(!d.open)return false;
    return typeof t.checkVisibility==='function'?t.checkVisibility():true;
  }
  let lista=[],pausado=false,pedido=false;
  /* tabelas visíveis, com cabeçalho e linhas, fora das folhas de impressão. Ficam de fora a tabela dentro de
     outra tabela (detalhe do item) e o cabeçalho com campo de digitação (não dá para repetir um campo) */
  function levantar(){
    const novas=[];
    for(const t of document.querySelectorAll('table')){
      const h=t.tHead;
      if(!h||!h.rows.length||!h.rows[0].cells.length||!t.tBodies.length||!naTela(t)||t.closest(FORA)||(t.parentElement&&t.parentElement.closest('table'))||h.querySelector('input,select,textarea'))continue;
      const quadros=[],cortes=[];
      for(let c=t.parentElement;c&&c!==document.body&&c!==document.documentElement;c=c.parentElement){
        const s=getComputedStyle(c);
        if(s.overflowY==='auto'||s.overflowY==='scroll')quadros.push(c);
        if(s.overflowX&&s.overflowX!=='visible')cortes.push(c);
      }
      const antes=lista.find(x=>x.t===t);
      novas.push(antes?Object.assign(antes,{quadros,cortes}):{t,quadros,cortes,fixo:null,celulas:[],alt:0,assin:'',on:false});
    }
    for(const x of lista)if(!novas.includes(x))descartar(x);
    lista=novas;
  }
  function descartar(x){if(x.fixo){x.fixo.remove();x.fixo=null}x.on=false;x.celulas=[]}
  function esconder(x){if(x.on){x.on=false;if(x.fixo)x.fixo.classList.remove('v284-on')}}
  /* muda quando o cabeçalho muda de texto (ordenação, por exemplo) ou as colunas mudam de largura */
  function assinatura(t){
    /* V288 — o texto inteiro, não só o tamanho: "Diferença 2029" e "Diferença 2030" têm o mesmo tamanho e a mesma largura */
    let s=t.tHead.textContent+'|';
    for(const r of t.tHead.rows)for(const c of r.cells)s+=c.offsetWidth+',';
    return s;
  }
  /* repete o cabeçalho na faixa: uma caixa por célula, na posição, largura, cores e letra da célula original */
  function montar(x){
    const t=x.t,h=t.tHead,gt=t.getBoundingClientRect(),junto=getComputedStyle(t).borderCollapse==='collapse';
    if(!x.fixo){
      const fx=document.createElement('div');fx.className='v284-fixo';fx.setAttribute('aria-hidden','true');
      fx.appendChild(document.createElement('div')).className='v284-faixa';
      fx.addEventListener('click',e=>encaminhar(x,e));
      document.body.appendChild(fx);x.fixo=fx;
    }
    const faixa=x.fixo.firstChild,linhas=[...h.rows],alturas=linhas.map(r=>r.offsetHeight),partes=[];
    let y=0;
    linhas.forEach((r,i)=>{
      for(const c of r.cells){
        const g=c.getBoundingClientRect(),cs=getComputedStyle(c);
        let alt=0;for(let k=i;k<Math.min(alturas.length,i+(c.rowSpan||1));k++)alt+=alturas[k];
        const esq=g.left-gt.left,estilo={};
        for(const p of COPIAR)estilo[p]=cs[p];
        partes.push({c,esq,topo:y,larg:g.width,alt,estilo,fundo:fundo(c),va:cs.verticalAlign,
          /* bordas unidas: cada caixa desenha a da direita e a de baixo; a da esquerda só na primeira coluna e a de cima só na primeira linha */
          bordas:[junto&&i>0?0:parseFloat(cs.borderTopWidth)||0,parseFloat(cs.borderRightWidth)||0,parseFloat(cs.borderBottomWidth)||0,junto&&esq>1?0:parseFloat(cs.borderLeftWidth)||0],
          cores:[cs.borderTopColor,cs.borderRightColor,cs.borderBottomColor,cs.borderLeftColor]});
      }
      y+=alturas[i];
    });
    /* leituras feitas; agora as escritas */
    faixa.textContent='';x.celulas=[];
    for(const q of partes){
      const d=document.createElement('div'),m=document.createElement('div');d.className='v284-cel';
      Object.assign(d.style,q.estilo);
      d.style.left=q.esq+'px';d.style.top=q.topo+'px';d.style.width=q.larg+'px';d.style.height=q.alt+'px';d.style.backgroundColor=q.fundo;
      d.style.justifyContent=q.va==='top'||q.va==='baseline'?'flex-start':q.va==='bottom'?'flex-end':'center';
      d.style.borderWidth=q.bordas.map(v=>v+'px').join(' ');d.style.borderColor=q.cores.join(' ');
      if(q.c.title)d.title=q.c.title;
      m.innerHTML=q.c.innerHTML;
      for(const e of m.querySelectorAll('[id],[name],[for]')){e.removeAttribute('id');e.removeAttribute('name');e.removeAttribute('for')}
      d.appendChild(m);faixa.appendChild(d);x.celulas.push([d,q.c]);
    }
    x.alt=y;faixa.style.width=gt.width+'px';faixa.style.height=y+'px';x.fixo.style.height=y+'px';
    x.assin=assinatura(t);
  }
  /* o clique na faixa vale como clique no cabeçalho original (ordenar, abrir filtro) */
  function encaminhar(x,e){
    const d=e.target.closest('.v284-cel'),par=d&&x.celulas.find(p=>p[0]===d);
    if(!par||!par[1].isConnected)return;
    let destino=par[1];
    if(e.target!==d&&e.target!==d.firstChild){
      const i=[...d.firstChild.querySelectorAll('*')].indexOf(e.target),orig=par[1].querySelectorAll('*');
      if(i>=0&&orig[i])destino=orig[i];
    }
    e.preventDefault();e.stopPropagation();
    destino.click();
    setTimeout(refazer,60);
  }
  /* leitura: onde a faixa desta tabela deve ficar agora, ou null */
  function medir(x,lim){
    const t=x.t;
    if(!t.tHead||!t.tHead.rows.length||!t.tHead.rows[0].cells.length||!naTela(t))return null;
    const g=t.getBoundingClientRect();
    if(!(g.height>0)||g.bottom<=lim||g.top>=lim)return null;
    const topoCab=t.tHead.rows[0].cells[0].getBoundingClientRect().top;
    let base=g.bottom,esq=Math.max(0,g.left),dir=Math.min(window.innerWidth,g.right);
    /* tabela com quadro próprio de rolagem: o cabeçalho já fica preso no topo do quadro; a faixa só entra se
       a página rolar e esse topo passar para baixo da barra do título, e vai até o fim do quadro */
    const q=x.quadros.find(q=>q.scrollHeight>q.clientHeight+1);
    if(q){const gq=q.getBoundingClientRect();base=Math.min(base,gq.top+q.clientTop+q.clientHeight)}
    for(const c of x.cortes){const gc=c.getBoundingClientRect(),e=gc.left+c.clientLeft;esq=Math.max(esq,e);dir=Math.min(dir,e+c.clientWidth)}
    if(!(dir-esq>20))return null;
    const topo=alvo(topoCab,base,x.alt||t.tHead.offsetHeight,lim);
    return topo===null?null:{topo,esq,larg:dir-esq,desl:g.left-esq};
  }
  function atualizar(){
    if(pausado){lista.forEach(esconder);return}
    const lim=limite(),medidas=lista.map(x=>medir(x,lim));
    lista.forEach((x,i)=>{
      let m=medidas[i];
      if(!m){esconder(x);return}
      if(!x.on||!x.fixo){montar(x);m=medir(x,lim);if(!m){esconder(x);return}}
      const s=x.fixo.style;
      s.top=m.topo+'px';s.left=m.esq+'px';s.width=m.larg+'px';
      x.fixo.firstChild.style.transform='translateX('+m.desl+'px)';
      if(!x.on){x.on=true;x.fixo.classList.add('v284-on')}
    });
  }
  /* refaz a lista de tabelas e, nas faixas à mostra, o conteúdo que tiver mudado */
  function refazer(){
    levantar();
    for(const x of lista)if(x.on&&x.fixo&&x.t.isConnected&&x.assin!==assinatura(x.t))montar(x);
    atualizar();
  }
  const quadro=window.requestAnimationFrame?f=>window.requestAnimationFrame(f):f=>setTimeout(f,16);
  const agendar=()=>{if(pedido)return;pedido=true;quadro(()=>{pedido=false;atualizar()})};
  window.addEventListener('scroll',agendar,{passive:true});
  /* a rolagem dos quadros de tabela (vertical e horizontal) não sobe até o documento: é ouvida na fase de captura */
  document.addEventListener('scroll',agendar,true);
  window.addEventListener('resize',()=>{lista.forEach(esconder);agendar()});
  /* troca de tela, filtros e paginação mudam as tabelas que estão na tela */
  document.addEventListener('click',()=>setTimeout(refazer,120),true);
  /* abrir ou recolher um grupo (<details>) mostra ou esconde tabelas */
  document.addEventListener('toggle',()=>setTimeout(refazer,0),true);
  setInterval(refazer,500);
  window.addEventListener('beforeprint',()=>{pausado=true;lista.forEach(esconder)});
  window.addEventListener('afterprint',()=>{pausado=false;refazer()});
  refazer();
  window.classificadorV284={alvo,limite,naTela,atualizar:refazer,faixas:()=>lista.filter(x=>x.on).map(x=>x.fixo),tabelas:()=>lista.map(x=>x.t)};
  window.V284_CARREGADO=true;
})();
