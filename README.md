# Emcol — Gestão

Aplicação web responsiva para gestão de funcionários, férias, EPIs e EPCs, materiais de consumo, retiradas por funcionário, veículos e abastecimentos. Os dados ficam no Supabase e são compartilhados entre os usuários autenticados.

## Preparar o Supabase

1. Crie um projeto no [Supabase](https://supabase.com/).
2. No **SQL Editor**, execute todo o conteúdo atualizado de `schema.sql`. O script é repetível e cria as tabelas, políticas de acesso e funções transacionais. Se o schema anterior já foi executado, rode a versão atualizada novamente para adicionar os módulos e vínculos novos.
3. No painel do projeto, abra **Authentication → Users** e crie uma conta para cada integrante autorizado.
4. Copie a **Project URL** e a chave pública **Publishable key** (ou chave pública `anon`) em **Project Settings → API**. Nunca use `service_role` ou uma chave secreta no navegador.

## Abrir a aplicação

Sirva a pasta como um site estático por HTTPS (por exemplo, com a extensão Live Server do VS Code para desenvolvimento). Abra a página, informe a URL do Supabase e a chave pública e entre com a conta criada pelo administrador. A conexão fica salva no armazenamento local do navegador; os cadastros e movimentações ficam no banco compartilhado. Para trocar a conexão, limpe os dados do site deste domínio no navegador e configure novamente.

## Publicar no GitHub e Vercel

Este projeto é estático e não precisa ser compilado: o `index.html` está na raiz e carrega `styles.css` e `app.js`.

1. Envie esta pasta para um repositório GitHub. Mantenha-o privado se não quiser compartilhar o código.
2. No Vercel, escolha **Add New → Project** e importe o repositório.
3. Use a pasta raiz como **Root Directory** e o preset **Other**. Não é necessário instalar dependências nem configurar um comando de build; confirme que a saída publicada inclui o `index.html` da raiz.
4. Conclua o deploy. Na primeira abertura do site, informe a Project URL e a chave pública do Supabase e entre com uma conta autorizada.

Não adicione chaves secretas ou `service_role` ao repositório nem às configurações do site. O `.gitignore` exclui arquivos `.env*` e a pasta `.vercel`; a chave pública é configurada pelo usuário no navegador.

## Uso no celular

Em telas de celular, o sistema abre uma tela simplificada somente para retiradas: EPI/EPC por funcionário ou materiais de consumo. O painel completo de cadastros e gestão permanece disponível no navegador do computador.

## Módulos disponíveis

- **Funcionários:** cadastro de nome, matrícula, cargo, setor, admissão e situação. A inativação preserva os registros relacionados.
- **Férias:** programação por funcionário, período, observações e situação (programada, aprovada, concluída ou cancelada). A duração exibida é em dias corridos; regras de aquisição, saldo legal e aprovação não são calculadas automaticamente.
- **EPIs e EPCs:** cadastro por tipo, estoque mínimo, alertas, entradas e retiradas vinculadas a funcionário.
- **Materiais e consumíveis:** estoque independente para itens como sabão e açúcar, com unidade, nível mínimo e registro de entradas e consumo.
- **Retiradas por funcionário:** histórico pesquisável por nome ou equipamento, com tipo (EPI/EPC), quantidade, data e observações. Novas saídas exigem funcionário ativo.
- **Veículos:** cadastro, placa, modelo, ano, situação e hodômetro atual.
- **Abastecimentos:** data, veículo, hodômetro, combustível, litros, preço por litro e posto. O total é calculado no banco; a quilometragem não pode diminuir.
- Autenticação Supabase e acesso compartilhado apenas por usuários autenticados.
- Atualizações de estoque e hodômetro com validação transacional no banco.

Movimentações antigas registradas apenas com nome livre continuam no histórico. O vínculo com o cadastro do funcionário passa a valer para novas retiradas.
