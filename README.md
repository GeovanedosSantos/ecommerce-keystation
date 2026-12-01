# Ecommerce Keystation

Repositório do projeto da A3 de Usabilidade, desenvolvimento web, mobile e jogos

## Tecnologias

**Frontend:** Node,js, Next.js, TypeScript, React, Css Modules \
**Backend:** Node.js, Next.js, TypeScript, Prisma (ORM), Zod\
**Banco de Dados:** PostgreSQL

## Organização de pastas

### Frontend

`src/app/` onde as páginas e features ficam por módulo\
`src/components/` componentes reutilizáveis\
`src/utils/` funções reutilizáveis como formatadores e validadores

### Backend

`src/core/modules` regras de negócio (services)\
`prisma/` schemas e migrations do banco de dados\
`src/infra/` pasta com as ferramentas de infraestrutura usadas no projeto

## Como rodar

### 1. Pré-requisitos

- Node.js na versão do arquivo `.nvmrc` (com o nvm: `nvm install` e depois `nvm use`)
- Um banco PostgreSQL 16, de um destes jeitos:
  - **com Docker** (recomendado): só precisa do Docker instalado, o banco sobe com um comando;
  - **sem Docker**: com o `prisma dev`, um Postgres local que vem com o Prisma (usa o PGlite) e não precisa instalar nada.

O frontend e o backend rodam no mesmo servidor do Next.js, então não existe um servidor separado para o backend.

### 2. Instalar as dependências

``` bash
npm install
```

### 3. Configurar as variáveis de ambiente

Copie o `.env.example` com o nome `.env`:

``` bash
cp .env.example .env
```

Preencha o `.env`. Exemplo com valores de desenvolvimento (troque usuário e senhas se quiser):

``` env
# Usadas só pelo Docker Compose para criar o banco
POSTGRES_USER=keystation
POSTGRES_PASSWORD=keystation123
POSTGRES_DB=ecommerce_db
POSTGRES_PORT=5432

# Conta de administrador criada pelo seed
ADMIN_EMAIL=admin@keystation.com
ADMIN_PASSWORD=admin12345

# Conexão usada pelo Prisma e pelo app
# Formato: postgresql://USUARIO:SENHA@HOST:PORTA/BANCO
# Com Docker, use os mesmos valores de cima. Sem Docker, use a URL que o `prisma dev` mostra (passo 4)
DATABASE_URL="postgresql://keystation:keystation123@localhost:5432/ecommerce_db"

# Chave que assina o cookie de sessão (mínimo de 32 caracteres)
SESSION_SECRET=cole_aqui_a_chave_gerada_pelo_comando_abaixo
```

| Variável | Para que serve |
| :--- | :--- |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Usuário, senha e nome do banco que o Docker cria. Sem Docker, não são usadas. |
| `POSTGRES_PORT` | Porta do seu computador ligada ao banco do Docker (padrão `5432`). |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Login do administrador criado pelo `npx prisma db seed`. Use um e-mail válido e uma senha com pelo menos 8 caracteres. |
| `DATABASE_URL` | Endereço do banco usado pelo app e pelo Prisma. Com Docker, usuário, senha, porta e banco são os mesmos das `POSTGRES_*`. Sem Docker, é a URL do `prisma dev`. |
| `SESSION_SECRET` | Chave secreta da sessão de login. |

Para gerar o `SESSION_SECRET`, rode o comando abaixo e cole o resultado no `.env`:

``` bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> Se a senha do banco tiver caracteres especiais (`@`, `:`, `/`, `#`...), eles precisam ser codificados no `DATABASE_URL` (ex: `@` vira `%40`). O mais simples é usar só letras e números.

### 4. Subir o banco

#### Opção A: com Docker

``` bash
docker compose up -d
```

O Docker lê o `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` e `POSTGRES_PORT` do `.env` e cria o banco já com esse usuário. Para conferir se ele está rodando:

``` bash
docker compose ps
```

Para parar o banco, use `docker compose down`. Os dados continuam salvos e voltam no próximo `docker compose up -d`.

> Se aparecer erro de porta em uso (`port is already allocated`), já existe outro Postgres na porta 5432. Troque o `POSTGRES_PORT` para `5433` e a porta do `DATABASE_URL` também (`...@localhost:5433/ecommerce_db`).

#### Opção B: sem Docker (`prisma dev`)

O `prisma dev` sobe um Postgres local que vem junto com o Prisma (Prisma Postgres, que roda com o PGlite). Não precisa instalar o Postgres nem o Docker.

``` bash
npx prisma dev --name keystation --detach
```

O `--detach` deixa o banco rodando em segundo plano, e o `--name` separa os dados deste projeto de outros. O comando mostra a URL de conexão:

``` text
postgres://postgres:postgres@localhost:51214/template1?sslmode=disable
```

Copie essa URL para o `DATABASE_URL` do `.env`. A porta pode ser diferente no seu computador, então use a que aparecer aí:

``` env
DATABASE_URL="postgres://postgres:postgres@localhost:51214/template1?sslmode=disable"
```

> Use a URL que começa com `postgres://` (a TCP), não a que começa com `prisma+postgres://`. O app conecta pelo `@prisma/adapter-pg`, que só aceita a primeira.

As variáveis `POSTGRES_*` do `.env` não são usadas sem Docker e podem ficar como estão.

Comandos úteis do `prisma dev`:

``` bash
npx prisma dev ls                 # lista os bancos e mostra as URLs
npx prisma dev stop keystation    # para o banco (os dados continuam salvos)
npx prisma dev start keystation   # sobe de novo, por exemplo depois de reiniciar o computador
npx prisma dev rm keystation      # apaga o banco e todos os dados
```

### 5. Criar as tabelas e os dados de exemplo

Com o banco rodando (Docker ou `prisma dev`):

``` bash
npx prisma migrate deploy  # cria as tabelas aplicando as migrations do projeto
npx prisma generate        # gera o Prisma Client em src/generated/prisma
npx prisma db seed         # jogos, plataformas, gêneros e a conta de admin
```

Para **criar uma migration nova** depois de mudar o `prisma/schema.prisma`, use o `npx prisma migrate dev`:

- **Com Docker:** funciona direto.
- **Com o `prisma dev`:** não funciona com a URL `postgres://` do `.env`, porque o PGlite tem um banco só e o `migrate dev` precisa de um segundo banco temporário (dá o erro `P3005` ou `type ... already exists`). Rode passando a URL `prisma+postgres://` que aparece no `npx prisma dev ls`, só nesse comando:

  ``` bash
  npx prisma migrate dev --url "prisma+postgres://localhost:51213/?api_key=..."
  ```

### 6. Rodar o projeto

``` bash
npm run dev
```

Acesse http://localhost:3000. Para entrar como administrador, use o `ADMIN_EMAIL` e o `ADMIN_PASSWORD` do `.env`.

Para ver e editar os dados do banco numa interface visual:

``` bash
npx prisma studio
```

### Testes:

Os testes usam o Vitest e rodam contra um banco separado, para não mexer nos dados de desenvolvimento. Crie um arquivo `.env.test` na raiz do projeto só com o `DATABASE_URL` do banco de teste. O `.env.test` não vai para o git.

O `DATABASE_URL` do `.env.test` precisa ter `_test` no texto. Sem isso, os testes param com o aviso "DATABASE_URL não aponta para um banco *_test", uma trava para nunca limpar o banco de desenvolvimento por engano.

**Com Docker:** use o mesmo Postgres, com o banco `ecommerce_db_test`:

``` env
DATABASE_URL="postgresql://keystation:keystation123@localhost:5432/ecommerce_db_test"
```

E crie esse banco uma vez (troque `keystation` pelo usuário do seu `.env`):

``` bash
docker compose exec db createdb -U keystation ecommerce_db_test
```

**Com o `prisma dev`:** suba um **segundo** banco, só para os testes:

``` bash
npx prisma dev --name keystation-test --detach
```

Copie a URL `postgres://` que ele mostrar e troque o `template1` por `ecommerce_db_test`:

``` env
DATABASE_URL="postgres://postgres:postgres@localhost:51216/ecommerce_db_test?sslmode=disable"
```

> O PGlite tem um banco só e ignora o nome na URL. Trocar para `ecommerce_db_test` serve só para passar pela trava. Por isso o banco de teste **precisa** ser outro `prisma dev` (outro `--name`, outra porta). Se você usar a porta do banco de desenvolvimento, os testes apagam os seus dados.

As tabelas são criadas sozinhas na primeira execução dos testes. Com o banco rodando, use:

``` bash
npm test                                          # roda e fica observando as mudanças (q para sair)
npm run test:run                                  # roda tudo uma vez
npx vitest run src/core/modules/product/schema.test.ts   # roda só um arquivo
npx vitest run -t "DLC"                           # roda só os testes com "DLC" no nome
npx vitest run --exclude "**/*.int.test.ts"       # pula os testes que usam o banco
```

Arquivos `*.test.ts` testam código puro (ex: validações do Zod) e arquivos `*.int.test.ts` testam os services contra o banco de teste. Os testes ficam ao lado do código que testam.

O banco de teste continua existindo depois dos testes: as tabelas são esvaziadas antes de cada teste, então não é preciso limpar nada à mão. Só recrie o banco se uma migration já aplicada for editada:

``` bash
# com Docker
docker compose exec db dropdb -U keystation ecommerce_db_test
docker compose exec db createdb -U keystation ecommerce_db_test

# com o prisma dev (confira se a porta da URL no .env.test mudou depois)
npx prisma dev stop keystation-test
npx prisma dev rm keystation-test
npx prisma dev --name keystation-test --detach
```
