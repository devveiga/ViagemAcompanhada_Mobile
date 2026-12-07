# Instruções de Entrega Final – Projeto de Desenvolvimento II (PD2)

Este diretório contém os artefatos finais para a avaliação da banca examinadora.

## 1. Identificação do Projeto

- Título do Projeto: ViajAI – Planejamento e Acompanhamento de Viagens com Inteligência Artificial
- Integrantes: Vitor Duarte Veiga, Arthur Xavier

## 2. Links Oficiais e Acesso Técnico

Atenção: Certifiquem-se de que as URLs abaixo estão públicas ou acessíveis para os avaliadores.

- Repositório no GitLab: https://gitlab.com/viajaai/viajaai
- Sistema em Produção (Hospedagem): https://viagem-acompanhada.vercel.app (site) — App Android (APK): https://expo.dev/artifacts/eas/n3vmBBpLETqzHgsT4AWnzIfASk9-rVM6fRU2GjfbxyE.apk
- Apresentação final: https://canva.link/3rppv9t95uep9oq

### Credenciais de Acesso para a Banca:

Perfil Administrador / Gestor:

- Usuário/E-mail: Não se aplica (o sistema não possui perfil administrativo; cada usuário acessa apenas os próprios dados)
- Senha: Não se aplica

Perfil Cliente / Usuário Comum (se aplicável):

- Usuário/E-mail: banca@viajai.example
- Senha: BancaViajAI2026!

Instruções Adicionais de Acesso: o sistema não possui validação em duas etapas (2FA): o login é feito apenas com e-mail e senha. A conta acima foi criada exclusivamente para a banca, com e-mail fictício, e já contém uma viagem concluída com roteiro, gastos e fotos. A mesma conta funciona no site e no app, pois ambos usam a mesma base de dados (Supabase). Para o app, basta instalar o APK no Android (pode ser preciso permitir "instalar apps de fontes desconhecidas"); as permissões de localização, câmera e galeria são opcionais. Não é necessária nenhuma configuração prévia de banco de dados nem simulação de hardware. A geração de roteiros com IA depende da cota gratuita da API do Gemini: se ela se esgotar durante a avaliação, aparece uma mensagem de erro e as demais funcionalidades continuam disponíveis.

## 3. Checklist de Arquivos no Diretório

Garantam que os seguintes arquivos foram adicionados fisicamente a esta mesma pasta:

[ ] Artigo Científico: Arquivo em formato PDF seguindo estritamente o template da SBC.

[ ] Evidências de Extensão/Validação: **Arquivo(s) de depoimento,** relatórios de testes com usuários ou métricas de produção.

## 4. Informações Adicionais Importantes

**Arquitetura.** O repositório tem duas pastas que compartilham a mesma base de dados: `site/`, com o site e o backend em Next.js 16 hospedados na Vercel, incluindo as rotas de IA `/api/ai/generate` e `/api/ai/chat`; e `mobile/`, com o app Android em Expo SDK 58 / React Native, que acessa o Supabase diretamente e chama as rotas de IA do site com `Authorization: Bearer <token>`. Nenhuma chave secreta fica embutida no app. O Supabase fornece autenticação, PostgreSQL com Row Level Security e Storage para as fotos.

**Integrações.**

- Google Gemini (`gemini-2.5-flash`), via Vercel AI SDK: gera três opções de roteiro a partir das preferências do usuário e responde no assistente de chat de cada viagem.
- Tavily: busca na web em tempo real para dar contexto atualizado à IA (atrações, eventos, informações do destino).
- Mapas sem chave paga: Leaflet + OpenStreetMap; geocodificação com Nominatim/Photon e traçado de rotas com OSRM; localização em tempo real com `expo-location`.

**Limitações conhecidas.**

- O app mobile foi gerado e testado apenas para Android; o site cumpre o papel da versão web.
- A geração de roteiros depende da disponibilidade e da cota gratuita das APIs Gemini e Tavily.
- Os serviços públicos do OpenStreetMap têm limite de requisições; em uso intenso, alguns pontos podem ficar sem rota traçada no mapa.
- Não há perfil administrativo nem moderação de conteúdo.

**Instalação local (caso a nuvem apresente instabilidade).**

- Site: `cd site && npm install`, criar `.env.local` a partir do `.env.example` (Supabase, `GEMINI_API_KEY`, `TAVILY_API_KEY`) e rodar `npm run dev` (http://localhost:3001). As migrations do banco ficam em `site/supabase/migrations/`.
- App: `cd mobile && npm install`, copiar `.env.example` para `.env` (mesmo Supabase do site e `EXPO_PUBLIC_API_URL` apontando para o site) e rodar `npx expo start`.
