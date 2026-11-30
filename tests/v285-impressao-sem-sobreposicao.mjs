/* V285 — Regressão: impressão em PDF sem texto por cima de texto. No Dashboard, a tabela "Análise de IBS/CBS —
   NCM e NBS" (colunas de largura fixa) saía com o texto de uma coluna sobre a vizinha. Ao imprimir, as tabelas
   de colunas fixas e as que não comportam o próprio conteúdo passam a quebrar o texto dentro da célula. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import assert from 'node:assert/strict';import {JSDOM} from 'jsdom';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const m285=fs.readFileSync(path.join(root,'src/js/modulos/148-v285-impressao-sem-sobreposicao.js'),'utf8');
let ok=0;const teste=async(n,f)=>{await f();ok++;console.log('OK V285: '+n)};

const linhas=n=>Array.from({length:n},(_,i)=>'<tr><td>'+i+'</td><td>texto</td></tr>').join('');
const tab=(id,extra,n=3)=>'<table id="'+id+'" '+(extra||'')+'><thead><tr><th>A</th><th>B</th></tr></thead><tbody>'+linhas(n)+'</tbody></table>';
const dom=new JSDOM('<html><head></head><body><main class="wrap">'+
  '<section class="panel active" id="dashboard">'+
    '<div class="dashboard-card" id="qFixa">'+tab('tFixa','class="dash-detail-table v46-nw" style="table-layout:fixed"')+'</div>'+
    '<div class="dashboard-card" id="qVaza">'+tab('tVaza','class="v46-nw"')+'</div>'+
    '<div class="dashboard-card" id="qBoa">'+tab('tBoa','class="v46-nw"')+'</div>'+
    '<div class="dashboard-card" id="qLarga">'+tab('tLarga','style="table-layout:fixed"')+'</div>'+
    '<div class="dashboard-card" id="qEnorme">'+tab('tEnorme','style="table-layout:fixed"')+'</div>'+
    '<div class="card" id="qLegenda">'+tab('tLegenda','class="v283-t" style="table-layout:fixed"')+'</div>'+
    '<div class="card" id="qFora"><table id="tFora" style="table-layout:fixed"><tbody><tr><td>'+tab('tDentro','style="table-layout:fixed"')+'</td></tr></tbody></table></div>'+
    '<details id="grupo">'+tab('tRecolhida','style="table-layout:fixed"')+'</details>'+
    '<div class="card" id="qSemTabela"><p>texto</p></div>'+
  '</section>'+
  '<section class="panel" id="ibscbs" hidden>'+tab('tOculta','style="table-layout:fixed"')+'</section>'+
  '</main></body></html>',{runScripts:'dangerously',url:'https://teste.invalid/',pretendToBeVisual:true}),w=dom.window,d=w.document,$=id=>d.getElementById(id);
/* medidas simuladas: largura da célula, largura de que o conteúdo precisa, altura dos quadros e largura mínima das tabelas */
const larguraCelula=120,precisa=new Map(),alturas=new Map([['qFixa',1800],['qVaza',300],['qBoa',200],['qLarga',300],['qEnorme',300],['qLegenda',400],['qFora',300],['qSemTabela',5000]]);
const minima=new Map([['tFixa',900],['tVaza',700],['tBoa',600],['tLarga',1880],['tEnorme',9400],['tFora',500]]);
const P=w.HTMLElement.prototype;
P.getBoundingClientRect=function(){
  if(this.tagName==='TD'||this.tagName==='TH')return {left:0,top:0,width:larguraCelula,height:20,right:larguraCelula,bottom:20};
  const h=alturas.get(this.id)||40;return {left:0,top:0,width:940,height:h,right:940,bottom:h}};
w.Range.prototype.getBoundingClientRect=function(){const c=this.commonAncestorContainer,wd=precisa.get(c)||80;return {left:0,top:0,width:wd,height:14,right:wd,bottom:14}};
Object.defineProperty(P,'offsetParent',{get(){for(let e=this;e&&e.nodeType===1;e=e.parentElement)if(e.hidden)return null;return this.parentElement},configurable:true});
Object.defineProperty(P,'scrollWidth',{get(){return this.tagName==='TABLE'?(minima.get(this.id)||400):larguraCelula},configurable:true});
Object.defineProperty(P,'clientWidth',{get(){return larguraCelula},configurable:true});
/* a tabela tVaza tem uma célula cujo texto precisa de 300 px e a célula tem 120 px */
precisa.set($('tVaza').tBodies[0].rows[1].cells[1],300);
w.eval(m285);const A=w.classificadorV285,css=d.getElementById('v285-impressao-style').textContent;
const imprimir=()=>w.dispatchEvent(new w.Event('beforeprint')),terminar=()=>w.dispatchEvent(new w.Event('afterprint'));
const quebra=id=>$(id).classList.contains('v285-quebra');

await teste('o módulo carrega e não muda nada enquanto a tela não é impressa',()=>{
  assert.equal(w.V285_CARREGADO,true);assert.equal(d.querySelectorAll('.v285-quebra,.v285-continua').length,0);assert.equal(A.marcadas().length,0)});
await teste('a conferência reconhece a célula que não comporta o próprio conteúdo',()=>{
  assert.equal(A.naoCabe($('tVaza').tBodies[0].rows[1].cells[1]),true);assert.equal(A.naoCabe($('tBoa').tBodies[0].rows[1].cells[1]),false);
  assert.equal(A.celulasQueVazam($('tVaza')),1);assert.equal(A.celulasQueVazam($('tBoa')),0)});
await teste('tabela de colunas fixas (Análise de IBS/CBS — NCM e NBS): passa a quebrar o texto dentro da célula',()=>{
  assert.equal(A.colunasFixas($('tFixa')),true);imprimir();
  assert.equal(quebra('tFixa'),true);assert.equal($('tFixa').classList.contains('v46-nw'),false,'sai a regra de texto em uma linha só')});
await teste('tabela comum com célula que não comporta o conteúdo: também passa a quebrar o texto',()=>{
  assert.equal(quebra('tVaza'),true);assert.equal($('tVaza').classList.contains('v46-nw'),false)});
await teste('tabela comum que comporta o conteúdo: fica como a preparação da impressão deixou',()=>{
  assert.equal(quebra('tBoa'),false);assert.equal($('tBoa').classList.contains('v46-nw'),true);assert.equal($('tBoa').style.zoom||'','')});
await teste('ficam de fora: legenda das situações, tabela dentro de célula, grupo recolhido e telas fechadas',()=>{
  for(const id of ['tLegenda','tDentro','tRecolhida','tOculta'])assert.equal(quebra(id),false,id);
  assert.equal(quebra('tFora'),true,'a tabela de fora é tratada; a de dentro acompanha')});
await teste('tabela que cabe na folha com o texto quebrado não é reduzida; a que não cabe é reduzida na proporção',()=>{
  assert.equal($('tFixa').style.zoom||'','');
  assert.equal($('tLarga').style.zoom,'0.500','1880 px para 940 px da folha');
  assert.equal($('tEnorme').style.zoom,'0.300','a redução tem piso de 30%');
  assert.equal($('tFixa').style.getPropertyValue('width'),'','a largura usada na medição não fica na tabela')});
await teste('quadro mais alto que a folha, com tabela, continua na página seguinte em vez de pular a página inteira',()=>{
  assert.equal($('qFixa').classList.contains('v285-continua'),true);
  for(const id of ['qVaza','qBoa','qLarga'])assert.equal($(id).classList.contains('v285-continua'),false,id);
  assert.equal($('qSemTabela').classList.contains('v285-continua'),false,'quadro sem tabela não é partido');
  assert.match(css,/@media print\{html body \.v285-continua:not\(#_#_#_\)\{break-inside:auto!important;page-break-inside:auto!important\}\}/)});
await teste('regras da folha: coluna ajustada ao conteúdo e texto quebrado em palavras inteiras, sem corte',()=>{
  assert.ok(css.includes('html body table.v285-quebra{table-layout:auto!important}'));
  const r=css.match(/html body table\.v285-quebra th,html body table\.v285-quebra td\{([^}]*)\}/)[1];
  for(const p of ['white-space:normal!important','overflow-wrap:break-word!important','word-break:normal!important','overflow:visible!important','text-overflow:clip!important','max-width:none!important','min-width:0!important'])assert.ok(r.includes(p),p);
  assert.ok(!/font-size/.test(css),'o tamanho da letra da impressão não é alterado')});
await teste('terminada a impressão, a tela volta ao que era',()=>{
  terminar();assert.equal(d.querySelectorAll('.v285-quebra,.v285-continua').length,0);assert.equal(A.marcadas().length,0);assert.equal(A.continuas().length,0);
  for(const id of ['tFixa','tLarga','tEnorme'])assert.equal($(id).style.zoom||'','',id)});
await teste('folhas montadas à parte (Excel/PDF das telas e Apuração da CBS) não são tocadas',()=>{
  d.body.dataset.v278Folha='itens';imprimir();assert.equal(d.querySelectorAll('.v285-quebra').length,0);delete d.body.dataset.v278Folha;
  d.body.dataset.v271Folha='1';imprimir();assert.equal(d.querySelectorAll('.v285-quebra').length,0);delete d.body.dataset.v271Folha;
  imprimir();assert.ok(d.querySelectorAll('.v285-quebra').length>0);terminar()});
await teste('imprimir duas vezes seguidas dá o mesmo resultado',()=>{
  imprimir();const a=[...d.querySelectorAll('.v285-quebra')].map(t=>t.id+t.style.zoom).join();imprimir();
  assert.equal([...d.querySelectorAll('.v285-quebra')].map(t=>t.id+t.style.zoom).join(),a);terminar();
  imprimir();assert.equal([...d.querySelectorAll('.v285-quebra')].map(t=>t.id+t.style.zoom).join(),a);terminar()});
await teste('tabela muito longa: só as primeiras linhas são conferidas, para a impressão não demorar',()=>{
  assert.equal(A.LINHAS_CONFERIDAS,400);const t=d.createElement('table');t.innerHTML='<tbody>'+linhas(600)+'</tbody>';
  precisa.set(t.rows[500].cells[1],900);assert.equal(A.celulasQueVazam(t),0,'a linha 500 não é medida');
  precisa.set(t.rows[10].cells[1],900);assert.equal(A.celulasQueVazam(t),1)});
await teste('o módulo entra no arquivo publicado depois da preparação da impressão',()=>{
  const man=JSON.parse(fs.readFileSync(path.join(root,'src/manifest.json'),'utf8'));
  const lista=(Array.isArray(man)?man:Object.values(man).find(Array.isArray)).map(p=>path.basename(p));
  const i=n=>lista.indexOf(n);
  assert.ok(i('12-v46-impressao-pdf-todas-linhas.js')<i('148-v285-impressao-sem-sobreposicao.js'));
  assert.ok(i('144-v278-excel-pdf-todas-as-telas.js')<i('148-v285-impressao-sem-sobreposicao.js'));
  assert.ok(i('148-v285-impressao-sem-sobreposicao.js')<i('99-fechamento.js'));
  const dist=fs.readFileSync(path.join(root,'dist','index.html'),'utf8');
  assert.match(dist,/<title>Auditoria Reforma Tributária — V\d+<\/title>/);assert.ok(dist.includes('V285_CARREGADO'));assert.ok(dist.includes('v285-quebra'))});
w.close();

/* No navegador de verdade, com o estilo real do sistema: a tabela do Dashboard, preparada para impressão como a
   V46 prepara, tem texto passando da célula; depois da conferência, nenhuma célula passa e a tabela cabe na folha. */
const navegador=[process.env.NAVEGADOR,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(c=>c&&fs.existsSync(c));
if(!navegador)console.log('AVISO V285: Chrome ou Edge não encontrado neste computador; o teste no navegador de verdade não foi executado.');
else await teste('no navegador de verdade: antes há texto passando da célula; depois, nenhum, e a tabela cabe na folha',async()=>{
  const {default:puppeteer}=await import('puppeteer-core');const os=await import('node:os');
  const estilo=fs.readFileSync(path.join(root,'src/css/estilo.css'),'utf8');
  const cab=['Documento','Código do item/serviço','Descrição','NCM / NBS','CST informado','CST sugerido','cClassTrib informado','cClassTrib sugerido','Anexo / enquadramento','Resultado'];
  const linha=i=>'<tr><td>'+(23255+i)+'</td><td>SL5302-05(A+B)</td><td>TOP LAK PU INCOLOR - SL5001-60 Lote: 48881 EMBALAGEM 18 LITROS</td><td><b>NCM</b><br>38140090</td><td>Não informado</td><td>200 / 515</td><td>Não informado</td><td>200038 / 515001</td><td>— (sem Anexo específico identificado; presume-se CST 000, salvo imunidade/não incidência)</td><td class="v161-status ok">VALIDADO — NCM localizada na TIPI embarcada</td></tr>';
  const html='<!doctype html><html><head><meta charset="utf-8"><style>'+estilo+'</style><style>.v161-scroll{overflow:auto}.v161-scroll table{min-width:1350px}.v161-status{font-weight:800}</style></head><body><main class="wrap"><section class="panel active" id="dashboard"><div class="dashboard-v6"><section class="dashboard-card" id="v161-ibs-dashboard"><h3>Análise de IBS/CBS — NCM e NBS</h3><div class="v161-scroll"><table class="dash-detail-table" id="t"><thead><tr>'+cab.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+Array.from({length:60},(_,i)=>linha(i)).join('')+'</tbody></table></div></section></div></section></main><script>'+m285.replace(/<\/script/g,'<\\/script')+'</script></body></html>';
  const b=await puppeteer.launch({executablePath:navegador,headless:true,userDataDir:fs.mkdtempSync(path.join(os.tmpdir(),'v285t-')),args:['--no-sandbox','--disable-gpu']});
  try{
    const p=await b.newPage();await p.setViewport({width:1047,height:740});await p.setContent(html,{waitUntil:'load'});await p.emulateMediaType('print');
    /* como a V46 prepara a tela: modo de impressão e cada célula em uma linha só */
    const r=await p.evaluate(()=>{
      const t=document.getElementById('t'),A=window.classificadorV285;
      document.body.classList.add('v46-imp');t.classList.add('v46-nw');
      const antes=A.celulasQueVazam(t);
      window.dispatchEvent(new Event('beforeprint'));
      const q=t.parentElement.getBoundingClientRect(),g=t.getBoundingClientRect();
      const res={antes,depois:A.celulasQueVazam(t),quebra:t.classList.contains('v285-quebra'),layout:getComputedStyle(t).tableLayout,passaDoQuadro:Math.round(g.right-q.right),continua:document.getElementById('v161-ibs-dashboard').classList.contains('v285-continua'),letra:getComputedStyle(t.tBodies[0].rows[0].cells[2]).fontSize};
      window.dispatchEvent(new Event('afterprint'));
      res.desfeito=!t.classList.contains('v285-quebra')&&!document.querySelector('.v285-continua');
      return res;
    });
    assert.ok(r.antes>50,'a preparação antiga deixa texto passando da célula (medido: '+r.antes+')');
    assert.equal(r.depois,0,'depois da conferência nenhuma célula tem texto passando');
    assert.equal(r.quebra,true);assert.equal(r.layout,'auto');assert.ok(r.passaDoQuadro<=1,'a tabela cabe na largura da folha');
    assert.equal(r.continua,true);assert.equal(r.letra,'7px','a letra continua no tamanho da impressão');assert.equal(r.desfeito,true);
  }finally{await b.close()}
});
console.log(`${ok} testes V285 OK`);process.exit(0);
