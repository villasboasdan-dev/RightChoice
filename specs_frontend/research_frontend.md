# Research: Tradução Visual e Arquitetura Frontend

## 1. Diretrizes Visuais (Design Gamificado)
* **Paleta de Cores:** Fundo neutro (cinza-claro `bg-gray-50`) para reduzir o cansaço visual em sessões longas de simulado. Cores primárias vibrantes (Verde para acerto, Vermelho para erro) serão reservadas estritamente para o feedback após a interação tátil do usuário.
* **Tipografia:** Fonte arredondada e moderna — **Nunito** (decisão 2026-08-26), carregada via `next/font/google` no `src/pages/_app.tsx` e herdada por `font-sans` (Tailwind). Promove leitura leve de enunciados densos e quebra o padrão rígido de cadernos de concurso.
* **Botões Táteis (3D):** Elementos interativos devem simular profundidade mecânica utilizando bordas inferiores espessas nativas do Tailwind (`border-b-[6px]`) e animações de estado (`active:translate-y-1`), garantindo a premissa de "alta fricção zero" durante o uso no celular.

## 2. Estrutura de Layout (Mobile PWA)
* **Navegação Superior (Header):** Topo flexível contendo controle de saída imediato, placar dinâmico (Score) centralizado e indicador visual de tempo/cronômetro.
* **Barra de Progresso:** Linha horizontal fluida (`rounded-full`) posicionada abaixo do cabeçalho, comunicando visualmente o avanço do usuário dentro dos ciclos estipulados de 1h, 2h ou 4h.
* **Área de Resolução:** O corpo principal utilizará flexbox vertical (`flex-col`) para apresentar o enunciado e as alternativas. O layout deve prever a acomodação de exatas 5 opções empilhadas simétricas, equidistantes e de mesma dimensão (padrão banca Cesgranrio).

## 3. Conexão com o Modelo de Dados e Integração
* **Componentes Ricos:** O layout do cartão de questão adapta-se condicionalmente aos campos `possui_imagem` e `texto_apoio_id` do banco. **Fase atual**: o pipeline ETL entrega `descricao_imagem` (texto), não arquivos de imagem — portanto imagens são exibidas como aviso textual e os textos de apoio num painel recolhível. Hospedagem real de imagens (Supabase Storage) fica fora de escopo. Ver `spec_frontend.md` §7.
* **Segurança de Estado:** Como o aplicativo Front-End consome a chave pública (`anon`) do Supabase, o fluxo visual não tentará gravar as respostas no banco. Toda a pontuação gerada pelo feedback de cor será gerenciada e retida no estado da memória do dispositivo durante a sessão.

## 4. Viabilidade Técnica e Qualidade
* **Framework e Estilo:** A interface mapeada será codificada exclusivamente com Tailwind CSS sobre o ecossistema Next.js, evitando bibliotecas pesadas de interface de terceiros.
* **TDD Habilitado:** Seguindo o setup do compilador SWC, todas as micro-interações traduzidas (clique no botão 3D, ativação de cores) suportarão testes nativos usando Jest e JSDOM.