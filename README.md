# Arena IA

Plataforma de desafios e hackathons de projetos com IA da escola. O professor lança um desafio com tema, regras de IA e prêmio. Os alunos formam equipes, criam uma solução para um problema real e declaram como usaram a IA. Os jurados dão notas por critério (criatividade, impacto, uso crítico da IA e execução) e o ranking e o pódio saem sozinhos.

**Por que é um diferencial:** as escolas de referência usam IA para o professor planejar, para corrigir redação e como assistente de dúvidas. Em todos esses usos o aluno só consome a IA. Na Arena ele cria com ela, e a escola ganha um palco para mostrar isso.

## Links da entrega
- **Site no ar:** https://wwalexandre.github.io/arena-ia/ (GitHub Pages, ligado ao Supabase)
- Repositório: https://github.com/wwalexandre/arena-ia
- Etapa 4 (desenvolvimento): o papel do agente do Antigravity foi feito por um agente de IA (Claude Code), que recebeu o mapa do Miro, o protótipo do Stitch e o banco do Supabase e escreveu o código em `site/`
- Miro: https://miro.com/app/board/uXjVEJ0ujVY=/
- Stitch: export do projeto em `stitch/stitch_arena_ia_hackathon_platform/` (design system + 3 telas); projeto no Stitch: https://stitch.google.com/projects/14465969083972010943
- Slides da apresentação: https://claude.ai/artifact/U3E3bgxZJ9uGweRVCukLSH (privado até compartilhar)

## Pastas
- `01-mapa-mental-e-requisitos.md`: etapa 1 (dor, pesquisa, mapa mental, requisitos, MVP)
- `02-identidade-visual-e-stitch.md`: etapa 2 (nome, logotipo, paleta, tipografia, telas, prompt do Stitch)
- `supabase/schema.sql` + `supabase/seed-e-acesso-teste.md`: etapa 3 (estrutura, RLS e contas de teste)
- `site/`: etapa 4 (HTML, CSS e JS puro com supabase-js). A página inicial e a rota `#/como-funciona` trazem o guia completo: o que é um hackathon, linha do tempo, papéis, entrega, critérios, uso crítico da IA, exemplo e perguntas frequentes

## Como rodar
```powershell
python -m http.server 8790 --directory site
```
Rode o comando na pasta do repositório, abra http://localhost:8790 e entre com uma das contas de `supabase/seed-e-acesso-teste.md` (as senhas são entregues à parte).

## Banco (Supabase `escola-ia-atlas`, São Paulo)
| Tabela | Guarda | Acesso (RLS) |
|---|---|---|
| perfis | nome, papel (aluno ou professor), turma | cada um vê o próprio, os colegas de equipe e, se professor, todos; ninguém se promove |
| desafios | título, tema, regras de IA, prêmio, máximo por equipe, prazo, fase | todos leem; só professor cria; cada professor edita e exclui os seus |
| equipes | nome, líder, problema, solução, link, uso de IA, o que conferiram, enviado | a equipe e os jurados veem o projeto enquanto aberto; todos depois |
| membros | quem está em cada equipe | um aluno por equipe em cada desafio; respeita o limite de vagas |
| avaliacoes | notas de 1 a 5 nos 4 critérios e comentário | só jurados, só na fase de avaliação; a equipe vê depois do encerramento |

Regras no próprio banco: projeto só é enviado completo e com a declaração de uso de IA; nada muda depois que as inscrições fecham; ranking calculado por função (média dos critérios) e liberado para alunos só no encerramento.

## Testes executados em 26/11/2026 (etapa 5)
| # | Teste | Resultado |
|---|---|---|
| 1 | Navegar: entrar, desafios, desafio, como aluno e como jurada | ok |
| 2 | Cadastrar: Léo cria a equipe Água Viva e envia o projeto; professora lança desafio; Caio entra em Prato Limpo | ok, gravados |
| 3 | Consultar: lista de desafios por fase, equipes com vagas, projetos para o jurado, ranking | ok |
| 4 | Atualizar: rascunho depois envio; professora muda a fase e o prêmio; nota salva | ok |
| 5 | Conferir no Supabase | consulta SQL mostra Água Viva enviada, Caio em Prato Limpo e a nota nova |
| 6 | Validação e erros | nome vazio, envio incompleto, link inválido, nota faltando, máximo de 9 por equipe, senha errada |
| 7 | Celular (375 px) | uma coluna, sem rolagem horizontal |
| extra | Excluir desafio | ok |
| extra | Segurança | aluno não vê projeto de outra equipe, não entra em duas equipes, não dá nota, não edita depois do prazo e não vê o ranking antes do fim |
