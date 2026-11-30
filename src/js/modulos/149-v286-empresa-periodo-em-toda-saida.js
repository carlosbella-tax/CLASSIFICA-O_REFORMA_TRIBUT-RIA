/* V286 — Empresa informada e período dos documentos em toda impressão e em todo Excel.
   1. Campo novo na primeira tela, ao lado do regime tributário: "Período dos documentos carregados". Não é
      digitado: mostra a data de emissão mais antiga e a mais recente dos documentos carregados (XML, PDF,
      SPED Fiscal e EFD Contribuições) e acompanha a carga.
   2. Toda impressão em PDF traz, no alto da primeira página, a empresa informada na primeira tela (nome, CNPJ
      e regime tributário) e o período dos documentos. As folhas montadas à parte (Excel/PDF das telas e
      Apuração da CBS) já traziam a empresa e ganham o período; as telas impressas direto (Dashboard,
      Enquadramento recomendado, Validação por CNAE, Apuração da CBS pelo Ctrl+P) e a Consulta NCM/NBS não
      traziam a empresa, ou traziam só na segunda página, e passam a trazer a faixa abaixo.
   3. Todo Excel traz na primeira planilha a empresa, o CNPJ, o regime tributário e o período (ver V45 e V18).
   A empresa é sempre a dos campos da primeira tela (V275): nenhum dado de documento entra no lugar dela.
   Somente leitura: não altera itens, impostos, filtros nem o enquadramento. */
(function(){
  if (window.V286_CARREGADO) return;
  const $id=id=>document.getElementById(id);
  const esc=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  const S=()=>typeof state!=='undefined'&&state?state:{items:[],docs:[]};
  const ROTULO_PERIODO='Período dos documentos carregados',SEM_CARGA='Nenhum documento carregado',SEM_DATA='Data de emissão não identificada';

  /* ---------- empresa informada na primeira tela ---------- */
  function empresa(){
    const val=id=>($id(id)&&$id(id).value||'').trim(),reg=$id('regimeEmpresa');
    return {nome:val('empresa'),cnpj:val('cnpjEmpresa'),regime:reg&&reg.selectedIndex>0?String(reg.options[reg.selectedIndex].text||'').trim():''};
  }

  /* ---------- período dos documentos carregados ---------- */
  /* data de emissão → número AAAAMMDD; aceita 2026-09-03 (com ou sem hora) e 03/09/2026 ou 03/09/26; o resto não é data */
  function dia(v){
    const s=String(v??'').trim();let a,m,d,r;
    if((r=s.match(/^(\d{4})-(\d{2})-(\d{2})(?!\d)/))){a=+r[1];m=+r[2];d=+r[3]}
    else if((r=s.match(/^(\d{2})\/(\d{2})\/(\d{4})(?!\d)/))){d=+r[1];m=+r[2];a=+r[3]}
    else if((r=s.match(/^(\d{2})\/(\d{2})\/(\d{2})(?!\d)/))){d=+r[1];m=+r[2];a=2000+ +r[3]}
    else return 0;
    if(a<1990||a>2100||m<1||m>12||d<1)return 0;
    if(d>new Date(a,m,0).getDate())return 0;   /* 31/02, 31/04… */
    return a*10000+m*100+d;
  }
  const br=n=>n?String(n%100).padStart(2,'0')+'/'+String(Math.floor(n/100)%100).padStart(2,'0')+'/'+Math.floor(n/10000):'';
  /* As datas são lidas de novo quando a carga muda e sempre que uma impressão ou um Excel é pedido; entre uma
     coisa e outra vale o resultado guardado, para não percorrer cargas grandes a cada 2 segundos. */
  let guardado=null,guardadoDe=null;
  function periodo(forcar){
    const a=assinar();if(!forcar&&guardado&&a===guardadoDe)return guardado;
    const s=S(),docs=s.docs||[],itens=s.items||[];let min=0,max=0,semData=0;
    const ver=r=>{const n=dia(r&&r.data_emissao);if(!n){semData++;return}if(!min||n<min)min=n;if(n>max)max=n};
    for(const r of docs)ver(r);
    for(const r of itens)ver(r);
    const carregados=docs.length+itens.length>0;
    const texto=!carregados?SEM_CARGA:!min?SEM_DATA:min===max?br(min):br(min)+' a '+br(max);
    guardado={inicial:br(min),final:br(max),texto,carregados,semData};guardadoDe=a;
    return guardado;
  }

  /* ---------- 1. campo na primeira tela ---------- */
  function campo(){
    const cf=document.querySelector('.company-fields');if(!cf||$id('v286Periodo'))return;
    const l=document.createElement('label');l.className='field-label v286-campo';
    l.innerHTML=ROTULO_PERIODO+'<input id="v286Periodo" type="text" readonly tabindex="-1" value="'+SEM_CARGA+'">';
    cf.appendChild(l);
  }
  let assinatura=null;
  /* a carga muda de tamanho, de lista ou de execução; só então as datas são lidas de novo */
  function assinar(){
    const s=S(),i=s.items||[],d=s.docs||[],p=r=>r?String(r.data_emissao||''):'';
    return [i.length,d.length,s.runId,p(i[0]),p(i[i.length-1]),p(d[0]),p(d[d.length-1])].join('|');
  }
  function atualizar(forcar){
    campo();faixaTela();
    const i=$id('v286Periodo');if(!i)return null;
    const a=assinar();if(!forcar&&a===assinatura)return null;assinatura=a;
    const p=periodo(forcar);
    if(i.value!==p.texto)i.value=p.texto;
    i.title=!p.carregados?'Carregue os documentos: o período aparece aqui sozinho.'
      :'Da data de emissão mais antiga à mais recente dos documentos carregados.'+(p.semData?' Há documento(s) ou item(ns) sem data de emissão identificada; eles não entram no período.':'');
    return p;
  }

  /* ---------- 2. faixa de identificação nas impressões ---------- */
  function quadros(forcar){
    const e=empresa(),p=periodo(forcar),ni=v=>esc(v||'Não informado');
    return '<div><span>Nome da empresa</span><b>'+ni(e.nome)+'</b></div><div><span>CNPJ da empresa</span><b>'+ni(e.cnpj)+'</b></div>'
      +'<div><span>Regime tributário</span><b>'+ni(e.regime)+'</b></div><div><span>'+ROTULO_PERIODO+'</span><b>'+esc(p.texto)+'</b></div>';
  }
  const emConsulta=()=>document.body.classList.contains('v219-modo-consulta');
  /* Na Consulta NCM/NBS os campos da empresa não ficam na tela (a consulta não depende de carga): a faixa só
     sai quando há empresa informada. Nas telas de análise sai sempre, com "Não informado" no que faltar. */
  function mostrar(){const e=empresa();return !emConsulta()||!!(e.nome||e.cnpj)}
  /* telas impressas direto: a faixa é o primeiro quadro de <main>, escondida na tela */
  function faixaTela(){
    const main=document.querySelector('main.wrap');if(!main)return null;
    let f=$id('v286-cab');
    if(!f){f=document.createElement('div');f.id='v286-cab';f.className='v286-cab';main.insertBefore(f,main.firstChild)}
    return f;
  }
  /* consulta por NCM: só o quadro do resultado é impresso; a faixa entra nele durante a impressão */
  function faixaConsulta(html){
    const r=$id('v153-result');if(!r||!emConsulta())return null;
    let f=r.querySelector(':scope > .v286-na-consulta');
    if(!f){f=document.createElement('div');f.className='v286-cab v286-na-consulta';
      const marca=r.querySelector(':scope > .v166-print-brand');
      if(marca)marca.insertAdjacentElement('afterend',f);else r.insertBefore(f,r.firstChild)}
    f.innerHTML=html;return f;
  }
  function tirarDaConsulta(){document.querySelectorAll('.v286-na-consulta').forEach(f=>f.remove())}
  /* naImpressao: só no momento de imprimir a faixa entra no resultado da Consulta (e sai depois), para a tela
     da consulta não ser mexida fora da impressão */
  function preparar(forcar,naImpressao){
    const f=faixaTela(),sai=mostrar(),html=sai?quadros(forcar===true):'';
    if(f){if(f.innerHTML!==html)f.innerHTML=html;if(sai)f.dataset.v286='1';else delete f.dataset.v286}
    if(naImpressao){tirarDaConsulta();if(sai)faixaConsulta(html)}
    return sai;
  }

  /* ---------- 3. capa de todo Excel ---------- */
  function capaExcel(){
    const e=empresa();
    return {Empresa:e.nome||'Empresa não informada',CNPJ:e.cnpj||'Não informado','Regime tributário':e.regime||'Não informado',[ROTULO_PERIODO]:periodo(true).texto,
      'Título':'AUDITORIA — CLASSIFICAÇÃO TRIBUTÁRIA',Sistema:'Classificação da Reforma Tributária',Consultor:'Carlos Bella',Telefone:'(11) 99479-7347'};
  }

  const st=document.createElement('style');st.id='v286-style';
  /* :not(#_#_#_) não exclui nada; só dá prioridade sobre as regras de impressão que escondem o que está fora da tela aberta */
  const F='html body>main.wrap>#v286-cab[data-v286]:not(#_#_#_):not(#_#_#_)';
  st.textContent=`
.company-fields .v286-campo{grid-column:span 2;max-width:330px}
.company-fields #v286Periodo{background:#f4f4f4!important;color:#161616!important;font-weight:600;cursor:default}
@media(max-width:1000px){.company-fields .v286-campo{grid-column:auto;max-width:none}}
.v286-cab{display:none}
@media print{
${F}{display:grid!important;grid-template-columns:2fr 1fr 1fr 1.35fr;gap:6px;margin:0 0 6px!important;padding:0!important;break-inside:avoid;break-after:avoid}
#v286-cab div{border:1px solid #C6C6C6;padding:4px 7px;background:#fff!important;min-width:0}
#v286-cab span{display:block;font:600 8px system-ui,-apple-system,"Segoe UI",sans-serif;color:#525252!important;text-transform:uppercase;letter-spacing:.04em}
#v286-cab b{display:block;font:600 11.5px system-ui,-apple-system,"Segoe UI",sans-serif;color:#161616!important;overflow-wrap:anywhere}
#v286-cab *,.v286-na-consulta *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
html body #v49Cab:not(#_#_#_):not(#_#_#_){display:none!important}
#v153-result>.v286-na-consulta{display:grid!important;grid-template-columns:2fr 1fr 1fr 1.35fr;gap:4px;margin:5px 0!important}
#v153-result>.v286-na-consulta div{border:1px solid #9aa8b2;border-radius:3px;padding:3px 5px;background:#fff!important;min-width:0}
#v153-result>.v286-na-consulta span{display:block;font:600 4.76px system-ui,-apple-system,"Segoe UI",sans-serif!important;color:#444!important;text-transform:uppercase;letter-spacing:.04em;line-height:1.1}
#v153-result>.v286-na-consulta b{display:block;font:700 6.3px system-ui,-apple-system,"Segoe UI",sans-serif!important;color:#111!important;line-height:1.15;overflow-wrap:anywhere}
}`;
  document.head.appendChild(st);

  /* A faixa é refeita no momento de imprimir, lendo os campos da primeira tela na hora; por isso vale o que
     estiver informado quando a impressão é pedida. Entre uma impressão e outra ela é mantida em dia a cada
     2 segundos e a cada clique (a digitação nos campos da empresa é tratada pela V25 e não chega aqui). */
  const tudo=()=>{atualizar();preparar()};
  window.addEventListener('beforeprint',()=>{atualizar(true);preparar(true,true)});
  window.addEventListener('afterprint',tirarDaConsulta);
  document.addEventListener('click',()=>setTimeout(tudo,150));
  setInterval(tudo,2000);
  atualizar(true);preparar();
  window.classificadorV286={empresa,periodo:()=>periodo(true),dia,capaExcel,quadros:()=>quadros(true),preparar:()=>preparar(true,true),atualizar:()=>atualizar(true),mostrar,ROTULO_PERIODO,SEM_CARGA,SEM_DATA};
  window.V286_CARREGADO=true;
})();
