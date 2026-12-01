/* V289 — Relógio do tempo de processamento retirado da tela. Os módulos do relógio (V262 arrastar, V269 alça,
   V280 andar sozinho e V281 recolher ao rolar) saíram da ferramenta; o módulo V155 não cria mais o relógio.
   Daqui em diante este módulo guarda só o que o módulo V281 fazia além do relógio: a ordem das camadas da
   barra do título. Com a página rolada, a barra do título e o menu ficam acima dos cabeçalhos das tabelas
   (que usam até 60; o cabeçalho congelado, V284, usa 65) e abaixo da barra de rolagem flutuante (V266, 90).
   A ordem entre barra, menu, crédito do desenvolvedor, marca e botão do menu é a mesma de antes. Não altera dados. */
(function(){
  if (window.V289_CARREGADO) return;
  const st=document.createElement('style');st.id='v289-camadas-style';
  st.textContent='html body #v123-topbar{z-index:70!important}html body #v123-sidebar{z-index:71!important}html body .v258-dev{z-index:72!important}html body .v123-header .brand{z-index:76!important}html body #v260-toggle{z-index:77!important}html body.v219-modo-consulta #v223-logo-consulta{z-index:78!important}';
  document.head.appendChild(st);
  /* posição do relógio que o navegador guardava (V262): não tem mais uso */
  try{localStorage.removeItem('classificador.v262.relogio')}catch(e){}
  window.V289_CARREGADO=true;
})();
