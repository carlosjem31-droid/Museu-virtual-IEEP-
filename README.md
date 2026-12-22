# Museu Digital do IEEP — segunda cópia de teste para Render

Esta é uma cópia independente para testar alterações em um segundo serviço Render com um projeto Supabase separado e fotos no Cloudflare R2. O serviço Render atualmente publicado e seu banco não devem ser alterados por meio desta pasta.

Manual de uso para a professora: [MANUAL_DA_PROFESSORA.md](./MANUAL_DA_PROFESSORA.md).

## Executar localmente

Requisitos: Node.js e npm.

```powershell
npm install
npm run dev
```

As variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` precisam estar definidas no `.env.local`. Para testar com outra conta, use as credenciais do projeto Supabase de teste, não as do projeto em produção.

## Publicar a cópia de teste no Render

Esta pasta não contém o histórico Git do projeto original. Publique-a em um repositório GitHub separado e, no Render, crie um Blueprint a partir desse repositório. O arquivo `render.yaml` cria um serviço com nome próprio (`museu-digital-ieep-teste-r2`), compila o cliente Vite e o servidor Express e inicia o serviço pela porta fornecida pelo Render. Não conecte nem substitua o serviço Render que já está publicado.

Cadastre no novo serviço Render:

- `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` — necessárias no build do site.
- `SUPABASE_SERVICE_ROLE_KEY` — necessária somente no servidor para o fluxo seguro de primeiro acesso; **não** use o prefixo `VITE_`.
- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME` e `R2_PUBLIC_BASE_URL` — credenciais server-side e domínio público configurado do bucket Cloudflare R2.
- `APP_BASE_URL` — URL principal do novo serviço Render, por exemplo `https://museu-digital-ieep-teste-r2.onrender.com`, para os links de definição de senha.
- `AI_CHAT_ENABLED=false` — mantém o chat desativado. Para ativá-lo, configure `AI_CHAT_ENABLED=true` e `GEMINI_API_KEY`.

Depois, inclua a URL do novo Render em Supabase Authentication → URL Configuration → Site URL e Redirect URLs. Nunca publique `.env.local` nem a chave `service_role`.

Na área administrativa, prefira publicar vídeos com um link do YouTube ou Vimeo. Eles serão reproduzidos incorporados no próprio site; arquivos enviados ao bucket `ieep-videos` continuam consumindo egress do Supabase quando assistidos.

## Preparar fotos no Cloudflare R2

Os registros e URLs das imagens continuam no Supabase; os novos arquivos de imagem são enviados diretamente ao R2 por URL assinada de curta duração. Crie um bucket R2, associe um domínio HTTPS público (por exemplo, `images.seudominio.org`) e configure CORS no bucket para permitir `PUT`, `GET` e `HEAD` a partir do domínio `onrender.com` do novo serviço, com o cabeçalho `Content-Type`. No Render, configure as variáveis `R2_*` e `SUPABASE_SERVICE_ROLE_KEY` como segredos do servidor; nunca use prefixo `VITE_` nessas chaves.

Para migrar as fotos existentes, primeiro restaure os dados no Supabase de teste e configure localmente as variáveis `SUPABASE_MEDIA_SOURCE_*`, `SUPABASE_MEDIA_TARGET_*` e `R2_*` no `.env.local`. A origem deve ser o Supabase atual (somente leitura pela ferramenta); o destino deve ser o Supabase de teste ligado ao novo serviço Render. O script recusa projetos de origem e destino iguais.

```powershell
npm run migrate:r2:dry
npm run migrate:r2:apply
```

O primeiro comando apenas lista imagens e estima quantos registros seriam atualizados. Revise a saída antes de executar o segundo. A migração copia as imagens dos buckets `ieep-imagens` e `ieep-videos`, reescreve referências nas tabelas da aplicação do Supabase de teste e **não apaga os arquivos da origem**. O script não migra arquivos de vídeo nem assets locais já empacotados no site; vídeos deixados no Supabase continuam consumindo egress quando reproduzidos. Valide imagens e permissões no site de teste antes de qualquer limpeza manual.

## Preparar um Supabase de teste em outra conta

1. Crie um projeto Supabase novo na outra conta e mantenha o projeto atual intacto.
2. Configure no novo serviço Render `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` com os valores do projeto de teste. Cadastre também `SUPABASE_SERVICE_ROLE_KEY` somente como variável secreta do servidor.
3. Configure a URL do novo Render em `APP_BASE_URL` e adicione essa URL em Supabase Authentication → URL Configuration → Site URL e Redirect URLs.
4. O dump `museu-completo-*.dump` é um backup PostgreSQL, não deve ser enviado inteiro pelo SQL Editor nem restaurado sobre o banco de produção. A restauração no projeto novo deve ser feita com cuidado, limitando-a aos objetos da aplicação e verificando os schemas gerenciados pelo Supabase.
5. Recrie o bucket `ieep-videos` e suas políticas no projeto de teste. Para fotos, use o fluxo Cloudflare R2 descrito acima; os arquivos binários de imagens e vídeos não estão dentro do dump.
6. Crie/convide as contas administrativas no novo projeto e configure os papéis/permissões. Não presuma que as contas de autenticação do projeto atual foram transferidas pelo dump.

Faça a validação completa no novo serviço Render com o projeto de teste antes de apontar qualquer versão pública para ele. Não cole chaves secretas em conversas, repositórios ou código do navegador.

## Preparar o banco do projeto de teste

O dump foi feito do banco inteiro. Para migrar para Supabase, não restaure cegamente todos os schemas gerenciados pelo Supabase: primeiro restaure apenas os objetos da aplicação no schema `public`, confira as tabelas e políticas no projeto novo e só então valide o site. Não use o SQL Editor para importar o `.dump`. Mantenha o projeto antigo intacto durante o teste.

Os scripts SQL incluídos nesta cópia estão em `supabase\`. São complementos opcionais: confira o conteúdo e o estado do banco novo antes de executar qualquer script, pois o dump pode já conter as mesmas tabelas ou políticas. Não execute scripts de limpeza de duplicados em um banco novo sem antes revisar exatamente quais linhas seriam removidas.

Não execute novamente scripts de renomeação já aplicados. Preserve `registros_site` como cópia de segurança até confirmar que os dados aparecem corretamente no site.

No painel, entre com a conta Supabase Auth existente `joana@ieep.com`, já marcada como `super_admin`, para importar o conteúdo estático que ainda não exista. O projeto não cria nem altera essa conta. A importação usa os IDs dos registros e não sobrescreve linhas já existentes. As contas de colaboradores e o papel `curator` são gerenciados em Supabase Authentication; o painel guarda apenas seus nomes, e-mails, permissões e situação.

Os buckets compartilhados esperados são `ieep-imagens` e `ieep-videos`. Uploads e alterações dependem das políticas RLS/Storage previamente configuradas no Supabase.

Para habilitar a seção **Biblioteca de imagens não utilizadas**, execute `supabase\biblioteca-imagens-nao-utilizadas.sql` uma vez no SQL Editor. A seção, exclusiva da superadmin, compara imagens dos buckets com referências encontradas nos dados do site; imagens usadas fora dessas referências podem aparecer como não utilizadas. A exclusão é permanente e exige confirmação.

Para habilitar a aba **Moderação de depoimentos**, execute `supabase\moderacao-depoimentos-superadmin.sql` uma vez no SQL Editor. O script mantém o envio público como pendente, a leitura pública somente de relatos aprovados e restringe aprovação, recusa e exclusão à superadmin.

O painel administrativo é organizado em botões por área; ao selecionar uma opção, abre-se apenas o formulário correspondente. A superadmin pode editar nome, cargo, título, biografia e foto do diretor atual, além das três imagens do carrossel. As áreas de diretores históricos e linha do tempo permitem atualizar textos e fotos e cadastrar novos registros. Também é possível editar biografia/período/foto das mulheres e título/descrição de vídeos já publicados, ou trocar o arquivo de um vídeo existente. Para alterar a imagem panorâmica de uma sala, selecione a sala na lista de fotos 360° e envie um panorama equiretangular 2:1; a aplicação grava a substituição nas configurações públicas do site, sem remover a imagem original da sala.

A área **Textos do site**, exclusiva da superadministradora, organiza por página os textos institucionais fixos que não pertencem aos cadastros editáveis acima. Salve as alterações para publicá-las no site; use **Restaurar padrão** para recuperar o texto original de um campo ou da seção. Antes do primeiro uso, aplique `supabase\textos-institucionais-superadmin.sql` no SQL Editor do Supabase.

Se a linha do tempo já tiver marcos duplicados, faça um backup e execute `supabase\limpar-marcos-duplicados.sql` uma vez no SQL Editor. O script preserva uma cópia quando ano, título e textos editoriais são iguais. A importação inicial também verifica ano e título existentes antes de adicionar marcos.

Antes de usar a edição da linha do tempo, execute `supabase\linha-do-tempo-campos-editaveis.sql` uma vez no SQL Editor do Supabase. O script adiciona a legenda individual das fotos e restringe alterações dos marcos à superadmin, mantendo a leitura pública. A superadmin pode editar o título e a apresentação da seção, ano/ordem, títulos, etiquetas, descrições, destaques, legendas e fotos no painel.

Se a galeria de diretores mostrar fotos repetidas, faça um backup e execute `supabase\limpar-diretores-duplicados.sql` no SQL Editor. O script preserva o registro inicial quando há diretores com a mesma foto; a importação inicial também evita adicionar novamente fotos já cadastradas.

## Verificação

```powershell
npm run lint
npm run build
```
