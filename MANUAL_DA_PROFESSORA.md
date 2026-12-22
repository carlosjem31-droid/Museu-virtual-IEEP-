# Manual de uso — Museu Digital do IEEP

Este manual explica como navegar pelo site e como a professora Joana e os colaboradores autorizados podem atualizar o conteúdo. Os registros são gravados no Turso e as mídias no Cloudflare R2; as alterações aparecem para os visitantes sem uma nova publicação do site.

## 1. Acesso ao site e ao painel administrativo

1. Abra o endereço público do Museu Digital do IEEP.
2. No menu lateral, selecione a área desejada. Em celulares, abra primeiro o menu pelo botão no canto superior.
3. Para administrar o conteúdo, clique no pequeno ícone de cadeado no rodapé do menu.
4. Entre com o e-mail e a senha da conta administrativa criada para o banco Turso.
5. Ao terminar, use **Sair** no cabeçalho da sessão administrativa.

O site não armazena senhas em texto aberto. Para liberar um colaborador, a professora cadastra primeiro o nome, o e-mail e as permissões em **Acessos administrativos**. Em seguida, o responsável técnico cria a conta localmente pelo terminal do projeto Turso. A senha é digitada em prompt protegido, não deve ser compartilhada nem enviada por mensagem.

### Criar ou redefinir uma conta

No computador que possui acesso autorizado ao banco, o responsável técnico executa:

```powershell
npm run create:turso-admin -- --email joana@ieep.com --role super_admin
```

Para colaboradores, primeiro salve o cadastro como **Ativo** no painel e depois use `--role curator` com o e-mail correspondente. Para redefinir uma senha, repita o comando. A criação de superadmins está limitada aos e-mails previamente autorizados no script local.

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

Antes de usar a edição da linha do tempo, confirme que a cópia Turso e a versão atual do site estão publicadas pelo responsável técnico.

### Mulheres Iepeanas

Disponível para a superadministradora e para colaboradores com **Editar Acervo**. Preencha nome, atuação, período/época, biografia e foto e selecione **Cadastrar mulher**. Para alterar um registro, escolha **Editar** na lista; para removê-lo, escolha **Excluir**.

### Carrossel e imagens

Disponível apenas para a superadministradora. Escolha a imagem no menu **Imagem a substituir**, envie o arquivo e aguarde a confirmação. A tela permite substituir imagens do carrossel inicial, brasão/logo, banner das Mulheres Iepeanas, foto da equipe e imagens das salas virtuais, incluindo imagens históricas cadastradas.

Para uma foto panorâmica de sala 360°, envie uma imagem equiretangular na proporção 2:1. O sistema verifica essa proporção antes do upload. A troca grava o endereço da nova imagem no Turso e o arquivo no R2; ela não apaga automaticamente o arquivo anterior.

### Vídeos

Quem tem **Adicionar Artefatos** pode publicar vídeos (até 50 MB) e informar título e descrição. Quem tem **Editar Acervo** pode editar título/descrição, substituir o arquivo ou excluir o vídeo. Os arquivos ficam no Cloudflare R2; links do YouTube e Vimeo também podem ser publicados.

### Visibilidade do projeto

Disponível somente para a superadministradora:

1. Abra **Gestão do Museu → Visibilidade do projeto**.
2. Informe o título do acontecimento, escolha o tipo de mídia e, quando houver, cole o link da postagem, vídeo ou página.
3. Opcionalmente, envie uma imagem de prévia, informe a data e escreva uma legenda.
4. Selecione **Adicionar ao mural**. Marque **Publicado** para exibir a publicação na página pública **Sobre o Projeto**.
5. Use **Editar** para alterar uma publicação ou **Excluir** para removê-la.

Os links de YouTube e Vimeo são exibidos em vídeo incorporado. Ao escolher **Vídeo**, também é possível enviar um arquivo do computador em vez de informar um link externo. Os vídeos enviados podem ter até 50 MB e ficam no R2. Instagram e outras redes podem usar imagem de prévia e um botão para abrir o link original. Esta área não aparece para colaboradores comuns.

### Acessos administrativos

Disponível apenas para a superadministradora:

1. Cadastre o nome e o e-mail do colaborador, escolha a função e marque somente as permissões necessárias.
2. Selecione **Salvar acesso**. O registro começa como **Ativo**; depois, o responsável técnico cria a conta do colaborador pelo comando local documentado acima.
3. O colaborador entra pelo cadeado usando o e-mail cadastrado e a senha definida por um canal seguro.
4. Para alterar permissões depois, marque ou desmarque as caixas na lista. Também é possível suspender, reativar ou excluir o acesso. A suspensão bloqueia novas solicitações de link.

Para redefinir uma senha, peça ao responsável técnico para repetir o comando local de criação da conta. O site não envia links de redefinição por e-mail.

O campo **Função** (por exemplo, Assistente de Acervo ou Curador-Chefe) é um rótulo administrativo. As permissões atuais são lidas do cadastro ativo no Turso e verificadas pelo servidor a cada operação.

### ação iniciaImportl

Disponível apenas para a superadministradora. **Importar registros ausentes** inclui registros estáticos que ainda não existam nas tabelas do site. A importação preserva os itens já cadastrados; não é uma ferramenta para substituir conteúdo editado.

## 6. Configuração técnica necessária

As ações administrativas passam pela API do servidor, que valida a sessão, a tabela, as colunas e as permissões antes de consultar o Turso. Não é necessário configurar Supabase Auth, RLS ou Supabase Storage nesta cópia. Se houver erro, peça ao responsável técnico para conferir os segredos `DATABSEURLTURSO`, `TURSO_AUTH_TOKEN` e as credenciais R2 no Render.

As telas recarregam os dados ao entrar, ao voltar para a aba e periodicamente enquanto permanecem abertas. A sessão usa cookie `HttpOnly`; não cole tokens nem senhas em conversas ou no painel.

## 7. Cuidados de uso

- Confira nomes, datas, códigos, textos e direitos de uso das imagens antes de salvar.
- Faça backup antes de exclusões ou mudanças grandes; a interface não oferece desfazer.
- Não compartilhe senhas nem chaves privadas. Nunca coloque tokens Turso ou credenciais R2 no site ou no navegador.
- Se uma gravação falhar, leia a mensagem exibida e peça ao responsável técnico para verificar a conexão com Turso e as permissões.
- Se as alterações demorarem para aparecer, atualize a página ou volte a focá-la para recarregar os dados.
