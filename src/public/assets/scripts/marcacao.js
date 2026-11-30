// ─────────────────────────────────────────────────────────────────────────────
// marcacao.js — Agendamento com criação/reaproveitamento de prontuário
// ─────────────────────────────────────────────────────────────────────────────

function $v(id) { const e = document.getElementById(id); return e ? e.value : ''; }

let SB_OPEN   = true;
let CAL_MONTH = new Date().getMonth();
let CAL_YEAR  = new Date().getFullYear();
let SEL_DATE  = null;
let SEL_TIME  = null;
let CUR_TOOTH = null;
let ODONTO    = {};
let DEL_ID    = null;
let CUR_STEP  = 1;

// Prontuário que será vinculado ao agendamento (null = novo, objeto = existente)
let LINKED_PRONT = null;
let isFirstConsulta = true;

const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho',
               'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const SLOTS = ['07:00','07:30','08:00','08:30','09:00','09:30',
               '10:00','10:30','11:00','11:30','14:00','14:30',
               '15:00','15:30','16:00','16:30','17:00','17:30'];

// ─── Inicialização ────────────────────────────────────────────────────────────
window.onload = async function () {
  setFilterMonth();
  await switchView('list');
  initConsultaToggle();

  document.addEventListener('click', e => {
    const m = document.getElementById('toothMenu');
    if (m && !m.contains(e.target) && !e.target.classList.contains('tooth-box')) {
      m.style.display = 'none';
    }
    // fechar sugestões ao clicar fora
    const sug = document.getElementById('nameSuggestions');
    if (sug && !sug.contains(e.target) && e.target.id !== 'p-nome') {
      sug.style.display = 'none';
    }
  });
};

// ─── Sidebar ──────────────────────────────────────────────────────────────────
function toggleSidebar() {
  SB_OPEN = !SB_OPEN;
  document.getElementById('sidebar').classList.toggle('closed', !SB_OPEN);
}

// ─── Troca de view ────────────────────────────────────────────────────────────
async function switchView(v) {
  document.getElementById('listView').style.display = v === 'list' ? '' : 'none';
  document.getElementById('newView').style.display  = v === 'new'  ? '' : 'none';
  document.getElementById('pageTitle').textContent  = v === 'list' ? 'Agendar Consulta' : 'Novo Agendamento';

  if (v === 'new') {
    CUR_STEP = 1; SEL_DATE = null; SEL_TIME = null; ODONTO = {}; LINKED_PRONT = null;
    isFirstConsulta = true;
    resetForm();
    buildOdonto();
    goStep(1, true);
    await renderCalendar();
    setupNameAutocomplete();   // ← autocomplete de pacientes
    await setFirstConsulta(true);
  } else {
    await renderAgenda();
  }
}

// ─── Reset do formulário ──────────────────────────────────────────────────────
function resetForm() {
  ['p-nome','p-cpf','p-rg','p-tel','p-end','p-rn','p-rp','p-rc','p-rt',
   'a-qp','a-hs','a-dp','a-al','a-med','a-cir','a-ho',
   'ec-ex','ec-in','xc-r','xc-t','xc-f','xc-m','s-obs']
    .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  ['p-nasc','p-ec','p-sx','s-tipo']
    .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  const dur = document.getElementById('s-dur');
  if (dur) dur.value = '60';
  hideProntBanner();
}

// ─── Banner de prontuário vinculado ──────────────────────────────────────────
function showProntBanner(p) {
  let banner = document.getElementById('pront-banner');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'pront-banner';
    banner.style.cssText = `
      display:flex; align-items:center; gap:12px;
      background:var(--green-light,#ECFDF5); border:1.5px solid #6EE7B7;
      border-radius:12px; padding:12px 16px; margin-bottom:16px;
      font-size:13px; font-weight:600; color:#065F46;
    `;
    const pane1 = document.getElementById('pane1');
    if (pane1) pane1.insertBefore(banner, pane1.firstChild);
  }
  banner.innerHTML = `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
      <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>
    </svg>
    Prontuário existente encontrado — os dados serão atualizados ao confirmar o agendamento.
    <button onclick="clearLinkedPront()" style="margin-left:auto;background:none;border:none;cursor:pointer;color:#065F46;font-weight:700;font-size:14px" title="Desvincular">✕</button>
  `;
  banner.style.display = 'flex';
}

function hideProntBanner() {
  const b = document.getElementById('pront-banner');
  if (b) b.style.display = 'none';
}

function clearLinkedPront() {
  LINKED_PRONT = null;
  hideProntBanner();
}
async function setFirstConsulta(value) {
  isFirstConsulta = value;
  const firstBtn = document.getElementById('firstConsultBtn');
  const followBtn = document.getElementById('followUpBtn');
  const notice = document.getElementById('consultTypeNotice');

  if (firstBtn && followBtn) {
    if (value) {
      firstBtn.classList.add('btn-primary');
      firstBtn.classList.remove('btn-outline');
      followBtn.classList.add('btn-outline');
      followBtn.classList.remove('btn-primary');
    } else {
      firstBtn.classList.add('btn-outline');
      firstBtn.classList.remove('btn-primary');
      followBtn.classList.add('btn-primary');
      followBtn.classList.remove('btn-outline');
    }
  }

  if (notice) {
    notice.textContent = value
      ? 'Primeira consulta: será criado um prontuário novo e vinculado ao agendamento.'
      : 'Consulta seguinte: será buscado prontuário existente pelo CPF para vincular.';
  }

  if (value) {
    clearLinkedPront();
  } else {
    await tryLinkExistingProntuario();
  }

  updateSummary();
}

async function initConsultaToggle() {
  await setFirstConsulta(true);
  const cpfInput = document.getElementById('p-cpf');
  if (cpfInput) {
    cpfInput.addEventListener('blur', async () => {
      if (!isFirstConsulta) {
        await tryLinkExistingProntuario();
      }
    });
  }
}

async function tryLinkExistingProntuario() {
  const cpf = $v('p-cpf').trim();
  const nome = $v('p-nome').trim();
  const notice = document.getElementById('consultTypeNotice');

  if (!cpf && !nome) {
    if (notice) notice.textContent = 'Informe CPF ou nome para buscar prontuário existente.';
    return;
  }

  if (cpf) {
    try {
      const pront = await findProntByCPF(cpf);
      if (pront && pront.id) {
        fillFromPront(pront);
        if (notice) notice.textContent = 'Prontuário encontrado e vinculado automaticamente.';
        return;
      }
    } catch (e) {
      console.warn('Erro ao buscar prontuário por CPF:', e);
    }
  }

  if (nome && nome.length >= 3) {
    try {
      const results = await searchProntByName(nome);
      if (results.length === 1) {
        fillFromPront(results[0]);
        if (notice) notice.textContent = 'Prontuário encontrado pelo nome e vinculado automaticamente.';
        return;
      }
    } catch (e) {
      console.warn('Erro ao buscar prontuário por nome:', e);
    }
  }

  clearLinkedPront();
  if (notice) {
    notice.textContent = 'Nenhum prontuário encontrado. Altere para Primeira Consulta para criar um prontuário novo.';
  }
}
// ─── Autocomplete de nome de paciente ────────────────────────────────────────
function setupNameAutocomplete() {
  const input = document.getElementById('p-nome');
  if (!input) return;

  // Cria lista de sugestões se não existir
  let sug = document.getElementById('nameSuggestions');
  if (!sug) {
    sug = document.createElement('div');
    sug.id = 'nameSuggestions';
    sug.style.cssText = `
      position:absolute; z-index:9999; background:#fff;
      border:1.5px solid var(--rose-border,#F9C0C0); border-radius:10px;
      box-shadow:0 8px 24px rgba(0,0,0,.12); overflow:hidden;
      max-height:240px; overflow-y:auto; display:none;
    `;
    input.parentElement.style.position = 'relative';
    input.parentElement.appendChild(sug);
  }

  let debounceTimer;
  input.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    const q = input.value.trim();
    if (q.length < 2) { sug.style.display = 'none'; return; }

    debounceTimer = setTimeout(async () => {
      const results = await searchProntByName(q);
      if (!results.length) { sug.style.display = 'none'; return; }

      sug.innerHTML = results.map(p => `
        <div class="sug-item" data-id="${p.id}" style="
          padding:10px 14px; cursor:pointer; border-bottom:1px solid #F5F5F5;
          display:flex; flex-direction:column; gap:2px;
        ">
          <strong style="font-size:13px;color:#3B2E3F">${esc(p.ident.nome)}</strong>
          <span style="font-size:11px;color:#777777">
            ${p.ident.cpf ? 'CPF: ' + p.ident.cpf : ''}
            ${p.ident.tel ? (p.ident.cpf ? ' · ' : '') + p.ident.tel : ''}
          </span>
        </div>
      `).join('');

      sug.querySelectorAll('.sug-item').forEach(item => {
        item.addEventListener('mouseenter', () => item.style.background = '#F1E9F5');
        item.addEventListener('mouseleave', () => item.style.background = '');
        item.addEventListener('click', () => {
          const pid = item.dataset.id;
          const found = results.find(r => r.id === pid);
          if (found) fillFromPront(found);
          sug.style.display = 'none';
        });
      });

      sug.style.display = 'block';
    }, 280);
  });
}

// ─── Preenche formulário com dados do prontuário existente ───────────────────
function fillFromPront(p) {
  LINKED_PRONT = p;
  const d = p.ident || {};
  const a = p.anam  || {};
  const ex = p.exam  || {};
  const c  = p.comp  || {};

  // Passo 1 — dados pessoais
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
  set('p-nome', d.nome);   set('p-cpf', d.cpf);   set('p-rg', d.rg);
  set('p-nasc', d.dataNasc); set('p-ec', d.ec);   set('p-sx', d.sexo);
  set('p-tel', d.tel);     set('p-end', d.end);
  set('p-rn', d.resp?.nome);   set('p-rp', d.resp?.parent);
  set('p-rc', d.resp?.cpf);    set('p-rt', d.resp?.tel);

  // Passo 2 — anamnese
  set('a-qp', a.qp || a.queixaPrincipal);
  set('a-hs', a.hs || a.historicoSaude);
  set('a-dp', a.dp || a.doencasPrevias);
  set('a-al', a.al || a.alergias);
  set('a-med', a.med || a.medicamentos);
  set('a-cir', a.cir || a.cirurgias);
  set('a-ho', a.ho || a.historicoOdonto);

  // Passo 3 — exame clínico
  set('ec-ex', ex.extra);  set('ec-in', ex.intra);
  ODONTO = { ...(ex.odonto || {}) };
  const container = document.getElementById('odonto-container');
  if (container) container.innerHTML = renderOdontogram(ODONTO);

  // Exames complementares
  set('xc-r', c.rx);   set('xc-t', c.tomo);
  set('xc-f', c.foto); set('xc-m', c.mod);

  showProntBanner(p);
  toast(`Prontuário de ${d.nome} carregado!`);
}

// ─── Steps ────────────────────────────────────────────────────────────────────
function goStep(n, init = false) {
  if (!init && n > CUR_STEP) {
    if (!validateStep(CUR_STEP)) return;
  }
  CUR_STEP = n;
  for (let i = 1; i <= 4; i++) {
    const pane = document.getElementById('pane' + i);
    if (pane) pane.style.display = (i === n) ? '' : 'none';
    const step = document.getElementById('step' + i);
    if (step) step.className = 'step-item' + (i < n ? ' done' : i === n ? ' active' : '');
    if (i < 4) {
      const line = document.getElementById('line' + i);
      if (line) line.className = 'step-line' + (i < n ? ' done' : '');
    }
  }
  if (n === 4) renderCalendar();
}

function validateStep(n) {
  if (n === 1) {
    if (!$v('p-nome').trim()) { toast('Informe o nome do paciente.'); return false; }
  }
  return true;
}

// ─── Calendário ───────────────────────────────────────────────────────────────
async function renderCalendar() {
  const el = document.getElementById('calDays');
  if (!el) return;

  document.getElementById('calTitle').textContent = `${MESES[CAL_MONTH]} ${CAL_YEAR}`;
  const firstDay    = new Date(CAL_YEAR, CAL_MONTH, 1).getDay();
  const daysInMonth = new Date(CAL_YEAR, CAL_MONTH + 1, 0).getDate();
  const todayStr    = fmtISO(new Date());
  const ym          = `${CAL_YEAR}-${pad(CAL_MONTH + 1)}`;

  let apptDates = new Set();
  try {
    const snap = await db.collection(COL_AGENDA)
      .where('data', '>=', ym + '-01')
      .where('data', '<=', ym + '-31').get();
    snap.forEach(d => {
      const a = d.data();
      if (a.status !== 'Cancelada') {
        apptDates.add(a.data);
      }
    });
  } catch (e) { console.warn('Erro ao carregar calendário:', e); }

  el.innerHTML = '';
  for (let i = 0; i < firstDay; i++) el.appendChild(document.createElement('div'));

  for (let d = 1; d <= daysInMonth; d++) {
    const btn     = document.createElement('button');
    const dow     = new Date(CAL_YEAR, CAL_MONTH, d).getDay();
    const dateStr = `${CAL_YEAR}-${pad(CAL_MONTH + 1)}-${pad(d)}`;

    btn.className   = 'day-btn';
    btn.textContent = d;

    if (dow === 0 || dow === 6) {
      btn.classList.add('weekend');
      btn.disabled = true;
    } else if (new Date(CAL_YEAR, CAL_MONTH, d) < new Date(new Date().setHours(0, 0, 0, 0))) {
      btn.disabled = true;
      btn.style.opacity = '.35';
    } else {
      if (dateStr === todayStr) btn.classList.add('today');
      if (apptDates.has(dateStr)) btn.classList.add('has-appt');
      if (SEL_DATE === dateStr) btn.classList.add('selected');
      btn.onclick = () => selectDate(dateStr);
    }
    el.appendChild(btn);
  }
}

function changeMonth(dir) {
  CAL_MONTH += dir;
  if (CAL_MONTH > 11) { CAL_MONTH = 0; CAL_YEAR++; }
  if (CAL_MONTH < 0)  { CAL_MONTH = 11; CAL_YEAR--; }
  renderCalendar();
}

async function selectDate(dateStr) {
  SEL_DATE = dateStr; SEL_TIME = null;
  await renderCalendar();

  const [y, m, d] = dateStr.split('-');
  const dow = new Date(dateStr).toLocaleDateString('pt-BR', { weekday: 'long' });
  document.getElementById('dateInfo').innerHTML = infoBox('success',
    `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
    `Data selecionada: <strong>${capitalizeFirst(dow)}, ${d}/${m}/${y}</strong>`
  );
  document.getElementById('timeSect').style.display  = '';
  document.getElementById('procSect').style.display  = '';
  document.getElementById('step4Btns').style.display = '';
  await renderSlots();
  updateSummary();
}

// ─── Time Slots ───────────────────────────────────────────────────────────────
async function renderSlots() {
  const grid = document.getElementById('slotsGrid');
  if (!grid) return;
  grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;font-size:12px;color:var(--gray-400);padding:8px">Verificando horários...</div>`;

  let ocupados = {};
  try {
    const snap = await db.collection(COL_AGENDA).where('data', '==', SEL_DATE).get();
    snap.forEach(doc => {
      const a = doc.data();
      if (a.status !== 'Cancelada') {
        ocupados[a.hora] = a.nome;
      }
    });
  } catch (e) { console.warn('Erro ao buscar slots:', e); }

  grid.innerHTML = '';
  SLOTS.forEach(h => {
    const btn = document.createElement('button');
    btn.className = 'slot-btn';
    if (ocupados[h]) {
      btn.classList.add('occupied');
      btn.innerHTML = `${h}<span class="slot-name">${esc(ocupados[h].split(' ')[0])}</span><span class="slot-badge">Reservado</span>`;
      btn.disabled  = true;
    } else {
      if (SEL_TIME === h) btn.classList.add('selected');
      btn.textContent = h;
      btn.onclick = async () => {
        SEL_TIME = h;
        document.getElementById('customTime').value = '';
        clearCustomError();
        await renderSlots();
        showTimeInfo(h);
        updateSummary();
      };
    }
    grid.appendChild(btn);
  });
}

async function selectCustomTime() {
  const input = document.getElementById('customTime');
  const val   = input.value;
  if (!val) { showCustomError('Informe um horário.'); return; }
  if (!SEL_DATE) { showCustomError('Selecione uma data primeiro.'); return; }

  try {
    const snap = await db.collection(COL_AGENDA)
      .where('data', '==', SEL_DATE).where('hora', '==', val).get();
    let conflict = null;
    snap.forEach(doc => {
      const a = doc.data();
      if (a.status !== 'Cancelada') {
        conflict = a;
      }
    });
    if (conflict) {
      showCustomError(`Horário ${val} já está ocupado por <strong>${esc(conflict.nome)}</strong>. Escolha outro horário.`);
      return;
    }
    SEL_TIME = val;
    clearCustomError();
    await renderSlots();
    showTimeInfo(val, true);
    updateSummary();
    toast(`Horário ${val} selecionado!`);
  } catch (e) {
    console.error('Erro ao validar horário:', e);
    showCustomError('Erro ao verificar disponibilidade. Tente novamente.');
  }
}

function showCustomError(msg) {
  const el = document.getElementById('customError');
  el.style.display = '';
  el.innerHTML = infoBox('error',
    `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
    msg
  );
}
function clearCustomError() { const el = document.getElementById('customError'); if (el) el.style.display = 'none'; }
function showTimeInfo(h, custom = false) {
  document.getElementById('timeInfo').innerHTML = infoBox('success',
    `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg>`,
    `Horário ${custom ? 'personalizado ' : ''}selecionado: <strong>${h}</strong>`
  );
}
function infoBox(type, icon, text) {
  const colors = { success: 'background:var(--green-light);border:1.5px solid #BEEACF', error: 'background:var(--red-light);border:1.5px solid #FFCBBE', warn: 'background:var(--amber-light);border:1.5px solid #EBD476' };
  const tc     = { success: 'color:var(--green)', error: 'color:var(--red)', warn: 'color:var(--amber)' };
  return `<div style="${colors[type]};border-radius:10px;padding:12px 16px;display:flex;align-items:center;gap:10px;margin-top:6px">
    <span style="${tc[type]};flex-shrink:0">${icon}</span>
    <span style="font-size:13px;font-weight:600;${tc[type]}">${text}</span>
  </div>`;
}

// ─── Resumo ───────────────────────────────────────────────────────────────────
function updateSummary() {
  const card = document.getElementById('summaryCard');
  const nome = $v('p-nome').trim() || '—';
  if (!SEL_DATE || !SEL_TIME) { card.classList.remove('on'); return; }
  card.classList.add('on');
  const [y, m, d] = SEL_DATE.split('-');
  const consultaTipoLabel = `<div class="summary-item"><div class="si-lbl">Tipo</div><div class="si-val">${isFirstConsulta ? 'Primeira Consulta' : 'Consulta Seguinte'}</div></div>`;
  const prontLabel = LINKED_PRONT
    ? `<div class="summary-item"><div class="si-lbl">Prontuário</div><div class="si-val" style="color:var(--green,#059669)">Existente · ${esc(LINKED_PRONT.id)}</div></div>`
    : `<div class="summary-item"><div class="si-lbl">Prontuário</div><div class="si-val">Novo</div></div>`;

  document.getElementById('summaryGrid').innerHTML = `
    <div class="summary-item"><div class="si-lbl">Paciente</div><div class="si-val">${esc(nome)}</div></div>
    <div class="summary-item"><div class="si-lbl">Data</div><div class="si-val">${d}/${m}/${y}</div></div>
    <div class="summary-item"><div class="si-lbl">Horário</div><div class="si-val">${SEL_TIME}</div></div>
    ${consultaTipoLabel}
    ${prontLabel}
  `;
}

// ─── Confirmar Agendamento (principal) ───────────────────────────────────────
async function confirmAgendamento() {
  const nome = $v('p-nome').trim();
  if (!nome)    { toast('Informe o nome do paciente.'); goStep(1); return; }
  if (!SEL_DATE) { toast('Selecione uma data.');   return; }
  if (!SEL_TIME) { toast('Selecione um horário.'); return; }

  // Verificar conflito final
  try {
    const snap = await db.collection(COL_AGENDA)
      .where('data', '==', SEL_DATE).where('hora', '==', SEL_TIME).get();
    let conflict = null;
    snap.forEach(doc => {
      const a = doc.data();
      if (a.status !== 'Cancelada') {
        conflict = a;
      }
    });
    if (conflict) {
      document.getElementById('timeInfo').innerHTML = infoBox('error',
        `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
        `Conflito! ${SEL_TIME} já está ocupado por <strong>${esc(conflict.nome)}</strong>. Selecione outro horário.`
      );
      await renderSlots();
      return;
    }
  } catch (e) {
    console.error('Erro na verificação final:', e);
    toast('Erro ao verificar disponibilidade.');
    return;
  }

  const cpf = $v('p-cpf').trim();
  if (isFirstConsulta) {
    if (cpf) {
      try {
        const pront = await findProntByCPF(cpf);
        if (pront && pront.id) {
          LINKED_PRONT = pront;
          isFirstConsulta = false;
          toast(`Paciente já cadastrado. Vinculando ao prontuário existente de ${pront.ident.nome}.`);
        }
      } catch (e) {
        console.warn('Erro ao verificar CPF existente:', e);
      }
    }
  } else {
    if (!LINKED_PRONT) {
      if (cpf) {
        const pront = await findProntByCPF(cpf);
        if (pront && pront.id) {
          fillFromPront(pront);
        }
      }
    }

    if (!LINKED_PRONT) {
      toast('Nenhum prontuário existente foi encontrado. Altere para Primeira Consulta ou corrija o CPF.');
      goStep(1);
      return;
    }
  }

  const btn = document.getElementById('confirmBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Salvando...'; }

  try {
    // ── 1. Montar / atualizar prontuário ────────────────────────────────────
    const pront = LINKED_PRONT
      ? { ...LINKED_PRONT }          // base = prontuário existente
      : blankPront(nome);            // base = prontuário novo

    // Atualiza campos de identificação (sempre)
    pront.ident = {
      nome,
      cpf:      $v('p-cpf'),
      rg:       $v('p-rg'),
      dataNasc: $v('p-nasc'),
      ec:       $v('p-ec'),
      sexo:     $v('p-sx'),
      tel:      $v('p-tel'),
      end:      $v('p-end'),
      resp: {
        nome:   $v('p-rn'),
        parent: $v('p-rp'),
        cpf:    $v('p-rc'),
        tel:    $v('p-rt'),
      }
    };

    // Atualiza anamnese (sobrescreve apenas se o campo tiver conteúdo)
    pront.anam = {
      qp:  $v('a-qp')  || pront.anam?.qp  || '',
      hs:  $v('a-hs')  || pront.anam?.hs  || '',
      dp:  $v('a-dp')  || pront.anam?.dp  || '',
      al:  $v('a-al')  || pront.anam?.al  || '',
      med: $v('a-med') || pront.anam?.med || '',
      cir: $v('a-cir') || pront.anam?.cir || '',
      ho:  $v('a-ho')  || pront.anam?.ho  || '',
    };

    // Atualiza exame clínico
    pront.exam = {
      ...(pront.exam || {}),
      extra:  $v('ec-ex')  || pront.exam?.extra  || '',
      intra:  $v('ec-in')  || pront.exam?.intra  || '',
      odonto: { ...(pront.exam?.odonto || {}), ...ODONTO },
    };

    // Atualiza exames complementares
    pront.comp = {
      rx:   $v('xc-r')  || pront.comp?.rx   || '',
      tomo: $v('xc-t')  || pront.comp?.tomo || '',
      foto: $v('xc-f')  || pront.comp?.foto || '',
      mod:  $v('xc-m')  || pront.comp?.mod  || '',
      obs:  pront.comp?.obs || '',
    };

    // Adiciona entrada de evolução referente a esta consulta
    if (!Array.isArray(pront.evol)) pront.evol = [];
    if ($v('s-obs').trim()) {
      pront.evol.push({
        id:    'ev' + Date.now(),
        data:  SEL_DATE,
        hora:  SEL_TIME,
        proc:  $v('s-tipo') || '',
        mat:   '',
        inter: '',
        orient: $v('s-obs') || '',
      });
    }

    // ── 2. Salvar prontuário no Firebase ────────────────────────────────────
    await upsertPront(pront);

    // ── 3. Salvar agendamento (com referência ao prontuário) ─────────────────
    const agendamento = {
      nome,
      cpf:      $v('p-cpf'),
      tel:      $v('p-tel'),
      data:     SEL_DATE,
      hora:     SEL_TIME,
      tipo:     $v('s-tipo'),
      duracao:  $v('s-dur'),
      obs:      $v('s-obs'),
      prontId:  pront.id,          // ← referência cruzada
      criadoEm: new Date().toISOString()
    };

    await db.collection(COL_AGENDA).add(agendamento);

    let consultasLocais = JSON.parse(localStorage.getItem('consultas')) || [];
    consultasLocais.push({
      nome:     agendamento.nome,
      cpf:      agendamento.cpf,
      tel:      agendamento.tel,
      data:     agendamento.data,
      hora:     agendamento.hora,
      tipo:     agendamento.tipo,
      duracao:  agendamento.duracao,
      obs:      agendamento.obs,
      status:   'Confirmada',
      prontId:  agendamento.prontId,
      criadoEm: agendamento.criadoEm
    });
    localStorage.setItem('consultas', JSON.stringify(consultasLocais));

    toast('Consulta agendada e prontuário salvo com sucesso!');
    LINKED_PRONT = null;
    await switchView('list');

  } catch (e) {
    console.error('Erro ao salvar:', e);
    toast('Erro ao salvar. Tente novamente.');
    if (btn) { btn.disabled = false; btn.textContent = 'Confirmar Agendamento'; }
  }
}

// ─── Agenda (listagem) ────────────────────────────────────────────────────────
function setFilterMonth() {
  const now = new Date();
  const el  = document.getElementById('filterMonth');
  if (el) el.value = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
}

async function renderAgenda() {
  const el = document.getElementById('agendaList');
  if (!el) return;
  el.innerHTML = `<div class="empty-state"><p style="color:var(--gray-400)">Carregando consultas...</p></div>`;

  const filterVal = document.getElementById('filterMonth')?.value || '';
  const hojeStr   = fmtISO(new Date());

  try {
    let query = db.collection(COL_AGENDA);
    if (filterVal) {
      const mesInicio  = filterVal + '-01';
      const mesFim     = filterVal + '-31';
      const dataInicio = mesInicio >= hojeStr ? mesInicio : hojeStr;
      query = query.where('data', '>=', dataInicio).where('data', '<=', mesFim);
    } else {
      query = query.where('data', '>=', hojeStr);
    }
    const snap = await query.orderBy('data').orderBy('hora').get();

    if (snap.empty) {
      el.innerHTML = `<div class="empty-state">
        <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
        <p>Nenhuma consulta agendada para este período.</p></div>`;
      return;
    }

    const groups = {};
    let activeCount = 0;
    snap.forEach(doc => {
      const a = doc.data();
      if (a.status === 'Cancelada') return;
      a.id = doc.id;
      if (!groups[a.data]) groups[a.data] = [];
      groups[a.data].push(a);
      activeCount++;
    });

    if (activeCount === 0) {
      el.innerHTML = `<div class="empty-state">
        <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
        <p>Nenhuma consulta agendada para este período.</p></div>`;
      return;
    }

    el.innerHTML = '';
    Object.keys(groups).sort().forEach(dateStr => {
      const [y, m, d] = dateStr.split('-').map(Number);
      const dtLocal = new Date(y, m - 1, d);
      const dow     = dtLocal.toLocaleDateString('pt-BR', { weekday: 'long' });
      const dStr    = String(d).padStart(2, '0');
      const mStr    = String(m).padStart(2, '0');
      const label   = dateStr === hojeStr
        ? `Hoje — ${dStr}/${mStr}/${y}`
        : `${capitalizeFirst(dow)}, ${dStr}/${mStr}/${y}`;

      const group = document.createElement('div');
      group.style.marginBottom = '18px';
      group.innerHTML = `<div class="day-group-label">${label}</div>`;

      groups[dateStr].forEach(a => {
        const card = document.createElement('div');
        card.className = 'appt-card';
        card.innerHTML = `
          <div class="appt-avatar">${ini(a.nome)}</div>
          <div class="appt-info">
            <div class="appt-name">${esc(a.nome)}</div>
            <div class="appt-meta">
              ${a.tipo ? esc(a.tipo) : 'Consulta'}
              ${a.tel  ? ' &middot; ' + esc(a.tel) : ''}
              ${a.prontId ? ' &middot; <a href="prontuario.html?id=' + esc(a.prontId) + '" style="color:var(--rose);font-weight:600;font-size:11px">Ver Prontuário</a>' : ''}
              ${a.obs ? '<br><span style="color:var(--gray-400)">' + esc(a.obs.substring(0, 70)) + (a.obs.length > 70 ? '...' : '') + '</span>' : ''}
            </div>
          </div>
          <div class="appt-time">${a.hora}</div>
          <button class="appt-del" onclick="askDel('${a.id}')" title="Cancelar agendamento">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3,6 5,6 21,6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M9,6V4h6v2"/></svg>
          </button>`;
        group.appendChild(card);
      });
      el.appendChild(group);
    });

  } catch (e) {
    console.error('Erro ao renderizar agenda:', e);
    el.innerHTML = `<div class="empty-state"><p>Erro ao carregar dados. Verifique o console.</p></div>`;
  }
}

// ─── Cancelar agendamento ─────────────────────────────────────────────────────
async function askDel(id) {
  try {
    const doc = await db.collection(COL_AGENDA).doc(id).get();
    if (!doc.exists) { toast('Agendamento não encontrado.'); return; }
    const a = doc.data();
    DEL_ID = id;
    document.getElementById('delName').textContent = a.nome;
    const [y, m, d] = a.data.split('-');
    document.getElementById('delDate').textContent = `${d}/${m}/${y} às ${a.hora}`;
    openModal('mDel');
  } catch (e) {
    console.error('Erro ao buscar agendamento:', e);
    toast('Erro ao carregar dados do agendamento.');
  }
}

async function confirmDel() {
  if (!DEL_ID) return;
  const btn = document.querySelector('#mDel .btn-primary');
  if (btn) { btn.disabled = true; btn.textContent = 'Cancelando...'; }
  try {
    // Marca como Cancelada (não exclui) — fica visível no histórico
    await db.collection(COL_AGENDA).doc(DEL_ID).update({
      status: 'Cancelada',
      canceladoEm: new Date().toISOString()
    });
    DEL_ID = null;
    if (btn) { btn.disabled = false; btn.textContent = 'Sim, cancelar consulta'; }
    closeModal('mDel');
    await renderAgenda();
    toast('Consulta cancelada com sucesso.');
  } catch (e) {
    console.error('Erro ao cancelar agendamento:', e);
    toast('Erro ao cancelar o agendamento.');
    if (btn) { btn.disabled = false; btn.textContent = 'Sim, cancelar consulta'; }
  }
}

// ─── Odontograma ──────────────────────────────────────────────────────────────
function buildOdonto() {
  const container = document.getElementById('odonto-container');
  if (!container) return;
  ODONTO = {};
  container.innerHTML = renderOdontogram(ODONTO);
}

function renderOdontogram(map) {
  const t = (n, top) => {
    const st = map[n] || 'healthy';
    return `<div class="tooth">
      <div class="tooth-n">${top ? '' : n}</div>
      <div class="tooth-box ${st}" onclick="openToothMenu(event,${n})" title="Dente ${n}"></div>
      <div class="tooth-n">${top ? n : ''}</div>
    </div>`;
  };
  const uR = [18,17,16,15,14,13,12,11], uL = [21,22,23,24,25,26,27,28];
  const lR = [48,47,46,45,44,43,42,41], lL = [31,32,33,34,35,36,37,38];
  return `<div class="odonto-wrap">
    <div class="odonto-lbl">Superior</div>
    <div class="teeth-row">${uR.map(n=>t(n,true)).join('')}<div class="odonto-mid"></div>${uL.map(n=>t(n,true)).join('')}</div>
    <div style="text-align:center;font-size:9px;color:var(--gray-400);letter-spacing:2px;margin:6px 0">LINHA MÉDIA</div>
    <div class="teeth-row">${lR.map(n=>t(n,false)).join('')}<div class="odonto-mid"></div>${lL.map(n=>t(n,false)).join('')}</div>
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
  e.stopPropagation();
  CUR_TOOTH = num;
  const m = document.getElementById('toothMenu');
  document.getElementById('toothMenuLbl').textContent = 'Dente ' + num;
  m.style.display = 'block';
  let x = e.clientX - 10, y = e.clientY - 10;
  if (x + 170 > window.innerWidth  - 10) x = window.innerWidth  - 175;
  if (y + 220 > window.innerHeight - 10) y = window.innerHeight - 225;
  m.style.left = x + 'px';
  m.style.top  = y + 'px';
}

function setTooth(st) {
  ODONTO[CUR_TOOTH] = st;
  document.getElementById('toothMenu').style.display = 'none';
  const container = document.getElementById('odonto-container');
  if (container) container.innerHTML = renderOdontogram(ODONTO);
  toast('Odontograma atualizado.');
}

// ─── Utilitários ──────────────────────────────────────────────────────────────
function openModal(id)  { document.getElementById(id).classList.remove('off'); }
function closeModal(id) { document.getElementById(id).classList.add('off'); }
function esc(s) {
  if (!s) return '';
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function ini(n) {
  if (!n) return '?';
  const p = n.trim().split(/\s+/);
  return p.length === 1 ? p[0][0].toUpperCase() : (p[0][0] + p[p.length-1][0]).toUpperCase();
}
function pad(n) { return String(n).padStart(2, '0'); }
function fmtISO(d) { return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; }
function capitalizeFirst(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function maskCPF(el) {
  let v = el.value.replace(/\D/g,'');
  if (v.length > 11) v = v.substr(0, 11);
  v = v.replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d{1,2})$/,'$1-$2');
  el.value = v;
}
function maskTel(el) {
  let v = el.value.replace(/\D/g,'');
  if (v.length > 11) v = v.substr(0, 11);
  if (v.length > 6)      v = v.replace(/^(\d{2})(\d{5})(\d)/,'($1) $2-$3');
  else if (v.length > 2) v = v.replace(/^(\d{2})(\d)/,'($1) $2');
  el.value = v;
}
function doLogout(e) {
  e.preventDefault();
  if (confirm('Deseja sair do sistema?')) window.location.href = 'index.html';
}
function toast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(t._tt);
  t._tt = setTimeout(() => t.classList.remove('on'), 3200);
}