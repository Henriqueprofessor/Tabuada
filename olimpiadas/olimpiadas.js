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

// --- FUNÇÕES DE ESTADO GLOBAL ---

async function definirEstadoGlobal(novoEstado) {
    if (typeof exigirProfessorAutenticado === "function" && !exigirProfessorAutenticado()) return;
    
    const rotulos = {
        "hub": "Hub Livre (Arcade)",
        "foco_copa": "Foco Exclusivo na Copa",
        "foco_olimpiadas": "Foco Exclusivo nas Olimpíadas",
        "foco_maratona": "Foco Exclusivo na Maratona",
        "pausa": "Pausa Geral"
    };

    if (!confirm(`⚠️ Mudar estado global para: ${rotulos[novoEstado]}\n\nContinuar?`)) return;

    try {
        const db = (typeof database !== "undefined") ? database : (window.copaApp ? window.copaApp.database : null);
        if (!db) throw new Error("Database não inicializado");

        await db.ref(CAMINHO_ESTADO_GLOBAL).set({
            estado: novoEstado,
            atualizadoEm: Date.now()
        });

        if (typeof notificar === "function") notificar(`✅ Estado alterado para: ${rotulos[novoEstado]}`, "sucesso", 5000);
        renderizarPainelEstadoGlobal();
    } catch (e) {
        console.error("[Estado Global] Falha:", e);
        if (typeof notificar === "function") notificar("❌ Erro ao alterar estado.", "erro");
    }
}

async function renderizarPainelEstadoGlobal() {
    const statusEl = document.getElementById("status-estado-global");
    try {
        const db = (typeof database !== "undefined") ? database : (window.copaApp ? window.copaApp.database : null);
        if (!db) return;

        const snap = await db.ref(CAMINHO_ESTADO_GLOBAL).once("value");
        const atual = (snap.val() || { estado: "hub" }).estado;

        ["hub", "copa", "olimpiadas", "maratona", "pausa"].forEach(id => {
            const btn = document.getElementById(`btn-estado-${id}`);
            if (!btn) return;
            const valor = (id === "copa") ? "foco_copa" : (id === "olimpiadas") ? "foco_olimpiadas" : (id === "maratona") ? "foco_maratona" : id;
            if (atual === valor) {
                btn.className = "botao-verde";
            } else {
                btn.className = (id === "pausa") ? "botao-forcar" : "botao-secundario";
            }
        });

        if (statusEl) statusEl.textContent = `🌟 Estado atual: ${atual}`;
    } catch (e) {
        console.error("[Estado Global] Falha ao renderizar painel:", e);
    }
}

async function aplicarEstadoGlobalNaHome() {
    try {
        const db = (typeof database !== "undefined") ? database : (window.copaApp ? window.copaApp.database : null);
        if (!db) return;

        const snap = await db.ref(CAMINHO_ESTADO_GLOBAL).once("value");
        const estado = (snap.val() || { estado: "hub" }).estado;

        if (estado === "pausa") {
            const ctn = document.getElementById("acao-principal-container");
            if (ctn) ctn.innerHTML = `<div class="home-modalidades-card" style="text-align:center; padding:40px;">⏸️ Competições em Pausa</div>`;
        }
    } catch (e) {
        console.warn("[Estado Global] Falha na home:", e);
    }
}

window.definirEstadoGlobal = definirEstadoGlobal;
window.renderizarPainelEstadoGlobal = renderizarPainelEstadoGlobal;
window.aplicarEstadoGlobalNaHome = aplicarEstadoGlobalNaHome;
