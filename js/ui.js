window.CM = window.CM || {};

CM.ui = {
  app:document.getElementById('app'),
  screen(html){ this.app.innerHTML=html; window.scrollTo(0,0); },
  toast(message){ const el=document.getElementById('toast'); el.textContent=message; el.classList.add('show'); clearTimeout(this.toastTimer); this.toastTimer=setTimeout(()=>el.classList.remove('show'),2200); },
  modal(title,body,actions=''){ document.body.insertAdjacentHTML('beforeend',`<div class="modal-backdrop"><div class="panel modal"><h2>${title}</h2>${body}<div class="modal-actions">${actions}</div></div></div>`); },
  closeModal(){ const modal=document.querySelector('.modal-backdrop'); if(modal) modal.remove(); },
  topbar(title=''){ return `<header class="topbar"><button class="icon-btn" data-action="main-menu" title="Menú principal">⌂</button><div class="brand">CHECKMATE</div><div>${title}</div></header>`; }
};
