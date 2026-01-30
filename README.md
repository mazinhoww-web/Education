# Lista Escolar - Plataforma de Materiais Escolares

## Visão Geral

Lista Escolar é uma plataforma web fullstack para gerenciamento de listas de materiais escolares. O MVP permite busca de escolas por CEP, visualização de listas de materiais por série, compartilhamento de listas e tracking de métricas, com arquitetura preparada para evoluir para uma plataforma completa de infraestrutura de compra e inteligência de demanda educacional.

## Stack Tecnológico

- **Frontend**: React 18 + TypeScript + Wouter (routing) + TanStack Query + Tailwind CSS v4 + shadcn/ui
- **Backend**: Node.js + Express + TypeScript
- **Database**: PostgreSQL com Drizzle ORM
- **Build**: Vite

## Estrutura do Projeto

```
├── client/          # Frontend React
│   ├── src/
│   │   ├── pages/   # Páginas: Home, School, Admin, Metrics
│   │   └── components/ui/  # Componentes shadcn/ui
├── server/          # Backend Express
│   ├── routes.ts    # API routes
│   ├── storage.ts   # Database access layer
│   └── seed.ts      # Seed script
└── shared/
    └── schema.ts    # Drizzle schema (shared entre client/server)
```

## Entidades do Banco de Dados

### MVP (Implementadas)
- **Schools**: Escolas com CEP, endereço, slug para URL pública
- **Grades**: Séries escolares (Infantil ao Ensino Médio)
- **MaterialCategories**: Categorias de materiais (Papelaria, Cadernos, Arte, etc)
- **MaterialLists**: Listas de materiais por escola/série/ano com versionamento
- **MaterialItems**: Itens individuais com preço estimado e links afiliados
- **PurchaseEvents**: Tracking de cliques em links de compra
- **ShareEvents**: Tracking de compartilhamentos de listas

### Arquitetura Preparada para Evolução
- Versionamento de listas (campo `version` em MaterialLists)
- Métricas por escola/série/região (índices e queries otimizadas)
- Sistema de eventos para analytics (PurchaseEvent, ShareEvent)
- Campos metadata (JSONB) para extensibilidade futura
- Carrinho e recomendações (estrutura preparada nos eventos)

## Instalação e Uso

### 1. Instalar Dependências

```bash
npm install
```

### 2. Configurar Banco de Dados

O PostgreSQL já está configurado via variável `DATABASE_URL`. Para criar as tabelas:

```bash
npm run db:push
```

### 3. Popular Dados Iniciais

```bash
tsx server/seed.ts
```

Isso irá criar:
- 17 séries (do Infantil ao 3º Médio)
- 8 categorias de materiais
- 5 escolas de exemplo
- 1 lista de materiais completa com 10 itens

### 4. Executar em Desenvolvimento

```bash
npm run dev
```

Acesse `http://localhost:5000`

## Importar Escolas do CSV

### Formato do CSV

O CSV deve conter as seguintes colunas (qualquer variação de nomes é aceita):

- `name` ou `nome` ou `escola` - Nome da escola
- `cep` ou `zipcode` - CEP (será limpo automaticamente)
- `address` ou `endereco` - Endereço completo
- `city` ou `cidade` - Cidade
- `state` ou `estado` - Estado (sigla UF)
- `region` ou `regiao` - Região (opcional)
- `phone` ou `telefone` - Telefone (opcional)
- `email` - Email (opcional)
- `website` ou `site` - Website (opcional)

### Exemplo de CSV

```csv
name,cep,address,city,state,region
"Colégio ABC","01310-100","Av. Paulista 1000","São Paulo","SP","Sudeste"
"Escola XYZ","20040-020","Rua do Comércio 200","Rio de Janeiro","RJ","Sudeste"
```

### Comando de Importação

```bash
tsx server/seed.ts import caminho/para/escolas.csv
```

O script irá:
1. Ler 100% das escolas do CSV
2. Limpar e validar os dados (CEP, estado, etc)
3. Gerar slugs únicos automaticamente
4. Importar em lotes de 100 escolas
5. Ignorar duplicatas automaticamente

## Funcionalidades do MVP

### Público
- ✅ Busca de escolas por CEP
- ✅ Página pública da escola por slug (`/escola/nome-da-escola`)
- ✅ Seleção de série
- ✅ Visualização de lista de materiais com categorias
- ✅ Links afiliados para compra
- ✅ Compartilhamento de listas (copy link)
- ✅ Cálculo de valor total estimado

### Admin
- ✅ Dashboard com totais
- ✅ Listagem de escolas
- ✅ Painel de métricas (compras, shares, top items, escolas ativas)

## API Endpoints

### Schools
- `GET /api/schools` - Lista todas as escolas ativas
- `GET /api/schools/search?cep=xxxxx` - Busca por CEP
- `GET /api/schools/:slug` - Busca por slug
- `POST /api/schools` - Criar escola
- `PATCH /api/schools/:id` - Atualizar escola

### Grades
- `GET /api/grades` - Lista todas as séries

### Material Lists
- `GET /api/materials/:schoolId/:gradeId/:year` - Lista de materiais
- `POST /api/materials` - Criar lista
- `PATCH /api/materials/:id` - Atualizar lista

### Material Items
- `POST /api/materials/:listId/items` - Adicionar item
- `PATCH /api/items/:id` - Atualizar item
- `DELETE /api/items/:id` - Remover item

### Events & Metrics
- `POST /api/events/purchase` - Registrar clique em compra
- `POST /api/events/share` - Registrar compartilhamento
- `GET /api/metrics?schoolId=&gradeId=` - Obter métricas

## Próximos Passos (Evolução)

### B2C
- Carrinho de compras próprio
- Comparação de preços entre fornecedores
- Histórico de listas salvos por usuário
- Notificações de alteração de listas

### B2B
- API para escolas gerenciarem suas listas
- Dashboard de analytics por escola
- Exportação de dados (PDF, Excel)
- Sistema de aprovação de listas

### B2B2C
- Parcerias com fornecedores
- Recomendações inteligentes baseadas em demanda
- Análise de tendências regionais
- Marketplace integrado

## Build para Produção

```bash
npm run build
npm start
```

## Estrutura de Dados

Consulte `shared/schema.ts` para a definição completa do schema do banco de dados com todos os tipos, relações e índices.
