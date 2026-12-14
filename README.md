<div align="center">

# 🔎 Consulta CNPJ

**Digite um CNPJ e veja, numa ficha só, se a empresa está ativa, o que ela faz, onde fica e quem são os sócios.**
Já aceita o **novo CNPJ alfanumérico** que a Receita Federal começou a emitir em julho de 2026.

[![Testes e publicação](https://github.com/Almeideca/consulta-cnpj/actions/workflows/ci.yml/badge.svg)](https://github.com/Almeideca/consulta-cnpj/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React_19-20232a?logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646cff?logo=vite&logoColor=white)
![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-ffd23f)

### [▶ Testar agora](https://almeideca.github.io/consulta-cnpj/) · [Exemplo: Banco do Brasil](https://almeideca.github.io/consulta-cnpj/?cnpj=00000000000191)

</div>

---

## O problema

Quem trabalha com cadastro de clientes e fornecedores (ERP, financeiro, fiscal) consulta CNPJ o dia inteiro.
O site da Receita exige captcha e mostra os dados de um jeito difícil de ler e de copiar. E a partir de
julho de 2026 surgiu um problema novo: **CNPJs com letras** (`12.ABC.345/01DE-35`), que muitos sistemas
ainda recusam como "inválido".

## O que ele faz

| | |
|---|---|
| ✅ **Valida antes de consultar** | Os dígitos verificadores são conferidos no navegador. Errou um número? Você fica sabendo na hora, e o sistema ainda diz qual seria o dígito certo. |
| 🔤 **CNPJ alfanumérico** | Máscara, validação e consulta funcionam com o formato novo. |
| 🟢 **Situação em destaque** | Ativa, suspensa, inapta ou baixada, com cor, data e motivo. |
| 📋 **Pronto para o cadastro** | Um clique copia razão social, CNAE, endereço e contato em texto pronto para colar no ERP. Também exporta JSON. |
| 🏢 **Ficha completa** | Tempo de empresa, porte, capital social, regime (MEI / Simples), atividades, endereço com link para o mapa e quadro de sócios. |
| 🔗 **Link compartilhável** | `?cnpj=...` na URL abre direto na empresa. |
| 🕘 **Consultas recentes** | Guardadas só no seu navegador (localStorage). |

## Como funciona o CNPJ alfanumérico

A regra do dígito verificador continua sendo o **módulo 11**. A única mudança é o valor de cada caractere:
**código ASCII − 48**. Assim, `0`–`9` continuam valendo 0–9 e `A`–`Z` passam a valer 17–42.
Os dois últimos caracteres (os dígitos verificadores) continuam sendo sempre números.

```ts
// src/lib/cnpj.ts
function valor(caractere: string): number {
  return caractere.charCodeAt(0) - 48 // '7' → 7, 'A' → 17
}
```

Por isso o mesmo código valida os dois formatos, e os CNPJs antigos continuam válidos sem nenhuma conversão.

## Decisões técnicas

- **Sem back-end.** A [BrasilAPI](https://brasilapi.com.br) libera CORS, então o navegador consulta direto. Isso mantém o projeto gratuito e simples de publicar no GitHub Pages.
- **Camada de tradução (`mapear`).** A resposta da API é convertida em um objeto `Empresa` já formatado (CNAE `6422-1/00`, telefone, CEP, datas, "Médio ou grande" em vez de `DEMAIS`). Os componentes não conhecem o formato da API: se a fonte de dados mudar, só essa função muda.
- **Erros com mensagem humana.** 404, 400, 429 (limite de consultas), tempo esgotado e falta de internet viram mensagens claras, e não um "erro desconhecido".
- **Cancelamento de requisições.** Se você faz uma nova busca antes da anterior terminar, a anterior é cancelada com `AbortController`. Assim, uma resposta atrasada nunca sobrescreve a mais recente.
- **Testes com `fetch` injetado.** A função `consultar` recebe o `fetch` por parâmetro, então os testes simulam cada resposta da API sem acessar a internet.

## Rodando localmente

```bash
npm install
npm run dev     # http://localhost:5173/consulta-cnpj/
npm test        # 44 testes (validação, formatação, API e histórico)
npm run build   # checagem de tipos + build de produção
```

## Estrutura

```
src/
├── lib/
│   ├── cnpj.ts        validação (numérico e alfanumérico), dígitos e máscara
│   ├── api.ts         consulta à BrasilAPI com tempo limite, cancelamento e erros tratados
│   ├── empresa.ts     tradução da resposta da API para a ficha + texto de cadastro
│   └── historico.ts   consultas recentes no localStorage
├── componentes/
│   ├── Busca.tsx      campo com máscara, exemplos e recentes
│   └── Ficha.tsx      ficha da empresa
└── App.tsx            estados da tela (início, carregando, erro, resultado)
```

## Fonte dos dados

Dados públicos do Cadastro Nacional da Pessoa Jurídica, disponibilizados pela Receita Federal
e servidos pela [BrasilAPI](https://brasilapi.com.br/docs#tag/CNPJ). Os dados podem ter alguns dias de atraso em relação à Receita.

---

<div align="center">

Feito por **Gustavo Almeida** · [Portfólio](https://almeideca.github.io) · [LinkedIn](https://www.linkedin.com/in/gustavo-almeida-421711200)

</div>
