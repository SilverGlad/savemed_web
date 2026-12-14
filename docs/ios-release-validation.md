# Validação de release iOS

Status: pendente. O CI Windows/Chrome não compila nem executa o app iOS.

## Preparação

1. Em um Mac com Xcode e acesso ao App Store Connect, identifique o commit
   candidato e compare o bundle identifier com o da versão publicada. No
   repositório, o target Runner usa `com.bravelight.savemed` em Debug,
   Profile e Release. Não use o identificador Android nessa comparação.
2. Confirme a assinatura e escolha um número de build superior ao último
   aceito pelo App Store Connect. Distribua primeiro pelo TestFlight interno.
3. Separe um iPhone de teste com a versão publicada instalada. Para operações
   que gravam cadastro, pedido ou pagamento, use uma configuração isolada de
   homologação. Não teste com dados reais de cartão.
4. Antes de enviar ao TestFlight, abra o `Info.plist` do `Runner.app`
   dentro do arquivo `.xcarchive` (`Products/Applications/Runner.app`).
   Confirme o identificador e a versão do pacote e verifique que não há
   exceções em `NSAppTransportSecurity`. O teste automatizado verifica
   apenas o plist do repositório, não o plist gerado pelo Xcode.

## Roteiro no aparelho

- Atualize da versão publicada para a candidata sem desinstalar. Registre se
  a sessão anterior é mantida ou se o app pede login sem entrar em um ciclo.
- Valide login, saída e recuperação com uma conta QA e uma caixa controlada.
  Confirme recebimento do código, redefinição e login com a nova senha.
- Abra os cadastros de cliente e farmácia. Confira teclado, avanço e retorno
  entre etapas, preservação dos campos e mensagens de validação.
- Com VoiceOver e texto ampliado, verifique ordem de foco, nomes dos campos,
  visibilidade da senha, erros e retorno do foco ao fechar os diálogos.
- Coloque o app em segundo plano e volte. Confirme que nenhuma tela privada
  reaparece depois de sair da conta.

Registre commit, versão/build, dispositivo, iOS e resultado por cenário, sem
incluir senhas, códigos ou dados pessoais em capturas. Falhas de assinatura,
atualização, autenticação ou acessibilidade impedem promover a candidata;
mantenha a versão publicada até validar a correção.
