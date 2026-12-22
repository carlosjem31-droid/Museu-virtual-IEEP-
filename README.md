# Museu Digital do IEEP — cópia com Turso

Este projeto é uma cópia independente. O site Render que ainda usa Supabase não deve ser alterado por meio desta pasta. Os dados desta cópia ficam no Turso/libSQL e os arquivos de mídia no Cloudflare R2.

## Executar localmente

Requisitos: Node.js e npm. Configure `.env.local` localmente, sem enviar esse arquivo ao Git:

```env
DATABSEURLTURSO=libsql://seu-banco.turso.io
TURSO_AUTH_TOKEN=seu-token
R2_ACCOUNT_ID=...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET_NAME=...
R2_PUBLIC_BASE_URL=https://seu-dominio-publico-r2
```

`DATABSEURLTURSO` mantém o nome já utilizado pelo projeto. A chave Turso e as credenciais R2 são somente do servidor. Não use prefixo `VITE_` nelas. O serviço de IA é opcional; deixe `AI_CHAT_ENABLED=false` se não for configurar `GEMINI_API_KEY`.

```powershell
npm install
npm run dev
```

## Dados e autenticação

O servidor acessa o banco por `@libsql/client`. As consultas do navegador passam por `/api/db`, com lista permitida de tabelas/colunas, parâmetros SQL e autorização por função. A sessão administrativa usa cookie `HttpOnly`; não se coloca token Turso ou senha no código do navegador.

As contas administrativas não são copiadas do Supabase Auth. Um superadministrador previamente autorizado cria ou redefine a conta localmente, digitando a senha em um prompt que não a exibe:

```powershell
npm run create:turso-admin -- --email joana@ieep.com --role super_admin
```

O outro e-mail autorizado para superadmin é `carlosufo1231@gmail.com`. Para criar um curador, primeiro cadastre-o como **Ativo** e defina as permissões no painel; depois execute o comando com `--role curator` e o e-mail correspondente. Para redefinir uma senha, repita o comando. Nunca coloque a senha em argumentos, variáveis `VITE_*`, arquivos versionados ou mensagens.

O endpoint público de depoimentos só aceita registros pendentes. Leituras públicas mostram somente depoimentos aprovados e itens ativos de visibilidade do projeto. Alterações administrativas são autorizadas pelo servidor, não por controles visuais do painel.

## Mídia no Cloudflare R2

As imagens e vídeos enviados são carregados diretamente no R2 usando URLs assinadas de curta duração. Configure o CORS do bucket para permitir `PUT`, `GET` e `HEAD` da origem do site, com o cabeçalho `Content-Type`. Vídeos também podem ser publicados com links do YouTube ou Vimeo.

Não é necessário configurar Supabase Auth, Supabase Storage ou uma `service_role` para executar o site. As variáveis `VITE_SUPABASE_URL` e `SUPABASE_MIGRATION_KEY` só são usadas pelo script local opcional de migração Supabase → Turso; não as configure no Render para a aplicação web.

## Render e publicação

No serviço Render desta cópia, configure `DATABSEURLTURSO`, `TURSO_AUTH_TOKEN` e as cinco variáveis `R2_*` acima como segredos do serviço. Use o build configurado no `render.yaml`; o comando de inicialização é `npm start`. Não conecte esta pasta nem este banco ao serviço Render/Supabase existente.

O push para GitHub depende de a conta Git local ter permissão de escrita no repositório de destino. Faça o deploy somente depois de validar a aplicação e de configurar os segredos do Render. `.env.local` e tokens nunca devem ser commitados.

## Verificação

```powershell
npm run test:turso
npm run verify:turso
npm run lint
npm run build
```
