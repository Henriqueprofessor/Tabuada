// ═══════════════════════════════════════════════════════════════════════
// COPA DA TABUADA CEIB 2026 — MÓDULO OLIMPÍADAS (CORRIDAS DE TABUADA)
// Arquivo: olimpiadas/olimpiadas.js
// ═══════════════════════════════════════════════════════════════════════

// Gaveta isolada no Firebase para não misturar com os dados da Copa da Tabuada
const CAMINHO_CORRIDAS = "copa_olimpiadas";

const CORRIDA_DISTANCIAS = {
    "100m": {
        id: "100m", label: "100m Tabuada", icone: "🏃", tipo: "tempo",
        duracaoSeg: 60, errosMax: 3, subtitulo: "Sprint · 1 minuto · até 3 erros"
    },
    "200m": {
        id: "200m", label: "200m Tabuada", icone: "🏃‍♂️", tipo: "tempo",
        duracaoSeg: 120, errosMax: 6, subtitulo: "Meia distância · 2 minutos · até 6 erros"
    },
    "maratona": {
        id: "maratona", label: "Maratona", icone: "🏃‍♀️", tipo: "tempo",
        duracaoSeg: 300, errosMax: 15, subtitulo: "Resistência · 5 minutos · até 15 erros"
    },
    "sprint_10": {
        id: "sprint_10", label: "Sprint 10", icone: "🎯", tipo: "distancia",
        targetPerguntas: 10, penaltyMs: 3000, subtitulo: "10 perguntas · +3s por erro"
    },
    "meia_20": {
        id: "meia_20", label: "Meia 20", icone: "🎯", tipo: "distancia",
        targetPerguntas: 20, penaltyMs: 3000, subtitulo: "20 perguntas · +3s por erro"
    },
    "ultra_50": {
        id: "ultra_50", label: "Ultra 50", icone: "🎯", tipo: "distancia",
        targetPerguntas: 50, penaltyMs: 3000, subtitulo: "50 perguntas · +3s por erro"
    }
};

let corridaEstado = null;
let corridaTipoAtual = "tempo";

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

    try {
        if (typeof resolverFaseAtual === "function") {
            const fase = await resolverFaseAtual();
            if (typeof etapaPermiteClassificatoria === "function" && !etapaPermiteClassificatoria(fase.tipo)) {
                if (typeof notificar === "function") notificar("⏸️ A competição não está aberta no momento.", "aviso", 6000);
                return;
            }
        }
    } catch(e) { console.warn("[Corrida] Falha ao validar etapa:", e); }

    selecionarTipoCorrida("tempo");
    _mostrarViewCorrida("selecao");
    if (typeof mostrarTela === "function") mostrarTela("tela-corrida");
}

function selecionarTipoCorrida(tipo) {
    corridaTipoAtual = tipo;
    const isTempo = tipo === "tempo";
    
    document.getElementById("btn-tipo-tempo")?.classList.toggle("ativa", isTempo);
    document.getElementById("btn-tipo-distancia")?.classList.toggle("ativa", !isTempo);
    document.getElementById("btn-tipo-tempo")?.setAttribute("aria-selected", isTempo);
    document.getElementById("btn-tipo-distancia")?.setAttribute("aria-selected", !isTempo);
    
    document.getElementById("corrida-dists-tempo")?.classList.toggle("hidden", !isTempo);
    document.getElementById("corrida-dists-distancia")?.classList.toggle("hidden", isTempo);
}

function _mostrarViewCorrida(viewId) {
    const ids = ["selecao", "jogo", "resultado"];
    ids.forEach(id => {
        const el = document.getElementById(`corrida-view-${id}`);
        if (el) el.classList.toggle("hidden", id !== viewId);
    });
}

function selecionarModCorrida(mod) {
    if (typeof MODALIDADES !== "undefined" && !MODALIDADES[mod]) return;
    document.querySelectorAll(".corrida-mod-btn[data-mod]").forEach(btn => {
        const ativa = btn.dataset.mod === mod;
        btn.classList.toggle("ativa", ativa);
        btn.setAttribute("aria-pressed", String(ativa));
    });
}

function construirConteudoComoFuncionaCorrida() {
    return `
        <div class="corrida-desc-titulo"><span aria-hidden="true">🏁</span> Como funciona a Corrida de Tabuada</div>

        <div class="corrida-desc-subtitulo">🎯 O que é</div>
        <p>É o módulo das Olimpíadas focado em <strong>fluência e agilidade</strong>. Existem duas formas de competir: por <strong>Tempo</strong> ou por <strong>Distância</strong>.</p>

        <div class="corrida-desc-subtitulo">⏱️ Corrida por Tempo</div>
        <ul>
            <li><strong>100m:</strong> 1 minuto, encerra no 3º erro.</li>
            <li><strong>200m:</strong> 2 minutos, encerra no 6º erro.</li>
            <li><strong>Maratona:</strong> 5 minutos, encerra no 15º erro.</li>
            <li>Vence quem tiver o <strong>maior número de acertos</strong>.</li>
        </ul>

        <div class="corrida-desc-subtitulo">🎯 Corrida por Distância</div>
        <ul>
            <li><strong>Sprint 10:</strong> Responder 10 perguntas.</li>
            <li><strong>Meia 20:</strong> Responder 20 perguntas.</li>
            <li><strong>Ultra 50:</strong> Responder 50 perguntas.</li>
            <li>O cronômetro não para e <strong>cada erro soma +3 segundos</strong> de punição.</li>
            <li>Vence quem terminar as perguntas no <strong>menor tempo total</strong>.</li>
        </ul>

        <div class="corrida-desc-subtitulo">🏆 Ranking e Elegibilidade</div>
        <p>As Corridas têm o seu próprio ranking isolado no Firebase. Só entra no ranking quem terminar a corrida com <strong>no mínimo 80% de precisão</strong>.</p>

        <div class="corrida-desc-subtitulo">🎓 Integração Pedagógica</div>
        <p>As respostas da Corrida alimentam o <strong>Mapa de Tabuadas</strong> e os <strong>Certificados de Maestria</strong> do aluno, registrando o domínio das contas.</p>

        <span class="corrida-desc-selo">🏁 Corridas de Tabuada · Módulo Olimpíadas.</span>
    `;
}

async function iniciarCorrida(distanciaId) {
    const cfgDist = CORRIDA_DISTANCIAS[distanciaId];
    if (!cfgDist) return;

    const nome  = (typeof obterNomeSalvoAluno  === "function") ? obterNomeSalvoAluno()  : null;
    const turma = (typeof obterTurmaSalvaAluno === "function") ? obterTurmaSalvaAluno() : null;
    if (!nome || !turma) {
        if (typeof notificar === "function") notificar("Identifique-se primeiro.", "aviso");
        if (typeof mostrarTela === "function") mostrarTela("tela-single");
        return;
    }

    try {
        if (typeof resolverFaseAtual === "function") {
            const fase = await resolverFaseAtual();
            if (typeof etapaPermiteClassificatoria === "function" && !etapaPermiteClassificatoria(fase.tipo)) {
                if (typeof notificar === "function") notificar("⏸️ A competição não está disponível no momento.", "aviso", 6000);
                return;
            }
        }
    } catch(e) { console.warn("[Corrida] Falha ao validar etapa:", e); }

    const modBtn = document.querySelector(".corrida-mod-btn.ativa[data-mod]");
    const modalidade = (modBtn && typeof MODALIDADES !== "undefined" && MODALIDADES[modBtn.dataset.mod]) ? modBtn.dataset.mod : "0-10";

    if (corridaEstado && corridaEstado.timerIntervalId) clearInterval(corridaEstado.timerIntervalId);

    corridaEstado = {
        distanciaId,
        distancia: cfgDist,
        tipo: cfgDist.tipo,
        modalidade,
        nome,
        turma,
        deck: _gerarDeckCorrida(modalidade),
        deckIndex: 0,
        perguntaAtual: null,
        tempoInicioConta: 0,

        acertos: 0,
        erros: 0,
        totalRespondidas: 0,
        penaltyMs: 0,
        
        errosDetalhes: [],
        deltasMapa: {},

        timerInicioMs: performance.now(),
        timerMs: cfgDist.tipo === "tempo" ? cfgDist.duracaoSeg * 1000 : 0,
        timerIntervalId: null,

        ativa: true,
        finalizando: false
    };

    document.getElementById("corrida-hud-acertos").textContent = "0";
    document.getElementById("corrida-hud-erros").textContent = "0";
    
    if (cfgDist.tipo === "tempo") {
        _atualizarDisplayTimer(corridaEstado.timerMs);
    } else {
        _atualizarDisplayTimerProg(0);
    }
    
    _atualizarDotsErrosCorrida();
    document.body.classList.add("corrida-ativa");

    _mostrarViewCorrida("jogo");
    _iniciarTimerCorrida();
    _proximaContaCorrida();
}

function _gerarDeckCorrida(modalidade) {
    const fatores = (typeof MODALIDADES !== "undefined" && MODALIDADES[modalidade]?.fatores) ? MODALIDADES[modalidade].fatores : [1,2,3,4,5,6,7,8,9,10];
    const ops = [];
    fatores.forEach(a => { for (let b = 1; b <= 10; b++) ops.push({ fA: a, fB: b, produto: a * b }); });
    for (let i = ops.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ops[i], ops[j]] = [ops[j], ops[i]];
    }
    return ops;
}

function _iniciarTimerCorrida() {
    if (!corridaEstado) return;
    corridaEstado.timerIntervalId = setInterval(_tickTimerCorrida, 100);
}

function _tickTimerCorrida() {
    if (!corridaEstado || !corridaEstado.ativa || corridaEstado.finalizando) return;
    const decorrido = performance.now() - corridaEstado.timerInicioMs;
    
    if (corridaEstado.tipo === "tempo") {
        const restante = corridaEstado.timerMs - decorrido;
        if (restante <= 0) {
            _atualizarDisplayTimer(0);
            finalizarCorrida("tempo");
            return;
        }
        _atualizarDisplayTimer(restante);
    } else {
        _atualizarDisplayTimerProg(decorrido + corridaEstado.penaltyMs);
    }
}

function _atualizarDisplayTimer(restanteMs) {
    const display = document.getElementById("corrida-timer-display");
    const barra   = document.getElementById("corrida-timer-barra");
    const fill    = document.getElementById("corrida-timer-fill");
    if (!display) return;

    const seg = Math.max(0, Math.ceil(restanteMs / 1000));
    const min = Math.floor(seg / 60);
    const s   = seg % 60;
    display.textContent = `${min}:${String(s).padStart(2, "0")}`;

    const pct = corridaEstado ? (restanteMs / corridaEstado.timerMs) : 0;
    if (fill) fill.style.width = Math.max(0, Math.min(100, pct * 100)) + "%";

    const urgente = pct <= 0.15;
    const apertado = pct <= 0.35 && !urgente;
    display.classList.toggle("urgente", urgente);
    display.classList.toggle("apertado", apertado);
    if (barra) { barra.classList.toggle("urgente", urgente); barra.classList.toggle("apertado", apertado); }
}

function _atualizarDisplayTimerProg(totalMs) {
    const display = document.getElementById("corrida-timer-display");
    const fill    = document.getElementById("corrida-timer-fill");
    if (!display || !corridaEstado) return;

    const seg = Math.floor(totalMs / 1000);
    const min = Math.floor(seg / 60);
    const s   = seg % 60;
    const ms  = Math.floor((totalMs % 1000) / 100);
    display.textContent = `${min}:${String(s).padStart(2, "0")}.${ms}`;
    
    const pct = (corridaEstado.totalRespondidas / corridaEstado.distancia.targetPerguntas) * 100;
    if (fill) fill.style.width = Math.max(0, Math.min(100, pct)) + "%";
    
    display.classList.remove("urgente", "apertado");
}

function _proximaContaCorrida() {
    if (!corridaEstado || !corridaEstado.ativa || corridaEstado.finalizando) return;
    if (corridaEstado.deckIndex >= corridaEstado.deck.length) {
        corridaEstado.deck = _gerarDeckCorrida(corridaEstado.modalidade);
        corridaEstado.deckIndex = 0;
    }
    const op = corridaEstado.deck[corridaEstado.deckIndex++];
    corridaEstado.perguntaAtual = op;

    const contaEl = document.getElementById("corrida-conta");
    if (contaEl) {
        contaEl.textContent = `${op.fA} × ${op.fB} = ?`;
        contaEl.classList.remove("erro-visual");
    }

    const opcoes = _gerarDistratoresCorrida(op);
    const btns = document.querySelectorAll("#corrida-opcoes .corrida-opcao");
    btns.forEach((btn, i) => {
        btn.classList.remove("certo", "errado");
        btn.disabled = false;
        btn.textContent = (opcoes[i] !== undefined) ? String(opcoes[i]) : "";
    });

    corridaEstado.tempoInicioConta = performance.now();
}

function _gerarDistratoresCorrida(op) {
    if (typeof gerarDistratoresInteligentes === "function") {
        try { return gerarDistratoresInteligentes(op.fA, op.fB, op.produto, 4, corridaEstado.modalidade); } catch(e) {}
    }
    const arr = [op.produto];
    while (arr.length < 4) {
        const delta = (Math.floor(Math.random() * 7) - 3) || 2;
        const v = op.produto + delta;
        if (v > 0 && v <= 100 && !arr.includes(v)) arr.push(v);
    }
    return arr.sort((a, b) => a - b);
}

function responderCorrida(btn) {
    if (!corridaEstado || !corridaEstado.ativa || corridaEstado.finalizando) return;
    if (btn.disabled) return;

    const valor = parseInt(btn.textContent, 10);
    if (!Number.isFinite(valor)) return;

    const op = corridaEstado.perguntaAtual;
    if (!op) return;

    const acertou = (valor === op.produto);
    const tempoContaMs = Math.max(1, performance.now() - corridaEstado.tempoInicioConta);
    corridaEstado.totalRespondidas++;

    btn.disabled = true;
    document.querySelectorAll("#corrida-opcoes .corrida-opcao").forEach(b => { b.disabled = true; });
    
    if (acertou) {
        btn.classList.add("certo");
        if (typeof somAcerto === "function") { try { somAcerto(); } catch(e) {} }
        corridaEstado.acertos++;
    } else {
        btn.classList.add("errado");
        if (typeof somErro === "function") { try { somErro(); } catch(e) {} }
        const contaEl = document.getElementById("corrida-conta");
        if (contaEl) {
            contaEl.classList.add("erro-visual");
            setTimeout(() => contaEl.classList.remove("erro-visual"), 320);
        }
        corridaEstado.erros++;
        
        if (corridaEstado.tipo === "distancia") {
            corridaEstado.penaltyMs += corridaEstado.distancia.penaltyMs;
            const display = document.getElementById("corrida-timer-display");
            if (display) {
                display.style.color = "#ef4444";
                setTimeout(() => display.style.color = "", 600);
            }
        }
        
        corridaEstado.errosDetalhes.push({ fA: op.fA, fB: op.fB, produto: op.produto, respostaDada: valor });
    }

    const k = `${op.fA}x${op.fB}`;
    if (!corridaEstado.deltasMapa[k]) corridaEstado.deltasMapa[k] = { respostas: [] };
    corridaEstado.deltasMapa[k].respostas.push({ acertou, tempo: tempoContaMs / 1000 });

    document.getElementById("corrida-hud-acertos").textContent = String(corridaEstado.acertos);
    document.getElementById("corrida-hud-erros").textContent = String(corridaEstado.erros);
    _atualizarDotsErrosCorrida();

    if (corridaEstado.tipo === "tempo") {
        if (corridaEstado.erros >= corridaEstado.distancia.errosMax) {
            setTimeout(() => finalizarCorrida("erros"), 220);
            return;
        }
    } else {
        if (corridaEstado.totalRespondidas >= corridaEstado.distancia.targetPerguntas) {
            setTimeout(() => finalizarCorrida("completo"), 220);
            return;
        }
    }

    setTimeout(() => {
        if (!corridaEstado || !corridaEstado.ativa || corridaEstado.finalizando) return;
        _proximaContaCorrida();
    }, 220);
}

function _atualizarDotsErrosCorrida() {
    const dots = document.getElementById("corrida-erros-dots");
    if (!dots || !corridaEstado) return;
    const max = corridaEstado.tipo === "tempo" ? corridaEstado.distancia.errosMax : corridaEstado.distancia.targetPerguntas;
    let html = "";
    for (let i = 0; i < max; i++) {
        html += `<span class="corrida-erro-dot ${i < corridaEstado.erros ? "usado" : ""}"></span>`;
    }
    dots.innerHTML = html;
}

async function finalizarCorrida(motivo) {
    if (!corridaEstado || corridaEstado.finalizando) return;
    corridaEstado.finalizando = true;
    corridaEstado.ativa = false;

    if (corridaEstado.timerIntervalId) {
        clearInterval(corridaEstado.timerIntervalId);
        corridaEstado.timerIntervalId = null;
    }
    document.body.classList.remove("corrida-ativa");

    const _nome = corridaEstado.nome;
    const _turma = corridaEstado.turma;
    const _modalidade = corridaEstado.modalidade;
    const _tipo = corridaEstado.tipo;
    const totalMs = Math.round(performance.now() - corridaEstado.timerInicioMs);
    const tempoTotalMs = _tipo === "distancia" ? totalMs + corridaEstado.penaltyMs : totalMs;

    const total = corridaEstado.totalRespondidas;
    const precisao = total > 0 ? (corridaEstado.acertos / total) : 0;
    const tempoMedioMs = total > 0 ? (totalMs / total) : 0;
    const elegivel = precisao >= 0.80 && total > 0;

    const resultado = {
        nome: _nome, turma: _turma, modalidade: _modalidade,
        distanciaId: corridaEstado.distanciaId,
        distanciaLabel: corridaEstado.distancia.label,
        tipo: _tipo,
        acertos: corridaEstado.acertos,
        erros: corridaEstado.erros,
        totalRespondidas: total,
        precisao: Math.round(precisao * 10000) / 10000,
        tempoMedioMs: Math.round(tempoMedioMs),
        tempoTotalMs: tempoTotalMs,
        data: new Date().toISOString(),
        elegivel, motivo
    };

    _persistirMapaCorrida(resultado).catch(err => { console.warn("[Corrida] Falha mapa:", err); });
    _renderizarResultadoCorrida(resultado);

    _persistirRankingCorrida(resultado).then(record => {
        _renderRankingCorrida(resultado, record).catch(err => { console.warn("[Corrida] Falha ranking:", err); });
    }).catch(err => { console.warn("[Corrida] Falha persist ranking:", err); });

    _renderizarRevisaoErrosCorrida(resultado);

    setTimeout(async () => {
        try {
            if (typeof verificarCertificadosPosPartida === "function") await verificarCertificadosPosPartida(_nome, _turma, _modalidade);
        } catch(e) {}
        try {
            if (typeof verificarAlbumPosPartida === "function") await verificarAlbumPosPartida(_nome, _turma, true);
        } catch(e) {}
    }, 900);

    try {
        if (corridaEstado.acertos > 0 && corridaEstado.erros === 0) {
            if (typeof somConclusao === "function") somConclusao();
            if (typeof dispararConfetes === "function") dispararConfetes();
        } else if (typeof somConclusao === "function") {
            somConclusao();
        }
    } catch(e) {}

    _mostrarViewCorrida("resultado");
}

async function _persistirMapaCorrida(resultado) {
    if (!corridaEstado || !corridaEstado.deltasMapa) return;
    if (Object.keys(corridaEstado.deltasMapa).length === 0) return;
    if (typeof incrementarMapaAluno !== "function") return;
    try { await incrementarMapaAluno(resultado.nome, resultado.turma, resultado.modalidade, corridaEstado.deltasMapa); } catch(e) {}
    try {
        if (typeof verificarPromocoes === "function" && typeof obterDesempenhoOperacoesGlobal === "function") {
            const mapa = await obterDesempenhoOperacoesGlobal(resultado.nome, resultado.turma);
            await verificarPromocoes(resultado.nome, resultado.turma, resultado.modalidade, mapa);
        }
    } catch(e) {}
}

async function _persistirRankingCorrida(resultado) {
    if (!resultado.elegivel) return null;
    const db = (typeof database !== "undefined") ? database : (window.copaApp ? window.copaApp.database : null);
    if (!db) return null;

    const chave = (typeof chaveAlbum === "function") ? chaveAlbum(resultado.nome, resultado.turma) : `${resultado.nome}|${resultado.turma}`;
    const pathKey = `${resultado.distanciaId}__${resultado.modalidade}`;
    const ref = db.ref(`${CAMINHO_CORRIDAS}/${pathKey}/${chave}`);

    try {
        const snap = await ref.once("value");
        const existente = snap.val();
        if (existente && !_ehMelhorCorrida(resultado, existente)) return existente;
        
        const record = {
            nome: resultado.nome, turma: resultado.turma, modalidade: resultado.modalidade,
            distanciaId: resultado.distanciaId, tipo: resultado.tipo,
            acertos: resultado.acertos, erros: resultado.erros, totalRespondidas: resultado.totalRespondidas,
            precisao: resultado.precisao, tempoMedioMs: resultado.tempoMedioMs,
            tempoTotalMs: resultado.tempoTotalMs, data: resultado.data, elegivel: true
        };
        await ref.set(record);
        return record;
    } catch(e) { console.warn("[Corrida] Falha ao salvar ranking:", e); return null; }
}

function _ehMelhorCorrida(novo, existente) {
    if (!existente) return true;
    if (novo.tipo === "distancia") {
        return novo.tempoTotalMs < existente.tempoTotalMs;
    }
    if (novo.acertos !== existente.acertos) return novo.acertos > existente.acertos;
    if (Math.abs(novo.precisao - existente.precisao) > 0.0001) return novo.precisao > existente.precisao;
    if (novo.tempoMedioMs !== existente.tempoMedioMs) return novo.tempoMedioMs < existente.tempoMedioMs;
    return false;
}

async function obterRankingCorrida(distanciaId, modalidade, limite) {
    const db = (typeof database !== "undefined") ? database : (window.copaApp ? window.copaApp.database : null);
    if (!db) return [];
    const pathKey = `${distanciaId}__${modalidade}`;
    try {
        const snap = await db.ref(`${CAMINHO_CORRIDAS}/${pathKey}`).once("value");
        const dados = snap.val() || {};
        const lista = Object.values(dados).filter(r => r && r.elegivel);
        const cfg = CORRIDA_DISTANCIAS[distanciaId];
        
        lista.sort((a, b) => {
            if (cfg && cfg.tipo === "distancia") {
                return (a.tempoTotalMs || 999999) - (b.tempoTotalMs || 999999);
            }
            if (b.acertos !== a.acertos) return b.acertos - a.acertos;
            if (Math.abs(b.precisao - a.precisao) > 0.0001) return b.precisao - a.precisao;
            return a.tempoMedioMs - b.tempoMedioMs;
        });
        return limite ? lista.slice(0, limite) : lista;
    } catch(e) { console.warn("[Corrida] Falha ao ler ranking:", e); return []; }
}

async function _renderRankingCorrida(resultado, recordeAtual) {
    const container = document.getElementById("corrida-rank-container");
    if (!container) return;
    container.innerHTML = `<div class="corrida-loading">⏳ Carregando ranking…</div>`;
    const lista = await obterRankingCorrida(resultado.distanciaId, resultado.modalidade, 8);
    const nomeAluno = resultado.nome;
    const turmaAluno = resultado.turma;

    const nomeMod = (typeof MODALIDADES !== "undefined" && MODALIDADES[resultado.modalidade]?.nome) ? MODALIDADES[resultado.modalidade].nome : resultado.modalidade;
    const titulo = `
        <div class="corrida-rank-titulo">
            <span>🏆 Ranking · ${escaparHtml(resultado.distanciaLabel)} · ${escaparHtml(nomeMod)}</span>
            <small>${lista.length ? `Top ${lista.length}` : ""}</small>
        </div>`;

    if (!lista.length) {
        container.innerHTML = `${titulo}<div class="corrida-revisao-vazio">Ninguém entrou no ranking ainda — seja o primeiro!</div>`;
        return;
    }

    const norm = typeof normalizarNome === "function" ? normalizarNome : s => String(s||"").trim().toLowerCase();
    const esc = typeof escaparHtml === "function" ? escaparHtml : s => String(s||"");

    const linhas = lista.map((r, i) => {
        const ehVoce = norm(r.nome) === norm(nomeAluno) && r.turma === turmaAluno;
        const pos = i + 1;
        const posTxt = pos === 1 ? "🥇" : pos === 2 ? "🥈" : pos === 3 ? "🥉" : `${pos}º`;
        const precisaoPct = Math.round((r.precisao || 0) * 100);
        const tempoMedio = r.tempoMedioMs ? (r.tempoMedioMs / 1000).toFixed(2) : "—";
        
        const metricTempo = resultado.tipo === "distancia" 
            ? `<span class="corrida-rank-metric"><strong>${(r.tempoTotalMs / 1000).toFixed(2)}s</strong> total</span>`
            : `<span class="corrida-rank-metric"><strong>${r.acertos}</strong> acertos</span>`;
            
        return `<div class="corrida-rank-linha ${ehVoce ? "voce" : ""}">
            <span class="corrida-rank-pos">${posTxt}</span>
            <span class="corrida-rank-nome">${esc(r.nome)}<small>${esc(r.turma)}${ehVoce ? " · você" : ""}</small></span>
            ${metricTempo}
            <span class="corrida-rank-metric oculto-mob">${precisaoPct}% prec.</span>
            <span class="corrida-rank-metric">${tempoMedio}s</span>
        </div>`;
    }).join("");

    container.innerHTML = titulo + linhas;
}

function _renderizarResultadoCorrida(resultado) {
    const emojiEl   = document.getElementById("corrida-resultado-emoji");
    const tituloEl  = document.getElementById("corrida-resultado-titulo");
    const subEl     = document.getElementById("corrida-resultado-sub");
    const acertosEl = document.getElementById("corrida-resultado-acertos");
    const errosEl   = document.getElementById("corrida-resultado-erros");
    const precEl    = document.getElementById("corrida-resultado-precisao");
    const tempoEl   = document.getElementById("corrida-resultado-tempo");
    const elegEl    = document.getElementById("corrida-resultado-eleg");

    const precisaoPct = Math.round((resultado.precisao || 0) * 100);
    const tempoMedioSeg = resultado.tempoMedioMs ? (resultado.tempoMedioMs / 1000) : 0;
    const tempoTotalSeg = resultado.tempoTotalMs ? (resultado.tempoTotalMs / 1000) : 0;

    let emoji = "💪";
    let titulo = "Corrida encerrada";
    let sub = resultado.motivo === "erros" ? `Você atingiu o limite de ${resultado.erros} erros.` : "O tempo acabou.";

    if (resultado.tipo === "distancia") {
        titulo = "Distância concluída!";
        sub = `Você completou as ${resultado.totalRespondidas} perguntas em ${tempoTotalSeg.toFixed(2)}s.`;
    } else if (resultado.erros === 0 && resultado.motivo === "tempo") {
        emoji = "🏆";
        titulo = "Corrida perfeita!";
        sub = `Você respondeu ${resultado.acertos} contas certas sem errar nenhuma.`;
    } else if (resultado.precisao >= 0.80) {
        emoji = "🌟";
        titulo = "Boa corrida!";
    }

    if (emojiEl) emojiEl.textContent = emoji;
    if (tituloEl) tituloEl.textContent = titulo;
    if (subEl) subEl.textContent = sub;
    if (acertosEl) acertosEl.textContent = String(resultado.acertos);
    if (errosEl) errosEl.textContent = String(resultado.erros);
    if (precEl) precEl.textContent = `${precisaoPct}%`;
    
    if (tempoEl) {
        if (resultado.tipo === "distancia") {
            tempoEl.textContent = `${tempoTotalSeg.toFixed(2)}s (total)`;
            tempoEl.title = "Inclui o tempo de resposta + as punições de 3s por erro.";
        } else {
            tempoEl.textContent = tempoMedioSeg > 0 ? `${tempoMedioSeg.toFixed(2)}s` : "—";
            tempoEl.title = "Tempo médio por resposta.";
        }
    }

    if (elegEl) {
        if (resultado.elegivel) {
            elegEl.innerHTML = `
                <div class="corrida-eleg-card eleg">
                    <span class="corrida-eleg-icone" aria-hidden="true">🏅</span>
                    <div>
                        <div class="corrida-eleg-titulo">Elegível para o ranking!</div>
                        <p class="corrida-eleg-desc">Sua precisão (${precisaoPct}%) atingiu o mínimo de 80%. Sua corrida foi registrada nas Olimpíadas.</p>
                    </div>
                </div>`;
        } else {
            const faltam = Math.max(0, 80 - precisaoPct);
            elegEl.innerHTML = `
                <div class="corrida-eleg-card ineleg">
                    <span class="corrida-eleg-icone" aria-hidden="true">🎯</span>
                    <div>
                        <div class="corrida-eleg-titulo">Ainda não elegível para o ranking</div>
                        <p class="corrida-eleg-desc">Sua precisão foi de <strong>${precisaoPct}%</strong>. Faltaram <strong>${faltam} pontos percentuais</strong> para o mínimo de 80%. Sua corrida contou para o mapa e certificados.</p>
                    </div>
                </div>`;
        }
    }
}

function _renderizarRevisaoErrosCorrida(resultado) {
    const container = document.getElementById("corrida-revisao-container");
    if (!container) return;

    if (!corridaEstado || !corridaEstado.errosDetalhes || corridaEstado.errosDetalhes.length === 0) {
        container.innerHTML = `
            <div class="corrida-revisao-titulo">🔁 Revisão de erros</div>
            <div class="corrida-revisao-vazio">✨ Nenhum erro nesta corrida!</div>`;
        return;
    }

    const itens = corridaEstado.errosDetalhes.slice(0, 12).map(e => `
        <div class="corrida-revisao-item">
            <span class="corrida-revisao-op">${e.fA} × ${e.fB}</span>
            <span class="corrida-revisao-sua">${e.respostaDada}</span>
            <span class="corrida-revisao-certa">${e.produto}</span>
        </div>
    `).join("");

    const extra = corridaEstado.errosDetalhes.length > 12 ? `<div class="corrida-revisao-vazio" style="padding-top:6px;">…e mais ${corridaEstado.errosDetalhes.length - 12} erro(s).</div>` : "";

    container.innerHTML = `
        <div class="corrida-revisao-titulo">🔁 Revisão de erros <small style="font-weight:700;color:var(--text-muted);text-transform:none;font-size:10.5px;letter-spacing:0;">sua resposta · resposta certa</small></div>
        <div class="corrida-revisao-lista">${itens}</div>
        ${extra}`;
}

function novaCorridaResultado() {
    if (corridaEstado && corridaEstado.timerIntervalId) clearInterval(corridaEstado.timerIntervalId);
    const modAntiga = corridaEstado?.modalidade || "0-10";
    const tipoAntigo = corridaEstado?.tipo || "tempo";
    corridaEstado = null;
    document.body.classList.remove("corrida-ativa");
    _mostrarViewCorrida("selecao");
    selecionarModCorrida(modAntiga);
    selecionarTipoCorrida(tipoAntigo);
}

function treinarCorridaResultado() {
    const mod = corridaEstado?.modalidade || "0-10";
    if (typeof abrirMenuTreino === "function") abrirMenuTreino(mod);
}

function sairCorridaResultado() {
    if (corridaEstado && corridaEstado.timerIntervalId) clearInterval(corridaEstado.timerIntervalId);
    corridaEstado = null;
    document.body.classList.remove("corrida-ativa");
    if (typeof mostrarTela === "function") mostrarTela("tela-inicial");
}

async function abrirRankingCorrida(distanciaId) {
    const modal = document.getElementById("modal-ranking-corrida");
    const container = document.getElementById("modal-ranking-corrida-conteudo");
    const titulo = document.getElementById("modal-ranking-corrida-titulo");
    if (!modal || !container || !titulo) return;

    const modBtn = document.querySelector(".corrida-mod-btn.ativa[data-mod]");
    const modalidade = (modBtn && typeof MODALIDADES !== "undefined" && MODALIDADES[modBtn.dataset.mod]) ? modBtn.dataset.mod : "0-10";
    const cfgDist = CORRIDA_DISTANCIAS[distanciaId];
    if (!cfgDist) return;

    const nomeMod = (typeof MODALIDADES !== "undefined" && MODALIDADES[modalidade]?.nome) ? MODALIDADES[modalidade].nome : modalidade;
    titulo.innerHTML = `🏆 Ranking · ${cfgDist.label} · ${nomeMod}`;
    modal.classList.remove("hidden");
    container.innerHTML = `<div class="desempenho-loading">⏳ Carregando ranking…</div>`;
    setTimeout(() => { document.querySelector("#modal-ranking-corrida .modal-close")?.focus(); }, 80);

    try {
        const lista = await obterRankingCorrida(distanciaId, modalidade, 50);
        if (!lista.length) {
            container.innerHTML = `<div class="corrida-revisao-vazio">Ninguém entrou no ranking ainda — seja o primeiro!</div>`;
            return;
        }

        const nomeAluno = (typeof obterNomeSalvoAluno === "function") ? obterNomeSalvoAluno() : null;
        const turmaAluno = (typeof obterTurmaSalvaAluno === "function") ? obterTurmaSalvaAluno() : null;
        const norm = typeof normalizarNome === "function" ? normalizarNome : s => String(s||"").trim().toLowerCase();
        const esc = typeof escaparHtml === "function" ? escaparHtml : s => String(s||"");
        
        let html = `<ul class="hall-categoria-lista">`;
        lista.forEach((r, i) => {
            const ehVoce = norm(r.nome) === norm(nomeAluno) && r.turma === turmaAluno;
            const pos = i + 1;
            const medal = pos === 1 ? "🥇" : pos === 2 ? "🥈" : pos === 3 ? "🥉" : `${pos}º`;
            const precisaoPct = Math.round((r.precisao || 0) * 100);
            
            const valor = cfgDist.tipo === "distancia" 
                ? `${(r.tempoTotalMs / 1000).toFixed(2)}s<br><small>${precisaoPct}% prec.</small>`
                : `${r.acertos} acertos<br><small>${precisaoPct}% · ${(r.tempoMedioMs / 1000).toFixed(2)}s</small>`;
            
            html += `<li class="hall-categoria-item ${ehVoce ? 'voce' : ''}" ${ehVoce ? 'style="border-color: var(--neon-green); box-shadow: 0 0 12px rgba(16,185,129,.4);"' : ""}>
                <span class="hall-categoria-pos">${medal}</span>
                <span class="hall-categoria-info">
                    <span class="hall-categoria-nome">${esc(r.nome)}${ehVoce ? ' <span class="hall-categoria-voce-tag">Você</span>' : ''}</span>
                    <span class="hall-categoria-sub">Turma ${esc(r.turma)}</span>
                </span>
                <span class="hall-categoria-valor">${valor}</span>
            </li>`;
        });
        html += `</ul>`;
        container.innerHTML = html;
    } catch(e) {
        console.warn("[Corrida] Falha ao abrir ranking:", e);
        container.innerHTML = `<div class="corrida-revisao-vazio">Não foi possível carregar o ranking agora.</div>`;
    }
}

function fecharModalRankingCorrida(e) {
    if (e && e.target && e.target.closest(".modal-card")) return;
    document.getElementById("modal-ranking-corrida")?.classList.add("hidden");
}

function construirConteudoComoFuncionaRankingCorrida() {
    return `
        <div class="ranking-desc-titulo"><span aria-hidden="true">🏁</span> Como funciona o Ranking das Corridas</div>
        
        <div class="ranking-desc-subtitulo">📊 O que é</div>
        <p>O Ranking das Corridas é a classificação de <strong>fluência</strong> nas modalidades de corrida. Aqui, velocidade e precisão são testadas ao mesmo tempo.</p>
        
        <div class="ranking-desc-subtitulo">🏃 As modalidades</div>
        <ul>
            <li><strong>Por Tempo:</strong> 100m (1 minuto), 200m (2 minutos) e Maratona (5 minutos). Vence quem acertar mais antes do tempo acabar.</li>
            <li><strong>Por Distância:</strong> Sprint 10 (10 perguntas), Meia 20 (20 perguntas) e Ultra 50 (50 perguntas). Vence quem terminar no menor tempo total.</li>
        </ul>

        <div class="ranking-desc-subtitulo">🧮 Critérios de desempate</div>
        <ul>
            <li><strong>Por Distância:</strong> Menor tempo total (já com as punições de +3s por erro).</li>
            <li><strong>Por Tempo:</strong> Maior número de acertos → Maior precisão → Menor tempo médio.</li>
        </ul>

        <div class="ranking-desc-subtitulo">🚧 Filtro obrigatório (80%)</div>
        <p>Para entrar neste ranking, você precisa terminar a corrida com <strong>no mínimo 80% de precisão</strong>. Corridas com precisão abaixo disso contam para o mapa e certificados, mas não entram aqui.</p>

        <div class="ranking-desc-dica"><strong>💡 Dica:</strong> use as Corridas para treinar a fluência que os certificados de Ouro e Lendária exigem. Mas lembre-se: as Corridas não substituem as partidas oficiais de 20 perguntas no ranking da turma.</div>
    `;
}

function abrirModalComoFuncionaRankingCorrida() {
    const modal = document.getElementById("modal-explicacao-ranking-corrida");
    const corpo = document.getElementById("modal-explicacao-ranking-corrida-corpo");
    if (!modal || !corpo) return;
    if (!corpo.innerHTML.trim()) corpo.innerHTML = construirConteudoComoFuncionaRankingCorrida();
    modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    setTimeout(() => {
        modal.querySelector(".modal-explicacao-fechar")?.focus();
    }, 30);
}

function fecharModalComoFuncionaRankingCorrida() {
    const modal = document.getElementById("modal-explicacao-ranking-corrida");
    if (!modal) return;
    modal.classList.add("hidden");
    const rankingModal = document.getElementById("modal-ranking-corrida");
    const rankingAberto = rankingModal && !rankingModal.classList.contains("hidden");
    document.body.style.overflow = rankingAberto ? "hidden" : "";
}

// Listeners de teclado para fechar modais das corridas
document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const m = document.getElementById("modal-ranking-corrida");
    if (m && !m.classList.contains("hidden")) fecharModalRankingCorrida();
    const mc = document.getElementById("modal-explicacao-ranking-corrida");
    if (mc && !mc.classList.contains("hidden")) fecharModalComoFuncionaRankingCorrida();
});

// Patch seguro de interceptação ao trocar de tela
(function _patchMostrarTelaParaCorrida() {
    if (typeof mostrarTela !== "function") return;
    if (window.mostrarTela && window.mostrarTela._corridaPatch) return;
    const original = window.mostrarTela;
    window.mostrarTela = function(id) {
        if (id !== "tela-corrida" && corridaEstado && corridaEstado.ativa) {
            try {
                if (corridaEstado.timerIntervalId) clearInterval(corridaEstado.timerIntervalId);
                corridaEstado.ativa = false;
                corridaEstado.finalizando = true;
                document.body.classList.remove("corrida-ativa");
                corridaEstado = null;
            } catch(e) { }
        }
        original(id);
        if (id !== "tela-corrida") {
            const tela = document.getElementById("tela-corrida");
            if (tela) tela.classList.add("hidden");
        }
    };
    window.mostrarTela._corridaPatch = true;
})();

// Exportações explícitas no window para os botões do HTML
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
window.abrirModalComoFuncionaRankingCorrida = abrirModalComoFuncionaRankingCorrida;
window.fecharModalComoFuncionaRankingCorrida = fecharModalComoFuncionaRankingCorrida;
window.obterRankingCorrida = obterRankingCorrida;
window.CORRIDA_DISTANCIAS = CORRIDA_DISTANCIAS;
// ▼▼▼ Gestão dos 3 Estados Globais ──────────────────────────────────────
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

    if (!confirm(`⚠️ Mudar estado global para:\n\n👉 ${rotulos[novoModo || novoEstado]}\n\nIsso atualizará a tela de todos os alunos instantaneamente. Continuar?`)) return;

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

// Aplicar o estado global na Home do Aluno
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
            // Estado 3: Pausa Geral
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
            // Estado 2: Foco Exclusivo
            const alvo = estado.replace("foco_", ""); // "copa", "olimpiadas", "maratona"
            
            if (alvo === "olimpiadas") {
                if (typeof renderizarModalidadesHome === "function") {
                    // Força o modo olimpíadas na home
                    modoEventoAtual = "olimpiadas";
                    renderizarModalidadesHome();
                }
            } else if (alvo === "maratona") {
                if (typeof injetarBotaoMaratonaNaHome === "function") {
                    injetarBotaoMaratonaNaHome();
                }
            }
            // Se for "foco_copa", a home segue o fluxo padrão da Copa normal.
        }
        // Se for "hub", o aluno gerencia livremente pelos menus e cards normais.

    } catch (e) {
        console.warn("[Estado Global] Falha ao aplicar na home:", e);
    }
}

// Expõe as funções globalmente
window.definirEstadoGlobal = definirEstadoGlobal;
window.renderizarPainelEstadoGlobal = renderizarPainelEstadoGlobal;
window.aplicarEstadoGlobalNaHome = aplicarEstadoGlobalNaHome;
// ▲▲▲ FIM Gestão dos 3 Estados Globais
// ═══════════════════════════════════════════════════════════════════════
// ⭐ SALÃO DAS LENDAS — RECORDES HISTÓRICOS BLINDADOS CONTRA RESET
// ═══════════════════════════════════════════════════════════════════════

const CAMINHO_SALAO_LENDAS = "copa_salao_lendas";

// Calcula há quanto tempo o recorde está ativo (invicto)
function calcularTempoInvencivel(timestampConquista) {
    if (!timestampConquista) return "Ativo recentemente";
    const diffMs = Date.now() - timestampConquista;
    const segundos = Math.floor(diffMs / 1000);
    const minutos = Math.floor(segundos / 60);
    const horas = Math.floor(minutos / 60);
    const dias = Math.floor(horas / 24);

    if (dias > 0) {
        const hResto = horas % 24;
        return `🛡️ Invicto há ${dias} ${dias === 1 ? "dia" : "dias"} e ${hResto}h`;
    }
    if (horas > 0) {
        const mResto = minutos % 60;
        return `🛡️ Invicto há ${horas}h e ${mResto}min`;
    }
    return `🛡️ Recorde recente (${Math.max(1, minutos)} min atrás)`;
}

// Verifica se a partida bate o recorde da turma ou absoluto da escola
async function verificarEAtualizarSalaoLendas(resultado) {
    // Regra de ouro do recorde principal: 20 acertos (100%) obrigatórios para a Copa
    if (!resultado || Number(resultado.acertos) !== 20 || Number(resultado.erros) > 0) return;
    
    const db = (typeof database !== "undefined") ? database : (window.copaApp ? window.copaApp.database : null);
    if (!db) return;

    const modalidade = resultado.modalidade || "0-10";
    const turma = resultado.turma;
    const nome = resultado.nome;
    const tempoMs = Number(resultado.tempoMedio) ? Number(resultado.tempoMedio) * 1000 : (Number(resultado.tempoTotalMs) || 0);
    
    if (!turma || !nome || tempoMs <= 0) return;

    const refTurma = db.ref(`${CAMINHO_SALAO_LENDAS}/${modalidade}/turmas/${turma}`);
    const refAbsoluto = db.ref(`${CAMINHO_SALAO_LENDAS}/${modalidade}/absoluto_escola`);

    const agora = Date.now();

    try {
        // 1. Atualizar recorde da Turma
        await refTurma.transaction((atual) => {
            if (!atual || !atual.tempoMs || tempoMs < atual.tempoMs) {
                return {
                    nome,
                    turma,
                    tempoMs,
                    pontos: Number(resultado.pontos) || 0,
                    timestampConquista: agora,
                    dataIso: new Date().toISOString()
                };
            }
            return; // Mantém o recorde anterior se o novo não for menor
        });

        // 2. Atualizar recorde Absoluto da Escola (Recordista Geral da modalidade)
        await refAbsoluto.transaction((atual) => {
            if (!atual || !atual.tempoMs || tempoMs < atual.tempoMs) {
                return {
                    nome,
                    turma,
                    tempoMs,
                    pontos: Number(resultado.pontos) || 0,
                    timestampConquista: agora,
                    dataIso: new Date().toISOString()
                };
            }
            return;
        });
    } catch (e) {
        console.warn("[Salao Lendas] Falha ao atualizar recorde:", e);
    }
}

// Renderiza o card do Salão das Lendas na Home do Aluno
async function renderizarSalaoLendasHome(modalidadeFoco = "0-10") {
    const container = document.getElementById("salao-lendas-home-container");
    if (!container) return;

    try {
        const db = (typeof database !== "undefined") ? database : (window.copaApp ? window.copaApp.database : null);
        if (!db) { container.innerHTML = ""; return; }

        const turmaAluno = (typeof obterTurmaSalvaAluno === "function") ? obterTurmaSalvaAluno() : null;
        
        const snap = await db.ref(`${CAMINHO_SALAO_LENDAS}/${modalidadeFoco}`).once("value");
        const dados = snap.val() || {};
        const absoluto = dados.absoluto_escola;
        const turmasRecordes = dados.turmas || {};

        if (!absoluto && Object.keys(turmasRecordes).length === 0) {
            container.innerHTML = `
                <div class="home-card" style="border-left: 4px solid var(--neon-gold); background: linear-gradient(160deg, rgba(19,42,71,0.9) 0%, rgba(15,35,64,0.9) 100%);">
                    <div class="home-card-titulo">⭐ Salão das Lendas</div>
                    <div class="home-empty-msg">Nenhum recorde de 20/20 registrado nesta modalidade ainda. Seja o primeiro Imortal!</div>
                </div>
            `;
            return;
        }

        let htmlAbsoluto = "";
        if (absoluto) {
            const tempoAbs = (absoluto.tempoMs / 1000).toFixed(2);
            const invencivelAbs = calcularTempoInvencivel(absoluto.timestampConquista);
            htmlAbsoluto = `
                <div style="background: linear-gradient(135deg, rgba(251,191,36,0.2) 0%, rgba(217,119,6,0.1) 100%); border: 1px solid rgba(251,191,36,0.5); border-radius: 12px; padding: 12px 14px; margin-bottom: 12px; text-align: left;">
                    <div style="font-size: 10.5px; font-weight: 900; color: var(--neon-gold); text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 2px;">👑 RECORDE ABSOLUTO DA ESCOLA</div>
                    <div style="font-size: 16px; font-weight: 900; color: #fff; display: flex; justify-content: space-between; align-items: baseline;">
                        <span>${escaparHtml(absoluto.nome)} <small style="color:var(--text-secondary);">(Turma ${escaparHtml(absoluto.turma)})</small></span>
                        <span style="color: var(--neon-gold); font-size: 18px;">${tempoAbs}s</span>
                    </div>
                    <div style="font-size: 11px; color: #fde68a; margin-top: 4px; font-weight: 700;">${invencivelAbs}</div>
                </div>
            `;
        }

        let htmlTurma = "";
        if (turmaAluno && turmasRecordes[turmaAluno]) {
            const recT = turmasRecordes[turmaAluno];
            const tempoT = (recT.tempoMs / 1000).toFixed(2);
            const invencivelT = calcularTempoInvencivel(recT.timestampConquista);
            htmlTurma = `
                <div style="background: rgba(10,22,40,0.5); border: 1px solid rgba(56,189,248,0.2); border-radius: 10px; padding: 10px 12px; text-align: left;">
                    <div style="font-size: 10px; font-weight: 800; color: var(--neon-cyan); text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 2px;">🏫 RECORDE DA SUA TURMA (${turmaAluno})</div>
                    <div style="font-size: 14px; font-weight: 800; color: #fff; display: flex; justify-content: space-between; align-items: baseline;">
                        <span>${escaparHtml(recT.nome)}</span>
                        <span style="color: var(--neon-cyan);">${tempoT}s</span>
                    </div>
                    <div style="font-size: 10.5px; color: var(--text-secondary); margin-top: 2px;">${invencivelT}</div>
                </div>
            `;
        } else if (turmaAluno) {
            htmlTurma = `
                <div style="background: rgba(10,22,40,0.3); border: 1px dashed rgba(148,163,184,0.3); border-radius: 10px; padding: 10px 12px; text-align: left; font-size: 12px; color: var(--text-muted);">
                    🏫 Turma ${turmaAluno}: Nenhum recorde de 20/20 ainda. A vaga de Imortal está aberta!
                </div>
            `;
        }

        container.innerHTML = `
            <div class="home-card" style="border-left: 4px solid var(--neon-gold); background: linear-gradient(160deg, rgba(19,42,71,0.9) 0%, rgba(15,35,64,0.9) 100%);">
                <div class="home-card-titulo">
                    <span>⭐ Salão das Lendas</span>
                    <span style="font-size: 10px; background: rgba(251,191,36,0.2); color: var(--neon-gold); padding: 2px 6px; border-radius: 8px;">PERMANENTE</span>
                </div>
                ${htmlAbsoluto}
                ${htmlTurma}
            </div>
        `;
    }

    window.verificarEAtualizarSalaoLendas = verificarEAtualizarSalaoLendas;
    window.renderizarSalaoLendasHome = renderizarSalaoLendasHome;
// ▲▲▲ FIM Salão das Lendas
