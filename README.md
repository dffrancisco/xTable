# xTable

Componente JavaScript puro para exibição de dados em tabela, focado em relatórios. Sem dependências de runtime no navegador (exportação XLS usa [SheetJS](https://sheetjs.com/) embutido no bundle).

Versão atual: **2.3.12**

> **Compatibilidade:** o bundle ainda expõe `xGridV2` como alias de `xTable` para facilitar migração de projetos legados.

## Instalação

### Desenvolvimento deste repositório

```sh
npm install
npm run build
```

Artefatos gerados em `xTable/`:

| Arquivo | Descrição |
|---------|-----------|
| `xTable/xTable.js` | Bundle IIFE para `<script>` |
| `xTable/xTable.css` | Estilos da grade |
| `xTable/index.d.ts` | Tipos TypeScript |

### Uso via npm

Após publicar ou instalar o pacote `xtable`, aponte para `main` e `types` do `package.json` ou copie a pasta `xTable/` gerada pelo build.

## Uso rápido (HTML)

```html
<link rel="stylesheet" href="./xTable/xTable.css">
<script src="./xTable/xTable.js"></script>

<div id="pnTable"></div>
<script>
  const table = new xTable.create({
    el: "#pnTable",
    theme: "xt-whiteV2",
    count: true,
    columns: {
      Titulo: { dataField: "title", width: "60%" },
      Preco: { dataField: "price", width: "40%", right: true }
    }
  })

  table.source([
    { title: "Notebook", price: 4599.9 },
    { title: "Monitor", price: 1299.0 }
  ])
</script>
```

## Opções de `xTable.create({ ... })`

| Opção | Padrão | Descrição |
|-------|--------|-----------|
| `el` | — | Seletor CSS ou elemento `DIV` container (obrigatório) |
| `theme` | `xt-grayV2` | `xt-grayV2`, `xt-darkV2`, `xt-opacite`, `xt-whiteV2`, `xt-blue` |
| `columns` | `{}` | Definição das colunas (título → config) |
| `source` | `[]` | Dados iniciais (array ou objeto indexado) |
| `height` / `width` | `100%` / `default` | Dimensões do container (`%`, `px` ou número) |
| `heightLine` | — | Altura da linha em pixels |
| `count` | `false` | Coluna de contagem automática |
| `title` | `true` | Cabeçalho fixo com redimensionamento |
| `escapeCells` | `true` | Escapa HTML nas células (ver [Segurança](#segurança-xss)) |
| `printHeadHtml` | `false` | Trata HTML de impressão como confiável |
| `export` | `true` | Exibe barra com botões CSV/XLS no topo |
| `filterDelay` | `false` | Atraso em ms antes de executar `filter()` |
| `compare` | `{}` | Funções customizadas por nome (usadas em `columns[].compare`) |
| `filter` | ver código | `filterBegin`, `fields`, `conditional`, `concat`, etc. |
| `query` | — | Paginação sob demanda (`execute`, `endScroll`) |
| `complete` | — | Callback após montagem do DOM |

### Colunas (`columns`)

```js
{
  "Nome exibido": {
    dataField: "campo",      // chave no objeto de linha
    width: "40%",            // ou número / px
    left | center | right: true,
    html: true,              // permite HTML na célula (com escapeCells)
    compare: "nomeFn",       // chave em compare{}
    render: (valor) => {},   // formatação do valor
    style: "color:red",
    class: "minha-classe"
  }
}
```

### Compare (HTML customizado)

```js
compare: {
  thumbnail: (row) => `<img height="50" src="${row.thumbnail}" alt="">`
},
columns: {
  Foto: { dataField: "thumbnail", compare: "thumbnail", html: true }
}
```

Com `escapeCells: true` (padrão), use `html: true` apenas nas colunas que precisam renderizar markup.

### Query (carregamento paginado)

```js
query: {
  endScroll: 0.1,  // fração do scroll para disparar próxima página
  execute: ({ offset, page, param }) => {
    // buscar dados e chamar table.querySourceAdd(linhas)
  }
}

table.load()
table.queryOpen({})      // primeira página
table.queryMore()        // páginas seguintes (ou scroll automático)
```

`querySourceAdd([])` vazio encerra a paginação e fecha o loading.

## API pública

### Métodos de instância

| Método | Descrição |
|--------|-----------|
| `source(data)` | Substitui todos os dados e redesenha |
| `sourceAdd(data)` | Adiciona linhas ao final |
| `data()` | Retorna o array/objeto de dados atual |
| `getColumns()` | Retorna definição de colunas (ou auto-geradas) |
| `clear(callback?)` | Limpa dados e DOM |
| `load(text?, callback?)` | Exibe overlay de carregamento |
| `closeLoad(callback?)` | Remove overlay |
| `insertLine(obj, order?, callback?)` | Insere linha (`TOP` ou `BOTTOM`) |
| `sumDataField(field)` | Soma numérica de um `dataField` |
| `filter(value, callback?)` | Filtra por texto ou objeto; callback recebe quantidade |
| `setFilterBegin(boolean)` | Busca por prefixo da palavra |
| `setFilterConditional("OR" \| "AND")` | Operador entre campos no filtro |
| `queryOpen(param, callback?)` | Inicia query paginada |
| `queryMore(callback?)` | Carrega próxima página |
| `querySourceAdd(data)` | Entrega lote de dados da query |
| `exportCSV()` | Download CSV dos dados visíveis |
| `exportXLS()` | Download `.xlsx` dos dados visíveis |
| `print(options?)` | Abre diálogo de impressão (ver abaixo) |

#### `print(options?)`

```js
table.print({
  headHTML: "<h3>Título extra</h3>",   // ou usa xTable.setPrintHead()
  addHeadHTML: "<p>Subtítulo</p>",
  footerHTML: "<p>Rodapé</p>"
})
```

Sem `headHTML`, usa o HTML definido em `xTable.setPrintHead()`. Defina `printHeadHtml: true` na criação se esse HTML for confiável.

### Métodos estáticos (`xTable`)

| Método | Descrição |
|--------|-----------|
| `xTable.setNotFound(text)` | Mensagem quando não há registros |
| `xTable.getNotFound()` | Lê a mensagem atual |
| `xTable.setPrintHead(html)` | Cabeçalho padrão de impressão |
| `xTable.getPrintHead()` | Lê o cabeçalho |
| `xTable.setPrintCss(css)` | CSS extra na impressão |
| `xTable.getPrintCss()` | Lê CSS extra |
| `xTable.setTheme(theme)` | Tema padrão para novas instâncias |
| `xTable.changeTheme(theme)` | Aplica tema em todas as instâncias `.xTable-main` |

## Segurança (XSS)

- `escapeCells` padrão: `true` — valores de célula são escapados.
- Para HTML em uma coluna: `columns[].html = true` e controle o conteúdo em `compare` / `render`.
- Impressão: `printHeadHtml: true` quando `headHTML`, `addHeadHTML` e `footerHTML` forem HTML confiável (não vindo de usuário).

## Exemplo oficial

Arquivo: [`examples/index.html`](examples/index.html)

Demonstra:

- tema `xt-whiteV2` e colunas com `compare` (imagem);
- `query` com API externa e `queryMore`;
- filtro por texto;
- impressão;
- exportação CSV e XLS.

Para visualizar após o build:

```sh
npm run serve
# abra http://localhost:8080/examples/
```

## Migração `xGridV2` → `xTable`

1. Troque `xGridV2` por `xTable` (ou mantenha o alias temporário).
2. Use `new xTable.create({ ... })` em vez de APIs removidas do legado.
3. Ajuste `print()` para o objeto `{ headHTML, addHeadHTML, footerHTML }` se ainda passava string posicional.
4. Classes CSS do container: `xTable-main` (o build ainda usa algumas classes `xGridV2*` na ordenação).

## Scripts npm

| Script | Descrição |
|--------|-----------|
| `npm run build` | Limpa `xTable/` e gera bundle + CSS + `.d.ts` |
| `npm run dev` | Build em modo watch |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Testes Vitest |
| `npm run serve` | Servidor estático na porta 8080 |

## Licença

ISC — Francisco Alves. Repositório: [github.com/dffrancisco/xTable](https://github.com/dffrancisco/xTable)
