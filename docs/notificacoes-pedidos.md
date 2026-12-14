# Avisos de pedidos pagos

Estado verificado em produção: o sino e o relay foram publicados, e o job
`savemed-order-alerts` executou manualmente. O agendamento permanece desligado:
o teste direto chegou ao Gmail, mas o relay ainda recebe SMTP 535. Atualize a
credencial do remetente no servidor e confirme a entrega pelo relay antes de
ativar a periodicidade.

O sino da Central de pedidos consulta a caixa de notificações da conta da farmácia.
O aviso imediato na fila aberta continua independente do e-mail.
A ação **Marcar como lida** ignora acionamentos repetidos enquanto a solicitação
está em andamento. Se a gravação falhar, o aviso permanece disponível para
uma nova tentativa manual. O teste Flutter cobre esse cenário em 320 px.
Se a sessão expirar ou mudar com o diálogo aberto, os avisos da conta anterior
são ocultados, e o diálogo não envia novas ações para aquela conta.
O aviso de nova autenticação é exposto como região dinâmica de acessibilidade;
a leitura em TalkBack, VoiceOver e NVDA ainda requer teste em dispositivo.

Antes de ativar em produção, validar o relay SMTP em homologação e publicar a
versão compatível de `deploy/send-reset-email.php`. Agendar a execução periódica
de `node jobs/dispatch-paid-order-alerts.js` com acesso ao Cloud SQL e aos
segredos do relay. Fixar `ORDER_ALERTS_SINCE` como o instante ISO 8601 da ativação,
para não notificar sobre pedidos históricos. O job considera pedidos que já
chegaram ao estado pago no banco; ele não concilia pagamentos.

A chave pedido/usuário evita duplicar a notificação no app. O e-mail tem nova
tentativa após dez minutos em caso de falha; uma interrupção entre a aceitação
SMTP e a gravação pode resultar em reenvio. Aceitação SMTP não confirma entrega
na caixa. O sino não é uma notificação push do sistema.

Validação local: a suíte de integração da API passou com 26 testes em
PostgreSQL descartável. O cenário de avisos persiste um pedido pago, simula
falha SMTP, confirma que outra farmácia não recebe o aviso e verifica que a
nova tentativa não duplica a notificação. O teste HTTP (API `6bd7503`)
também confirma que outra farmácia recebe `403` ao listar avisos da conta
destinatária ou marcar um deles como lido, sem alterar o registro. A conta
destinatária consegue listar o aviso e alterar seu estado para lido.
O envio real pelo relay segue pendente.
