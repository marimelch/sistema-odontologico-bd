function openModal(id){ document.getElementById(id).classList.remove('off') }
function closeModal(id){ document.getElementById(id).classList.add('off') }
function $v(id){ const e=document.getElementById(id); return e?e.value:'' }
function $s(id,v){ const e=document.getElementById(id); if(e) e.value=v }
function esc(s){ if(!s)return''; return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;') }
function initials(n){ if(!n)return'?'; const p=n.trim().split(/\s+/); return p.length===1?p[0][0].toUpperCase():(p[0][0]+p[p.length-1][0]).toUpperCase() }
function calcAge(dob){ const t=new Date(),b=new Date(dob); let a=t.getFullYear()-b.getFullYear(); const m=t.getMonth()-b.getMonth(); if(m<0||(m===0&&t.getDate()<b.getDate()))a--; return a }
function fmtDate(iso){ if(!iso)return''; return new Date(iso).toLocaleDateString('pt-BR') }
function fmtDateBR(s){ if(!s)return''; const[y,m,d]=s.split('-'); return`${d}/${m}/${y}` }
function doLogout(e){ e.preventDefault(); if(confirm('Deseja sair do sistema?')) window.location.href='index.html' }
function toast(msg){
  const t=document.getElementById('toast');
  t.textContent=msg; t.classList.add('on');
  clearTimeout(t._t); t._t=setTimeout(()=>t.classList.remove('on'),2800);
}

 