// ═══════════════════════════════════════════════════════════════════════
// COPA DA TABUADA CEIB 2026 — MÓDULO OLIMPÍADAS UNIFICADO
// Arquivo: olimpiadas/olimpiadas.js
// Contém: Corridas, Mapa, Ranking, Álbum, Hall da Fama e Coach com IA
// ═══════════════════════════════════════════════════════════════════════

const CAMINHO_CORRIDAS = "copa_olimpiadas";

const CORRIDA_DISTANCIAS = {
    "100m": { id: "100m", label: "100m Tabuada", icone: "🏃", tipo: "tempo", duracaoSeg: 60, errosMax: 3, subtitulo: "Sprint · 1 minuto · até 3 erros" },
    "200m": { id: "200m", label: "200m Tabuada", icone: "🏃‍♂️", tipo: "tempo", duracaoSeg: 120, errosMax: 6, subtitulo: "Meia distância · 2 minutos · até 6 erros" },
    "maratona": { id: "maratona", label: "Maratona", icone: "🏃‍♀️", tipo: "tempo", duracaoSeg: 300, errosMax: 15, subtitulo: "Resistência · 5 minutos · até 15 erros" },
    "sprint_10": { id: "sprint_10", label: "Sprint 10", icone: "🎯", tipo: "distancia", targetPerguntas: 10, penaltyMs: 3000, subtitulo: "10 perguntas · +3s por erro" },
    "meia_20": { id: "meia_20", label: "Meia 20", icone: "🎯", tipo: "distancia", targetPerguntas: 20, penaltyMs: 3000, subtitulo: "20 perguntas · +3s por erro" },
    "ultra_50": { id: "ultra_50", label: "Ultra 50", icone: "🎯", tipo: "distancia", targetPerguntas: 50, penaltyMs: 3000, subtitulo: "50 perguntas · +3s por erro" }
};

let corridaEstado = null;
let corridaTipoAtual = "tempo";

// ─── MÓDULO DE CORRIDAS ───
async function abrirCorrida() {
    const nome  = (typeof obterNomeSalvoAluno  === "function") ? obterNomeSalvoAluno()  : null;
    const turma = (typeof obterTurmaSalvaAluno === "function") ? obterTurmaSalvaAluno() : null;

    if (!nome || !turma) {
        if (typeof notificar === "function") notificar("Para participar das Corridas, identifique-se primeiro.", "aviso", 4000);
        if (typeof mostrarTela === "function") mostrarTela("tela-single");
        return;
    }
    if (corridaEstado && corridaEstado.ativa) {
        if (typeof notificar === "function") notificar("Você já tem uma corrida em andamento.", "aviso", 3500);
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
        const el = document.getElementById(`corrida-view-${id}`);
        if (el) el.classList.toggle("hidden", id !== viewId);
    });
}

function selecionarModCorrida(mod) {
    document.querySelectorAll(".corrida-mod-btn[data-mod]").forEach(btn => {
        btn.classList.toggle("ativa", btn.dataset.mod === mod);
    });
}

function construirConteudoComoFuncionaCorrida() {
    return `<div class="corrida-desc-titulo">🏁 Como funciona a Corrida de Tabuada</div>
    <p>Módulo focado em fluência e agilidade por Tempo ou Distância. Alimentam o Mapa de Tabuadas e o Ranking próprio das Olimpíadas.</p>`;
}

async function iniciarCorrida(distanciaId) {
    const cfgDist = CORRIDA_DISTANCIAS[distanciaId];
    if (!cfgDist) return;
    const nome = obterNomeSalvoAluno(), turma = obterTurmaSalvaAluno();
    if (!nome || !turma) { if (typeof notificar === "function") notificar("Identifique-se primeiro.", "aviso"); return; }
    
    const modBtn = document.querySelector(".corrida-mod-btn.ativa[data-mod]");
    const modalidade = (modBtn && modBtn.dataset.mod) ? modBtn.dataset.mod : "0-10";

    corridaEstado = {
        distanciaId, distancia: cfgDist, tipo: cfgDist.tipo, modalidade, nome, turma,
        deck: _gerarDeckCorrida(modalidade), deckIndex: 0, perguntaAtual: null,
        tempoInicioConta: 0, acertos: 0, erros: 0, totalRespondidas: 0, penaltyMs: 0,
        errosDetalhes: [], deltasMapa: {}, timerInicioMs: performance.now(),
        timerMs: cfgDist.tipo === "tempo" ? cfgDist.duracaoSeg * 1000 : 0,
        timerIntervalId: setInterval(_tickTimerCorrida, 100), ativa: true, finalizando: false
    };

    document.getElementById("corrida-hud-acertos").textContent = "0";
    document.getElementById("corrida-hud-erros").textContent = "0";
    document.body.classList.add("corrida-ativa");
    _mostrarViewCorrida("jogo");
    _proximaContaCorrida();
}

function _gerarDeckCorrida(modalidade) {
    const fatores = [1,2,3,4,5,6,7,8,9,10];
    const ops = [];
    fatores.forEach(a => { for (let b = 1; b <= 10; b++) ops.push({ fA: a, fB: b, produto: a * b }); });
    return ops.sort(() => Math.random() - 0.5);
}

function _tickTimerCorrida() {
    if (!corridaEstado || !corridaEstado.ativa || corridaEstado.finalizando) return;
    const decorrido = performance.now() - corridaEstado.timerInicioMs;
    if (corridaEstado.tipo === "tempo") {
        const restante = corridaEstado.timerMs - decorrido;
        if (restante <= 0) { finalizarCorrida("tempo"); return; }
        const seg = Math.max(0, Math.ceil(restante / 1000));
        const display = document.getElementById("corrida-timer-display");
        if (display) display.textContent = `${Math.floor(seg/60)}:${String(seg%60).padStart(2, "0")}`;
    }
}

function _proximaContaCorrida() {
    if (!corridaEstado || !corridaEstado.ativa) return;
    if (corridaEstado.deckIndex >= corridaEstado.deck.length) {
        corridaEstado.deck = _gerarDeckCorrida(corridaEstado.modalidade);
        corridaEstado.deckIndex = 0;
    }
    const op = corridaEstado.deck[corridaEstado.deckIndex++];
    corridaEstado.perguntaAtual = op;
    document.getElementById("corrida-conta").textContent = `${op.fA} × ${op.fB} = ?`;
    
    const opcoes = [op.produto, op.produto + 1, op.produto - 2, op.produto + 3].sort(() => Math.random() - 0.5);
    document.querySelectorAll("#corrida-opcoes .corrida-opcao").forEach((btn, i) => {
        btn.classList.remove("certo", "errado");
        btn.disabled = false;
        btn.textContent = opcoes[i];
    });
    corridaEstado.tempoInicioConta = performance.now();
}

function responderCorrida(btn) {
    if (!corridaEstado || !corridaEstado.ativa || btn.disabled) return;
    const acertou = parseInt(btn.textContent, 10) === corridaEstado.perguntaAtual.produto;
    corridaEstado.totalRespondidas++;
    if (acertou) { corridaEstado.acertos++; btn.classList.add("certo"); }
    else { corridaEstado.erros++; btn.classList.add("errado"); }
    
    document.getElementById("corrida-hud-acertos").textContent = corridaEstado.acertos;
    document.getElementById("corrida-hud-erros").textContent = corridaEstado.erros;
    
    if (corridaEstado.tipo === "tempo" && corridaEstado.erros >= corridaEstado.distancia.errosMax) {
        setTimeout(() => finalizarCorrida("erros"), 200);
        return;
    }
    setTimeout(_proximaContaCorrida, 200);
}

function finalizarCorrida(motivo) {
    if (!corridaEstado || corridaEstado.finalizando) return;
    corridaEstado.finalizando = true;
    clearInterval(corridaEstado.timerIntervalId);
    document.body.classList.remove("corrida-ativa");
    _mostrarViewCorrida("resultado");
}

function sairCorridaResultado() {
    if (corridaEstado?.timerIntervalId) clearInterval(corridaEstado.timerIntervalId);
    corridaEstado = null;
    document.body.classList.remove("corrida-ativa");
    if (typeof mostrarTela === "function") mostrarTela("tela-inicial");
}

// Exportações essenciais globais
window.abrirCorrida = abrirCorrida;
window.selecionarTipoCorrida = selecionarTipoCorrida;
window.selecionarModCorrida = selecionarModCorrida;
window.iniciarCorrida = iniciarCorrida;
window.responderCorrida = responderCorrida;
window.sairCorridaResultado = sairCorridaResultado;
