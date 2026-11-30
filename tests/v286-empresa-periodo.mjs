/* V286 — Regressão: empresa informada e período dos documentos em toda impressão e em todo Excel.
   Abre o build no navegador simulado com os XMLs de tests/fixtures e uma carga sintética (NFS-e, SPED Fiscal e
   EFD Contribuições) e confere: o campo "Período dos documentos carregados" na primeira tela, o cálculo do
   período, a capa de cada Excel (lida de dentro do .xlsx), as folhas de impressão montadas à parte, a faixa
   das telas impressas direto e da Consulta, e que nenhum nome de emitente entra no lugar da empresa. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import assert from 'node:assert/strict';
import {abrirDiagnostico} from '../tools/navegador.mjs';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const pasta=path.join(root,'tests/fixtures');
const arquivos=fs.readdirSync(pasta).filter(n=>/\.xml$/i.test(n)).sort().map(n=>path.join(pasta,n));
const EMP='SELAK IND. E COM. DE EMULSOES LTDA',CNPJ='56.218.522/0001-19',REG='Lucro Presumido';
const {w}=await abrirDiagnostico(arquivos,{campos:{empresa:EMP,cnpjEmpresa:CNPJ,regimeEmpresa:REG}});
const d=w.document,esperar=ms=>new Promise(r=>setTimeout(r,ms));
w.classificadorAplicarAcessoV229?.('admin');
w.alert=()=>{};w.confirm=()=>true;
let impressoes=0,naHora=null;w.print=()=>{impressoes++;naHora={v278:(d.getElementById('v278-folha')||{}).textContent||'',v271:(d.getElementById('v271-folha')||{}).textContent||''}};
const blobs=[];w.URL.createObjectURL=b=>{blobs.push(b);return 'blob:teste'};
let ok=0;const teste=async(nome,fn)=>{await fn();ok++;console.log('OK V286: '+nome)};
const V=w.classificadorV286,V278=w.classificadorV278,ROT='Período dos documentos carregados';
const puro=x=>JSON.parse(JSON.stringify(x));

/* ---- leitura do .xlsx gerado (zip sem compressão): nome das planilhas e células da 1ª ---- */
async function planilhas(blob){
  const u=new Uint8Array(await blob.arrayBuffer()),dv=new DataView(u.buffer),dec=new TextDecoder,arq={};
  for(let p=0;p+30<u.length&&dv.getUint32(p,true)===0x04034b50;){
    const tam=dv.getUint32(p+18,true),n=dv.getUint16(p+26,true),x=dv.getUint16(p+28,true),ini=p+30+n+x;
    arq[dec.decode(u.subarray(p+30,p+30+n))]=dec.decode(u.subarray(ini,ini+tam));p=ini+tam}
  const des=t=>t.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&');
  const nomes=[...arq['xl/workbook.xml'].matchAll(/<sheet name="([^"]*)"/g)].map(m=>des(m[1]));
  return nomes.map((nome,i)=>{const x=arq['xl/worksheets/sheet'+(i+1)+'.xml'];
    const linhas=[...x.matchAll(/<row [^>]*>(.*?)<\/row>/gs)].map(r=>[...r[1].matchAll(/<c [^>]*>(?:<is><t[^>]*>(.*?)<\/t><\/is>)?<\/c>|<c [^>]*\/>/gs)].map(c=>des(c[1]||'')));
    return {nome,linhas,texto:des(x.replace(/<[^>]+>/g,' '))}});
}
/* capa = 1ª planilha: cabeçalho na linha 1 e os valores na linha 2 */
function capa(p){
  assert.equal(p[0].nome,'Auditoria Classificação Tributária'.slice(0,31),'a 1ª planilha é a capa de identificação (o Excel aceita até 31 caracteres no nome)');
  const o={};p[0].linhas[0].forEach((c,i)=>o[c]=p[0].linhas[1][i]);return o;
}
async function excel(botao,rotulo){
  assert.ok(botao,'botão de Excel não encontrado: '+rotulo);blobs.length=0;botao.click();await esperar(40);
  assert.equal(blobs.length,1,'o clique deve gerar um arquivo: '+rotulo);
  return planilhas(blobs[0]);
}
const menu=async k=>{const b=k==='crono'?d.querySelector('#v123-sidebar [data-v124-view="metodologia"]'):d.querySelector('#v123-sidebar [data-v123-key="'+k+'"]');assert.ok(b,'menu '+k);b.click();await esperar(200);V278.instalar()};
const campo=()=>d.getElementById('v286Periodo');
const faixa=()=>d.getElementById('v286-cab');
const quadros=el=>[...el.children].map(q=>[q.children[0].textContent,q.children[1].textContent]);

/* ---- período só com os XMLs de tests/fixtures: da NF-e de 27/01/2026 à de 02/10/2026 ---- */
await teste('módulo carregado; o campo "Período dos documentos carregados" fica na primeira tela, depois do regime, e não é digitável',()=>{
  assert.equal(w.V286_CARREGADO,true);
  const c=campo();assert.ok(c);assert.equal(c.readOnly,true);assert.equal(d.querySelectorAll('#v286Periodo').length,1);
  const cf=d.querySelector('.company-fields'),rot=[...cf.children].map(l=>l.firstChild.textContent.trim());
  assert.deepEqual(rot,['Nome da empresa','CNPJ da empresa','Regime tributário',ROT]);
  assert.equal(c.closest('label').previousElementSibling.querySelector('#regimeEmpresa')!==null,true)});

await teste('período = data de emissão mais antiga à mais recente dos documentos carregados',async()=>{
  const p=puro(V.periodo());assert.equal(p.inicial,'27/01/2026');assert.equal(p.final,'02/10/2026');assert.equal(p.texto,'27/01/2026 a 02/10/2026');assert.equal(p.carregados,true);
  V.atualizar();assert.equal(campo().value,'27/01/2026 a 02/10/2026');
  /* é o mesmo intervalo que o Dashboard mostra (V156) */
  await menu('dashboard');await esperar(300);const dash=d.getElementById('dashPeriodo').textContent;assert.match(dash,/27\/01\/2026/);assert.match(dash,/0?2\/10\/2026/)});

await teste('leitura das datas: aceita AAAA-MM-DD (com hora) e DD/MM/AAAA; o que não é data não entra',()=>{
  assert.equal(V.dia('2026-09-03T10:15:00-03:00'),20260903);assert.equal(V.dia('2026-09-03'),20260903);assert.equal(V.dia('03/09/2026'),20260903);assert.equal(V.dia('03/09/26'),20260903);
  for(const x of ['',null,undefined,'texto','20260903','31/02/2026','00/09/2026','2026-13-01','2026-04-31','03/09/1850','0000-00-00'])assert.equal(V.dia(x),0,'não é data: '+x)});

/* ---- carga sintética: outro emitente em todos os documentos, e três meses de datas ---- */
w.eval(`(function(){
  for(let i=0;i<30;i++)state.items.push({arquivo_origem:'NFSE'+i+'.xml',tipo_documento:'NFS-e',numero_documento:String(700+i),chave_documento:'NFSE'+(700+i),data_emissao:'2026-11-'+String(1+(i%27)).padStart(2,'0'),emitente_cnpj_cpf:'47960950000121',emitente_razao_social:'PRESTADOR DE SERVICOS LTDA',destinatario_cnpj_cpf:'56218522000119',numero_item:1,descricao_item:'Consultoria '+i,valor_item:2000+i,dados_nfse:{codigo_servico:'17.01',nbs:'1.1401.11.00',descricao_servico:'Consultoria '+i,valor_servico:2000+i,valor_iss:100,aliquota_iss:5}});
  for(let i=0;i<12;i++)state.items.push({arquivo_origem:'EFD.txt',tipo_documento:'SPED EFD ICMS/IPI',numero_documento:String(9000+i),chave_documento:'SPED|'+(9000+i),data_emissao:'2026-12-'+String(1+i).padStart(2,'0'),emitente_cnpj_cpf:'33000167000101',emitente_razao_social:'INDUSTRIA ALFA S.A.',numero_item:1,codigo_item:'A'+i,descricao_item:'INSUMO '+i,ncm:'38140090',cfop:'1101',valor_item:500+i});
  for(let i=0;i<7;i++)state.items.push({arquivo_origem:'CONTRIB.txt',tipo_documento:'SPED EFD Contribuições',numero_documento:String(9500+i),chave_documento:'SPED|'+(9500+i),data_emissao:'15/12/2026',emitente_cnpj_cpf:'33000167000101',emitente_razao_social:'INDUSTRIA ALFA S.A.',numero_item:1,codigo_item:'C'+i,descricao_item:'SERVICO '+i,valor_item:900+i});
  const v=new Set(state.docs.map(x=>x.chave_documento));
  for(const r of state.items)if(!v.has(r.chave_documento)){v.add(r.chave_documento);state.docs.push({arquivo_origem:r.arquivo_origem,chave_documento:r.chave_documento,numero_documento:r.numero_documento,tipo_documento:r.tipo_documento,data_emissao:r.data_emissao,emitente_razao_social:r.emitente_razao_social,emitente_cnpj_cpf:r.emitente_cnpj_cpf})}
  render();
})()`);
const PER='27/01/2026 a 15/12/2026';

await teste('nova carga (NFS-e, SPED Fiscal e EFD Contribuições): o campo acompanha sozinho, sem clicar em nada',async()=>{
  await esperar(2300);   /* a tela confere a carga a cada 2 segundos */
  assert.equal(campo().value,PER);assert.equal(V.periodo().texto,PER);assert.match(campo().title,/mais antiga à mais recente/)});

await teste('empresa das saídas = campos da primeira tela; nome e CNPJ de emitente dos documentos nunca entram no lugar',()=>{
  assert.deepEqual(puro(V.empresa()),{nome:EMP,cnpj:CNPJ,regime:REG});
  assert.equal(d.getElementById('empresa').value,EMP);assert.equal(d.getElementById('cnpjEmpresa').value,CNPJ);
  const c=puro(V.capaExcel());assert.equal(c.Empresa,EMP);assert.equal(c.CNPJ,CNPJ);assert.equal(c['Regime tributário'],REG);assert.equal(c[ROT],PER);
  assert.deepEqual(Object.keys(c),['Empresa','CNPJ','Regime tributário',ROT,'Título','Sistema','Consultor','Telefone']);
  for(const t of [JSON.stringify(c),V.quadros()])assert.doesNotMatch(t,/PRESTADOR DE SERVICOS|INDUSTRIA ALFA|47960950|33000167/)});

/* ---- Excel: a capa de cada arquivo ---- */
const confereCapa=(p,rotulo)=>{const c=capa(p);
  assert.equal(c.Empresa,EMP,rotulo+': nome');assert.equal(c.CNPJ,CNPJ,rotulo+': CNPJ');assert.equal(c['Regime tributário'],REG,rotulo+': regime');assert.equal(c[ROT],PER,rotulo+': período');
  /* o Dashboard exporta as tabelas desenhadas na tela, que o navegador simulado não reproduz por inteiro: nele vale a capa (as planilhas são conferidas no Chrome) */
  if(!/^dashboard/.test(rotulo))assert.ok(p.length>=2,rotulo+': a capa vem antes das planilhas de dados')};
const BOTOES=[
  ['documentos','[data-v278-excel="carga"]'],['spedfiscal','[data-v278-excel="carga"]'],['efdcontrib','[data-v278-excel="carga"]'],
  ['nfe','[data-v278-excel="itens"]'],['cte','[data-v278-excel="itens"]'],['nfse','#expIssV89'],
  ['ibs','#ibscbs [data-exp="ibscbs"]'],['calculoitem','#v277Exportar'],['ncmanalise','#v253NcmExportar'],['fornecedores','#v253FornExportar'],
  /* "Exportar esta aba em Excel" do Enquadramento lê a tabela desenhada na tela, o que o navegador simulado não
     reproduz; ele usa o mesmo gerador comum, conferido no teste seguinte, e é conferido no Chrome. */
  ['enquadramento','#v273-exportar'],['apuracaocbs','#v256Exportar'],
  ['dashboard','#dashboard [data-exp="dashboard"]'],['cnae','#dashboard [data-exp="dashboard"]'],['crono','[data-v278-excel="crono"]']];
await teste('Excel: a 1ª planilha de cada arquivo traz empresa, CNPJ, regime e período ('+BOTOES.length+' botões, em todas as telas do menu)',async()=>{
  for(const [k,sel] of BOTOES){await menu(k);
    for(let i=0;i<20&&!d.querySelector(sel);i++)await esperar(100);   /* alguns quadros são desenhados um instante depois de abrir a tela */
    confereCapa(await excel(d.querySelector(sel),k+' '+sel),k)}});

await teste('"Baixar Excel no computador": volta a gerar o arquivo, com a capa e o período no Resumo',async()=>{
  await menu('documentos');const b=d.getElementById('download');b.disabled=false;
  const p=await excel(b,'download');confereCapa(p,'Baixar Excel no computador');
  const r=p.find(x=>x.nome==='Resumo');assert.ok(r);
  const linhas=Object.fromEntries(r.linhas.slice(1).map(l=>[l[0],l[1]]));
  assert.equal(linhas['Empresa informada'],EMP);assert.equal(linhas['CNPJ informado'],CNPJ);assert.equal(linhas[ROT],PER);
  assert.ok(p.some(x=>x.nome==='Itens'),'as planilhas de dados continuam no arquivo')});

await teste('não existe Excel fora desses dois caminhos: todo módulo exporta pelo gerador comum, que põe a capa, ou pelo "Baixar Excel"',()=>{
  const dir=path.join(root,'src/js/modulos'),montam=[],chamam=[];
  for(const f of fs.readdirSync(dir)){const t=fs.readFileSync(path.join(dir,f),'utf8');
    if(t.includes('xl/workbook.xml'))montam.push(f);if(/gerarXlsx\(/.test(t))chamam.push(f)}
  assert.deepEqual(montam.sort(),['05-v18-layout-aba-itens-colunas.js','11-v45-exportar-cada-aba-excel.js'],'um módulo novo que monte .xlsx por conta própria precisa trazer a capa');
  assert.ok(chamam.length>=9,'módulos que exportam pelo gerador comum: '+chamam.length);
  const m11=fs.readFileSync(path.join(dir,'11-v45-exportar-cada-aba-excel.js'),'utf8'),m05=fs.readFileSync(path.join(dir,'05-v18-layout-aba-itens-colunas.js'),'utf8');
  assert.match(m11,/function gerarXlsx\(nomeArquivo, sheets\)\{[^}]*classificadorV286\.capaExcel\(\)/s);
  assert.match(m05,/classificadorV286\.capaExcel\(\)/);assert.match(m05,/Período dos documentos carregados/);
  /* a exportação antiga da base (função download) não está mais ligada a nenhum botão: os dois botões usam a do módulo 05 */
  assert.match(fs.readFileSync(path.join(dir,'31-v70-eventos-nfe.js'),'utf8'),/\$\('download'\)\.onclick = baixarV70; \$\('downloadTop'\)\.onclick = baixarV70;/)});

/* ---- PDF: folhas montadas à parte ---- */
const TELAS_FOLHA=['documentos','spedfiscal','efdcontrib','itens','nfse','ibs','calculoitem','ncmanalise','fornecedores','crono'];
await teste('PDF das telas (folha própria): quatro quadros — empresa, CNPJ, regime e período — no alto da folha',async()=>{
  for(const k of TELAS_FOLHA){
    await menu(({itens:'nfe',crono:'crono'})[k]||k);
    const r=V278.preparar(['documentos','spedfiscal','efdcontrib'].includes(k)?'carga':k);assert.ok(r,'folha de '+k);
    const f=d.getElementById('v278-folha'),q=quadros(f.querySelector('.v278-emp'));
    assert.deepEqual(q,[['Nome da empresa',EMP],['CNPJ da empresa',CNPJ],['Regime tributário',REG],[ROT,PER]],k);
    assert.ok(f.querySelector('.v278-emp').compareDocumentPosition(f.querySelector('.v278-sec'))&4,'a identificação vem antes das tabelas em '+k);
    V278.limpar()}});

await teste('PDF da Apuração da CBS (folha própria): os mesmos quatro quadros',async()=>{
  await menu('apuracaocbs');const A=w.classificadorV271;assert.ok(A);
  const dd=A.dados();assert.equal(dd.empresa,EMP);assert.equal(dd.periodoDocumentos,PER);
  const h=A.montar(dd,'30/11/2026 10:00');
  for(const t of ['Nome da empresa',EMP,CNPJ,REG,ROT,PER])assert.ok(h.includes(t.replace(/&/g,'&amp;')),'falta na folha da apuração: '+t);
  assert.ok(h.indexOf(ROT)<h.indexOf('Período de apuração'),'o período dos documentos não se confunde com o período de apuração, que continua na folha');
  /* sem o período calculado, a folha diz que não há documentos, em vez de deixar o quadro vazio */
  assert.match(A.montar(Object.assign({},dd,{periodoDocumentos:''}),''),/Nenhum documento carregado/)});

await teste('os botões "Imprimir / PDF" mandam para a impressora a folha já com a empresa e o período',async()=>{
  for(const [k,sel,folha] of [['nfse','[data-v278-pdf="nfse"]','v278'],['spedfiscal','[data-v278-pdf="carga"]','v278'],['apuracaocbs','#v271-imprimir','v271']]){
    await menu(k);const b=d.querySelector(sel);assert.ok(b,'botão de PDF em '+k);const antes=impressoes;naHora=null;b.click();await esperar(120);
    assert.equal(impressoes,antes+1,'uma impressão em '+k);
    for(const t of [EMP,CNPJ,REG,PER])assert.ok(naHora[folha].includes(t),k+': falta "'+t+'" na folha enviada à impressão');
    w.dispatchEvent(new w.Event('afterprint'))}});

/* ---- PDF: telas impressas direto (Dashboard, Enquadramento, CNAE, Apuração pelo Ctrl+P) ---- */
await teste('telas impressas direto: a faixa da empresa é o primeiro quadro da página e só aparece na impressão',async()=>{
  const f=faixa();assert.ok(f);assert.equal(f.parentElement,d.querySelector('main.wrap'));assert.equal(f.parentElement.firstElementChild,f);
  const css=d.getElementById('v286-style').textContent,fora=css.slice(0,css.indexOf('@media print')),dentro=css.slice(css.indexOf('@media print'));
  assert.match(fora,/\.v286-cab\{display:none\}/);
  assert.match(dentro,/html body>main\.wrap>#v286-cab\[data-v286\][^{]*\{display:grid!important/);
  /* a regra da impressão limpa (V267) esconde tudo que não é a tela aberta; a da faixa tem de ganhar dela */
  const especificidade=s=>(s.match(/#/g)||[]).length;
  const r267=d.getElementById('v267-impressao-style').textContent.match(/[^}]*>main\.wrap>\*:not\(\.panel\.active\)[^{]*/)[0],r286=dentro.match(/html body>main\.wrap>#v286-cab[^{]*/)[0];
  assert.ok(especificidade(r286)>especificidade(r267),'a faixa precisa de prioridade sobre a regra que esconde o que está fora da tela aberta')});

await teste('Ctrl+P no Dashboard, Enquadramento, Validação por CNAE e Apuração da CBS: a faixa sai com a empresa informada e o período',async()=>{
  for(const k of ['dashboard','enquadramento','cnae','apuracaocbs']){
    await menu(k);faixa().innerHTML='';w.dispatchEvent(new w.Event('beforeprint'));
    assert.equal('v278Folha' in d.body.dataset,false,k+' é impressa direto, sem folha à parte');
    assert.deepEqual(quadros(faixa()),[['Nome da empresa',EMP],['CNPJ da empresa',CNPJ],['Regime tributário',REG],[ROT,PER]],k);
    assert.equal(faixa().dataset.v286,'1');w.dispatchEvent(new w.Event('afterprint'))}});

await teste('o resumo antigo da empresa (V49), que saía só na 2ª página do Dashboard, não é mais impresso: a identificação sai uma vez só',()=>{
  assert.match(d.getElementById('v286-style').textContent,/html body #v49Cab[^{]*\{display:none!important\}/)});

await teste('a faixa usa o que estiver nos campos no momento de imprimir (troca de empresa e de regime)',async()=>{
  await menu('dashboard');
  const por=(id,v)=>{d.getElementById(id).value=v};
  por('empresa','OUTRA EMPRESA <b>INFORMADA</b> S.A.');por('cnpjEmpresa','11.222.333/0001-81');por('regimeEmpresa','Lucro Real');
  w.dispatchEvent(new w.Event('beforeprint'));
  const q=quadros(faixa());assert.equal(q[0][1],'OUTRA EMPRESA <b>INFORMADA</b> S.A.');assert.equal(q[1][1],'11.222.333/0001-81');assert.equal(q[2][1],'Lucro Real');
  assert.equal(faixa().querySelectorAll('b b').length,0,'o nome digitado não é interpretado como HTML');
  assert.equal(V.capaExcel().Empresa,'OUTRA EMPRESA <b>INFORMADA</b> S.A.');
  w.dispatchEvent(new w.Event('afterprint'));por('empresa',EMP);por('cnpjEmpresa',CNPJ);por('regimeEmpresa',REG)});

/* ---- Consulta NCM e NBS ---- */
await teste('Consulta NCM/NBS: a identificação entra no quadro do resultado só durante a impressão',async()=>{
  await menu('consulta');const i=d.getElementById('v123-ncm');i.value='0202.30.00';d.querySelector('[data-v123-consulta="ncm"]').click();await esperar(250);
  const r=d.getElementById('v153-result');assert.ok(r);assert.ok(d.body.classList.contains('v219-modo-consulta'));
  assert.equal(r.querySelector('.v286-na-consulta'),null,'na tela, o resultado não muda');
  w.dispatchEvent(new w.Event('beforeprint'));
  const f=r.querySelector(':scope > .v286-na-consulta');assert.ok(f,'faixa no resultado ao imprimir');
  assert.deepEqual(quadros(f),[['Nome da empresa',EMP],['CNPJ da empresa',CNPJ],['Regime tributário',REG],[ROT,PER]]);
  assert.equal(r.querySelectorAll('.v286-na-consulta').length,1);
  const marca=r.querySelector(':scope > .v166-print-brand');if(marca)assert.equal(marca.nextElementSibling,f,'logo abaixo da marca TaxAdvice');
  w.dispatchEvent(new w.Event('beforeprint'));assert.equal(r.querySelectorAll('.v286-na-consulta').length,1,'imprimir duas vezes não repete a faixa');
  w.dispatchEvent(new w.Event('afterprint'));assert.equal(r.querySelector('.v286-na-consulta'),null,'depois de imprimir, o resultado volta ao que era')});

await teste('Consulta sem empresa informada (uso só de consulta): a impressão sai como antes, sem quadros "Não informado"',async()=>{
  const por=(id,v)=>{d.getElementById(id).value=v};por('empresa','');por('cnpjEmpresa','');
  assert.equal(V.mostrar(),false);w.dispatchEvent(new w.Event('beforeprint'));
  assert.equal(d.querySelector('.v286-na-consulta'),null);assert.equal('v286' in faixa().dataset,false);
  w.dispatchEvent(new w.Event('afterprint'));
  /* fora da consulta, a faixa sai sempre: o que faltar aparece como "Não informado" */
  await menu('dashboard');assert.equal(V.mostrar(),true);w.dispatchEvent(new w.Event('beforeprint'));
  assert.deepEqual(quadros(faixa()).slice(0,2),[['Nome da empresa','Não informado'],['CNPJ da empresa','Não informado']]);
  assert.equal(V.capaExcel().Empresa,'Empresa não informada');
  w.dispatchEvent(new w.Event('afterprint'));por('empresa',EMP);por('cnpjEmpresa',CNPJ)});

/* ---- casos de carga ---- */
await teste('um dia só, datas ausentes e carga vazia: o período nunca é inventado',async()=>{
  const guarda=w.eval('window.__v286g={i:state.items,d:state.docs};1');assert.equal(guarda,1);
  w.eval('state.items=state.items.slice(0,5).map(r=>Object.assign({},r,{data_emissao:"2026-11-05T08:00:00-03:00"}));state.docs=[{data_emissao:"05/11/2026"}]');
  let p=puro(V.periodo());assert.equal(p.texto,'05/11/2026');assert.equal(p.inicial,p.final);
  w.eval('state.items=state.items.map((r,i)=>Object.assign({},r,{data_emissao:["2026-09-03","27/11/2026","","texto","31/02/2026"][i]}));state.docs=[{}]');
  p=puro(V.periodo());assert.equal(p.texto,'03/09/2026 a 27/11/2026');assert.equal(p.semData,4);
  V.atualizar();assert.match(campo().title,/sem data de emissão identificada/);
  w.eval('state.items=state.items.map(r=>Object.assign({},r,{data_emissao:""}));state.docs=[{}]');
  p=puro(V.periodo());assert.equal(p.texto,'Data de emissão não identificada');assert.equal(p.inicial,'');assert.equal(p.carregados,true);
  w.eval('state.items=[];state.docs=[]');
  p=puro(V.periodo());assert.equal(p.texto,'Nenhum documento carregado');assert.equal(p.carregados,false);
  V.atualizar();assert.equal(campo().value,'Nenhum documento carregado');assert.equal(V.capaExcel()[ROT],'Nenhum documento carregado');
  assert.match(V.quadros(),/Nenhum documento carregado/);
  w.eval('state.items=window.__v286g.i;state.docs=window.__v286g.d;delete window.__v286g');V.atualizar();assert.equal(campo().value,PER)});

await teste('somente leitura: itens, impostos e documentos ficam como estavam; fontes e build com a versão',()=>{
  const src=fs.readFileSync(path.join(root,'src/js/modulos/149-v286-empresa-periodo-em-toda-saida.js'),'utf8');
  assert.doesNotMatch(src,/state\.(items|docs|errors|events)\s*=[^=]/);assert.doesNotMatch(src,/\.(push|splice|sort)\(/);
  assert.doesNotMatch(src,/(emitente|destinatario)_(razao_social|cnpj_cpf)/,'a identificação não lê nome nem CNPJ dos documentos');
  assert.doesNotMatch(src,/\$id\('(empresa|cnpjEmpresa|regimeEmpresa)'\)\.value\s*=/,'o módulo não grava nos campos da empresa');
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'src/manifest.json'),'utf8')).arquivos,i=manifest.indexOf('src/js/modulos/149-v286-empresa-periodo-em-toda-saida.js');
  assert.ok(i>manifest.indexOf('src/js/modulos/148-v285-impressao-sem-sobreposicao.js')&&i<manifest.indexOf('src/js/modulos/99-fechamento.js'));
  const versao=JSON.parse(fs.readFileSync(path.join(root,'versao.json'),'utf8')).versao;assert.ok(versao>=286);
  const dist=fs.readFileSync(path.join(root,'dist','index.html'),'utf8');assert.ok(dist.includes('V286_CARREGADO'));assert.ok(dist.includes('VERSÃO '+versao))});

console.log(ok+' testes focados V286 OK');process.exit(0);
