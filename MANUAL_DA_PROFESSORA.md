# Manual de uso — Museu Digital do IEEP

Este manual explica como navegar pelo site e como a professora Joana e os colaboradores autorizados podem atualizar o conteúdo. As alterações administrativas são gravadas no Supabase e podem aparecer para os visitantes sem uma nova publicação do site.

## 1. Acesso ao site e ao painel administrativo

1. Abra o endereço público do Museu Digital do IEEP.
2. No menu lateral, selecione a área desejada. Em celulares, abra primeiro o menu pelo botão no canto superior.
3. Para administrar o conteúdo, clique no pequeno ícone de cadeado no rodapé do menu.
4. Entre com o e-mail e a senha da conta já cadastrada no Supabase Authentication.
5. Ao terminar, use **Sair** no cabeçalho da sessão administrativa.

O painel não armazena senhas. Para liberar um colaborador, a professora cadastra primeiro o nome, o e-mail e as permissões em **Acessos administrativos**. Depois, o colaborador solicita o primeiro acesso pelo cadeado usando esse mesmo e-mail; o sistema verifica o cadastro ativo, cria o convite no Supabase Auth e envia o link para a caixa postal. A superadministradora continua entrando com a conta que já possui o papel `super_admin`.

### Preparar o convite e a definição de senha

Antes de liberar o primeiro acesso, o responsável pelo Supabase deve:

1. Publicar a versão do site que contém a página `/definir-senha`.
2. No Render, configurar `SUPABASE_SERVICE_ROLE_KEY` como segredo do serviço. Essa chave fica somente no servidor e nunca deve ser usada no navegador.
3. Em **Supabase → Authentication → URL Configuration**, adicionar `https://SEU-ENDERECO-DO-RENDER/definir-senha` à lista **Redirect URLs**. Mantenha **Site URL** como o endereço principal do site.
4. Confirmar que o provedor de e-mail está habilitado em **Supabase → Authentication → Providers → Email** e que os e-mails de convite e recuperação estão configurados.

Depois de clicar no link recebido e confirmar o endereço, o colaborador define sua própria senha na página `/definir-senha`. Para contas já existentes e confirmadas, a solicitação envia um link de recuperação. A senha nunca deve ser pedida ou cadastrada pela professora.

## 2. Áreas públicas do museu

- **Início Editorial:** apresenta a história institucional, o carrossel de imagens, os dados históricos, informações da direção e atalhos para o acervo e a visita.
- **Acervo Digital:** permite pesquisar e consultar fotografias, vídeos, documentos e outros registros.
- **Linha do Tempo:** mostra os marcos históricos em uma faixa horizontal. Selecione um ano ou use **Anterior** e **Continuar Viagem**; a faixa acompanha o marco selecionado.
- **Mulheres Iepeanas:** apresenta biografias; o visitante pode pesquisar por nome, cargo ou texto e filtrar por época. Clique em um cartão para abrir a biografia completa.
- **Vídeos:** exibe os vídeos publicados, com controles de reprodução.
- **Visita Virtual:** oferece o tour interativo pelas salas e um vídeo externo da visita guiada.
- **Sobre o Projeto:** apresenta a equipe estudantil e informações do projeto.
- **Mural das Vozes de Belém:** permite enviar uma lembrança do IEEP. O nome, o vínculo com a instituição e o relato são obrigatórios. O envio fica pendente de análise e só depoimentos aprovados aparecem publicamente.

### Consultar o acervo

1. Abra **Acervo Digital**.
2. Pesquise por título, descrição ou código.
3. Combine a pesquisa com os filtros de categoria, época/década e tema.
4. Abra um cartão para ver os detalhes, alternar entre as mídias, ouvir a descrição ou exportar a ficha técnica em PDF.
5. No detalhe, **Copiar URL desta Mídia** copia o endereço do arquivo; **Abrir Guia** abre a mídia em outra aba, quando disponível.

### Usar a visita virtual

- Escolha uma sala em **Salões Disponíveis**.
- Em **Girar em 360°**, arraste o mouse ou o dedo para olhar ao redor.
- Em **Mapa de Hotspots (Plano)**, selecione os pontos da imagem para abrir a comparação histórica daquela sala.
- Use **Narrar Salão Ativo** para ouvir a narração local do salão; o áudio pode ser interrompido pelo mesmo botão. A disponibilidade da voz depende do navegador e das configurações de áudio do aparelho.
- A opção **Vídeo da Visita Completa** abre o vídeo no YouTube.

O chat da Aurora e o diálogo com a curadora virtual estão temporariamente desativados. A comparação de imagens históricas usa arquivos já cadastrados; ela não gera uma nova imagem por inteligência artificial.

## 3. Quem pode fazer alterações

As opções disponíveis dependem do papel da conta e das permissões marcadas pela superadministradora:

| Permissão | O que libera |
|---|---|
| **Adicionar Artefatos** | Cadastrar itens no Acervo Digital e publicar vídeos. |
| **Editar Acervo** | Editar e excluir itens do acervo; cadastrar/editar diretoras e diretores históricos e mulheres Iepeanas; editar ou excluir vídeos. |
| **Moderar Depoimentos** | A permissão aparece no cadastro, mas a versão atual ainda não apresenta uma tela de moderação de depoimentos no painel. |

A superadministradora pode administrar as áreas restritas e conceder permissões. Para manter um colaborador sem acesso a determinada ação, deixe a respectiva caixa desmarcada ou altere a situação para **Suspenso**.

## 4. Cadastrar um novo item no Acervo Digital

Uma conta superadministradora ou um colaborador **Ativo** com **Adicionar Artefatos** pode cadastrar um item:

1. Abra **Acervo Digital** no menu público.
2. Clique em **Adicionar novo item** no cabeçalho do catálogo.
3. Preencha o código de catalogação, título, ano, década, status, tipo, temas e, se aplicável, turma/alunos relacionados.
4. Adicione ao menos uma mídia: cole uma URL e selecione **Anexar URL**, ou envie uma imagem/vídeo.
5. Escreva a descrição histórica e selecione **Cadastrar Item**.

O formulário exige pelo menos uma mídia. Para imagens, são aceitos JPG, PNG, WebP, GIF e AVIF, com limite de 10 MB por arquivo. Vídeos podem ter até 50 MB. Para documentos PDF ou outros arquivos que não sejam imagem/vídeo, informe uma URL pública; o formulário não faz upload desses documentos.

Para alterar ou excluir um item existente, a conta precisa de **Editar Acervo**. Ative **Modo Admin** no cabeçalho do catálogo e use **Editar** no cartão ou no detalhe do registro. A exclusão pede confirmação; confira o item antes de confirmar.

## 5. Abrir a Gestão do Museu

Depois de entrar pelo cadeado, a tela **Gestão do Museu** mostra apenas as opções liberadas para a conta. Se uma opção não aparecer, confira o papel da conta, sua situação e as permissões com a superadministradora.

### Diretor atual

Disponível apenas para a superadministradora. Atualize nome, cargo, título exibido, biografia e foto; depois selecione **Salvar dados do diretor**.

### Diretores históricos

Disponível para a superadministradora e para colaboradores com **Editar Acervo**. Use **Adicionar diretor** ou **Editar**. Informe nome, período, biografia e foto e salve. A tela atual não oferece exclusão de diretores históricos.

### Linha do tempo

Disponível apenas para a superadministradora:

- Atualize o título principal e o subtítulo introdutório e salve.
- Use **Adicionar novo ano** para criar um marco.
- Em cada marco, edite ano/período, ordem, título, etiqueta, descrição, destaque/citação, legenda e foto.
- Selecione **Salvar marco**. A ordem numérica define a posição na faixa.

Antes de usar a edição da linha do tempo, a configuração de campos editáveis do banco deve estar aplicada no Supabase; veja **Configuração técnica necessária**.

### Mulheres Iepeanas

Disponível para a superadministradora e para colaboradores com **Editar Acervo**. Preencha nome, atuação, período/época, biografia e foto e selecione **Cadastrar mulher**. Para alterar um registro, escolha **Editar** na lista; para removê-lo, escolha **Excluir**.

### Carrossel e imagens

Disponível apenas para a superadministradora. Escolha a imagem no menu **Imagem a substituir**, envie o arquivo e aguarde a confirmação. A tela permite substituir imagens do carrossel inicial, brasão/logo, banner das Mulheres Iepeanas, foto da equipe e imagens das salas virtuais, incluindo imagens históricas cadastradas.

Para uma foto panorâmica de sala 360°, envie uma imagem equiretangular na proporção 2:1. O sistema verifica essa proporção antes do upload. A troca grava a nova imagem no Supabase; ela não apaga automaticamente o arquivo anterior.

### Vídeos

Quem tem **Adicionar Artefatos** pode publicar vídeos (até 50 MB) e informar título e descrição. Quem tem **Editar Acervo** pode editar título/descrição, substituir o arquivo ou excluir o vídeo. A página pública **Vídeos** apresenta os arquivos publicados.

### Visibilidade do projeto

Disponível somente para a superadministradora:

1. Abra **Gestão do Museu → Visibilidade do projeto**.
2. Informe o título do acontecimento, escolha o tipo de mídia e, quando houver, cole o link da postagem, vídeo ou página.
3. Opcionalmente, envie uma imagem de prévia, informe a data e escreva uma legenda.
4. Selecione **Adicionar ao mural**. Marque **Publicado** para exibir a publicação na página pública **Sobre o Projeto**.
5. Use **Editar** para alterar uma publicação ou **Excluir** para removê-la.

Os links de YouTube e Vimeo são exibidos em vídeo incorporado. Ao escolher **Vídeo**, também é possível enviar um arquivo do computador em vez de informar um link externo. Os vídeos enviados podem ter até 50 MB. Instagram e outras redes podem usar imagem de prévia e um botão para abrir o link original. Esta área não aparece para colaboradores comuns.

### Acessos administrativos

Disponível apenas para a superadministradora:

1. Cadastre o nome e o e-mail do colaborador, escolha a função e marque somente as permissões necessárias.
2. Selecione **Salvar acesso**. O registro começa como **Ativo**; só depois disso o colaborador deve solicitar o link no cadeado do site.
3. O colaborador informa o e-mail cadastrado e seleciona **Enviar link para este e-mail**. O sistema envia convite para uma conta nova ou link de recuperação para uma conta já confirmada. O e-mail precisa ser acessível pelo próprio colaborador.
4. Para alterar permissões depois, marque ou desmarque as caixas na lista. Também é possível suspender, reativar ou excluir o acesso. A suspensão bloqueia novas solicitações de link.

Se um convite de uma conta ainda não confirmada expirou, peça ao responsável pelo Supabase para reenviá-lo em **Authentication → Users**.

O campo **Função** (por exemplo, Assistente de Acervo ou Curador-Chefe) é um rótulo administrativo. Ao solicitar o primeiro acesso, o sistema cria ou atualiza a conta Auth com o papel `curator`, sem alterar uma conta `super_admin`.

### ação iniciaImportl

Disponível apenas para a superadministradora. **Importar registros ausentes** inclui registros estáticos que ainda não existam nas tabelas do site. A importação preserva os itens já cadastrados; não é uma ferramenta para substituir conteúdo editado.

## 6. Configuração técnica necessária

As ações administrativas dependem do Supabase. Se o painel apresentar erros de permissão ou dados ausentes, solicite ao responsável técnico que confira as variáveis públicas do site, o segredo `SUPABASE_SERVICE_ROLE_KEY` configurado apenas no servidor, as políticas de acesso (RLS), os buckets de armazenamento e os scripts do banco.

Para aplicar as permissões de cadastro do acervo, execute uma vez o arquivo `supabase\controle-permissao-cadastro-acervo.sql` no **SQL Editor** do projeto Supabase, depois da política administrativa principal. Sem essa política, o controle visual do botão não substitui a autorização do banco.

Para sincronização em tempo real, execute `supabase\realtime.sql` no SQL Editor depois de todas as tabelas citadas estarem criadas. O script atualiza a publicação Realtime e configura notificações seguras para alterações nas tabelas do site e nos arquivos dos buckets `ieep-imagens` e `ieep-videos`. Pode ser executado novamente para adicionar tabelas novas à publicação. Para a edição da linha do tempo, também é necessário `supabase\linha-do-tempo-campos-editaveis.sql`. Não execute novamente scripts de migração ou renomeação já aplicados sem orientação e backup.

Para habilitar a área **Textos do site**, exclusiva da superadministradora, execute uma vez `supabase\textos-institucionais-superadmin.sql` no SQL Editor. Ela cria a tabela de conteúdo textual público e permite gravações apenas pela superadministradora. Execute esse script antes de `supabase\realtime.sql` para incluir a tabela nas notificações em tempo real.

Para criar o mural de visibilidade em **Sobre o Projeto**, execute uma vez `supabase\visibilidade-projeto.sql` no SQL Editor. Depois execute ou atualize `supabase\realtime.sql` para incluir a tabela na atualização em tempo real.

## 7. Cuidados de uso

- Confira nomes, datas, códigos, textos e direitos de uso das imagens antes de salvar.
- Faça backup antes de exclusões ou mudanças grandes; a interface não oferece desfazer.
- Não compartilhe senhas nem chaves privadas. Nunca use uma chave `service_role` no site ou no navegador.
- Se uma gravação falhar, leia a mensagem exibida, confirme a conexão e peça ao responsável técnico para verificar as permissões do Supabase.
- Se as alterações demorarem para aparecer, atualize a página e confira a configuração de Realtime indicada acima.
