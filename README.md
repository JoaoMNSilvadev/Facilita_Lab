# 🦷 FacilitaLab

Sistema web de gerenciamento de fluxo de trabalho odontológico, desenvolvido para um laboratório de prótese dentária e seus clientes dentistas. O FacilitaLab substitui o processo manual de pedidos em papel, comunicação por WhatsApp e arquivos enviados por e-mail ou mídia física por uma plataforma centralizada, com fluxo controlado e histórico completo de cada pedido.

> Projeto acadêmico desenvolvido no **SENAI Camaçari (SEDE)**, Bahia.

---

## 📋 Sobre o projeto

Laboratórios odontológicos ainda enfrentam dificuldades na organização e gerenciamento de pedidos digitais, especialmente no fluxo que envolve arquivos STL, comunicação entre setores e controle de prazos. Processos manuais ou descentralizados aumentam a ocorrência de erros, retrabalho e atrasos na entrega.

O FacilitaLab permite:

- 📋 Gerenciamento digital de pedidos de próteses;
- 🔄 Acompanhamento do ciclo de vida de cada pedido por meio de uma **máquina de estados**;
- 🗂️ Versionamento de arquivos de design (STL e modelagem);
- 💬 Comunicação centralizada entre dentista, recepção e cadista;
- 📜 Rastreabilidade completa de todas as ações realizadas no sistema.

---

## 👥 Perfis de usuário

| Perfil | Responsabilidades |
|---|---|
| **Dentista** | Criar pedidos, anexar arquivos STL, acompanhar o status, aprovar ou rejeitar o design e comentar. |
| **Recepção** | Receber pedidos, fazer a triagem, aprovar ou devolver com motivo e gerenciar a fila inicial. |
| **Cadista** | Analisar pedidos tecnicamente, criar o design, gerar versões, solicitar sugestões e enviar para aprovação. |
| **Gestor / Dono do laboratório** | Monitorar o fluxo de pedidos, a produtividade e os prazos. |

---

## 🔁 Fluxo do processo

```
Dentista cria pedido (com STL anexo)
        ↓
Recepção faz triagem
        ├── aprovado → encaminha ao cadista
        └── devolvido → volta ao dentista (com motivo)
                ↓
Cadista analisa o arquivo
        ├── erro → relata, recepção informa o dentista, dentista complementa
        └── ok → inicia e conclui o design
                ↓
Dentista avalia o design
        ├── rejeita → pedido volta para correção (EM_CORRECAO, versão v+1)
        └── aprova → pedido segue para usinagem (USINAGEM)
                ↓
Cadista finaliza o trabalho → Recepção finaliza o pedido
```

---

## ✨ Funcionalidades

- **Autenticação e controle de acesso:** login por e-mail e senha com JWT, controle por perfil (RBAC), recuperação de senha via e-mail e logout.
- **Gestão de pedidos:** ficha digital com arquivo STL, cor do dente, material, tipo de prótese e observações, com validação dos campos obrigatórios.
- **Triagem:** a recepção aprova ou devolve o pedido, e a devolução exige motivo.
- **Upload e versionamento:** arquivos STL de até 100 MB, com todas as versões preservadas e download de qualquer versão.
- **Fluxo de trabalho por estados:** transições controladas por estado atual e perfil do ator, com bloqueio de transições não autorizadas.
- **Comunicação por pedido:** comentários internos com data, hora e autor, além de aprovação ou pedido de revisão do design pelo dentista.
- **Rastreabilidade e auditoria:** log imutável de todas as ações e linha do tempo completa do pedido.
- **Painel gerencial:** visão dos pedidos por estado, produtividade por cadista e filtros por data, estado, dentista ou cadista.

---

## 📐 Regras de negócio principais

- **RN-01** — Um pedido só avança se o estado atual permitir a transição e o ator tiver o perfil autorizado.
- **RN-02** — A devolução na triagem exige motivo obrigatório.
- **RN-03** — O design só vai para aprovação com pelo menos um arquivo de design vinculado à versão atual.
- **RN-04** — A rejeição do design pelo dentista cria automaticamente uma nova versão (v+1) no estado `EM_CORRECAO`.
- **RN-05** — Um pedido só pode ser `FINALIZADO` depois de passar por `USINAGEM`.
- **RN-06** — O dentista só visualiza e interage com os próprios pedidos.
- **RN-07** — Registros de auditoria são imutáveis. Nenhum perfil pode editar ou excluir entradas do log.
- **RN-08** — O número de versão do design é sequencial e gerado automaticamente pelo sistema, nunca pelo usuário.
- **RN-09** — Comentários registrados em um pedido não podem ser editados ou excluídos após o envio.
- **RN-10** — O estado `AGUARDANDO_INFORMACOES` só pode ser ativado pela recepção durante a triagem.

---

## 🗺️ Máquina de estados

```
AGUARDANDO_TRIAGEM ─── devolver ──→ AGUARDANDO_INFORMACOES
        │                                │
        │ aprovar                        │ reencaminhar
        ↓                                │
    EM_ANALISE ←─────────────────────────┘
        │
        │ iniciar modelagem
        ↓
    EM_MODELAGEM
        │
        │ enviar para aprovação
        ↓
AGUARDANDO_APROVACAO_DESIGN
        ├── solicitar correção → EM_CORRECAO → reenviar ─┐
        │                                                   │
        │ aprovar                                           │
        ↓                                                   │
      USINAGEM                                              │
        │                                                   │
        │ finalizar                                         │
        ↓                                                   │
    FINALIZADO ←───────────────────────────────────────────┘
        (terminal)

CANCELADO ← pode ser acionado a partir de qualquer estado (exceto FINALIZADO)
```

---

## 🧱 Stack e arquitetura

> ⚠️ **Atenção:** este repositório contém **apenas o back-end**. O front-end é um projeto **separado** (Vite + React) em repositório próprio. Veja a seção [🔗 Integração com o front-end](#-integração-com-o-front-end) abaixo.

| Camada | Tecnologia |
|---|---|
| **Back-end (este repositório)** | Java 21 + Spring Boot 4.0.8 (Spring Security, Spring Data JPA, Spring Validation, Spring Mail) |
| **Front-end (repositório separado)** | React 19 + Vite + Tailwind CSS + react-router-dom v7 |
| **Banco de dados** | MySQL 8 |
| **Autenticação** | JWT (jjwt 0.12.6) — expiração de 8 h |
| **Armazenamento de STL** | Serviço de nuvem externa (ex.: AWS S3) — desacoplado da aplicação |
| **Testes** | JUnit (unitários) + Playwright (E2E) |
| **Build** | Maven (wrapper incluído) |

### Arquitetura em camadas (back-end)

```
controller/  →  service/  →  repository/  →  models/  +  dtos/
     ↑             ↑
   REST          Business
   endpoints     logic
```

- **Controller:** expõe endpoints REST, trata erros de validação e mapeia exceções a status HTTP.
- **Service:** contém as regras de negócio (transições de estado, RBAC, isolation de dados).
- **Repository:** interfaces Spring Data JPA para acesso ao MySQL.
- **Models:** entidades JPA (`Pedido`, `Usuario`, `TokenRecuperacao`, enums).
- **DTOs:** objetos de transferência entre API e service, com validações Bean Validation.

---

## ✅ Pré-requisitos

- **Java 21** (OpenJDK ou Oracle)
- **MySQL 8** rodando em `localhost:3306`
- **Maven** (ou usar o wrapper `mvnw` incluído)
- **(Opcional)** Repositório do front-end clonado, se for rodar a interface
- **Git**

---

## 🚀 Como executar

### 1. Clonar o repositório

```bash
git clone <URL_DO_REPOSITORIO>
cd facilitalab
```

### 2. Configurar o banco de dados

Edite `src/main/resources/application.properties`:

```properties
# Banco de dados
spring.datasource.url=jdbc:mysql://localhost:3306/facilitalab_db?createDatabaseIfNotExist=true&useSSL=false&serverTimezone=America/Sao_Paulo&allowPublicKeyRetrieval=true
spring.datasource.username=SEU_USUARIO_MYSQL
spring.datasource.password=SUA_SENHA_MYSQL

# E-mail (recuperação de senha — Gmail com App Password)
spring.mail.username=SEU_EMAIL@gmail.com
spring.mail.password=SUA_APP_PASSWORD_GMAIL

# JWT
jwt.secret=senha_muito_longa_para_ter_trinta_edois_caracteres
jwt.expiration=28800000
```

> 💡 O banco `facilitalab_db` é criado automaticamente na primeira execução (`ddl-auto=update`).

### 3. Rodar a aplicação

**Linux/macOS:**

```bash
./mvnw spring-boot:run
```

**Windows:**

```cmd
mvnw.cmd spring-boot:run
```

A API sobe por padrão em **http://localhost:8081**.

> ⚠️ **Atenção (Linux/Docker):** o arquivo de configuração está nomeado como `Application.properties` (com "A" maiúsculo). Em sistemas de arquivos sensíveis a maiúsculas, o Spring pode não carregá-lo. Se encontrar erro de config, renomeie para `application.properties` (minúsculo).

---

## 🔗 Integração com o front-end

O front-end é um projeto **separado** (Vite + React) que roda em **http://localhost:5173** e consome esta API em **http://localhost:8081**.

### ⚠️ Sem CORS configurado

O back-end **não tem CORS habilitado** por padrão. Como o front e o back rodam em portas diferentes durante o desenvolvimento, é preciso lidar com isso de uma das duas formas:

#### Opção 1 — Proxy do Vite (recomendado em desenvolvimento)

O `vite.config.js` do front-end faz proxy das rotas da API:

```js
server: {
  proxy: {
    '/auth': 'http://localhost:8081',
    '/pedidos': 'http://localhost:8081',
    '/usuarios': 'http://localhost:8081',
  },
}
```

Dessa forma, o front chama `/auth/login` (relativo) e o Vite encaminha para `http://localhost:8081/auth/login`. Sem CORS, sem dor de cabeça.

#### Opção 2 — Configurar CORS no back-end (para produção ou front fora do Vite)

Adicione um `WebConfig` ou ajuste o `SecurityConfig`:

```java
@Configuration
public class WebConfig implements WebMvcConfigurer {
    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/**")
                .allowedOrigins("http://localhost:5173")
                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(true);
    }
}
```

> 💡 Em produção, troque `http://localhost:5173` pela URL definitiva do front (ex.: `https://facilitalab.example.com`).

### Recomendação de deploy

- **Dev:** proxy do Vite (Opção 1).
- **Produção:** Opção 2 (CORS) + front servido em domínio/CDN próprio, ou empacotar o build do front em `src/main/resources/static/` do Spring (mesma origem, sem CORS).

---

## 👤 Usuário padrão (seed)

Na primeira inicialização, se não houver nenhum GESTOR cadastrado, o sistema cria automaticamente:

| Campo | Valor |
|---|---|
| E-mail | `admin@facilitalab.com` |
| Senha | `admin123` |
| Perfil | `GESTOR` |

Use estas credenciais para o primeiro acesso e para criar os demais usuários (Dentista, Recepção, Cadista).

---

## 📡 Endpoints principais

### Públicos (`/auth/**`)

| Método | Rota | Descrição |
|---|---|---|
| `POST` | `/auth/login` | Autentica e devolve `{ id, token, nome, perfil }` |
| `POST` | `/auth/recuperar-senha` | Envia e-mail com link de recuperação (sempre 200, não revela existência) |
| `POST` | `/auth/redefinir-senha` | Redefine senha com token |

### Protegidos (`/pedidos`, `/usuarios`)

| Método | Rota | Perfis |
|---|---|---|
| `POST` | `/pedidos` | DENTISTA |
| `GET` | `/pedidos` | RECEPCAO, CADISTA, GESTOR |
| `GET` | `/pedidos/id/{id}` | Todos (dentista só o próprio) |
| `GET` | `/pedidos/dentista/{id}` | DENTISTA (só o próprio) |
| `GET` | `/pedidos/cadista/{id}` | CADISTA, GESTOR |
| `GET` | `/pedidos/estado?estado=X` | RECEPCAO, CADISTA, GESTOR |
| `PUT` | `/pedidos/{id}` | Todos (dentista só o próprio) |
| `PUT` | `/pedidos/{id}/estado?novoEstado=X` | RECEPCAO, CADISTA, GESTOR |
| `DELETE` | `/pedidos/{id}` | GESTOR, RECEPCAO |
| `POST` | `/usuarios` | GESTOR, RECEPCAO |
| `GET` | `/usuarios` | GESTOR, RECEPCAO |
| `PUT` | `/usuarios/{id}` | GESTOR, RECEPCAO |
| `DELETE` | `/usuarios/{id}` | GESTOR |

### Formato de erro

Todos os erros seguem o formato:

```json
{ "errors": ["mensagem 1", "mensagem 2"] }
```

---

## 🧪 Testes

### Testes unitários e de service

```bash
./mvnw test
```

### Testes E2E (Playwright)

```bash
cd e2e
npm install
npx playwright test
```

---

## 🔐 Requisitos não funcionais

| ID | Categoria | Descrição |
|---|---|---|
| RNF-01 | Segurança | Senhas armazenadas com hash bcrypt (fator de custo mínimo 10). |
| RNF-02 | Segurança | Autenticação JWT com expiração de no máximo 8 horas. |
| RNF-03 | Segurança | Todas as rotas exigem autenticação, exceto login e recuperação de senha. |
| RNF-04 | Segurança | Isolamento de dados — dentista só acessa os próprios pedidos. |
| RNF-05 | Usabilidade | Interface responsiva para desktop e tablet (resolução mínima 1024px). |
| RNF-06 | Usabilidade | Mensagens de erro claras e orientadas ao usuário em operações críticas. |
| RNF-07 | Desempenho | Listagem de pedidos carrega em até 3 segundos em condições normais. |
| RNF-08 | Desempenho | Upload de arquivos até 100 MB, com erro claro acima do limite. |
| RNF-09 | Disponibilidade | 95% de uptime em horário comercial (MVP). |
| RNF-10 | Manutenibilidade | Arquitetura em camadas (MVC), separação de responsabilidades. |
| RNF-11 | Rastreabilidade | Toda mudança de estado gera registro de auditoria sem falha. |
| RNF-12 | Compatibilidade | Chrome, Firefox e Edge nas versões dos últimos 2 anos. |

---

## 🎯 Escopo do MVP

### ✅ Dentro do escopo

- Aplicação web (browser) — sem mobile nativo.
- Operação para um único laboratório.
- Workflow completo de pedidos (criação → triagem → modelagem → aprovação → usinagem → finalização).
- Upload e versionamento de arquivos STL.
- Comentários e auditoria por pedido.
- Painel gerencial básico.

### ❌ Fora do escopo

- Aplicativo mobile nativo.
- Integração com fresadoras e impressoras 3D.
- Emissão de notas fiscais.
- Gestão financeira.
- O estado `USINAGEM` é apenas controle de status, sem acionar maquinário.

---

## 👨‍💻 Equipe

| Nome | E-mail |
|---|---|
| Kaio Antunes | kaio.coelho@ba.estudante.senai.br |
| João Matheus do Nascimento Silva | joao.m.silva13@ba.estudante.senai.br |
| Juan Pablo Cano | juan.cano@ba.estudante.senai.br |
| Paulo Filipe Nascimento Santana | paulo.f.santana@ba.estudante.senai.br |
| Victor Hugo Reis | victor.h.reis@ba.estudante.senai.br |

**Instituição:** SENAI SEDE — Camaçari, Bahia.

---

## 📚 Referências

- Spring Framework Documentation — https://docs.spring.io/spring-framework/docs/current/reference/html/
- TIOBE Index — https://www.tiobe.com/tiobe-index/
- MySQL 8.0 Reference Manual — https://dev.mysql.com/doc/refman/8.0/en/
- Amazon S3 Developer Guide — https://docs.aws.amazon.com/AmazonS3/latest/userguide/
- MDN Web Docs (JavaScript) — https://developer.mozilla.org/pt-BR/docs/Web/JavaScript

---

## 📄 Licença

Projeto acadêmico — uso restrito ao contexto do curso técnico SENAI. Sem licença open-source atribuída neste momento.
