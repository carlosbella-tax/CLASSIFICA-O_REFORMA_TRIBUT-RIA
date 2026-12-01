/* V288 — Análise por NCM/NBS com ano da análise (2026 a 2033).
   O campo "Ano da análise" recalcula as alíquotas efetivas, o IBS + CBS estimado, a diferença, o semáforo, o aviso do RAD,
   o resumo por semáforo, o Excel e o PDF. Em 2033 tudo fica como era. Nada dos documentos muda. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import assert from 'node:assert/strict';
import {abrirDiagnostico} from '../tools/navegador.mjs';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const pasta=path.join(root,'tests/fixtures');
const arquivos=fs.readdirSync(pasta).filter(n=>/\.xml$/i.test(n)).sort().map(n=>path.join(pasta,n));
const {w}=await abrirDiagnostico(arquivos,{campos:{empresa:'CLIENTE TESTE LTDA',cnpjEmpresa:'11.222.333/0001-81',regimeEmpresa:'Lucro Presumido'}});
const d=w.document,esperar=ms=>new Promise(r=>setTimeout(r,ms));
w.classificadorAplicarAcessoV229?.('admin');
const avisos=[];w.alert=m=>avisos.push(String(m));w.confirm=()=>true;w.scrollTo=()=>{};
let impressoes=0;w.print=()=>{impressoes++};
const blobs=[],nomes=[];w.URL.createObjectURL=b=>{blobs.push(b);return 'blob:teste'};
d.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[download]');if(a)nomes.push(a.download)},true);
let ok=0;const teste=async(nome,fn)=>{await fn();ok++;console.log('OK V288: '+nome)};
const V=w.classificadorV288,V278=w.classificadorV278,S=w.eval('state');
const puro=x=>JSON.parse(JSON.stringify(x));
const sel=()=>d.getElementById('v253NcmAno');
const escolher=async a=>{sel().value=String(a);sel().dispatchEvent(new w.Event('change',{bubbles:true}));await esperar(40)};
const cab=()=>[...d.querySelectorAll('#v253NcmTable thead th')].map(x=>x.textContent);
const linhasTela=()=>[...d.querySelectorAll('#v253NcmTable tbody .v253-ncm-row')];
const valor=t=>w.eval('num')(t);
const perto=(a,b,msg)=>assert.ok(Math.abs(a-b)<0.006,(msg||'')+' esperado '+b+', veio '+a);
const real=v=>'R$ '+new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}).format(v);
const CRONO={cbs:[0.9,11.3,11.3,11.3,11.3,11.3,11.3,11.3],ibsE:[0.1,0.05,0.05,1.6,3.2,4.8,6.48,16.2],ibsM:[0,0.05,0.05,0.25,0.5,0.75,1,2.5]};
const antes=JSON.stringify(S.items),docsAntes=JSON.stringify(S.docs);

/* leitura do .xlsx gerado (zip sem compressão): planilhas com o texto de cada célula */
async function planilhas(blob){
  const u=new Uint8Array(await blob.arrayBuffer()),dv=new DataView(u.buffer),dec=new TextDecoder,arq={};
  for(let p=0;p+30<u.length&&dv.getUint32(p,true)===0x04034b50;){
    const tam=dv.getUint32(p+18,true),n=dv.getUint16(p+26,true),x=dv.getUint16(p+28,true),ini=p+30+n+x;
    arq[dec.decode(u.subarray(p+30,p+30+n))]=dec.decode(u.subarray(ini,ini+tam));p=ini+tam}
  const sst=arq['xl/sharedStrings.xml']?[...arq['xl/sharedStrings.xml'].matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m=>m[1].replace(/<[^>]+>/g,'')):[];
  const des=t=>t.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
  const nm=[...arq['xl/workbook.xml'].matchAll(/<sheet name="([^"]*)"/g)].map(m=>des(m[1]));
  return nm.map((nome,i)=>{const x=arq['xl/worksheets/sheet'+(i+1)+'.xml'];
    const linhas=[...x.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].map(r=>[...r[1].matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)].map(c=>{
      const v=/<v>([\s\S]*?)<\/v>/.exec(c[2]),t=/<t[^>]*>([\s\S]*?)<\/t>/.exec(c[2]);return des(/t="s"/.test(c[1])&&v?sst[Number(v[1])]:t?t[1]:v?v[1]:'')}));
    return {nome,cab:linhas[0]||[],linhas:linhas.slice(1)}});
}
async function excel(botao){
  assert.ok(botao,'botão de Excel não encontrado');blobs.length=0;nomes.length=0;botao.click();await esperar(40);
  assert.equal(blobs.length,1,'o clique deve gerar um arquivo');
  const p=await planilhas(blobs[0]);assert.match(p[0].nome,/^Auditoria Classificação/);return {planilhas:p.slice(1),arquivo:nomes[0]||''};
}
const abrir=async()=>{d.querySelector('#v123-sidebar [data-v123-key="ncmanalise"]').click();await esperar(250);V278.instalar()};

await abrir();
const ref2033=puro(V.linhas());

await teste('campo "Ano da análise" na tela, entre a pesquisa e o semáforo, com os oito anos; abre em 2033',()=>{
  assert.ok(V,'módulo V288 carregado');assert.ok(sel(),'campo do ano');
  assert.deepEqual([...sel().options].map(o=>Number(o.value)),[2026,2027,2028,2029,2030,2031,2032,2033]);assert.deepEqual(puro(V.ANOS),[2026,2027,2028,2029,2030,2031,2032,2033]);
  assert.equal(sel().value,'2033');assert.equal(V.ano(),2033);assert.equal(V.PADRAO,2033);
  assert.match(sel().options[0].textContent,/2026 — ano de teste/);assert.match(sel().options[7].textContent,/2033 — Reforma completa/);
  const rotulo=sel().closest('label');assert.match(rotulo.textContent,/^Ano da análise/);
  const filhos=[...d.querySelector('#ncm2 .v253-filtros').children].map(e=>e.id||e.querySelector('select,input')?.id);
  assert.ok(filhos.indexOf('v253NcmBusca')<filhos.indexOf('v253NcmAno')&&filhos.indexOf('v253NcmAno')<filhos.indexOf('v253NcmSemaforo'),filhos.join(','));
  assert.ok(ref2033.length>=5,'a carga de teste tem códigos para comparar')});

await teste('2033 (padrão): colunas, valores e semáforo como eram antes do campo',()=>{
  assert.deepEqual(cab().slice(11,16),['Alíq. CBS ef. 2033','Alíq. IBS Est. ef. 2033','Alíq. IBS Mun. ef. 2033','IBS+CBS 2033 estimado','Diferença 2033']);
  for(const r of ref2033){const f=r.reducao==null?1:Math.max(0,1-r.reducao/100);
    perto(r.aliq_cbs_ef,11.3*f);perto(r.aliq_ibsE_ef,16.2*f);perto(r.aliq_ibsM_ef,2.5*f);
    perto(r.novo,r.valor_total*30*f/100,r.chave);perto(r.diferenca,r.novo-r.carga_atual,r.chave);
    assert.equal(r.semaforo,w.v253Semaforo(r.carga_atual,r.novo).rot,r.chave);assert.equal(r.ano,2033)}
  assert.match(d.getElementById('v253NcmInfo').textContent,/Ano da análise: 2033\.$/);
  assert.match(d.querySelector('#v253NcmResumo .v276-intro').textContent,/o que carregariam em 2033, quando a Reforma Tributária estiver completa/);
  assert.equal(d.getElementById('v288AnoResumo').textContent,'Ano da análise: 2033')});

for(const ano of [2027,2028,2029,2030,2031,2032]){
  await teste('ano '+ano+': alíquotas do cronograma do ano, IBS + CBS, diferença e semáforo recalculados em cada código',async()=>{
    await escolher(ano);const i=ano-2026,L=puro(V.linhas());assert.equal(V.ano(),ano);assert.equal(L.length,ref2033.length);
    assert.deepEqual(cab().slice(11,16),['Alíq. CBS ef. '+ano,'Alíq. IBS Est. ef. '+ano,'Alíq. IBS Mun. ef. '+ano,'IBS+CBS '+ano+' estimado','Diferença '+ano]);
    assert.equal(cab().length,17);
    for(const r of L){const b=ref2033.find(x=>x.chave===r.chave);assert.ok(b,r.chave);
      const f=r.reducao==null?1:Math.max(0,1-r.reducao/100);
      /* o que vem dos documentos não muda com o ano */
      for(const k of ['valor_total','carga_atual','pis','cofins','ipi','qtd','notas','fornecedores','cclasstrib','cst','anexo','efeito','descricao','reducao'])assert.deepEqual(r[k],b[k],r.chave+' '+k);
      perto(r.aliq_cbs_ef,CRONO.cbs[i]*f);perto(r.aliq_ibsE_ef,CRONO.ibsE[i]*f);perto(r.aliq_ibsM_ef,CRONO.ibsM[i]*f);
      const novo=r.valor_total*(CRONO.cbs[i]+CRONO.ibsE[i]+CRONO.ibsM[i])*f/100;
      perto(r.novo,novo,r.chave+' IBS+CBS');perto(r.diferenca,novo-r.carga_atual,r.chave+' diferença');
      assert.equal(r.semaforo,w.v253Semaforo(r.carga_atual,r.novo,ano).rot,r.chave);assert.equal(r.ano,ano)}
    /* a tela mostra os mesmos números */
    const trs=linhasTela();assert.equal(trs.length,Math.min(L.length,500));
    trs.forEach((tr,n)=>{const r=L[n];assert.equal(tr.cells[0].textContent,r.chave);perto(valor(tr.cells[14].textContent),r.novo,'tela '+r.chave);perto(valor(tr.cells[15].textContent),r.diferenca,'tela dif '+r.chave);
      assert.equal(tr.cells[16].textContent,r.semaforo)});
    assert.match(d.getElementById('v253NcmInfo').textContent,new RegExp('Ano da análise: '+ano+'\\.$'))});
}

await teste('IBS + CBS cresce (ou fica igual) de 2027 a 2033 em todo código, como no cronograma',async()=>{
  const porAno={};for(const a of [2027,2028,2029,2030,2031,2032,2033]){await escolher(a);porAno[a]=puro(V.linhas())}
  for(const b of ref2033){let ant=-1;for(const a of [2027,2028,2029,2030,2031,2032,2033]){const r=porAno[a].find(x=>x.chave===b.chave);assert.ok(r.novo>=ant-1e-9,b.chave+' '+a);ant=r.novo}}
  assert.deepEqual(porAno[2033],ref2033,'voltar a 2033 devolve exatamente a análise inicial')});

await teste('2026, ano de teste: IBS e CBS de teste calculados, diferença zero e nenhum código NEGATIVO ou FAVORÁVEL',async()=>{
  await escolher(2026);const L=puro(V.linhas());
  for(const r of L){const f=r.reducao==null?1:Math.max(0,1-r.reducao/100);perto(r.aliq_cbs_ef,0.9*f);perto(r.aliq_ibsE_ef,0.1*f);perto(r.aliq_ibsM_ef,0);
    perto(r.novo,r.valor_total*1*f/100,r.chave);assert.equal(r.diferenca,0,r.chave);assert.ok(['NEUTRO','—'].includes(r.semaforo),r.chave+' '+r.semaforo)}
  assert.equal(w.v253Semaforo(0,50,2026).rot,'NEUTRO');assert.equal(w.v253Semaforo(100,300,2026).rot,'NEUTRO');assert.equal(w.v253Semaforo(0,0,2026).rot,'—');
  const rad=d.getElementById('v253Rad').textContent;assert.match(rad,/2026 — ano de teste/);assert.match(rad,/compensados com o PIS e a COFINS/);assert.doesNotMatch(rad,/RAD recomendada/);
  const box=d.getElementById('v253NcmResumo');assert.match(box.querySelector('.v276-intro').textContent,/o IBS e a CBS de 2026, ano de teste/);
  assert.match(box.querySelector('.v276-conclusao').textContent,/Em 2026, ano de teste, teriam R\$\s[\d.,]+ de IBS e CBS destacados, compensados com o PIS e a COFINS: a carga do ano não muda\./);
  const trs=[...box.querySelectorAll('#v253NcmResumoTable tbody tr')];assert.equal(trs.length,5);
  assert.equal(trs[0].cells[2].textContent,'0');assert.equal(trs[2].cells[2].textContent,'0');assert.match(trs[0].cells[1].textContent,/Não ocorre em 2026/);
  perto(valor(trs[4].cells[7].textContent),0,'diferença total de 2026');
  assert.match(box.querySelector('.v276-avisos li').textContent,/Em 2026, ano de teste, todos os tributos de hoje continuam sendo cobrados/);
  assert.match(d.getElementById('v253NcmInfo').textContent,/Ano da análise: 2026 \(ano de teste\)\.$/)});

await teste('aviso do RAD e semáforo seguem o ano: a perda citada é a soma das diferenças positivas do ano',async()=>{
  for(const a of [2027,2030,2033]){await escolher(a);const L=puro(V.linhas()),neg=L.filter(r=>r.semaforo==='NEGATIVO'),rad=d.getElementById('v253Rad').textContent;
    if(neg.length){assert.match(rad,new RegExp('^Aplicação do RAD recomendada'+neg.length+' item\\(ns\\)'));assert.ok(rad.replace(/\s/g,' ').includes(real(neg.reduce((s,r)=>s+Math.max(0,r.diferenca),0))),rad);
      assert.match(rad,new RegExp('carga '+a+' × carga atual destacada'))}
    else assert.match(rad,/Sem exposição negativa relevante/);
    /* a dica do semáforo cita o ano da comparação (o código sem tributo destacado hoje tem texto próprio, sem ano) */
    for(const tr of linhasTela()){const dica=tr.querySelector('.v253-semaforo').title;assert.ok(dica,'dica do semáforo');assert.doesNotMatch(dica,new RegExp('(?!'+a+')20\d\d × carga atual'),dica);
      if(/× carga atual destacada/.test(dica))assert.match(dica,new RegExp(a+' × carga atual destacada'))}
    assert.ok(a===2033||linhasTela().some(tr=>new RegExp(a+' × carga atual destacada').test(tr.querySelector('.v253-semaforo').title)),'há dica com o ano '+a)}});

await teste('resumo por semáforo do ano: títulos, textos e totais batem com as linhas da análise',async()=>{
  for(const a of [2027,2031,2033]){await escolher(a);const L=puro(V.linhas()),box=d.getElementById('v253NcmResumo');
    assert.equal(d.getElementById('v288AnoResumo').textContent,'Ano da análise: '+a);
    const th=[...box.querySelectorAll('#v253NcmResumoTable thead th')].map(x=>x.textContent);assert.equal(th[6],'IBS+CBS '+a+' estimado');assert.equal(th[7],'Diferença '+a);
    const trs=[...box.querySelectorAll('#v253NcmResumoTable tbody tr')];assert.equal(trs.length,5);
    assert.match(trs[0].cells[1].textContent,new RegExp('A carga estimada de '+a+' fica mais de 2% acima da atual'));
    [['NEGATIVO',0],['NEUTRO',1],['FAVORÁVEL',2],['—',3]].forEach(([rot,n])=>{const g=L.filter(r=>r.semaforo===rot);
      assert.equal(trs[n].cells[2].textContent,String(g.length));perto(valor(trs[n].cells[6].textContent),g.reduce((s,r)=>s+r.novo,0),a+' '+rot);perto(valor(trs[n].cells[7].textContent),g.reduce((s,r)=>s+r.diferenca,0),a+' dif '+rot)});
    perto(valor(trs[4].cells[6].textContent),L.reduce((s,r)=>s+r.novo,0));perto(valor(trs[4].cells[5].textContent),L.reduce((s,r)=>s+r.carga_atual,0));
    const dt=[...box.querySelectorAll('.v276-ajuda dt')].map(x=>x.textContent);assert.equal(dt[4],'IBS+CBS '+a+' estimado');assert.equal(dt[5],'Diferença '+a);
    const dd=[...box.querySelectorAll('.v276-ajuda dd')].map(x=>x.textContent),i=a-2026,pc=v=>new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}).format(v)+'%';
    assert.ok(dd[4].includes('alíquota de '+a+' (CBS '+pc(CRONO.cbs[i])+' + IBS estadual '+pc(CRONO.ibsE[i])+' + IBS municipal '+pc(CRONO.ibsM[i])+' = '+pc(CRONO.cbs[i]+CRONO.ibsE[i]+CRONO.ibsM[i])+')'),dd[4]);
    assert.match(box.querySelector('.v276-conclusao').textContent,new RegExp('Em '+a+' teriam R\\$\\s[\\d.,]+ de IBS e CBS estimados'));
    const ex=box.querySelector('.v276-exemplo');if(ex)assert.match(ex.textContent,new RegExp('alíquota de '+a))}});

await teste('aviso do ICMS e do ISS conforme o ano: cobrados por inteiro, reduzidos ou já extintos',async()=>{
  const aviso=()=>d.querySelector('#v253NcmResumo .v276-avisos li').textContent;
  await escolher(2028);assert.match(aviso(),/Em 2028 o ICMS e o ISS continuam sendo cobrados por inteiro/);
  await escolher(2029);assert.match(aviso(),/Em 2029 o ICMS e o ISS ainda são cobrados, com redução de 10,00%/);
  await escolher(2032);assert.match(aviso(),/Em 2032 o ICMS e o ISS ainda são cobrados, com redução de 40,00%/);
  await escolher(2033);assert.match(aviso(),/^O IBS substitui o ICMS e o ISS, e esses dois tributos não estão na carga atual deste quadro/);
  assert.equal(d.querySelectorAll('#v253NcmResumo .v276-avisos li').length,3)});

await teste('linha do tempo do código continua com os oito anos e destaca o ano da análise',async()=>{
  await escolher(2030);linhasTela()[0].click();const tl=d.querySelector('.v253-timeline-tr');assert.ok(tl);
  const trs=[...tl.querySelectorAll('.v253-timeline tbody tr')];assert.equal(trs.length,8);
  const marc=trs.filter(t=>t.classList.contains('v288-ano-sel'));assert.equal(marc.length,1);assert.equal(marc[0].cells[0].textContent,'2030');
  perto(valor(marc[0].cells[7].textContent),V.linhas()[0].novo,'total do ano na linha do tempo');
  await escolher(2033);linhasTela()[0].click();const m=[...d.querySelectorAll('.v253-timeline tbody tr.v288-ano-sel')];assert.equal(m.length,1);assert.equal(m[0].cells[0].textContent,'2033');
  linhasTela()[0].click();assert.equal(d.querySelector('.v253-timeline-tr'),null)});

await teste('filtros da tela continuam valendo com o ano escolhido; a troca de ano mantém a pesquisa e o semáforo',async()=>{
  await escolher(2030);const s=d.getElementById('v253NcmSemaforo'),b=d.getElementById('v253NcmBusca'),cod=V.linhas()[0].chave.split(' ')[1];
  b.value=cod;b.dispatchEvent(new w.Event('input',{bubbles:true}));assert.equal(linhasTela().length,1);
  await escolher(2031);assert.equal(b.value,cod);assert.equal(linhasTela().length,1);assert.equal(linhasTela()[0].cells[0].textContent,V.linhas().find(r=>r.codigo===cod).chave);
  b.value='';b.dispatchEvent(new w.Event('input',{bubbles:true}));
  s.value='NEGATIVO';s.dispatchEvent(new w.Event('input',{bubbles:true}));const n=V.linhas().filter(r=>r.semaforo==='NEGATIVO').length;assert.equal(linhasTela().length,n);
  await escolher(2027);assert.equal(s.value,'NEGATIVO');assert.equal(linhasTela().length,V.linhas().filter(r=>r.semaforo==='NEGATIVO').length);
  s.value='';s.dispatchEvent(new w.Event('input',{bubbles:true}));await escolher(2033);assert.equal(linhasTela().length,Math.min(ref2033.length,500))});

let excel2033;
await teste('Excel em 2033: mesmas planilhas e mesmas colunas de antes; só a linha "Ano da análise" a mais na explicação',async()=>{
  await escolher(2033);excel2033=await excel(d.getElementById('v253NcmExportar'));const p=excel2033.planilhas;
  assert.deepEqual(p.map(x=>x.nome),['Análise por NCM','Resumo por semáforo','Como ler o resumo']);
  assert.deepEqual(p[0].cab,['chave','descricao','anexo','efeito','cclasstrib','cst','qtd','valor_total','notas','fornecedores','carga_atual','aliq_cbs_ef','aliq_ibsE_ef','aliq_ibsM_ef','novo_2033','diferenca','semaforo']);
  assert.deepEqual(p[1].cab,['semaforo','o_que_significa','o_que_fazer','codigos','valor_movimentado','participacao','carga_atual','ibs_cbs_2033','diferenca_2033']);
  assert.equal(p[0].linhas.length,ref2033.length);assert.equal(p[1].linhas.length,5);
  assert.equal(p[2].linhas[0][0],'Ano da análise');assert.match(p[2].linhas[0][1],/^2033 — alíquotas do cronograma: CBS 11,30%, IBS estadual 16,20% e IBS municipal 2,50%/);
  assert.match(excel2033.arquivo,/^ANALISE_NCM_V253_\d{4}-\d{2}-\d{2}\.xlsx$/);
  ref2033.forEach((r,n)=>{assert.equal(p[0].linhas[n][0],r.chave);perto(valor(p[0].linhas[n][14]),r.novo);assert.equal(p[0].linhas[n][16],r.semaforo)})});

await teste('Excel em outro ano: colunas com o ano no nome, valores do ano e arquivo identificado',async()=>{
  await escolher(2029);const e=await excel(d.getElementById('v253NcmExportar')),p=e.planilhas,L=puro(V.linhas());
  assert.deepEqual(p.map(x=>x.nome),['Análise por NCM','Resumo por semáforo','Como ler o resumo']);
  assert.deepEqual(p[0].cab,['chave','descricao','anexo','efeito','cclasstrib','cst','qtd','valor_total','notas','fornecedores','carga_atual','aliq_cbs_ef_2029','aliq_ibsE_ef_2029','aliq_ibsM_ef_2029','novo_2029','diferenca_2029','semaforo']);
  assert.deepEqual(p[1].cab.slice(7),['ibs_cbs_2029','diferenca_2029']);
  L.forEach((r,n)=>{assert.equal(p[0].linhas[n][0],r.chave);perto(valor(p[0].linhas[n][14]),r.novo,r.chave);perto(valor(p[0].linhas[n][15]),r.diferenca,r.chave);assert.equal(p[0].linhas[n][16],r.semaforo);
    assert.equal(p[0].linhas[n][11],new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}).format(r.aliq_cbs_ef)+'%')});
  /* as colunas que vêm dos documentos são idênticas às do Excel de 2033 */
  for(const r of p[0].linhas){const b=excel2033.planilhas[0].linhas.find(x=>x[0]===r[0]);assert.ok(b,r[0]);assert.deepEqual(r.slice(0,11),b.slice(0,11),r[0])}
  assert.match(p[2].linhas[0][1],/^2029 — alíquotas do cronograma: CBS 11,30%, IBS estadual 1,60% e IBS municipal 0,25%/);
  assert.match(e.arquivo,/^ANALISE_NCM_V253_ANO_2029_\d{4}-\d{2}-\d{2}\.xlsx$/);
  /* botão "Excel" da barra de exportação (V278) usa as mesmas planilhas */
  const s=V278.secoes('ncmanalise');assert.deepEqual(puro(s.map(x=>x.titulo)),['Análise por NCM','Resumo por semáforo','Como ler o resumo']);assert.deepEqual(puro(Object.keys(s[0].linhas[0])),p[0].cab);
  assert.equal(V278.TELAS.ncmanalise.arquivo,'analise_ncm_ano_2029')});

await teste('PDF: a folha traz o ano da análise e as colunas do ano; em 2033 o nome do arquivo é o de sempre',async()=>{
  await escolher(2029);const r=V278.preparar('ncmanalise'),folha=d.getElementById('v278-folha'),t=folha.textContent.replace(/\s+/g,' ');
  assert.equal(r.tela,'ncmanalise');assert.equal(r.arquivo,'analise_ncm_ano_2029');assert.match(t,/Ano da análise: 2029\./);
  assert.ok([...folha.querySelectorAll('th')].some(x=>x.textContent.replace(/\s+/g,'')==='novo_2029'),'coluna novo_2029 na folha');
  assert.deepEqual([...folha.querySelectorAll('.v278-sec h2')].map(h=>h.firstChild.textContent.trim()),['Análise por NCM','Resumo por semáforo','Como ler o resumo']);
  assert.ok(t.includes('CLIENTE TESTE LTDA'),'empresa informada na folha');V278.limpar();
  await escolher(2026);V278.preparar('ncmanalise');assert.match(d.getElementById('v278-folha').textContent.replace(/\s+/g,' '),/Ano da análise: 2026 \(ano de teste\)\./);V278.limpar();
  await escolher(2033);const r33=V278.preparar('ncmanalise');assert.equal(r33.arquivo,'analise_ncm');assert.match(d.getElementById('v278-folha').textContent.replace(/\s+/g,' '),/Ano da análise: 2033\./);V278.limpar();
  /* o campo do ano não sai na impressão (a faixa de filtros é escondida ao imprimir) */
  assert.match(fs.readFileSync(path.join(root,'src/js/modulos/137-v267-impressao-limpa.js'),'utf8'),/\.v253-filtros/)});

await teste('ano inválido é recusado; a escolha vale só para a Análise por NCM/NBS (Fornecedores e Cálculo por item não mudam)',async()=>{
  await escolher(2033);assert.equal(V.definir(2040),false);assert.equal(V.definir('abc'),false);assert.equal(V.ano(),2033);
  const V277=w.classificadorV277,calc=()=>JSON.stringify(V277.linhasExport(V277.projetar(S.items),false));
  d.querySelector('#v123-sidebar [data-v123-key="fornecedores"]').click();await esperar(200);const forn33=JSON.stringify(w.v253Planilhas.linhasFornecedores().map(x=>[x.cnpj,x.ibs_cbs_2033,x.valor_total])),calc33=calc();
  await abrir();assert.equal(V.definir(2027),true);assert.equal(sel().value,'2027');
  d.querySelector('#v123-sidebar [data-v123-key="fornecedores"]').click();await esperar(200);
  assert.equal(JSON.stringify(w.v253Planilhas.linhasFornecedores().map(x=>[x.cnpj,x.ibs_cbs_2033,x.valor_total])),forn33);assert.equal(calc(),calc33);
  /* a apuração assistida usa as alíquotas pelo período do documento, não pelo ano escolhido aqui */
  assert.deepEqual(puro(w.v253TaxasAno(1,null)),{cbs:11.3,ibsE:0.05,ibsM:0.05});assert.deepEqual(puro(w.v253TaxasAno(7,60)).cbs.toFixed(2),'4.52');
  /* ao voltar para a tela, o ano escolhido continua lá */
  await abrir();assert.equal(sel().value,'2027');assert.equal(V.linhas()[0].ano,2027);await escolher(2033)});

await teste('nada dos documentos muda: itens e documentos idênticos aos do início; empresa informada preservada',()=>{
  assert.equal(JSON.stringify(S.items),antes);assert.equal(JSON.stringify(S.docs),docsAntes);
  assert.equal(d.getElementById('empresa').value,'CLIENTE TESTE LTDA');assert.equal(d.getElementById('cnpjEmpresa').value,'11.222.333/0001-81');assert.equal(d.getElementById('regimeEmpresa').value,'Lucro Presumido');
  assert.equal(impressoes,0);assert.deepEqual(avisos,[])});

await teste('versão e build',()=>{
  const versao=JSON.parse(fs.readFileSync(path.join(root,'versao.json'),'utf8')).versao;assert.ok(versao>=288);
  const dist=fs.readFileSync(path.join(root,'dist','index.html'),'utf8');assert.ok(dist.includes('classificadorV288'));assert.ok(dist.includes('id="v253NcmAno"'));assert.ok(dist.includes('VERSÃO '+versao))});

console.log(ok+' testes focados V288 OK');process.exit(0);
