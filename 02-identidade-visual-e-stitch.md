# Arena IA: identidade visual (Etapa 2)

**Nome:** Arena IA. Arena é onde se compete e se mostra o que sabe: o nome passa a ideia de desafio, torcida e palco para os alunos.
**Logotipo:** `site/logo.svg`: um troféu âmbar sobre um quadrado índigo, com um pequeno nó de rede no centro (a IA dentro da conquista).

## Paleta
| Uso | Hex | Justificativa | Contraste |
|---|---|---|---|
| Primária | #3B3FD8 | Índigo: tecnologia e confiança | 7,3:1 sobre branco |
| Destaque | #FFB703 | Âmbar: troféu, prêmio, energia (sempre com texto escuro) | 10,3:1 com #14142B |
| Texto | #14142B | Leitura confortável | 16,9:1 sobre o fundo |
| Fundo | #F7F7FB | Branco frio, menos cansativo | n/a |
| Fase aberta | #14573F sobre #E3F4EC | Verde: pode participar | 7,5:1 |
| Fase em avaliação | #8A5A00 sobre #FFF1CC | Âmbar: aguardando jurados | 5,3:1 |
| Fase encerrada | #2A2DA0 sobre #E8E9FB | Índigo: resultado final | 8,8:1 |

O nome da fase sempre aparece escrito no selo, então a cor nunca é o único sinal.

## Tipografia
Sora nos títulos (geométrica, com cara de competição) e Inter no texto (legível no celular). Corpo de 16 px, linha 1,6.

## Componentes
Selo de fase, cartão de desafio com prêmio, formulário de projeto com bloco "Como vocês usaram a IA", seletor de notas por critério, tabela de ranking, pódio, avisos de sucesso e erro.

## Telas (3)
1. **Entrar:** explica a Arena em três passos e tem login e cadastro de aluno.
2. **Desafios:** lista com fase, prêmio e prazo; o professor cria, edita, muda a fase e exclui.
3. **Desafio:** para o aluno, criar ou entrar em equipe e entregar o projeto; para o jurado, dar notas por critério; no fim, pódio e ranking para todos.

Responsivo: no celular os cartões viram uma coluna e o ranking rola dentro da própria caixa.

## Prompt para o Stitch
"Design a mobile-first responsive web app called 'Arena IA' for a Brazilian school: a platform for AI project challenges and hackathons. Palette: primary #3B3FD8, accent #FFB703 (trophy), text #14142B, background #F7F7FB. Phase badges: 'Inscrições abertas' green, 'Em avaliação' amber, 'Encerrado' indigo. Fonts Sora and Inter. Three screens: (1) landing and login explaining 'Desafio, Equipe e projeto, Avaliação e pódio'; (2) challenge list with phase badge, prize and deadline, teacher can create challenges; (3) challenge page where students create or join a team and submit a project with a section 'Como vocês usaram a IA', judges score 4 criteria from 1 to 5 (Criatividade, Impacto, Uso crítico da IA, Execução), and a final podium with ranking. Accessible, rounded cards, Portuguese copy."

## Do Stitch para o código (26/11/2026)
Projeto no Stitch: https://stitch.google.com/projects/14465969083972010943

O export do Stitch está em `stitch/stitch_arena_ia_hackathon_platform/`: o design system (`arena_ia_design_system.md`) e as três telas em HTML (início e login, desafios, página do desafio). O site em `site/` implementa essas telas ligadas ao Supabase:

| Tela do Stitch | No site |
|---|---|
| Início e login: hero, cartão de acesso, três etapas com ícones | Igual, com login real e aba "Criar conta de aluno" no lugar do seletor Estudante/Professor (o papel vem do banco) |
| Desafios: chips de fase, cartões com prêmio e prazo, modal "Criar desafio" | Igual, com dados reais, contagem de equipes, editar e excluir no rodapé do cartão |
| Página do desafio: banner, abas Equipe, Avaliação e Pódio, notas de 1 a 5 com total de 20 | Igual; cada aba muda conforme aluno ou jurado e conforme a fase |
| Navegação inferior no celular | Igual: Desafios, Desafio atual e Sair |

Os tokens do design system (cores, raios, espaçamentos e tipografia) viraram variáveis CSS em `site/style.css`, sem depender do Tailwind em tempo de execução. Os ícones são os Material Symbols usados pelo Stitch.
