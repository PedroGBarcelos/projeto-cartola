# Cartola Top 5

Aplicação para consultar rankings de jogadores do Cartola FC e a classificação da liga **LIDERA FLU NA LIGA**. Os dados são obtidos da API pública do Cartola.

## Funcionalidades

- Rankings de jogadores por posição e scout, considerando as últimas rodadas concluídas.
- Classificação dos participantes da liga por pontos de uma rodada ou pelo total acumulado.
- Opção para exibir somente os quatro últimos colocados.
- No modo **Total**, indicação da variação de posição em relação à rodada anterior.
- Exportação dos rankings de jogadores para `top5.json` pela interface de linha de comando.

Os botões de perfil estão reservados para uma etapa futura.

## Requisitos

- Node.js 18 ou superior
- npm

## Instalação

Na raiz do projeto:

```bash
npm install
```

## Desenvolvimento

Inicie a API e o frontend juntos:

```bash
npm run dev
```

- Interface Vite: <http://localhost:5173>
- API Express: <http://localhost:3001>

O Vite encaminha as chamadas `/api` para a API Express.

## Produção

Gere os arquivos da interface e inicie o servidor:

```bash
npm run build
npm run serve
```

O servidor Express serve a interface compilada em `web/dist` quando essa pasta existe. A porta padrão da API é `3001`; para alterá-la, defina a variável de ambiente `PORT`.

### Deploy na Vercel

Mantenha o **Root Directory** como `./`. O `vercel.json` aponta os arquivos estáticos para `web/dist`, e `api/[...path].ts` publica as rotas Express em `/api/*` como função da Vercel. Faça um novo deploy após enviar as alterações.

## Linha de comando

Para gerar os rankings das últimas 10 rodadas e salvá-los em `top5.json`:

```bash
npm start -- 10
```

O número de rodadas é opcional e, quando informado, deve estar entre 1 e 20.

## API local

### Rankings de jogadores

```http
GET /api/top5?rodadas=10
```

O parâmetro `rodadas` é opcional e assume 6 por padrão.

### Classificação da liga

```http
GET /api/liga/ranking
GET /api/liga/ranking?rodada=total
GET /api/liga/ranking?rodada=37
```

Sem parâmetro, a API seleciona a última rodada disponível. `rodada=total` retorna a pontuação acumulada até os dados mais recentes disponíveis. Ao selecionar uma rodada numérica, retorna somente os pontos daquela rodada.

Os IDs da liga e dos participantes ficam em `src/liga.ts`. Para usar outra liga, atualize esses IDs. A quantidade de rodadas exibidas acompanha os dados disponíveis na API do Cartola.

## Estrutura

```text
src/
  index.ts       CLI para gerar rankings e salvar top5.json
  liga.ts        Consulta e classificação dos participantes da liga
  server.ts      API Express e servidor de produção
  top5.ts        Consulta e cálculo dos rankings de jogadores
web/
  index.html
  vite.config.ts
  src/
    App.tsx
    LeaguePage.tsx
    main.tsx
    styles.css
```

## Validação

```bash
npx tsc --noEmit
npm run build
```

## Preparação para GitHub

O `.gitignore` exclui dependências, arquivos de build e o `top5.json` gerado localmente. O `package-lock.json` deve ser mantido no repositório.

Antes de publicar o repositório, revise os IDs de times em `src/liga.ts` e confirme que deseja torná-los públicos.
