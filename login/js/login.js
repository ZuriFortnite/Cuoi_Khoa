var TITLES = {
  login:  ['Welcome back!!',    'log in to your account'],
  signup: ['Join tweeter 🐤',   'create a free account'],
};

function showTab(t) {
  document.querySelectorAll('.tab').forEach(function(b){ b.classList.remove('active'); });
  document.querySelectorAll('.form-wrap').forEach(function(w){ w.classList.remove('active'); });
  document.querySelector('.tab[onclick*="' + t + '"]').classList.add('active');
  document.getElementById('form-' + t).classList.add('active');
  document.getElementById('card-title').textContent = TITLES[t][0];
  document.getElementById('card-sub').textContent   = TITLES[t][1];
}

function doLogin() {
  var u   = document.getElementById('login-user').value.trim().toLowerCase();
  var p   = document.getElementById('login-pass').value;
  var err = document.getElementById('login-err');
  var users = JSON.parse(localStorage.getItem('tweeter_users') || '{}');
  hide(err);
  if (!users[u])            { show(err, 'no account with that username'); return; }
  if (users[u].password !== p) { show(err, 'wrong password :(');          return; }
  localStorage.setItem('tweeter_session', u);
  window.location.href = '../tweeter.html';
}

function doSignup() {
  var name = document.getElementById('signup-name').value.trim();
  var u    = document.getElementById('signup-user').value.trim().toLowerCase().replace(/[^a-z0-9_]/g,'');
  var p    = document.getElementById('signup-pass').value;
  var p2   = document.getElementById('signup-pass2').value;
  var err  = document.getElementById('signup-err');
  var ok   = document.getElementById('signup-ok');
  hide(err); hide(ok);
  if (!name || !u || !p)   { show(err, 'fill everything in!!');   return; }
  if (p !== p2)             { show(err, "passwords don't match");  return; }
  var users = JSON.parse(localStorage.getItem('tweeter_users') || '{}');
  if (users[u])             { show(err, 'username taken :(');      return; }
  var colors = ['#e8503a','#db2777','#059669','#8b5cf6','#d97706','#3a7be8','#0891b2','#65a30d'];
  users[u] = {
    displayName: name,
    handle:      '@' + u,
    password:    p,
    color:       colors[Object.keys(users).length % colors.length]
  };
  localStorage.setItem('tweeter_users', JSON.stringify(users));
  show(ok, 'account created!! logging you in...');
  setTimeout(function(){
    localStorage.setItem('tweeter_session', u);
    window.location.href = '../tweeter.html';
  }, 900);
}

function show(el, msg){ if (msg) el.textContent = msg; el.style.display = 'block'; }
function hide(el)     { el.style.display = 'none'; }

document.addEventListener('keydown', function(e){
  if (e.key !== 'Enter') return;
  var active = document.querySelector('.form-wrap.active');
  if (!active) return;
  if (active.id === 'form-login')  doLogin();
  if (active.id === 'form-signup') doSignup();
});
