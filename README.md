# PROJECT: DEADZONE

Protótipo de FPS on-rails roguelike em navegador, construído com PlayCanvas + TypeScript.

## Executar localmente

```bash
npm install
npm run dev
```

## Publicação
O GitHub Actions compila o projeto e publica a pasta `dist` no GitHub Pages a cada push na branch `main`.

URL esperada: https://dontreiji.github.io/PROJECT-DEADZONE/

## Estado
Este é um protótipo desktop inicial: corredor 3D, inimigos comuns e elite, munição/recarregamento e cobertura. WebXR/controles VR e geração procedural completa ainda não estão implementados.

## Contas, progresso na nuvem e ranking

A autenticação usa Supabase Auth; senhas nunca são gravadas em localStorage nem no repositório. O jogo usa somente a chave pública/anon do projeto. **Nunca configure a chave `service_role` no frontend ou no GitHub Pages.**

1. Crie um projeto no Supabase.
2. Abra o SQL Editor e execute `supabase/schema.sql`.
3. Em Authentication, habilite cadastro por e-mail e defina se a confirmação de e-mail será obrigatória.
4. Em Project Settings → API, copie a Project URL e a chave publicável/anon. Em Authentication → URL Configuration, configure como Site URL `https://dontreiji.github.io/PROJECT-DEADZONE/` e adicione essa URL e `http://localhost:5173/**` à lista de Redirect URLs.
5. Para desenvolvimento local, copie `.env.example` para `.env.local` e preencha:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
6. No GitHub, abra Settings → Secrets and variables → Actions e crie os mesmos dois secrets. O workflow injeta esses valores no build de produção.
7. Rode `npm install` e `npm run dev`.

Sem essas duas variáveis, o jogo continua funcionando em modo local; login e ranking online ficam desativados. O progresso local existente é enviado para a conta no primeiro login e passa a ser sincronizado.

### Ranking e integridade

A tabela de ranking é pública para leitura, enquanto os saves são privados por usuário via Row Level Security. A função SQL exige sessão autenticada, valida limites e impede reutilizar o mesmo identificador de corrida. Isso é uma proteção inicial para ranking comunitário casual, **não é anti-cheat completo**: pontuação enviada pelo cliente ainda pode ser adulterada por alguém com conhecimento técnico. Para ranking competitivo, a próxima etapa é validar eventos/replay no servidor ou executar a simulação autoritativa no backend.
