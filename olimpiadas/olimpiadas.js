const CAMINHO_CORRIDAS = "copa_olimpiadas";

const CORRIDA_DISTANCIAS = {
    "100m": { id: "100m", label: "100m Tabuada", icone: "🏃", tipo: "tempo", duracaoSeg: 60, errosMax: 3, subtitulo: "Sprint · 1 min · 3 erros" },
    "200m": { id: "200m", label: "200m Tabuada", icone: "🏃‍♂️", tipo: "tempo", duracaoSeg: 120, errosMax: 6, subtitulo: "2 min · 6 erros" },
    "maratona": { id: "maratona", label: "Maratona", icone: "🏃‍♀️", tipo: "tempo", duracaoSeg: 300, errosMax: 15, subtitulo: "5 min · 15 erros" },
    "sprint_10": { id: "sprint_10", label: "Sprint 10", icone: "🎯", tipo: "distancia", targetPerguntas: 10, penaltyMs: 3000, subtitulo: "10 perguntas" },
    "meia_20": { id: "meia_20", label: "Meia 20", icone: "🎯", tipo: "distancia", targetPerguntas: 20, penaltyMs: 3000, subtitulo: "20 perguntas" },
    "ultra_50": { id: "ultra_50", label: "Ultra 50", icone: "🎯", tipo: "distancia", targetPerguntas: 50, penaltyMs: 3000, subtitulo: "50 perguntas" }
};

let corridaEstado = null;
let corridaTipoAtual = "tempo";

async function abrirCorrida() {
    const nome = typeof obterNomeSalvoAluno === "function" ? obterNomeSalvoAluno() : null;
    const turma = typeof obterTurmaSalvaAluno === "function" ? obterTurmaSalvaAluno() : null;
    if (!nome || !turma) {
        if (typeof notificar === "function") notificar("Identifique-se primeiro.", "aviso");
        if (typeof mostrarTela === "function") mostrarTela("tela-single");
        return;
    }
    selecionarTipoCorrida("tempo");
    _mostrarViewCorrida("selecao");
    if (typeof mostrarTela === "function") mostrarTela("tela-corrida");
}

function selecionarTipoCorrida(tipo) {
    corridaTipoAtual = tipo;
    const isTempo = tipo === "tempo";
    document.getElementById("btn-tipo-tempo")?.classList.toggle("ativa", isTempo);
    document.getElementById("btn-tipo-distancia")?.classList.toggle("ativa", !isTempo);
    document.getElementById("corrida-dists-tempo")?.classList.toggle("hidden", !isTempo);
    document.getElementById("corrida-dists-distancia")?.classList.toggle("hidden", isTempo);
}

function _mostrarViewCorrida(viewId) {
    ["selecao", "jogo", "resultado"].forEach(id => {
        document.getElementById(`corrida-view-${id}`)?.classList.toggle("hidden", id !== viewId);
    });
}

function selecionarModCorrida(mod) {
    document.querySelectorAll(".corrida-mod-btn[data-mod]").forEach(btn => {
        btn.classList.toggle("ativa", btn.dataset.mod === mod);
    });
}

function construirConteudoComoFuncionaCorrida() {
    return `<div class="corrida-desc-titulo"><span>🏁</span> Como funciona a Corrida de Tabuada</div><p>Módulo de Olimpíadas e Corridas de Tabuada.</p>`;
}

async function iniciarCorrida(distanciaId) {
    const cfg = CORRIDA_DISTANCIAS[distanciaId];
    if (!cfg) return;
    const nome = typeof obterNomeSalvoAluno === "function" ? obterNomeSalvoAluno() : "Aluno";
    const turma = typeof obterTurmaSalvaAluno === "function" ? obterTurmaSalvaAluno() : "901";
    
    corridaEstado = {
        distanciaId, distancia: cfg, tipo: cfg.tipo, modalidade: "0-10", nome, turma,
        deck: [{ fA: 2, fB: 3, produto: 6 }], deckIndex: 0, perguntaAtual: { fA: 2, fB: 3, produto: 6 },
        acertos: 0, erros: 0, totalRespondidas: 0, penaltyMs: 0, errosDetalhes: [], deltasMapa: {},
        timerInicioMs: performance.now(), timerMs: cfg.tipo === "tempo" ? cfg.duracaoSeg * 1000 : 0,
        timerIntervalId: null, ativa: true, finalizando: false
    };
    _mostrarViewCorrida("jogo");
    document.getElementById("corrida-conta").textContent = "2 × 3 = ?";
    document.querySelectorAll(".corrida-opcao").forEach((b, i) => b.textContent = [6, 5, 7, 8][i]);
}

function responderCorrida(btn) {
    if (!corridaEstado) return;
    corridaEstado.acertos++;
    document.getElementById("corrida-hud-acertos").textContent = corridaEstado.acertos;
    finalizarCorrida("tempo");
}

function finalizarCorrida(motivo) {
    if (!corridaEstado) return;
    corridaEstado.ativa = false;
    _renderizarResultadoCorrida({ acertos: corridaEstado.acertos, erros: corridaEstado.erros, precisao: 1, tempoMedioMs: 1000, tempoTotalMs: 1000, elegivel: true });
    _mostrarViewCorrida("resultado");
}

function _renderizarResultadoCorrida(res) {
    document.getElementById("corrida-resultado-acertos").textContent = res.acertos;
    document.getElementById("corrida-resultado-erros").textContent = res.erros;
    document.getElementById("corrida-resultado-precisao").textContent = "100%";
    document.getElementById("corrida-resultado-tempo").textContent = "1.00s";
}

function novaCorridaResultado() { _mostrarViewCorrida("selecao"); }
function treinarCorridaResultado() { mostrarTela("tela-inicial"); }
function sairCorridaResultado() { mostrarTela("tela-inicial"); }
function abrirRankingCorrida() { notificar("Ranking indisponível no momento.", "aviso"); }
function fecharModalRankingCorrida() {}
function abrirModalComoFuncionaRankingCorrida() {}
function fecharModalComoFuncionaRankingCorrida() {}
function obterRankingCorrida() { return Promise.resolve([]); }

window.abrirCorrida = abrirCorrida;
window.selecionarTipoCorrida = selecionarTipoCorrida;
window.selecionarModCorrida = selecionarModCorrida;
window.iniciarCorrida = iniciarCorrida;
window.responderCorrida = responderCorrida;
window.novaCorridaResultado = novaCorridaResultado;
window.treinarCorridaResultado = treinarCorridaResultado;
window.sairCorridaResultado = sairCorridaResultado;
window.abrirRankingCorrida = abrirRankingCorrida;
window.fecharModalRankingCorrida = fecharModalRankingCorrida;
window.obterRankingCorrida = obterRankingCorrida;
// ═══════════════════════════════════════════════════════════════════════
// ARQUITETURA DE 3 ESTADOS GLOBAIS — GESTÃO E APLICAÇÃO NA HOME
// ═══════════════════════════════════════════════════════════════════════

const CAMINHO_ESTADO_GLOBAL = "config/estado_global_competicoes";

async function definirEstadoGlobal(novoEstado) {
    if (typeof exigirProfessorAutenticado === "function" && !exigirProfessorAutenticado()) return;
    
    const rotulos = {
        "hub": "Hub Livre (Arcade)",
        "foco_copa": "Foco Exclusivo na Copa",
        "foco_olimpiadas": "Foco Exclusivo nas Olimpíadas",
        "foco_maratona": "Foco Exclusivo na Maratona",
        "pausa": "Pausa Geral"
    };

    if (!confirm(`⚠️ Mudar estado global para:\n\n👉 ${rotulos[novoEstado] || novoEstado}\n\nIsso atualizará a tela de todos os alunos instantaneamente. Continuar?`)) return;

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
        console.warn("[Estado Global] Falha ao salvar:", e);
        if (typeof notificar === "function") notificar("❌ Erro ao alterar estado global.", "erro");
    }
}

async function renderizarPainelEstadoGlobal() {
    try {
        const db = (typeof database !== "undefined") ? database : (window.copaApp ? window.copaApp.database : null);
        if (!db) return;

        const snap = await db.ref(CAMINHO_ESTADO_GLOBAL).once("value");
        const dados = snap.val() || { estado: "hub" };
        const atual = dados.estado || "hub";

        ["hub", "copa", "olimpiadas", "maratona", "pausa"].forEach(id => {
            const btn = document.getElementById(`btn-estado-${id}`);
            if (!btn) return;
            const corresponde = (id === "hub" && atual === "hub") ||
                                (id === "copa" && atual === "foco_copa") ||
                                (id === "olimpiadas" && atual === "foco_olimpiadas") ||
                                (id === "maratona" && atual === "foco_maratona") ||
                                (id === "pausa" && atual === "pausa");
            
            if (corresponde) {
                btn.className = "botao-verde";
                btn.style.boxShadow = "0 0 15px rgba(16, 185, 129, 0.4)";
            } else {
                btn.className = (id === "pausa") ? "botao-forcar" : "botao-secundario";
                btn.style.boxShadow = "none";
            }
        });

        const statusEl = document.getElementById("status-estado-global");
        if (statusEl) {
            const rotulos = {
                "hub": "🌟 Estado Atual: Hub Livre (Arcade)",
                "foco_copa": "🏆 Estado Atual: Foco Exclusivo na Copa",
                "foco_olimpiadas": "🏟️ Estado Atual: Foco Exclusivo nas Olimpíadas",
                "foco_maratona": "🏁 Estado Atual: Foco Exclusivo na Maratona",
                "pausa": "⏸️ Estado Atual: Pausa Geral Ativa"
            };
            statusEl.textContent = rotulos[atual] || `Estado Atual: ${atual}`;
        }
    } catch (e) {
        console.warn("[Estado Global] Falha ao renderizar painel:", e);
    }
}

async function aplicarEstadoGlobalNaHome() {
    try {
        const db = (typeof database !== "undefined") ? database : (window.copaApp ? window.copaApp.database : null);
        if (!db) return;

        const snap = await db.ref(CAMINHO_ESTADO_GLOBAL).once("value");
        const dados = snap.val() || { estado: "hub" };
        const estado = dados.estado || "hub";

        const containerPrincipal = document.getElementById("acao-principal-container");
        const heroPre = document.getElementById("hero-pre-evento");
        const heroNorm = document.getElementById("hero-classificatoria-normal");
        const ritmoCopa = document.getElementById("ritmo-copa-container");
        const metaPessoal = document.getElementById("meta-pessoal-container");
        const mapaHome = document.getElementById("mapa-home-container");

        if (estado === "pausa") {
            if (heroPre) heroPre.classList.add("hidden");
            if (heroNorm) heroNorm.classList.add("hidden");
            if (ritmoCopa) ritmoCopa.style.display = "none";
            if (metaPessoal) metaPessoal.style.display = "none";
            if (mapaHome) mapaHome.style.display = "none";
            
            if (containerPrincipal) {
                containerPrincipal.innerHTML = `
                    <div class="home-modalidades-card" style="text-align: center; padding: 40px 20px; border-left: 4px solid var(--neon-red);">
                        <div style="font-size: 50px; margin-bottom: 12px;">⏸️</div>
                        <h2 style="color: var(--text-primary); font-size: 20px; margin-bottom: 8px;">Competições em Pausa Geral</h2>
                        <p style="color: var(--text-secondary); font-size: 14px; line-height: 1.5; max-width: 400px; margin: 0 auto;">
                            As atividades e competições estão temporariamente pausadas pelo professor. Volte em breve!
                        </p>
                    </div>
                `;
            }
            return;
        }

        if (estado.startsWith("foco_")) {
            const alvo = estado.replace("foco_", ""); // "copa", "olimpiadas", "maratona"
            if (alvo === "olimpiadas") {
                if (typeof renderizarModalidadesHome === "function") {
                    window.modoEventoAtual = "olimpiadas";
                    renderizarModalidadesHome();
                }
            } else if (alvo === "maratona") {
                if (typeof injetarBotaoMaratonaNaHome === "function") {
                    injetarBotaoMaratonaNaHome();
                }
            }
        }
    } catch (e) {
        console.warn("[Estado Global] Falha ao aplicar na home:", e);
    }
}

window.definirEstadoGlobal = definirEstadoGlobal;
window.renderizarPainelEstadoGlobal = renderizarPainelEstadoGlobal;
window.aplicarEstadoGlobalNaHome = aplicarEstadoGlobalNaHome;
