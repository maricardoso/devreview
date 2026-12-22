# ADR: Cadastro administrativo de membros com vinculação posterior

**Status:** Aceita

**Time:** Plataforma

**Data:** 2026-12-22

## Contexto

O DevReview permite que um usuário crie uma conta pela tela inicial. Atualmente, essa conta é criada com o papel `member` por um trigger no banco, mas sem associação a nenhum time.

Sem uma política explícita para esse estado, o usuário nasce sem acesso a dados e a administração precisa identificar quem ainda não foi vinculado. Se esse vínculo fosse solicitado durante o próprio cadastro público, seria necessário coletar informações sensíveis ou conceder privilégios de escolha a usuários que ainda não passaram por validação administrativa.

## Decisão

Somente administradores podem cadastrar novos membros pela interface administrativa e vincular esses membros a times.

A tela inicial continua oferecendo autoatendimento de cadastro de conta. Nesse fluxo:

- a conta nasce com o papel `member`;
- a conta não recebe associação automática a nenhum time;
- o usuário fica sem acesso a dados até a associação ser realizada;
- o administrador identifica a conta pendente na administração;
- o administrador vincula o usuário a um ou mais times ativos;
- o acesso passa a ficar disponível quando a associação é criada.

As contas criadas pelo fluxo público não podem escolher times nem elevar seu próprio papel.

O painel administrativo deve apresentar uma lista ou estado dedicado de usuários sem associação, indicando a pendência ao administrador. Vincular ou remover associações continua exigindo sessão administrativa e autorização RLS no banco.

## Fluxo esperado

1. O usuário acessa a tela inicial e cria a conta.
2. O banco cria o usuário, atribui `role = member` e não cria nenhuma associação.
3. O usuário entra no DevReview sem times selecionáveis e sem dados disponíveis.
4. O administrador abre a área administrativa.
5. O administrador identifica o usuário pendente.
6. O administrador seleciona um ou mais times ativos e cria as associações.
7. O usuário passa a consultar somente os times associados.

## Consequências

### Positivas

- Administradores mantêm controle sobre a participação dos usuários em times.
- Usuários não conseguem conceder a si mesmos acesso a áreas ou dados de outros times.
- Contas recém-criadas têm um estado previsível e seguro.
- O cadastro público continua simples e pode ser usado por novos usuários.
- Pendências de vinculação podem ser tratadas por uma visão administrativa explícita.

### Negativas

- Usuários recém-cadastrados não ficam operacionais imediatamente.
- Administradores precisam revisar e vincular manualmente cada conta pendente.
- Pode ser necessário definir prazo ou automação operacional para evitar contas pendentes indefinidamente.

## Segurança e autorização

- O papel `member` é atribuído pelo banco, não pelo payload enviado pelo navegador.
- Usuários comuns não podem criar nem remover `team_memberships`.
- Somente administradores podem consultar todos os usuários para vinculação.
- O administrador não pode tornar outro usuário administrador pelo formulário de associação.
- O banco permanece como autoridade final por RLS e funções protegidas.
- A interface deve ocultar ações não autorizadas, mas não depende delas como controle de segurança.

## Critérios de aceite

1. A tela inicial permite criar uma conta sem time associado.
2. Uma nova conta recebe `member` como papel padrão.
3. A conta nova não aparece em nenhum time até que um administrador crie uma associação.
4. Um usuário sem associação não consegue consultar dados privados.
5. Apenas usuários administradores conseguem criar associações pela interface administrativa.
6. O administrador consegue identificar usuários pendentes de vínculo.
7. O administrador consegue vincular um usuário a um ou mais times ativos.
8. Após o vínculo, o usuário passa a consultar somente os times associados.
9. Remover uma associação revoga o acesso subsequente ao time.
10. Um usuário comum não consegue chamar diretamente a API para vincular a si mesmo ou a terceiros.
