# Bourbon Nutrição — Portal de comunicação 2027 · v12.0

## Como abrir
1. Extraia todo o ZIP em uma pasta.
2. Abra `index.html` (Chrome ou Edge). Os dois botões apontam para `identidade-visual/index.html` e `cronograma/index.html`.
3. Para voltar ao portal use o botão Voltar do navegador.
4. Se o navegador restringir armazenamento ou downloads por arquivo local, abra um terminal na pasta extraída e execute `python -m http.server 8080 --bind 127.0.0.1` (Python 3 instalado). Abra http://127.0.0.1:8080/ no mesmo computador. Mantenha o terminal aberto durante o uso.

## Organização
- `index.html`: landing page.
- `identidade-visual/index.html`: portfólio original, preservado byte a byte.
- `cronograma/index.html`: central anual otimizada, independente e com mídias incorporadas.
- `dados/`: base editorial consolidada, banco mestre, calendário, stories e auditoria.
- `materiais/`: kit de produção, organizado por publicação, com PNG, SVG, textos, referências de marca, manual de captação e animação MP4.
- `RELATORIO_TESTES.txt`: verificações efetivamente executadas e pendências.

## Uso editorial
Selecione uma publicação pelo calendário, revise seu conteúdo, importe as mídias na gestão, registre aprovação visual e técnico-científica e confirme a habilitação profissional. Use o editor para ajustes e o módulo de backup regularmente. Os dados do calendário são propostas e as datas podem ser deslocadas. O SVG pode ser rasterizado pelo navegador; o PNG original encontra-se em materiais. As peças com chamadas à ação revisadas ainda precisam de conferência visual.

## Armazenamento e hospedagem
Registros e mídias importadas ficam no navegador/origem. Exporte backup antes de trocar de computador, navegador, endereço ou versão. O portal não inclui login ou sincronização. Para hospedagem estática, envie `index.html`, `identidade-visual/` e `cronograma/` mantendo os caminhos; mantenha dados e materiais em local privado, salvo autorização do cliente. Não publique o planejamento interno em repositório ou site público sem autorização. GitHub Pages e hospedagem estática não acrescentam autenticação por si só; use controle de acesso do provedor ou ambiente privado. Não há envio automático ao Instagram.

## Aprovação
A entrega é técnica, não uma aprovação clínica. Confirme CRN ativo, habilitação para atendimento remoto quando aplicável, revisão científica e consentimento para uso de imagem. Não compartilhe dados pessoais de saúde de seguidores ou pacientes.
