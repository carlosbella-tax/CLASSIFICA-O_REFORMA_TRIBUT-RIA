/* V285 — Impressão em PDF sem texto por cima de texto.
   No Dashboard, a tabela "Análise de IBS/CBS — NCM e NBS" saía com o texto de uma coluna impresso sobre a
   coluna vizinha e com a última coluna cortada na borda da folha. Causa: a tabela tem colunas de largura
   fixa (dez colunas iguais) e a preparação da impressão (V46) põe cada célula em uma linha só para medir
   quanto reduzir. Com largura fixa a coluna não cresce, a medida não acusa nada e o texto vaza da célula.
   Aqui, ao imprimir, depois da preparação que já existia:
   1. toda tabela de colunas fixas da tela aberta passa a distribuir a largura das colunas pelo conteúdo e a
      quebrar o texto dentro da célula, em palavras inteiras, com a letra no tamanho normal da impressão;
   2. as demais tabelas são conferidas: se alguma célula não comporta o próprio conteúdo, a tabela recebe o
      mesmo tratamento;
   3. se, mesmo quebrando o texto, a tabela não couber na largura da folha, ela é reduzida na proporção
      necessária, como a preparação já faz com as outras.
   4. o quadro que tem uma tabela mais alta que a folha deixa de ser empurrado inteiro para a página seguinte
      (isso deixava o resto da página anterior em branco): a tabela começa logo abaixo do quadro anterior e
      continua nas páginas seguintes, com o cabeçalho repetido e sem partir linha ao meio.
   Só muda a apresentação da folha impressa. A tela, o Excel e os valores não são alterados. A legenda das
   situações (V283) já quebra o texto dentro das colunas e fica como está. */
(function(){
  if (window.V285_CARREGADO) return;
  const LARGURA_PAGINA=940;                       /* a mesma largura útil usada pela preparação da impressão (V46/V47) */
  const ALTURA_PAGINA=640;                        /* altura útil de uma folha A4 deitada, na mesma escala, com folga */
  const LINHAS_CONFERIDAS=400;                    /* as primeiras linhas bastam para saber se a tabela comporta o conteúdo */
  const Q='html body table.v285-quebra';
  const st=document.createElement('style');st.id='v285-impressao-style';st.textContent=
    Q+'{table-layout:auto!important}'+
    Q+' th,'+Q+' td{white-space:normal!important;overflow-wrap:break-word!important;word-break:normal!important;text-overflow:clip!important;overflow:visible!important;max-width:none!important;min-width:0!important;width:auto!important}'+
    Q+' th *,'+Q+' td *{white-space:normal!important;overflow-wrap:break-word!important;word-break:normal!important}'+
    '@media print{html body .v285-continua:not(#_#_#_){break-inside:auto!important;page-break-inside:auto!important}}';
  document.head.appendChild(st);

  const visivel=e=>{
    if(!e||e.offsetParent===null)return false;
    for(let c=e.parentElement;c&&c.nodeType===1;c=c.parentElement)if(c.tagName==='DETAILS'&&!c.open)return false;
    return true;
  };
  /* a célula comporta o próprio conteúdo? compara a largura de que o conteúdo precisa com a largura da célula */
  function naoCabe(c){
    const g=c.getBoundingClientRect();if(!(g.width>0))return false;
    if(c.scrollWidth>c.clientWidth+1)return true;
    let r=null;try{const rg=document.createRange();rg.selectNodeContents(c);r=rg.getBoundingClientRect()}catch(e){}
    return !!(r&&r.width>0&&(r.right>g.right+1.5||r.left<g.left-1.5));
  }
  const celulasQueVazam=t=>{let n=0,i=0;for(const tr of t.rows){if(i++>=LINHAS_CONFERIDAS)break;for(const c of tr.cells)if(naoCabe(c))n++}return n};
  const colunasFixas=t=>getComputedStyle(t).tableLayout==='fixed';
  /* tabelas da tela aberta; a tabela dentro de uma célula acompanha a tabela de fora */
  function tabelas(){
    const p=document.querySelector('.panel.active');
    return p?[...p.querySelectorAll('table')].filter(t=>!t.classList.contains('v283-t')&&!t.parentElement.closest('td,th')&&visivel(t)):[];
  }
  const marcadas=new Set(),continuas=new Set();
  /* quadros da tela aberta que não cabem em uma folha */
  function quadrosLongos(){
    const p=document.querySelector('.panel.active');
    return p?[...p.querySelectorAll('.dashboard-card,.card')].filter(q=>visivel(q)&&q.querySelector('table')&&q.getBoundingClientRect().height>ALTURA_PAGINA):[];
  }
  function quebrar(t){
    t.classList.remove('v46-nw','v46-mw');t.classList.add('v285-quebra');t.style.zoom='';marcadas.add(t);
    /* cabe na folha com o texto quebrado? mede a largura mínima da tabela na largura útil da folha */
    const antes=t.style.getPropertyValue('width'),prio=t.style.getPropertyPriority('width');
    t.style.setProperty('width',LARGURA_PAGINA+'px','important');
    const w=t.scrollWidth;
    if(antes)t.style.setProperty('width',antes,prio);else t.style.removeProperty('width');
    if(w>LARGURA_PAGINA+1)t.style.zoom=Math.max(0.3,LARGURA_PAGINA/w).toFixed(3);
  }
  /* chamada depois da preparação da impressão: devolve quantas tabelas passaram a quebrar o texto */
  function conferir(){
    let n=0;
    for(const t of tabelas()){
      if(t.classList.contains('v285-quebra'))continue;
      if(colunasFixas(t)||celulasQueVazam(t)){quebrar(t);n++}
    }
    for(const q of quadrosLongos()){q.classList.add('v285-continua');continuas.add(q)}
    return n;
  }
  function desfazer(){
    for(const t of marcadas){t.classList.remove('v285-quebra');t.style.zoom=''}marcadas.clear();
    for(const q of continuas)q.classList.remove('v285-continua');continuas.clear();
  }
  /* registrado depois da preparação (V46/V49/V278): roda com a tela já no modo de impressão.
     As folhas montadas à parte (V271 e V278) têm tabelas próprias, que já quebram o texto. */
  window.addEventListener('beforeprint',()=>{const b=document.body.dataset;if(!('v278Folha' in b)&&!('v271Folha' in b))conferir()});
  window.addEventListener('afterprint',desfazer);
  window.classificadorV285={conferir,desfazer,quebrar,naoCabe,celulasQueVazam,colunasFixas,tabelas,quadrosLongos,marcadas:()=>[...marcadas],continuas:()=>[...continuas],LARGURA_PAGINA,ALTURA_PAGINA,LINHAS_CONFERIDAS};
  window.V285_CARREGADO=true;
})();
