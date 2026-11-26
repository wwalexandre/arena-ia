// Arena IA: front-end (vanilla JS + Supabase), interface seguindo o protótipo do Stitch
const FASES = {
  aberto: { nome: 'Inscrições abertas', icone: 'check_circle' },
  avaliacao: { nome: 'Em avaliação', icone: 'rate_review' },
  encerrado: { nome: 'Encerrado', icone: 'emoji_events' }
};
const CRITERIOS = {
  criatividade: { nome: 'Criatividade', desc: 'Originalidade da abordagem para o problema escolar.' },
  impacto: { nome: 'Impacto', desc: 'Utilidade prática para estudantes e professores.' },
  uso_critico_ia: { nome: 'Uso crítico da IA', desc: 'Transparência, revisão humana e cuidado ético.' },
  execucao: { nome: 'Execução', desc: 'Clareza da entrega, funcionamento e apresentação.' }
};
const cfg = window.ATLAS_CONFIG || {};
const db = supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_KEY);
const app = document.getElementById('app');
let me = null; // { id, email, nome, papel, turma }
let ultimoDesafio = null;

// ---------- utilidades ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic = (n, fill) => `<span class="ms${fill ? ' fill' : ''}" aria-hidden="true">${n}</span>`;
const fase = f => `<span class="pill ${f}" role="status">${ic(FASES[f].icone)}${FASES[f].nome}</span>`;
const data = d => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
const pts = media => media == null ? 'sem nota' : (media * 4).toFixed(1).replace('.', ',') + ' pts';
const ehProf = () => me && me.papel === 'professor';
const emailOk = v => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.trim());

function toast(msg, tipo = 'ok') {
  const t = document.getElementById('toast');
  t.textContent = msg; t.className = tipo; t.style.display = 'block';
  clearTimeout(toast.h); toast.h = setTimeout(() => t.style.display = 'none', 4500);
}
function erroBanco(e) {
  console.error(e);
  const m = e.message || '';
  const txt = /Invalid login/i.test(m) ? 'E-mail ou senha incorretos.'
    : /already registered/i.test(m) ? 'Este e-mail já tem conta. Use Entrar.'
    : /Equipe cheia/i.test(m) ? 'Esta equipe já está completa.'
    : /Inscrições encerradas/i.test(m) ? 'As inscrições deste desafio já fecharam.'
    : /desafio_id_aluno_id/i.test(m) ? 'Você já está em uma equipe neste desafio.'
    : /desafio_id_nome/i.test(m) ? 'Já existe uma equipe com esse nome.'
    : /row-level security/i.test(m) ? 'Você não tem permissão para isso nesta fase.'
    : /fetch/i.test(m) ? 'Sem conexão com o servidor. Tente de novo.' : m || 'erro desconhecido';
  toast('Não foi possível concluir: ' + txt, 'er');
}
function validador(form) {
  let ok = true;
  const chk = (nome, cond, msg) => {
    const el = form.querySelector(`[data-err="${nome}"]`); if (el) el.textContent = cond ? '' : msg;
    if (!cond) ok = false;
  };
  return { chk, ok: () => ok };
}
const campo = (id, rot, html, nome) => `<label class="field" for="${id}"><span>${rot}</span>${html}<span class="err" data-err="${nome}"></span></label>`;

async function carregarMe() {
  const { data: { session } } = await db.auth.getSession();
  if (!session) { me = null; return; }
  const { data: p } = await db.from('perfis').select('*').eq('user_id', session.user.id).maybeSingle();
  me = { id: session.user.id, email: session.user.email, nome: p?.nome || session.user.email, papel: p?.papel || 'aluno', turma: p?.turma };
}
function nav(h) {
  const top = document.getElementById('nav'), bottom = document.getElementById('nav-bottom');
  if (!me) {
    top.innerHTML = `<a class="link-nav hide-sm" href="#como-funciona">Como funciona</a><a class="btn sm" href="#entrar">Entrar</a>`;
    bottom.hidden = true; return;
  }
  top.innerHTML = `<a class="link-nav hide-sm" href="#/desafios" ${h === '/desafios' ? 'aria-current="page"' : ''}>${ic('flag')}Desafios</a>
    <a class="link-nav hide-sm" href="#/como-funciona" ${h === '/como-funciona' ? 'aria-current="page"' : ''}>${ic('menu_book')}Como funciona</a>
    <span class="user-chip">${ic(ehProf() ? 'school' : 'person', true)}${esc(me.nome)}</span>
    <a class="link-nav hide-sm" href="#/sair">${ic('logout')}Sair</a>`;
  bottom.hidden = false;
  bottom.innerHTML = `<a href="#/desafios" ${h === '/desafios' ? 'aria-current="page"' : ''}>${ic('flag')}Desafios</a>
    <a href="${ultimoDesafio ? '#/desafio/' + ultimoDesafio : '#/desafios'}" ${h.startsWith('/desafio/') ? 'aria-current="page"' : ''}>${ic('emoji_events')}Desafio atual</a>
    <a href="#/como-funciona" ${h === '/como-funciona' ? 'aria-current="page"' : ''}>${ic('menu_book')}Guia</a>
    <a href="#/sair">${ic('logout')}Sair</a>`;
}

// ---------- Guia: o que é um hackathon e como a Arena funciona ----------
function guiaHTML() {
  const sec = (id, eyebrow, titulo, sub, corpo) => `<section ${id ? `id="${id}"` : ''} class="stack guia-sec" style="gap:24px">
    <div class="stack" style="gap:6px;max-width:72ch"><span class="eyebrow">${eyebrow}</span><h2 class="h2-lg">${titulo}</h2>${sub ? `<p class="muted">${sub}</p>` : ''}</div>${corpo}</section>`;
  const etapas = [
    ['campaign', 'Lançamento', 'Dia 1', 'O professor publica o desafio na Arena: qual problema resolver, as regras de uso de IA, o prazo, o tamanho máximo das equipes e o prêmio. O desafio aparece para todas as turmas com o selo "Inscrições abertas".'],
    ['groups', 'Formação das equipes', 'Dias 1 a 3', 'Cada aluno cria uma equipe (e vira líder) ou entra em uma que ainda tem vaga. Cada aluno participa de uma equipe por desafio. Dá para participar sozinho, mas em equipe as ideias se completam.'],
    ['lightbulb', 'Mão na massa', 'Dias 3 a 10', 'A equipe entende o problema, conversa com quem sofre com ele, pensa na solução e monta um protótipo: pode ser um app, um site, um chatbot, uma planilha inteligente, um vídeo ou até um cartaz com um fluxo. A IA pode ajudar a pesquisar, gerar ideias, escrever código ou testar, desde que a equipe confira tudo.'],
    ['upload', 'Entrega', 'Até o prazo', 'A equipe preenche na Arena o problema, a solução, o link do protótipo e a declaração "Como vocês usaram a IA". Dá para salvar rascunho e enviar depois. Depois do prazo, o professor muda a fase para "Em avaliação" e as entregas travam.'],
    ['fact_check', 'Avaliação da banca', '1 a 2 semanas', 'Professores e jurados leem cada projeto e dão notas de 1 a 5 em quatro critérios, com um comentário para a equipe. Ninguém vê as notas antes do fim, nem os alunos nem as outras equipes.'],
    ['emoji_events', 'Pódio e premiação', 'Encerramento', 'O professor encerra o desafio e a Arena calcula o ranking sozinha, pela média das notas. O pódio aparece para todos, cada equipe vê os comentários que recebeu e os vencedores levam o prêmio.']
  ];
  const papeis = [
    ['person', 'Aluno', ['Cria a conta com nome, turma e e-mail', 'Cria uma equipe ou entra em uma com vaga', 'Escreve e envia o projeto até o prazo', 'Declara como usou a IA e o que conferiu', 'Vê o pódio e os comentários da banca no final']],
    ['school', 'Professor organizador', ['Lança o desafio com tema, regras de IA e prêmio', 'Define o prazo e o tamanho das equipes', 'Acompanha as equipes e os rascunhos', 'Muda a fase: aberto, em avaliação, encerrado', 'Edita ou exclui o desafio se precisar']],
    ['gavel', 'Jurado', ['Lê o problema, a solução e a declaração de IA', 'Dá nota de 1 a 5 nos quatro critérios', 'Escreve um comentário que ajude a equipe', 'Acompanha o ranking parcial durante a avaliação', 'Só avalia na fase "Em avaliação"']]
  ];
  const rubrica = [
    ['Criatividade', 'A ideia é original? Resolve o problema de um jeito novo?', 'Cópia de algo que já existe, sem adaptação.', 'Ideia surpreendente, que ninguém na escola tinha pensado.'],
    ['Impacto', 'O projeto ajuda de verdade quem tem o problema?', 'Resolve um problema que quase ninguém tem.', 'Pode mudar a rotina de muita gente na escola ou no bairro.'],
    ['Uso crítico da IA', 'A equipe explicou como usou a IA e conferiu o resultado?', 'Copiou a resposta da IA sem revisar nem contar.', 'Mostra o que a IA fez, o que estava errado e como corrigiu.'],
    ['Execução', 'O protótipo funciona e a apresentação é clara?', 'Só a ideia no papel, difícil de entender.', 'Protótipo testado com pessoas reais e bem explicado.']
  ];
  const faq = [
    ['Preciso saber programar?', 'Não. O protótipo pode ser um site feito em ferramenta sem código, uma planilha, um chatbot montado com IA, um vídeo explicando o fluxo ou um cartaz. O que conta é resolver o problema e explicar bem.'],
    ['Posso usar ChatGPT, Gemini ou outra IA?', 'Pode, dentro das regras de cada desafio, que aparecem no topo da página dele. A regra que vale em todos: contar o que a IA fez e o que a equipe conferiu. Usar IA e esconder é o que tira ponto.'],
    ['Quantas pessoas tem uma equipe?', 'Cada desafio define o máximo (normalmente de 3 a 4). Dá para participar sozinho. Um aluno só pode estar em uma equipe por desafio.'],
    ['Outras equipes veem o nosso projeto?', 'Não enquanto as inscrições estão abertas. Só a sua equipe e os professores veem. Depois que o desafio fecha, os projetos ficam visíveis para todos aprenderem uns com os outros.'],
    ['E se a gente perder o prazo?', 'Quando o professor muda a fase para "Em avaliação", a Arena trava as entregas. Projeto só em rascunho não entra no ranking. Por isso, enviem antes e usem o rascunho para ir salvando.'],
    ['Como a nota é calculada?', 'Cada jurado dá de 1 a 5 em cada um dos quatro critérios. A Arena soma os critérios (máximo de 20 pontos) e tira a média entre os jurados. Empates dividem a mesma posição.'],
    ['Posso mudar o projeto depois de enviar?', 'Sim, enquanto as inscrições estiverem abertas. Basta editar e clicar em "Atualizar envio".'],
    ['Como vira professor ou jurado na plataforma?', 'O cadastro pelo site é sempre de aluno. A escola libera as contas de professor e jurado, para ninguém se dar nota sozinho.']
  ];
  return `<div id="como-funciona" class="stack" style="gap:64px">
  ${sec('', 'PRIMEIRO, O BÁSICO', 'O que é um hackathon?', '',
    `<div class="grid g2" style="align-items:start">
      <div class="card"><p>A palavra junta <strong>hack</strong> (dar um jeito criativo em algo) e <strong>marathon</strong> (maratona). É um evento em que equipes têm um tempo curto, de algumas horas a algumas semanas, para criar uma solução para um problema real e apresentar o resultado para uma banca.</p>
        <p>Empresas e universidades usam hackathons para descobrir ideias novas. Na escola, ele vira uma aula diferente: em vez de responder uma prova, o aluno <strong>investiga um problema, cria algo e defende a sua ideia</strong>.</p></div>
      <div class="card"><h3>O que não é</h3><ul class="lista">
        <li>${ic('close')}Não é só para quem programa: tem espaço para quem desenha, pesquisa, escreve e apresenta.</li>
        <li>${ic('close')}Não é uma prova: não existe uma resposta certa, existem boas soluções.</li>
        <li>${ic('close')}Não é deixar a IA fazer tudo: a banca avalia o que a equipe pensou e conferiu.</li></ul></div>
    </div>`)}
  ${sec('', 'POR QUE NA ESCOLA', 'O que o aluno aprende participando', 'Hoje a maioria das escolas usa IA para o professor corrigir e planejar. Na Arena, quem cria com a IA é o aluno.',
    `<div class="grid g4">${[['psychology','Pensar com a IA','Usar a IA como ferramenta, conferir o que ela diz e saber quando ela erra.'],['handshake','Trabalhar em equipe','Dividir tarefas, ouvir ideias diferentes e entregar juntos no prazo.'],['travel_explore','Resolver problema real','Partir de algo que incomoda a escola ou o bairro, não de um exercício pronto.'],['record_voice_over','Apresentar e defender','Explicar a solução de forma clara para quem vai avaliar.']]
      .map(([i, t, d]) => `<div class="card" style="gap:8px"><span class="ib-sm">${ic(i)}</span><h3>${t}</h3><p class="small muted">${d}</p></div>`).join('')}</div>`)}
  ${sec('', 'PASSO A PASSO', 'Como um desafio acontece, do lançamento ao pódio', 'Um desafio típico dura de duas a quatro semanas. As datas abaixo são um exemplo; cada professor define as suas.',
    `<ol class="timeline">${etapas.map(([i, t, quando, d], n) => `<li><span class="tl-ico">${ic(i, n === 5)}</span><div class="card" style="gap:6px">
      <div class="row between"><h3>${n + 1}. ${t}</h3><span class="pill neutro">${quando}</span></div><p class="small muted">${d}</p></div></li>`).join('')}</ol>`)}
  ${sec('', 'QUEM FAZ O QUÊ', 'Três papéis na Arena', '',
    `<div class="grid g3">${papeis.map(([i, t, itens]) => `<div class="card"><div class="row" style="gap:10px"><span class="ib-sm">${ic(i, true)}</span><h3>${t}</h3></div>
      <ul class="lista">${itens.map(x => `<li>${ic('check')}${x}</li>`).join('')}</ul></div>`).join('')}</div>`)}
  ${sec('', 'A ENTREGA', 'O que a equipe precisa enviar', 'Tudo é preenchido na própria página do desafio. Os campos com * são obrigatórios para enviar.',
    `<div class="grid g4">${[['report','Problema *','Qual dificuldade vocês querem resolver e quem sofre com ela. Ex.: "a cantina joga fora um terço da comida às sextas".'],['build','Solução *','O que vocês criaram e como funciona. Ex.: "um painel que estima quantas refeições preparar".'],['link','Link do protótipo','Site, vídeo, planilha, repositório ou apresentação que mostre a solução funcionando.'],['psychology','Como usaram a IA *','O que a IA fez no projeto e o que a equipe conferiu ou corrigiu.']]
      .map(([i, t, d]) => `<div class="card" style="gap:8px"><span class="ib-sm">${ic(i)}</span><h3>${t}</h3><p class="small muted">${d}</p></div>`).join('')}</div>`)}
  ${sec('', 'A NOTA', 'Os quatro critérios da banca', 'Cada critério vale de 1 a 5. Somados, dão até 20 pontos por jurado. A tabela mostra o que separa uma nota baixa de uma nota alta.',
    `<div class="tabela"><table class="rubrica"><thead><tr><th>Critério</th><th>A pergunta do jurado</th><th>Nota 1</th><th>Nota 5</th></tr></thead>
      <tbody>${rubrica.map(([c, p, n1, n5]) => `<tr><td><strong>${c}</strong></td><td>${p}</td><td class="muted">${n1}</td><td>${n5}</td></tr>`).join('')}</tbody></table></div>`)}
  ${sec('', 'O DIFERENCIAL', 'Uso crítico da IA: o que vale e o que tira ponto', 'Usar IA não é proibido nem obrigatório. O que a banca quer ver é se a equipe sabe usar com responsabilidade.',
    `<div class="grid g2"><div class="card bom"><h3>${ic('thumb_up', true)} Vale ponto</h3><ul class="lista">
        <li>${ic('check')}Pedir para a IA explicar um conceito e depois testar sozinho</li>
        <li>${ic('check')}Gerar ideias com a IA e escolher a melhor com o grupo</li>
        <li>${ic('check')}Usar a IA para escrever código e testar se funciona de verdade</li>
        <li>${ic('check')}Conferir números e fatos em fontes confiáveis</li>
        <li>${ic('check')}Contar na entrega o que a IA errou e como vocês corrigiram</li></ul></div>
      <div class="card ruim"><h3>${ic('thumb_down', true)} Tira ponto</h3><ul class="lista">
        <li>${ic('close')}Copiar a resposta da IA sem ler nem revisar</li>
        <li>${ic('close')}Usar IA e não declarar na entrega</li>
        <li>${ic('close')}Colocar dados pessoais de colegas em ferramentas de IA</li>
        <li>${ic('close')}Apresentar uma ideia que a equipe não sabe explicar</li>
        <li>${ic('close')}Desrespeitar as regras de IA escritas no desafio</li></ul></div></div>`)}
  ${sec('', 'EXEMPLO', 'Como fica uma entrega completa', 'Projeto fictício da equipe Água Viva, no Desafio Escola Sustentável.',
    `<div class="card exemplo"><div class="row between"><h3>Equipe Água Viva</h3><span class="pill aberto">Projeto enviado</span></div>
      <p><strong>Problema:</strong> as torneiras do pátio ficam abertas e ninguém percebe o desperdício.</p>
      <p><strong>Solução:</strong> um sensor barato no registro e um painel que avisa a zeladoria quando o consumo foge do normal.</p>
      <div class="ia-box"><h3>${ic('psychology')}Como usaram a IA</h3><p class="small">A IA ajudou a escrever o código do sensor e a definir o que é consumo anormal. Medimos o consumo real por uma semana para conferir se o limite fazia sentido.</p></div>
      <p class="small muted">Por que é uma boa entrega: o problema é concreto, a solução é simples de entender e a equipe mostra que conferiu o que a IA sugeriu.</p></div>`)}
  ${sec('', 'DÚVIDAS', 'Perguntas frequentes', '',
    `<div class="stack" style="gap:8px">${faq.map(([q, a]) => `<details class="faq"><summary>${q}${ic('expand_more')}</summary><p class="small muted">${a}</p></details>`).join('')}</div>`)}
  <section class="card cta"><div class="stack" style="gap:6px"><h2 class="h2-lg">Pronto para participar?</h2><p>Crie a sua conta, escolha um desafio aberto e chame a sua equipe.</p></div>
    <a class="btn acc" href="${me ? '#/desafios' : '#entrar'}">${me ? 'Ver desafios' : 'Entrar na Arena'} ${ic('arrow_forward')}</a></section>
  </div>`;
}

function telaGuia() {
  app.innerHTML = `<section class="stack" style="gap:8px"><span class="pill ouro" style="align-self:flex-start">${ic('menu_book', true)}Guia da Arena</span>
    <h1 style="font-size:30px;line-height:36px">Como funciona a Arena IA</h1>
    <p class="muted" style="max-width:72ch">Tudo o que você precisa saber para participar de um hackathon da escola: o que é, as etapas, o que entregar e como a banca dá a nota.</p></section>
    ${guiaHTML()}`;
}

// ---------- Tela 1: início e login ----------
function telaEntrar() {
  app.innerHTML = `
  <section class="hero">
    <div class="stack" style="gap:24px">
      <span class="pill ouro">${ic('school', true)}Colégio Horizonte · Edição 2026</span>
      <h1>Desafios e hackathons de IA para transformar a escola</h1>
      <p class="muted" style="max-width:60ch">Um <strong>hackathon</strong> é uma maratona de criação: equipes têm alguns dias para inventar uma solução para um problema real e apresentar o resultado. Na Arena, os problemas são da escola e da comunidade, e a inteligência artificial é ferramenta, não atalho.</p>
      <p class="muted" style="max-width:60ch">Forme sua equipe, crie o projeto, conte como a IA ajudou e apresente para a banca de professores. Não precisa saber programar.</p>
      <div class="row" style="gap:16px"><a class="btn" href="#entrar">Entrar na Arena</a><a class="btn sec" href="#como-funciona">Entender como funciona</a></div>
      <div class="stats">
        <div class="stat"><b>3</b><span class="xs muted">Fases por desafio</span></div>
        <div class="stat"><b style="color:var(--on-surface)">1 a 5</b><span class="xs muted">Nota por critério</span></div>
        <div class="stat"><b>4</b><span class="xs muted">Critérios de nota</span></div>
      </div>
    </div>
    <div id="entrar" class="card" style="gap:24px">
      <div class="stack" style="gap:4px"><h2 id="t-acesso">Acesse sua conta</h2><p class="small muted" id="s-acesso">Entre com seu e-mail escolar para participar ou avaliar.</p></div>
      <div class="seg" role="group" aria-label="Entrar ou criar conta"><button type="button" data-aba="in" aria-pressed="true">Entrar</button><button type="button" data-aba="up" aria-pressed="false">Criar conta de aluno</button></div>
      <form id="f-in" class="stack" novalidate>
        ${campo('in-e','E-mail escolar','<div class="with-ico">' + ic('mail') + '<input id="in-e" name="email" type="email" autocomplete="email" placeholder="aluno@colegiohorizonte.edu.br"></div>','email')}
        ${campo('in-s','Senha','<div class="with-ico">' + ic('lock') + '<input id="in-s" name="senha" type="password" autocomplete="current-password" placeholder="Digite sua senha"><button type="button" class="toggle" aria-label="Mostrar senha">' + ic('visibility') + '</button></div>','senha')}
        <button class="btn full" type="submit">Entrar na Arena ${ic('arrow_forward')}</button>
        <p class="xs muted">Professores e jurados entram com a conta liberada pela escola.</p>
      </form>
      <form id="f-up" class="stack" novalidate hidden>
        ${campo('up-n','Nome','<input id="up-n" name="nome" autocomplete="name" maxlength="80">','nome')}
        ${campo('up-t','Turma','<input id="up-t" name="turma" placeholder="Ex.: 2º A" maxlength="20">','turma')}
        ${campo('up-e','E-mail escolar','<div class="with-ico">' + ic('mail') + '<input id="up-e" name="email" type="email" autocomplete="email"></div>','email')}
        ${campo('up-s','Senha (mínimo 8 caracteres)','<div class="with-ico">' + ic('lock') + '<input id="up-s" name="senha" type="password" autocomplete="new-password"></div>','senha')}
        <button class="btn full" type="submit">Criar conta e entrar ${ic('arrow_forward')}</button>
      </form>
    </div>
  </section>
  ${guiaHTML()}`;
  const fin = document.getElementById('f-in'), fup = document.getElementById('f-up');
  app.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => {
    const up = b.dataset.aba === 'up';
    app.querySelectorAll('[data-aba]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    fin.hidden = up; fup.hidden = !up;
    document.getElementById('t-acesso').textContent = up ? 'Crie sua conta de aluno' : 'Acesse sua conta';
  });
  const tg = fin.querySelector('.toggle');
  tg.onclick = () => { const s = fin.senha, ver = s.type === 'password'; s.type = ver ? 'text' : 'password';
    tg.setAttribute('aria-label', ver ? 'Ocultar senha' : 'Mostrar senha'); tg.innerHTML = ic(ver ? 'visibility_off' : 'visibility'); };
  fin.onsubmit = async ev => {
    ev.preventDefault(); const d = Object.fromEntries(new FormData(fin)), v = validador(fin);
    v.chk('email', emailOk(d.email), 'Informe um e-mail válido.');
    v.chk('senha', d.senha.length > 0, 'Informe a senha.');
    if (!v.ok()) return toast('Corrija os campos destacados.', 'er');
    const { error } = await db.auth.signInWithPassword({ email: d.email.trim(), password: d.senha });
    if (error) return erroBanco(error);
    await carregarMe(); toast(`Olá, ${me.nome}!`); location.hash = '#/desafios';
  };
  fup.onsubmit = async ev => {
    ev.preventDefault(); const d = Object.fromEntries(new FormData(fup)), v = validador(fup);
    v.chk('nome', d.nome.trim().length >= 2, 'Informe seu nome.');
    v.chk('turma', d.turma.trim().length >= 1, 'Informe sua turma.');
    v.chk('email', emailOk(d.email), 'Informe um e-mail válido.');
    v.chk('senha', d.senha.length >= 8, 'A senha precisa de 8 caracteres ou mais.');
    if (!v.ok()) return toast('Corrija os campos destacados.', 'er');
    const { data: r, error } = await db.auth.signUp({ email: d.email.trim(), password: d.senha, options: { data: { nome: d.nome.trim(), turma: d.turma.trim() } } });
    if (error) return erroBanco(error);
    if (!r.session) return toast('Conta criada. Confirme o e-mail para entrar.');
    await carregarMe(); toast('Conta criada!'); location.hash = '#/desafios';
  };
}

// ---------- Tela 2: desafios ----------
async function telaDesafios() {
  app.innerHTML = `<section class="stack" style="gap:24px">
    <div class="row between" style="align-items:flex-end;gap:16px"><div class="stack" style="gap:4px">
      <h1 style="font-size:28px;line-height:34px">Desafios da escola</h1><p class="small muted">Acompanhe prazos, prêmios e fases de cada hackathon.</p></div>
      ${ehProf() ? `<button class="btn" id="novo">${ic('add')}Criar desafio</button>` : ''}</div>
    <div class="chips" role="group" aria-label="Filtrar por fase" id="chips"></div>
    <div id="lista" class="grid g3" aria-live="polite"><p class="muted">Carregando…</p></div></section>`;
  if (ehProf()) document.getElementById('novo').onclick = () => modalDesafio(null);
  const [{ data: lista, error }, { data: minhas }] = await Promise.all([
    db.from('desafios').select('*').order('prazo', { ascending: false }),
    db.from('membros').select('desafio_id').eq('aluno_id', me.id)]);
  if (error) return erroBanco(error);
  const participo = new Set((minhas || []).map(m => m.desafio_id));
  const contagem = Object.fromEntries(await Promise.all(lista.map(async d => [d.id, ((await db.rpc('equipes_do_desafio', { d: d.id })).data || []).length])));
  let filtro = '';
  const chips = document.getElementById('chips');
  const desenharChips = () => chips.innerHTML = [['', `Todos (${lista.length})`], ...Object.entries(FASES).map(([k, v]) => [k, v.nome])]
    .map(([k, n]) => `<button type="button" class="chip" data-f="${k}" aria-pressed="${filtro === k}">${n}</button>`).join('');
  const desenhar = () => {
    desenharChips();
    chips.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filtro = b.dataset.f; desenhar(); });
    const itens = lista.filter(d => !filtro || d.status === filtro), box = document.getElementById('lista');
    box.innerHTML = itens.length ? itens.map(d => {
      const cta = d.status === 'encerrado' ? 'Ver pódio' : d.status === 'avaliacao' ? (ehProf() ? 'Avaliar projetos' : 'Acompanhar') : (ehProf() ? 'Ver equipes' : participo.has(d.id) ? 'Minha equipe' : 'Participar');
      return `<article class="card desafio"><div class="corpo">
        <div class="row between">${fase(d.status)}<span class="xs muted">${contagem[d.id]} equipe(s)</span></div>
        <div class="stack" style="gap:8px"><h2 style="font-size:18px;line-height:24px">${esc(d.titulo)}</h2><p class="small muted">${esc(d.tema)}</p></div>
        <div class="stack" style="gap:12px">
          <div class="info"><span class="ib ouro">${ic('emoji_events', true)}</span><div><small>Prêmio</small><strong>${esc(d.premio)}</strong></div></div>
          <div class="info"><span class="ib">${ic('calendar_today')}</span><div><small>${d.status === 'encerrado' ? 'Encerrado em' : 'Prazo final'}</small><strong>${data(d.prazo)}</strong></div></div>
        </div></div>
        <footer><span class="xs muted">${participo.has(d.id) ? 'Sua equipe está aqui' : 'Até ' + d.max_membros + ' por equipe'}</span>
          <div class="acoes-prof">${ehProf() && d.criado_por === me.id ? `<button class="icon-btn" data-ed="${d.id}" aria-label="Editar desafio">${ic('edit')}</button><button class="icon-btn" data-del="${d.id}" aria-label="Excluir desafio">${ic('delete')}</button>` : ''}
          <a class="btn sm" href="#/desafio/${d.id}">${cta} ${ic('arrow_forward')}</a></div></footer></article>`;
    }).join('') : '<p class="muted">Nenhum desafio nesta fase.</p>';
    box.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => modalDesafio(lista.find(d => d.id == b.dataset.ed)));
    box.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      if (!confirm('Excluir este desafio com todas as equipes e notas? Isso não pode ser desfeito.')) return;
      const { error } = await db.from('desafios').delete().eq('id', b.dataset.del);
      if (error) return erroBanco(error);
      toast('Desafio excluído.'); telaDesafios();
    });
  };
  desenhar();
}

function modalDesafio(d) {
  d = d || {}; const root = document.getElementById('modal-root');
  root.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="m-t"><form id="f-de" class="card" novalidate>
    <div class="row between"><h2 id="m-t">${d.id ? 'Editar desafio' : 'Novo desafio para a turma'}</h2><button type="button" class="icon-btn" id="fechar" aria-label="Fechar formulário">${ic('close')}</button></div>
    ${campo('d-t','Título do desafio','<input id="d-t" name="titulo" maxlength="120" placeholder="Ex.: Mapa de Reciclagem Inteligente" value="' + esc(d.titulo) + '">','titulo')}
    ${campo('d-te','Descrição: qual problema as equipes devem resolver?','<textarea id="d-te" name="tema" rows="3" placeholder="Explique o problema e o que as equipes devem entregar...">' + esc(d.tema) + '</textarea>','tema')}
    ${campo('d-r','Regras de uso de IA','<textarea id="d-r" name="regras_ia" rows="2" maxlength="600">' + esc(d.regras_ia) + '</textarea>','regras_ia')}
    <div class="two">${campo('d-p','Prêmio','<input id="d-p" name="premio" maxlength="200" placeholder="Ex.: Medalha + Mentoria" value="' + esc(d.premio) + '">','premio')}
    ${campo('d-pz','Prazo final','<input id="d-pz" name="prazo" type="date" value="' + esc(d.prazo) + '">','prazo')}</div>
    <div class="two">${campo('d-m','Máximo por equipe','<input id="d-m" name="max_membros" type="number" min="1" max="6" value="' + esc(d.max_membros ?? 4) + '">','max_membros')}
    ${d.id ? campo('d-s','Fase','<select id="d-s" name="status">' + Object.entries(FASES).map(([k, v]) => `<option value="${k}" ${d.status === k ? 'selected' : ''}>${v.nome}</option>`).join('') + '</select>','status') : ''}</div>
    <div class="row" style="justify-content:flex-end;gap:8px"><button type="button" class="btn sec" id="canc">Cancelar</button><button class="btn" type="submit">${d.id ? 'Salvar alterações' : 'Publicar desafio'}</button></div></form></div>`;
  const fechar = () => root.innerHTML = '';
  document.getElementById('fechar').onclick = fechar; document.getElementById('canc').onclick = fechar;
  root.querySelector('.modal').onclick = e => { if (e.target.classList.contains('modal')) fechar(); };
  document.getElementById('d-t').focus();
  document.getElementById('f-de').onsubmit = async ev => {
    ev.preventDefault(); const f = ev.target, x = Object.fromEntries(new FormData(f)), v = validador(f), m = Number(x.max_membros);
    v.chk('titulo', x.titulo.trim().length >= 5, 'Título com pelo menos 5 caracteres.');
    v.chk('tema', x.tema.trim().length >= 20, 'Descreva o problema (mínimo 20 caracteres).');
    v.chk('regras_ia', x.regras_ia.trim().length >= 10, 'Escreva as regras de uso de IA.');
    v.chk('premio', x.premio.trim().length >= 3, 'Informe o prêmio.');
    v.chk('max_membros', m >= 1 && m <= 6, 'De 1 a 6 pessoas.');
    v.chk('prazo', !!x.prazo, 'Escolha o prazo.');
    if (!v.ok()) return toast('Corrija os campos destacados.', 'er');
    const row = { titulo: x.titulo.trim(), tema: x.tema.trim(), regras_ia: x.regras_ia.trim(), premio: x.premio.trim(), max_membros: m, prazo: x.prazo };
    if (x.status) row.status = x.status;
    const b = f.querySelector('[type=submit]'); b.disabled = true;
    const { error } = d.id ? await db.from('desafios').update(row).eq('id', d.id) : await db.from('desafios').insert(row);
    b.disabled = false;
    if (error) return erroBanco(error);
    fechar(); toast(d.id ? 'Desafio atualizado.' : 'Desafio publicado!'); telaDesafios();
  };
}

// ---------- Tela 3: página do desafio ----------
async function telaDesafio(id) {
  app.innerHTML = '<p class="muted">Carregando…</p>';
  const { data: d, error } = await db.from('desafios').select('*').eq('id', id).maybeSingle();
  if (error) return erroBanco(error);
  if (!d) return app.innerHTML = '<section class="stack"><h1>Desafio não encontrado</h1><a href="#/desafios">Voltar</a></section>';
  ultimoDesafio = d.id; nav(location.hash.slice(1));
  const inicial = d.status === 'encerrado' ? 'podio' : d.status === 'avaliacao' ? 'avaliacao' : 'equipe';
  app.innerHTML = `<section class="stack" style="gap:24px">
    <div class="row" style="gap:12px"><a class="icon-btn" href="#/desafios" aria-label="Voltar para desafios">${ic('arrow_back')}</a>${fase(d.status)}</div>
    <section class="banner" aria-labelledby="titulo-desafio"><h1 id="titulo-desafio" style="font-size:28px;line-height:34px">${esc(d.titulo)}</h1>
      <p>${esc(d.tema)}</p>
      <div class="meta"><span>${ic('emoji_events', true)}Prêmio: ${esc(d.premio)}</span><span>${ic('calendar_today')}Entrega até ${data(d.prazo)}</span><span>${ic('groups')}Até ${d.max_membros} por equipe</span></div>
      <p class="regras"><strong>Regras de IA:</strong> ${esc(d.regras_ia)}</p></section>
    <div class="tabs" role="tablist" aria-label="Seções do desafio">
      ${[['equipe','groups','Equipe'],['avaliacao','fact_check','Avaliação'],['podio','emoji_events','Pódio']].map(([k, i, n]) =>
        `<button role="tab" id="tab-${k}" aria-controls="painel" aria-selected="${k === inicial}" tabindex="${k === inicial ? 0 : -1}" data-tab="${k}">${ic(i)}<span>${n}</span></button>`).join('')}
    </div>
    <div id="painel" role="tabpanel" tabindex="0"></div></section>`;
  const tabs = [...app.querySelectorAll('[data-tab]')];
  const abrir = t => {
    tabs.forEach(b => { const s = b.dataset.tab === t; b.setAttribute('aria-selected', String(s)); b.tabIndex = s ? 0 : -1; });
    document.getElementById('painel').setAttribute('aria-labelledby', 'tab-' + t);
    ({ equipe: painelEquipe, avaliacao: painelAvaliacao, podio: painelPodio })[t](d);
  };
  tabs.forEach((b, i) => { b.onclick = () => abrir(b.dataset.tab);
    b.onkeydown = e => { if (e.key === 'ArrowRight') tabs[(i + 1) % 3].focus(), abrir(tabs[(i + 1) % 3].dataset.tab);
      if (e.key === 'ArrowLeft') tabs[(i + 2) % 3].focus(), abrir(tabs[(i + 2) % 3].dataset.tab); }; });
  abrir(inicial);
}

async function minhaEquipe(d) {
  const { data: m } = await db.from('membros').select('equipe_id').eq('aluno_id', me.id).eq('desafio_id', d.id).maybeSingle();
  if (!m) return null;
  const { data: e } = await db.from('equipes').select('*, membros(aluno_id, perfis(nome))').eq('id', m.equipe_id).single();
  return e;
}

// Aba Equipe
async function painelEquipe(d) {
  const p = document.getElementById('painel');
  if (ehProf()) {
    const { data: eqs, error } = await db.from('equipes').select('*, membros(perfis(nome))').eq('desafio_id', d.id).order('nome');
    if (error) return erroBanco(error);
    p.innerHTML = `<div class="stack"><div class="row between"><h2>Equipes inscritas (${eqs.length})</h2><span class="small muted">${eqs.filter(e => e.enviado).length} projeto(s) enviado(s)</span></div>
      <div class="grid g2">${eqs.map(e => `<article class="card"><div class="row between"><h3>${esc(e.nome)}</h3>
        <span class="pill ${e.enviado ? 'aberto' : 'neutro'}">${e.enviado ? 'Projeto enviado' : 'Rascunho'}</span></div>
        <p class="xs muted">${e.membros.map(m => esc(m.perfis?.nome)).join(', ')}</p>
        <p class="small"><b>Problema:</b> ${esc(e.problema) || '-'}</p><p class="small"><b>Solução:</b> ${esc(e.solucao) || '-'}</p>
        ${e.link ? `<a class="small" href="${esc(e.link)}" target="_blank" rel="noopener noreferrer">${ic('open_in_new')} Abrir protótipo</a>` : ''}
        <div class="ia-box"><h3>${ic('psychology')}Como usaram a IA</h3><p class="small">${esc(e.uso_ia) || '-'}</p><p class="small"><b>Conferiram:</b> ${esc(e.o_que_conferimos) || '-'}</p></div></article>`).join('') || '<p class="muted">Nenhuma equipe inscrita ainda.</p>'}</div></div>`;
    return;
  }
  const e = await minhaEquipe(d);
  if (!e) {
    if (d.status !== 'aberto') { p.innerHTML = '<p class="aviso">As inscrições deste desafio já fecharam.</p>'; return; }
    const { data: eqs, error } = await db.rpc('equipes_do_desafio', { d: d.id });
    if (error) return erroBanco(error);
    p.innerHTML = `<div class="grid g2" style="align-items:start"><section class="card" aria-labelledby="h-eq">
      <div class="stack" style="gap:4px"><h2 id="h-eq">Sua equipe</h2><p class="small muted">Crie uma equipe ou entre em uma vaga.</p></div>
      <form id="f-eq" class="field" novalidate><span>Criar nova equipe</span>
        <div class="row" style="flex-wrap:nowrap"><input name="nome" maxlength="60" placeholder="Nome da equipe" aria-label="Nome da equipe"><button class="btn" type="submit">Criar</button></div>
        <span class="err" data-err="nome"></span></form>
      <div class="stack" style="gap:8px"><span class="label">Equipes disponíveis</span>
      ${eqs.length ? eqs.map(q => `<div class="equipe-item"><div><strong class="small">${esc(q.nome)}</strong><br><span class="xs muted">${q.membros} / ${q.membros + q.vagas} integrantes</span></div>
        <button class="btn sec sm" data-entrar="${q.id}" ${q.vagas < 1 ? 'disabled' : ''}>${q.vagas < 1 ? 'Completa' : 'Entrar'}</button></div>`).join('') : '<p class="small muted">Nenhuma equipe ainda. Crie a primeira!</p>'}</div></section>
      <section class="card"><h2>Enviar projeto</h2><p class="small muted">Depois de criar ou entrar em uma equipe, o formulário de entrega aparece aqui.</p></section></div>`;
    document.getElementById('f-eq').onsubmit = async ev => {
      ev.preventDefault(); const f = ev.target, nome = f.nome.value.trim(), v = validador(f);
      v.chk('nome', nome.length >= 3, 'O nome precisa de pelo menos 3 caracteres.');
      if (!v.ok()) return toast('Corrija os campos destacados.', 'er');
      const { error } = await db.from('equipes').insert({ desafio_id: d.id, nome });
      if (error) return erroBanco(error);
      toast('Equipe criada! Agora monte o projeto.'); painelEquipe(d);
    };
    p.querySelectorAll('[data-entrar]').forEach(b => b.onclick = async () => {
      const { error } = await db.from('membros').insert({ equipe_id: Number(b.dataset.entrar), desafio_id: d.id });
      if (error) return erroBanco(error);
      toast('Você entrou na equipe!'); painelEquipe(d);
    });
    return;
  }
  const integrantes = e.membros.map(m => esc(m.perfis?.nome)).join(', '), lider = e.lider_id === me.id;
  const cab = `<section class="card"><div class="row between"><h2>${esc(e.nome)}</h2><span class="pill ${e.enviado ? 'aberto' : 'neutro'}">${e.enviado ? 'Projeto enviado' : 'Rascunho'}</span></div>
    <p class="small muted">${ic('groups')} ${integrantes}${lider ? ' · você é líder' : ''}</p>
    ${d.status === 'aberto' ? `<button class="btn dng sm" id="${lider ? 'excluir' : 'sair-eq'}" type="button" style="align-self:flex-start">${ic(lider ? 'delete' : 'logout')}${lider ? 'Excluir equipe' : 'Sair da equipe'}</button>` : ''}</section>`;
  if (d.status !== 'aberto') {
    p.innerHTML = `<div class="grid g2" style="align-items:start">${cab}<section class="card"><h2>Projeto</h2>
      ${e.enviado ? `<p class="small"><b>Problema:</b> ${esc(e.problema)}</p><p class="small"><b>Solução:</b> ${esc(e.solucao)}</p><div class="ia-box"><h3>${ic('psychology')}Como vocês usaram a IA</h3><p class="small">${esc(e.uso_ia)}</p></div>
      <p class="aviso small">${d.status === 'avaliacao' ? 'Projeto com a banca. O resultado sai no pódio.' : 'Desafio encerrado. Veja a aba Pódio.'}</p>` : '<p class="aviso small">O projeto não foi enviado a tempo.</p>'}</section></div>`;
    return;
  }
  p.innerHTML = `<div class="grid g2" style="align-items:start">${cab}
    <section class="card" aria-labelledby="h-env"><div class="stack" style="gap:4px"><h2 id="h-env">Enviar projeto</h2><p class="small muted">Preencha os dados da entrega da sua equipe. Dá para salvar rascunho e enviar depois.</p></div>
    <form id="f-pr" class="stack" novalidate>
      ${campo('p-pr','Qual problema vocês resolvem?','<textarea id="p-pr" name="problema" rows="3">' + esc(e.problema) + '</textarea>','problema')}
      ${campo('p-so','Qual é a solução?','<textarea id="p-so" name="solucao" rows="3">' + esc(e.solucao) + '</textarea>','solucao')}
      ${campo('p-li','Link do protótipo ou repositório (opcional)','<input id="p-li" name="link" type="url" placeholder="https://" value="' + esc(e.link) + '">','link')}
      <div class="ia-box"><h3>${ic('psychology')}Como vocês usaram a IA</h3>
        <p class="xs muted">Contem quais ferramentas e prompts usaram, o que a equipe testou e como evitaram erros ou plágio.</p>
        ${campo('p-ia','O que a IA fez no projeto?','<textarea id="p-ia" name="uso_ia" rows="3">' + esc(e.uso_ia) + '</textarea>','uso_ia')}
        ${campo('p-co','O que vocês conferiram ou corrigiram?','<textarea id="p-co" name="o_que_conferimos" rows="2">' + esc(e.o_que_conferimos) + '</textarea>','o_que_conferimos')}</div>
      <div class="row" style="gap:8px"><button class="btn sec" type="submit" data-acao="rascunho">Salvar rascunho</button><button class="btn" type="submit" data-acao="enviar">${ic('upload')}${e.enviado ? 'Atualizar envio' : 'Enviar projeto'}</button></div>
    </form></section></div>`;
  const f = document.getElementById('f-pr'); let acao = 'enviar';
  f.querySelectorAll('[data-acao]').forEach(b => b.onclick = () => acao = b.dataset.acao);
  f.onsubmit = async ev => {
    ev.preventDefault(); const x = Object.fromEntries(new FormData(f)), v = validador(f), enviar = acao === 'enviar', link = x.link.trim();
    v.chk('link', !link || /^https?:\/\//i.test(link), 'O link precisa começar com http:// ou https://');
    if (enviar) {
      v.chk('problema', x.problema.trim().length >= 20, 'Explique o problema (mínimo 20 caracteres).');
      v.chk('solucao', x.solucao.trim().length >= 20, 'Explique a solução (mínimo 20 caracteres).');
      v.chk('uso_ia', x.uso_ia.trim().length >= 20, 'Conte como usaram a IA (mínimo 20 caracteres).');
      v.chk('o_que_conferimos', x.o_que_conferimos.trim().length >= 10, 'Conte o que conferiram (mínimo 10 caracteres).');
    }
    if (!v.ok()) return toast(enviar ? 'Para enviar, complete os campos destacados.' : 'Corrija o link.', 'er');
    const row = { problema: x.problema.trim() || null, solucao: x.solucao.trim() || null, link: link || null,
      uso_ia: x.uso_ia.trim() || null, o_que_conferimos: x.o_que_conferimos.trim() || null, enviado: enviar || e.enviado };
    if (!enviar && e.enviado && [row.problema, row.solucao, row.uso_ia, row.o_que_conferimos].some(c => !c)) row.enviado = false;
    const { error } = await db.from('equipes').update(row).eq('id', e.id);
    if (error) return erroBanco(error);
    toast(enviar ? 'Projeto enviado com sucesso para a banca!' : 'Rascunho salvo.'); painelEquipe(d);
  };
  const sair = document.getElementById('sair-eq'), excl = document.getElementById('excluir');
  if (sair) sair.onclick = async () => {
    if (!confirm('Sair desta equipe?')) return;
    const { error } = await db.from('membros').delete().eq('equipe_id', e.id).eq('aluno_id', me.id);
    if (error) return erroBanco(error);
    toast('Você saiu da equipe.'); painelEquipe(d);
  };
  if (excl) excl.onclick = async () => {
    if (!confirm('Excluir a equipe e o projeto? Isso não pode ser desfeito.')) return;
    const { error } = await db.from('equipes').delete().eq('id', e.id);
    if (error) return erroBanco(error);
    toast('Equipe excluída.'); painelEquipe(d);
  };
}

// Aba Avaliação
async function painelAvaliacao(d) {
  const p = document.getElementById('painel');
  const criteriosInfo = `<div class="grid g2">${Object.values(CRITERIOS).map(c => `<div class="card" style="gap:4px"><h3>${c.nome}</h3><p class="small muted">${c.desc}</p></div>`).join('')}</div>`;
  if (!ehProf()) {
    if (d.status === 'encerrado') {
      const e = await minhaEquipe(d);
      const { data: av } = e ? await db.from('avaliacoes').select('*').eq('equipe_id', e.id) : { data: [] };
      p.innerHTML = `<div class="stack"><h2>Avaliação da sua equipe</h2>${e && av.length ? av.map(a => `<article class="card">
        <div class="row" style="gap:8px">${Object.entries(CRITERIOS).map(([k, c]) => `<span class="pill neutro">${c.nome}: ${a[k]}</span>`).join('')}</div>
        ${a.comentario ? `<p class="small">${esc(a.comentario)}</p>` : ''}</article>`).join('') : '<p class="aviso">Sua equipe não recebeu notas neste desafio.</p>'}</div>`;
    } else {
      p.innerHTML = `<div class="stack"><div class="stack" style="gap:4px"><h2>Como a banca avalia</h2><p class="small muted">Cada critério recebe nota de 1 a 5. As notas ficam visíveis quando o desafio encerra.</p></div>${criteriosInfo}</div>`;
    }
    return;
  }
  const [{ data: eqs, error }, { data: notas }] = await Promise.all([
    db.from('equipes').select('id, nome, solucao').eq('desafio_id', d.id).eq('enviado', true).order('nome'),
    db.from('avaliacoes').select('*').eq('avaliador_id', me.id)]);
  if (error) return erroBanco(error);
  if (d.status !== 'avaliacao') {
    p.innerHTML = `<div class="stack"><p class="aviso">${d.status === 'aberto' ? 'As notas abrem quando o desafio passar para "Em avaliação". Mude a fase em Desafios › editar.' : 'Desafio encerrado: as notas estão travadas. Veja o Pódio.'}</p>${criteriosInfo}</div>`;
    return;
  }
  if (!eqs.length) { p.innerHTML = '<p class="aviso">Nenhum projeto enviado neste desafio.</p>'; return; }
  p.innerHTML = `<section class="card" aria-labelledby="h-jur" style="gap:24px">
    <div class="row between"><div class="stack" style="gap:4px"><h2 id="h-jur">Avaliação da banca</h2><p class="small muted">Atribua notas de 1 a 5 para cada critério do projeto selecionado.</p></div>
      <span class="total">Total: <span id="total">0 / 20</span></span></div>
    ${campo('sel-eq','Projeto avaliado','<select id="sel-eq">' + eqs.map(e => `<option value="${e.id}">Equipe ${esc(e.nome)}${(notas || []).some(n => n.equipe_id === e.id) ? ' (já avaliada)' : ''}</option>`).join('') + '</select>','sel')}
    <p class="small muted" id="resumo"></p>
    <div class="notas">${Object.entries(CRITERIOS).map(([k, c]) => `<fieldset class="criterio" data-crit="${k}"><legend>${c.nome}</legend><p class="xs muted">${c.desc}</p>
      <div class="escala">${[1,2,3,4,5].map(n => `<button type="button" data-n="${n}" aria-pressed="false" aria-label="${c.nome}: nota ${n}">${n}</button>`).join('')}</div></fieldset>`).join('')}</div>
    <span class="err" data-err="notas"></span>
    ${campo('coment','Comentário para a equipe (opcional)','<textarea id="coment" rows="2" maxlength="800"></textarea>','comentario')}
    <div class="row" style="justify-content:flex-end"><button class="btn" id="salvar">Registrar avaliação</button></div></section>`;
  const sel = document.getElementById('sel-eq'), notasAtuais = {};
  const total = () => document.getElementById('total').textContent = Object.values(notasAtuais).reduce((a, b) => a + b, 0) + ' / 20';
  const carregar = () => {
    const id = Number(sel.value), n = (notas || []).find(x => x.equipe_id === id) || {};
    document.getElementById('resumo').textContent = 'Solução: ' + (eqs.find(e => e.id === id).solucao || '-');
    Object.keys(CRITERIOS).forEach(k => { if (n[k]) notasAtuais[k] = n[k]; else delete notasAtuais[k];
      p.querySelectorAll(`[data-crit="${k}"] button`).forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.n) === n[k]))); });
    document.getElementById('coment').value = n.comentario || ''; total();
  };
  p.querySelectorAll('.criterio').forEach(fs => fs.querySelectorAll('button').forEach(b => b.onclick = () => {
    notasAtuais[fs.dataset.crit] = Number(b.dataset.n);
    fs.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); total();
  }));
  sel.onchange = carregar; carregar();
  document.getElementById('salvar').onclick = async () => {
    const card = p.querySelector('.card'), v = validador(card);
    v.chk('notas', Object.keys(CRITERIOS).every(k => notasAtuais[k]), 'Dê uma nota de 1 a 5 em todos os critérios.');
    if (!v.ok()) return toast('Faltam notas.', 'er');
    const id = Number(sel.value), n = (notas || []).find(x => x.equipe_id === id);
    const row = { ...notasAtuais, comentario: document.getElementById('coment').value.trim() || null };
    const { error } = n ? await db.from('avaliacoes').update(row).eq('id', n.id) : await db.from('avaliacoes').insert({ ...row, equipe_id: id });
    if (error) return erroBanco(error);
    toast(`Avaliação registrada com ${Object.values(notasAtuais).reduce((a, b) => a + b, 0)} de 20 pontos.`); painelAvaliacao(d);
  };
}

// Aba Pódio
async function painelPodio(d) {
  const p = document.getElementById('painel');
  if (d.status !== 'encerrado' && !ehProf()) { p.innerHTML = '<p class="aviso">O pódio aparece quando o desafio for encerrado.</p>'; return; }
  const { data: r, error } = await db.rpc('ranking', { d: d.id });
  if (error) return erroBanco(error);
  const top = r.filter(x => x.media != null).slice(0, 3);
  p.innerHTML = `<section class="stack" style="gap:24px" aria-labelledby="h-pod">
    <div class="stack" style="gap:4px"><h2 id="h-pod">${d.status === 'encerrado' ? 'Pódio e classificação final' : 'Ranking parcial (só a banca vê)'}</h2>
      <p class="small muted">Soma das médias da banca nos quatro critérios (máximo 20 pontos).</p></div>
    ${top.length ? `<div class="podio">${top.map((x, i) => `<article class="card p${i + 1}"><div class="row between">
      <span class="pill ${i === 0 ? 'ouro' : 'neutro'}">${i === 0 ? ic('emoji_events', true) : ''}${x.posicao}º lugar</span><strong>${pts(x.media)}</strong></div>
      <h3>Equipe ${esc(x.nome)}</h3><p class="xs muted">${esc(x.integrantes)}</p></article>`).join('')}</div>` : '<p class="aviso">Nenhum projeto avaliado ainda.</p>'}
    <div class="stack"><h3>Classificação geral</h3><ol class="rank">${r.map(x => `<li><div class="row" style="gap:12px;flex-wrap:nowrap"><span class="pos">${x.media == null ? '-' : x.posicao + 'º'}</span>
      <div><strong class="small">Equipe ${esc(x.nome)}</strong><br><span class="xs muted">${esc(x.integrantes)} · ${x.avaliacoes} nota(s)</span></div></div><strong class="small">${pts(x.media)}</strong></li>`).join('') || '<li>Nenhum projeto enviado.</li>'}</ol></div></section>`;
}

// ---------- rotas ----------
async function rota() {
  const h = location.hash.replace(/^#/, '') || '/';
  if ((h === 'entrar' || h === 'como-funciona') && document.getElementById(h)) return; // âncoras da página inicial
  if (h === '/sair') { await db.auth.signOut(); me = null; ultimoDesafio = null; location.hash = '#/'; return; }
  if (me === null) await carregarMe();
  document.getElementById('modal-root').innerHTML = '';
  nav(h);
  if (h === '/como-funciona') { window.scrollTo(0, 0); return telaGuia(); }
  if (!me) return telaEntrar();
  const m = h.match(/^\/desafio\/(\d+)$/);
  if (m) { window.scrollTo(0, 0); return telaDesafio(m[1]); }
  if (h !== '/desafios') { location.hash = '#/desafios'; return; }
  await telaDesafios(); window.scrollTo(0, 0);
}
window.addEventListener('hashchange', rota);
rota();
