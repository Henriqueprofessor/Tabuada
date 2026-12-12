alert("olimpiadas.js carregado!");
// ═══════════════════════════════════════════════════════════════════════
// COPA DA TABUADA CEIB 2026 — MÓDULO OLIMPÍADAS (CORRIDAS E ESTADOS)
// ═══════════════════════════════════════════════════════════════════════

const CAMINHO_CORRIDAS = "copa_olimpiadas";
const CAMINHO_ESTADO_GLOBAL = "config/estado_global_competicoes";

const CORRIDA_DISTANCIAS = {
    "100m": { id: "100m", label: "100m Tabuada", icone: "🏃", tipo: "tempo", duracaoSeg: 60, errosMax: 3, subtitulo: "Sprint · 1 min · 3 erros" },
    "200m": { id: "200m", label: "200m Tabuada", icone: "🏃‍♂️", tipo: "tempo", duracaoSeg: 120, errosMax: 6, subtitulo: "2 min · 6 erros" },
    "maratona": { id: "maratona", label: "Maratona", icone: "🏃‍♀️", tipo: "tempo", duracaoSeg: 300, errosMax: 15, subtitulo: "5 min · 15 erros" },
    "sprint_10": { id: "sprint_10", label: "Sprint 10", icone: "🎯", tipo: "distancia", targetPerguntas: 10, penaltyMs: 3000, subtitulo: "10 perguntas" },
    "meia_20": { id: "meia_20", label: "Meia 20", icone: "🎯", tipo: "distancia", targetPerguntas: 20, penaltyMs: 3000, subtitulo: "20 perguntas" },
    "ultra_50": { id: "ultra_50", label: "Ultra 50", icone: "🎯", tipo: "distancia", targetPerguntas: 50, penaltyMs: 3000, subtitulo: "50 perguntas" }
};

let corridaEstado = null;

// --- FUNÇÕES DE CORRIDA ---

async function abrirCorrida() {
    const nome = typeof obterNomeSalvoAluno === "function" ? obterNomeSalvoAluno() : null;
    const turma = typeof obterTurmaSalvaAluno === "function" ? obterTurmaSalvaAluno() : null;
    if (!nome || !turma) {
        if (typeof notificar === "function") notificar("Identifique-se primeiro.", "aviso");
        if (typeof mostrarTela === "function") mostrarTela("tela-single");
        return;
    }
    _mostrarViewCorrida("selecao");
    if (typeof mostrarTela === "function") mostrarTela("tela-corrida");
}

function _mostrarViewCorrida(viewId) {
    ["selecao", "jogo", "resultado"].forEach(id => {
        document.getElementById(`corrida-view-${id}`)?.classList.toggle("hidden", id !== viewId);
    });
}

function selecionarTipoCorrida(tipo) {
    document.getElementById("btn-tipo-tempo")?.classList.toggle("ativa", tipo === "tempo");
    document.getElementById("btn-tipo-distancia")?.classList.toggle("ativa", tipo !== "tempo");
    document.getElementById("corrida-dists-tempo")?.classList.toggle("hidden", tipo !== "tempo");
    document.getElementById("corrida-dists-distancia")?.classList.toggle("hidden", tipo === "tempo");
}

function iniciarCorrida(distanciaId) {
    const cfg = CORRIDA_DISTANCIAS[distanciaId];
    if (!cfg) return;
    corridaEstado = { distanciaId, distancia: cfg, ativa: true, acertos: 0, erros: 0, totalRespondidas: 0 };
    _mostrarViewCorrida("jogo");
}

function finalizarCorrida(motivo) {
    if (!corridaEstado) return;
    corridaEstado.ativa = false;
    _mostrarViewCorrida("resultado");
}

// --- FUNÇÕES DE ESTADO GLOBAL ---

async function definirEstadoGlobal(novoEstado) {
    if (typeof exigirProfessorAutenticado === "function" && !exigirProfessorAutenticado()) return;
    if (!confirm(`⚠️ Mudar estado para: ${novoEstado}. Continuar?`)) return;
    try {
        const db = (typeof database !== "undefined") ? database : (window.copaApp ? window.copaApp.database : null);
        await db.ref(CAMINHO_ESTADO_GLOBAL).set({ estado: novoEstado, atualizadoEm: Date.now() });
        if (typeof notificar === "function") notificar(`Estado alterado para ${novoEstado}`, "sucesso");
        renderizarPainelEstadoGlobal();
    } catch (e) {
        if (typeof notificar === "function") notificar("Erro ao salvar estado.", "erro");
    }
}

async function renderizarPainelEstadoGlobal() {
    try {
        const db = (typeof database !== "undefined") ? database : (window.copaApp ? window.copaApp.database : null);
        const snap = await db.ref(CAMINHO_ESTADO_GLOBAL).once("value");
        const atual = (snap.val() || { estado: "hub" }).estado;
        const statusEl = document.getElementById("status-estado-global");
        if (statusEl) statusEl.textContent = `🌟 Estado atual: ${atual}`;
    } catch (e) {}
}

async function aplicarEstadoGlobalNaHome() {
    try {
        const db = (typeof database !== "undefined") ? database : (window.copaApp ? window.copaApp.database : null);
        const snap = await db.ref(CAMINHO_ESTADO_GLOBAL).once("value");
        const estado = (snap.val() || { estado: "hub" }).estado;
        if (estado === "pausa") {
            const ctn = document.getElementById("acao-principal-container");
            if (ctn) ctn.innerHTML = `<div style="text-align:center; padding:40px;">⏸️ Competições em Pausa</div>`;
        }
    } catch (e) {}
}

window.abrirCorrida = abrirCorrida;
window.iniciarCorrida = iniciarCorrida;
window.selecionarTipoCorrida = selecionarTipoCorrida;
window.definirEstadoGlobal = definirEstadoGlobal;
window.renderizarPainelEstadoGlobal = renderizarPainelEstadoGlobal;
window.aplicarEstadoGlobalNaHome = aplicarEstadoGlobalNaHome;
