# Validacao Android antes de publicar

Use um aparelho de teste. Valide primeiro a versao instalada pela Play Store
e registre versao, build, modelo do aparelho e versao do Android. Use outro
aparelho ou perfil para o APK debug se a assinatura for diferente. Nao remova
o app de uso diario para instalar um APK de teste.

## APK candidato

1. Baixe o artefato `savemed-android-debug-<sha>` da execucao aprovada do
   GitHub Actions e registre o commit e a URL da execucao.
2. Compare `Get-FileHash app-debug.apk -Algorithm SHA256` com
   `app-debug.apk.sha256`. Verifique a assinatura com
   `apksigner verify --print-certs app-debug.apk`. APK debug nao substitui
   a verificacao do AAB assinado nem serve para distribuir na Play Store.
3. Para testar atualizacao sobre a versao instalada, use um candidato assinado
   e distribuido pela faixa interna. Confirme a abertura e a restauracao ou
   renovacao segura da sessao; nao use o APK debug para simular a atualizacao.

## Cenarios

- Login, logout e recuperacao: cliente e administrador de farmacia em
  homologacao. Confirme o recebimento do codigo e o login com a nova senha.
- Cadastro: cliente, nova farmacia e solicitacao para farmacia existente.
  Verifique requisitos da senha, foco e validacao de CNPJ, e confirme que a
  solicitacao nao pede senha antes da aprovacao.
- Gestor: cadastro de produto, categoria e estoque, notificacao de pedido e
  troca de senha. Use dados descartaveis; nao altere registros de producao.
- Compatibilidade: na versao publicada, teste leitura do catalogo e acesso
  aos pedidos com uma conta autorizada de teste. Nao gere cobrancas reais.
- Acessibilidade: TalkBack, fonte ampliada, teclado nativo, rotacao, areas
  seguras e retorno por gesto. Verifique foco, anuncios e ausencia de cortes.
- Rede: interrompa e restaure a conexao no catalogo e no login. Confirme que
  os envios de cadastro e checkout nao sao repetidos automaticamente.

Registre cada cenario como aprovado, reprovado ou nao executado. Nao inclua
senhas, tokens, codigos ou dados pessoais em capturas e logs. Build e checksum
aprovados nao comprovam a instalacao nem o comportamento no aparelho.

## Evidencia de empacotamento

A [execucao 49357814081](https://github.com/SilverGlad/savemed_web/actions/runs/49357814081)
passou no Windows e no Chrome para `1ebff7b`. O APK foi conferido localmente:
`com.bravelight.save_med`, versao `1.1.0+7`, certificado Android Debug e
SHA-256 `a0cf2bae112c61e1be2b7a0b4e8739cb9480f863436b4733196ebdba6fd0b923`.
Nao foi instalado; os commits locais posteriores nao fazem parte do APK.

O [artefato anterior](https://github.com/SilverGlad/savemed_web/actions/runs/49347862837)
foi conferido localmente: `com.bravelight.save_med`, versao `1.1.0+7`,
certificado Android Debug e SHA-256
`a0a290b3a93b4e159935a626c53b52ae37aa08365a9b21bbb1535d1cd22bbd28`.
O artefato nao foi instalado e nao representa o candidato mais recente.
