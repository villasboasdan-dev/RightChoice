# 📄 Product Requirements Document (PRD.md)

## 1. Visão Geral do Produto
* [cite_start]O projeto consiste numa implementação ágil de ferramenta para simulado de questões de concurso[cite: 101].
* [cite_start]O foco é a alta repetição, usabilidade mobile (fricção zero) e gestão rigorosa de tempo, preparando o candidato para provas em um horizonte de 3 meses[cite: 102].

## 2. Stack Tecnológica
* [cite_start]Front-end: Next.js (React) + Tailwind CSS + next-pwa[cite: 103].
* [cite_start]Back-end (BaaS): Supabase (PostgreSQL)[cite: 104].
* [cite_start]ETL (Data Pipeline): Python (pdfplumber + Regex) para processamento, pois o banco de questões será entregue em pdf[cite: 104].
* [cite_start]Hospedagem: Vercel[cite: 105].

## 3. Regras de Negócio e Dinâmica do Simulado
* [cite_start]Banca e Formato: Foco na banca Cesgranrio, com questões de múltipla escolha contendo 5 opções cada[cite: 105].
* [cite_start]Sistema de Pontuação: Cada resposta certa contabiliza 1 ponto, sem esquema de penalidade para respostas incorretas[cite: 106].
* [cite_start]Distribuição de Questões: A seleção das questões será randômica, porém, deverá respeitar estritamente o balanceamento (pesos/disciplinas) das provas anteriores[cite: 107].

## 4. Proporção das Sessões de Estudo

| Duração do Simulado | Proporção de Questões | Foco da Experiência |
| :--- | :--- | :--- |
| 4 horas | [cite_start]100% da quantidade do edital [cite: 109] | [cite_start]Simulação real e treino de resistência[cite: 110]. |
| 2 horas | [cite_start]50% da quantidade do edital [cite: 110] | [cite_start]Revisão aprofundada com tempo moderado[cite: 111]. |
| 1 hora | [cite_start]25% da quantidade do edital [cite: 111] | [cite_start]Repetição rápida (ideal para rotina de transporte/intervalos)[cite: 112]. |

## 5. Interface e Experiência do Usuário (UI/UX)
* [cite_start]Alta Fricção Zero: Botões largos para as alternativas, facilitando o toque em movimento (ex: estudando no transporte público)[cite: 112].
* [cite_start]Configuração de Tempo: Cronômetro triplo exibindo Tempo Total Decorrido, Tempo na Questão Atual e Tempo Restante[cite: 113].
* [cite_start]Ocultação de Tempo: O usuário conta com a opção explícita de ocultar o tempo gasto por questão em tempo real antes de iniciar[cite: 113].
* [cite_start]Configuração de Feedback: O usuário pode optar por receber a mudança de cor nos botões de alternativa (verde para acerto, vermelho para erro) imediatamente[cite: 114].
* [cite_start]Ocultação de Feedback: É possível desativar a confirmação de acerto/erro para descobrir o resultado apenas no final da sessão[cite: 114].

## 6. Requisitos de Dados (Modelagem Básica)
* [cite_start]O banco de dados precisará conter a Banca e Órgão[cite: 115].
* [cite_start]É necessário armazenar o Ano de aplicação[cite: 116].
* [cite_start]As questões deverão ser armazenadas incluindo ano do concurso, se foi um concurso petrobras ou transpetro[cite: 116].
* [cite_start]A base deve registrar o enunciado da questão, e opções de resposta[cite: 117].
* [cite_start]Tags de disciplina são obrigatórias para viabilizar o balanceamento randômico (ex: Português, Matemática, Conhecimentos Específicos)[cite: 118].