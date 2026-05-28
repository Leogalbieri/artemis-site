
const CHAVE_DB = 'artemis_mensagens'; // chave usada para salvar no localStorage

/* Lê todas as mensagens salvas */
function dbLer() {
  try {
    const dados = localStorage.getItem(CHAVE_DB);
    return dados ? JSON.parse(dados) : [];
  } catch (e) {
    // Se der erro ao fazer parse, retorna vazio mesmo
    console.error('Erro ao ler localStorage:', e);
    return [];
  }
}

/* Salva o array completo de mensagens */
function dbSalvar(mensagens) {
  localStorage.setItem(CHAVE_DB, JSON.stringify(mensagens));
}

/* Adiciona uma nova mensagem no início da lista */
function dbInserir(registro) {
  const lista = dbLer();
  lista.unshift(registro); // unshift adiciona no começo (mais recente primeiro)
  dbSalvar(lista);
}

/* Apaga tudo */
function dbLimpar() {
  localStorage.removeItem(CHAVE_DB);
}

/* Formata a data de ISO para dd/mm/aaaa hh:mm */
function formatarData(isoString) {
  const data = new Date(isoString);
  return data.toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}


/* =====================================================
   2. RENDERIZAR REGISTROS NA TELA
   Lê os dados do localStorage e monta os cards HTML
   ===================================================== */

function renderizarDB() {
  const listaEl   = document.getElementById('db-lista');
  const vazioEl   = document.getElementById('db-vazio');
  const contagemEl = document.getElementById('db-contagem');

  const mensagens = dbLer();

  // Atualiza o contador de registros
  contagemEl.textContent = mensagens.length + ' registro(s)';

  // Remove os cards antigos antes de redesenhar
  listaEl.querySelectorAll('.db-card').forEach(el => el.remove());

  // Se não tem nada, mostra a mensagem "vazio"
  if (mensagens.length === 0) {
    vazioEl.style.display = '';
    return;
  }

  // Esconde o "vazio" e cria um card pra cada mensagem
  vazioEl.style.display = 'none';

  mensagens.forEach(function(m) {
    const card = document.createElement('div');
    card.className = 'db-card';

    // Usamos a função escapar() para evitar que o usuário injete HTML malicioso
    card.innerHTML =
      '<div class="db-card-header">' +
        '<span class="db-card-nome">' + escapar(m.nome) + '</span>' +
        '<span class="db-card-data">' + formatarData(m.dataISO) + '</span>' +
      '</div>' +
      '<div class="db-card-email">' + escapar(m.email) + '</div>' +
      '<div class="db-card-assunto">' + escapar(m.assunto) + '</div>' +
      '<div class="db-card-msg">' + escapar(m.mensagem) + '</div>';

    listaEl.appendChild(card);
  });
}

/* Escapa caracteres HTML para evitar XSS */
function escapar(texto) {
  return String(texto)
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;');
}


/* =====================================================
   3. VALIDAÇÕES DO FORMULÁRIO
   Checamos nome e e-mail antes de salvar.
   O HTML5 já valida o tipo "email", mas aqui 
   fazemos validações mais específicas.
   ===================================================== */

/* Valida nome: mínimo 2 caracteres, só letras e espaços */
function validarNome(nome) {
  if (nome.length < 2) {
    return 'O nome precisa ter pelo menos 2 caracteres.';
  }
  if (!/^[a-zA-ZÀ-ÿ\s]+$/.test(nome)) {
    return 'O nome não pode conter números ou caracteres especiais.';
  }
  return null; // null = sem erro
}

/* Valida e-mail com uma regex mais robusta que só checar "@" */
function validarEmail(email) {
  // Regex básica mas mais completa do que .includes('@')
  const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!regexEmail.test(email)) {
    return 'Informe um e-mail válido (ex: joao@email.com).';
  }
  return null;
}

/* Mostra ou esconde a mensagem de erro abaixo de um campo */
function mostrarErro(campoId, mensagem) {
  const campo = document.getElementById(campoId);
  const feedbackEl = campo.parentElement.querySelector('.invalid-feedback');

  if (mensagem) {
    // Tem erro: marca o campo vermelho e mostra o texto
    campo.classList.add('is-invalid');
    campo.classList.remove('is-valid');
    if (feedbackEl) feedbackEl.textContent = mensagem;
  } else {
    // Sem erro: marca o campo verde e esconde o texto
    campo.classList.remove('is-invalid');
    campo.classList.add('is-valid');
    if (feedbackEl) feedbackEl.textContent = '';
  }
}

/* Limpa os estados de validação de todos os campos */
function limparValidacoes() {
  document.querySelectorAll('.form-control').forEach(function(campo) {
    campo.classList.remove('is-invalid', 'is-valid');
  });
}


/* =====================================================
   4. FORMULÁRIO — ENVIO E RESET
   ===================================================== */

const form          = document.getElementById('formContato');
const avisoSucesso  = document.getElementById('aviso-sucesso');

form.addEventListener('submit', function(e) {
  e.preventDefault(); // impede o envio padrão (que recarregaria a página)

  // Pega os valores dos campos
  const nomeVal     = document.getElementById('nome').value.trim();
  const emailVal    = document.getElementById('email').value.trim();
  const assuntoVal  = document.getElementById('assunto').value.trim();
  const mensagemVal = document.getElementById('mensagem').value.trim();

  // Roda as validações
  const erroNome  = validarNome(nomeVal);
  const erroEmail = validarEmail(emailVal);

  mostrarErro('nome',  erroNome);
  mostrarErro('email', erroEmail);

  // Valida também assunto e mensagem (não podem ser vazios)
  if (!assuntoVal) {
    mostrarErro('assunto', 'O assunto é obrigatório.');
  } else {
    mostrarErro('assunto', null);
  }

  if (!mensagemVal) {
    mostrarErro('mensagem', 'A mensagem não pode estar vazia.');
  } else {
    mostrarErro('mensagem', null);
  }

  // Se tem algum erro, para aqui
  if (erroNome || erroEmail || !assuntoVal || !mensagemVal) {
    return;
  }

  // Tudo certo: cria o registro e salva
  const registro = {
    id:       Date.now(), // ID único baseado no timestamp
    dataISO:  new Date().toISOString(),
    nome:     nomeVal,
    email:    emailVal,
    assunto:  assuntoVal,
    mensagem: mensagemVal
  };

  dbInserir(registro);
  renderizarDB();

  // Reseta o formulário (mas não esconde — permite enviar mais mensagens!)
  form.reset();
  limparValidacoes();

  // Mostra aviso de sucesso e some depois de 4 segundos
  avisoSucesso.classList.remove('d-none');
  setTimeout(function() {
    avisoSucesso.classList.add('d-none');
  }, 4000);

  // Rola suavemente para o aviso
  avisoSucesso.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});

/* Botão de apagar todos os registros */
document.getElementById('btn-limpar-db').addEventListener('click', function() {
  if (confirm('Tem certeza que quer apagar todas as mensagens?')) {
    dbLimpar();
    renderizarDB();
    limparValidacoes();
    form.reset();
    avisoSucesso.classList.add('d-none');
  }
});


/* =====================================================
   5. NAVBAR — FECHAR MENU EM MOBILE AO CLICAR
   No mobile o menu fica aberto em dropdown.
   Ao clicar em qualquer link, fechamos o menu.
   ===================================================== */

const menuCollapse = document.getElementById('navbarMenu');

document.querySelectorAll('.nav-link').forEach(function(link) {
  link.addEventListener('click', function() {
    // Só fecha se o menu estiver aberto (classe "show" = aberto no Bootstrap)
    if (menuCollapse.classList.contains('show')) {
      document.querySelector('.navbar-toggler').click();
    }
  });
});


/* =====================================================
   6. SCROLL SUAVE NOS LINKS DA NAVBAR
   O scroll-margin-top no CSS já corrige o offset da navbar,
   mas deixamos o scrollIntoView aqui também para garantir.
   ===================================================== */

document.querySelectorAll('a[href^="#"]').forEach(function(link) {
  link.addEventListener('click', function(e) {
    const destino = document.querySelector(this.getAttribute('href'));
    if (destino) {
      e.preventDefault();
      destino.scrollIntoView({ behavior: 'smooth' });
    }
  });
});


/* =====================================================
   7. NAVBAR ATIVA — DESTACA A SEÇÃO ATUAL
   Usamos IntersectionObserver para detectar qual seção
   está visível e marcar o link correspondente como "active"
   ===================================================== */

const todasAsSecoes = document.querySelectorAll('section[id]');
const todosOsLinks  = document.querySelectorAll('.nav-link[href^="#"]');

/* 
  O threshold 0.25 significa que a seção precisa ter 25% visível
  para ser considerada "ativa". Ajuste este valor se precisar.
*/
const observadorNavbar = new IntersectionObserver(function(entries) {
  entries.forEach(function(entry) {
    if (entry.isIntersecting) {
      // Remove "active" de todos os links
      todosOsLinks.forEach(l => l.classList.remove('active'));

      // Adiciona "active" só no link da seção atual
      const linkAtivo = document.querySelector('.nav-link[href="#' + entry.target.id + '"]');
      if (linkAtivo) linkAtivo.classList.add('active');
    }
  });
}, { threshold: 0.25 });

todasAsSecoes.forEach(function(secao) {
  observadorNavbar.observe(secao);
});


/* =====================================================
   8. ANIMAÇÃO FADE-IN NAS SEÇÕES E CARDS
   Elementos começam invisíveis (via CSS) e entram
   suavemente quando aparecem na tela.
   ===================================================== */

/*
  Adicionamos a classe "fade-in" em todos os elementos que
  queremos animar. Quando entram na tela, recebem "visivel".
*/
const elementosAnimados = document.querySelectorAll(
  'section:not(#inicio), .card-missao, .tl-item, .card-info, .componente-item, .card-astronauta'
);

const observadorFade = new IntersectionObserver(function(entries) {
  entries.forEach(function(entry) {
    if (entry.isIntersecting) {
      entry.target.classList.add('visivel');
      // Paramos de observar após animar (não precisa repetir)
      observadorFade.unobserve(entry.target);
    }
  });
}, { threshold: 0.08 });

elementosAnimados.forEach(function(el) {
  el.classList.add('fade-in');
  observadorFade.observe(el);
});


/* =====================================================
   9. INICIALIZAÇÃO
   Quando a página carrega, exibimos os registros já salvos
   ===================================================== */

renderizarDB();
