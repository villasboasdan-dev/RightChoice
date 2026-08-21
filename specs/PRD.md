# 📄 Product Requirements Document (PRD.md)

## 1. Visão Geral do Produto
* O projeto consiste numa implementação ágil de ferramenta para simulado de questões de concurso.
* O foco é a alta repetição, usabilidade mobile (fricção zero) e gestão rigorosa de tempo, preparando o candidato para provas em um horizonte de 3 meses.

## 2. Stack Tecnológica
* Front-end: Next.js (React) + Tailwind CSS + next-pwa.
* Back-end (BaaS): Supabase (PostgreSQL).
* ETL (Data Pipeline): Python (pdfplumber + Regex) para processamento, pois o banco de questões será entregue em pdf.
* Hospedagem: Vercel.

## 3. Regras de Negócio e Dinâmica do Simulado
* Banca e Formato: Foco na banca Cesgranrio, com questões de múltipla escolha contendo 5 opções cada.
* Sistema de Pontuação: Cada resposta certa contabiliza 1 ponto, sem esquema de penalidade para respostas incorretas.
* Distribuição de Questões: A seleção das questões será randômica, porém, deverá respeitar estritamente o balanceamento (pesos/disciplinas) das provas anteriores.

## 4. Proporção das Sessões de Estudo

| Duração do Simulado | Proporção de Questões | Foco da Experiência |
| :--- | :--- | :--- |
| 4 horas | 100% da quantidade do edital  | Simulação real e treino de resistência. |
| 2 horas | 50% da quantidade do edital  | Revisão aprofundada com tempo moderado. |
| 1 hora | 25% da quantidade do edital  | Repetição rápida (ideal para rotina de transporte/intervalos). |

## 5. Interface e Experiência do Usuário (UI/UX) - Gamificação Lite
* **Estilo Visual Moderno e Gamificado**: Utilização de paletas de cores vibrantes (tons de índigo, esmeralda, rosa e violeta) com sombras suaves (`shadow-md`, `shadow-indigo-100`) e elementos altamente arredondados (formato pill-shape, `rounded-xl`, `rounded-full`).
* **Barra de Progresso Visual**: No topo da sessão ativa, uma barra de progresso colorida e contínua DEVE indicar visualmente a porcentagem de conclusão do simulado em vez de apenas texto.
* **Alta Fricção Zero**: Botões extra-largos com cantos arredondados, preenchimento generoso e efeitos de toque táteis para as alternativas, facilitando o toque em movimento (ex: estudando no transporte público).
* **Configuração de Tempo**: Cronômetro triplo exibindo Tempo Total Decorrido, Tempo na Questão Atual e Tempo Restante.
* **Ocultação de Tempo**: O usuário conta com a opção explícita de ocultar o tempo gasto por questão em tempo real antes de iniciar.
* **Configuração de Feedback**: O usuário pode optar por receber a mudança de cor vibrante nos botões de alternativa (verde para acerto, vermelho para erro) imediatamente com animações de toque.
* **Ocultação de Feedback**: É possível desativar a confirmação de acerto/erro para descobrir o resultado apenas no final da sessão.

## 6. Requisitos de Dados (Modelagem Básica)
* O banco de dados precisará conter a Banca e Órgão.
* É necessário armazenar o Ano de aplicação.
* As questões deverão ser armazenadas incluindo ano do concurso, se foi um concurso petrobras ou transpetro.
* A base deve registrar o enunciado da questão, e opções de resposta.
* Tags de disciplina são obrigatórias para viabilizar o balanceamento randômico (ex: Português, Matemática, Conhecimentos Específicos).