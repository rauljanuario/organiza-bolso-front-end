# Organiza Bolso

Interface web para controle de finanças pessoais. O Organiza Bolso permite acompanhar saldo, receitas e despesas por período, organizar transações em categorias e importar movimentações a partir de arquivos CSV ou OFX.

> Este repositório contém apenas o front-end. Os dados são fornecidos por uma API REST externa.

## Funcionalidades

- Cadastro e autenticação de usuários por e-mail e senha.
- Sessão persistida no navegador por meio de um token JWT.
- Dashboard com saldo, entradas e saídas do período selecionado.
- Distribuição das despesas por categoria.
- Lista das transações recentes e de todas as movimentações do período.
- Cadastro e exclusão de categorias de entrada e despesa.
- Cadastro e exclusão de transações.
- Importação de arquivos `.csv` e `.ofx`.
- Histórico de importações com identificação do formato, status e quantidade de transações.
- Seleção de mês para consultar cada período.
- Seleção automática do mês mais recente após importar ou iniciar o uso.
- Interface responsiva para desktop e dispositivos móveis.
- Notificações visuais para sucesso, erros e sessão expirada.

## Tecnologias

- HTML5.
- CSS3.
- JavaScript moderno com módulos ES.
- Fetch API para comunicação HTTP.
- Local Storage para persistência do token JWT.
- API REST em Java/Spring Boot no back-end, consumida por este front-end.

Não há framework front-end, gerenciador de pacotes ou etapa de build configurados no projeto.

## Estrutura do projeto

```text
organiza-bolso-front-end/
|-- index.html                    # Estrutura das telas e formulários
|-- app.js                        # Inicializa modelo, visão e controlador
|-- controllers/
|   `-- app-controller.js         # Eventos e coordenação das operações
|-- models/
|   `-- app-model.js              # Estado, chamadas à API e cálculos locais
|-- views/
|   `-- app-view.js               # Renderização e navegação da interface
|-- utils/
|   `-- formatters.js             # Formatação de moeda, data e HTML seguro
`-- styles/
    |-- variables.css             # Paleta e variáveis visuais
    |-- base.css                  # Estilos básicos
    |-- layout.css                # Estrutura principal
    |-- components.css            # Cards, tabelas, gráficos e notificações
    |-- forms.css                 # Formulários e autenticação
    `-- responsive.css            # Ajustes responsivos
```

## Arquitetura

O projeto usa uma separação simples no padrão MVC:

- **Model**: mantém o estado da aplicação, calcula parâmetros do período e realiza as chamadas à API.
- **View**: atualiza os elementos do DOM, renderiza tabelas, gráficos e estados vazios.
- **Controller**: conecta os eventos da interface às operações do modelo.

Os arquivos JavaScript são carregados como módulos ES, portanto o projeto precisa ser servido por HTTP. Abrir `index.html` diretamente com `file://` pode impedir o carregamento dos módulos em alguns navegadores.

## Pré-requisitos

- Navegador moderno.
- API back-end disponível.
- Servidor HTTP local para executar os arquivos estáticos.

Opcionalmente, Python 3 pode ser usado para iniciar o servidor local.

## Executando o projeto localmente

1. Clone o repositório:

```bash
git clone https://github.com/rauljanuario/organiza-bolso-front-end.git
cd organiza-bolso-front-end
```

2. Inicie um servidor HTTP na raiz do projeto:

```bash
python3 -m http.server 8000
```

3. Acesse:

```text
http://localhost:8000
```

Alternativas a Python incluem Live Server no VS Code ou qualquer servidor estático equivalente.

> O endereço da API é escolhido automaticamente pelo `hostname` da página:
>
> - `localhost` ou `127.0.0.1`: `http://localhost:8080`
> - Outros hostnames: `https://organiza-bolso.onrender.com`

Para conectar o front-end a outra API, altere a constante `API_URL` em [`models/app-model.js`](models/app-model.js).

## Configuração da API

A API utilizada por padrão deve permitir requisições CORS da origem onde o front-end estiver executando.

Todas as requisições autenticadas enviam o cabeçalho:

```http
Authorization: Bearer <token>
Content-Type: application/json
```

Requisições para importação de arquivos usam `multipart/form-data` e não devem enviar `Content-Type: application/json`.

O token obtido no login ou cadastro é armazenado em `localStorage` com a chave `organizaBolsoToken`.

## Endpoints consumidos

| Método | Caminho | Uso |
|---|---|---|
| `POST` | `/api/auth/register` | Criar conta |
| `POST` | `/api/auth/login` | Entrar na conta |
| `GET` | `/api/users/me` | Obter o usuário autenticado |
| `GET` | `/api/categories` | Listar categorias |
| `POST` | `/api/categories` | Criar categoria |
| `DELETE` | `/api/categories/{id}` | Excluir categoria |
| `GET` | `/api/transactions/all` | Listar todas as transações |
| `POST` | `/api/transactions` | Criar transação |
| `DELETE` | `/api/transactions/{id}` | Excluir transação |
| `GET` | `/api/dashboard/summary?month={m}&year={a}` | Resumo financeiro do período |
| `GET` | `/api/dashboard/categories?month={m}&year={a}&type=EXPENSE` | Despesas agrupadas por categoria |
| `GET` | `/api/imports` | Listar importações |
| `POST` | `/api/imports` | Enviar um arquivo CSV ou OFX |
| `DELETE` | `/api/imports/{id}` | Excluir ou desfazer uma importação |

## Formatos de dados

### Categoria

```json
{
  "name": "Alimentação",
  "type": "EXPENSE"
}
```

Tipos válidos:

- `EXPENSE`: despesa.
- `INCOME`: entrada.

### Transação

```json
{
  "description": "Supermercado",
  "amount": 250.45,
  "transactionDate": "2027-01-15",
  "categoryId": 1
}
```

O campo `categoryId` pode ser `null` quando a transação não tem categoria.

### Importação

O formulário aceita arquivos `.csv` e `.ofx`. Após o envio, o front-end solicita novamente a lista de transações, seleciona o mês da movimentação mais recente e atualiza o dashboard.

## Comportamento de autenticação

Quando não há token salvo, o usuário é direcionado ao modal de acesso. Em uma resposta HTTP `401`, o token é removido, a sessão é encerrada no estado da aplicação e o modal de autenticação é exibido novamente.

O usuário pode sair pela opção exibida no rodapé da barra lateral. Também é possível fechar o modal enquanto estiver autenticado.

## Responsividade

A interface muda de layout quando a largura da tela fica abaixo de 680 px:

- A barra lateral vira um menu lateral aberto pelo botão de menu.
- Os cartões de resumo passam para uma coluna.
- Os formulários passam para uma coluna.
- A tabela continua disponível com rolagem horizontal.

## Segurança básica da interface

Conteúdos vindos da API que são inseridos em HTML são tratados pela função `escapeHtml`, disponível em [`utils/formatters.js`](utils/formatters.js). Isso evita a interpretação de textos como marcas HTML na renderização de nomes, descrições e categorias.

Ainda assim, todas as validações sensíveis e regras de autorização devem ser implementadas pela API.

## Testes e validação

O projeto não possui framework de testes ou script de build configurado. Para validar uma alteração:

1. Execute o servidor HTTP local.
2. Confirme que a API está acessível em `localhost:8080` ou atualize a `API_URL`.
3. Teste cadastro, login, logout e atualização do usuário.
4. Teste criação e exclusão de categorias.
5. Teste criação e exclusão de transações.
6. Teste a troca de períodos no Dashboard.
7. Importe arquivos CSV e OFX válidos.
8. Verifique desktop e mobile.
9. Confirme que respostas `401`, erros da API e estados vazios exibem feedback correto.

## Build e implantação

Como o projeto usa HTML, CSS e JavaScript estáticos, não é necessário gerar artefatos de build.

Para publicar, envie o conteúdo do repositório para um serviço de hospedagem estática, como GitHub Pages, Netlify, Vercel ou Render, e configure a API no endereço de produção.

Certifique-se de que:

- O servidor estático mantém `index.html` como página principal.
- A API permite CORS para o domínio de produção.
- A API usa HTTPS em produção.
- Não há problemas de Content Security Policy no servidor de hospedagem.

## Desenvolvimento

Organize alterações seguindo as responsabilidades existentes:

- Alterações de eventos e fluxo de tela: `controllers/app-controller.js`.
- Estado e integração HTTP: `models/app-model.js`.
- Elementos e geração do DOM: `views/app-view.js`.
- Formatação compartilhada: `utils/formatters.js`.
- Estilos por contexto: arquivos da pasta `styles`.

Mantenha o HTML com `lang="pt-BR"` e preserve os identificadores usados pelos controladores ao adicionar ou alterar elementos da interface.

## Licença

Este projeto está licenciado sob a licença MIT.
