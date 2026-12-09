# ATS Resume Tailor

Aplicação web para adaptar um currículo a uma vaga sem inventar experiência. O texto do currículo base é a fonte da verdade: a IA reorganiza, reescreve e destaca o que já está lá, e aponta o que a vaga pede e o currículo não sustenta.

O resultado aparece numa prévia em folha A4 e pode ser baixado como PDF de coluna única, com fonte Helvetica e links reais de contato, pensado para leitura por sistemas ATS.

## O que a aplicação faz

1. Guarda no navegador um perfil fixo (nome, cidade, e-mail, telefone, LinkedIn, GitHub e portfólio). Esses dados entram só no cabeçalho da prévia e do PDF. Eles não são enviados à IA.
2. Extrai o texto de um PDF de currículo e permite revisar ou editar esse texto antes de continuar.
3. Recebe a descrição da vaga e gera uma versão adaptada mais a análise de aderência.
4. Permite complementar com fatos reais que ficaram de fora. A atualização incorpora só esse complemento, recalcula a análise e guarda a versão anterior para desfazer.
5. Gera o arquivo `Curriculo_[Nome]_[Cargo].pdf` no navegador.

A análise mostra:

- porcentagem de aderência e a justificativa
- palavras-chave da vaga que entraram no currículo e as que ficaram de fora por falta de evidência
- pontos fortes sustentados pelo material
- requisitos ainda ausentes
- sugestões de cursos, certificações ou projetos, sem afirmar que a pessoa já os possui

O texto gerado sai no idioma da descrição da vaga. Se o idioma não estiver claro, o padrão é português do Brasil.

## O que ela não faz

- Não cria empresas, cargos, datas, métricas, cursos ou tecnologias que não estejam no currículo base ou no complemento digitado.
- Não guarda a descrição da vaga nem o currículo gerado. Um recarregamento da página volta para a tela inicial; perfil e texto do currículo base permanecem neste navegador.
- Não lê PDF que seja só imagem. O arquivo precisa ter texto selecionável.

## Requisitos

- Node.js 20.9 ou superior
- npm
- Uma chave de API da OpenAI com acesso ao modelo configurado

## Configuração

Na raiz do projeto, copie o exemplo e preencha a chave:

```bash
cp .env.example .env.local
```

```env
OPENAI_API_KEY=sua_chave_aqui
OPENAI_MODEL=gpt-6.2-sol
```

| Variável | Obrigatória | Função |
| --- | --- | --- |
| `OPENAI_API_KEY` | Sim | Chave usada só no servidor, nas rotas que geram e atualizam o currículo. |
| `OPENAI_MODEL` | Não | Modelo enviado à API. Se omitir, o código usa `gpt-6.2-sol`. |

O Next.js lê `.env.local` e também `.env`. Use `.env.local` para a chave local. Os dois arquivos estão no `.gitignore`. Só `.env.example` vai para o Git, e ele não contém segredo.

Depois de alterar o ambiente, reinicie o servidor de desenvolvimento.

## Como rodar

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

Outros comandos:

```bash
npm run build   # gera a versão de produção
npm run start   # sobe a versão gerada por build
npm run lint    # roda o ESLint
```

## Como usar

1. Preencha **Meu perfil fixo**. A gravação no navegador é automática.
2. Em **Currículo base**, envie um PDF com texto selecionável, de até 5 MB. Confira o texto extraído e corrija o que a extração tiver quebrado. Dá para trocar o arquivo ou remover o currículo salvo.
3. Cole a descrição da vaga em **Vaga alvo**.
4. Clique em **Analisar e Adaptar Currículo**.
5. Na revisão, a esquerda é a prévia do que será exportado e a direita é a análise.
6. Se você já domina algum termo que ficou ausente, descreva o fato real em **Complementar informações reais** e clique em **Atualizar**. O campo precisa ter texto.
7. **Desfazer última atualização** restaura a versão anterior desta sessão, sem chamar a IA de novo.
8. **Gerar PDF** baixa o arquivo. **Nova vaga / Editar base** volta ao formulário sem apagar o perfil nem o currículo base. Se a revisão ainda estiver na memória, **Voltar à revisão** reabre a última versão desta sessão.

## Onde cada dado fica

| Dado | Onde fica | Vai para a OpenAI? |
| --- | --- | --- |
| Nome, contatos e links | `localStorage` deste navegador | Não |
| Texto e nome do arquivo do currículo base | `localStorage` deste navegador | Sim, o texto |
| Descrição da vaga | Só na memória da aba | Sim |
| Currículo gerado e análise | Só na memória da aba | Sim, na atualização |
| Complemento digitado na revisão | Só até a atualização terminar | Sim |

As chaves locais são `ats-resume-tailor:profile` e `ats-resume-tailor:base-resume`. Limpar os dados do site no navegador apaga o perfil e o currículo base.

## Limites e erros comuns

- PDF maior que 5 MB, arquivo que não é PDF ou PDF sem texto retornam erro na extração. Nesse caso, troque o arquivo por um PDF com texto selecionável.
- Sem `OPENAI_API_KEY`, a análise avisa que a chave não está configurada. Crie o `.env.local` e reinicie o `npm run dev`.
- Com a chave recusada, a tela pede para conferir `OPENAI_API_KEY`. Com créditos ou cota esgotados, avisa que o saldo acabou e mostra um link para a cobrança da OpenAI.
- Se a OpenAI limitar pedidos demais por um instante, a tela pede para esperar e tentar de novo. Se o serviço estiver fora, pede para tentar em instantes.

## Mapa do código

```text
src/app/page.tsx                 Tela inicial e revisão
src/components/SetupForm.tsx     Perfil, upload e vaga
src/components/ResumePreview.tsx Prévia A4
src/components/AnalysisPanel.tsx Análise, complemento e download do PDF
src/components/ResumePdfDocument.tsx Documento PDF
src/app/api/parse-pdf/route.ts   Extração do texto do PDF
src/app/api/tailor/route.ts      Primeira versão e análise
src/app/api/refine/route.ts      Atualização com o complemento
src/lib/prompts.ts               Regras da IA
src/lib/schemas.ts               Contratos dos dados
src/lib/openai.ts                Cliente, modelo e chamada estruturada
src/lib/storage.ts               Leitura e gravação no navegador
```
