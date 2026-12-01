/* V289 — Relógio do tempo de processamento retirado da tela.
   O relógio flutuante não existe mais: não aparece na carga dos documentos, na validação de planilhas nem com a tela rolada.
   Continuam: o botão PROCESSAR, o andamento e o tempo no quadro de processamento, a ordem das camadas da barra do título
   e todos os dados. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import assert from 'node:assert/strict';import {JSDOM} from 'jsdom';
import {abrirDiagnostico} from '../tools/navegador.mjs';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const pasta=path.join(root,'tests/fixtures');
const arquivos=fs.readdirSync(pasta).filter(n=>/\.xml$/i.test(n)).sort().map(n=>path.join(pasta,n));
const dist=fs.readFileSync(path.join(root,'dist','index.html'),'utf8');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'src/manifest.json'),'utf8')).arquivos;
const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
const esperar=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0;const teste=async(nome,fn)=>{await fn();ok++;console.log('OK V289: '+nome)};
const RELOGIO=/timer|relogio|rel[óo]gio|cron[oô]metro/i;
const MODULO_CAMADAS=fs.readFileSync(path.join(root,'src/js/modulos/146-v289-camadas-barra-titulo.js'),'utf8');

await teste('build: selo e título V289; nenhum traço do relógio no arquivo gerado',()=>{
  assert.match(dist,/class="build">VERSÃO 289/);assert.match(dist,/<title>Auditoria Reforma Tributária — V289<\/title>/);
  for(const t of ['v155-timer','v155pulse','V262_CARREGADO','V269_CARREGADO','V280_CARREGADO','V281_CARREGADO','classificadorV262','classificadorV280','classificadorV281','v269-alca','v281-recolhido','Tempo de processamento','arraste para mover','Aguardando processamento'])
    assert.ok(!dist.includes(t),'ainda há "'+t+'" no build');
  assert.ok(dist.includes('V289_CARREGADO'));
});

await teste('manifest: os quatro módulos do relógio saíram; o módulo das camadas fica antes do cabeçalho congelado',()=>{
  const nomes=manifest.map(a=>path.basename(a));
  for(const n of ['133-v262-relogio-movel.js','139-v269-relogio-flutuante-reinicio.js','145-v280-relogio-anda-sozinho.js','146-v281-relogio-recolhe-ao-rolar.js','94-v155-uploads-cronometro-flutuante.js']){
    assert.ok(!nomes.includes(n),n+' ainda está no manifest');assert.ok(!fs.existsSync(path.join(root,'src/js/modulos',n)),n+' ainda existe');}
  assert.ok(!nomes.some(n=>/relogio|cronometro/.test(n)),'há módulo de relógio no manifest');
  const i94=nomes.indexOf('94-v155-uploads-botao-processar.js'),i146=nomes.indexOf('146-v289-camadas-barra-titulo.js'),i147=nomes.indexOf('147-v284-cabecalho-congelado.js'),fim=nomes.indexOf('99-fechamento.js');
  assert.ok(i94>0&&i146>i94&&i146<i147&&i147<fim);
  for(const a of manifest)assert.ok(fs.existsSync(path.join(root,a)),'arquivo do manifest não existe: '+a);
});

await teste('suíte: não chama mais os testes do relógio, chama o da V289 e todo teste citado existe',()=>{
  const cit=[...pkg.scripts.test.matchAll(/node (tests\/[\w.-]+\.mjs)/g)].map(m=>m[1]);
  assert.ok(cit.includes('tests/v289-sem-relogio.mjs'));assert.ok(!cit.some(t=>/relogio/.test(t.replace('v289-sem-relogio',''))));
  for(const t of cit)assert.ok(fs.existsSync(path.join(root,t)),'teste citado não existe: '+t);
  for(const t of fs.readdirSync(path.join(root,'tests')))assert.ok(t==='v289-sem-relogio.mjs'||!/relogio/.test(t),'sobrou teste do relógio: '+t);
});

const {w,erros,status}=await abrirDiagnostico(arquivos,{campos:{empresa:'CLIENTE TESTE LTDA',cnpjEmpresa:'11.222.333/0001-81',regimeEmpresa:'Lucro Presumido'}});
const d=w.document;w.classificadorAplicarAcessoV229?.('admin');w.alert=()=>{};w.confirm=()=>true;w.scrollTo=()=>{};
/* texto que aparece na tela: o conteúdo dos scripts e das folhas de estilo (onde há comentários sobre a retirada do relógio) não conta */
const textoDaTela=()=>{const c=d.body.cloneNode(true);c.querySelectorAll('script,style,noscript,template').forEach(e=>e.remove());return c.textContent};
const semRelogio=quando=>{
  assert.equal(d.getElementById('v155-timer'),null,quando+': o relógio existe na página');
  assert.equal(d.querySelector('.v155-timer,[id*="timer"],[class*="timer"],[id*="relogio"],[class*="relogio"]'),null,quando+': há elemento de relógio');
  assert.equal(d.getElementById('v269-alca'),null);
  assert.ok(!/Tempo de processamento|arraste para mover|Aguardando processamento/i.test(textoDaTela()),quando+': há texto do relógio na tela');
  assert.ok(![...d.body.classList].some(c=>RELOGIO.test(c)),quando+': classe do relógio no body');
};

await teste('depois da carga: o relógio não existe na página e não há erro de JavaScript',()=>{
  assert.deepEqual(erros,[]);semRelogio('depois da carga');
  assert.equal([...d.querySelectorAll('style')].filter(s=>RELOGIO.test(s.id)).length,0,'sobrou folha de estilo do relógio');
  assert.equal(w.classificadorV262,undefined);assert.equal(w.classificadorV280,undefined);assert.equal(w.classificadorV281,undefined);
});

await teste('o andamento e o tempo da carga continuam no quadro de processamento',()=>{
  assert.match(status,/^Concluído: \d+ arquivo\(s\) lidos, \d+ documento\(s\), \d+ item\(ns\)/);
  assert.match(status,/ em \d+(,\d+)? s\.$/,'o aviso de conclusão deixou de informar o tempo: '+status);
});

await teste('o botão PROCESSAR da Base de IBS/CBS continua e abre a tela de processamento',()=>{
  const b=d.getElementById('v155-process');assert.ok(b,'botão PROCESSAR sumiu');assert.equal(b.textContent,'PROCESSAR');
  assert.ok(b.closest('#items .actions'));
  b.click();assert.ok(d.querySelector('.tab[data-tab="processar"]').classList.contains('active'));
});

await teste('camadas da barra do título: mesma ordem de antes, acima dos cabeçalhos de tabela',()=>{
  const st=d.getElementById('v289-camadas-style');assert.ok(st,'folha das camadas não foi criada');
  const z=sel=>{const i=st.textContent.indexOf(sel+'{z-index:');assert.ok(i>=0,'sem camada para '+sel);return parseInt(st.textContent.slice(i+sel.length+9),10)};
  const barra=z('html body #v123-topbar'),menu=z('html body #v123-sidebar'),dev=z('html body .v258-dev'),marca=z('html body .v123-header .brand'),botao=z('html body #v260-toggle');
  assert.deepEqual([barra,menu,dev,marca,botao],[70,71,72,76,77]);
  assert.ok(barra>65,'a barra do título tem de ficar acima do cabeçalho congelado (65)');assert.ok(botao<90,'abaixo da barra de rolagem flutuante (90)');
  assert.ok(!/padding-right|v281|timer/.test(st.textContent),'a barra do título não reserva mais lugar para o relógio');
  assert.equal(w.V289_CARREGADO,true);
});

await teste('validação de planilha NCM/NBS: o aviso de início e de fim não faz o relógio aparecer',async()=>{
  d.dispatchEvent(new w.CustomEvent('classificador:lote-processamento',{detail:{ativo:true,arquivo:'planilha.xlsx'}}));
  await esperar(400);semRelogio('durante a validação de planilha');
  d.dispatchEvent(new w.CustomEvent('classificador:lote-processamento',{detail:{ativo:false,arquivo:'planilha.xlsx'}}));
  await esperar(200);semRelogio('depois da validação de planilha');assert.deepEqual(erros,[]);
});

await teste('tela rolada: nada é recolhido na barra do título e nenhuma classe do relógio aparece',async()=>{
  Object.defineProperty(w,'scrollY',{value:900,configurable:true});Object.defineProperty(w,'pageYOffset',{value:900,configurable:true});
  w.dispatchEvent(new w.Event('scroll'));d.dispatchEvent(new w.Event('scroll'));await esperar(600);
  semRelogio('com a tela rolada');assert.ok(!d.body.classList.contains('v281-relogio-recolhido'));
  Object.defineProperty(w,'scrollY',{value:0,configurable:true});Object.defineProperty(w,'pageYOffset',{value:0,configurable:true});w.dispatchEvent(new w.Event('scroll'));
});

await teste('dados da carga: mesmos documentos e itens, com os valores dos XMLs',()=>{
  const st=w.eval('state');assert.equal(st.docs.length,6);assert.equal(st.items.length,105);
  const soma=st.items.reduce((s,i)=>s+(Number(i.valor_item)||0),0);assert.ok(soma>0);
  assert.ok(st.items.every(i=>i.chave_documento&&i.arquivo_origem));
});

await teste('a posição do relógio que o navegador guardava é apagada; nada mais é removido',()=>{
  const dom=new JSDOM('<html><head></head><body></body></html>',{runScripts:'dangerously',url:'https://teste.invalid/'}),x=dom.window;
  x.localStorage.setItem('classificador.v262.relogio',JSON.stringify({x:10,y:20}));x.localStorage.setItem('classificador.outra.preferencia','manter');
  x.eval(MODULO_CAMADAS);
  assert.equal(x.localStorage.getItem('classificador.v262.relogio'),null);assert.equal(x.localStorage.getItem('classificador.outra.preferencia'),'manter');
  assert.equal(x.document.querySelectorAll('#v289-camadas-style').length,1);
  x.eval(MODULO_CAMADAS);
  assert.equal(x.document.querySelectorAll('#v289-camadas-style').length,1,'carregado duas vezes, não duplica a folha');
  assert.equal(x.document.body.children.length,0,'o módulo não cria nenhum elemento na tela');
});

await teste('nova carga: enquanto processa e depois de concluir, nenhum relógio é criado na página',async()=>{
  const criados=[];const obs=new w.MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1&&(RELOGIO.test(n.id||'')||RELOGIO.test(String(n.className||''))||/Tempo de processamento/.test(n.textContent||'')))criados.push(n.id||n.className)});
  obs.observe(d.documentElement,{childList:true,subtree:true});
  const files=arquivos.map(c=>new w.File([fs.readFileSync(c)],path.basename(c),{type:'text/xml',lastModified:0}));
  /* a carga em andamento é vista pelo aviso do quadro de processamento ("Processando X de Y arquivos", "Validando e montando...").
     Toda troca do aviso é registrada por um observador: consultar o aviso de tempos em tempos perde fases curtas quando a máquina está ocupada. */
  const st=d.getElementById('pStatus'),aviso=()=>st.textContent;
  const fases=[],durante=[];
  const obsAviso=new w.MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes){const t=String(n.textContent||'').trim();if(!t)continue;const f=t.split(/[ :]/)[0];if(fases[fases.length-1]!==f)fases.push(f);
    if(/^(Processando|Validando|Lendo)/.test(t)){try{semRelogio('durante a carga')}catch(e){durante.push(e.message)}}}});
  obsAviso.observe(st,{childList:true,characterData:true,subtree:true});
  w.setFiles(files);d.getElementById('pIniciar').click();
  for(let i=0;i<1200;i++){await esperar(10);if(fases.includes('Processando')&&/^(Concluído|Cancelado)/.test(aviso()))break}
  await esperar(500);obs.disconnect();obsAviso.disconnect();
  assert.ok(fases.includes('Processando'),'o teste não chegou a ver a carga em andamento: '+fases.join(' > '));
  assert.equal(fases[fases.length-1],'Concluído','a carga não terminou: '+fases.join(' > '));
  assert.deepEqual(durante,[],'relógio durante a carga');
  assert.deepEqual(criados,[]);semRelogio('depois da nova carga');assert.deepEqual(erros,[]);
  assert.match(d.getElementById('pStatus').textContent,/^Concluído: .* em \d+(,\d+)? s\.$/);
});

console.log(ok+' testes focados V289 OK');
w.close();
