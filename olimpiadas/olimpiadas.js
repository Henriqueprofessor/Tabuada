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
// ═══════════════════════════════════════════════════════════════════════
// COPA DA TABUADA CEIB 2026 — MÓDULO OLIMPÍADAS (PARTE 2: MAPA E RANKING)
// ═══════════════════════════════════════════════════════════════════════

const MAPA_JANELA_AVALIACAO = 10;
const MAPA_JANELA_MAX = 15;
const MAPA_MIN_TENT_PADRAO = 5;

function normalizarHistoricoOperacao(valor) {
    if (!valor) return [];
    if (Array.isArray(valor.historico)) return valor.historico.slice();
    if (Array.isArray(valor.respostas)) {
        return valor.respostas.map(r => ({ acertou: !!r.acertou, tempo: Number(r.tempo) || 0, data: Date.now() }));
    }
    const acertos = Number(valor.acertos) || 0;
    const erros = Number(valor.erros) || 0;
    const pseudo = [];
    for (let i = 0; i < Math.min(acertos, MAPA_JANELA_MAX); i++) pseudo.push({ acertou: true, tempo: 0, data: Date.now() });
    for (let i = 0; i < Math.min(erros, MAPA_JANELA_MAX); i++) pseudo.push({ acertou: false, tempo: 0, data: Date.now() });
    return pseudo;
}

function statsDaOperacao(historico) {
    const lista = (historico || []).slice(-MAPA_JANELA_AVALIACAO);
    const tentativas = lista.length;
    if (tentativas === 0) return { tentativas: 0, acertos: 0, taxa: 0, tempoMediano: null };
    const acertos = lista.filter(r => r.acertou).length;
    const taxa = acertos / tentativas;
    const tempos = lista.filter(r => r.acertou && r.tempo > 0).map(r => r.tempo).sort((a, b) => a - b);
    let mediana = null;
    if (tempos.length) {
        const meio = Math.floor(tempos.length / 2);
        mediana = (tempos.length % 2 === 0) ? (tempos[meio - 1] + tempos[meio]) / 2 : tempos[meio];
    }
    return { tentativas, acertos, taxa, tempoMediano: mediana };
}

function estadoDaOperacao(historico, minTent = MAPA_MIN_TENT_PADRAO) {
    const s = statsDaOperacao(historico);
    if (s.tentativas === 0) return "cinza";
    if (s.taxa < 0.60) return "vermelho";
    if (s.taxa < 0.80) return "amarelo";
    if (s.taxa < 0.90) return "azul";
    if (s.tentativas >= minTent) return "verde";
    return "cinza-parcial";
}

function gerarDicaDecomposicao(fA, fB) {
    const r = fA * fB;
    if (fA === 1 || fB === 1) return `Todo número multiplicado por 1 é ele mesmo.`;
    if (fA === 10 || fB === 10) return `Multiplicar por 10 é só acrescentar um zero no final: <strong>${r}</strong>.`;
    if (fA === 9 || fB === 9) return `Pense em 10 vezes o número e subtraia uma vez dele: <strong>${r}</strong>.`;
    return `${fA} × ${fB} = somar ${fA}, ${fB} vezes = <strong>${r}</strong>.`;
}

// Exportações globais de suporte ao Mapa nas Olimpíadas
window.normalizarHistoricoOperacao = normalizarHistoricoOperacao;
window.statsDaOperacao = statsDaOperacao;
window.estadoDaOperacao = estadoDaOperacao;
window.gerarDicaDecomposicao = gerarDicaDecomposicao;
// ═══════════════════════════════════════════════════════════════════════
// COPA DA TABUADA CEIB 2026 — MÓDULO OLIMPÍADAS (PARTE 3: ÁLBUM, HALL E COACH)
// ═══════════════════════════════════════════════════════════════════════

// ─── MÓDULO DE PATENTES E ESTRELAS ───
const PATENTES_OLIMPIADAS = [
    { id: "reserva",  nome: "Reserva",  icone: "🥾", minEstrelas: 0 },
    { id: "titular",  nome: "Titular",  icone: "⚽", minEstrelas: 15 },
    { id: "destaque", nome: "Destaque", icone: "⭐", minEstrelas: 35 },
    { id: "craque",   nome: "Craque",   icone: "🌟", minEstrelas: 60 },
    { id: "idolo",    nome: "Ídolo",    icone: "👑", minEstrelas: 85 },
    { id: "imortal",  nome: "Imortal",  icone: "🏆", minEstrelas: 105 }
];

function calcularPatenteOlimpiadas(estrelas) {
    const n = Number(estrelas) || 0;
    let atual = PATENTES_OLIMPIADAS[0];
    for (const p of PATENTES_OLIMPIADAS) { if (n >= p.minEstrelas) atual = p; else break; }
    return atual;
}

// ─── MÓDULO HALL DA FAMA ISOLADO ───
async function abrirHallDaFamaOlimpiadas() {
    if (typeof mostrarTela === "function") mostrarTela("tela-hall-fama");
    const container = document.getElementById("hall-fama-conteudo");
    if (!container) return;
    container.innerHTML = `<div class="desempenho-loading">⏳ Carregando Hall da Fama das Olimpíadas...</div>`;
    
    try {
        const db = (typeof database !== "undefined") ? database : null;
        if (!db) throw new Error("Banco de dados não disponível.");
        
        const snap = await db.ref("copa_hall_resumo").once("value");
        const dados = snap.val() || {};
        const lista = Object.values(dados).sort((a, b) => (b.scoreAlbum || 0) - (a.scoreAlbum || 0));

        if (!lista.length) {
            container.innerHTML = `<div class="hall-vazio">Nenhum registro no Hall da Fama ainda.</div>`;
            return;
        }

        let html = `<div class="hall-card" style="grid-column: 1 / -1;">
            <div class="hall-card-titulo"><span class="icone">🏆</span> Hall da Fama Geral</div>
            <div class="hall-card-sub">Destaques consolidados do ecossistema de Olimpíadas.</div>
            <ul class="hall-lista">`;
            
        lista.slice(0, 10).forEach((item, i) => {
            const pos = i + 1;
            const medal = pos === 1 ? "🥇" : pos === 2 ? "🥈" : pos === 3 ? "🥉" : `${pos}º`;
            html += `<li class="hall-item">
                <span class="hall-item-pos">${medal}</span>
                <span class="hall-item-nome">${typeof escaparHtml === 'function' ? escaparHtml(item.nome) : item.nome}<small>Turma ${item.turma}</small></span>
                <span class="hall-item-valor">${item.scoreAlbum || 0} pts</span>
            </li>`;
        });
        html += `</ul></div>`;
        container.innerHTML = html;
    } catch(e) {
        console.warn("[Olimpíadas Hall] Erro:", e);
        container.innerHTML = `<div class="hall-vazio">Não foi possível carregar o Hall da Fama.</div>`;
    }
}

// ─── MÓDULO COACH COM IA (GERADOR DE PROMPT) ───
function abrirCoachOlimpiadas() {
    const modal = document.getElementById("modal-ajuda-ia");
    if (modal) modal.classList.remove("hidden");
    const ta = document.getElementById("ia-modal-textarea");
    if (ta) {
        const nome = (typeof obterNomeSalvoAluno === "function") ? obterNomeSalvoAluno() : "Atleta";
        const turma = (typeof obterTurmaSalvaAluno === "function") ? obterTurmaSalvaAluno() : "--";
        ta.value = `Olá Coach! Sou ${nome} da turma ${turma} participando das Olimpíadas e Corridas de Tabuada. Analise meu desempenho e me dê dicas de como melhorar minha velocidade e precisão nas pistas!`;
    }
}

// Exportações globais finais do ecossistema unificado
window.abrirHallDaFamaOlimpiadas = abrirHallDaFamaOlimpiadas;
window.abrirCoachOlimpiadas = abrirCoachOlimpiadas;
window.calcularPatenteOlimpiadas = calcularPatenteOlimpiadas;
