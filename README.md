# Emcol — Gestão

Aplicação web responsiva para gestão de funcionários, férias, EPIs e EPCs, materiais de consumo, retiradas por funcionário, veículos e abastecimentos. Os dados ficam no Supabase e são compartilhados entre os usuários autenticados.

## Preparar o Supabase

1. Crie um projeto no [Supabase](https://supabase.com/).
2. No **SQL Editor**, execute todo o conteúdo atualizado de `schema.sql`. O script é repetível e cria as tabelas, políticas de acesso e funções transacionais. Se o schema anterior já foi executado, rode a versão atualizada novamente para adicionar os módulos e vínculos novos.
3. No painel do projeto, abra **Authentication → Users** e crie uma conta para cada integrante autorizado.
4. Copie a **Project URL** e a chave pública **Publishable key** (ou chave pública `anon`) em **Project Settings → API**. Nunca use `service_role` ou uma chave secreta no navegador.

## Abrir a aplicação

Sirva a pasta como um site estático por HTTPS (por exemplo, com a extensão Live Server do VS Code para desenvolvimento). Se a configuração central não estiver definida no Vercel, informe a URL do Supabase e a chave pública; nesse caso, a conexão fica salva somente neste navegador. Para trocar a conexão local, limpe os dados do site deste domínio no navegador.

## Publicar no GitHub e Vercel

Este projeto é estático e não precisa ser compilado: o `index.html` está na raiz e carrega `styles.css` e `app.js`.

1. Envie esta pasta para um repositório GitHub. Mantenha-o privado se não quiser compartilhar o código.
2. No Vercel, escolha **Add New → Project** e importe o repositório.
3. Use a pasta raiz como **Root Directory** e o preset **Other**. Não é necessário instalar dependências nem configurar um comando de build; confirme que a saída publicada inclui o `index.html` da raiz.
4. Em **Settings → Environment Variables**, cadastre `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` para Production (e Preview, se necessário) e faça um novo deploy. Use somente a chave pública `publishable`/`anon`.
5. Abra o site em qualquer dispositivo e entre com uma conta autorizada. A configuração será carregada automaticamente pelo endpoint `/api/config`.

O endpoint `/api/config` entrega somente a URL do projeto e a chave pública necessária ao navegador; esses valores são públicos por natureza. Nunca configure nem exponha uma chave `service_role` ou `sb_secret_`. O `.gitignore` exclui arquivos `.env*` e a pasta `.vercel`.

## Uso no celular

Em telas de celular, use a navegação no topo para alternar entre **Retirada** (EPI/EPC por funcionário ou materiais) e **Ponto** (entrada, início/fim do intervalo e saída). O painel completo de cadastros e gestão permanece disponível no computador.

## Módulos disponíveis

- **Funcionários:** cadastro de nome, matrícula, cargo, setor, admissão e situação. A inativação preserva os registros relacionados.
- **Importação de funcionários:** envie CSV com prévia e validação por linha; matrículas duplicadas são rejeitadas. O modelo baixável usa `nome;matricula;cargo;setor;data_admissao;status`, e as datas aceitas são `DD/MM/AAAA` ou `AAAA-MM-DD`.
- **Controle de ponto:** registre pelo celular entrada, início/fim do intervalo e saída; o painel permite consultar as marcações por funcionário e data. O banco valida a sequência e grava o horário do servidor.
- **Férias:** programação por funcionário, período, observações e situação (programada, aprovada, concluída ou cancelada). A duração exibida é em dias corridos; regras de aquisição, saldo legal e aprovação não são calculadas automaticamente.
- **EPIs e EPCs:** cadastro por tipo, estoque mínimo, alertas, entradas e retiradas vinculadas a funcionário.
- **Materiais e consumíveis:** estoque independente para itens como sabão e açúcar, com unidade, nível mínimo e registro de entradas e consumo.
- **Retiradas por funcionário:** histórico pesquisável por nome ou equipamento, com tipo (EPI/EPC), quantidade, data e observações. Novas saídas exigem funcionário ativo.
- **Veículos:** cadastro, placa, modelo, ano, situação e hodômetro atual.
- **Abastecimentos:** data, veículo, hodômetro, combustível, litros, preço por litro e posto. O total é calculado no banco; a quilometragem não pode diminuir.
- Autenticação Supabase e acesso compartilhado apenas por usuários autenticados.
- Atualizações de estoque e hodômetro com validação transacional no banco.

Movimentações antigas registradas apenas com nome livre continuam no histórico. O vínculo com o cadastro do funcionário passa a valer para novas retiradas.

O ponto identifica o funcionário pela seleção feita no aparelho; não há vínculo com login individual nesta versão. O módulo registra eventos, mas não permite ajustes, apuração de horas extras ou cálculo de folha e não substitui uma solução de ponto com validação legal. Revise as marcações antes de usá-las em processos oficiais.
