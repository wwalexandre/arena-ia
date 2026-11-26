-- Arena IA: esquema completo do banco (Supabase / Postgres), projeto escola-ia-atlas

-- ===================== 1. Perfis e papéis =====================
create table public.perfis (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nome varchar(80) not null check (char_length(btrim(nome)) >= 2),
  papel varchar(10) not null default 'aluno' check (papel in ('aluno','professor')),
  turma varchar(20),
  criado_em timestamptz not null default now()
);

create or replace function public.eh_professor() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis where user_id = auth.uid() and papel = 'professor'); $$;
create or replace function public.meu_papel() returns text
language sql stable security definer set search_path = '' as $$
  select papel from public.perfis where user_id = auth.uid(); $$;
revoke execute on function public.eh_professor(), public.meu_papel() from public, anon;
grant execute on function public.eh_professor(), public.meu_papel() to authenticated;

-- Novo usuário vira aluno, com o nome e a turma informados no cadastro
create or replace function public.criar_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfis (user_id, nome, turma)
  values (new.id, coalesce(nullif(btrim(new.raw_user_meta_data->>'nome'),''), split_part(new.email,'@',1)),
          nullif(btrim(new.raw_user_meta_data->>'turma'),''));
  return new;
end $$;
create trigger ao_criar_usuario after insert on auth.users
for each row execute function public.criar_perfil();
revoke execute on function public.criar_perfil() from public, anon, authenticated;

alter table public.perfis enable row level security;
-- perfis_ver é criada no fim, depois da tabela membros (colega_de_equipe depende dela)
create policy perfis_editar_proprio on public.perfis for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and papel = (select public.meu_papel())); -- ninguém se promove

-- ===================== 2. Arena (migração arena_ia_schema) =====================
create table public.desafios (
  id bigint generated always as identity primary key,
  titulo varchar(120) not null check (char_length(btrim(titulo)) >= 5),
  tema text not null check (char_length(btrim(tema)) >= 20),
  regras_ia varchar(600) not null check (char_length(btrim(regras_ia)) >= 10),
  premio varchar(200) not null check (char_length(btrim(premio)) >= 3),
  max_membros int not null default 4 check (max_membros between 1 and 6),
  prazo date not null,
  status varchar(10) not null default 'aberto' check (status in ('aberto','avaliacao','encerrado')),
  criado_por uuid not null default auth.uid() references public.perfis(user_id) on delete cascade,
  criado_em timestamptz not null default now()
);

create table public.equipes (
  id bigint generated always as identity primary key,
  desafio_id bigint not null references public.desafios(id) on delete cascade,
  nome varchar(60) not null check (char_length(btrim(nome)) >= 3),
  lider_id uuid not null default auth.uid() references public.perfis(user_id) on delete cascade,
  problema text, solucao text, link varchar(300), uso_ia text, o_que_conferimos text,
  enviado boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (desafio_id, nome),
  -- projeto enviado precisa estar completo, inclusive a declaração de uso de IA
  check (not enviado or (char_length(btrim(coalesce(problema,''))) >= 20
    and char_length(btrim(coalesce(solucao,''))) >= 20
    and char_length(btrim(coalesce(uso_ia,''))) >= 20
    and char_length(btrim(coalesce(o_que_conferimos,''))) >= 10)),
  check (link is null or link ~* '^https?://')
);
create index equipes_desafio_idx on public.equipes(desafio_id);

create table public.membros (
  equipe_id bigint not null references public.equipes(id) on delete cascade,
  aluno_id uuid not null default auth.uid() references public.perfis(user_id) on delete cascade,
  desafio_id bigint not null references public.desafios(id) on delete cascade,
  entrou_em timestamptz not null default now(),
  primary key (equipe_id, aluno_id),
  unique (desafio_id, aluno_id) -- uma equipe por aluno em cada desafio
);
create index membros_aluno_idx on public.membros(aluno_id);

create table public.avaliacoes (
  id bigint generated always as identity primary key,
  equipe_id bigint not null references public.equipes(id) on delete cascade,
  avaliador_id uuid not null default auth.uid() references public.perfis(user_id) on delete cascade,
  criatividade int not null check (criatividade between 1 and 5),
  impacto int not null check (impacto between 1 and 5),
  uso_critico_ia int not null check (uso_critico_ia between 1 and 5),
  execucao int not null check (execucao between 1 and 5),
  comentario varchar(800),
  criado_em timestamptz not null default now(),
  unique (equipe_id, avaliador_id)
);

-- Funções de apoio (security definer evita recursão nas políticas)
create or replace function public.status_desafio(d bigint) returns text
language sql stable security definer set search_path = '' as $$
  select status from public.desafios where id = d; $$;
create or replace function public.desafio_da_equipe(e bigint) returns bigint
language sql stable security definer set search_path = '' as $$
  select desafio_id from public.equipes where id = e; $$;
create or replace function public.membro_da_equipe(e bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.membros where equipe_id = e and aluno_id = auth.uid()); $$;

-- Equipes para quem quer entrar: só nome e vagas, sem o projeto
create or replace function public.equipes_do_desafio(d bigint)
returns table (id bigint, nome varchar, membros int, vagas int)
language sql stable security definer set search_path = '' as $$
  select e.id, e.nome, count(m.aluno_id)::int, (ds.max_membros - count(m.aluno_id))::int
  from public.equipes e join public.desafios ds on ds.id = e.desafio_id
  left join public.membros m on m.equipe_id = e.id
  where e.desafio_id = d and auth.uid() is not null
  group by e.id, e.nome, ds.max_membros order by e.nome; $$;

-- Ranking pela média dos 4 critérios: professor vê sempre; os demais só depois de encerrado
create or replace function public.ranking(d bigint)
returns table (posicao int, equipe_id bigint, nome varchar, integrantes text, media numeric, avaliacoes int,
  criatividade numeric, impacto numeric, uso_critico_ia numeric, execucao numeric)
language sql stable security definer set search_path = '' as $$
  with r as (
    select e.id, e.nome,
      (select string_agg(p.nome, ', ' order by p.nome) from public.membros m join public.perfis p on p.user_id = m.aluno_id where m.equipe_id = e.id) as integrantes,
      round(avg((a.criatividade + a.impacto + a.uso_critico_ia + a.execucao) / 4.0), 2) as media,
      count(a.id)::int as n,
      round(avg(a.criatividade),1) c, round(avg(a.impacto),1) i, round(avg(a.uso_critico_ia),1) u, round(avg(a.execucao),1) x
    from public.equipes e left join public.avaliacoes a on a.equipe_id = e.id
    where e.desafio_id = d and e.enviado
    group by e.id, e.nome)
  select (rank() over (order by media desc nulls last))::int, id, nome, integrantes, media, n, c, i, u, x from r
  where public.eh_professor() or public.status_desafio(d) = 'encerrado'
  order by 1, nome; $$;

revoke execute on function public.status_desafio(bigint), public.desafio_da_equipe(bigint), public.membro_da_equipe(bigint),
  public.equipes_do_desafio(bigint), public.ranking(bigint) from public, anon;
grant execute on function public.status_desafio(bigint), public.desafio_da_equipe(bigint), public.membro_da_equipe(bigint),
  public.equipes_do_desafio(bigint), public.ranking(bigint) to authenticated;

-- Líder entra na própria equipe automaticamente
create or replace function public.lider_entra() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.membros (equipe_id, aluno_id, desafio_id) values (new.id, new.lider_id, new.desafio_id);
  return new;
end $$;
create trigger equipes_lider_entra after insert on public.equipes
for each row execute function public.lider_entra();

-- Membro: preenche o desafio e respeita o limite de vagas
create or replace function public.checar_membro() returns trigger
language plpgsql security definer set search_path = '' as $$
declare lim int; qtd int;
begin
  select e.desafio_id, d.max_membros into new.desafio_id, lim
  from public.equipes e join public.desafios d on d.id = e.desafio_id where e.id = new.equipe_id;
  select count(*) into qtd from public.membros where equipe_id = new.equipe_id;
  if qtd >= lim then raise exception 'Equipe cheia'; end if;
  return new;
end $$;
create trigger membros_checar before insert on public.membros
for each row execute function public.checar_membro();

-- Equipe: só muda o projeto, e só com inscrições abertas
create or replace function public.proteger_equipe() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if public.status_desafio(old.desafio_id) <> 'aberto' then raise exception 'Inscrições encerradas'; end if;
  new.desafio_id := old.desafio_id; new.lider_id := old.lider_id; new.atualizado_em := now();
  return new;
end $$;
create trigger equipes_proteger before update on public.equipes
for each row execute function public.proteger_equipe();

revoke execute on function public.lider_entra(), public.checar_membro(), public.proteger_equipe() from public, anon, authenticated;

alter table public.desafios enable row level security;
alter table public.equipes enable row level security;
alter table public.membros enable row level security;
alter table public.avaliacoes enable row level security;

create policy desafios_ver on public.desafios for select to authenticated using (true);
create policy desafios_criar on public.desafios for insert to authenticated
  with check (criado_por = (select auth.uid()) and (select public.eh_professor()));
create policy desafios_editar on public.desafios for update to authenticated
  using (criado_por = (select auth.uid())) with check (criado_por = (select auth.uid()));
create policy desafios_excluir on public.desafios for delete to authenticated
  using (criado_por = (select auth.uid()));

-- Projeto: só a equipe e professores enquanto aberto; todos depois
create policy equipes_ver on public.equipes for select to authenticated
  using (public.membro_da_equipe(id) or (select public.eh_professor()) or public.status_desafio(desafio_id) <> 'aberto');
create policy equipes_criar on public.equipes for insert to authenticated
  with check (lider_id = (select auth.uid()) and not (select public.eh_professor())
    and public.status_desafio(desafio_id) = 'aberto' and not enviado);
create policy equipes_editar on public.equipes for update to authenticated
  using (public.membro_da_equipe(id)) with check (public.membro_da_equipe(id));
create policy equipes_excluir on public.equipes for delete to authenticated
  using (lider_id = (select auth.uid()) and public.status_desafio(desafio_id) = 'aberto');

create policy membros_ver on public.membros for select to authenticated
  using (aluno_id = (select auth.uid()) or public.membro_da_equipe(equipe_id) or (select public.eh_professor())
    or public.status_desafio(desafio_id) <> 'aberto');
create policy membros_entrar on public.membros for insert to authenticated
  with check (aluno_id = (select auth.uid()) and not (select public.eh_professor())
    and public.status_desafio(public.desafio_da_equipe(equipe_id)) = 'aberto');
create policy membros_sair on public.membros for delete to authenticated
  using (aluno_id = (select auth.uid()) and public.status_desafio(desafio_id) = 'aberto');

-- Notas: só jurados até o encerramento; a equipe vê as suas depois
create policy avaliacoes_ver on public.avaliacoes for select to authenticated
  using ((select public.eh_professor())
    or (public.membro_da_equipe(equipe_id) and public.status_desafio(public.desafio_da_equipe(equipe_id)) = 'encerrado'));
create policy avaliacoes_dar on public.avaliacoes for insert to authenticated
  with check (avaliador_id = (select auth.uid()) and (select public.eh_professor())
    and public.status_desafio(public.desafio_da_equipe(equipe_id)) = 'avaliacao');
create policy avaliacoes_editar on public.avaliacoes for update to authenticated
  using (avaliador_id = (select auth.uid()) and public.status_desafio(public.desafio_da_equipe(equipe_id)) = 'avaliacao')
  with check (avaliador_id = (select auth.uid()));
create policy avaliacoes_excluir on public.avaliacoes for delete to authenticated
  using (avaliador_id = (select auth.uid()) and public.status_desafio(public.desafio_da_equipe(equipe_id)) = 'avaliacao');

-- Colegas de equipe enxergam o nome uns dos outros (migração arena_ia_ver_colegas_de_equipe)
create or replace function public.colega_de_equipe(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.membros a join public.membros b on a.equipe_id = b.equipe_id
                 where a.aluno_id = auth.uid() and b.aluno_id = u); $$;
revoke execute on function public.colega_de_equipe(uuid) from public, anon;
grant execute on function public.colega_de_equipe(uuid) to authenticated;
create policy perfis_ver on public.perfis for select to authenticated
  using (user_id = (select auth.uid()) or (select public.eh_professor()) or public.colega_de_equipe(user_id));
