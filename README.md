# Kalo — Contador de Calorias com IA

Web App / PWA de controlo de calorias, macronutrientes, hidratação, cafeína, peso, atividade e jejum intermitente — pronta a usar em telemóvel e computador, com sincronização **Supabase**, deploy **Vercel** e **Gemini API Key pessoal por utilizador**.

## Funcionalidades incluídas

- **Diário Multi-dia (`Hoje`, `Ontem`, dias anteriores):** Kcal, Hidratos, Proteína e Gorduras com barras de progresso, calorias restantes do dia e navegação entre datas.
- **Edição direta de gramas:** corrige as gramas de qualquer ingrediente (com botões `- / +` ou escrevendo o número exato) tanto antes de guardar a análise da IA como em refeições já registadas — calorias e macros recalculam automaticamente em tempo real.
- **Registo com IA (`/api/analyze-meal`):**
  - Foto da câmara ou galeria (com compressão automática)
  - Voz (`pt-PT`) e texto natural
  - Correção conversacional (*"Alterar alguma coisa?"*) + adicionar/remover ingredientes
  - **Chave pessoal por conta (BYOK):** cada utilizador introduz a sua própria `Gemini API Key` ao criar conta (ou em **Perfil**), guardada de forma privada com RLS no Supabase.
- **Produtos Embalados / Código de Barras (`/api/food-search`):** pesquisa na base Open Food Facts Portugal por nome ou código de barras com valores oficiais por 100 g e ajuste imediato de gramas.
- **Hidratação & Cafeína:** registo em 1 toque (`Água`, `Café`, `Chá verde`, `Sumo`) com eficiência de hidratação e limite diário de cafeína.
- **Jejum Intermitente:** protocolos `14:10`, `16:8`, `18:6` e `20:4` com temporizador em tempo real e histórico semanal.
- **Despensa Rápida:** guarda qualquer refeição como favorita em 1 toque e volta a registá-la quando quiseres.
- **Regras Inteligentes:** acumulação de calorias não usadas do dia anterior (*rollover*) e soma de calorias queimadas em treinos.

## Arranque local

```bash
npm install
cp .env.example .env.local
npm run dev
```
