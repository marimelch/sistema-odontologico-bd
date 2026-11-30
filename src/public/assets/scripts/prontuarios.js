const firebaseConfig = {
  apiKey: "BJqubBC0IG2iOgYwdRRI2fEl4SXIx_GA7sP9WQttv_HHgTu6nR6p2bk5_T7WRArNVuN4_Ei_u7lMLvkflunCwTo",
  authDomain: "sistema-odontologico-2c3a7.firebaseapp.com",
  projectId: "sistema-odontologico-2c3a7",
  storageBucket: "sistema-odontologico-2c3a7.appspot.com",
  messagingSenderId: "253767447437",
  appId: "1:253767447437:web:6c784184e2aee4121703c4",
  measurementId: "14943401212"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

const DB = 'oc_pront_v2';

// 🚀 CORREÇÃO: Inicialização da variável de cache que faltava
let cachePacientes = [];

function dbGet() { try { return JSON.parse(localStorage.getItem(DB) || '[]') } catch { return [] } }
function dbSave(d) { localStorage.setItem(DB, JSON.stringify(d)) }
function dbOne(id) { return cachePacientes.find(p => p.id === id) || null }

async function dbUpsert(p) {
  try {
    // O merge: true impede a duplicação no Firebase se o p.id for o mesmo
    await db.collection(DB).doc(p.id).set(p, { merge: true });
    
    const idx = cachePacientes.findIndex(x => x.id === p.id);
    if (idx >= 0) {
      cachePacientes[idx] = p;
    } else {
      cachePacientes.push(p);
    }
    
    dbSave(cachePacientes);
  } catch (error) {
    console.error("Erro ao salvar no Firebase:", error);
    toast("Erro ao salvar no banco de dados.");
  }
}

async function dbDel(id) {
  try {
    await db.collection(DB).doc(id).delete();
    cachePacientes = cachePacientes.filter(p => p.id !== id);
    dbSave(cachePacientes);
    renderList();
  } catch (error) {
    console.error("Erro ao excluir do Firebase:", error);
  }
}

function genId() { return 'PAC' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substr(2, 3).toUpperCase() }

function blank(nome, ex = {}) {
  return {
    id: genId(),
    ident: { nome: nome || '', rg: '', cpf: ex.cpf || '', dataNasc: ex.dataNasc || '', ec: '', sexo: ex.sexo || '', end: '', tel: ex.tel || '', resp: { nome: '', parent: '', cpf: '', tel: '' } },
    anam: { qp: '', hs: '', dp: '', al: '', med: '', cir: '', ho: '' },
    exam: { extra: '', intra: '', odonto: {} },
    comp: { rx: '', tomo: '', foto: '', mod: '', obs: '' },
    plano: [], evol: [], tcle: [], presc: [],
    createdAt: new Date().toISOString()
  }
}

// 🚀 CORREÇÃO: Busca os registros online do Firestore e remove registros que tenham o mesmo ID ou CPF repetido
async function loadFirebasePatients() {
  try {
    const snapshot = await db.collection(DB).get();
    const pacientes = [];
    
    snapshot.forEach(doc => {
      const dados = doc.data();
      // Validação estrita: Não aceita o mesmo ID nem o mesmo CPF duplicado na memória
      const jaExiste = pacientes.some(p => 
        p.id === dados.id || 
        (dados.ident.cpf && p.ident.cpf === dados.ident.cpf)
      );

      if (!jaExiste) {
        pacientes.push(dados);
      }
    });
    
    cachePacientes = pacientes;
    dbSave(pacientes); // Atualiza o localStorage limpando as duplicatas locais
    return pacientes;
  } catch (error) {
    console.error("Erro ao carregar dados do Firebase:", error);
    return dbGet(); 
  }
}

let CUR_ID = null, CUR_TAB = 'ident', CUR_TOOTH = null, EDIT = false, SB_OPEN = true, AZ = null, SQ = '';

// 🚀 CORREÇÃO: Ciclo de vida único, unificado e corrigido de forma assíncrona
window.onload = async function () {
  try {
    // 1. Aguarda carregar dados online do Firebase primeiro
    await loadFirebasePatients();
  } catch (error) {
    console.error("Erro na inicialização dos dados:", error);
  }
  
  // 2. Alimenta o cache com o que estiver no LocalStorage (online ou fallback)
  cachePacientes = dbGet();
  
  // 3. Executa os dados de teste somente se o banco continuar totalmente vazio
  if (cachePacientes.length === 0) {
    if (typeof seedTest === 'function') seedTest();
    cachePacientes = dbGet(); 
  }
  
  // 4. Constrói a barra de busca A-Z
  buildAZ();
  
  // 5. Verifica se há um ID na URL para abrir direto ou renderiza a lista completa
  const pid = new URLSearchParams(window.location.search).get('id');
  if (pid && dbOne(pid)) { 
    openPat(pid, false); 
  } else { 
    renderList(); 
  }
  
  // 6. Listener para fechar o menu do odontograma
  document.addEventListener('click', e => {
    const m = document.getElementById('toothMenu');
    if (m && !m.contains(e.target) && !e.target.classList.contains('tooth-box')) {
      m.style.display = 'none';
    }
  });
};

window.onpopstate = function (e) {
  if (e.state && e.state.pid && dbOne(e.state.pid)) { openPat(e.state.pid, false) }
  else { goBack(false) }
};

function toggleSidebar() { SB_OPEN = !SB_OPEN; document.getElementById('sidebar').classList.toggle('closed', !SB_OPEN) }

function buildAZ() {
  const r = document.getElementById('azRow');
  if (!r) return;
  r.innerHTML = '';
  const allBtn = document.createElement('button');
  allBtn.className = 'az-btn all on'; allBtn.textContent = 'Todos'; allBtn.onclick = () => setAZ(null, allBtn);
  r.appendChild(allBtn);
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(l => {
    const b = document.createElement('button');
    b.className = 'az-btn'; b.id = 'az' + l; b.textContent = l;
    b.onclick = () => setAZ(l, b); r.appendChild(b);
  });
}
function setAZ(l, btn) {
  AZ = l; document.querySelectorAll('.az-btn').forEach(b => b.classList.remove('on'));
  btn.classList.add('on'); renderList();
  if (l) { const s = document.getElementById('sec-' + l); if (s) setTimeout(() => s.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80) }
}
function onSearch() { SQ = document.getElementById('searchInp').value.toLowerCase(); renderList() }

// 🚀 CORREÇÃO: Modificado para renderizar usando o cachePacientes de forma limpa
function renderList() {
  const el = document.getElementById('patientList');
  if (!el) return;

  // Alterado dbGet() para cachePacientes para respeitar a filtragem anti-duplicação
  const all = [...cachePacientes].sort((a, b) => a.ident.nome.localeCompare(b.ident.nome, 'pt-BR'));
  
  const fil = all.filter(p => {
    const n = p.ident.nome || ''; const L = n.charAt(0).toUpperCase();
    return (!AZ || L === AZ) && (!SQ || n.toLowerCase().includes(SQ));
  });
  
  const grp = {};
  fil.forEach(p => { const L = (p.ident.nome || '').charAt(0).toUpperCase() || '#'; if (!grp[L]) grp[L] = []; grp[L].push(p) });
  el.innerHTML = '';
  if (!fil.length) {
    el.innerHTML = `<div class="empty-state"><svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg><p>Nenhum paciente encontrado.</p></div>`; return;
  }
  Object.keys(grp).sort().forEach(L => {
    const sec = document.createElement('div'); sec.className = 'letter-sec'; sec.id = 'sec-' + L;
    sec.innerHTML = `<div class="letter-head"><div class="letter-char">${L}</div><div class="letter-line"></div></div><div class="p-grid" id="g-${L}"></div>`;
    el.appendChild(sec);
    const grid = sec.querySelector('.p-grid');
    grp[L].forEach(p => {
      const c = document.createElement('div'); c.className = 'p-card';
      const age = p.ident.dataNasc ? calcAge(p.ident.dataNasc) + ' anos' : '—';
      c.innerHTML = `
        <div class="p-avatar">${ini(p.ident.nome)}</div>
        <div class="p-info">
          <h3>${esc(p.ident.nome)}</h3>
          <p>${age}${p.ident.sexo ? ' &middot; ' + esc(p.ident.sexo) : ''}${p.ident.tel ? '<br>' + esc(p.ident.tel) : ''}</p>
        </div>
        <svg class="p-chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9,18 15,12 9,6"/></svg>`;
      c.onclick = () => openPat(p.id); grid.appendChild(c);
    });
  });
}

function openPat(id, push = true) {
  const p = dbOne(id); if (!p) return;
  CUR_ID = id; EDIT = false;
  if (push) history.pushState({ pid: id }, '', '?id=' + id);
  document.getElementById('listView').classList.add('off');
  document.getElementById('detailView').classList.add('on');
  document.getElementById('pageTitle').textContent = 'Prontuário';
  const btnNew = document.getElementById('btnNew');
  if (btnNew) btnNew.style.display = 'none';
  renderHero(p);
  setTab('ident', true); renderTab('ident');
}

function goBack(push = true) {
  CUR_ID = null; EDIT = false;
  if (push) history.pushState({}, '', window.location.pathname);
  document.getElementById('listView').classList.remove('off');
  document.getElementById('detailView').classList.remove('on');
  document.getElementById('pageTitle').textContent = 'Prontuários';
  const btnNew = document.getElementById('btnNew');
  if (btnNew) btnNew.style.display = '';
  renderList();
}

function renderHero(p) {
  const age = p.ident.dataNasc ? calcAge(p.ident.dataNasc) + ' anos · ' : '';
  document.getElementById('dHero').innerHTML = `
    <div class="d-avatar">${ini(p.ident.nome)}</div>
    <div class="d-meta">
      <div class="d-name">${esc(p.ident.nome)}</div>
      <div class="d-sub">${age}${esc(p.ident.sexo || '')}${p.ident.tel ? ' &middot; ' + esc(p.ident.tel) : ''}</div>
      <div class="d-sub" style="margin-top:4px;font-size:11.5px;opacity:.6">Prontuário criado em ${fmtDate(p.createdAt)}</div>
    </div>
    <div class="d-acts">
      ${EDIT
      ? `<button class="hero-btn save" onclick="saveCurTab()">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17,21 17,13 7,13 7,21"/><polyline points="7,3 7,8 15,8"/></svg>
            Salvar
           </button>
           <button class="hero-btn" onclick="cancelEdit()">Cancelar</button>`
      : `<button class="hero-btn edit-on" onclick="enableEdit()">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            Editar
           </button>`
    }
      <button class="hero-btn" onclick="printPront()">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6,9 6,2 18,2 18,9"/><path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
        Imprimir
      </button>
      <button class="hero-btn red" onclick="askDelete()">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3,6 5,6 21,6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
        Excluir
      </button>
      <button class="hero-btn" onclick="goBack()">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15,18 9,12 15,6"/></svg>
        Voltar
      </button>
    </div>`;
}

function switchTab(name, btn) { EDIT = false; setTab(name, true); renderTab(name) }
function setTab(name, updateDOM = false) {
  CUR_TAB = name;
  if (updateDOM) {
    document.querySelectorAll('.pt-tab').forEach(t => t.classList.remove('active'));
    const b = document.querySelector(`[data-tab="${name}"]`); if (b) b.classList.add('active');
    document.querySelectorAll('.tab-pane').forEach(t => t.classList.remove('on'));
    const p = document.getElementById('tab-' + name); if (p) p.classList.add('on');
  }
}
function renderTab(name) {
  const p = dbOne(CUR_ID); if (!p) return;
  const fn = { ident: tabIdent, anam: tabAnam, exam: tabExam, comp: tabComp, plano: tabPlano, evol: tabEvol, tcle: tabTCLE, presc: tabPresc };
  if (fn[name]) fn[name](p);
}

function enableEdit() { EDIT = true; renderHero(dbOne(CUR_ID)); renderTab(CUR_TAB) }
function cancelEdit() { EDIT = false; renderHero(dbOne(CUR_ID)); renderTab(CUR_TAB) }
function saveCurTab() {
  const p = dbOne(CUR_ID);
  const fn = { ident: saveIdent, anam: saveAnam, exam: saveExam, comp: saveComp };
  if (fn[CUR_TAB]) fn[CUR_TAB](p);
  else dbUpsert(p);
  EDIT = false; renderHero(dbOne(CUR_ID)); renderTab(CUR_TAB);
  toast('Prontuário salvo com sucesso!');
}

function tabIdent(p) {
  const d = p.ident || {};
  const el = document.getElementById('tab-ident');
  if (!EDIT) {
    el.innerHTML = `
    <div class="fsect">
      <div class="fsect-title">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>
        Dados Pessoais
      </div>
      <div class="vgrid">
        ${vf('Nome Completo', d.nome, 'fw')}
        ${vf('CPF', d.cpf)} ${vf('RG', d.rg)}
        ${vf('Data de Nascimento', d.dataNasc ? fmtDateBR(d.dataNasc) : '')} ${vf('Estado Civil', d.ec)}
        ${vf('Sexo', d.sexo)} ${vf('Telefone', d.tel)}
        ${vf('Endereço', d.end, 'fw')}
      </div>
    </div>
    ${d.resp && d.resp.nome ? `<div class="fsect">
      <div class="fsect-title">Responsável Legal</div>
      <div class="vgrid">
        ${vf('Nome', d.resp.nome, 'fw')} ${vf('Parentesco', d.resp.parent)}
        ${vf('CPF', d.resp.cpf)} ${vf('Telefone', d.resp.tel)}
      </div>
    </div>`: ''}`;
  } else {
    el.innerHTML = `
    <div class="fsect">
      <div class="fsect-title">Dados Pessoais</div>
      <div class="fgrid">
        <div class="fg fw"><label>Nome Completo</label><input id="i-nome" value="${esc(d.nome)}" placeholder="Nome completo"></div>
        <div class="fg"><label>CPF</label><input id="i-cpf" value="${esc(d.cpf)}" placeholder="000.000.000-00"></div>
        <div class="fg"><label>RG</label><input id="i-rg" value="${esc(d.rg)}" placeholder="00.000.000-0"></div>
        <div class="fg"><label>Data de Nascimento</label><input type="date" id="i-nasc" value="${d.dataNasc || ''}"></div>
        <div class="fg"><label>Estado Civil</label>
          <select id="i-ec">${['', 'Solteiro(a)', 'Casado(a)', 'Divorciado(a)', 'Viúvo(a)', 'União Estável'].map(v => `<option value="${v}" ${d.ec === v ? 'selected' : ''}>${v || 'Selecionar'}</option>`).join('')}</select>
        </div>
        <div class="fg"><label>Sexo</label>
          <select id="i-sx">${['', 'Masculino', 'Feminino', 'Outro'].map(v => `<option value="${v}" ${d.sexo === v ? 'selected' : ''}>${v || 'Selecionar'}</option>`).join('')}</select>
        </div>
        <div class="fg"><label>Telefone</label><input id="i-tel" value="${esc(d.tel)}" placeholder="(00) 00000-0000"></div>
        <div class="fg fw"><label>Endereço</label><input id="i-end" value="${esc(d.end)}" placeholder="Rua, número, bairro, cidade - UF"></div>
      </div>
    </div>
    <div class="fsect">
      <div class="fsect-title">Responsável Legal <span style="font-weight:400;font-size:12px;color:var(--gray-400);margin-left:8px">Preencher apenas se menor de idade</span></div>
      <div class="fgrid">
        <div class="fg fw"><label>Nome do Responsável</label><input id="i-rn" value="${esc(d.resp?.nome || '')}" placeholder="Nome completo"></div>
        <div class="fg"><label>Parentesco</label><input id="i-rp" value="${esc(d.resp?.parent || '')}" placeholder="Mãe, Pai, Tutor..."></div>
        <div class="fg"><label>CPF do Responsável</label><input id="i-rc" value="${esc(d.resp?.cpf || '')}" placeholder="000.000.000-00"></div>
        <div class="fg"><label>Telefone do Responsável</label><input id="i-rt" value="${esc(d.resp?.tel || '')}" placeholder="(00) 00000-0000"></div>
      </div>
    </div>`;
  }
}
function saveIdent(p) {
  p.ident = { ...p.ident, nome: $v('i-nome'), cpf: $v('i-cpf'), rg: $v('i-rg'), dataNasc: $v('i-nasc'), ec: $v('i-ec'), sexo: $v('i-sx'), tel: $v('i-tel'), end: $v('i-end'), resp: { nome: $v('i-rn'), parent: $v('i-rp'), cpf: $v('i-rc'), tel: $v('i-rt') } };
  dbUpsert(p);
}

function tabAnam(p) {
  const a = p.anam || {};
  const el = document.getElementById('tab-anam');

  const fields = [
    ['Queixa Principal', a.qp || a.queixaPrincipal || '', 'a-qp'],
    ['Histórico de Saúde Geral', a.hs || a.historicoSaude || '', 'a-hs'],
    ['Doenças Prévias', a.dp || a.doencasPrevias || '', 'a-dp'],
    ['Alergias', a.al || a.alergias || '', 'a-al'],
    ['Uso de Medicamentos', a.med || a.medicamentos || '', 'a-med'],
    ['Cirurgias Anteriores', a.cir || a.cirurgias || '', 'a-cir'],
    ['Histórico Odontológico', a.ho || a.historicoOdonto || '', 'a-ho']
  ];

  if (!EDIT) {
    el.innerHTML = `<div class="fsect"><div class="fsect-title">Anamnese Completa</div>
      <div class="vgrid g1">${fields.map(([l, val]) => vf(l, val)).join('')}</div></div>`;
  } else {
    el.innerHTML = `<div class="fsect"><div class="fsect-title">Anamnese Completa</div>
      <div class="fgrid g1">${fields.map(([l, val, id]) => `<div class="fg"><label>${l}</label><textarea id="${id}" rows="3" placeholder="...">${esc(val)}</textarea></div>`).join('')}</div></div>`;
  }
}
function saveAnam(p) {
  p.anam = { qp: $v('a-qp'), hs: $v('a-hs'), dp: $v('a-dp'), al: $v('a-al'), med: $v('a-med'), cir: $v('a-cir'), ho: $v('a-ho') };
  dbUpsert(p);
}

function tabExam(p) {
  const e = p.exam || { extra: '', intra: '', odonto: {} };
  if (!e.odonto) e.odonto = {};

  const el = document.getElementById('tab-exam');
  el.innerHTML = `
  <div class="fsect">
    <div class="fsect-title">Avaliação Extraoral</div>
    ${!EDIT ? vf('Observações', e.extra) : `<div class="fg"><textarea id="ec-ex" rows="4" placeholder="Linfonodos, ATM, assimetrias faciais...">${esc(e.extra)}</textarea></div>`}
  </div>
  <div class="fsect">
    <div class="fsect-title">Avaliação Intraoral</div>
    ${!EDIT ? vf('Observações', e.intra) : `<div class="fg"><textarea id="ec-in" rows="4" placeholder="Mucosas, língua, palato, gengiva...">${esc(e.intra)}</textarea></div>`}
  </div>
  <div class="fsect">
    <div class="fsect-title">Odontograma</div>
    <p style="font-size:12px;color:var(--gray-400);margin-bottom:12px">Clique em qualquer dente para registrar seu estado.</p>
    ${buildOdonto(e.odonto)}
  </div>`;
}
function buildOdonto(map) {
  const t = (n, top) => {
    const st = map[n] || 'healthy';
    return `<div class="tooth"><div class="tooth-n">${top ? '' : n}</div><div class="tooth-box ${st}" onclick="openToothMenu(event,${n})" title="Dente ${n}"></div><div class="tooth-n">${top ? n : ''}</div></div>`;
  };
  const uR = [18, 17, 16, 15, 14, 13, 12, 11], uL = [21, 22, 23, 24, 25, 26, 27, 28];
  const lR = [48, 47, 46, 45, 44, 43, 42, 41], lL = [31, 32, 33, 34, 35, 36, 37, 38];
  return `<div class="odonto-wrap">
    <div class="odonto-lbl">Superior</div>
    <div class="teeth-row">${uR.map(n => t(n, true)).join('')}<div class="odonto-mid"></div>${uL.map(n => t(n, true)).join('')}</div>
    <div style="text-align:center;font-size:9px;color:var(--gray-400);letter-spacing:2px;margin:6px 0">LINHA MÉDIA</div>
    <div class="teeth-row">${lR.map(n => t(n, false)).join('')}<div class="odonto-mid"></div>${lL.map(n => t(n, false)).join('')}</div>
    <div class="odonto-lbl" style="margin-top:6px">Inferior</div>
    <div class="odonto-legend">
      <div class="leg-i"><div class="leg-d" style="background:#E5F7EC;border-color:#BEEACF"></div>Sadio</div>
      <div class="leg-i"><div class="leg-d" style="background:#FBF0BE;border-color:#EBD476"></div>Cárie</div>
      <div class="leg-i"><div class="leg-d" style="background:#BFE6E2;border-color:#8FCFC9"></div>Restaurado</div>
      <div class="leg-i"><div class="leg-d" style="background:#FFAD9A;border-color:#F58B73"></div>A Extrair</div>
      <div class="leg-i"><div class="leg-d" style="background:#9AC4FF;border-color:#8FB8F5"></div>Coroa/Prótese</div>
      <div class="leg-i"><div class="leg-d" style="background:#E5E5E5;border-color:#C2C2C2"></div>Ausente</div>
    </div>
  </div>`;
}
function openToothMenu(e, num) {
  e.stopPropagation(); CUR_TOOTH = num;
  const m = document.getElementById('toothMenu');
  if (!m) return;
  document.getElementById('toothMenuLbl').textContent = 'Dente ' + num;
  m.style.display = 'block';
  let x = e.clientX - 10, y = e.clientY - 10;
  if (x + 170 > window.innerWidth - 10) x = window.innerWidth - 175;
  if (y + 220 > window.innerHeight - 10) y = window.innerHeight - 225;
  m.style.left = x + 'px'; m.style.top = y + 'px';
}
function setTooth(st) {
  const p = dbOne(CUR_ID); if (!p) return;
  p.exam.odonto[CUR_TOOTH] = st; dbUpsert(p);
  const m = document.getElementById('toothMenu');
  if (m) m.style.display = 'none';
  renderTab('exam'); toast('Odontograma updated.');
}
function saveExam(p) { p.exam.extra = $v('ec-ex'); p.exam.intra = $v('ec-in'); dbUpsert(p) }

function tabComp(p) {
  const c = p.comp || {};
  const el = document.getElementById('tab-comp');
  const fields = [['Radiografias', 'rx', 'xc-r'], ['Tomografias (CBCT)', 'tomo', 'xc-t'], ['Fotografias', 'foto', 'xc-f'], ['Modelos de Estudo', 'mod', 'xc-m'], ['Observações', 'obs', 'xc-o']];
  if (!EDIT) {
    el.innerHTML = `<div class="fsect"><div class="fsect-title">Exames Complementares</div>
      <div class="vgrid g1">${fields.map(([l, k]) => vf(l, c[k])).join('')}</div></div>`;
  } else {
    el.innerHTML = `<div class="fsect"><div class="fsect-title">Exames Complementares</div>
      <div class="fgrid g1">${fields.map(([l, k, id]) => `<div class="fg"><label>${l}</label><textarea id="${id}" rows="2" placeholder="...">${esc(c[k])}</textarea></div>`).join('')}</div></div>`;
  }
}
function saveComp(p) { p.comp = { rx: $v('xc-r'), tomo: $v('xc-t'), foto: $v('xc-f'), mod: $v('xc-m'), obs: $v('xc-o') }; dbUpsert(p) }

const statusLbl = { pending: 'Pendente', done: 'Concluído', cancelled: 'Cancelado' };
function tabPlano(p) {
  const items = p.plano || [];
  document.getElementById('tab-plano').innerHTML = `
  <div class="fsect">
    <div class="fsect-title">Plano de Tratamento</div>
    <button class="add-btn" onclick="openModal('mPlan')">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
      Adicionar Procedimento
    </button>
    ${items.length ? items.map((it, i) => `
      <div class="plan-card">
        <div class="plan-num">${i + 1}</div>
        <div class="plan-body">
          <strong>${esc(it.proc)}<span class="badge ${it.status}">${statusLbl[it.status] || it.status}</span></strong>
          ${it.dentes ? `<p>Dentes: ${esc(it.dentes)}</p>` : ''}
          ${it.mat ? `<p>Materiais: ${esc(it.mat)}</p>` : ''}
          ${it.alt ? `<p>Alternativas: ${esc(it.alt)}</p>` : ''}
        </div>
        <button onclick="delPlan('${it.id}')" style="background:none;border:none;cursor:pointer;color:#C0392B;padding:4px;border-radius:6px;display:flex;align-items:center" title="Remover">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3,6 5,6 21,6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M9,6V4h6v2"/></svg>
        </button>
      </div>`).join('')
      : `<div class="empty-state"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14,2 14,8 20,8"/></svg><p>Nenhum procedimento no plano de tratamento.</p></div>`}
  </div>`;
}
function savePlan() {
  const proc = $v('pl-proc'); if (!proc) { toast('Informe o procedimento.'); return }
  const p = dbOne(CUR_ID); if (!p) return;
  p.plano.push({ id: 'pl' + Date.now(), proc, dentes: $v('pl-dentes'), mat: $v('pl-mat'), alt: $v('pl-alt'), status: $v('pl-status') });
  dbUpsert(p); closeModal('mPlan'); renderTab('plano');
  ['pl-proc', 'pl-dentes', 'pl-mat', 'pl-alt'].forEach(i => $s(i, ''));
  toast('Procedimento adicionado.');
}
function delPlan(id) { const p = dbOne(CUR_ID); if (!p) return; p.plano = p.plano.filter(x => x.id !== id); dbUpsert(p); renderTab('plano'); toast('Procedimento removido.') }

function tabEvol(p) {
  const entries = (p.evol || []).slice().sort((a, b) => b.data.localeCompare(a.data));
  document.getElementById('tab-evol').innerHTML = `
  <div class="fsect">
    <div class="fsect-title">Evolução do Tratamento</div>
    <button class="add-btn" onclick="openEvModal()">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
      Registrar Consulta
    </button>
    ${entries.length ? entries.map(ev => `
      <div class="entry-card">
        <div class="entry-top">
          <span class="entry-date">${fmtDateBR(ev.data)}${ev.hora ? ' &middot; ' + ev.hora : ''}</span>
          <button class="entry-del" onclick="delEvol('${ev.id}')" title="Remover">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3,6 5,6 21,6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M9,6V4h6v2"/></svg>
          </button>
        </div>
        ${ev.proc ? `<div class="entry-field"><b>Procedimentos:</b> ${esc(ev.proc)}</div>` : ''}
        ${ev.mat ? `<div class="entry-field"><b>Materiais:</b> ${esc(ev.mat)}</div>` : ''}
        ${ev.inter ? `<div class="entry-field" style="color:#C06000"><b>Intercorrências:</b> ${esc(ev.inter)}</div>` : ''}
        ${ev.orient ? `<div class="entry-field" style="color:#005DA6"><b>Orientações:</b> ${esc(ev.orient)}</div>` : ''}
      </div>`).join('')
      : `<div class="empty-state"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg><p>Nenhuma consulta registrada ainda.</p></div>`}
  </div>`;
}
function openEvModal() {
  const now = new Date();
  $s('ev-data', now.toISOString().split('T')[0]); $s('ev-hora', now.toTimeString().slice(0, 5));
  ['ev-proc', 'ev-mat', 'ev-inter', 'ev-orient'].forEach(i => $s(i, ''));
  openModal('mEv');
}
function saveEvolution() {
  const data = $v('ev-data'); if (!data) { toast('Informe a data.'); return }
  const p = dbOne(CUR_ID); if (!p) return;
  p.evol.push({ id: 'ev' + Date.now(), data, hora: $v('ev-hora'), proc: $v('ev-proc'), mat: $v('ev-mat'), inter: $v('ev-inter'), orient: $v('ev-orient') });
  dbUpsert(p); closeModal('mEv'); renderTab('evol'); toast('Consulta registrada.');
}
function delEvol(id) { const p = dbOne(CUR_ID); if (!p) return; p.evol = p.evol.filter(e => e.id !== id); dbUpsert(p); renderTab('evol'); toast('Registro removido.') }

function tabTCLE(p) {
  document.getElementById('tab-tcle').innerHTML = `
  <div class="fsect">
    <div class="fsect-title">Termo de Consentimento Livre e Esclarecido</div>
    <p style="font-size:13px;color:var(--gray-600);margin-bottom:18px;line-height:1.6">
      Adicione cópias digitalizadas do TCLE assinado pelo paciente, confirmando ciência dos riscos, benefícios e alternativas do tratamento proposto.
    </p>
    ${uploadZone('tcle')}
    <div class="files-list" id="fl-tcle">${renderFiles(p.tcle || [], 'tcle')}</div>
  </div>`;
  initUploadZone('tcle');
}

function tabPresc(p) {
  document.getElementById('tab-presc').innerHTML = `
  <div class="fsect">
    <div class="fsect-title">Prescrições e Atestados</div>
    <p style="font-size:13px;color:var(--gray-600);margin-bottom:18px;line-height:1.6">
      Adicione cópias de receitas médicas, atestados odontológicos, pedidos de exames e demais documentos emitidos.
    </p>
    ${uploadZone('presc')}
    <div class="files-list" id="fl-presc">${renderFiles(p.presc || [], 'presc')}</div>
  </div>`;
  initUploadZone('presc');
}

function uploadZone(key) {
  return `<div class="upload-zone" id="uz-${key}" onclick="document.getElementById('up-${key}').click()">
    <input type="file" id="up-${key}" multiple accept=".pdf,.jpg,.jpeg,.png" onchange="handleUpload(event,'${key}')">
    <div class="uz-icon">
      <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17,8 12,3 7,8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
    </div>
    <div class="uz-main">Arraste arquivos aqui</div>
    <div class="uz-sub">ou clique para selecionar do computador</div>
    <button class="uz-btn" onclick="event.stopPropagation();document.getElementById('up-${key}').click()">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
      Selecionar arquivo
    </button>
    <div style="margin-top:10px;font-size:11px;color:var(--gray-400)">PDF, JPG ou PNG</div>
  </div>`;
}
function initUploadZone(key) {
  const zone = document.getElementById('uz-' + key);
  if (!zone) return;
  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag') });
  zone.addEventListener('dragleave', () => zone.classList.remove('drag'));
  zone.addEventListener('drop', e => {
    e.preventDefault(); zone.classList.remove('drag');
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.match(/pdf|jpeg|jpg|png/i));
    if (files.length) uploadFiles(files, key);
  });
}
function handleUpload(ev, key) { uploadFiles(Array.from(ev.target.files), key); ev.target.value = '' }
function uploadFiles(files, key) {
  if (!files.length) return;
  const p = dbOne(CUR_ID); if (!p) return;
  let done = 0;
  files.forEach(f => {
    const r = new FileReader();
    r.onload = function (e) {
      p[key] = p[key] || [];
      p[key].push({ id: 'f' + Date.now() + Math.random().toString(36).substr(2, 3), name: f.name, type: f.type, size: f.size, dataUrl: e.target.result, date: new Date().toLocaleDateString('pt-BR') });
      done++;
      if (done === files.length) {
        dbUpsert(p);
        const listEl = document.getElementById('fl-' + key);
        if (listEl) listEl.innerHTML = renderFiles(p[key], key);
        toast(`${files.length} arquivo(s) adicionado(s).`);
      }
    };
    r.readAsDataURL(f);
  });
}
function renderFiles(files, key) {
  if (!files || !files.length) return `<div class="no-files">Nenhum arquivo adicionado.</div>`;
  const fmtSize = s => s > 1048576 ? `${(s / 1048576).toFixed(1)} MB` : s > 1024 ? `${(s / 1024).toFixed(0)} KB` : `${s} B`;
  return files.map(f => {
    const isPdf = f.type && f.type.includes('pdf');
    const icon = isPdf
      ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14,2 14,8 20,8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`
      : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21,15 16,10 5,21"/></svg>`;
    return `<div class="file-row">
      <div class="file-ico">${icon}</div>
      <div class="file-meta">
        <strong title="${esc(f.name)}">${esc(f.name)}</strong>
        <span>${f.date}${f.size ? ' &middot; ' + fmtSize(f.size) : ''}</span>
      </div>
      <div class="file-actions">
        <button class="fbtn" onclick="previewFile('${f.id}','${key}')">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          Visualizar
        </button>
        <button class="fbtn del" onclick="delFile('${f.id}','${key}')" title="Remover">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3,6 5,6 21,6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M9,6V4h6v2"/></svg>
        </button>
      </div>
    </div>`;
  }).join('');
}
function previewFile(fid, key) {
  const p = dbOne(CUR_ID); if (!p) return;
  const f = p[key] && p[key].find(x => x.id === fid);
  if (!f || !f.dataUrl) { toast('Arquivo não encontrado.'); return }
  document.getElementById('prevTitle').textContent = f.name;
  const body = document.getElementById('prevBody');
  if (f.type && f.type.includes('pdf')) {
    try {
      const b64 = f.dataUrl.split(',')[1];
      const bin = atob(b64); const ba = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++)ba[i] = bin.charCodeAt(i);
      const blob = new Blob([ba], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      body.innerHTML = `<iframe class="prev-iframe" src="${url}"></iframe>`;
    } catch { body.innerHTML = `<p style="padding:20px;color:var(--gray-600)">Não foi possível exibir este PDF. <a href="${f.dataUrl}" download="${f.name}" style="color:var(--rose)">Baixar arquivo</a></p>` }
  } else {
    body.innerHTML = `<img class="prev-img" src="${f.dataUrl}" alt="${esc(f.name)}">`;
  }
  openModal('mPrev');
}
function delFile(fid, key) {
  const p = dbOne(CUR_ID); if (!p) return;
  p[key] = p[key].filter(f => f.id !== fid);
  dbUpsert(p);
  const listEl = document.getElementById('fl-' + key);
  if (listEl) listEl.innerHTML = renderFiles(p[key], key);
  toast('Arquivo removido.');
}

function askDelete() {
  const p = dbOne(CUR_ID); if (!p) return;
  document.getElementById('delPatName').textContent = p.ident.nome;
  openModal('mDel');
}
function confirmDeleteExec() {
  const p = dbOne(CUR_ID); const nome = p ? p.ident.nome : 'paciente';
  dbDel(CUR_ID); closeModal('mDel'); goBack();
  toast(`Prontuário de ${nome} excluído.`);
}

function openNewPatient() { ['np-nome', 'np-cpf', 'np-tel'].forEach(i => $s(i, '')); $s('np-nasc', ''); $s('np-sx', ''); openModal('mNewPat') }
function createPatient() {
  const nome = $v('np-nome').trim(); if (!nome) { toast('Informe o nome do paciente.'); return }
  const p = blank(nome, { cpf: $v('np-cpf'), dataNasc: $v('np-nasc'), sexo: $v('np-sx'), tel: $v('np-tel') });
  dbUpsert(p); closeModal('mNewPat'); toast('Prontuário criado!'); openPat(p.id);
}

function printPront() {
  const panes = document.querySelectorAll('.tab-pane');
  const states = [];
  panes.forEach(t => { states.push(t.classList.contains('on')); t.classList.add('on') });
  window.print();
  panes.forEach((t, i) => { if (!states[i]) t.classList.remove('on') });
}

function doLogout(e) { e.preventDefault(); if (confirm('Deseja sair do sistema?')) window.location.href = 'index.html' }

function openModal(id) { const m = document.getElementById(id); if (m) m.classList.remove('off') }
function closeModal(id) { const m = document.getElementById(id); if (m) m.classList.add('off') }
function $v(id) { const e = document.getElementById(id); return e ? e.value : '' }
function $s(id, v) { const e = document.getElementById(id); if (e) e.value = v }
function esc(s) { if (!s) return ''; return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') }
function ini(n) { if (!n) return '?'; const p = n.trim().split(/\s+/); return p.length === 1 ? p[0][0].toUpperCase() : (p[0][0] + p[p.length - 1][0]).toUpperCase() }
function calcAge(d) { const t = new Date(), b = new Date(d); let a = t.getFullYear() - b.getFullYear(); const m = t.getMonth() - b.getMonth(); if (m < 0 || m === 0 && t.getDate() < b.getDate()) a--; return a }

function fmtDateBR(d) {
  if (!d) return '—';
  const parts = d.split('-');
  if (parts.length !== 3) return d;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}
function fmtDate(isoStr) {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  return d.toLocaleDateString('pt-BR');
}
function toast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('on');
  setTimeout(() => t.classList.remove('on'), 3000);
}
function vf(lbl, val, cls = '') {
  const displayValue = (val && String(val).trim() !== '') ? esc(val) : '<span style="opacity:0.3">—</span>';

  return `
    <div class="vfield ${cls}">
      <div class="vfield-lbl" style="font-size:11px; color:#666; text-transform:uppercase; margin-bottom:2px;">${lbl}</div>
      <div class="vfield-val" style="font-size:14px; color:#333; min-height:20px;">${displayValue}</div>
    </div>`;
}