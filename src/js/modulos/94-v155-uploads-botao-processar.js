/* V155 — Botão PROCESSAR na Base de IBS/CBS e status discreto da validação em lote.
   V289 — O relógio do tempo de processamento (cronômetro flutuante) foi retirado da tela: este módulo não cria mais o
   relógio nem acompanha o tempo. O andamento e o tempo da carga continuam no quadro de processamento
   ("Processando X de Y arquivos" e "Concluído: ... em N s"). Não altera dados. */
(function(){
 const css=document.createElement('style');css.textContent=`/* V211 — O layout da validação em lote é definido pelo módulo de cabeçalho; este módulo mantém apenas o status discreto. */.v137-upload-status{display:none!important}.v155-process{padding:8px 12px!important;border:1px solid #ff761c!important;border-radius:7px!important;background:#ff761c!important;color:#16120e!important;font:800 11px system-ui!important;cursor:pointer}@media(max-width:700px){.v137-uploads{flex-wrap:wrap!important}}`;document.head.appendChild(css);
 const actions=document.querySelector('#items .actions');if(actions&&!document.getElementById('v155-process')){const button=document.createElement('button');button.id='v155-process';button.type='button';button.className='v155-process';button.textContent='PROCESSAR';button.onclick=()=>document.querySelector('.tab[data-tab="processar"]')?.click();actions.insertBefore(button,document.getElementById('tableInfo'))}
})();
