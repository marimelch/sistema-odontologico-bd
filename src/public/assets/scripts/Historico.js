let ALL_CONSULTAS = [];
let historicoCarregado = false;

async function carregarConsultasDoFirebase() {
    // Inicializa um listener em tempo real para atualizar ALL_CONSULTAS automaticamente
    try {
        if (typeof window.__unsubscribeHistorico === 'function') return;

        window.__unsubscribeHistorico = db.collection(COL_AGENDA).onSnapshot(snapshot => {
            ALL_CONSULTAS = [];
            snapshot.forEach(doc => {
                const data = doc.data();
                ALL_CONSULTAS.push({ id: doc.id, ...data });
            });
            historicoCarregado = true;
            carregarHistorico();
        }, err => {
            console.error('Erro no snapshot do histórico:', err);
            // fallback para localStorage
            const local = JSON.parse(localStorage.getItem("consultas")) || [];
            ALL_CONSULTAS = local;
            historicoCarregado = true;
            carregarHistorico();
        });
    } catch (e) {
        console.error('Erro inicializando listener do Firebase:', e);
        const local = JSON.parse(localStorage.getItem("consultas")) || [];
        ALL_CONSULTAS = local;
        historicoCarregado = true;
    }
}

async function carregarHistorico() {
    if (!historicoCarregado) {
        await carregarConsultasDoFirebase();
    }

    let listaHistorico = document.getElementById("listaHistorico");
    let mensagemVazia = document.getElementById("mensagemVazia");
    let filtroTipo = document.getElementById("filtroTipo").value;
    let filtroStatus = document.getElementById("filtroStatus").value;
    let filtroStatusLower = filtroStatus.toLowerCase();
    let filtroData = document.getElementById("filtroData").value;

    let consultasFiltradas = ALL_CONSULTAS.filter(c => {
        let passaTipo = filtroTipo === "todos" || c.tipo === filtroTipo;
        let status = (c.status || '').toString().toLowerCase().trim();
        let passaStatus = filtroStatus === "todos" || status === filtroStatusLower;
        let passaData = !filtroData || formatToISODate(c.data) === filtroData;
        return passaTipo && passaStatus && passaData;
    });

    // Ordenar por timestamp de criação (criadoEm) se disponível, fallback para data/hora da consulta
    consultasFiltradas.sort((a, b) => {
        const createdA = getCreatedTime(a);
        const createdB = getCreatedTime(b);
        if (createdA === createdB) {
            const dataA = converterData(a.data).getTime() || 0;
            const dataB = converterData(b.data).getTime() || 0;
            if (dataA === dataB) return converterHora(b.hora) - converterHora(a.hora);
            return dataB - dataA;
        }
        return createdB - createdA;
    });

    listaHistorico.innerHTML = "";

    if (consultasFiltradas.length === 0) {
        mensagemVazia.style.display = "block";
        return;
    }

    mensagemVazia.style.display = "none";

    consultasFiltradas.forEach((consulta) => {
        let card = document.createElement("div");
        card.className = "historico-card";
        card.onclick = () => abrirDetalhes(consulta);

        // Dentro do consultasFiltradas.forEach((consulta) => { ... })
        // Substituir o bloco de statusClass/statusTexto:

        const rawStatus = (consulta.status || '').toString().trim().toLowerCase();
        let statusTexto = '';
        let statusClass = '';

        if (rawStatus === 'cancelada') {
            statusTexto = 'Cancelada';
            statusClass = 'status-cancelada';
        } else if (rawStatus === 'realizada') {
            statusTexto = 'Realizada';
            statusClass = 'status-realizada';
        } else {
            // Inferir pelo datetime atual vs datetime da consulta
            const now = new Date();
            const consultaDate = converterData(consulta.data);
            const [hh, mm] = (consulta.hora || '00:00').split(':').map(Number);
            consultaDate.setHours(hh, mm, 0, 0);

            if (!Number.isNaN(consultaDate.getTime()) && consultaDate < now) {
                statusTexto = 'Realizada';
                statusClass = 'status-realizada';
            } else {
                statusTexto = 'Confirmada';
                statusClass = 'status-confirmada';
            }
        }

        let tipoTexto = consulta.tipo || "Consulta";

        card.innerHTML = `
            <div class="historico-card-info">
                <div class="historico-card-icone">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
                        <path d="M190.5 68.8L225.3 128l-134.1 0c-21.2 0-36.5 20.5-30.6 40.9l62.8 218.8c6.1 21.3 25.6 35.9 47.9 35.9l169.4 0c22.3 0 41.8-14.6 47.9-35.9l62.8-218.8c5.9-20.5-9.4-40.9-30.6-40.9l-134.1 0 34.8-59.2C329.1 55.9 342.9 48 357.8 48c24.8 0 43.2 23.3 37.4 47.4l-1.7 7.1c-3.2 13 4.8 26.2 17.9 29.4s26.2-4.8 29.4-17.9l1.7-7.1C454.5 51.5 414.1 0 357.8 0c-28.1 0-54.1 14.9-68.3 39.2L256 98.5l-33.5-59.3C208.3 14.9 182.3 0 154.2 0 97.9 0 57.5 51.5 69.5 107l1.7 7.1c3.2 13 16.4 21.1 29.4 17.9s21.1-16.4 17.9-29.4l-1.7-7.1C111 71.3 129.4 48 154.2 48c14.9 0 28.7 7.9 36.3 20.8z"/>
                    </svg>
                </div>
                <div class="historico-card-detalhes">
                    <span class="historico-card-data">${consulta.data} - ${consulta.hora || ''}</span>
                    <span class="historico-card-tipo">${tipoTexto}</span>
                    <span class="historico-card-paciente">${consulta.nome}</span>
                </div>
            </div>
            <div style="display: flex; align-items: center; gap: 10px;">
                <span class="historico-card-status ${statusClass}">${statusTexto}</span>
                <button class="historico-card-delete" onclick="excluirConsulta(event, '${consulta.id}')" style="background:transparent;border:none;color:#C0392B;cursor:pointer;font-weight:700;font-size:13px;">Excluir</button>
                <span class="historico-card-seta">›</span>
            </div>
        `;

        listaHistorico.appendChild(card);
    });
}

function converterData(dataStr) {
    if (!dataStr) return new Date(0);
    if (dataStr instanceof Date) return dataStr;

    let partes = dataStr.split("/");
    if (partes.length === 3) {
        return new Date(partes[2], partes[1] - 1, partes[0]);
    }

    partes = dataStr.split("-");
    if (partes.length === 3) {
        return new Date(partes[0], partes[1] - 1, partes[2]);
    }

    return new Date(dataStr);
}

function formatToISODate(dataStr) {
    const date = converterData(dataStr);
    if (Number.isNaN(date.getTime())) return '';
    const year = date.getFullYear().toString().padStart(4, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function converterHora(horaStr) {
    if (!horaStr) return 0;
    let partes = horaStr.split(":");
    if (partes.length !== 2) return 0;
    return parseInt(partes[0], 10) * 60 + parseInt(partes[1], 10);
}

function getCreatedTime(c) {
    // Accept various created fields: criadoEm, createdAt, criado_at
    const cand = c.criadoEm || c.createdAt || c.criado_at || c.created_at || '';
    const t = Date.parse(cand);
    if (!Number.isNaN(t)) return t;
    // fallback: use consulta date+hora
    const d = converterData(c.data).getTime() || 0;
    const h = converterHora(c.hora) * 60000 || 0;
    return d + h;
}

async function abrirDetalhes(consulta) {
    let modalExistente = document.querySelector(".modal-overlay");
    if (modalExistente) modalExistente.remove();

    let modal = document.createElement("div");
    modal.className = "modal-overlay ativo";

    let statusTexto = consulta.status || "Confirmada";
    let tipoTexto = consulta.tipo || "Consulta";
    let prontLink = '';
    let prontButton = '';

    if (consulta.prontId) {
        prontLink = `prontuario.html?id=${encodeURIComponent(consulta.prontId)}`;
    } else if (consulta.cpf) {
        try {
            const pront = await findProntByCPF(consulta.cpf);
            if (pront && pront.id) {
                prontLink = `prontuario.html?id=${encodeURIComponent(pront.id)}`;
            }
        } catch (e) {
            console.warn('Erro buscando prontuário por CPF:', e);
        }
    }

    if (prontLink) {
        prontButton = `<a href="${prontLink}" class="modal-btn" style="display:inline-flex;align-items:center;justify-content:center;margin-top:18px;padding:10px 16px;border-radius:10px;background:#7C3AED;color:#fff;text-decoration:none;font-weight:700;">Acessar Prontuário</a>`;
    } else {
        prontButton = `<button disabled style="display:inline-flex;align-items:center;justify-content:center;margin-top:18px;padding:10px 16px;border-radius:10px;border:1px solid #ccc;background:#f5f5f5;color:#777;font-weight:700;cursor:not-allowed;">Prontuário não vinculado</button>`;
    }

    modal.innerHTML = `
        <div class="modal-conteudo">
            <button class="modal-fechar" onclick="fecharModal()">×</button>
            <h3>Detalhes da Consulta</h3>
            <div class="modal-campo">
                <label>Paciente</label>
                <p>${consulta.nome}</p>
            </div>
            <div class="modal-campo">
                <label>Data</label>
                <p>${consulta.data}</p>
            </div>
            <div class="modal-campo">
                <label>Horário</label>
                <p>${consulta.hora || ''}</p>
            </div>
            <div class="modal-campo">
                <label>Tipo de Atendimento</label>
                <p>${tipoTexto}</p>
            </div>
            <div class="modal-campo">
                <label>Status</label>
                <p>${statusTexto}</p>
            </div>
            <div class="modal-campo">
                <label>Anotações</label>
                <p>${consulta.anotacoes || consulta.obs || "Nenhuma anotação registrada."}</p>
            </div>
            ${prontButton}
        </div>
    `;

    document.body.appendChild(modal);
    modal.addEventListener("click", function (e) {
        if (e.target === modal) {
            fecharModal();
        }
    });
}

function fecharModal() {
    let modal = document.querySelector(".modal-overlay");
    if (modal) modal.remove();
}

async function excluirConsulta(event, id) {
    event.stopPropagation();
    if (!confirm('Deseja excluir permanentemente esta consulta do histórico e do banco de dados?')) return;
    try {
        await db.collection(COL_AGENDA).doc(id).delete();
        // atualizar cache local
        ALL_CONSULTAS = ALL_CONSULTAS.filter(c => c.id !== id);
        carregarHistorico();
    } catch (e) {
        console.error('Erro ao excluir consulta:', e);
        alert('Não foi possível excluir a consulta.');
    }
}

// Eventos dos filtros
document.getElementById("filtroTipo").addEventListener("change", carregarHistorico);
document.getElementById("filtroStatus").addEventListener("change", carregarHistorico);
document.getElementById("filtroData").addEventListener("change", carregarHistorico);

// Carregar ao iniciar
carregarHistorico();