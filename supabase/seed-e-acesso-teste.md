# Acessos de teste e dados fictícios

Projeto Supabase: `escola-ia-atlas` (ref `oqzdexotxuowcejfkdil`, região São Paulo). Contas só deste projeto de teste. As senhas não ficam no repositório: são entregues ao professor à parte.

| Papel | Nome | E-mail |
|---|---|---|
| Professora e jurada | Profa. Helena | professora.teste@atlas.test |
| Aluna (2ºA) | Bia | aluna.teste@atlas.test |
| Aluno (2ºA) | Caio | aluno.teste@atlas.test |
| Aluna (2ºB) | Duda | aluna2.teste@atlas.test |
| Aluno (2ºB) | Léo | aluno2.teste@atlas.test |

Dados:
- **Desafio Escola Sustentável** (inscrições abertas): equipe Prato Limpo (Bia), projeto em rascunho.
- **Hackathon Inclusão Digital** (em avaliação): Leitura Fácil (Caio) com uma nota, e Libras na Mão (Duda e Léo) sem nota.
- **Liga de Estudos com IA** (encerrado): ranking com Química sem Medo (Bia e Caio) em 1º e Física em Cartas (Duda) em 2º.

Quem se cadastra pelo site vira aluno. Para promover alguém a professor, no SQL Editor:
```sql
update public.perfis set papel = 'professor'
where user_id = (select id from auth.users where email = 'email@do.professor');
```
