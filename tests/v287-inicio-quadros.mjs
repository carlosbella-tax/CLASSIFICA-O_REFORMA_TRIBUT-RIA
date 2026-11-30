/* V287 — Primeira tela com os quadros das análises; análises fora do menu lateral; botão Início na barra do título.
   Os indicadores dos quadros têm de ser os mesmos números das telas, e nada dos documentos pode mudar. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import assert from 'node:assert/strict';
import {abrirDiagnostico} from '../tools/navegador.mjs';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const pasta=path.join(root,'tests/fixtures');
const arquivos=fs.readdirSync(pasta).filter(n=>/\.xml$/i.test(n)).sort().map(n=>path.join(pasta,n));
const EMP='SELAK IND. E COM. DE EMULSOES LTDA',CNPJ='56.218.522/0001-19',REG='Lucro Presumido';
const {w}=await abrirDiagnostico(arquivos,{campos:{empresa:EMP,cnpjEmpresa:CNPJ,regimeEmpresa:REG,cnaesEmpresa:'4639-7/01\n6920-6/01'}});
const d=w.document,esperar=ms=>new Promise(r=>setTimeout(r,ms));
w.classificadorAplicarAcessoV229?.('admin');
w.alert=()=>{};w.confirm=()=>true;w.scrollTo=()=>{};
let ok=0;const teste=async(nome,fn)=>{await fn();ok++;console.log('OK V287: '+nome)};
const V=w.classificadorV287,S=w.eval('state');
const puro=x=>JSON.parse(JSON.stringify(x));
const side=d.getElementById('v123-sidebar'),sec=()=>d.getElementById('v287-quadros'),ini=()=>d.getElementById('v287-inicio');
const link=k=>side.querySelector('.v123-link[data-v123-key="'+k+'"]');
const quadro=k=>d.querySelector('#v287-quadros [data-v287-abrir="'+k+'"]');
const visivel=e=>{for(let x=e;x&&x.nodeType===1;x=x.parentElement)if(w.getComputedStyle(x).display==='none')return false;return true};
const ativa=()=>(d.querySelector('main.wrap > .panel.active')||{}).id;
const num=v=>new Intl.NumberFormat('pt-BR').format(v);
const real=v=>'R$ '+new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}).format(v);
const ANALISES=[['ibs','Base de IBS/CBS','ibscbs'],['calculoitem','Cálculo 2026 a 2033 por item','calculo2033'],['ncmanalise','Análise por NCM — Reforma Tributária','ncm2'],
  ['apuracaocbs','Apuração assistida da CBS','apuracaocbs'],['fornecedores','Fornecedores e clientes','fornecedores'],['cnae','Validação de atividades por CNAE','dashboard'],
  ['enquadramento','Enquadramento recomendado','observacoes'],['dashboard','Dashboard da análise fiscal','dashboard']];
const antes=JSON.stringify(S.items),docsAntes=JSON.stringify(S.docs);
const voltar=async()=>{ini().click();await esperar(120)};
const aqui=()=>ini().classList.contains('v287-aqui');

await teste('módulo carregado; a primeira tela (Carregar XML/PDF) tem um quadro para cada uma das oito análises, na ordem do menu antigo',()=>{
  assert.equal(w.V287_CARREGADO,true);assert.equal(d.querySelectorAll('#v287-quadros').length,1);
  assert.equal(sec().parentElement.id,'load');
  const q=[...sec().querySelectorAll('.v287-q')];
  assert.deepEqual(q.map(x=>x.dataset.v287Abrir),ANALISES.map(a=>a[0]));
  assert.deepEqual(q.map(x=>x.querySelector('.v287-n > span:last-child').textContent),ANALISES.map(a=>a[1]));
  assert.deepEqual(puro(V.CHAVES),ANALISES.map(a=>a[0]))});

await teste('os quadros ficam no alto da primeira tela, antes do quadro de carga, que continua com tudo o que tinha',()=>{
  const f=[...d.getElementById('load').children];
  assert.equal(f[0],sec());assert.ok(f[1].classList.contains('card'));
  assert.ok(f[1].querySelector('#drop'));assert.ok(f[1].querySelector('#cnaesEmpresa'));assert.ok(f[1].querySelector('#process'));
  assert.equal(f[1].querySelector('#v225-carregar-titulo').textContent,'Carregar XML/PDF')});

await teste('as oito análises saem do menu lateral, junto com os títulos de grupo que ficaram vazios; os itens continuam existindo (é neles que o quadro clica)',()=>{
  for(const a of ANALISES){const l=link(a[0]);assert.ok(l,'item do menu preservado: '+a[0]);assert.ok(l.classList.contains('v287-fora'));assert.equal(visivel(l),false,a[0]+' não aparece no menu')}
  const titulos=[...side.querySelectorAll('.v123-side-section')],nome=t=>t.textContent.trim().toLowerCase();
  for(const t of titulos){
    const some=/^(an[áa]lise|pain[ée]is)$/.test(nome(t));
    assert.equal(visivel(t),!some,'título de grupo "'+t.textContent.trim()+'"')}
  assert.ok(titulos.some(t=>/^an[áa]lise$/.test(nome(t))),'o grupo Análise existia');assert.ok(titulos.some(t=>nome(t)==='documentos'))});

await teste('o menu lateral fica com Início, Consulta NCM e NBS, as telas de documentos e o cronograma de alíquotas',()=>{
  const vis=[...side.querySelectorAll('.v123-link')].filter(visivel);
  const chaves=vis.map(x=>x.dataset.v123Key||(x.dataset.v124View?'crono':'')).filter(Boolean);
  assert.deepEqual(chaves,['documentos','consulta','nfe','nfse','cte','spedfiscal','efdcontrib','crono']);
  assert.match(link('documentos').textContent,/^Início · Carregar XML\/PDF/);
  assert.equal(V.ROTULO_INICIO,'Início · Carregar XML/PDF')});

await teste('cada quadro abre a tela completa da análise; a Validação por CNAE abre o painel no modo CNAE e o Dashboard no modo normal',async()=>{
  for(const a of ANALISES){
    quadro(a[0]).click();await esperar(120);
    assert.equal(ativa(),a[2],'quadro '+a[1]+' abre '+a[2]);
    assert.equal(d.getElementById('dashboard').classList.contains('v156-cnae-mode'),a[0]==='cnae','modo CNAE em '+a[0]);
    assert.ok(link(a[0]).classList.contains('active'),'o item (escondido) do menu fica marcado como tela atual: '+a[0]);
    assert.equal(V.emCasa(),false);
    await voltar();assert.equal(ativa(),'load');assert.equal(V.emCasa(),true)}});

await teste('o título de cada tela continua o de antes (o quadro só troca o caminho até ela)',async()=>{
  const titulo=()=>d.getElementById('v123-title').textContent;
  for(const a of ANALISES){
    link(a[0]).click();await esperar(120);const peloMenu=titulo();await voltar();
    quadro(a[0]).click();await esperar(120);assert.equal(titulo(),peloMenu,a[1]);await voltar()}
  assert.equal(V.abrir('ibs'),true);await esperar(120);assert.equal(ativa(),'ibscbs');assert.equal(V.abrir('naoexiste'),false);await voltar()});

await teste('botão Início fica na barra do título (fixa no topo), uma vez só, e aparece em todas as telas',async()=>{
  assert.equal(d.querySelectorAll('#v287-inicio').length,1);
  assert.equal(ini().parentElement.id,'v123-topbar');assert.equal(ini().textContent.trim(),'Início');
  for(const k of ['ibs','dashboard','nfe','consulta','spedfiscal']){
    link(k).click();await esperar(150);assert.ok(visivel(ini()),'Início visível em '+k);assert.equal(aqui(),false,'Início ativo em '+k);await voltar()}});

await teste('Início volta à primeira tela com os quadros, de qualquer tela; nela o botão fica marcado como tela atual ("Você está no Início")',async()=>{
  for(const k of ['calculoitem','apuracaocbs','cnae','nfe','nfse','cte','consulta']){
    link(k).click();await esperar(150);assert.equal(V.emCasa(),false,k);assert.equal(aqui(),false);
    await voltar();
    assert.equal(ativa(),'load','volta de '+k);assert.equal(V.emCasa(),true);assert.ok(visivel(sec()),'quadros visíveis na volta de '+k);
    assert.equal(aqui(),true,'Início marcado como tela atual na volta de '+k);assert.equal(ini().getAttribute('aria-disabled'),'true');assert.equal(ini().title,'Você está no Início');
    assert.equal(ini().disabled,false,'o botão nunca fica travado de verdade');
    assert.ok(link('documentos').classList.contains('active'))}
  /* já no Início, o clique não troca de tela nem desfaz nada */
  ini().click();await esperar(120);assert.equal(ativa(),'load');assert.equal(V.emCasa(),true);assert.equal(V.inicio(),true);
  assert.equal(d.body.classList.contains('v219-modo-consulta'),false,'sai do modo Consulta ao voltar');
  assert.equal(d.getElementById('dashboard').classList.contains('v156-cnae-mode'),false)});

await teste('telas próprias do SPED Fiscal e da EFD Contribuições continuam só com a carga da escrituração: sem os quadros; o Início volta ao XML/PDF',async()=>{
  for(const k of ['spedfiscal','efdcontrib']){
    link(k).click();await esperar(150);
    assert.equal(ativa(),'load');assert.equal(d.getElementById('load').dataset.v263Modo,k);
    assert.equal(visivel(sec()),false,'sem quadros em '+k);assert.equal(V.emCasa(),false);assert.equal(aqui(),false);
    await voltar();
    assert.equal(d.getElementById('load').dataset.v263Modo||'xml','xml');assert.ok(visivel(sec()));assert.equal(V.emCasa(),true);
    assert.ok(link('documentos').classList.contains('active'),'o Início fica marcado no menu na volta de '+k);assert.equal(link(k).classList.contains('active'),false);
    assert.doesNotMatch(d.getElementById('v123-title').textContent,/SPED|EFD/,'o título deixa de ser o da escrituração')}});

await teste('Início clicado logo depois de abrir o SPED Fiscal ou a EFD Contribuições (antes de a tela terminar de abrir) também volta ao XML/PDF',async()=>{
  for(let n=0;n<6;n++)for(const k of ['spedfiscal','efdcontrib']){
    link(k).click();ini().click();await esperar(200);
    assert.equal(d.getElementById('load').dataset.v263Modo||'xml','xml','a tela da escrituração não reabre sozinha: '+k);
    assert.equal(V.emCasa(),true);assert.ok(visivel(sec()));assert.ok(link('documentos').classList.contains('active'));
    assert.doesNotMatch(d.getElementById('v123-title').textContent,/SPED|EFD/)}
  /* e a tela do SPED continua abrindo normalmente */
  link('spedfiscal').click();await esperar(150);assert.equal(d.getElementById('load').dataset.v263Modo,'spedfiscal');assert.match(d.getElementById('v123-title').textContent,/SPED Fiscal/);await voltar()});

await teste('indicadores dos quadros de contagem são os mesmos da faixa de indicadores das telas (V260)',()=>{
  const I=puro(w.classificadorV260.indicadores(S.items)),r=puro(V.atualizar()),q=Object.fromEntries(puro(V.quadros()).map(x=>[x.chave,x]));
  assert.ok(I.itens>0);
  assert.equal(r.ibs.v,num(I.itens)+' itens');assert.equal(r.ibs.d,real(I.valor)+' em valor dos itens');
  assert.equal(r.ncmanalise.v,num(I.ncms)+' NCM');assert.equal(r.ncmanalise.d,I.revisao?num(I.revisao)+' em revisão (Motor × Classificador divergem)':'0 em revisão');
  assert.equal(r.fornecedores.v,num(I.emitentes)+(I.emitentes===1?' emitente':' emitentes'));
  assert.equal(r.enquadramento.v,r.ibs.v);
  assert.equal(r.dashboard.v,num(S.docs.length)+' documentos');assert.equal(r.dashboard.d,num(I.itens)+' itens consolidados');
  for(const k of V.CHAVES){assert.equal(q[k].valor,r[k].v,'quadro '+k+' mostra o valor calculado');assert.equal(q[k].dica,r[k].d)}});

await teste('quadro do Cálculo 2026 a 2033 mostra o IBS + CBS de 2033 — o mesmo total da tela, sem filtros',async()=>{
  const V277=w.classificadorV277,T=puro(V277.totalizar(V277.projetar(S.items))),r=puro(V.atualizar());
  assert.ok(T.itens>0&&T.anos[7].ibscbs>0);
  assert.equal(r.calculoitem.v,real(T.anos[7].ibscbs));assert.equal(r.calculoitem.d,'IBS + CBS estimados em 2033');
  /* confere com o indicador escrito na própria tela */
  quadro('calculoitem').click();await esperar(200);
  const kpi=[...d.querySelectorAll('#v277Kpis .v260-kpi')].find(k=>/IBS \+ CBS em 2033/i.test(k.querySelector('label').textContent));
  assert.ok(kpi);assert.equal(kpi.querySelector('b').textContent,r.calculoitem.v);await voltar()});

await teste('quadro da Apuração assistida da CBS mostra o valor apurado (débitos − créditos) de todos os períodos — o mesmo do quadro Apuração da tela',async()=>{
  const ap=w.classificadorV256.previa(S.items),a=puro(w.classificadorV264.apurar(ap,null,'')),r=puro(V.atualizar());
  assert.ok(ap.periodos.length>0);
  assert.equal(r.apuracaocbs.v,real(Math.abs(a.valor)));
  assert.ok(r.apuracaocbs.d.includes(a.resultado),'diz se é CBS a recolher, saldo credor ou zerado');assert.match(r.apuracaocbs.d,/^apuração prévia/);
  assert.equal(/inclui estimativa/.test(r.apuracaocbs.d),!!(a.debitosEstimados||a.creditosEstimados));
  quadro('apuracaocbs').click();await esperar(250);w.classificadorV264.render();
  assert.equal(d.getElementById('v264Valor').textContent,r.apuracaocbs.v);assert.equal(d.getElementById('v264Resultado').textContent,a.resultado);await voltar()});

await teste('quadro da Validação por CNAE conta os CNAEs informados no quadro de carga e avisa quando não há nenhum',()=>{
  const c=d.getElementById('cnaesEmpresa'),guardado=c.value;
  assert.equal(puro(V.atualizar()).cnae.v,'2 CNAE');assert.equal(quadro('cnae').classList.contains('alerta'),false);
  c.value='4639-7/01';const um=puro(V.atualizar()).cnae;assert.equal(um.v,'1 CNAE');assert.equal(um.d,'informado para validar');
  c.value='';const zero=puro(V.atualizar()).cnae;assert.equal(zero.v,'0 CNAE');assert.match(zero.d,/nenhum CNAE informado/);assert.ok(quadro('cnae').classList.contains('alerta'));
  c.value=guardado;V.atualizar();assert.equal(quadro('cnae').classList.contains('alerta'),false)});

await teste('trocar o regime tributário na primeira tela recalcula o quadro do Cálculo 2026 a 2033 (PIS/COFINS do regime mudam a base)',()=>{
  const rg=d.getElementById('regimeEmpresa'),V277=w.classificadorV277,presumido=puro(V.atualizar()).calculoitem.v;
  rg.value='Lucro Real';const realV=puro(V.atualizar()).calculoitem.v;
  assert.equal(realV,real(V277.totalizar(V277.projetar(S.items)).anos[7].ibscbs));assert.notEqual(realV,presumido);
  rg.value=REG;assert.equal(puro(V.atualizar()).calculoitem.v,presumido)});

await teste('carga muito grande: a projeção e a apuração não são calculadas na primeira tela (o quadro avisa); as contagens continuam',()=>{
  const muitos=[];while(muitos.length<=V.LIMITE)muitos.push(S.items[muitos.length%S.items.length]);
  const r=puro(V.indicadores(muitos,S.docs));
  for(const k of ['calculoitem','apuracaocbs']){assert.match(r[k].d,/^carga grande: .* calculada ao abrir a tela$/);assert.equal(r[k].v,num(muitos.length)+' itens')}
  assert.equal(r.ibs.v,num(muitos.length)+' itens');
  const limite=puro(V.indicadores(muitos.slice(0,V.LIMITE),S.docs));assert.match(limite.calculoitem.v,/^R\$ /)});

await teste('visitante: os quadros ficam bloqueados como os itens do menu e o clique não abre a análise',async()=>{
  w.classificadorAplicarAcessoV229('visitante');await esperar(200);V.atualizar();
  for(const a of ANALISES){assert.ok(link(a[0]).classList.contains('v229-locked'),a[0]);assert.ok(quadro(a[0]).classList.contains('v287-travado'),'quadro '+a[0]);assert.equal(quadro(a[0]).title,'Acesso completo após entrar com cadastro')}
  const tela=ativa();quadro('ibs').click();await esperar(150);assert.equal(ativa(),tela,'a tela não muda');assert.notEqual(ativa(),'ibscbs');
  w.classificadorAplicarAcessoV229('admin');await esperar(200);V.atualizar();
  for(const a of ANALISES)assert.equal(quadro(a[0]).classList.contains('v287-travado'),false,'liberado para o administrador: '+a[0]);
  link('documentos').click();await esperar(150)});

await teste('sem documentos carregados, os quadros não inventam número: mostram "—" e "Carregue os documentos"',async()=>{
  const itens=S.items,docs=S.docs;
  try{
    S.items=[];S.docs=[];link('documentos').click();await esperar(120);
    assert.equal(V.atualizar(),null);
    for(const q of puro(V.quadros())){assert.equal(q.valor,'—',q.nome);assert.equal(q.dica,V.SEM_CARGA)}
    assert.ok(sec().classList.contains('v287-vazio'));assert.ok(visivel(sec()),'os quadros continuam na tela, para a pessoa saber o que vai ter');
    const r=puro(V.indicadores([],[]));assert.equal(r.calculoitem.v,'—');assert.equal(r.apuracaocbs.v,'—');assert.equal(r.ibs.v,'0 itens');
  }finally{S.items=itens;S.docs=docs}
  V.atualizar();assert.equal(sec().classList.contains('v287-vazio'),false)});

await teste('nada dos documentos muda: itens e documentos idênticos aos do início, e a exportação do Cálculo 2026 a 2033 igual pelo quadro e pelo menu',async()=>{
  assert.equal(JSON.stringify(S.items),antes);assert.equal(JSON.stringify(S.docs),docsAntes);
  const V277=w.classificadorV277,exp=()=>JSON.stringify(V277.linhasExport(V277.projetar(S.items),false));
  link('calculoitem').click();await esperar(150);const peloMenu=exp();await voltar();
  quadro('calculoitem').click();await esperar(150);assert.equal(exp(),peloMenu);await voltar();
  assert.equal(d.getElementById('empresa').value,EMP);assert.equal(d.getElementById('cnpjEmpresa').value,CNPJ);assert.equal(d.getElementById('regimeEmpresa').value,REG)});

await teste('os quadros e o botão Início não saem na impressão; versão, manifest e build',()=>{
  const css=d.getElementById('v287-style').textContent;
  assert.match(css,/@media print\{#v287-quadros,#v287-inicio\{display:none!important\}\}/);
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'src/manifest.json'),'utf8')).arquivos,i=manifest.indexOf('src/js/modulos/150-v287-inicio-quadros-analises.js');
  assert.ok(i>manifest.indexOf('src/js/modulos/149-v286-empresa-periodo-em-toda-saida.js')&&i<manifest.indexOf('src/js/modulos/99-fechamento.js'));
  const versao=JSON.parse(fs.readFileSync(path.join(root,'versao.json'),'utf8')).versao;assert.ok(versao>=287);
  const dist=fs.readFileSync(path.join(root,'dist','index.html'),'utf8');assert.ok(dist.includes('V287_CARREGADO'));assert.ok(dist.includes('VERSÃO '+versao))});

console.log(ok+' testes focados V287 OK');process.exit(0);
