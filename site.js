if (location.protocol !== 'file:' && location.pathname.endsWith('/index.html')) {
  history.replaceState(history.state, '', './' + location.search + location.hash);
}

const toggle = document.querySelector('#menu-toggle');
const navigation = document.querySelector('#menu');

function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  navigation.classList.toggle('is-open', open);
}

toggle.addEventListener('click', () => setMenu(!navigation.classList.contains('is-open')));
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('is-open')) {
    setMenu(false);
    toggle.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('header')) setMenu(false);
});

const samples = {
  expense: ['Gastei R$ 85 no mercado', 'Despesa registrada!', 'R$ 85,00 em Alimentação.'],
  task: ['Preciso comprar café e devolver os livros', 'Anotei duas tarefas.', 'Comprar café e devolver os livros estão na sua lista de pendências.'],
  appointment: ['Tenho reunião com a equipe amanhã às 14h', 'Compromisso agendado!', 'Reunião com a equipe · Amanhã, às 14h.'],
  income: ['Recebi R$ 2.500 de salário', 'Recebimento registrado!', 'R$ 2.500,00 em Salário.'],
  balance: ['Qual é o meu saldo deste mês?', 'Seu saldo registrado é R$ 2.415,00.',
    'Entraram R$ 2.500,00 e saíram R$ 85,00 em compras no mercado.']
};
const choices = document.querySelectorAll('[data-case]');

for (const button of choices) {
  button.addEventListener('click', () => {
    for (const option of choices) {
      option.setAttribute('aria-pressed', String(option === button));
    }
    const sample = samples[button.dataset.case];
    ['prompt', 'answer', 'detail'].forEach((id, index) => {
      document.getElementById(id).textContent = sample[index];
    });
    if (window.matchMedia('(max-width: 880px)').matches) {
      document.querySelector('.conversation').scrollIntoView({ block: 'nearest' });
    }
  });
}

// Mantém o destino dos links de cadastro já compartilhados.
function handleRegistrationLink() {
  if (['#cadastro', '#assinatura'].includes(location.hash) && document.querySelector('#hero-title')) {
    location.replace(document.querySelector('a[href$="/#cadastro"]').href);
  }
}
handleRegistrationLink();
window.addEventListener('hashchange', handleRegistrationLink);
