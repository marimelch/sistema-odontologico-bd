const firebaseConfig = {
  apiKey:            "BJqubBC0IG2iOgYwdRRI2fEl4SXIx_GA7sP9WQttv_HHgTu6nR6p2bk5_T7WRArNVuN4_Ei_u7lMLvkflunCwTo",
  authDomain:        "sistema-odontologico-2c3a7.firebaseapp.com",
  projectId:         "sistema-odontologico-2c3a7",
  storageBucket:     "sistema-odontologico-2c3a7.appspot.com",
  messagingSenderId: "253767447437",
  appId:             "1:253767447437:web:6c784184e2aee4121703c4",
  measurementId:     "14943401212"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// ─── Coleções ────────────────────────────────────────────────────────────────
const COL_PRONT  = 'oc_pront_v2';      // prontuários
const COL_AGENDA = 'agendamentos';     // agendamentos

// ─── Busca prontuário pelo CPF (campo ident.cpf) ─────────────────────────────
async function findProntByCPF(cpf) {
  if (!cpf || cpf.trim() === '') return null;
  try {
    const snap = await db.collection(COL_PRONT)
      .where('ident.cpf', '==', cpf.trim())
      .limit(1).get();
    if (snap.empty) return null;
    return { id: snap.docs[0].id, ...snap.docs[0].data() };
  } catch (e) {
    console.error('findProntByCPF:', e);
    return null;
  }
}

// ─── Busca prontuários cujo nome contém o trecho informado ───────────────────
// Firestore não suporta LIKE, então buscamos todos e filtramos no cliente.
// Para consultórios pequenos (< alguns milhares) isso é aceitável.
async function searchProntByName(q) {
  if (!q || q.trim().length < 2) return [];
  try {
    const snap = await db.collection(COL_PRONT).get();
    const lower = q.trim().toLowerCase();
    const results = [];
    snap.forEach(doc => {
      const d = doc.data();
      if ((d.ident?.nome || '').toLowerCase().includes(lower)) {
        results.push({ id: doc.id, ...d });
      }
    });
    return results.slice(0, 8); // máximo 8 sugestões
  } catch (e) {
    console.error('searchProntByName:', e);
    return [];
  }
}

// ─── Salva / atualiza prontuário ──────────────────────────────────────────────
async function upsertPront(p) {
  await db.collection(COL_PRONT).doc(p.id).set(p, { merge: true });
}

// ─── Gera ID único para prontuário ───────────────────────────────────────────
function genProntId() {
  return 'PAC' + Date.now().toString(36).toUpperCase()
       + Math.random().toString(36).substr(2, 3).toUpperCase();
}

// ─── Cria estrutura em branco de prontuário ──────────────────────────────────
function blankPront(nome, extra = {}) {
  return {
    id:        extra.id || genProntId(),
    ident: {
      nome:     nome || '',
      rg:       extra.rg       || '',
      cpf:      extra.cpf      || '',
      dataNasc: extra.dataNasc || '',
      ec:       extra.ec       || '',
      sexo:     extra.sexo     || '',
      end:      extra.end      || '',
      tel:      extra.tel      || '',
      resp: {
        nome:   extra.respNome   || '',
        parent: extra.respParent || '',
        cpf:    extra.respCpf    || '',
        tel:    extra.respTel    || '',
      }
    },
    anam:  { qp: extra.qp||'', hs: extra.hs||'', dp: extra.dp||'', al: extra.al||'', med: extra.med||'', cir: extra.cir||'', ho: extra.ho||'' },
    exam:  { extra: extra.examExtra||'', intra: extra.examIntra||'', odonto: extra.odonto||{} },
    comp:  { rx: extra.rx||'', tomo: extra.tomo||'', foto: extra.foto||'', mod: extra.mod||'', obs: '' },
    plano: [],
    evol:  [],
    tcle:  [],
    presc: [],
    createdAt: new Date().toISOString()
  };
}