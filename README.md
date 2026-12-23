# Bourbon Nutrição — Portal de comunicação 2027 · v12.0

## Como abrir

1. Mantenha as pastas do portal juntas e abra index.html no navegador. O portfólio aparece na entrada.
2. Abra **Cronograma** pelo botão lateral, no alto à direita. O botão **Guia fotográfico**, junto dele, abre `guia-fotografico/index.html`. No cronograma, o botão **Entrar para editar** leva ao app da planilha.
3. A rota /#admin exibe a tela reservada de administração.
4. Para abrir via HTTP local, execute python -m http.server 8080 --bind 127.0.0.1 e acesse http://127.0.0.1:8080/.

## Organização
- index.html abre o portfólio e a rota reservada de administração.
- `identidade-visual/index.html`: endereço anterior do portfólio, com redirecionamento para a entrada.
- `cronograma/index.html`: central anual otimizada, independente e com mídias incorporadas.
- `dados/`: base editorial consolidada, banco mestre, calendário, stories e auditoria.
- `materiais/`: kit de produção, organizado por publicação, com PNG, SVG, textos, referências de marca, manual de captação e animação MP4.
- `RELATORIO_TESTES.txt`: verificações efetivamente executadas e pendências.

## Uso editorial
Selecione uma publicação pelo calendário, revise seu conteúdo, importe as mídias na gestão, registre aprovação visual e técnico-científica e confirme a habilitação profissional. Use o editor para ajustes e o módulo de backup regularmente. Os dados do calendário são propostas e as datas podem ser deslocadas. O SVG pode ser rasterizado pelo navegador; o PNG original encontra-se em materiais. As peças com chamadas à ação revisadas ainda precisam de conferência visual.

## Armazenamento e hospedagem
Registros e mídias importadas ficam no navegador/origem. Exporte backup antes de trocar de computador, navegador, endereço ou versão. O portal não inclui login ou sincronização. Inclua a pasta interface/ ao hospedar o portal. Para hospedagem estática, envie `index.html`, `identidade-visual/` e `cronograma/` mantendo os caminhos; mantenha dados e materiais em local privado, salvo autorização do cliente. Não publique o planejamento interno em repositório ou site público sem autorização. GitHub Pages e hospedagem estática não acrescentam autenticação por si só; use controle de acesso do provedor ou ambiente privado. Não há envio automático ao Instagram.

## Aprovação
A entrega é técnica, não uma aprovação clínica. Confirme CRN ativo, habilitação para atendimento remoto quando aplicável, revisão científica e consentimento para uso de imagem. Não compartilhe dados pessoais de saúde de seguidores ou pacientes.
