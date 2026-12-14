# Operacao administrativa

## Permissoes

- `app_admin`: administra todas as farmacias, solicitacoes e configuracoes.
- `pharmacy_admin`: administra catalogo, estoque, promocoes, pedidos e usuarios
  somente da propria farmacia.
- `pharmacy_user`: nao acessa o painel enquanto nao existir uma matriz granular
  de permissoes. Esta decisao evita conceder privilegios por inferencia.

A API sempre aplica papel e `PHARMACY_ID`; ocultar um controle no frontend nao e
considerado autorizacao.

## Redefinição de senha

Use a ação de redefinir senha na lista de usuários quando for necessário
alterar a senha diretamente pelo gestor. O administrador geral pode atuar
entre farmácias; o administrador de farmácia segue o escopo imposto pela API.
Comunique a nova senha ao titular por um canal seguro e não a inclua em
chamados ou registros de auditoria.

Em PostgreSQL descartável, um administrador de outra farmácia recebeu 403.
A redefinição pelo administrador geral permitiu o login com a senha nova e
gerou um único evento com o autor, a conta afetada, a farmácia e o ID da
requisição, sem armazenar a senha no evento. Essa validação não dependeu de
e-mail e não comprova o envio de códigos pelo relay de produção.

## Exclusao e historico

O painel de usuários oferece inativação, não exclusão individual. Produtos,
estoque, categorias e promoções exigem confirmação antes da remoção.
Para farmácias, consulte [inativação e exclusão definitiva](#inativação-e-exclusão-de-farmácias).

## Estorno

Somente pedido pago e ainda ativo pode ser estornado. A interface mostra
farmacia, total, estados e entrega, exige justificativa de 10 a 500 caracteres e
envia a operacao para a rota dedicada. A API registra motivo, administrador,
data e evento de auditoria.

## Repeticao de requisicoes

O cliente nao repete automaticamente mutacoes. Isso evita duplicar cadastros,
pedidos, convites ou estornos em conexoes instaveis. Repeticao automatica fica
restrita a uma futura implementacao com idempotency keys; hoje listas oferecem
uma acao explicita de nova tentativa.

## Inativação e exclusão de farmácias

Use **Inativar** para retirar uma farmácia da vitrine sem apagar seu
histórico. O gestor mostra **Excluir definitivamente** apenas para o
administrador geral e apenas em farmácias já inativas. A confirmação
identifica a farmácia pelo nome e ID e informa que dados vinculados,
incluindo pedidos e contas administrativas, podem ser removidos.
O aviso pode ser rolado em telas pequenas. Um novo acionamento na mesma
lista é ignorado enquanto a confirmação ou a exclusão estiver em andamento.
O teste de interface verifica o aviso, o cancelamento sem envio e o envio
de um único ID após a confirmação, com um serviço simulado.

Antes de confirmar uma exclusão em produção, verifique o alvo, os
vínculos e a existência de um backup recuperável. Se a API rejeitar por
vínculos externos, não contorne a proteção com exclusão direta no banco.
Depois da ação, confirme a ausência da farmácia no gestor.

A suíte da API passou com 25 testes em PostgreSQL descartável: o cenário
de exclusão verificou a rejeição para farmácia ativa, a remoção da farmácia
inativa e da conta vinculada e a preservação da outra farmácia e do
administrador executor. Não é uma validação de todos os dados de produção.
