'use strict';

if (location.protocol !== 'file:' && location.pathname.endsWith('/index.html')) {
  history.replaceState(history.state, '', './' + location.search + location.hash);
}

if (location.hostname === 'login.goassitente.com') {
  for (const link of document.querySelectorAll('a[href^="../"]')) {
    link.href = 'https://goassitente.com' + link.pathname;
  }
}

const byId = id => document.getElementById(id);
const form = byId('auth');
const { full_name: person, email, password, accepted } = form.elements;
const submit = form.querySelector('button[type="submit"]');
const error = byId('auth-error');
let account = {};
let busy = false;
let stopPilot = () => {};

async function api(path, body) {
  const options = {
    mode: 'same-origin', redirect: 'error', cache: 'no-store',
    signal: AbortSignal.timeout(16000)
  };
  if (body !== undefined) {
    options.method = 'POST';
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }
  const result = await fetch('/api/' + path, options);
  if (!result.ok) throw Object.assign(new Error(), { status: result.status });
  return result.json();
}

function show(section) {
  for (const id of ['loading', 'credentials', 'account', 'offline']) {
    byId(id).hidden = id !== section;
  }
  byId('legacy').hidden = section !== 'credentials' || !account.legacy || !byId('activation');
}

function reveal(visible) {
  password.type = visible ? 'text' : 'password';
  byId('reveal').setAttribute('aria-pressed', String(visible));
  byId('reveal').setAttribute('aria-label', visible ? 'Ocultar senha' : 'Mostrar senha');
  byId('strike').toggleAttribute('hidden', !visible);
}

function mode() {
  if (account.status === 'complete') return 'complete';
  return location.hash === '#cadastro' ? 'register' : 'login';
}

function credentials() {
  const completing = mode() === 'complete';
  const registering = mode() !== 'login';
  show('credentials');
  reveal(false);
  password.value = '';
  password.disabled = completing;
  password.required = !completing;
  password.minLength = registering ? 12 : 1;
  password.autocomplete = registering ? 'new-password' : 'current-password';
  email.readOnly = completing;
  if (completing) {
    email.value = account.email;
    person.value = account.full_name;
  }
  byId('provider').hidden = byId('password-row').hidden = completing;
  byId('google-note').hidden = true;
  byId('google').setAttribute('aria-disabled', String(!account.google));
  byId('name-row').hidden = byId('agree').hidden = !registering;
  byId('password-tip').hidden = !registering;
  person.disabled = accepted.disabled = !registering;
  person.required = accepted.required = registering;
  accepted.checked = false;
  error.textContent = '';
  byId('title').textContent = completing ? 'Conclua seu cadastro' : registering ? 'Crie sua conta' : 'Entre na sua conta';
  byId('subtitle').textContent = completing ? 'Confira os dados da sua conta Google.' : registering
    ? 'Use seu e-mail ou continue com sua conta Google.'
    : 'Acesse o GO com seu e-mail ou sua conta Google.';
  byId('submit-label').textContent = registering ? 'Criar conta' : 'Entrar';
  byId('switch-label').textContent = completing ? '' : registering ? 'Já tem uma conta?' : 'Ainda não tem conta?';
  byId('switch').textContent = completing ? 'Usar outra conta' : registering ? 'Entrar' : 'Criar conta';
  byId('switch').href = registering ? '#entrar' : '#cadastro';
  document.title = byId('title').textContent + ' | GO';
  submit.disabled = busy;
}

function signedIn(legacy = false) {
  show('account');
  document.title = 'Minha conta | GO';
  byId('greeting').textContent = legacy ? 'Seu teste' : 'Olá, ' + account.full_name.split(' ')[0] + '!';
  byId('identity').textContent = legacy ? 'Sessão de teste deste navegador' : account.email;
  byId('logout').textContent = legacy ? 'Voltar ao login' : 'Sair da conta';
  byId('invite').hidden = Boolean((legacy || account.trial) && byId('activation'));
  if (byId('invite').hidden) startPilot(legacy);
  byId('greeting').focus();
}

async function load() {
  stopPilot();
  show('loading');
  try {
    account = await api('auth/session');
    if (account.status === 'authenticated') {
      form.reset();
      history.replaceState(null, '', location.pathname);
      signedIn();
    } else if (['guest', 'complete'].includes(account.status)) {
      credentials();
      const reason = new URLSearchParams(location.search).get('erro');
      if (reason) {
        const feedback = {
          configuracao: 'O login Google precisa de um ajuste na configuração da GO. Fale com o suporte ou use e-mail e senha.',
          cancelado: 'Você cancelou a entrada com o Google. Pode tentar novamente quando quiser.',
          expirado: 'A autorização expirou. Tente novamente pelo mesmo navegador, com os cookies ativados.',
          email: 'Escolha uma conta Google com e-mail verificado.',
          provedor: 'Não conseguimos consultar o Google agora. Tente de novo em instantes.'
        };
        error.textContent = Object.hasOwn(feedback, reason) ? feedback[reason] : 'Não foi possível entrar com o Google.';
        history.replaceState(null, '', location.pathname);
      }
    } else throw new Error();
  } catch {
    show('offline');
  }
}

byId('reveal').addEventListener('click', () => reveal(password.type === 'password'));
byId('retry').addEventListener('click', load);
byId('legacy').addEventListener('click', () => signedIn(true));
byId('google').addEventListener('click', () => {
  if (busy) return;
  if (account.google) location.assign('/api/auth/google');
  else byId('google-note').hidden = false;
});
window.addEventListener('hashchange', () => {
  if (byId('credentials').hidden || busy || account.status !== 'guest') return;
  credentials();
  byId('title').focus();
});
window.addEventListener('pageshow', event => {
  if (event.persisted) load();
});

async function logout() {
  if (busy) return;
  busy = true;
  try {
    await api('auth/logout', {});
    location.replace(location.pathname);
  } catch {
    busy = false;
    const notice = byId('credentials').hidden ? byId('logout-error') : error;
    notice.textContent = 'Não foi possível encerrar a sessão. Tente novamente.';
  }
}

byId('logout').addEventListener('click', () => {
  if (account.status === 'guest') location.reload();
  else logout();
});
byId('switch').addEventListener('click', event => {
  if (busy || account.status === 'complete') {
    event.preventDefault();
    if (!busy) logout();
  }
});
form.addEventListener('input', event => {
  event.target.setCustomValidity('');
  error.textContent = '';
});
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy || submit.disabled) return;
  const action = mode();
  const data = {};
  if (action !== 'complete') {
    data.email = email.value.trim();
    data.password = password.value;
  }
  if (action !== 'login') {
    data.full_name = person.value.trim();
    data.accepted = accepted.checked;
    if (data.full_name.split(/\s+/).length < 2) person.setCustomValidity('Informe nome e sobrenome.');
    if (action === 'register' && data.password.trim().length < 12) {
      password.setCustomValidity('Use pelo menos 12 caracteres.');
    }
  }
  if (!form.reportValidity()) return;
  busy = submit.disabled = true;
  error.textContent = '';
  byId('submit-label').textContent = 'Aguarde…';
  try {
    await api('auth/' + (action === 'complete' ? 'google/complete' : action), data);
    form.reset();
    await load();
  } catch (failure) {
    const messages = {
      401: action === 'complete' ? 'O acesso expirou. Escolha outra conta e tente novamente.' : 'E-mail ou senha inválidos. Se criou a conta com o Google, use o botão do Google.',
      409: 'Não foi possível criar a conta. Se já tem cadastro, entre pelo método que usou antes.',
      422: 'Confira os campos e tente novamente.',
      429: 'Muitas tentativas. Aguarde um minuto antes de tentar de novo.'
    };
    error.textContent = messages[failure.status] || 'Não conseguimos concluir o acesso. Tente novamente em instantes.';
  } finally {
    submit.disabled = busy = false;
    byId('submit-label').textContent = action === 'login' ? 'Entrar' : 'Criar conta';
  }
});

load();
