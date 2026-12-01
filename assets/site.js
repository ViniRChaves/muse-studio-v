/* Muse Studio V — site behaviour. No tracking, no external calls.
   Motion respects prefers-reduced-motion (CSS also disables it). */
(function () {
  'use strict';
  var lang = (document.documentElement.lang || 'en').toLowerCase().indexOf('pt') === 0 ? 'pt' : 'en';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- scroll reveal ---- */
  var rv = document.querySelectorAll('.rv');
  if (reduced || !('IntersectionObserver' in window)) {
    rv.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.1 });
    rv.forEach(function (el) { io.observe(el); });
  }

  /* ---- hero spotlight (desktop pointers only) ---- */
  var hero = document.querySelector('.hero');
  var spot = document.querySelector('.hero .spot');
  if (hero && spot && !reduced && window.matchMedia('(pointer: fine)').matches) {
    hero.addEventListener('mousemove', function (ev) {
      var r = hero.getBoundingClientRect();
      spot.style.setProperty('--mx', ((ev.clientX - r.left) / r.width * 100) + '%');
      spot.style.setProperty('--my', ((ev.clientY - r.top) / r.height * 100) + '%');
    });
  }

  /* ---- OS detection for the Download Center (client-side only) ---- */
  var ua = navigator.userAgent || '';
  var os = /Windows/i.test(ua) ? 'windows' : /Macintosh|Mac OS X/i.test(ua) ? 'macos' : /Linux|X11/i.test(ua) ? 'linux' : null;
  var osNames = { windows: 'Windows', macos: 'macOS', linux: 'Linux' };
  var detect = document.getElementById('os-detect');
  if (os && detect) {
    detect.textContent = lang === 'pt'
      ? 'Detectamos ' + osNames[os] + ' — a sua plataforma está destacada abaixo. Detecção local, sem qualquer rastreio.'
      : 'We detected ' + osNames[os] + ' — your platform is highlighted below. Detected locally, with no tracking.';
    detect.style.display = 'block';
    document.querySelectorAll('.plat[data-os="' + os + '"]').forEach(function (el) { el.classList.add('hot'); });
  }

  /* ---- interactive product showcase ---- */
  var IMG = {
    editor: 'shots/editor.jpg', agent: 'shots/agent-layout.jpg', context: 'shots/chat.jpg',
    timemachine: 'shots/time-machine.jpg', review: 'shots/time-machine.jpg',
    guardian: 'shots/guardian.jpg', quality: 'shots/quality-lab.jpg',
    gamestudio: 'shots/game-studio.jpg', pixel: 'shots/pixel-art-editor.jpg'
  };
  var COPY = {
    en: {
      editor: { t: 'Code Editor', d: 'Monaco — the editor core of VS Code — with tabs, split layouts, a command palette, global search, Git decorations and a real problems panel.', b: 'A professional workbench, not a text box with a chat bolted on.', cap: 'The editor: file tree, Monaco, integrated terminal and the Muse chat column.', alt: 'Muse Studio V editor with a JavaScript file open' },
      agent: { t: 'AI Workspace', d: 'Agent sessions run against your own Muse account through the local bridge: parallel sessions per project, working modes, tasks that advance in chained steps.', b: 'The agent works inside the same workspace you see — same files, same history.', l: 'The integration is experimental: the Gadget SDK is not a developer platform, and replies arrive without streaming.', cap: 'Agent layout — sessions, modes and tasks.', alt: 'Agent layout with sessions and tasks' },
      context: { t: 'Project Memory & Context', d: 'Full-text search across the project (FTS5), a persistent per-project memory and automatic context assembly before each task.', b: 'Muse answers about your real project — its files, its history, its decisions.', cap: 'Integrated chat answering a question about the open project.', alt: 'Integrated Muse chat answering about the open project' },
      timemachine: { t: 'Time Machine', d: 'Content-addressed checkpoints with SHA-256 deduplication, integrity verification, diffs, selective restore, retention and garbage collection.', b: 'Every agent task starts from a checkpoint — anything it changes can be inspected and undone.', l: 'Restore is staged and journaled, not globally atomic.', cap: 'Time Machine — checkpoints, Git, builds and exports in one timeline.', alt: 'Time Machine timeline with checkpoints' },
      review: { t: 'Agent Review Center', d: 'New in 6.2: review exactly what a checkpoint changed — per-file diffs against the current project, integrity checks and per-file restore, without rolling back everything.', b: 'Agent work becomes reviewable work.', cap: 'The Review Center opens from any checkpoint in the Time Machine timeline shown here.', alt: 'Checkpoint timeline — the Review Center opens from any checkpoint' },
      guardian: { t: 'Guardian 2.0', d: 'Permission profiles — readonly, workspace, developer, administrative, custom — enforced where the interface calls the system, with an audit log of sensitive operations and denials.', b: 'Explicit boundaries for what the workspace may touch.', l: 'Guardian is not a sandbox: it does not restrict the Muse service itself or other programs.', cap: 'Guardian — permission profiles and audit options.', alt: 'Guardian permission profile settings' },
      quality: { t: 'Quality Lab', d: 'Detects and runs the project\u2019s own test commands, keeps a run history and flags regressions.', b: 'Quality as a habit of the workspace, verified with the project\u2019s real tests.', cap: 'Quality Lab — test runs and history.', alt: 'Quality Lab view' },
      gamestudio: { t: 'Game Studio', d: 'A creative wing for indie development inside the same workspace: project templates, assets and the pixel art editor, next to the code that moves them.', b: 'Prototype the sprite beside the code that animates it.', cap: 'Game Studio view.', alt: 'Game Studio view' },
      pixel: { t: 'Pixel Art Editor', d: 'Layers, palettes and animation frames, with spritesheet and asset-pack export for your projects.', b: 'Small, focused tools that respect the project structure.', cap: 'Pixel Art Editor — layers, palettes, frames.', alt: 'Pixel art editor with a sprite in progress' }
    },
    pt: {
      editor: { t: 'Editor de Código', d: 'Monaco — o núcleo de edição do VS Code — com abas, layouts divididos, paleta de comandos, pesquisa global, decorações Git e um painel de problemas real.', b: 'Uma bancada profissional, não uma caixa de texto com um chat acoplado.', cap: 'O editor: árvore de arquivos, Monaco, terminal integrado e a coluna de chat da Muse.', alt: 'Editor do Muse Studio V com um arquivo JavaScript aberto' },
      agent: { t: 'Workspace de IA', d: 'As sessões de agente correm contra a sua própria conta Muse através da ponte local: sessões paralelas por projeto, modos de trabalho e tarefas que avançam por etapas encadeadas.', b: 'O agente trabalha dentro do mesmo workspace que você vê — mesmos arquivos, mesmo histórico.', l: 'A integração é experimental: o Gadget SDK não é uma plataforma de desenvolvimento e as respostas chegam sem streaming.', cap: 'Layout de agente — sessões, modos e tarefas.', alt: 'Layout de agente com sessões e tarefas' },
      context: { t: 'Memória e Contexto do Projeto', d: 'Pesquisa de texto completo no projeto (FTS5), memória persistente por projeto e montagem automática de contexto antes de cada tarefa.', b: 'A Muse responde sobre o seu projeto real — os arquivos, o histórico, as decisões.', cap: 'Chat integrado a responder sobre o projeto aberto.', alt: 'Chat integrado da Muse a responder sobre o projeto aberto' },
      timemachine: { t: 'Time Machine', d: 'Checkpoints endereçados por conteúdo com deduplicação SHA-256, verificação de integridade, diffs, restauração seletiva, retenção e coleta de lixo.', b: 'Cada tarefa do agente parte de um checkpoint — tudo o que ele altera pode ser inspecionado e desfeito.', l: 'A restauração é faseada e registrada, não globalmente atômica.', cap: 'Time Machine — checkpoints, Git, builds e exportações numa só linha do tempo.', alt: 'Linha do tempo da Time Machine com checkpoints' },
      review: { t: 'Centro de Revisão do Agente', d: 'Novo na 6.2: reveja exatamente o que um checkpoint alterou — diffs por arquivo contra o projeto atual, verificação de integridade e restauro por arquivo, sem reverter tudo.', b: 'O trabalho do agente torna-se trabalho revisável.', cap: 'O Centro de Revisão abre a partir de qualquer checkpoint na linha do tempo mostrada aqui.', alt: 'Linha do tempo de checkpoints — o Centro de Revisão abre a partir de qualquer checkpoint' },
      guardian: { t: 'Guardian 2.0', d: 'Perfis de permissão — só leitura, workspace, desenvolvedor, administrativo, personalizado — aplicados onde a interface chama o sistema, com registro de auditoria das operações sensíveis e das negações.', b: 'Limites explícitos para o que o workspace pode tocar.', l: 'O Guardian não é uma sandbox: não restringe o próprio serviço Muse nem outros programas.', cap: 'Guardian — perfis de permissão e opções de auditoria.', alt: 'Configurações de perfis de permissão do Guardian' },
      quality: { t: 'Quality Lab', d: 'Detecta e executa os comandos de teste do próprio projeto, mantém um histórico de execuções e sinaliza regressões.', b: 'Qualidade como hábito do workspace, verificada com os testes reais do projeto.', cap: 'Quality Lab — execuções de testes e histórico.', alt: 'Vista do Quality Lab' },
      gamestudio: { t: 'Game Studio', d: 'Uma ala criativa para desenvolvimento indie dentro do mesmo workspace: modelos de projeto, assets e o editor de pixel art, ao lado do código que os move.', b: 'Prototipe o sprite ao lado do código que o anima.', cap: 'Vista do Game Studio.', alt: 'Vista do Game Studio' },
      pixel: { t: 'Editor de Pixel Art', d: 'Camadas, paletas e frames de animação, com exportação de spritesheets e pacotes de assets para os seus projetos.', b: 'Ferramentas pequenas e focadas, que respeitam a estrutura do projeto.', cap: 'Editor de Pixel Art — camadas, paletas, frames.', alt: 'Editor de pixel art com um sprite em curso' }
    }
  };
  var base = document.body.getAttribute('data-assets') || 'assets/';
  var tabs = document.querySelectorAll('.sc-tab');
  var img = document.getElementById('sc-img'), cap = document.getElementById('sc-cap'),
      title = document.getElementById('sc-title'), desc = document.getElementById('sc-desc'),
      ben = document.getElementById('sc-benefit'), lim = document.getElementById('sc-limit'),
      stage = document.getElementById('sc-stage');
  function show(key) {
    var c = COPY[lang][key]; if (!c) return;
    tabs.forEach(function (t) { t.setAttribute('aria-selected', t.getAttribute('data-sc') === key ? 'true' : 'false'); });
    img.src = base + IMG[key]; img.alt = c.alt; cap.textContent = c.cap;
    title.textContent = c.t; desc.textContent = c.d; ben.textContent = c.b;
    if (c.l) { lim.textContent = c.l; lim.style.display = ''; } else { lim.style.display = 'none'; }
    if (!reduced && stage) {
      stage.classList.remove('sc-fade'); void stage.offsetWidth; stage.classList.add('sc-fade');
    }
  }
  tabs.forEach(function (t) { t.addEventListener('click', function () { show(t.getAttribute('data-sc')); }); });
  if (tabs.length) show('editor');
})();
