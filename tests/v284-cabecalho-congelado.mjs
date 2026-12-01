/* V284 — Regressão: cabeçalho das colunas congelado em todas as tabelas quando a tela é rolada (faixa fixa
   abaixo da barra do título, que repete o cabeçalho), e Dashboard com o título e o resumo da carga em branco
   sobre faixa azul e a explicação do quadro 2. Enquadramento recomendado consolidado. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import assert from 'node:assert/strict';import {JSDOM} from 'jsdom';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const ler=n=>fs.readFileSync(path.join(root,'src/js/modulos',n),'utf8');
const m284=ler('147-v284-cabecalho-congelado.js'),m183=ler('106-v183-resumos-acoes-dashboard.js');
let ok=0;const teste=(n,f)=>{f();ok++;console.log('OK V284: '+n)};

/* página de teste: barra do título até 88 px; a tabela A começa em 300 px da página, com cabeçalho de duas
   linhas (como ENTRADAS/SAÍDAS do Dashboard) e 20 linhas de 30 px */
const corpo=n=>Array.from({length:n},(_,i)=>'<tr><td>'+i+'</td><td>x</td><td>y</td><td>z</td></tr>').join('');
const dom=new JSDOM('<html><head></head><body><div id="v123-topbar"></div><div id="v123-sidebar"><table id="tMenu"><thead><tr><th>m</th></tr></thead><tbody><tr><td>1</td></tr></tbody></table></div>'+
  '<section class="panel active" id="pA"><div class="rolaX" id="qA" style="overflow-x:auto;overflow-y:auto"><table id="tA"><thead><tr><th colspan="2">ENTRADAS</th><th colspan="2">SAÍDAS</th></tr><tr><th>CFOP</th><th title="Base de cálculo">Base <b id="seta">▾</b></th><th>CFOP</th><th>Base</th></tr></thead><tbody>'+corpo(20)+'</tbody></table></div>'+
  '<details id="grupo"><summary>Grupo</summary><table id="tDet"><thead><tr><th>Fornecedor</th></tr></thead><tbody>'+corpo(20)+'</tbody></table></details>'+
  '<table id="tCampo"><thead><tr><th><input id="filtro"></th></tr></thead><tbody>'+corpo(20)+'</tbody></table>'+
  '<table id="tFora"><thead><tr><th>Item</th></tr></thead><tbody><tr><td><table id="tDentro"><thead><tr><th>Ano</th></tr></thead><tbody><tr><td>1</td></tr></tbody></table></td></tr></tbody></table></section>'+
  '<section class="panel" id="pB" hidden><table id="tB"><thead><tr><th>Oculta</th></tr></thead><tbody>'+corpo(20)+'</tbody></table></section>'+
  '<div id="v278-folha"><table id="tFolha"><thead><tr><th>Impressão</th></tr></thead><tbody>'+corpo(20)+'</tbody></table></div></body></html>',{runScripts:'dangerously',url:'https://teste.invalid/',pretendToBeVisual:true}),w=dom.window,d=w.document;
w.rol=0;w.rolX=0;
Object.defineProperty(w,'innerWidth',{value:1500,configurable:true});Object.defineProperty(w,'innerHeight',{value:900,configurable:true});
/* medidas: [esquerda, topo na página, largura, altura]; o topo acompanha a rolagem da página e a esquerda, a rolagem horizontal do quadro */
const G=new Map(),fixos=new Set();
const pos=(e,l,t,wd,h)=>G.set(e,[l,t,wd,h]);
const P=w.HTMLElement.prototype;
P.getBoundingClientRect=function(){
  if(this.classList&&this.classList.contains('v284-fixo')){const s=this.style;const l=parseFloat(s.left)||0,t=parseFloat(s.top)||0,wd=parseFloat(s.width)||0,h=parseFloat(s.height)||0;return {left:l,top:t,width:wd,height:h,right:l+wd,bottom:t+h}}
  const g=G.get(this);if(!g)return {left:0,top:0,width:0,height:0,right:0,bottom:0};
  const fixo=fixos.has(this),l=g[0]-(fixo||this.id==='qA'?0:w.rolX),t=g[1]-(fixo?0:w.rol);return {left:l,top:t,width:g[2],height:g[3],right:l+g[2],bottom:t+g[3]}};
Object.defineProperty(P,'offsetHeight',{get(){const g=G.get(this);return g?g[3]:0},configurable:true});
Object.defineProperty(P,'offsetWidth',{get(){const g=G.get(this);return g?g[2]:0},configurable:true});
Object.defineProperty(P,'offsetParent',{get(){for(let e=this;e&&e.nodeType===1;e=e.parentElement)if(e.hidden)return null;return this.parentElement},configurable:true});
const barra=d.getElementById('v123-topbar');pos(barra,255,0,1245,88);fixos.add(barra);
/* tabela de 4 colunas a partir de x=300: 100, 200, 150 e 150 px; cabeçalho de `nc` linhas de 34 px */
function medirTabela(t,topo,esq=300){
  const L=[100,200,150,150],nc=t.tHead.rows.length,cab=34*nc,nl=t.tBodies[0].rows.length;
  pos(t,esq,topo,600,cab+nl*30);pos(t.tHead,esq,topo,600,cab);
  [...t.tHead.rows].forEach((r,i)=>{pos(r,esq,topo+34*i,600,34);let x=esq,k=0;for(const c of r.cells){let wd=0;for(let j=0;j<(c.colSpan||1);j++)wd+=L[k++]||150;pos(c,x,topo+34*i,wd,34);x+=wd}});
  [...t.tBodies[0].rows].forEach((r,i)=>pos(r,esq,topo+cab+30*i,600,30));
}
const tA=d.getElementById('tA'),qA=d.getElementById('qA');medirTabela(tA,300);
pos(qA,300,300,500,68+600);Object.defineProperty(qA,'clientWidth',{value:500,configurable:true});
for(const [id,topo] of [['tDet',2000],['tCampo',3000],['tB',300],['tFolha',300],['tMenu',300],['tFora',4000],['tDentro',4040]])medirTabela(d.getElementById(id),topo);
w.eval(m284);
const V=w.classificadorV284,faixas=()=>[...d.querySelectorAll('.v284-fixo.v284-on')],rolar=y=>{w.rol=y;V.atualizar()};
const norm=s=>s.replace(/\s+/g,' ').trim();

teste('cálculo: sem faixa enquanto o cabeçalho está à vista; no limite durante a tabela; sobe e some no fim',()=>{
  assert.equal(V.alvo(300,1000,68,88),null,'cabeçalho abaixo da barra do título: a faixa não aparece');
  assert.equal(V.alvo(88,1000,68,88),null,'cabeçalho encostado na barra: ainda é o da própria tabela');
  assert.equal(V.alvo(80,1000,68,88),88);assert.equal(V.alvo(-5000,1000,68,88),88);
  assert.equal(V.alvo(-5000,130,68,88),62,'no fim da tabela a faixa sobe junto com ela');
  assert.equal(V.alvo(-5000,90,68,88),null,'a tabela terminou: a faixa some');
  assert.equal(V.alvo(-5000,60,68,88),null);
  assert.equal(V.limite(),88,'limite é a base da barra do título');
});
teste('página no topo: nenhuma faixa; a tabela entra na lista e as que não estão na tela ficam de fora',()=>{
  rolar(0);assert.equal(faixas().length,0);
  const ids=V.tabelas().map(t=>t.id);
  assert.ok(ids.includes('tA'));
  assert.ok(!ids.includes('tB'),'tela que não está aberta');assert.ok(!ids.includes('tFolha'),'folha de impressão');assert.ok(!ids.includes('tMenu'),'menu lateral');
  assert.ok(!ids.includes('tDet'),'grupo recolhido');assert.ok(!ids.includes('tCampo'),'cabeçalho com campo de digitação');
  assert.ok(ids.includes('tFora'));assert.ok(!ids.includes('tDentro'),'tabela dentro de outra tabela');
});
teste('tela rolada: a faixa aparece logo abaixo da barra do título e repete as duas linhas do cabeçalho',()=>{
  rolar(400);const f=faixas();assert.equal(f.length,1);
  const g=f[0].getBoundingClientRect();assert.equal(g.top,88);assert.equal(g.height,68,'altura das duas linhas');
  const cels=[...f[0].querySelectorAll('.v284-cel')],orig=[...tA.tHead.rows].flatMap(r=>[...r.cells]);
  assert.equal(cels.length,6);
  assert.deepEqual(cels.map(c=>norm(c.textContent)),orig.map(c=>norm(c.textContent)));
  assert.deepEqual(cels.map(c=>norm(c.textContent)),['ENTRADAS','SAÍDAS','CFOP','Base ▾','CFOP','Base']);
});
teste('colunas alinhadas: cada caixa na posição e na largura da coluna original, a segunda linha abaixo da primeira',()=>{
  const cels=[...faixas()[0].querySelectorAll('.v284-cel')].map(c=>[parseFloat(c.style.left),parseFloat(c.style.top),parseFloat(c.style.width),parseFloat(c.style.height)]);
  assert.deepEqual(cels,[[0,0,300,34],[300,0,300,34],[0,34,100,34],[100,34,200,34],[300,34,150,34],[450,34,150,34]]);
  assert.equal(faixas()[0].firstChild.style.width,'600px');
});
teste('rolagem horizontal: a faixa fica dentro do quadro e desloca as colunas junto com a tabela',()=>{
  const f=faixas()[0];assert.equal(f.style.left,'300px');assert.equal(f.style.width,'500px','largura do quadro, não da tabela');
  assert.equal(f.firstChild.style.transform,'translateX(0px)');
  w.rolX=120;V.atualizar();assert.equal(f.firstChild.style.transform,'translateX(-120px)');
  w.rolX=0;V.atualizar();assert.equal(f.firstChild.style.transform,'translateX(0px)');
});
teste('continua no lugar enquanto houver linhas; no fim sobe com a tabela e some quando ela termina',()=>{
  for(const y of [300,600,800])  {rolar(y);assert.equal(faixas()[0].getBoundingClientRect().top,88,'rolagem '+y)}
  rolar(850);assert.equal(faixas()[0].getBoundingClientRect().top,50,'a tabela termina em 118: a faixa sobe');
  rolar(890);assert.equal(faixas().length,0);rolar(1200);assert.equal(faixas().length,0);
  rolar(100);assert.equal(faixas().length,0,'de volta: o cabeçalho da própria tabela está à vista');
  rolar(400);assert.equal(faixas().length,1);
});
teste('o clique na faixa vale como clique no cabeçalho original (ordenar, filtrar)',()=>{
  const cliques=[];[...tA.tHead.rows[1].cells].forEach((c,i)=>c.addEventListener('click',e=>cliques.push(i+':'+(e.target.id||e.target.tagName))));
  const cels=[...faixas()[0].querySelectorAll('.v284-cel')];
  cels[2].dispatchEvent(new w.MouseEvent('click',{bubbles:true}));assert.deepEqual(cliques,['0:TH']);
  cels[3].querySelector('b').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));assert.deepEqual(cliques,['0:TH','1:seta'],'clique num elemento dentro da célula vai para o mesmo elemento do original');
});
teste('a faixa é só uma repetição: não é tabela, não repete ids e não fica com os leitores de tela',()=>{
  const f=faixas()[0];
  assert.equal(f.querySelectorAll('table,thead,th,td').length,0,'não entra nas exportações que leem as tabelas da tela');
  assert.equal(f.querySelectorAll('[id]').length,0);assert.equal(d.querySelectorAll('#seta').length,1);
  assert.equal(f.getAttribute('aria-hidden'),'true');
  assert.equal(f.querySelectorAll('.v284-cel')[3].title,'Base de cálculo','a dica da coluna vem junto');
});
teste('o cabeçalho mudou (ordenação): a faixa é refeita com o texto novo',()=>{
  tA.tHead.rows[1].cells[1].firstChild.textContent='Base de cálculo ';V.atualizar();
  assert.equal(norm(faixas()[0].querySelectorAll('.v284-cel')[3].textContent),'Base de cálculo ▾');
});
teste('V288 — o cabeçalho mudou para um texto do mesmo tamanho (troca do ano da análise): a faixa também é refeita',()=>{
  const c=tA.tHead.rows[1].cells[2],antes=c.textContent;
  c.textContent='Ano 2029';V.atualizar();assert.equal(norm(faixas()[0].querySelectorAll('.v284-cel')[4].textContent),'Ano 2029');
  c.textContent='Ano 2030';V.atualizar();assert.equal(norm(faixas()[0].querySelectorAll('.v284-cel')[4].textContent),'Ano 2030','mesmo tamanho e mesma largura: a faixa não pode ficar com o ano anterior');
  c.textContent=antes;V.atualizar();assert.equal(norm(faixas()[0].querySelectorAll('.v284-cel')[4].textContent),norm(antes));
});
teste('grupo recolhido não ganha faixa; aberto, ganha; tela fechada perde a faixa',()=>{
  const tDet=d.getElementById('tDet'),grupo=d.getElementById('grupo');
  rolar(2100);assert.equal(faixas().length,0,'tabela dentro de <details> fechado');assert.equal(V.naTela(tDet),false);
  grupo.open=true;V.atualizar();assert.equal(V.naTela(tDet),true);assert.equal(faixas().length,1);assert.equal(norm(faixas()[0].textContent),'Fornecedor');
  grupo.open=false;V.atualizar();assert.equal(faixas().length,0);
  rolar(400);assert.equal(faixas().length,1);
  d.getElementById('pA').hidden=true;V.atualizar();assert.equal(faixas().length,0,'a tela foi trocada');
  d.getElementById('pA').hidden=false;V.atualizar();assert.equal(faixas().length,1);
});
teste('impressão: a faixa some antes de imprimir, não aparece no papel e volta depois',()=>{
  w.dispatchEvent(new w.Event('beforeprint'));assert.equal(faixas().length,0);
  V.atualizar();assert.equal(faixas().length,0,'nada reaparece durante a impressão');
  w.dispatchEvent(new w.Event('afterprint'));assert.equal(faixas().length,1);
  const css=d.getElementById('v284-cabecalho-style').textContent;
  assert.match(css,/@media print\{\.v284-fixo\{display:none!important\}/);
  assert.match(css,/\.v284-fixo\{position:fixed;z-index:65;/,'acima dos cabeçalhos das tabelas (até 60) e abaixo da barra do título (70)');
});
teste('tabela com quadro próprio de rolagem: a faixa só vai até o fim do quadro',()=>{
  /* o quadro rola por dentro (conteúdo maior que a altura) e a página rolou: o topo do quadro passou a barra */
  Object.defineProperty(qA,'scrollHeight',{value:668,configurable:true});Object.defineProperty(qA,'clientHeight',{value:300,configurable:true});Object.defineProperty(qA,'clientTop',{value:0,configurable:true});
  pos(qA,300,300,500,300);
  rolar(400);assert.equal(faixas()[0].getBoundingClientRect().top,88,'quadro de 300 a 600 na página, visto de -100 a 200');
  rolar(470);assert.equal(faixas()[0].getBoundingClientRect().top,62,'o quadro termina em 130: a faixa sobe com ele');
  rolar(520);assert.equal(faixas().length,0,'o quadro saiu da tela, embora a tabela seja mais comprida');
});

/* Dashboard: quadro V183 montado com uma carga pequena */
const dom2=new JSDOM('<html><head></head><body><section id="dashboard"><div class="dashboard-v6"></div></section><textarea id="cnaesEmpresa">4639-7/01</textarea></body></html>',{runScripts:'dangerously',url:'https://teste.invalid/'}),w2=dom2.window,d2=w2.document;
w2.eval('var state={docs:[{},{}],items:[{ncm:"84713000",descricao_item:"COMPUTADOR"},{ncm:"84713000",descricao_item:"COMPUTADOR B"},{ncm:"22030000",descricao_item:"CERVEJA"},{nbs:"114011100",codigo_servico:"17.01",descricao_servico:"Consultoria"}]};window.renderDashboard=function(){};');
w2.eval(m183);w2.eval(m284);w2.renderDashboard();
const card=d2.getElementById('v183-dashboard'),css2=d2.getElementById('v284-cabecalho-style').textContent;
teste('Dashboard: título e resumo da carga juntos na faixa azul, em branco',()=>{
  const cab=card.querySelector('.v284-cab');assert.ok(cab);assert.equal(card.firstElementChild,cab,'a faixa abre o quadro');
  /* as regras de impressão escondem todo <header>: a faixa não pode ser um, senão o título some do PDF */
  assert.equal(cab.tagName,'DIV');assert.equal(card.querySelectorAll('header,footer').length,0);
  assert.equal(cab.querySelector('h3').textContent,'Dashboard da análise fiscal');
  assert.equal(cab.querySelector('p.v183-resumo').textContent,'2 documento(s) e 4 item(ns) consolidados da carga atual.');
  assert.match(css2,/#v183-dashboard#v183-dashboard \.v284-cab\{[^}]*background:#0F2A4A!important/);
  /* o seletor repete o id para valer sobre a regra do design (V255), que pinta os textos do quadro de azul-escuro */
  assert.match(css2,/#v183-dashboard#v183-dashboard \.v284-cab h3,#v183-dashboard#v183-dashboard \.v284-cab p\{color:#fff!important/);
  assert.match(ler('127-v255-design-institucional.js'),/body\.v255 main #v183-dashboard :is\(p,b,strong/,'a regra que a faixa precisa vencer continua lá');
  assert.match(css2,/print-color-adjust:exact/,'a faixa azul também sai na impressão');
});
teste('Dashboard: quadro 2 explica o que apresenta, para que serve e como ler; subtítulos legíveis',()=>{
  const bloco=[...card.querySelectorAll('.v183-bloco')].find(b=>b.querySelector('h4').textContent.startsWith('2.'));
  assert.equal(bloco.querySelector('h4').textContent,'2. Enquadramento recomendado consolidado');
  const ps=[...bloco.querySelectorAll('.v284-oque p')].map(p=>p.textContent);assert.equal(ps.length,3);
  assert.match(ps[0],/^O que este quadro apresenta: todos os códigos de mercadoria \(NCM\) e de serviço \(NBS\) encontrados nos documentos carregados, com a quantidade de itens de cada código\.$/);
  assert.match(ps[1],/^Para que serve: .*CST e o cClassTrib de IBS\/CBS.*menu Enquadramento recomendado\.$/);
  assert.match(ps[2],/^Como ler: cada NCM aparece uma única vez.*NBS e código de serviço da LC 116\/2003 fica em uma linha separada\./);
  assert.deepEqual([...bloco.querySelectorAll('h5')].map(h=>h.textContent),['NCMs recomendadas para análise','NBS e códigos de serviço recomendados para análise']);
  /* os subtítulos eram brancos sobre o quadro branco (não apareciam) */
  assert.match(css2,/#v183-dashboard#v183-dashboard h5\{color:#0F2A4A!important\}/);
  assert.match(css2,/#v183-dashboard#v183-dashboard \.v183-bloco>h4\{[^}]*background:#0F2A4A!important;color:#fff!important\}/);
});
teste('Dashboard: as tabelas do quadro 2 continuam com os mesmos dados (NCM consolidada, NBS por serviço)',()=>{
  const tabs=[...card.querySelectorAll('.v183-scroll table')];assert.equal(tabs.length,2);
  assert.deepEqual([...tabs[0].tBodies[0].rows].map(r=>[...r.cells].map(c=>c.textContent)),[['2203.00.00','CERVEJA','1'],['8471.30.00','COMPUTADOR','2']]);
  assert.deepEqual([...tabs[1].tBodies[0].rows].map(r=>[...r.cells].map(c=>c.textContent)),[['1.1401.11.00','17.01','Consultoria','1']]);
  assert.deepEqual([...tabs[0].tHead.rows[0].cells].map(c=>c.textContent),['NCM','Descrição','Quantidade de itens']);
});
teste('nada é alterado nos dados; módulo registrado e presente no arquivo gerado',()=>{
  assert.doesNotMatch(m284,/state\.|fetch\(|localStorage|sessionStorage/,'o módulo só lê a tela');
  const man=JSON.parse(fs.readFileSync(path.join(root,'src/manifest.json'),'utf8')),lista=JSON.stringify(man);
  assert.ok(lista.includes('src/js/modulos/147-v284-cabecalho-congelado.js'));
  assert.ok(lista.includes('146-v289-camadas-barra-titulo.js')&&lista.indexOf('146-v289-camadas-barra-titulo.js')<lista.indexOf('147-v284-cabecalho-congelado.js')&&lista.indexOf('147-v284-cabecalho-congelado.js')<lista.indexOf('99-fechamento.js'));
  const dist=fs.readFileSync(path.join(root,'dist','index.html'),'utf8');
  assert.match(dist,/<title>Auditoria Reforma Tributária — V\d+<\/title>/);assert.ok(dist.includes('V284_CARREGADO'));assert.ok(dist.includes('v284-oque'));
});
w.close();w2.close();console.log(`${ok} testes V284 OK`);process.exit(0);
