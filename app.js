
function getUsers(){
  try{ return JSON.parse(localStorage.getItem('users_db')||'[]'); }catch(_){ return []; }
}
function setUsers(arr){ localStorage.setItem('users_db', JSON.stringify(arr)); }
function findUserByLogin(login){
  const users = getUsers();
  const key = (login||'').toLowerCase();
  return users.find(u => (u.username||'').toLowerCase()===key || (u.email||'').toLowerCase()===key);
}

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("authForm");
  const msg = document.getElementById("msg");
  const card = document.getElementById("card");

  // register inputs
  const regUsername = document.getElementById('regUsername');
  const regEmail = document.getElementById('regEmail');
  const regPassword = document.getElementById('regPassword');
  const regPassword2 = document.getElementById('regPassword2');
  // login inputs
  const username = document.getElementById('username');
  const password = document.getElementById('password');
  const capsMsg = document.getElementById('capsMsg');
  const loginBtn = document.getElementById('loginBtn');
  const showPwd = document.getElementById('showPwd');
  const rememberMe = document.getElementById('rememberMe');

  // view tabs
  const tabRegister = document.getElementById('tabRegister');
  const tabLogin = document.getElementById('tabLogin');
  const registerView = document.getElementById('registerView');
  const loginView = document.getElementById('loginView');

  // tabs behavior
  function setTab(which){
    if (which==='register'){
      tabRegister.classList.add('active'); tabLogin.classList.remove('active');
      registerView.classList.remove('d-none'); loginView.classList.add('d-none');
      msg.textContent = '';
    } else {
      tabLogin.classList.add('active'); tabRegister.classList.remove('active');
      loginView.classList.remove('d-none'); registerView.classList.add('d-none');
      msg.textContent = '';
    }
  }
  tabRegister?.addEventListener('click', ()=> setTab('register'));
  tabLogin?.addEventListener('click', ()=> setTab('login'));

  // 'Beni hatırla' - kullanıcı adını doldur (login görünümünde)
  const savedUser = localStorage.getItem("rememberUser");
  if (savedUser && username){ username.value = savedUser; rememberMe.checked = true; }

  // Şifreyi göster/gizle (login)
  showPwd?.addEventListener("change", () => {
    if (password) password.type = showPwd.checked ? "text" : "password";
  });

  // Caps Lock uyarısı
  const capsCheck = (e) => {
    const on = e.getModifierState && e.getModifierState("CapsLock");
    capsMsg.style.display = on ? "block" : "none";
  };
  password?.addEventListener("keydown", capsCheck);
  password?.addEventListener("keyup", capsCheck);

  // Kayıt / Giriş (API üzerinden)
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    msg.textContent = "";

    // Kayıt ekranı aktifse
    if (!registerView.classList.contains('d-none')){
      const u = (regUsername?.value||'').trim();
      const em = (regEmail?.value||'').trim();
      const p1 = regPassword?.value||'';
      if (!u || !em || !p1){ msg.textContent = 'Lütfen tüm alanları doldurun.'; return; }
      if (p1.length < 4){ msg.textContent = 'Şifre en az 4 karakter olmalı.'; return; }
      if (findUserByLogin(u) || findUserByLogin(em)){ msg.textContent = 'Bu kullanıcı adı/e-posta zaten kayıtlı.'; return; }
      fetch('http://127.0.0.1:5000/api/register', {
        method:'POST', headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({ username:u, email:em, password:p1 })
      }).then(r=>r.json()).then(resp=>{
        if (!resp.ok) throw new Error(resp.error||'Kayıt başarısız');
        msg.classList.remove('text-danger'); msg.classList.add('text-success');
        msg.textContent = 'Kayıt tamamlandı. Şimdi giriş yapabilirsiniz.';
        setTab('login');
      }).catch(err=>{
        msg.classList.remove('text-success'); msg.classList.add('text-danger');
        msg.textContent = err.message;
      });
      return;
    }

    // Giriş ekranı
    const u = (username?.value||'').trim();
    const p = password?.value||'';
    // "Beni hatırla"
    if (rememberMe?.checked) localStorage.setItem("rememberUser", u); else localStorage.removeItem("rememberUser");
    fetch('http://127.0.0.1:5000/api/login', {
      method:'POST', headers:{ 'Content-Type':'application/json' },
      body: JSON.stringify({ login:u, password:p })
    }).then(r=>r.json()).then(resp=>{
      if (!resp.ok) throw new Error(resp.error||'Giriş başarısız');
      sessionStorage.setItem("auth", "true");
      if (loginBtn){ loginBtn.disabled = true; loginBtn.textContent = "Giriş yapılıyor..."; }
      window.location.assign("home.html");
    }).catch(err=>{
      msg.classList.remove('text-success'); msg.classList.add('text-danger');
      msg.textContent = err.message;
      card.classList.remove("shake");
      void card.offsetWidth; // reflow
      card.classList.add("shake");
    });
  });
});

