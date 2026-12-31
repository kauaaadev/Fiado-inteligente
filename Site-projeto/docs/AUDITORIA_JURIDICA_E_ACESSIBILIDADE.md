# Auditoria jurídica, de acessibilidade e de conteúdo

Data da revisão: 27/12/2026  
Escopo: `Site-projeto/` no branch `cursor/complete-fiado-mvp-35d9`  
Este texto registra o que o aplicativo já faz e o que o responsável ainda precisa resolver antes do lançamento público. Não substitui parecer de advogado.

## 1. Medidas já implementadas

### 1.1 Privacidade, LGPD e cookies

- Páginas públicas `/privacidade`, `/lgpd`, `/termos` e `/reembolso`, acessíveis com ou sem login.
- Consentimento LGPD obrigatório no cadastro, com versão e data nos metadados do usuário.
- Portal LGPD com exportação JSON e exclusão só depois de digitar `EXCLUIR`.
- Banner de cookies com **Aceitar todos**, **Apenas essenciais** e **Preferências**. A escolha fica no navegador com versão e data.
- Cookies essenciais: sessão de autenticação e preferência de tema.
- Google AdSense só entra depois da escolha de cookies, só no plano Grátis, e só nas telas `/` e `/clientes`.
- Se a pessoa aceitar só os cookies essenciais, o AdSense usa anúncio não personalizado.
- Planos VIP e Loja Pro, inclusive no teste, não mostram anúncio e não carregam o script do AdSense.
- Não há Google Analytics, pixel de rede social, Hotjar ou outro rastreador de audiência no código.
- O cadastro pede e-mail e senha. O fiado pede nome, WhatsApp, produto, valor, data e observação. A assinatura guarda plano, teste, método mascarado e faturas. Não há coleta de número completo de cartão nem CVV.
- RLS no Supabase com `auth.uid() = user_id`, descrito nas migrations `0002` e `0003`. Esta auditoria não alterou `0003_lgpd_and_security.sql`.

### 1.2 Consumidor, cancelamento e cobrança

- Página `/reembolso` com direito de arrependimento de 7 dias (CDC, art. 49), cancelamento do teste de 30 dias sem cobrança e cancelamento da renovação automática.
- Links para essa política no rodapé, em `/termos` e em `/pagamentos`.
- A mensagem pronta do WhatsApp é um lembrete educado, informa o saldo e pede para desconsiderar se o valor já foi pago.
- Contatos e dados da empresa aparecem como marcadores `[PREENCHER: ...]` até o responsável informar os dados reais.

### 1.3 Acessibilidade

- Link **Pular para o conteúdo principal** no início da página.
- Contorno `:focus-visible` de alto contraste em botões, links, campos, seletores, caixas de seleção e no seletor de tema, nos temas claro e escuro.
- Modais com `role="dialog"`, `aria-modal="true"`, título associado, fechamento pela tecla Escape e foco preso enquanto o modal está aberto.
- Aviso do VIP e banner de cookies com `role="dialog"` e `aria-label`. Escape fecha o aviso do VIP. No banner de cookies, Escape só sai do painel de preferências; a escolha dos cookies continua obrigatória.
- Campos com erro usam `aria-invalid` e mensagem associada.
- Textos muted, selos e botões principais foram conferidos contra WCAG AA nos dois temas. Botões desabilitados deixaram de usar só transparência, para o texto continuar legível.

### 1.4 Conteúdo e direitos autorais

- Não há depoimentos, notas de clientes, números de “milhares de lojas” ou outras provas sociais inventadas.
- Não há fotos, logotipos de terceiros ou arquivos de imagem além do favicon próprio do projeto.
- Os textos da interface estão em português do Brasil.
- Dados de exemplo existem só no modo de desenvolvimento `?preview=1` e não entram no build de produção.

## 2. Riscos que o responsável precisa resolver antes do lançamento

1. **Identificação da empresa.** Preencher razão social, CPF ou CNPJ, endereço completo, e-mail de atendimento, e-mail de reembolso e e-mail do encarregado/DPO. Hoje esses campos estão como `[PREENCHER: ...]`.
2. **Revisão jurídica formal.** Um advogado precisa revisar Privacidade, LGPD, Termos, Reembolso, cookies e o fluxo de assinatura antes de publicar.
3. **Gateway de pagamento.** Mercado Pago, Stripe ou Asaas ainda não estão ligados de ponta a ponta. Os termos do provedor, a nota fiscal, o estorno e o comprovante precisam seguir o contrato real.
4. **Google AdSense.** Só ativar depois da aprovação da conta, da política de privacidade do Google, do arquivo `ads.txt` se exigido, e da conferência de que anúncio não aparece em tela de login, pagamento ou páginas legais.
5. **CDC art. 42.** O lembrete do WhatsApp é só um modelo. A loja continua responsável por não constranger o cliente, não cobrar em horário abusivo e não expor a dívida a terceiros.
6. **LGPD operacional.** Definir prazo de resposta ao titular, canal oficial do encarregado, contrato com o Supabase e rotina de backup. A exclusão da conta no Auth do Supabase ainda depende de processo operacional do responsável.
7. **Cookies e transferência internacional.** Google Fonts e, quando ligado, o AdSense enviam dados técnicos do navegador a servidores do Google. Isso precisa constar da política final e da base legal escolhida pelo responsável.
8. **Acessibilidade contínua.** Esta passagem cobre teclado, foco, contraste dos tokens principais e ARIA dos diálogos. Ainda vale um teste com leitor de tela e com usuário real antes do lançamento.
9. **Hospedagem e CSP.** Confirmar se o ambiente de produção (Vercel ou Docker/nginx) aplica os mesmos cabeçalhos de segurança do `nginx.conf`.
10. **Placeholders de contato.** Enquanto os e-mails `.local` ou os marcadores `[PREENCHER]` permanecerem, o canal de privacidade e reembolso não está pronto para o público.

## 3. O que esta auditoria não fez

- Não alterou `Site-projeto/supabase/migrations/0003_lgpd_and_security.sql`.
- Não ligou gateway de pagamento real nem conta AdSense real.
- Não substitui registro de marca, contrato social ou política interna de atendimento.
