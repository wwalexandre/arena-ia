# Arena IA: mapa mental e requisitos (Etapa 1)

> Board no Miro: https://miro.com/app/board/uXjVEJ0ujVY=/ (mapa mental, requisitos priorizados e MVP).

## A dor
Hoje a maioria das escolas usa IA de três jeitos: para o professor planejar e criar provas, para corrigir redações e como assistente de dúvidas. Em todos eles o aluno só consome a IA. Ninguém ensina o aluno a criar com ela, e a escola não tem como mostrar esse aprendizado. Quando um professor tenta fazer uma competição de projetos, tudo vai para planilha, formulário e grupo de mensagens: inscrição confusa, entrega sem padrão, nota sem critério claro e resultado contestado.

## Pesquisa de referência (não citar nomes nos materiais públicos)
- Escolas de ponta usam IA para o professor (planejar, avaliar, gerar insights), para corrigir redação e como avatar ou assistente.
- Formação docente em IA e manuais internos de uso já existem.
- Dados públicos: só 32% dos alunos do ensino médio dizem ter recebido orientação da escola sobre IA, e 22% das escolas têm algum guia (TIC Educação 2025, Cetic.br, citado pela Exame).
- Lacuna: tarefas que exijam pensar e criar, e não só responder. Nenhuma das referências põe o aluno como criador de soluções com IA, com avaliação transparente.

## Mapa mental

```mermaid
mindmap
  root((Arena IA))
    1 Dificuldade
      Aluno só consome IA, não cria com ela
      Competição de projetos sem estrutura
      Escola não mostra o aprendizado em IA
    2 Quem enfrenta
      Alunos
      Professores e coordenação
      Famílias
    3 Por que acontece
      IA usada só para responder e corrigir
      Inscrição e entrega em planilha e formulário
      Nota sem critério claro
    4 Impactos
      Uso raso e copiado da IA
      Pouco engajamento
      Resultado contestado
    5 Como um sistema ajuda
      Desafios com tema, regras e prêmio
      Equipes entregam projeto e declaram o uso de IA
      Jurados avaliam por critérios e o ranking sai sozinho
    6 Recursos necessários
      Cadastro de desafios
      Equipes e entrega do projeto
      Avaliação por critérios e ranking
    7 Ações no app
      Professor: criar desafio e mudar a fase
      Aluno: criar ou entrar em equipe e entregar
      Jurado: dar notas e comentar
    8 Dados armazenados
      Perfis
      Desafios
      Equipes, membros e avaliações
```

## Fases de um desafio
| Fase | O que acontece |
|---|---|
| Inscrições abertas | Alunos criam ou entram em equipes e enviam o projeto |
| Em avaliação | Entregas travadas; jurados dão notas por critério |
| Encerrado | Ranking e pódio aparecem para todos |

## Critérios de avaliação (1 a 5)
Criatividade · Impacto na escola ou comunidade · Uso crítico da IA · Execução e apresentação.

## Requisitos funcionais
| ID | Requisito | Prioridade |
|---|---|---|
| RF01 | Aluno cria conta e entra | Alta |
| RF02 | Professor cria, edita e exclui desafio | Alta |
| RF03 | Professor muda a fase do desafio | Alta |
| RF04 | Aluno cria equipe ou entra em uma existente | Alta |
| RF05 | Equipe entrega o projeto com declaração de uso de IA | Alta |
| RF06 | Equipe edita a entrega enquanto as inscrições estão abertas | Alta |
| RF07 | Jurado avalia cada projeto pelos quatro critérios | Alta |
| RF08 | Ranking calculado automaticamente pela média | Alta |
| RF09 | Pódio visível para todos quando o desafio encerra | Média |
| RF10 | Aluno sai da equipe ou o líder a exclui | Média |

## Requisitos não funcionais
- RNF01 Dados persistidos no Supabase, nunca só no navegador.
- RNF02 RLS: equipe vê só o próprio projeto até o fim das inscrições; notas só para jurados até o encerramento.
- RNF03 Papel de professor dado pela escola, nunca no cadastro.
- RNF04 Regras de fase garantidas no banco (não dá para entregar fora do prazo nem avaliar antes da hora).
- RNF05 Funciona no celular, contraste AA, validação e mensagens de sucesso e erro.
- RNF06 Ranking só com projetos enviados.

## MVP
Desafios com fases, equipes com entrega e declaração de uso de IA, avaliação por critérios, ranking e pódio. Fica fora: certificados, votação do público, upload de arquivos e notificações.
