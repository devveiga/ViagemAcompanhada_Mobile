# Instruções de Entrega Final – Projeto de Desenvolvimento II (PD2)

Este diretório contém os artefatos finais para a avaliação da banca examinadora.

## 1. Identificação do Projeto

**Título do Projeto:** ViajAI – Planejamento e Acompanhamento de Viagens com Inteligência Artificial

**Integrantes:** [Nome Completo Aluno 1, Nome Completo Aluno 2]

## 2. Links Oficiais e Acesso Técnico

> Atenção: certifiquem-se de que as URLs abaixo estão públicas ou acessíveis para os avaliadores.

**Repositório no GitLab:** [Insira a URL completa aqui]
- Site/backend (Next.js): [URL do GitLab]
- App mobile (Expo/React Native): [URL do GitLab]

**Sistema em Produção (Hospedagem):**
- Site (Vercel): https://viagem-acompanhada.vercel.app
- App Android (APK gerado pelo EAS Build): https://expo.dev/artifacts/eas/n3vmBBpLETqzHgsT4AWnzIfASk9-rVM6fRU2GjfbxyE.apk

**Apresentação final:** https://canva.link/3rppv9t95uep9oq

### Credenciais de Acesso para a Banca

**Perfil Administrador / Gestor:** não se aplica. O sistema tem um único perfil de usuário (viajante). Não existe painel administrativo: cada usuário acessa apenas os próprios dados, por meio das políticas de Row Level Security (RLS) do banco.

**Perfil Cliente / Usuário Comum:**
- Usuário/E-mail: [Ex: banca@viajai.com]
- Senha: [Ex: SenhaBanca2026]

> Recomendação: essa conta já deve ter pelo menos uma viagem concluída com roteiro, gastos e fotos, para que a banca veja todas as telas (Dashboard, Histórico e Portfólio) sem precisar gerar conteúdo do zero.

### Instruções Adicionais de Acesso

- **Sem 2FA.** O login é feito apenas com e-mail e senha (Supabase Auth). A banca também pode criar uma conta nova pela tela de cadastro. Depois do cadastro, o usuário passa por uma tela de onboarding para completar o perfil.
- **Mesma conta no site e no app.** O site e o app mobile usam o mesmo projeto Supabase. Uma viagem criada no site aparece no app, e o contrário também vale.
- **App mobile (Android):** instale o APK pelo link acima. Pode ser preciso permitir "instalar apps de fontes desconhecidas". O app pede permissão de localização (para mostrar a posição atual no mapa do roteiro), de câmera e de galeria (para fotos da viagem e do perfil). Negar essas permissões não impede o uso das demais funcionalidades.
- **Geração de roteiro com IA:** depende do site em produção, porque as chaves do Gemini e do Tavily ficam só no servidor. Cada geração leva alguns segundos e consome a cota gratuita da API do Gemini. Se a cota acabar durante a avaliação, aparece uma mensagem de erro, e as demais funcionalidades (viagens salvas, gastos, fotos, mapa) continuam funcionando.
- **Nenhuma configuração prévia de banco ou hardware** é necessária para testar os ambientes em produção.

## 3. Checklist de Arquivos no Diretório

Garantam que os seguintes arquivos foram adicionados fisicamente a esta mesma pasta:

- [ ] **Artigo Científico:** arquivo em PDF seguindo estritamente o template da SBC.
- [ ] **Evidências de Extensão/Validação:** arquivo(s) de depoimento, relatórios de testes com usuários ou métricas de produção.

## 4. Informações Adicionais Importantes

### Arquitetura

O sistema tem dois clientes que compartilham a mesma base de dados:

- **Site (Next.js 16 + React 19, hospedado na Vercel):** interface web e rotas de API `/api/ai/generate` e `/api/ai/chat`, que concentram as chamadas à IA.
- **App mobile (Expo SDK 58 / React Native 0.88, Expo Router):** acessa o Supabase diretamente e chama as rotas de IA do site com `Authorization: Bearer <token>`. Nenhuma chave secreta fica embutida no app.
- **Supabase:** autenticação, PostgreSQL com RLS (`profiles`, `trips`, `itinerary_items`, `expenses`, `trip_photos`, `notifications`) e Storage (buckets `avatars` e `trip-photos`).

### Integrações e bibliotecas que merecem atenção

- **Google Gemini (`gemini-2.5-flash`) via Vercel AI SDK:** gera três opções de roteiro a partir das preferências do usuário (destino, datas, orçamento, estilo) e responde no assistente de chat de cada viagem.
- **Tavily:** busca na web em tempo real para dar contexto atualizado à IA (atrações, eventos, informações do destino).
- **Mapas sem chave paga:** Leaflet + OpenStreetMap dentro de uma WebView. A geocodificação usa Nominatim/Photon e o traçado das rotas entre os pontos do roteiro usa OSRM (`routing.openstreetmap.de`). A localização em tempo real usa `expo-location`.
- **Mídia:** `expo-image-picker` + `expo-file-system` para enviar fotos ao Supabase Storage.

### Funcionalidades principais

- Cadastro, login e onboarding de perfil (com foto).
- Dashboard com estatísticas e viagens recentes.
- Criação de viagem: formulário de preferências, geração de 3 roteiros por IA, escolha e salvamento.
- Detalhe da viagem: roteiro dia a dia (com alternativas e marcação de itens concluídos), mapa com a rota do dia, controle de gastos comparado ao orçamento, galeria de fotos e assistente de IA.
- Ciclo de status da viagem: rascunho → planejada → em andamento → concluída.
- Histórico de viagens e Portfólio (fotos das viagens concluídas).

### Limitações conhecidas do escopo atual

- O app mobile foi gerado e testado para **Android**. O build de iOS não foi distribuído, e o alvo web do Expo não é suportado (o site cumpre esse papel).
- A geração de roteiros depende da disponibilidade e da cota gratuita das APIs Gemini e Tavily.
- Os serviços públicos do OpenStreetMap (Nominatim, OSRM) têm limite de requisições. Em uso intenso, alguns pontos podem ficar sem rota traçada no mapa.
- Não há perfil administrativo nem moderação de conteúdo.

### Instruções de instalação local (caso a nuvem apresente instabilidade)

**Site:**
```bash
cd ViagemAcompanhada
npm install
# criar .env.local com NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
# GEMINI_API_KEY e TAVILY_API_KEY (ver .env.example)
npm run dev        # http://localhost:3001
```
As migrations do banco ficam em `supabase/migrations/` (`001_initial_schema.sql` e `002_storage_buckets.sql`).

**App mobile:**
```bash
cd ViagemAcompanhada_Mobile
npm install
cp .env.example .env
# preencher EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_ANON_KEY (mesmos valores do site)
# e EXPO_PUBLIC_API_URL (URL do site; em rede local use o IP da máquina, ex. http://192.168.0.10:3001)
npx expo start     # abrir no Expo Go ou em um emulador Android
```
