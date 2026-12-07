# Kalo — Contador de Calorias com IA

Web App / PWA de controlo de calorias, macronutrientes, hidratação, cafeína, peso, atividade e jejum intermitente — inspirada num design tátil *light paper + dark bento*.

## Funcionalidades incluídas (MVP)

- **Diário "Hoje"**: resumo de Kcal, Hidratos, Proteína e Gorduras com números tabulares e lista de refeições com barras coloridas e foto.
- **Registo com IA (`/api/analyze-meal`)**:
  - Tirar foto ou escolher da galeria (com compressão automática no cliente)
  - Teste em 1 toque com foto de exemplo
  - Registo por voz (`pt-PT`) e texto natural
  - Detalhe de ingredientes editável e correção conversacional (*"Alterar alguma coisa?"*)
  - Integração pronta com **Gemini 2.5 Flash** (`GEMINI_API_KEY`) + estimador local de demonstração
- **Hidratação & Cafeína**: cartões táteis (`Água`, `Café`, `Chá verde`, `Sumo`) com eficiência de hidratação e limite de cafeína.
- **Jejum Intermitente**: temporizador 16:8 + histórico semanal.
- **Despensa Rápida & Relatórios**: refeições favoritas em 1 toque e gráfico semanal/mensal.
- **Regras Inteligentes**: acumular calorias não usadas do dia anterior (*rollover*) e somar calorias queimadas em treinos.
- **Pronto para Supabase & Vercel**: schema SQL completo em `supabase/schema.sql` com RLS e bucket `meal-photos`.

## Arranque local

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Variáveis de ambiente

- `NEXT_PUBLIC_SUPABASE_URL` — URL do projeto Supabase
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Chave pública `anon` do Supabase
- `GEMINI_API_KEY` — Chave da API Google Gemini (visão + texto)
