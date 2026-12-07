# ViajAI — App Mobile

App mobile (Expo / React Native) do **ViajAI**, que acessa a **mesma base de dados Supabase** usada pelo site [`ViagemAcompanhada`](../ViagemAcompanhada). Você pode criar uma viagem no site e continuar editando no celular (e vice-versa) — é a mesma conta, os mesmos dados, em tempo real.

📊 **Apresentação:** [ver no Canva](https://canva.link/3rppv9t95uep9oq)

## Como a integração funciona

```
┌─────────────────┐        ┌──────────────────────┐
│   Site (Next.js) │        │   App mobile (Expo)   │
└───────┬──────────┘        └──────────┬───────────┘
        │                              │
        │   supabase-js (cookies)      │  supabase-js (AsyncStorage)
        ▼                              ▼
            ┌───────────────────────────────┐
            │     Supabase (mesmo projeto)   │
            │  Auth · Postgres (RLS) · Storage│
            └───────────────────────────────┘
        │                              │
        └──────────────┬───────────────┘
                        │  Authorization: Bearer <token>
                        ▼
            ┌───────────────────────────────┐
            │  Rotas /api/ai/* do site       │
            │  (Gemini + Tavily, só no server)│
            └───────────────────────────────┘
```

- **Autenticação e dados (trips, itinerary_items, expenses, trip_photos, profiles):** o app fala **direto com o Supabase** usando `@supabase/supabase-js`, igual ao site. O login é o mesmo (email/senha), e as políticas de RLS do banco (`user_id = auth.uid()`) continuam valendo — cada usuário só vê os próprios dados, em qualquer um dos dois apps.
- **Geração de roteiro com IA e chat assistente:** essas rotas precisam das chaves secretas `GEMINI_API_KEY` e `TAVILY_API_KEY`, que **nunca** devem ir para o app mobile. Por isso o app chama as rotas `/api/ai/generate` e `/api/ai/chat` que já existem no site, enviando `Authorization: Bearer <access_token>` (em vez do cookie que o navegador usa). Isso exigiu um pequeno ajuste no site — veja abaixo.

### Ajustes feitos no site (`../ViagemAcompanhada`)

Para o mobile conseguir autenticar nas rotas de IA sem cookies:

1. `src/lib/supabase/route-auth.ts` (novo) — helper que lê `Authorization: Bearer`, e se não houver, cai para o fluxo de cookies de sempre.
2. `src/app/api/ai/generate/route.ts` e `src/app/api/ai/chat/route.ts` — passaram a usar esse helper.
3. `src/middleware.ts` — rotas `/api/*` não são mais redirecionadas para `/login` quando não há cookie (cada rota já faz sua própria checagem e devolve 401 em JSON). Sem isso, qualquer chamada do app mobile seria redirecionada antes de chegar à rota.

Nenhum outro comportamento do site mudou — o fluxo por cookie continua funcionando exatamente como antes.

## Configuração

1. Copie `.env.example` para `.env`.
2. Preencha `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_ANON_KEY` com os **mesmos valores** do `.env` do site (mesmo projeto Supabase = mesma base de dados).
3. Preencha `EXPO_PUBLIC_API_URL` com a URL onde o site está rodando (ver comentários no `.env.example` para emulador Android / dispositivo físico / produção).
4. Rode o site (`cd ../ViagemAcompanhada && npm run dev`) se for testar geração de roteiro ou chat.

## Rodando o app

```bash
npm install
npx expo start
```

Escaneie o QR code com o app **Expo Go** (Android/iOS) ou rode num emulador (`npx expo run:android` / `npx expo run:ios` caso precise de um build de desenvolvimento por algum módulo nativo).

## Estrutura

```
src/
  app/                  rotas (Expo Router)
    (auth)/             login, cadastro
    (tabs)/             dashboard, histórico, portfólio, perfil
    onboarding.tsx       completar perfil após cadastro
    trips/new.tsx         criar viagem + gerar roteiro com IA
    trips/[id]/           detalhe (roteiro/gastos/fotos/assistente) e edição
  components/            UI genérica + componentes de domínio (viagens, chat)
  context/auth-context.tsx  sessão Supabase + perfil
  lib/
    supabase.ts          cliente Supabase (mesmo projeto do site)
    ai.ts                 chamadas às rotas /api/ai/* do site (Bearer token)
  types/                 tipos espelhados do site (mesmo schema de banco)
```

## Funcionalidades

- Login / cadastro / completar perfil (com foto)
- Dashboard com estatísticas e viagens recentes
- Criar viagem: formulário de preferências → 3 roteiros gerados por IA → escolher e salvar
- Detalhe da viagem: roteiro (com alternativas e conclusão de itens), controle de gastos vs. orçamento, galeria de fotos, assistente de IA por viagem
- Editar / excluir viagem, mudar status (rascunho → planejada → em andamento → concluída)
- Histórico de todas as viagens e Portfólio (fotos das viagens concluídas)
- Perfil (editar dados, trocar avatar, sair da conta)

## Notas

- O destino `web` do Expo não é suportado para este app (o cliente Supabase usa `AsyncStorage`, que depende de APIs de browser indisponíveis durante a renderização estática em Node); o app foi feito para iOS/Android.
- Datas usam `@react-native-community/datetimepicker`; upload de fotos usa `expo-image-picker` + `expo-file-system`, enviando para os mesmos buckets do Supabase Storage que o site usa (`trip-photos`, `avatars`).
