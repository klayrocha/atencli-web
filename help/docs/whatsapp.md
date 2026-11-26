---
title: "Conectar o WhatsApp Business"
description: "Passo a passo com imagens para conectar o WhatsApp da clínica ao Atenclin pela janela oficial da Meta."
last_update:
  date: 2026-11-26
---

import TutorialImage from '@site/src/components/TutorialImage';

O Atenclin usa a **conexão oficial da Meta** (API de Nuvem do WhatsApp). Você não precisa copiar códigos, tokens ou chaves: tudo é feito em uma janela segura da Meta, e o Atenclin recebe os dados da conexão automaticamente.

## Antes de começar, você vai precisar de

- [ ] **Uma conta do Facebook com acesso de administrador à empresa da clínica.** É a conta que administra o Portfólio Empresarial (antigo Gerenciador de Negócios). Se a clínica ainda não tiver um, dá para criar durante a conexão.
- [ ] **Um número de telefone para o WhatsApp da clínica.** Ele precisa receber SMS ou ligação, e o aparelho deve estar com você para receber o código.
- [ ] **O nome que os pacientes vão ver.** Em geral é o nome da clínica, do jeito que aparece na fachada ou no site.
- [ ] **Pop-ups liberados no navegador.** A Meta abre uma janela separada.
- [ ] **Perfil de administrador ou gestor no Atenclin.** Outros perfis conseguem ver o status, mas não conectar.
- [ ] **Uma forma de pagamento (opcional).** A Meta pede um cartão para iniciar conversas com pacientes em grande volume, mas você pode pular essa etapa e cadastrar depois.

:::tip Tempo estimado: cerca de 10 minutos
Deixe tudo à mão antes de abrir a janela da Meta. Depois que ela abre, o Atenclin aguarda a conclusão por até **5 minutos**.
:::

:::info Por que aparece “Assistente Clínico Inteligente”?
É o nome do aplicativo do Atenclin cadastrado na Meta. Quando a janela pedir acesso para o **Assistente Clínico Inteligente**, é o Atenclin. Pode seguir com tranquilidade.
:::

## Passo a passo

### Passo 1 de 6 · Abra a janela da Meta {#passo-1}

No Atenclin, abra o passo **WhatsApp** da configuração e clique em **Conectar WhatsApp Business**. Se a Meta pedir, entre com a conta do Facebook que administra a empresa da clínica. Na tela **Conecte sua conta facilmente a Atenclin**, clique em **Continuar**.

<TutorialImage
  src="/img/whatsapp-tutorial/01-apresentacao.png"
  alt="Janela da Meta com o título 'Conecte sua conta facilmente a Atenclin', a lista do que você poderá fazer e os botões Cancelar e Continuar"
/>

:::warning Atenção
Se nada abrir ao clicar, o navegador provavelmente bloqueou a janela. Libere os pop-ups do site do Atenclin (ícone na barra de endereço) e clique em **Conectar WhatsApp Business** de novo.
:::

### Passo 2 de 6 · Informe e confirme o número {#passo-2}

No campo **Telefone**, escolha **Insira um novo número de telefone**, mantenha **BR +55** e digite o número com DDD. Em **Escolha como deseja verificar seu número**, marque **SMS** ou **Ligação telefônica** e clique em **Avançar**. Em seguida, digite o código que chegou no celular.

<TutorialImage
  src="/img/whatsapp-tutorial/02-numero-de-telefone.png"
  alt="Tela 'Adicione seu número de telefone do WhatsApp' com o campo Telefone, o código do país BR +55, o número com DDD e as opções de verificação SMS e Ligação telefônica"
/>

:::warning Atenção
- Se o número já estiver em uso no aplicativo WhatsApp ou WhatsApp Business, a Meta mostra as opções disponíveis para ele. Leia com calma antes de confirmar, porque a mudança afeta o uso do número no aplicativo.
- O código que chega por SMS ou ligação serve só para esta tela. Ele **não** é o PIN do WhatsApp.
:::

### Passo 3 de 6 · Escolha a empresa e a conta do WhatsApp {#passo-3}

Em **Portfólio empresarial**, selecione a empresa da clínica. Em **Conta do WhatsApp**, selecione a conta que vai ser usada no atendimento. Se ainda não existir, escolha a opção de criar uma nova. Depois, clique em **Avançar**.

<TutorialImage
  src="/img/whatsapp-tutorial/03-portfolio-e-conta.png"
  alt="Tela 'Selecione os ativos de negócios para compartilhar' com as listas Portfólio empresarial e Conta do WhatsApp preenchidas e o botão Avançar"
/>

:::warning Atenção
Se a empresa da clínica não aparecer na lista, a conta do Facebook usada não é administradora dela. Peça acesso de administrador a quem gerencia o portfólio ou entre com outra conta.
:::

### Passo 4 de 6 · Defina o nome de exibição {#passo-4}

Em **Display name** (nome de exibição), digite o nome que os pacientes vão ver no WhatsApp, por exemplo o nome da clínica. Quando aparecer o símbolo verde ao lado do campo, clique em **Avançar**.

<TutorialImage
  src="/img/whatsapp-tutorial/04-nome-de-exibicao.png"
  alt="Tela 'WhatsApp Business display name' com o campo Display name preenchido e marcado como válido"
/>

:::warning Atenção
A Meta analisa o nome e pode recusá-lo se ele não tiver relação com a clínica, se usar só palavras genéricas ou se tiver excesso de letras maiúsculas e emojis. Confira as [diretrizes de nome de exibição da Meta](https://www.facebook.com/business/help/757569725593362) pelo link **diretrizes de nomenclatura** da própria tela.
:::

### Passo 5 de 6 · Revise e autorize o acesso {#passo-5}

A Meta mostra o que será compartilhado com o Atenclin: a **Empresa**, a **WhatsApp account** e a **Messaging account**. Com isso, o Atenclin consegue receber e responder as conversas da clínica. Confira se são a empresa e a conta certas e clique em **Avançar**.

<TutorialImage
  src="/img/whatsapp-tutorial/05-permissoes.png"
  alt="Tela 'Reveja o que você vai compartilhar' com a empresa, a conta do WhatsApp, a conta de mensagens e a lista de permissões"
/>

### Passo 6 de 6 · Conclua e volte ao Atenclin {#passo-6}

A tela **Sua conta está conectada a Atenclin** confirma que a Meta criou a conexão. Para terminar agora, clique em **Pular e concluir a configuração**. A forma de pagamento pode ser cadastrada depois. A janela fecha e você volta ao Atenclin.

<TutorialImage
  src="/img/whatsapp-tutorial/06-conta-conectada.png"
  alt="Tela 'Sua conta está conectada a Atenclin' com os ativos criados com sucesso, o aviso sobre forma de pagamento e os botões Pular e concluir a configuração e Adicionar forma de pagamento"
/>

De volta ao Atenclin, confira o painel **Status do WhatsApp Business**: ele deve mostrar **Conectada**, com o **Nome verificado** e o **Número conectado**. Depois, envie uma mensagem de teste para o número da clínica e veja se ela aparece em **Conversas**.

:::important Confirme no Atenclin
A tela de sucesso da Meta, sozinha, não garante que o Atenclin salvou a conexão. Se o status continuar **Não configurada**, veja [O status continua “Não configurada”](#status-nao-muda).
:::

## Problemas comuns

### A janela da Meta não abre
O navegador bloqueou o pop-up. Libere os pop-ups do site do Atenclin na barra de endereço e clique em **Conectar WhatsApp Business** novamente.

### Apareceu “O tempo para conectar expirou” {#tempo-expirou}
O Atenclin espera até 5 minutos pela janela da Meta. Feche a janela, deixe o celular e os dados à mão e comece de novo. Na nova tentativa, selecione o mesmo portfólio, a mesma conta e o mesmo número, caso já tenham sido criados.

### O status continua “Não configurada” {#status-nao-muda}
Isso acontece quando a janela da Meta é fechada antes do fim ou quando o tempo expira. Clique em **Conectar WhatsApp Business** e refaça o fluxo, escolhendo os mesmos dados. Se o erro continuar, anote a mensagem exibida e o horário da tentativa.

### A empresa ou a conta do WhatsApp não aparecem
A conta do Facebook usada não tem acesso de administrador ao portfólio da clínica. Peça esse acesso a quem administra a empresa na Meta ou entre com a conta certa.

### O número já está em uso no aplicativo WhatsApp
Leia as opções que a Meta apresenta para esse número antes de confirmar. Se preferir não mexer no número atual, use outro número que receba SMS ou ligação.

### O código de verificação não chegou
Confira se o número tem DDD e se o celular tem sinal. Aguarde alguns minutos e peça o código novamente, ou troque para **Ligação telefônica**.

### O nome de exibição foi recusado ou está em análise
Use um nome ligado à clínica, sem excesso de letras maiúsculas ou emojis. Siga as [diretrizes de nome de exibição da Meta](https://www.facebook.com/business/help/757569725593362).

### O Atenclin pediu o “PIN do WhatsApp”
É o PIN de 6 dígitos da verificação em duas etapas do número, não o código do SMS. Informe o PIN no campo que apareceu na tela e clique em **Conectar WhatsApp Business** de novo.

### O botão Conectar está desabilitado
Somente administradores e gestores podem conectar ou alterar o WhatsApp. Peça a um deles para fazer a conexão. Confira também se a assinatura está ativa.

## Pausar ou ativar
Com o WhatsApp conectado, a tela oferece **Pausar integração** ou **Ativar integração**. Confira o status depois da ação. Pausar no Atenclin não exclui a conta na Meta.

## Veja também
[Conversas e atendimento humano](./conversas.md) · [Acompanhamento automático](./acompanhamento-automatico.md) · [Resolver problemas comuns](./problemas-comuns.md)
