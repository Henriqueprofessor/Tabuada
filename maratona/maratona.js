/**
 * maratona/maratona.js
 * Copa da Tabuada CEIB 2026 · Módulo "Maratona com Barreiras"
 * Versão do módulo: 1.1.0 (Modalidades 2-5, 6-9 e 2-9)
 */

// ▼▼▼ [M.01] Núcleo: constantes, helpers, validação ─────────────── INÍCIO ───

const MODULO_NOME = "Maratona com Barreiras";
const MODULO_VERSAO = "1.1.0";

const MULTIPLICADORES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const TOTAL_BLOCOS = 4;
const PERGUNTAS_POR_BLOCO_PADRAO = 10;

const MARATONA_MODALIDADES = {
    "2-5": {
        id: "2-5",
        nome: "Tabuadas de 2 a 5",
        nomeCurto: "2 a 5",
        icone: "🔢",
        badge: "Clássica",
        descricao: "4 blocos · 40 perguntas (fatores 2, 3, 4 e 5).",
        fatores: [2, 3, 4, 5],
        blocos: [
            { id: "b1", numero: 1, fatores: [2], rotulo: "Tabuada do 2", rotuloCurto: "Tab 2" },
            { id: "b2", numero: 2, fatores: [3], rotulo: "Tabuada do 3", rotuloCurto: "Tab 3" },
            { id: "b3", numero: 3, fatores: [4], rotulo: "Tabuada do 4", rotuloCurto: "Tab 4" },
            { id: "b4", numero: 4, fatores: [5], rotulo: "Tabuada do 5", rotuloCurto: "Tab 5" }
        ],
        perguntasPorBloco: 10,
        totalPerguntas: 40,
        distratoresMax: 60
    },
    "6-9": {
        id: "6-9",
        nome: "Tabuadas de 6 a 9",
        nomeCurto: "6 a 9",
        icone: "🔥",
        badge: "Avançada",
        descricao: "4 blocos · 40 perguntas (fatores 6, 7, 8 e 9).",
        fatores: [6, 7, 8, 9],
        blocos: [
            { id: "b1", numero: 1, fatores: [6], rotulo: "Tabuada do 6", rotuloCurto: "Tab 6" },
            { id: "b2", numero: 2, fatores: [7], rotulo: "Tabuada do 7", rotuloCurto: "Tab 7" },
            { id: "b3", numero: 3, fatores: [8], rotulo: "Tabuada do 8", rotuloCurto: "Tab 8" },
            { id: "b4", numero: 4, fatores: [9], rotulo: "Tabuada do 9", rotuloCurto: "Tab 9" }
        ],
        perguntasPorBloco: 10,
        totalPerguntas: 40,
        distratoresMax: 100
    },
    "2-9": {
        id: "2-9",
        nome: "Tabuadas de 2 a 9",
        nomeCurto: "2 a 9",
        icone: "🏆",
        badge: "Completa",
        descricao: "4 blocos progressivos · 80 perguntas (B1: 2-3, B2: 4-5, B3: 6-7, B4: 8-9).",
        fatores: [2, 3, 4, 5, 6, 7, 8, 9],
        blocos: [
            { id: "b1", numero: 1, fatores: [2, 3], rotulo: "Tabuadas do 2 e 3", rotuloCurto: "Tab 2-3" },
            { id: "b2", numero: 2, fatores: [4, 5], rotulo: "Tabuadas do 4 e 5", rotuloCurto: "Tab 4-5" },
            { id: "b3", numero: 3, fatores: [6, 7], rotulo: "Tabuadas do 6 e 7", rotuloCurto: "Tab 6-7" },
            { id: "b4", numero: 4, fatores: [8, 9], rotulo: "Tabuadas do 8 e 9", rotuloCurto: "Tab 8-9" }
        ],
        perguntasPorBloco: 20,
        totalPerguntas: 80,
        distratoresMax: 100
    }
};

const MARATONA_ORDEM_MODALIDADES = ["2-5", "6-9", "2-9"];
const DISTRATORES_MIN = 1;

function _normalizarModalidadeMaratona(mod) {
    if (typeof mod === "string" && MARATONA_MODALIDADES[mod]) return mod;
    return "2-5";
}

function _obterConfigModalidade(mod) {
    return MARATONA_MODALIDADES[_normalizarModalidadeMaratona(mod)];
}

function _obterListaModalidadesPermitidas(lista) {
    if (Array.isArray(lista) && lista.length > 0) {
        const filtradas = lista.filter(m => MARATONA_MODALIDADES[m]);
        if (filtradas.length > 0) {
            return MARATONA_ORDEM_MODALIDADES.filter(m => filtradas.includes(m));
        }
    }
    return ["2-5"];
}

function _baseDadosModalidade(eventoId, mod) {
    const modNorm = _normalizarModalidadeMaratona(mod);
    if (modNorm === "2-5") {
        return `copa_maratona/eventos/${eventoId}`;
    }
    return `copa_maratona/eventos/${eventoId}/porModalidade/${modNorm}`;
}

const _cssPromise = { p: null };

function _escapeHtml(s) {
    if (s === null || s === undefined) return "";
    return String(s)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function _formatarTempo(ms) {
    if (!Number.isFinite(ms) || ms < 0) return "0.00s";
    return (ms / 1000).toFixed(2) + "s";
}

function _garantirCssCarregado() {
    if (_cssPromise.p) return _cssPromise.p;
    _cssPromise.p = new Promise((resolve) => {
        const existente = document.querySelector('link[data-maratona-css="1"]');
        if (existente) {
            if (existente.sheet) return resolve();
            existente.addEventListener("load", () => resolve(), { once: true });
            existente.addEventListener("error", () => resolve(), { once: true });
            return;
        }
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = new URL("./maratona.css", import.meta.url).href;
        link.dataset.maratonaCss = "1";
        link.addEventListener("load", () => resolve(), { once: true });
        link.addEventListener("error", () => {
            console.warn("[Maratona] Falha ao carregar maratona.css — continuando sem estilos.");
            resolve();
        }, { once: true });
        document.head.appendChild(link);
    });
    return _cssPromise.p;
}

function _esperarCopaApp(timeoutMs = 5000) {
    if (window.copaApp) return Promise.resolve(window.copaApp);
    return new Promise((resolve) => {
        const inicio = Date.now();
        const tick = () => {
            if (window.copaApp) return resolve(window.copaApp);
            if (Date.now() - inicio >= timeoutMs) return resolve(null);
            setTimeout(tick, 100);
        };
        tick();
    });
}

function _validarOpts(opts) {
    if (!opts || typeof opts !== "object") {
        throw new Error("render() exige um objeto opts com a propriedade eventoId.");
    }
    if (typeof opts.eventoId !== "string" || !opts.eventoId.trim()) {
        throw new Error("opts.eventoId é obrigatório (string não vazia).");
    }
    const modalidadesPermitidas = _obterListaModalidadesPermitidas(opts.modalidadesPermitidas);
    const modPadrao = (typeof opts.modalidade === "string" && modalidadesPermitidas.includes(opts.modalidade))
        ? opts.modalidade
        : modalidadesPermitidas[0];

    return {
        eventoId: opts.eventoId.trim(),
        modalidadeInicial: modPadrao,
        modalidadesPermitidas: modalidadesPermitidas,
        onSair: typeof opts.onSair === "function" ? opts.onSair : null,
        onFinalizar: typeof opts.onFinalizar === "function" ? opts.onFinalizar : null,
        onVerRanking: typeof opts.onVerRanking === "function" ? opts.onVerRanking : null
    };
}

function _criarTimerRegistry() {
    const ids = new Set();
    return {
        setTimeout(fn, ms) {
            const id = setTimeout(() => { ids.delete(id); try { fn(); } catch (e) {} }, ms);
            ids.add(id);
            return id;
        },
        clearAll() {
            ids.forEach(id => clearTimeout(id));
            ids.clear();
        }
    };
}
// ▲▲▲ FIM [M.01]


// ▼▼▼ [M.02] Gerador de deck sequencial por modalidade ─────────────── INÍCIO ───
function _gerarDeckSequencial(modalidadeId = "2-5") {
    const cfg = _obterConfigModalidade(modalidadeId);
    const deck = [];
    for (let b = 0; b < cfg.blocos.length; b++) {
        const blocoInfo = cfg.blocos[b];
        let indiceNoBloco = 0;
        for (const fA of blocoInfo.fatores) {
            for (const fB of MULTIPLICADORES) {
                deck.push({
                    bloco: b,
                    indiceNoBloco: indiceNoBloco,
                    fA: fA,
                    fB: fB,
                    resposta: fA * fB
                });
                indiceNoBloco++;
            }
        }
    }
    return deck;
}
// ▲▲▲ FIM [M.02]


// ▼▼▼ [M.03] Distratores inteligentes (P1/P2/P3) ────────────────── INÍCIO ───
function _gerarDistratores(fA, fB, resposta, quantidade = 3, distratoresMax = 100) {
    const limiteMax = Math.max(distratoresMax || 60, resposta + 15);
    const candidatos = [];
    const push = (valor, prioridade) => {
        const v = Math.round(valor);
        if (!Number.isFinite(v)) return;
        if (v < DISTRATORES_MIN || v > limiteMax) return;
        if (v === resposta) return;
        if (candidatos.some(c => c.valor === v)) return;
        candidatos.push({ valor: v, prioridade });
    };

    [fB - 1, fB + 1, fB - 2, fB + 2].forEach((b, i) => { if (b >= 1 && b <= 10) push(fA * b, i < 2 ? 1 : 2); });
    [fA - 1, fA + 1, fA - 2, fA + 2].forEach((a, i) => { if (a >= 1 && a <= 10) push(a * fB, i < 2 ? 1 : 2); });

    push(resposta + 1, 1); push(resposta - 1, 1);
    push(resposta + fA, 1); push(resposta - fA, 1);
    push(resposta + fB, 2); push(resposta - fB, 2);

    push(fA + fB, 3); push(resposta + 2, 3); push(resposta - 2, 3);
    push(resposta + 10, 3); push(resposta - 10, 3);
    push(Math.floor(resposta / 2), 3); push(resposta * 2, 3);

    candidatos.sort((x, y) => x.prioridade - y.prioridade);

    const menores = candidatos.filter(c => c.valor < resposta);
    const maiores = candidatos.filter(c => c.valor > resposta);
    const escolhidos = [];
    const adicionar = (c) => {
        if (!c) return false;
        if (escolhidos.some(e => e.valor === c.valor)) return false;
        escolhidos.push(c);
        return true;
    };

    adicionar(menores[0]); adicionar(maiores[0]);
    for (const c of candidatos) { if (escolhidos.length >= quantidade) break; adicionar(c); }

    let tentativas = 0;
    while (escolhidos.length < quantidade && tentativas < 100) {
        tentativas++;
        const delta = Math.floor(Math.random() * 20) - 10;
        const v = Math.max(DISTRATORES_MIN, Math.min(limiteMax, resposta + delta));
        if (v !== resposta && !escolhidos.some(e => e.valor === v)) escolhidos.push({ valor: v, prioridade: 99 });
    }

    return escolhidos.slice(0, quantidade).map(c => c.valor);
}
// ▲▲▲ FIM [M.03]


// ▼▼▼ [M.04] render() + controller + esqueleto + erro ─ INÍCIO ───
export function render(hostElement, opts) {
    if (!hostElement || !(hostElement instanceof Element)) throw new Error("render() exige um Element DOM como host.");

    if (hostElement.querySelector('.maratona-app')) {
        console.warn("[Maratona] Bloqueado: o módulo já está sendo exibido na tela.");
        return { destroy: () => {}, obterEstado: () => ({ vivo: true, tela: 'ativa' }) };
    }

    let optsValidos;
    try { optsValidos = _validarOpts(opts); } catch (e) {
        _renderizarErro(hostElement, e.message);
        return { destroy: () => {}, obterEstado: () => ({ vivo: false, erro: e.message }) };
    }

    try { hostElement.innerHTML = ""; } catch (e) {}

    const cfgInicial = _obterConfigModalidade(optsValidos.modalidadeInicial);

    const S = {
        vivo: true, host: hostElement, opts: optsValidos, copaApp: null, tela: "selecao",
        modalidade: cfgInicial.id, modalidadeCfg: cfgInicial,
        perguntasPorBloco: cfgInicial.perguntasPorBloco, totalPerguntas: cfgInicial.totalPerguntas,
        deck: _gerarDeckSequencial(cfgInicial.id), blocoAtual: 0, indiceNoBloco: 0, temposBlocos: [],
        inicioBlocoPerf: 0, tempoPausadoMs: 0, pausadoEmPerf: null, pausado: false,
        cronoInterval: null, errosTropecos: [], bonecoX: 20, saindo: false,
        recordePessoalNovo: {}, timers: _criarTimerRegistry(),
        mapStats: {}, tempoInicioConta: 0, sequenciaAtual: 0, maxSequencia: 0
    };

    const controller = {
        destroy: function () {
            if (!S.vivo) return;
            S.vivo = false;
            try { _pararCronometro(S); } catch (e) {}
            try { S.timers.clearAll(); } catch (e) {}
            try { hostElement.innerHTML = ""; } catch (e) {}
        },
        obterEstado: function () {
            return {
                vivo: S.vivo, tela: S.tela, eventoId: S.opts.eventoId, modalidade: S.modalidade,
                blocoAtual: S.blocoAtual, indiceNoBloco: S.indiceNoBloco,
                indiceGlobal: S.blocoAtual * S.perguntasPorBloco + S.indiceNoBloco,
                temposBlocos: S.temposBlocos.slice(), errosTropecos: S.errosTropecos.slice()
            };
        }
    };
    S.controller = controller;

    _renderizarEsqueleto(S);
    _garantirCssCarregado().catch(e => console.warn("[Maratona] CSS:", e));
    _esperarCopaApp(5000).then(app => {
        if (!S.vivo) return;
        if (app) { S.copaApp = app; console.info("[Maratona] window.copaApp disponível. Versão:", app.versao); }
        else console.warn("[Maratona] window.copaApp NÃO ficou disponível em 5s.");
    });

    _inicializarTelaSelecao(S);

    return controller;
}

function _renderizarEsqueleto(S) {
    const host = S.host;
    if (!host) return;
    host.innerHTML = `
        <div class="maratona-app" data-estado="selecao">
            <div class="maratona-tela maratona-tela-selecao" data-tela="selecao"></div>
            <div class="maratona-tela maratona-tela-jogo hidden" data-tela="jogo"></div>
            <div class="maratona-tela maratona-tela-checkpoint hidden" data-tela="checkpoint"></div>
            <div class="maratona-tela maratona-tela-resultado hidden" data-tela="resultado"></div>
            <div class="maratona-tela maratona-tela-trilha hidden" data-tela="trilha"></div>
        </div>
    `;
}

function _selecionarModalidadeJogo(S, modId) {
    if (!S.vivo) return;
    if (!S.opts.modalidadesPermitidas.includes(modId)) return;
    const cfg = _obterConfigModalidade(modId);
    S.modalidade = cfg.id;
    S.modalidadeCfg = cfg;
    S.perguntasPorBloco = cfg.perguntasPorBloco;
    S.totalPerguntas = cfg.totalPerguntas;
    S.deck = _gerarDeckSequencial(cfg.id);
    _inicializarTelaSelecao(S);
}

function _inicializarTelaSelecao(S) {
    const container = S.host.querySelector('[data-tela="selecao"]');
    if (!container) return;

    const cfg = S.modalidadeCfg || _obterConfigModalidade(S.modalidade);
    const permitidas = S.opts.modalidadesPermitidas || ["2-5"];
    const temMultiplas = permitidas.length > 1;

    const seletorHtml = temMultiplas
        ? `
            <div class="maratona-mod-seletor" role="radiogroup" aria-label="Escolha a faixa de tabuadas">
                <div class="maratona-mod-seletor-titulo">🎯 Escolha a modalidade da corrida</div>
                <div class="maratona-mod-opcoes">
                    ${permitidas.map(id => {
                        const m = _obterConfigModalidade(id);
                        const ativa = id === S.modalidade;
                        return `
                            <button type="button" class="maratona-mod-btn ${ativa ? "ativa" : ""}" data-mod-id="${_escapeHtml(id)}" aria-pressed="${ativa ? "true" : "false"}">
                                <span class="maratona-mod-btn-icone">${m.icone}</span>
                                <span class="maratona-mod-btn-nome">${_escapeHtml(m.nomeCurto)}</span>
                                <span class="maratona-mod-btn-meta">${m.totalPerguntas} contas</span>
                            </button>
                        `;
                    }).join("")}
                </div>
            </div>
        `
        : "";

    const blocosResumoHtml = cfg.blocos.map(b =>
        `<span class="maratona-mod-bloco-chip"><strong>B${b.numero}:</strong> ${_escapeHtml(b.rotuloCurto)}</span>`
    ).join("");

    container.innerHTML = `
        <div class="maratona-card maratona-card-boas-vindas">
            <div class="maratona-kicker">🏁 MÓDULO MARATONA · ${_escapeHtml(cfg.badge.toUpperCase())}</div>
            <h2 class="maratona-titulo">Maratona com Barreiras</h2>
            ${seletorHtml}
            <p class="maratona-sub"><strong>${TOTAL_BLOCOS} blocos · ${cfg.totalPerguntas} perguntas</strong> em ordem sequencial (${cfg.perguntasPorBloco} por bloco).<br>${_escapeHtml(cfg.descricao)}</p>
            <div class="maratona-mod-blocos-resumo">${blocosResumoHtml}</div>
            <div class="maratona-regras">
                <div class="maratona-regra"><span class="maratona-regra-icone">✅</span><span>Acertou → avança para a próxima pergunta.</span></div>
                <div class="maratona-regra"><span class="maratona-regra-icone">❌</span><span>Errou → volta uma pergunta (a 1ª do bloco não volta).</span></div>
                <div class="maratona-regra"><span class="maratona-regra-icone">⏱️</span><span>O cronômetro conta o tempo real. Pausa a cada bloco concluído.</span></div>
                <div class="maratona-regra"><span class="maratona-regra-icone">🏁</span><span>Vence quem somar o menor tempo nos ${TOTAL_BLOCOS} blocos nesta modalidade.</span></div>
            </div>
            <p class="maratona-nota">Evento: <code data-evento-id>${_escapeHtml(S.opts.eventoId)}</code> · Modalidade: <code>${_escapeHtml(cfg.nome)}</code></p>
            
            <button type="button" class="maratona-btn-comecar" data-btn-comecar style="margin-bottom: 10px;">▶ Começar corrida (${_escapeHtml(cfg.nomeCurto)})</button>
            <button type="button" class="maratona-btn-trilha" data-btn-trilha style="margin-bottom: 10px;">🧭 Trilha dos Múltiplos (Estudo & Velocidade)</button>
            <button type="button" class="maratona-btn-ver-ranking" onclick="window.abrirMapaMaratonaModal()" style="margin-top: 0; margin-bottom: 10px;">🗺️ Ver meu Mapa de Tabuadas</button>
            <button type="button" class="maratona-btn-voltar-secundario" data-btn-sair-selecao style="width: 100%; margin-top: 0;">🏠 Voltar ao início</button>
        </div>
    `;

    container.querySelectorAll("[data-mod-id]").forEach(el => {
        el.addEventListener("click", () => _selecionarModalidadeJogo(S, el.dataset.modId));
    });

    const btn = container.querySelector("[data-btn-comecar]");
    if (btn) btn.addEventListener("click", () => _iniciarJogo(S));

    const btnTrilha = container.querySelector("[data-btn-trilha]");
    if (btnTrilha) btnTrilha.addEventListener("click", () => _abrirTelaTrilhaSelecao(S));

    const btnSair = container.querySelector("[data-btn-sair-selecao]");
    if (btnSair) btnSair.addEventListener("click", () => {
        if (!S.vivo) return;
        _pararTimerTrilha(S);
        if (S.opts.onSair) { try { S.opts.onSair(); } catch (e) {} }
        else if (typeof window.mostrarTela === "function") { try { window.mostrarTela("tela-inicial"); } catch (e) {} }
        try { S.controller.destroy(); } catch (e) {}
    });
}

function _renderizarErro(host, mensagem) {
    if (!host) return;
    host.innerHTML = `
        <div class="maratona-app" data-estado="erro">
            <div class="maratona-card maratona-card-erro">
                <div class="maratona-erro-icone" aria-hidden="true">⚠️</div>
                <h2 class="maratona-titulo">Não foi possível iniciar a Maratona</h2>
                <p class="maratona-sub">${_escapeHtml(mensagem)}</p>
            </div>
        </div>
    `;
}

// ─── [M.04-B] Trilha dos Múltiplos (Aquecimento & Varredura Visual) ───
function _chaveRecordeLocalTrilha(S, fator) {
    const app = S.copaApp;
    const nome = app ? app.obterNomeAluno() : "anon";
    const turma = app ? app.obterTurmaAluno() : "0";
    const chave = (app && typeof app.chaveAluno === "function") ? app.chaveAluno(nome, turma) : `${nome}_${turma}`;
    return `maratona_trilha_best_${chave}_${fator}`;
}

function _obterRecordeLocalTrilha(S, fator) {
    try {
        const raw = localStorage.getItem(_chaveRecordeLocalTrilha(S, fator));
        const val = Number(raw);
        return Number.isFinite(val) && val > 0 ? val : null;
    } catch(e) { return null; }
}

function _salvarRecordeLocalTrilha(S, fator, tempoMs) {
    try {
        const atual = _obterRecordeLocalTrilha(S, fator);
        if (atual === null || tempoMs < atual) {
            localStorage.setItem(_chaveRecordeLocalTrilha(S, fator), String(Math.round(tempoMs)));
            return true;
        }
    } catch(e) {}
    return false;
}

function _pararTimerTrilha(S) {
    if (S.trilha && S.trilha.cronoInterval) {
        clearInterval(S.trilha.cronoInterval);
        S.trilha.cronoInterval = null;
    }
}

function _abrirTelaTrilhaSelecao(S, fatorOpcional = null) {
    if (!S.vivo) return;
    _pararTimerTrilha(S);
    const cfg = S.modalidadeCfg || _obterConfigModalidade(S.modalidade);
    const fatorPadrao = fatorOpcional || ((cfg.fatores && cfg.fatores.length) ? cfg.fatores[0] : 2);
    if (!S.trilhaConfig) {
        S.trilhaConfig = { fator: fatorPadrao, modo: "zen" };
    } else if (fatorOpcional) {
        S.trilhaConfig.fator = fatorOpcional;
    }
    _mostrarTela(S, "trilha");
    _renderizarTrilhaConfig(S);
}

async function _carregarStatusTrilhasConfig(S) {
    const app = S.copaApp;
    const eventoId = S.opts?.eventoId;
    if (!app || !app.database || !eventoId || !S.vivo) return;
    const nome = app.obterNomeAluno();
    const turma = app.obterTurmaAluno();
    const chaveAluno = (nome && turma) ? app.chaveAluno(nome, turma) : null;

    try {
        const [snapTempos, snapProg] = await Promise.all([
            app.database.ref(`copa_maratona/eventos/${eventoId}/trilha_tempos`).once("value"),
            chaveAluno ? app.database.ref(`copa_maratona/eventos/${eventoId}/trilha_progresso/${chaveAluno}`).once("value") : Promise.resolve(null)
        ]);
        if (!S.vivo || S.tela !== "trilha") return;

        const temposAll = snapTempos.val() || {};
        const prog = (snapProg && snapProg.val()) || {};

        for (let f = 2; f <= 9; f++) {
            const metaEl = S.host.querySelector(`[data-trilha-fator-meta="${f}"]`);
            if (!metaEl) continue;

            const rankObj = temposAll[String(f)] || {};
            const lista = Object.values(rankObj).filter(r => r && r.tempoMs > 0).sort((a, b) => a.tempoMs - b.tempoMs);
            const idx = (nome && turma) ? lista.findIndex(r => _normNomeMaratona(r.nome) === _normNomeMaratona(nome) && String(r.turma) === String(turma)) : -1;
            const pf = prog[String(f)] || null;

            if (idx !== -1) {
                const pos = idx + 1;
                const med = pos === 1 ? "🥇" : (pos === 2 ? "🥈" : (pos === 3 ? "🥉" : `${pos}º`));
                metaEl.textContent = `${med} ${_formatarTempo(lista[idx].tempoMs)}`;
                metaEl.style.color = pos <= 3 ? "#fde047" : "#7dd3fc";
            } else if (pf && pf.zenConcluidas > 0) {
                metaEl.textContent = "🧘 Estudada";
                metaEl.style.color = "#6ee7b7";
            }
        }
    } catch(e) {}
}

async function _abrirModalRankingTrilha(S, fator) {
    const app = S.copaApp;
    const eventoId = S.opts?.eventoId;
    if (!app || !app.database || !eventoId) return;

    const nome = app.obterNomeAluno();
    const turma = app.obterTurmaAluno();

    const overlay = document.createElement("div");
    overlay.className = "maratona-modal-compare";
    overlay.style.zIndex = "999999";
    overlay.innerHTML = `
        <div class="maratona-modal-card" style="max-width:460px;" role="dialog" aria-modal="true" aria-label="Ranking Trilha do ${fator}">
            <div class="maratona-modal-header">
                <h3>🏆 Ranking · Trilha do ${fator}</h3>
                <button type="button" class="maratona-modal-close" aria-label="Fechar">&times;</button>
            </div>
            <div class="maratona-modal-body" data-trilha-rank-body style="padding:14px 16px;">
                <div class="maratona-ranking-loading">⏳ Carregando ranking...</div>
            </div>
        </div>
    `;
    const fechar = () => overlay.remove();
    overlay.querySelector(".maratona-modal-close")?.addEventListener("click", fechar);
    overlay.addEventListener("click", e => { if (e.target === overlay) fechar(); });
    document.body.appendChild(overlay);

    try {
        const snap = await app.database.ref(`copa_maratona/eventos/${eventoId}/trilha_tempos/${fator}`).once("value");
        const dados = snap.val() || {};
        const lista = Object.values(dados).filter(r => r && r.tempoMs > 0).sort((a, b) => a.tempoMs - b.tempoMs);
        const body = overlay.querySelector("[data-trilha-rank-body]");
        if (!body) return;

        if (!lista.length) {
            body.innerHTML = `<div class="maratona-rank-empty">Ninguém completou a Trilha do ${fator} no Modo Velocidade (≥ 80% precisão) ainda — seja o primeiro!</div>`;
            return;
        }

        const listaTurma = turma ? lista.filter(r => String(r.turma) === String(turma)) : [];
        const renderLista = (arr, titulo) => {
            if (!arr.length) return "";
            const rows = arr.slice(0, 10).map((m, i) => {
                const ehVoce = nome && turma && _normNomeMaratona(m.nome) === _normNomeMaratona(nome) && String(m.turma) === String(turma);
                const med = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}º`;
                return `<div class="top5-turma-item ${ehVoce ? "minha-posicao" : ""}">
                    <span>${med} ${_escapeHtml(_nomePublicoMaratona(m.nome).split(" ")[0])} <small>(${_escapeHtml(m.turma)} · ${Math.round((m.precisao || 1) * 100)}%)</small>${ehVoce ? " ← Você" : ""}</span>
                    <span class="top5-turma-tempo">${_formatarTempo(m.tempoMs)}</span>
                </div>`;
            }).join("");
            return `<div class="top5-turma-injetado" style="margin-bottom:12px;"><div class="top5-turma-header">${_escapeHtml(titulo)}</div><div class="top5-turma-list">${rows}</div></div>`;
        };

        body.innerHTML = renderLista(lista, `🏆 TOP 10 GERAL · TABUADA DO ${fator}`) + renderLista(listaTurma, `🏫 TOP DA SUA TURMA (${turma})`);
    } catch(e) {
        const body = overlay.querySelector("[data-trilha-rank-body]");
        if (body) body.innerHTML = `<div class="maratona-rank-empty">Ranking offline no momento.</div>`;
    }
}

function _renderizarTrilhaConfig(S) {
    const container = S.host.querySelector('[data-tela="trilha"]');
    if (!container || !S.vivo) return;
    _pararTimerTrilha(S);

    const fatorAtual = S.trilhaConfig?.fator || 2;
    const modoAtual = S.trilhaConfig?.modo || "zen";

    const renderBtnFator = (f) => {
        const ativo = f === fatorAtual;
        const recMs = _obterRecordeLocalTrilha(S, f);
        const recTxt = recMs ? `⚡ ${_formatarTempo(recMs)}` : `${f} → ${f * 10}`;
        return `
            <button type="button" class="trilha-fator-btn ${ativo ? "ativa" : ""}" data-trilha-fator="${f}" aria-pressed="${ativo}">
                <span class="trilha-fator-num">Tabuada do ${f}</span>
                <span class="trilha-fator-meta" data-trilha-fator-meta="${f}">${_escapeHtml(recTxt)}</span>
            </button>
        `;
    };

    container.innerHTML = `
        <div class="maratona-card maratona-card-trilha">
            <div class="trilha-topo-nav">
                <span class="maratona-kicker" style="margin:0;">🧭 AQUECIMENTO DA PISTA</span>
                <button type="button" class="maratona-hud-sair" data-trilha-voltar>← Voltar</button>
            </div>
            <h2 class="maratona-titulo" style="margin-top:8px;">Trilha dos Múltiplos</h2>
            <p class="maratona-sub" style="margin-bottom:14px;">Cace os múltiplos da tabuada na ordem certa (de 1× até 10×) no meio das pedras do caminho!</p>

            <div class="trilha-secao-titulo">1️⃣ Escolha a tabuada principal da Maratona (2 a 5):</div>
            <div class="trilha-fatores-grid">
                ${[2, 3, 4, 5].map(renderBtnFator).join("")}
            </div>

            <div class="trilha-secao-titulo" style="margin-top:12px;">🔥 Tabuadas avançadas (6 a 9):</div>
            <div class="trilha-fatores-grid">
                ${[6, 7, 8, 9].map(renderBtnFator).join("")}
            </div>

            <div class="trilha-secao-titulo" style="margin-top:14px;">2️⃣ Escolha o modo de jogo:</div>
            <div class="trilha-modos-grid" role="radiogroup" aria-label="Modo da Trilha dos Múltiplos">
                <button type="button" class="trilha-modo-btn ${modoAtual === "zen" ? "ativa" : ""}" data-trilha-modo="zen" aria-pressed="${modoAtual === "zen"}">
                    <span class="trilha-modo-icone">🧘</span>
                    <div>
                        <div class="trilha-modo-nome">Modo Estudo (Zen)</div>
                        <div class="trilha-modo-desc">Sem cronômetro. Para aprender e memorizar com calma.</div>
                    </div>
                </button>
                <button type="button" class="trilha-modo-btn ${modoAtual === "sprint" ? "ativa" : ""}" data-trilha-modo="sprint" aria-pressed="${modoAtual === "sprint"}">
                    <span class="trilha-modo-icone">⚡</span>
                    <div>
                        <div class="trilha-modo-nome">Modo Velocidade de Pista</div>
                        <div class="trilha-modo-desc">Vale Ranking Oficial e Medalhas (exige ≥ 80% de precisão).</div>
                    </div>
                </button>
            </div>

            <button type="button" class="maratona-btn-trilha" data-trilha-iniciar style="margin-top:16px;">
                🧭 Começar Trilha do ${fatorAtual} (${modoAtual === "zen" ? "Estudo" : "Velocidade"}) →
            </button>
            <button type="button" class="maratona-btn-ver-ranking" data-trilha-ver-ranking style="margin-top:10px;">
                🏆 Ver Ranking da Trilha do ${fatorAtual}
            </button>
        </div>
    `;

    container.querySelector("[data-trilha-voltar]")?.addEventListener("click", () => {
        _pararTimerTrilha(S);
        _mostrarTela(S, "selecao");
    });

    container.querySelectorAll("[data-trilha-fator]").forEach(btn => {
        btn.addEventListener("click", () => {
            S.trilhaConfig.fator = Number(btn.dataset.trilhaFator);
            _renderizarTrilhaConfig(S);
        });
    });

    container.querySelectorAll("[data-trilha-modo]").forEach(btn => {
        btn.addEventListener("click", () => {
            S.trilhaConfig.modo = btn.dataset.trilhaModo === "sprint" ? "sprint" : "zen";
            _renderizarTrilhaConfig(S);
        });
    });

    container.querySelector("[data-trilha-iniciar]")?.addEventListener("click", () => {
        _iniciarTrilhaJogo(S, S.trilhaConfig.fator, S.trilhaConfig.modo);
    });

    container.querySelector("[data-trilha-ver-ranking]")?.addEventListener("click", () => {
        _abrirModalRankingTrilha(S, fatorAtual);
    });

    _carregarStatusTrilhasConfig(S);
}

function _gerarPedrasTrilha(fator) {
    const multiplos = [];
    for (let m = 1; m <= 10; m++) multiplos.push(fator * m);
    const multSet = new Set(multiplos);

    const candidatos = new Set();
    multiplos.forEach(m => {
        [-2, -1, 1, 2].forEach(delta => {
            const v = m + delta;
            if (v >= 1 && v % fator !== 0 && !multSet.has(v)) candidatos.add(v);
        });
    });

    let limiteSup = Math.max(30, fator * 10 + 8);
    while (candidatos.size < 18) {
        for (let n = 1; n <= limiteSup; n++) {
            if (n % fator !== 0 && !multSet.has(n)) candidatos.add(n);
        }
        limiteSup += 12;
    }

    const poolDistratores = Array.from(candidatos);
    for (let i = poolDistratores.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [poolDistratores[i], poolDistratores[j]] = [poolDistratores[j], poolDistratores[i]];
    }
    const distratores = poolDistratores.slice(0, 18);

    const todas = [
        ...multiplos.map(v => ({ valor: v, ehMultiplo: true, mult: v / fator })),
        ...distratores.map(v => ({ valor: v, ehMultiplo: false, mult: 0 }))
    ];

    for (let i = todas.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [todas[i], todas[j]] = [todas[j], todas[i]];
    }

    return todas.map((item, idx) => ({
        ...item,
        formaIdx: idx % 4,
        achada: false
    }));
}

function _iniciarTrilhaJogo(S, fator, modo) {
    if (!S.vivo) return;
    _pararTimerTrilha(S);

    const pedras = _gerarPedrasTrilha(fator);
    S.trilha = {
        fator,
        modo: modo === "sprint" ? "sprint" : "zen",
        pedras,
        passoAtual: 0,
        erros: 0,
        cliques: 0,
        inicioPerf: performance.now(),
        tempoFinalMs: 0,
        cronoInterval: null,
        finalizado: false
    };

    _mostrarTela(S, "trilha");
    _renderizarTrilhaTabuleiro(S);

    if (S.trilha.modo === "sprint") {
        S.trilha.cronoInterval = setInterval(() => {
            if (!S.vivo || S.tela !== "trilha" || !S.trilha || S.trilha.finalizado) {
                _pararTimerTrilha(S);
                return;
            }
            const el = S.host.querySelector("[data-trilha-cronometro]");
            if (el) {
                el.textContent = _formatarTempo(Math.max(0, performance.now() - S.trilha.inicioPerf));
            }
        }, 50);
    }
}

function _renderizarTrilhaTabuleiro(S) {
    const container = S.host.querySelector('[data-tela="trilha"]');
    const T = S.trilha;
    if (!container || !T || !S.vivo) return;

    const proximoMult = T.passoAtual + 1;
    const alvoValor = T.fator * proximoMult;
    const cronoHtml = T.modo === "sprint"
        ? `<div class="maratona-hud-tempo" data-trilha-cronometro>0.00s</div>`
        : `<div class="trilha-badge-zen">🧘 Estudo</div>`;

    const passosHtml = Array.from({ length: 10 }, (_, idx) => {
        const val = T.fator * (idx + 1);
        return `<span class="trilha-passo-dot" data-trilha-passo="${idx}" title="${T.fator} × ${idx + 1} = ${val}">${val}</span>`;
    }).join("");

    const pedrasHtml = T.pedras.map((p, idx) => `
        <button type="button"
                class="trilha-pedra forma-${p.formaIdx}"
                data-trilha-idx="${idx}"
                data-valor="${p.valor}"
                aria-label="Número ${p.valor}">
            <span class="trilha-pedra-num">${p.valor}</span>
            <span class="trilha-pedra-sub" data-pedra-sub></span>
        </button>
    `).join("");

    container.innerHTML = `
        <div class="maratona-card maratona-card-trilha-jogo">
            <div class="maratona-hud" style="margin-bottom:10px;">
                <div class="maratona-hud-bloco">🧭 Tabuada do <strong>${T.fator}</strong> · <span data-trilha-progresso>0/10</span></div>
                ${cronoHtml}
                <button type="button" class="maratona-hud-sair" data-trilha-sair>Sair</button>
            </div>

            <div class="trilha-alvo-banner" data-trilha-alvo-banner>
                <span class="trilha-alvo-rotulo">🎯 Encontre o próximo múltiplo:</span>
                <div class="trilha-alvo-valor" data-trilha-alvo-txt>${alvoValor} <small>(${T.fator} × ${proximoMult})</small></div>
            </div>

            <div class="trilha-passos-barra" aria-label="Sequência dos 10 múltiplos">
                ${passosHtml}
            </div>

            <div class="trilha-grid" data-trilha-grid>
                ${pedrasHtml}
            </div>

            <div class="trilha-rodape-stats">
                <span>✅ Encontrados: <strong data-trilha-acertos>0</strong>/10</span>
                <span>❌ Erros: <strong data-trilha-erros>0</strong></span>
            </div>
        </div>
    `;

    container.querySelector("[data-trilha-sair]")?.addEventListener("click", () => {
        _pararTimerTrilha(S);
        _renderizarTrilhaConfig(S);
    });

    container.querySelectorAll("[data-trilha-idx]").forEach(btn => {
        btn.addEventListener("click", () => {
            const idx = Number(btn.dataset.trilhaIdx);
            _clicarPedraTrilha(S, idx, btn);
        });
    });
}

function _clicarPedraTrilha(S, idx, btn) {
    const T = S.trilha;
    if (!S.vivo || S.tela !== "trilha" || !T || T.finalizado) return;
    const pedra = T.pedras[idx];
    if (!pedra || pedra.achada) return;
    if (btn.dataset.erroAnim === "1") return;

    T.cliques++;
    const proximoMult = T.passoAtual + 1;
    const alvoEsperado = T.fator * proximoMult;

    if (pedra.valor === alvoEsperado) {
        pedra.achada = true;
        _tocarSomCopaApp(S, "somAcerto");

        btn.classList.add("achada");
        btn.disabled = true;
        const subEl = btn.querySelector("[data-pedra-sub]");
        if (subEl) subEl.textContent = `${T.fator}×${proximoMult}`;

        const dotEl = S.host.querySelector(`[data-trilha-passo="${T.passoAtual}"]`);
        if (dotEl) dotEl.classList.add("feito");

        T.passoAtual++;

        const progEl = S.host.querySelector("[data-trilha-progresso]");
        const acEl = S.host.querySelector("[data-trilha-acertos]");
        if (progEl) progEl.textContent = `${T.passoAtual}/10`;
        if (acEl) acEl.textContent = String(T.passoAtual);

        if (T.passoAtual >= 10) {
            T.finalizado = true;
            T.tempoFinalMs = Math.max(100, Math.round(performance.now() - T.inicioPerf));
            _pararTimerTrilha(S);
            const cronoEl = S.host.querySelector("[data-trilha-cronometro]");
            if (cronoEl) cronoEl.textContent = _formatarTempo(T.tempoFinalMs);
            S.timers.setTimeout(() => {
                if (!S.vivo || S.tela !== "trilha") return;
                _renderizarTrilhaResultado(S);
            }, 340);
            return;
        }

        const proxMult = T.passoAtual + 1;
        const proxAlvo = T.fator * proxMult;
        const alvoEl = S.host.querySelector("[data-trilha-alvo-txt]");
        if (alvoEl) {
            alvoEl.innerHTML = `${proxAlvo} <small>(${T.fator} × ${proxMult})</small>`;
        }
    } else {
        T.erros++;
        _tocarSomCopaApp(S, "somErro");
        const errEl = S.host.querySelector("[data-trilha-erros]");
        if (errEl) errEl.textContent = String(T.erros);

        btn.dataset.erroAnim = "1";
        btn.classList.add("erro");
        S.timers.setTimeout(() => {
            if (!S.vivo) return;
            btn.classList.remove("erro");
            delete btn.dataset.erroAnim;
        }, 460);
    }
}

async function _persistirTrilhaFirebaseECarregarRanking(S, T, precisao, elegivel) {
    const app = S.copaApp;
    const eventoId = S.opts?.eventoId;
    const rankBox = S.host.querySelector("[data-trilha-ranking-res]");
    if (!app || !app.database || !eventoId) {
        if (rankBox) rankBox.innerHTML = "";
        return;
    }

    const nome = app.obterNomeAluno();
    const turma = app.obterTurmaAluno();
    const chaveAluno = (nome && turma) ? app.chaveAluno(nome, turma) : null;
    if (!nome || !turma || !chaveAluno) {
        if (rankBox) rankBox.innerHTML = "";
        return;
    }

    const ehSprint = T.modo === "sprint";
    const perfeito = T.erros === 0;

    // 1) Atualiza progresso da Trilha para Álbum, Medalhas e Painel das 8 Trilhas
    try {
        const refProg = app.database.ref(`copa_maratona/eventos/${eventoId}/trilha_progresso/${chaveAluno}/${T.fator}`);
        await refProg.transaction((cur) => {
            const c = cur || {};
            const totalConcluidas = (Number(c.totalConcluidas) || 0) + 1;
            const zenConcluidas = (Number(c.zenConcluidas) || 0) + (ehSprint ? 0 : 1);
            const sprintConcluidas = (Number(c.sprintConcluidas) || 0) + (ehSprint ? 1 : 0);
            const sprintElegiveis = (Number(c.sprintElegiveis) || 0) + (ehSprint && elegivel ? 1 : 0);
            const perfeitas = (Number(c.perfeitas) || 0) + (perfeito ? 1 : 0);
            const sprintPerfeitas = (Number(c.sprintPerfeitas) || 0) + (ehSprint && perfeito ? 1 : 0);

            let melhorTempoMs = Number(c.melhorTempoMs) || 0;
            if (ehSprint && elegivel && T.tempoFinalMs > 0) {
                melhorTempoMs = melhorTempoMs > 0 ? Math.min(melhorTempoMs, T.tempoFinalMs) : T.tempoFinalMs;
            }

            return {
                fator: T.fator,
                totalConcluidas,
                zenConcluidas,
                sprintConcluidas,
                sprintElegiveis,
                perfeitas,
                sprintPerfeitas,
                melhorTempoMs,
                ultimaData: new Date().toISOString()
            };
        });
    } catch(e) {
        console.warn("[Trilha] Falha ao salvar progresso:", e);
    }

    // 2) Se for Modo Velocidade elegível (>= 80%), tenta gravar no Ranking da Trilha
    if (ehSprint && elegivel) {
        try {
            const refRank = app.database.ref(`copa_maratona/eventos/${eventoId}/trilha_tempos/${T.fator}/${chaveAluno}`);
            await refRank.transaction((atual) => {
                if (atual && Number(atual.tempoMs) > 0 && Number(atual.tempoMs) <= T.tempoFinalMs) return;
                return {
                    nome,
                    turma,
                    fator: T.fator,
                    tempoMs: T.tempoFinalMs,
                    erros: T.erros,
                    precisao,
                    data: new Date().toISOString()
                };
            });
        } catch(e) {
            console.warn("[Trilha] Falha ao salvar ranking:", e);
        }
    }

    // 3) Verifica novas medalhas no Álbum da Maratona
    try {
        await _verificarNovasMedalhas(app, eventoId, chaveAluno);
    } catch(e) {}

    // 4) Renderiza Top 5 Geral e Top 5 da Turma no resultado (apenas Modo Velocidade)
    if (!rankBox) return;
    if (!ehSprint) {
        rankBox.innerHTML = "";
        return;
    }

    if (!elegivel) {
        rankBox.innerHTML = `
            <div style="margin:10px 0 14px; padding:11px 12px; border-radius:10px; background:rgba(239,68,68,0.12); border:1px solid rgba(239,68,68,0.4); color:#fca5a5; font-size:12.5px; line-height:1.45; text-align:left;">
                🎯 <strong>Fora do Ranking desta tentativa:</strong> para entrar no Ranking da Trilha do ${T.fator} é preciso <strong>≥ 80% de precisão</strong> (máximo 2 erros). Tente novamente com mais calma!
            </div>`;
        return;
    }

    try {
        const snap = await app.database.ref(`copa_maratona/eventos/${eventoId}/trilha_tempos/${T.fator}`).once("value");
        if (!S.vivo || S.tela !== "trilha") return;
        const dados = snap.val() || {};
        const lista = Object.values(dados).filter(r => r && r.tempoMs > 0).sort((a, b) => a.tempoMs - b.tempoMs);
        if (!lista.length) { rankBox.innerHTML = ""; return; }

        const listaTurma = lista.filter(r => String(r.turma) === String(turma));
        const renderTop = (arr, titulo) => {
            if (!arr.length) return "";
            const rows = arr.slice(0, 5).map((m, i) => {
                const ehVoce = _normNomeMaratona(m.nome) === _normNomeMaratona(nome) && String(m.turma) === String(turma);
                const med = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}º`;
                return `<div class="top5-turma-item ${ehVoce ? "minha-posicao" : ""}">
                    <span>${med} ${_escapeHtml(_nomePublicoMaratona(m.nome).split(" ")[0])} <small>(${_escapeHtml(m.turma)})</small>${ehVoce ? " ← Você" : ""}</span>
                    <span class="top5-turma-tempo">${_formatarTempo(m.tempoMs)}</span>
                </div>`;
            }).join("");
            const idxMeu = arr.findIndex(m => _normNomeMaratona(m.nome) === _normNomeMaratona(nome) && String(m.turma) === String(turma));
            const extraMeu = (idxMeu >= 5)
                ? `<div class="top5-turma-item minha-posicao" style="border-top:1px dashed rgba(255,255,255,.2); border-radius:0; margin-top:4px;">
                    <span>${idxMeu + 1}º ${_escapeHtml(_nomePublicoMaratona(nome).split(" ")[0])} <small>(${_escapeHtml(turma)})</small></span>
                    <span class="top5-turma-tempo">${_formatarTempo(arr[idxMeu].tempoMs)}</span>
                </div>` : "";
            return `<div class="top5-turma-injetado" style="margin-bottom:10px;"><div class="top5-turma-header">${_escapeHtml(titulo)}</div><div class="top5-turma-list">${rows}${extraMeu}</div></div>`;
        };

        rankBox.innerHTML = renderTop(lista, `🏆 TOP 5 GERAL · TRILHA DO ${T.fator}`) + renderTop(listaTurma, `🏫 TOP 5 DA SUA TURMA (${turma})`);
    } catch(e) {
        rankBox.innerHTML = "";
    }
}

function _renderizarTrilhaResultado(S) {
    const container = S.host.querySelector('[data-tela="trilha"]');
    const T = S.trilha;
    if (!container || !T || !S.vivo) return;

    const totalTent = 10 + T.erros;
    const precisao = totalTent > 0 ? (10 / totalTent) : 1;
    const precisaoPct = Math.round(precisao * 100);
    const ehSprint = T.modo === "sprint";
    const elegivel = T.erros <= 2;

    let ehNovoRecorde = false;
    let melhorMs = null;
    if (ehSprint && elegivel) {
        ehNovoRecorde = _salvarRecordeLocalTrilha(S, T.fator, T.tempoFinalMs);
        melhorMs = _obterRecordeLocalTrilha(S, T.fator);
    } else if (ehSprint) {
        melhorMs = _obterRecordeLocalTrilha(S, T.fator);
    }

    if (ehNovoRecorde) {
        _tocarSomCopaApp(S, "somNovoRecorde");
        if (window.maratonaDispararFogos) window.maratonaDispararFogos(3);
    } else {
        _tocarSomCopaApp(S, "somConclusao");
        if (T.erros === 0 && window.maratonaDispararFogos) window.maratonaDispararFogos(2);
    }

    const app = S.copaApp;
    if (app && typeof window.registrarOfensivaDia === "function") {
        try {
            const n = app.obterNomeAluno();
            const t = app.obterTurmaAluno();
            if (n && t) Promise.resolve(window.registrarOfensivaDia(n, t)).catch(() => {});
        } catch(e) {}
    }

    const seqHtml = Array.from({ length: 10 }, (_, idx) => {
        const v = T.fator * (idx + 1);
        return `<span class="trilha-seq-chip">${v}</span>`;
    }).join('<span class="trilha-seq-seta">→</span>');

    const blocoTempoHtml = ehSprint
        ? `
            <div class="maratona-resultado-total" style="margin:12px 0;">
                <div class="maratona-resultado-total-rotulo">Tempo na Trilha (Velocidade)</div>
                <div class="maratona-resultado-total-valor">${_formatarTempo(T.tempoFinalMs)}</div>
                ${ehNovoRecorde
                    ? `<div style="margin-top:6px; font-size:12.5px; font-weight:900; color:#6ee7b7;">🔥 Novo Recorde Pessoal na Tabuada do ${T.fator}!</div>`
                    : (melhorMs ? `<div style="margin-top:6px; font-size:12px; color:#94a3b8;">Seu recorde na do ${T.fator}: <strong style="color:#fde047;">${_formatarTempo(melhorMs)}</strong></div>` : "")}
            </div>
        `
        : `
            <div style="margin:12px 0; padding:12px; border-radius:10px; background:rgba(16,185,129,0.12); border:1px solid rgba(16,185,129,0.35); color:#6ee7b7; font-size:13px; font-weight:700;">
                🧘 Modo Estudo concluído! Você percorreu toda a sequência do ${T.fator} com calma.
            </div>
        `;

    const proxFator = T.fator >= 9 ? 2 : T.fator + 1;

    container.innerHTML = `
        <div class="maratona-card maratona-card-resultado">
            <div class="maratona-kicker">🧭 TRILHA DOS MÚLTIPLOS · TABUADA DO ${T.fator}</div>
            <h2 class="maratona-titulo">${T.erros === 0 ? "🏆 Trilha Perfeita!" : "🎉 Trilha Concluída!"}</h2>
            ${blocoTempoHtml}
            <div class="trilha-resumo-stats">
                <div class="trilha-stat-box"><span>✅ Sequência</span><strong>10/10</strong></div>
                <div class="trilha-stat-box"><span>❌ Erros</span><strong>${T.erros}</strong></div>
                <div class="trilha-stat-box"><span>🎯 Precisão</span><strong>${precisaoPct}%</strong></div>
            </div>

            <div data-trilha-ranking-res>${ehSprint ? '<div class="maratona-ranking-loading">⏳ Salvando marca e buscando Top 5...</div>' : ''}</div>

            <div class="trilha-seq-box">
                <div class="trilha-seq-titulo">Sequência completa conquistada (${T.fator}×1 até ${T.fator}×10):</div>
                <div class="trilha-seq-lista">${seqHtml}</div>
            </div>

            <div class="trilha-acoes-fim">
                <button type="button" class="maratona-btn-comecar" data-trilha-repetir>🔁 Jogar do ${T.fator} de novo</button>
                <button type="button" class="maratona-btn-trilha" data-trilha-proxima>➡️ Próxima: Tabuada do ${proxFator}</button>
                <button type="button" class="maratona-btn-ver-ranking" data-trilha-config>⚙️ Trocar tabuada / modo</button>
                <button type="button" class="maratona-btn-voltar-secundario" data-trilha-maratona>🏁 Ir para a Maratona Oficial</button>
            </div>
        </div>
    `;

    container.querySelector("[data-trilha-repetir]")?.addEventListener("click", () => _iniciarTrilhaJogo(S, T.fator, T.modo));
    container.querySelector("[data-trilha-proxima]")?.addEventListener("click", () => {
        S.trilhaConfig.fator = proxFator;
        _iniciarTrilhaJogo(S, proxFator, T.modo);
    });
    container.querySelector("[data-trilha-config]")?.addEventListener("click", () => _renderizarTrilhaConfig(S));
    container.querySelector("[data-trilha-maratona]")?.addEventListener("click", () => _mostrarTela(S, "selecao"));

    _persistirTrilhaFirebaseECarregarRanking(S, T, precisao, elegivel);
}
// ▲▲▲ FIM [M.04]

// ▼▼▼ [M.05] Motor do jogo (fluxo, cronômetro, punição, DNF) ─ INÍCIO ───
function _mostrarTela(S, tela) {
    if (!S.vivo) return;
    S.tela = tela;
    S.host.querySelectorAll("[data-tela]").forEach(el => { el.classList.toggle("hidden", el.dataset.tela !== tela); });
    const app = S.host.querySelector(".maratona-app");
    if (app) app.dataset.estado = tela;
}

function _iniciarJogo(S) {
    if (!S.vivo) return;
    const cfg = S.modalidadeCfg || _obterConfigModalidade(S.modalidade);
    S.perguntasPorBloco = cfg.perguntasPorBloco;
    S.totalPerguntas = cfg.totalPerguntas;
    S.deck = _gerarDeckSequencial(cfg.id);
    S.blocoAtual = 0; S.indiceNoBloco = 0; S.temposBlocos = []; S.errosTropecos = []; S.bonecoX = 20; S.saindo = false;
    S.sequenciaAtual = 0; S.maxSequencia = 0;
    
    S.mapStats = {}; 
    S.tempoInicioConta = 0;
    S.somaReacaoBlocoMs = 0;
    S.somaReacaoCorretasMs = 0;
    S.totalAcertos = 0;
    S.emTransicao = false;

    _mostrarTela(S, "jogo");
    _renderizarTelaJogo(S);
    _iniciarBloco(S);
}

function _iniciarBloco(S) {
    if (!S.vivo) return;
    S.inicioBlocoPerf = performance.now();
    S.tempoPausadoMs = 0; S.pausadoEmPerf = null; S.pausado = false;
    S.somaReacaoBlocoMs = 0; S.emTransicao = false; S.tempoInicioConta = 0;
    _atualizarPerguntaNaTela(S);
    _iniciarCronometro(S);
    _atualizarPista(S);
}

function _iniciarCronometro(S) {
    _pararCronometro(S);
    if (!S.vivo) return;
    S.cronoInterval = setInterval(() => { if (!S.vivo || S.pausado) return; _atualizarDisplayCronometro(S); }, 50);
    _atualizarDisplayCronometro(S);
}

function _pararCronometro(S) {
    if (S.cronoInterval) { clearInterval(S.cronoInterval); S.cronoInterval = null; }
}

function _tempoBlocoAtual(S) {
    const base = Number(S.somaReacaoBlocoMs) || 0;
    if (S.pausado || S.emTransicao || !S.tempoInicioConta) return base;
    return Math.max(0, base + Math.max(0, performance.now() - S.tempoInicioConta));
}

function _pausarCronometro(S) {
    if (S.pausado) return;
    if (!S.emTransicao && S.tempoInicioConta) {
        S.somaReacaoBlocoMs = (S.somaReacaoBlocoMs || 0) + Math.max(0, performance.now() - S.tempoInicioConta);
        S.emTransicao = true;
    }
    S.pausado = true; S.pausadoEmPerf = performance.now();
    _pararCronometro(S); _atualizarDisplayCronometro(S);
}

function _atualizarDisplayCronometro(S) {
    if (!S.vivo) return;
    const el = S.host.querySelector("[data-cronometro]");
    if (el) el.textContent = _formatarTempo(_tempoBlocoAtual(S));
}

function _renderizarTelaJogo(S) {
    const container = S.host.querySelector('[data-tela="jogo"]');
    if (!container) return;
    container.innerHTML = `
        <div class="maratona-hud">
            <div class="maratona-hud-bloco" data-hud-bloco></div>
            <div class="maratona-hud-tempo" data-cronometro aria-live="off">0.00s</div>
            <button type="button" class="maratona-hud-sair" data-btn-sair>Sair</button>
        </div>
        <div class="maratona-pista" data-pista></div>
        <div class="maratona-pergunta-card" data-pergunta-card></div>
    `;
    const pista = container.querySelector("[data-pista]");
    if (pista) pista.innerHTML = _renderizarPistaHTML(S);
    const btnSair = container.querySelector("[data-btn-sair]");
    if (btnSair) btnSair.addEventListener("click", () => _abrirModalSair(S));
}

function _atualizarPerguntaNaTela(S) {
    if (!S.vivo) return;
    const porBloco = S.perguntasPorBloco || PERGUNTAS_POR_BLOCO_PADRAO;
    const idx = S.blocoAtual * porBloco + S.indiceNoBloco;
    const pergunta = S.deck[idx];
    if (!pergunta) return;

    const cfg = S.modalidadeCfg || _obterConfigModalidade(S.modalidade);
    const blocoCfg = cfg.blocos[S.blocoAtual];
    const blocoRotulo = blocoCfg ? ` <span class="maratona-hud-fator">(${_escapeHtml(blocoCfg.rotuloCurto)})</span>` : "";

    const hud = S.host.querySelector("[data-hud-bloco]");
    if (hud) hud.innerHTML = `Bloco <strong>${S.blocoAtual + 1}/${TOTAL_BLOCOS}</strong>${blocoRotulo} · Pergunta <strong>${S.indiceNoBloco + 1}/${porBloco}</strong>`;

    const distratoresMax = cfg.distratoresMax || 100;
    const distratores = _gerarDistratores(pergunta.fA, pergunta.fB, pergunta.resposta, 3, distratoresMax);
    const opcoes = [pergunta.resposta, ...distratores];
    for (let i = opcoes.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [opcoes[i], opcoes[j]] = [opcoes[j], opcoes[i]]; }

    const card = S.host.querySelector("[data-pergunta-card]");
    if (!card) return;
    
    S.tempoInicioConta = performance.now();
    S.emTransicao = false;

    card.innerHTML = `
        <div class="maratona-pergunta">${pergunta.fA} × ${pergunta.fB} = ?</div>
        <div class="maratona-opcoes">${opcoes.map(v => `<button type="button" class="maratona-opcao" data-valor="${v}">${v}</button>`).join("")}</div>
    `;
    card.querySelectorAll(".maratona-opcao").forEach(btn => {
        btn.addEventListener("click", () => _responder(S, Number(btn.dataset.valor), btn));
    });
}

function _desabilitarOpcoes(S) {
    S.host.querySelectorAll(".maratona-opcao").forEach(b => { b.disabled = true; });
}

function _responder(S, valor, btn) {
    if (!S.vivo || S.tela !== "jogo" || S.saindo) return;
    const porBloco = S.perguntasPorBloco || PERGUNTAS_POR_BLOCO_PADRAO;
    const idx = S.blocoAtual * porBloco + S.indiceNoBloco;
    const pergunta = S.deck[idx];
    if (!pergunta) return;

    _desabilitarOpcoes(S);
    const acertou = valor === pergunta.resposta;
    const tempoResposta = Math.max(0, performance.now() - S.tempoInicioConta);
    S.emTransicao = true;
    S.somaReacaoBlocoMs = (S.somaReacaoBlocoMs || 0) + tempoResposta;

    if (acertou) {
        S.sequenciaAtual++;
        S.maxSequencia = Math.max(S.maxSequencia, S.sequenciaAtual);
        S.totalAcertos = (S.totalAcertos || 0) + 1;
        S.somaReacaoCorretasMs = (S.somaReacaoCorretasMs || 0) + tempoResposta;
    } else {
        S.sequenciaAtual = 0;
    }
    _atualizarDisplayCronometro(S);

    const chaveOp = `${pergunta.fA}x${pergunta.fB}`;
    if (!S.mapStats[chaveOp]) S.mapStats[chaveOp] = { respostas: [] };
    S.mapStats[chaveOp].respostas.push({ acertou, tempo: tempoResposta });

    if (acertou) {
        if (btn) btn.classList.add("certo");
        _tocarSomCopaApp(S, "somAcerto");
        _animarBonecoAvancar(S);
        S.indiceNoBloco++;

        if (S.indiceNoBloco >= porBloco) { _completarBloco(S); return; }
        S.timers.setTimeout(() => { if (!S.vivo) return; _atualizarPerguntaNaTela(S); }, 350);
    } else {
        if (btn) btn.classList.add("errado");
        _tocarSomCopaApp(S, "somErro");
        
        S.errosTropecos.push({ 
            bloco: S.blocoAtual, 
            indiceGlobal: idx, 
            fA: pergunta.fA, 
            fB: pergunta.fB, 
            resposta: pergunta.resposta, 
            respostaDada: valor 
        });
        
        if (S.indiceNoBloco > 0) S.indiceNoBloco--;
        _animarBonecoTropecar(S);
        S.timers.setTimeout(() => { if (!S.vivo) return; _atualizarPerguntaNaTela(S); }, 750);
    }
}

function _completarBloco(S) {
    if (!S.vivo) return;
    _pausarCronometro(S);
    const tempo = _tempoBlocoAtual(S);
    S.temposBlocos[S.blocoAtual] = tempo;
    _animarBonecoPulo(S);
    S.timers.setTimeout(() => {
        if (!S.vivo) return;
        _mostrarTela(S, "checkpoint");
        _renderizarCheckpoint(S, tempo);
    }, 700);
}

function _continuarProximoBloco(S) {
    if (!S.vivo) return;
    if (S.blocoAtual >= TOTAL_BLOCOS - 1) { _renderizarResultado(S); return; }
    S.blocoAtual++; S.indiceNoBloco = 0;
    _mostrarTela(S, "jogo"); _iniciarBloco(S);
}

function _abrirModalSair(S) {
    if (S.saindo) return;
    const confirmou = window.confirm("Sair da maratona?\n\nO progresso atual NÃO será salvo como partida completa.\nVocê aparecerá como DNF no ranking geral.");
    if (!confirmou) return;

    S.saindo = true; _pausarCronometro(S);
    S.host.querySelectorAll("button").forEach(b => { b.disabled = true; });

    let tempoAtualBloco = 0;
    if (S.inicioBlocoPerf) tempoAtualBloco = _tempoBlocoAtual(S);
    const temposBlocos = [...S.temposBlocos];
    temposBlocos[S.blocoAtual] = tempoAtualBloco;
    const tempoTotal = temposBlocos.reduce((s, t) => s + (Number(t) || 0), 0);

    // Passa explicitamente que o número de blocos completos é o índice atual (0 = nenhum completo)
    _salvarResultadoFirebase(S, temposBlocos, tempoTotal, "dnf", "saiu", S.blocoAtual).finally(() => {
        if (S.opts.onSair) { try { S.opts.onSair(); } catch (e) {} }
        try { S.controller.destroy(); } catch (e) {}
    });
}

function _tocarSomCopaApp(S, nome) {
    const app = S.copaApp;
    if (!app || typeof app[nome] !== "function") return;
    try { app[nome](); } catch (e) {}
}

function _acionarVerRankingCompleto(S, parametros) {
    if (!S.vivo) return;
    if (!S.opts.onVerRanking) { console.warn("[Maratona] onVerRanking não configurado."); return; }
    const payload = Object.assign({ escopo: "geral", metrica: "tempo", modalidade: S.modalidade }, parametros || {});
    try { S.opts.onVerRanking(payload); } catch(e) {}
}

function _sairDoCheckpointParaRanking(S) {
    if (!S.vivo || S.saindo) return;
    const b4Feito = S.temposBlocos && S.temposBlocos[3] !== undefined && S.temposBlocos[3] !== null;
    if (b4Feito) { _sairDoResultadoParaRanking(S); return; }

    const numBloco = S.blocoAtual + 1;
    const blocosConcluidos = S.blocoAtual + 1;
    const ok = window.confirm(`Ver o ranking completo do Bloco ${numBloco}?\n\n⚠️ Você vai SAIR da maratona agora.\n✅ Os ${blocosConcluidos} bloco(s) já concluído(s) foram salvos.\n❌ O Bloco ${numBloco} não será completado (a corrida conta como DNF).`);
    if (!ok) return;

    _pausarCronometro(S); S.saindo = true;
    S.host.querySelectorAll("button").forEach(b => { b.disabled = true; });
    const temposBlocos = [...S.temposBlocos];
    const tempoTotal = temposBlocos.reduce((s, t) => s + (Number(t) || 0), 0);

    // Passa que ele concluiu o bloco atual (blocoAtual + 1)
    _salvarResultadoFirebase(S, temposBlocos, tempoTotal, "dnf", "ver_ranking", S.blocoAtual + 1).finally(() => {
        _acionarVerRankingCompleto(S, { escopo: "geral", metrica: "barreira", bloco: `b${numBloco}`, modalidade: S.modalidade });
        try { S.controller.destroy(); } catch(e) {}
    });
}

function _sairDoResultadoParaRanking(S) {
    if (!S.vivo || S.saindo) return;
    S.saindo = true;
    _acionarVerRankingCompleto(S, { escopo: "geral", metrica: "tempo", modalidade: S.modalidade });
    try { S.controller.destroy(); } catch(e) {}
}
// ▲▲▲ FIM [M.05]


// ▼▼▼ [M.06] Pista visual (SVG + boneco + barreiras) ─────────── INÍCIO ───
const PISTA_X_INICIO = 20;
const PISTA_X_FIM = 380;
const PISTA_LARGURA = PISTA_X_FIM - PISTA_X_INICIO;

function _xParaProgresso(progresso) { return PISTA_X_INICIO + Math.max(0, Math.min(1, progresso)) * PISTA_LARGURA; }
function _progressoAtual(S) {
    const porBloco = S.perguntasPorBloco || PERGUNTAS_POR_BLOCO_PADRAO;
    const total = S.totalPerguntas || (TOTAL_BLOCOS * porBloco);
    const idx = S.blocoAtual * porBloco + Math.min(S.indiceNoBloco, porBloco);
    return idx / total;
}

function _renderizarPistaHTML(S) {
    const barreirasX = [ PISTA_X_INICIO + PISTA_LARGURA * 0.25, PISTA_X_INICIO + PISTA_LARGURA * 0.50, PISTA_X_INICIO + PISTA_LARGURA * 0.75, PISTA_X_FIM ];
    const barreiras = barreirasX.map((x, i) => `<rect class="pista-barreira" data-barreira="${i}" x="${(x - 3).toFixed(1)}" y="55" width="6" height="30" rx="1.5"/>`).join("");
    const bonecoX = S.bonecoX != null ? S.bonecoX : PISTA_X_INICIO;
    return `
        <svg viewBox="0 0 400 100" class="maratona-pista-svg" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Pista da maratona">
            <line x1="${PISTA_X_INICIO}" y1="70" x2="${PISTA_X_FIM}" y2="70" class="pista-trilha"/>
            <line x1="${PISTA_X_INICIO}" y1="58" x2="${PISTA_X_INICIO}" y2="82" class="pista-linha-inicio"/>
            ${barreiras}
            <text x="${PISTA_X_FIM + 4}" y="52" text-anchor="middle" class="pista-chegada">🏁</text>
            <g class="pista-boneco-posicao" data-boneco transform="translate(${bonecoX.toFixed(1)}, 0)">
                <g class="pista-boneco-animacao">
                    <circle cx="0" cy="55" r="8"/><line x1="0" y1="63" x2="0" y2="75"/><line x1="-4" y1="72" x2="4" y2="72"/>
                </g>
            </g>
        </svg>
    `;
}

function _atualizarPista(S) {
    if (!S.vivo) return;
    S.host.querySelectorAll("[data-barreira]").forEach(el => { el.classList.toggle("concluida", S.temposBlocos[Number(el.dataset.barreira)] != null); });
    const alvoX = _xParaProgresso(_progressoAtual(S));
    if (Math.abs(alvoX - (S.bonecoX || PISTA_X_INICIO)) > 0.5) _animarBonecoPara(S, alvoX, 400);
}

function _animarBonecoPara(S, targetX, duracao) {
    if (!S.vivo) return;
    const boneco = S.host.querySelector("[data-boneco]");
    if (!boneco) { S.bonecoX = targetX; return; }
    const reduzido = (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const inicioX = S.bonecoX != null ? S.bonecoX : PISTA_X_INICIO;
    if (reduzido || Math.abs(targetX - inicioX) < 0.5) { S.bonecoX = targetX; boneco.setAttribute("transform", `translate(${targetX.toFixed(1)}, 0)`); return; }
    const t0 = performance.now();
    function tick(agora) {
        if (!S.vivo) return;
        const t = Math.min(1, (agora - t0) / duracao);
        const eased = 1 - Math.pow(1 - t, 3);
        boneco.setAttribute("transform", `translate(${(inicioX + (targetX - inicioX) * eased).toFixed(1)}, 0)`);
        if (t < 1) requestAnimationFrame(tick); else S.bonecoX = targetX;
    }
    requestAnimationFrame(tick);
}

function _animarClasseTemporaria(S, seletor, classe, duracaoMs) {
    if (!S.vivo) return;
    const el = S.host.querySelector(seletor);
    if (!el) return;
    el.classList.remove(classe); void el.offsetWidth; el.classList.add(classe);
    S.timers.setTimeout(() => { if (!S.vivo) return; const el2 = S.host.querySelector(seletor); if (el2) el2.classList.remove(classe); }, duracaoMs);
}
function _animarBonecoAvancar(S) { _atualizarPista(S); _animarClasseTemporaria(S, "[data-boneco] .pista-boneco-animacao", "avancando", 420); }
function _animarBonecoTropecar(S) { _atualizarPista(S); _animarClasseTemporaria(S, "[data-boneco] .pista-boneco-animacao", "tropecando", 650); }
function _animarBonecoPulo(S) { _animarClasseTemporaria(S, "[data-boneco] .pista-boneco-animacao", "pulando", 750); }
// ▲▲▲ FIM [M.06]


// ▼▼▼ [M.07] Tela de checkpoint (pulo de barreira) ─────────────── INÍCIO ───
function _renderizarCheckpoint(S, tempo) {
    const container = S.host.querySelector('[data-tela="checkpoint"]');
    if (!container) return;
    
    const cfg = S.modalidadeCfg || _obterConfigModalidade(S.modalidade);
    const blocoCfg = cfg.blocos[S.blocoAtual];
    const isUltimo = S.blocoAtual >= TOTAL_BLOCOS - 1;
    const rotuloBtn = isUltimo ? "🏁 Finalizar maratona" : "▶ Continuar";
    const blocoId = `b${S.blocoAtual + 1}`;
    const numBloco = S.blocoAtual + 1;
    
    _tocarSomCopaApp(S, "somConclusao");

    const btnVerRankingHtml = (S.opts.onVerRanking && !isUltimo)
        ? `<button type="button" class="maratona-btn-ver-ranking" data-btn-ver-ranking disabled>🏆 Ver ranking completo do Bloco ${numBloco}</button>`
        : "";

    container.innerHTML = `
        <div class="maratona-card maratona-card-checkpoint">
            <div class="maratona-kicker">🚧 BARREIRA ${numBloco} DE ${TOTAL_BLOCOS} · ${_escapeHtml(cfg.nomeCurto.toUpperCase())}</div>
            <h2 class="maratona-titulo">Bloco ${numBloco} concluído!${blocoCfg ? ` <small style="display:block;font-size:13px;font-weight:700;color:#94a3b8;margin-top:4px;">${_escapeHtml(blocoCfg.rotulo)}</small>` : ""}</h2>
            <div class="maratona-checkpoint-tempo">
                <div class="maratona-checkpoint-tempo-rotulo">Tempo parcial</div>
                <div class="maratona-checkpoint-tempo-valor">${_formatarTempo(tempo)}</div>
            </div>
            <div class="maratona-checkpoint-ranking" data-checkpoint-ranking>
                <div class="maratona-ranking-loading">⏳ Calculando posição...</div>
            </div>
            <button type="button" class="maratona-btn-continuar" data-btn-continuar disabled>${rotuloBtn} (aguarde...)</button>
            ${btnVerRankingHtml}
        </div>
    `;

    const btn = container.querySelector("[data-btn-continuar]");
    const btnVer = container.querySelector("[data-btn-ver-ranking]");
    
    S.timers.setTimeout(() => {
        if (!S.vivo) return;
        if (btn) { btn.disabled = false; btn.textContent = rotuloBtn; }
        if (btnVer) { btnVer.disabled = false; }
    }, 1200);

    if (btn) btn.addEventListener("click", () => _continuarProximoBloco(S));
    if (btnVer) btnVer.addEventListener("click", () => _sairDoCheckpointParaRanking(S));

    _buscarRankingBloco(S, blocoId, tempo, numBloco);
}

async function _buscarRankingBloco(S, blocoId, novoTempo, numBloco) {
    const container = S.host.querySelector("[data-checkpoint-ranking]");
    if (!container) return;
    const app = S.copaApp;
    const nome = app ? app.obterNomeAluno() : null;
    const turma = app ? app.obterTurmaAluno() : null;
    
    if (!app || !app.database || !nome || !turma) {
        container.innerHTML = `<div class="maratona-ranking-erro">Identifique-se para ver o ranking.</div>`;
        return;
    }

    const chaveAluno = app.chaveAluno(nome, turma);
    const cfg = S.modalidadeCfg || _obterConfigModalidade(S.modalidade);
    const baseMod = _baseDadosModalidade(S.opts.eventoId, S.modalidade);

    try {
        const snap = await app.database.ref(`${baseMod}/marcos/${blocoId}`).once('value');
        if (!S.vivo) return;

        const marcos = snap.val() || {};
        let lista = Object.values(marcos).filter(x => x.tempo != null);
        
        lista = lista.filter(x => !(x.nome === nome && x.turma === turma));
        lista.push({ nome, turma, tempo: novoTempo });
        lista.sort((a, b) => a.tempo - b.tempo);

        const index = lista.findIndex(x => x.nome === nome && x.turma === turma);
        const recordeAntigo = marcos[chaveAluno] ? marcos[chaveAluno].tempo : null;
        const bateuRecorde = (recordeAntigo === null || novoTempo < recordeAntigo);

        if (bateuRecorde) {
            S.recordePessoalNovo[blocoId] = novoTempo;
            if (window.maratonaDispararFogos) window.maratonaDispararFogos(3);
        }

        let listaTurma = lista.filter(x => x.turma === turma);

        const gerarRankingHTML = (arr, titulo) => {
            if (arr.length === 0) return '';
            let html = `<div class="top5-turma-injetado"><div class="top5-turma-header">${_escapeHtml(titulo)}</div><div class="top5-turma-list">`;
            arr.slice(0, 5).forEach((m, i) => {
                const ehVoce = (m.nome === nome && m.turma === turma);
                const medalha = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}º`;
                html += `<div class="top5-turma-item ${ehVoce ? 'minha-posicao' : ''}">
                    <span>${medalha} ${_escapeHtml(String(m.nome || '').split(' ')[0])} <small>(${_escapeHtml(m.turma)})</small> ${ehVoce ? '← Você' : ''}</span>
                    <span class="top5-turma-tempo">${_formatarTempo(m.tempo)}</span>
                </div>`;
            });
            if (arr.findIndex(x => x.nome === nome && x.turma === turma) >= 5) {
                html += `<div class="top5-turma-item minha-posicao" style="border-top:1px dashed rgba(255,255,255,.2); border-radius:0; margin-top:4px;">
                    <span>${index + 1}º ${_escapeHtml(String(nome).split(' ')[0])} <small>(${_escapeHtml(turma)})</small></span>
                    <span class="top5-turma-tempo">${_formatarTempo(novoTempo)}</span>
                </div>`;
            }
            html += `</div></div>`;
            return html;
        };

        let html = gerarRankingHTML(lista, `🏆 TOP 5 GERAL - BLOCO ${numBloco} (${cfg.nomeCurto})`);
        html += gerarRankingHTML(listaTurma, `🏫 TOP 5 DA SUA TURMA (${turma})`);

        if (bateuRecorde) {
            html += `<div class="maratona-ranking-posicao destaque" style="margin-top: 10px; background:rgba(16,185,129,0.15); border-color:#10b981; color:#6ee7b7;"><span class="maratona-ranking-icone">🔥</span><span>Novo Recorde Pessoal!</span></div>`;
        }
        container.innerHTML = html;
    } catch (e) {
        if (!S.vivo) return;
        container.innerHTML = `<div class="maratona-ranking-erro">Ranking offline.</div>`;
    }
}
// ▲▲▲ FIM [M.07]


// ▼▼▼ [M.08] Tela de resultado final ───────────────────────────── INÍCIO ───
async function _renderizarResultado(S) {
    if (!S.vivo) return;
    _mostrarTela(S, "resultado");
    const container = S.host.querySelector('[data-tela="resultado"]');
    if (!container) return;
    
    _tocarSomCopaApp(S, "somConclusao");
    if (window.maratonaDispararFogos) window.maratonaDispararFogos(5);

const cfg = S.modalidadeCfg || _obterConfigModalidade(S.modalidade);
    const tempoTotal = S.temposBlocos.reduce((s, t) => s + (Number(t) || 0), 0);
    const mediaAcertosMs = (S.totalAcertos > 0) ? Math.round((S.somaReacaoCorretasMs || 0) / S.totalAcertos) : 0;
    const mediaAcertosHtml = mediaAcertosMs > 0
        ? `<div style="font-size:12.5px; color:#94a3b8; font-weight:700; margin-top:4px;">⚡ Média dos acertos: ${_formatarTempo(mediaAcertosMs)}/conta</div>`
        : "";
    
    const btnVerRankingHtml = S.opts.onVerRanking ? `<button type="button" class="maratona-btn-ver-ranking-destaque" data-btn-ver-ranking>🏆 Ver ranking completo</button>` : "";
    const gridStyle = S.opts.onVerRanking ? "" : "grid-template-columns: 1fr;";
    
    container.innerHTML = `
        <div class="maratona-card maratona-card-resultado">
            <div class="maratona-kicker">🏁 MARATONA CONCLUÍDA · ${_escapeHtml(cfg.nomeCurto.toUpperCase())}</div>
            <h2 class="maratona-titulo">Você cruzou a linha!</h2>
            <div class="maratona-resultado-total"><div class="maratona-resultado-total-rotulo">Tempo Total (${_escapeHtml(cfg.nome)})</div><div class="maratona-resultado-total-valor">${_formatarTempo(tempoTotal)}</div>${mediaAcertosHtml}</div>
            <div class="maratona-resultado-ranking" data-resultado-ranking><div class="maratona-ranking-loading">⏳ Salvando tempo e buscando posição...</div></div>
            <div class="maratona-resultado-bloco">
                <div class="maratona-resultado-subtitulo">Tempos e Posições por bloco</div>
                <div class="maratona-resultado-lista" id="maratona-lista-blocos-res" style="display:flex; flex-direction:column; gap:8px;">
                    ${S.temposBlocos.map((t, i) => {
                        const blocoCfg = cfg.blocos[i];
                        const descBloco = blocoCfg ? blocoCfg.rotulo : `Fator ${i + 2}`;
                        return `<div class="maratona-resultado-linha" id="linha-bloco-${i}"><span style="flex:1;">Bloco ${i + 1} (${_escapeHtml(descBloco)})</span><strong style="color:var(--m-gold); margin-right:12px;">${_formatarTempo(t)}</strong><span class="maratona-posicao-bloco" id="pos-bloco-${i}" style="color:var(--m-cyan); font-weight:800; font-size:12px;">⏳...</span></div>`;
                    }).join("")}
                </div>
            </div>
            ${_renderizarTropecos(S.errosTropecos)}
            ${_renderizarDicaTrilhaTropeco(S.errosTropecos)}
            <div class="maratona-resultado-acoes" style="${gridStyle}">${btnVerRankingHtml}<button type="button" class="maratona-btn-voltar-secundario" data-btn-voltar>🏠 Voltar ao início</button></div>
        </div>
    `;

    const btnAquecerTrilha = container.querySelector("[data-btn-aquecer-trilha]");
    if (btnAquecerTrilha) {
        btnAquecerTrilha.addEventListener("click", () => {
            const fatorAlvo = Number(btnAquecerTrilha.dataset.fatorAlvo) || 2;
            _abrirTelaTrilhaSelecao(S, fatorAlvo);
        });
    }

    const btnVoltar = container.querySelector("[data-btn-voltar]");
    if (btnVoltar) btnVoltar.addEventListener("click", () => {
        if (S.opts.onFinalizar) { try { S.opts.onFinalizar({ eventoId: S.opts.eventoId, modalidade: S.modalidade, temposBlocos: S.temposBlocos.slice(), tempoTotal }); } catch (e) {} }
        if (S.opts.onSair) { try { S.opts.onSair(); } catch (e) {} }
        try { S.controller.destroy(); } catch (e) {}
    });
    const btnVerRanking = container.querySelector("[data-btn-ver-ranking]");
    if (btnVerRanking) btnVerRanking.addEventListener("click", () => _sairDoResultadoParaRanking(S));

 // Passa TOTAL_BLOCOS explicitamente
    const resSalvar = await _salvarResultadoFirebase(S, S.temposBlocos, tempoTotal, "completo", null, TOTAL_BLOCOS);
    if (resSalvar && Array.isArray(resSalvar.novosRecordesOps) && resSalvar.novosRecordesOps.length > 0) {
        _exibirBannerRecordesOpsMaratona(S, resSalvar.novosRecordesOps, resSalvar.mapaRecordesOps);
    }
    _buscarRankingGeral(S, tempoTotal);
    _buscarPosicoesBlocos(S);
}

async function _buscarPosicoesBlocos(S) {
    const app = S.copaApp;
    const nome = app ? app.obterNomeAluno() : null;
    const turma = app ? app.obterTurmaAluno() : null;
    if (!app || !app.database || !nome || !turma) return;

    const baseMod = _baseDadosModalidade(S.opts.eventoId, S.modalidade);

    try {
        const snap = await app.database.ref(`${baseMod}/marcos`).once('value');
        if (!S.vivo) return;
        const todosMarcos = snap.val() || {};

        for (let i = 0; i < TOTAL_BLOCOS; i++) {
            const blocoId = `b${i + 1}`;
            const meuTempo = S.temposBlocos[i];
            const marcosBloco = todosMarcos[blocoId] || {};
            let posicao = 1; let total = 0;
            Object.values(marcosBloco).forEach(m => { if (m.tempo != null) { total++; if (m.tempo < meuTempo) posicao++; } });
            total++;

            const posEl = document.getElementById(`pos-bloco-${i}`);
            if (posEl) {
                if (posicao === 1) posEl.innerHTML = `🥇 1º lugar`;
                else if (posicao === 2) posEl.innerHTML = `🥈 2º lugar`;
                else if (posicao === 3) posEl.innerHTML = `🥉 3º lugar`;
                else posEl.innerHTML = `${posicao}º lugar`;
            }
        }
    } catch (e) {
        console.warn("[Maratona] Falha ao buscar posições dos blocos:", e);
        for (let i = 0; i < TOTAL_BLOCOS; i++) { const posEl = document.getElementById(`pos-bloco-${i}`); if (posEl) posEl.innerHTML = `—`; }
    }
}

function _renderizarTropecos(erros) {
    if (!erros || erros.length === 0) return `<div class="maratona-resultado-bloco"><div class="maratona-resultado-subtitulo">Tropeços na corrida</div><div style="background:rgba(16,185,129,0.1); border:1px solid rgba(16,185,129,0.3); color:#6ee7b7; padding:14px; border-radius:10px; font-size:13.5px; font-weight:700; display:flex; align-items:center; gap:8px;"><span>✨</span> Corrida perfeita! Você não cometeu nenhum erro.</div></div>`;
    const lista = erros.map(e => `<div class="maratona-tropeco-item"><span class="maratona-tropeco-op">${e.fA} × ${e.fB}</span><span class="maratona-tropeco-sua">${e.respostaDada}</span><span class="maratona-tropeco-certa">${e.resposta}</span></div>`).join("");
    return `<div class="maratona-resultado-bloco"><div class="maratona-resultado-subtitulo">Tropeços na corrida</div><div class="maratona-tropecos-lista">${lista}</div></div>`;
}

function _renderizarDicaTrilhaTropeco(erros) {
    if (!Array.isArray(erros) || erros.length === 0) return "";
    const contagem = {};
    erros.forEach(e => {
        const f = Number(e.fA);
        if (f >= 2 && f <= 9) contagem[f] = (contagem[f] || 0) + 1;
    });
    const ordenado = Object.entries(contagem).sort((a, b) => b[1] - a[1]);
    if (!ordenado.length) return "";
    const fatorAlvo = Number(ordenado[0][0]);
    const qtd = ordenado[0][1];
    return `
        <div style="margin:10px 0 14px; padding:12px; border-radius:12px; background:rgba(168,85,247,0.12); border:1px solid rgba(168,85,247,0.4); text-align:left;">
            <div style="font-size:12.5px; color:#e9d5ff; line-height:1.45;">
                💡 <strong>Dica de Aquecimento:</strong> você teve ${qtd} tropeço${qtd === 1 ? "" : "s"} na <strong>Tabuada do ${fatorAlvo}</strong>. Pratique a sequência dela antes da próxima tentativa!
            </div>
            <button type="button" class="maratona-btn-trilha" data-btn-aquecer-trilha data-fator-alvo="${fatorAlvo}" style="margin-top:9px; padding:10px 12px; font-size:13px;">
                🧭 Aquecer na Trilha dos Múltiplos do ${fatorAlvo} →
            </button>
        </div>
    `;
}

async function _buscarRankingGeral(S, tempoTotal) {
    const container = S.host.querySelector("[data-resultado-ranking]");
    if (!container) return;
    const app = S.copaApp;
    const nome = app ? app.obterNomeAluno() : null;
    const turma = app ? app.obterTurmaAluno() : null;
    if (!app || !app.database || !nome || !turma) { container.innerHTML = `<div class="maratona-ranking-erro">⚠️ Aluno não identificado.</div>`; return; }

    const cfg = S.modalidadeCfg || _obterConfigModalidade(S.modalidade);
    const baseMod = _baseDadosModalidade(S.opts.eventoId, S.modalidade);

    try {
        const snap = await app.database.ref(`${baseMod}/tempos`).once('value');
        if (!S.vivo) return;
        const tempos = snap.val() || {};
        let lista = Object.values(tempos).filter(x => x.status === 'completo' && x.tempoTotal != null);
        lista.sort((a, b) => a.tempoTotal - b.tempoTotal);
        
        let listaTurma = lista.filter(x => x.turma === turma);

        const gerarRankingHTML = (arr, titulo, isGeral) => {
            if (arr.length === 0) return '';
            let html = `<div class="top5-turma-injetado"><div class="top5-turma-header">${_escapeHtml(titulo)}</div><div class="top5-turma-list">`;
            arr.slice(0, 5).forEach((m, i) => {
                const ehVoce = (m.nome === nome && m.turma === turma);
                const medalha = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}º`;
                html += `<div class="top5-turma-item ${ehVoce ? 'minha-posicao' : ''}">
                    <span>${medalha} ${_escapeHtml(String(m.nome || '').split(' ')[0])} <small>(${_escapeHtml(m.turma)})</small> ${ehVoce ? '← Você' : ''}</span>
                    <span class="top5-turma-tempo">${_formatarTempo(m.tempoTotal)}</span>
                </div>`;
            });
            const index = arr.findIndex(x => x.nome === nome && x.turma === turma);
            if (index >= 5) {
                html += `<div class="top5-turma-item minha-posicao" style="border-top:1px dashed rgba(255,255,255,.2); border-radius:0; margin-top:4px;">
                    <span>${index + 1}º ${_escapeHtml(String(nome).split(' ')[0])} <small>(${_escapeHtml(turma)})</small></span>
                    <span class="top5-turma-tempo">${_formatarTempo(tempoTotal)}</span>
                </div>`;
            }
            html += `</div></div>`;
            return html;
        };

        let html = gerarRankingHTML(lista, `🏆 TOP 5 GERAL (${cfg.nomeCurto})`, true);
        html += gerarRankingHTML(listaTurma, `🏫 TOP 5 DA SUA TURMA (${turma})`, false);
        
        container.innerHTML = html;
    } catch (e) {
        if (!S.vivo) return;
        container.innerHTML = `<div class="maratona-ranking-erro">Ranking offline.</div>`;
    }
}
// ▲▲▲ FIM [M.08]


// ▼▼▼ [M.09] Persistência com compare-before-set ─────── INÍCIO ───
async function _salvarResultadoFirebase(S, temposBlocos, tempoTotal, status, motivoDnf = null, blocosCompletos = 0) {
    const app = S.copaApp;
    if (!app || !app.database) return;
    const nome = app.obterNomeAluno();
    const turma = app.obterTurmaAluno();
    if (!nome || !turma) return;
    const chaveAluno = app.chaveAluno(nome, turma);
    if (!chaveAluno) return;

    const eventoId = S.opts.eventoId;
    const modalidade = _normalizarModalidadeMaratona(S.modalidade);
    const perguntasPorBloco = S.perguntasPorBloco || _obterConfigModalidade(modalidade).perguntasPorBloco;
    const eventoBasePath = `copa_maratona/eventos/${eventoId}`;
    const modalidadeBasePath = _baseDadosModalidade(eventoId, modalidade);

    const promises = [];

    for (let i = 0; i < blocosCompletos; i++) {
        const t = Number(temposBlocos[i]);
        if (!Number.isFinite(t) || t <= 0) continue;
        const blocoId = `b${i + 1}`;
        promises.push(_tentarGravarMarco(app, modalidadeBasePath, blocoId, chaveAluno, t, nome, turma).catch(() => {}));
    }

    promises.push(_tentarGravarTempoTotal(app, modalidadeBasePath, chaveAluno, {
        nome, turma, temposBlocos, tempoTotal, status,
        motivoDnf: (status === "dnf") ? (motivoDnf || "saiu") : null,
        modalidade, perguntasPorBloco
    }).catch(() => {}));

    if (S.mapStats && Object.keys(S.mapStats).length > 0) {
        promises.push(_salvarMapaMaratona(app, eventoBasePath, chaveAluno, S.mapStats).catch(() => {}));
    }

    promises.push(_salvarHistoricoMaratona(app, eventoBasePath, chaveAluno, {
        nome, turma, temposBlocos, tempoTotal, status, motivoDnf,
        errosTropecos: S.errosTropecos,
        blocosCompletos,
        maxSequencia: S.maxSequencia,
        modalidade,
        perguntasPorBloco
    }).catch(() => {}));

    if (typeof window.registrarOfensivaDia === "function") {
        promises.push(Promise.resolve(window.registrarOfensivaDia(nome, turma)).catch(() => {}));
    }
let resumoRecordesOps = { novosRecordesOps: [], mapaRecordesOps: null };
    try { 
        await Promise.all(promises); 
        await _verificarNovasMedalhas(app, eventoId, chaveAluno);
        if (status === "completo" && S.mapStats && Object.keys(S.mapStats).length > 0) {
            resumoRecordesOps = await _processarRecordesOperacoesMaratona(app, eventoBasePath, nome, turma, modalidade, S.mapStats);
        }
    } catch (e) { 
        console.warn("[Maratona] Falha agregada ao salvar resultado:", e); 
    }
    return resumoRecordesOps;
}

function _normNomeMaratona(n) {
    return String(n || "").trim().toLowerCase().replace(/\s+/g, " ");
}

function _nomePublicoMaratona(nome) {
    if (typeof window !== "undefined" && typeof window.obterNomePublico === "function") {
        try { return window.obterNomePublico(nome); } catch(e) {}
    }
    return String(nome || "");
}

function _nomeCurtoMuralMaratona(nome) {
    const pub = _nomePublicoMaratona(nome);
    const partes = String(pub || "").trim().split(/\s+/).filter(Boolean);
    if (!partes.length) return "";
    if (partes.length === 1) return partes[0].slice(0, 9);
    return `${partes[0].slice(0, 8)} ${partes[partes.length - 1].charAt(0).toUpperCase()}.`;
}

async function _processarRecordesOperacoesMaratona(app, eventoBasePath, nome, turma, modalidade, mapStats) {
    if (!app || !app.database || !eventoBasePath || !mapStats) {
        return { novosRecordesOps: [], mapaRecordesOps: null };
    }

    let totalTent = 0;
    let totalAcertos = 0;
    const melhores = {};

    Object.entries(mapStats).forEach(([opKey, data]) => {
        const resps = Array.isArray(data?.respostas) ? data.respostas : [];
        const partes = opKey.split("x");
        const fA = Number(partes[0]);
        const fB = Number(partes[1]);
        if (fA < 2 || fA > 9 || fB < 1 || fB > 10) return;

        resps.forEach(r => {
            totalTent++;
            if (!r || !r.acertou) return;
            totalAcertos++;
            const tempoMs = Math.round(Number(r.tempo) || 0);
            if (tempoMs < 300) return;
            if (!melhores[opKey] || tempoMs < melhores[opKey].tempoMs) {
                melhores[opKey] = {
                    op: opKey,
                    fA,
                    fB,
                    tempoMs,
                    nome,
                    turma,
                    modalidade,
                    data: new Date().toISOString()
                };
            }
        });
    });

    const precisao = totalTent > 0 ? (totalAcertos / totalTent) : 0;
    if (precisao < 0.80) return { novosRecordesOps: [], mapaRecordesOps: null };

    const chaves = Object.keys(melhores);
    if (!chaves.length) return { novosRecordesOps: [], mapaRecordesOps: null };

    const refBase = app.database.ref(`${eventoBasePath}/recordes_operacoes`);
    const snapAtual = await refBase.once("value");
    const mapaAtual = snapAtual.val() || {};

    const batidos = [];
    chaves.forEach(opKey => {
        const cand = melhores[opKey];
        const atual = mapaAtual[opKey];
        const atualMs = atual && Number(atual.tempoMs) > 0 ? Number(atual.tempoMs) : null;
        if (atualMs === null || cand.tempoMs < atualMs) {
            batidos.push({ opKey, cand, atual });
        }
    });

    if (!batidos.length) return { novosRecordesOps: [], mapaRecordesOps: mapaAtual };

    const conquistados = [];
    await Promise.all(batidos.map(async ({ opKey, cand, atual }) => {
        try {
            const txRes = await refBase.child(opKey).transaction(cur => {
                const curMs = cur && Number(cur.tempoMs) > 0 ? Number(cur.tempoMs) : null;
                if (curMs !== null && curMs <= cand.tempoMs) return;
                return cand;
            });
            if (txRes && txRes.committed) {
                mapaAtual[opKey] = txRes.snapshot.val() || cand;
                const mesmoDono = atual && atual.nome &&
                    _normNomeMaratona(atual.nome) === _normNomeMaratona(cand.nome) &&
                    String(atual.turma || "") === String(cand.turma || "");
                conquistados.push({
                    ...cand,
                    anteriorNome: atual?.nome || null,
                    anteriorTempoMs: atual?.tempoMs || null,
                    mesmoDono: !!mesmoDono
                });
            }
        } catch(e) {
            console.warn(`[Maratona] Falha na transação de ${opKey}:`, e);
        }
    }));

    return { novosRecordesOps: conquistados, mapaRecordesOps: mapaAtual };
}

function _exibirBannerRecordesOpsMaratona(S, conquistados, mapaAtual) {
    if (!S || !S.vivo || !S.host || !Array.isArray(conquistados) || !conquistados.length) return;
    const rankEl = S.host.querySelector("[data-resultado-ranking]");
    if (!rankEl || !rankEl.parentNode) return;

    const existing = S.host.querySelector("[data-maratona-recordes-ops]");
    if (existing) existing.remove();

    const app = S.copaApp;
    const nomeAluno = app ? app.obterNomeAluno() : "";
    const turmaAluno = app ? app.obterTurmaAluno() : "";
    const normNome = _normNomeMaratona(nomeAluno);
    const turmaStr = String(turmaAluno || "").trim();

    let totalMeuDominio = 0;
    Object.values(mapaAtual || {}).forEach(reg => {
        if (reg && reg.nome && _normNomeMaratona(reg.nome) === normNome && String(reg.turma || "").trim() === turmaStr) {
            totalMeuDominio++;
        }
    });
    const pctDominio = Math.round((totalMeuDominio / 80) * 100);

    const itensHtml = conquistados.slice(0, 5).map(rec => {
        const tempoStr = (rec.tempoMs / 1000).toFixed(2);
        let detalheAnt = "primeiro recorde da Maratona!";
        if (rec.anteriorTempoMs) {
            const antStr = (rec.anteriorTempoMs / 1000).toFixed(2);
            if (rec.mesmoDono) {
                detalheAnt = `melhorou seu próprio recorde (${antStr}s → ${tempoStr}s)`;
            } else if (rec.anteriorNome) {
                detalheAnt = `superou ${_escapeHtml(_nomePublicoMaratona(rec.anteriorNome))} (${antStr}s)`;
            }
        }
        return `<div style="font-size:12.5px; color:#fef3c7; margin-top:4px;">⚡ <strong>${rec.fA} × ${rec.fB} = ${rec.fA * rec.fB}</strong> em <strong>${tempoStr}s</strong> <small style="color:#fde68a;">(${detalheAnt})</small></div>`;
    }).join("");

    const extraTxt = conquistados.length > 5
        ? `<div style="font-size:11.5px; color:#fde68a; margin-top:4px;">…e mais ${conquistados.length - 5} recorde(s) batido(s) nesta Maratona!</div>`
        : "";

    const banner = document.createElement("div");
    banner.setAttribute("data-maratona-recordes-ops", "1");
    banner.style.cssText = "margin:12px 0; padding:14px; border-radius:12px; border:1px solid rgba(251,191,36,0.55); background:linear-gradient(135deg, rgba(245,158,11,0.16), rgba(168,85,247,0.14)); text-align:left;";
    banner.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
            <span style="font-size:13.5px; font-weight:900; color:#fde047;">👑 ${conquistados.length === 1 ? "Novo Recorde no Mapa de Velocidade!" : `${conquistados.length} Novos Recordes no Mapa de Velocidade!`}</span>
            <span style="font-size:11.5px; font-weight:900; color:#e9d5ff; background:rgba(168,85,247,0.28); border:1px solid rgba(168,85,247,0.5); padding:3px 9px; border-radius:999px;">Você domina ${pctDominio}% (${totalMeuDominio}/80)</span>
        </div>
        ${itensHtml}
        ${extraTxt}
    `;

    rankEl.insertAdjacentElement("afterend", banner);
    _tocarSomCopaApp(S, "somNovoRecorde");
}

async function _salvarMapaMaratona(app, basePath, chaveAluno, mapStats) {
    try {
        const snap = await app.database.ref(`${basePath}/mapas/${chaveAluno}`).once('value');
        let atual = snap.val() || {};
        
        Object.entries(mapStats).forEach(([opKey, data]) => {
            if (!atual[opKey]) atual[opKey] = { historico: [] };
            let hist = atual[opKey].historico || [];
            
            data.respostas.forEach(r => {
                hist.push({ acertou: !!r.acertou, tempo: Number(r.tempo) || 0, data: Date.now() });
            });
            
            if (hist.length > 15) hist = hist.slice(-15);
            atual[opKey].historico = hist;
        });

        await app.database.ref(`${basePath}/mapas/${chaveAluno}`).set(atual);
    } catch (e) {
        console.warn("[Maratona] Falha ao salvar mapa:", e);
    }
}

async function _salvarHistoricoMaratona(app, basePath, chaveAluno, dados) {
    const { nome, turma, temposBlocos, tempoTotal, status, motivoDnf, errosTropecos, blocosCompletos, maxSequencia, modalidade, perguntasPorBloco } = dados;
    const modNorm = _normalizarModalidadeMaratona(modalidade);
    const registro = {
        nome, turma, temposBlocos: temposBlocos.slice(), tempoTotal, status,
        data: new Date().toISOString(),
        modalidade: modNorm,
        perguntasPorBloco: Number(perguntasPorBloco) || _obterConfigModalidade(modNorm).perguntasPorBloco
    };
    
    if (errosTropecos) registro.errosTropecos = errosTropecos;
    if (status === "dnf" && motivoDnf) registro.motivoDnf = motivoDnf;
    registro.blocosCompletos = Math.max(0, Math.min(TOTAL_BLOCOS, Number(blocosCompletos) || 0));
    registro.maxSequencia = Math.max(0, Number(maxSequencia) || 0);

    try { await app.database.ref(`${basePath}/historico/${chaveAluno}`).push(registro); } catch (e) { console.warn("[Maratona] Falha ao gravar histórico:", e); }
}

async function _tentarGravarTempoTotal(app, basePath, chaveAluno, dados) {
    const { nome, turma, temposBlocos, tempoTotal, status, motivoDnf, modalidade, perguntasPorBloco } = dados;
    const modNorm = _normalizarModalidadeMaratona(modalidade);
    const novoCompleto = (status === "completo");

    const registroNovo = {
        nome, turma, temposBlocos: temposBlocos.slice(), tempoTotal,
        data: new Date().toISOString(), status,
        modalidade: modNorm,
        perguntasPorBloco: Number(perguntasPorBloco) || _obterConfigModalidade(modNorm).perguntasPorBloco
    };
    if (novoCompleto) delete registroNovo.motivoDnf;
    else if (motivoDnf) registroNovo.motivoDnf = motivoDnf;

    try {
        const ref = app.database.ref(`${basePath}/tempos/${chaveAluno}`);
        await ref.transaction((atual) => {
            if (!atual) return registroNovo;
            const atualCompleto = atual.status === "completo";
            const tempoAtual = Number(atual.tempoTotal) || 0;
            if (novoCompleto && !atualCompleto) return registroNovo;
            if (novoCompleto && atualCompleto) { if (tempoTotal < tempoAtual) return registroNovo; return; }
            if (!novoCompleto && atualCompleto) return;
            return registroNovo;
        });
    } catch (e) { console.warn("[Maratona] Falha ao gravar tempo total:", e); }
}

async function _tentarGravarMarco(app, basePath, blocoId, chaveAluno, novoTempo, nome, turma) {
    try {
        const ref = app.database.ref(`${basePath}/marcos/${blocoId}/${chaveAluno}`);
        await ref.transaction((atual) => {
            if (atual && Number(atual.tempo) <= novoTempo) return;
            return { tempo: novoTempo, data: new Date().toISOString(), nome, turma };
        });
    } catch (e) { console.warn(`[Maratona] Falha ao gravar marco ${blocoId}:`, e); }
}
// ▲▲▲ FIM [M.09]

// ▼▼▼ [M.19] Exportação CSV Avançada ─── INÍCIO ───
export async function exportarCSVMaratona(eventoId, app, modalidadeFiltro = null) {
    if (!app || !app.database) { if (app && app.notificar) app.notificar("Banco de dados indisponível.", "erro"); return; }
    if (app.notificar) app.notificar("⏳ Gerando planilha... Aguarde.", "info");

    try {
        const modalidadesAlvo = (modalidadeFiltro && MARATONA_MODALIDADES[modalidadeFiltro])
            ? [modalidadeFiltro]
            : MARATONA_ORDEM_MODALIDADES;

        const snaps = await Promise.all(
            modalidadesAlvo.map(mod =>
                app.database.ref(`${_baseDadosModalidade(eventoId, mod)}/tempos`).once('value').then(s => ({ mod, val: s.val() || {} }))
            )
        );

        const registros = [];
        snaps.forEach(({ mod, val }) => {
            const cfg = _obterConfigModalidade(mod);
            Object.values(val).forEach(t => {
                if (!t || !t.nome) return;
                registros.push({ modId: mod, modNome: cfg.nomeCurto, ...t });
            });
        });

        registros.sort((a, b) => {
            const idxA = MARATONA_ORDEM_MODALIDADES.indexOf(a.modId);
            const idxB = MARATONA_ORDEM_MODALIDADES.indexOf(b.modId);
            if (idxA !== idxB) return idxA - idxB;
            return String(a.nome).localeCompare(String(b.nome));
        });

        const esc = (s) => `"${String(s == null ? "" : s).replace(/"/g, '""')}"`;
        const fmtTempo = (ms) => (Number.isFinite(ms) && ms > 0) ? (ms / 1000).toFixed(2) : "";

        let csv = "\ufeffMODALIDADE,NOME,TURMA,STATUS,TEMPO_TOTAL,BLOCO1,BLOCO2,BLOCO3,BLOCO4,DATA\n";

        registros.forEach(t => {
            const blocos = t.temposBlocos || [];
            const b1 = fmtTempo(blocos[0]); const b2 = fmtTempo(blocos[1]); const b3 = fmtTempo(blocos[2]); const b4 = fmtTempo(blocos[3]);
            let statusTxt = t.status === 'completo' ? 'COMPLETO' : 'DNF';
            if (t.status === 'dnf' && t.motivoDnf) statusTxt = `DNF (${t.motivoDnf})`;
            const tempoTotal = fmtTempo(t.tempoTotal);
            const dataFmt = t.data ? new Date(t.data).toLocaleString('pt-BR') : "";

            csv += `${esc(t.modNome)},${esc(t.nome)},${esc(t.turma)},${esc(statusTxt)},${tempoTotal},${b1},${b2},${b3},${b4},${esc(dataFmt)}\n`;
        });

        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = `maratona_${eventoId}_${new Date().toISOString().slice(0,10)}.csv`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
        if (app.notificar) app.notificar("✅ Planilha exportada com sucesso!", "sucesso");
    } catch(e) {
        console.error("[CSV Maratona] Erro:", e);
        if (app.notificar) app.notificar("Erro ao exportar planilha.", "erro");
    }
}
// ▲▲▲ FIM [M.19]


// ▼▼▼ [M.20] Estatísticas da Maratona no Painel ─── INÍCIO ───
export async function renderizarEstatisticasMaratona(container, app, eventosCache, modalidadeSelecionada = null) {
    if (!app || !app.database) {
        container.innerHTML = `<div class="desempenho-empty-msg">Banco de dados indisponível.</div>`;
        return;
    }

    try {
        let eventoId = null;
        let maxTs = 0;
        let nomeEvento = "Evento";
        let metaEvento = {};

        for (const [id, dados] of Object.entries(eventosCache || {})) {
            const meta = dados && dados.meta;
            if (!meta) continue;
            if (meta.ativo === true) { eventoId = id; nomeEvento = meta.nome || nomeEvento; metaEvento = meta; break; }
            const ts = meta.criadoEm || 0;
            if (ts > maxTs) { maxTs = ts; eventoId = id; nomeEvento = meta.nome || nomeEvento; metaEvento = meta; }
        }

        if (!eventoId) {
            container.innerHTML = `<div class="desempenho-empty-msg">Nenhum evento encontrado para analisar.</div>`;
            return;
        }

        const permitidas = _obterListaModalidadesPermitidas(metaEvento.modalidades);
        const modAtual = (modalidadeSelecionada && MARATONA_MODALIDADES[modalidadeSelecionada])
            ? modalidadeSelecionada
            : permitidas[0];
        const cfg = _obterConfigModalidade(modAtual);
        const baseMod = _baseDadosModalidade(eventoId, modAtual);

        const [snapTempos, snapMarcos] = await Promise.all([
            app.database.ref(`${baseMod}/tempos`).once('value'),
            app.database.ref(`${baseMod}/marcos`).once('value')
        ]);

        const tempos = snapTempos.val() || {};
        const marcos = snapMarcos.val() || {};

        const totalAlunos = Object.keys(tempos).length;
        let completos = 0;
        let dnfs = 0;

        Object.values(tempos).forEach(t => {
            if (t.status === 'completo') completos++;
            else dnfs++;
        });

        const taxaConclusao = totalAlunos > 0 ? Math.round((completos / totalAlunos) * 100) : 0;
        const pctCompleto = totalAlunos > 0 ? (completos / totalAlunos) * 100 : 0;
        const pctDnf = totalAlunos > 0 ? (dnfs / totalAlunos) * 100 : 0;

        const melhoresBlocos = [];
        cfg.blocos.forEach(bCfg => {
            const alunosBloco = marcos[bCfg.id] || {};
            let lista = Object.values(alunosBloco).filter(m => m && m.tempo != null);
            lista.sort((x, y) => x.tempo - y.tempo);
            melhoresBlocos.push({
                bloco: `${bCfg.id.toUpperCase()} (${bCfg.rotuloCurto})`,
                nome: lista[0] ? lista[0].nome.split(' ')[0] : '—',
                tempo: lista[0] ? (lista[0].tempo / 1000).toFixed(2) + 's' : '—'
            });
        });

        const botoesModHtml = MARATONA_ORDEM_MODALIDADES.map(id => {
            const m = _obterConfigModalidade(id);
            const ativa = id === modAtual;
            return `<button type="button" class="maratona-stats-mod-btn ${ativa ? 'ativa' : ''}" data-stats-mod="${id}">${m.icone} ${_escapeHtml(m.nomeCurto)}</button>`;
        }).join('');

        let html = `
            <div class="maratona-stats-wrap">
                <div style="font-size:13px; font-weight:800; color:var(--neon-cyan); text-transform:uppercase; margin-bottom:2px;">
                    📊 Estatísticas do Evento: ${_escapeHtml(nomeEvento)}
                </div>

                <div class="maratona-stats-mod-tabs">${botoesModHtml}</div>
                
                <div class="maratona-stats-grid">
                    <div class="maratona-stats-card">
                        <span class="maratona-stats-valor">${totalAlunos}</span>
                        <span class="maratona-stats-rotulo">Alunos (${_escapeHtml(cfg.nomeCurto)})</span>
                    </div>
                    <div class="maratona-stats-card destaque">
                        <span class="maratona-stats-valor">${taxaConclusao}%</span>
                        <span class="maratona-stats-rotulo">Taxa de Conclusão</span>
                    </div>
                </div>

                <div class="maratona-stats-barra-wrap">
                    <div class="maratona-stats-barra-titulo">
                        <span>Completos: ${completos}</span>
                        <span>Desistiram (DNF): ${dnfs}</span>
                    </div>
                    <div class="maratona-stats-barra-trilha">
                        <div class="maratona-stats-barra-fill completo" style="width: ${pctCompleto}%"></div>
                        <div class="maratona-stats-barra-fill dnf" style="width: ${pctDnf}%"></div>
                    </div>
                </div>

                <div style="background:rgba(10,22,40,0.6); border:1px solid rgba(56,189,248,0.2); border-radius:12px; padding:14px;">
                    <div class="maratona-stats-barra-titulo" style="margin-bottom:10px;">
                        <span>⚡ Melhores Tempos por Bloco (${_escapeHtml(cfg.nomeCurto)})</span>
                    </div>
                    <div class="maratona-stats-melhores">
                        ${melhoresBlocos.map(b => `
                            <div class="maratona-stats-melhor-linha">
                                <span>${_escapeHtml(b.bloco)}</span>
                                <span style="color:var(--text-secondary); font-size:12px;">${_escapeHtml(b.nome)}</span>
                                <strong>${b.tempo}</strong>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;

        container.innerHTML = html;
        container.querySelectorAll('[data-stats-mod]').forEach(btn => {
            btn.addEventListener('click', () => {
                renderizarEstatisticasMaratona(container, app, eventosCache, btn.dataset.statsMod);
            });
        });

    } catch (e) {
        console.error("[Painel Maratona] Erro nas estatísticas:", e);
        container.innerHTML = `<div class="desempenho-empty-msg">Erro ao carregar as estatísticas do evento.</div>`;
    }
}
// ▲▲▲ FIM [M.20]

// ▼▼▼ [M.21] Fogos de Artifício (Versão Segura) ─── INÍCIO ───
(function maratonaFogos() {
  if (window.__maratonaFogosOK) return;
  window.__maratonaFogosOK = true;

  const coresFw = ['#FFD700','#FF3D00','#00E5FF','#76FF03','#E040FB','#FF4081','#FFEB3B'];

  function getCamada() {
    let l = document.querySelector('.maratona-fireworks-layer');
    if (!l) {
      l = document.createElement('div');
      l.className = 'maratona-fireworks-layer';
      document.body.appendChild(l);
    }
    return l;
  }

  window.maratonaDispararFogos = function(centros) {
    centros = centros || 3;
    const camada = getCamada();
    for (let c = 0; c < centros; c++) {
      const cx = window.innerWidth  * (0.15 + Math.random() * 0.7);
      const cy = window.innerHeight * (0.10 + Math.random() * 0.55);
      const n  = 16 + Math.floor(Math.random() * 8);
      for (let i = 0; i < n; i++) {
        const p = document.createElement('div');
        p.className = 'maratona-fw-particula';
        p.style.left = cx + 'px';
        p.style.top  = cy + 'px';
        const ang  = (Math.PI * 2 * i) / n + Math.random() * 0.2;
        const dist = 70 + Math.random() * 130;
        p.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
        p.style.setProperty('--dy', Math.sin(ang) * dist + 'px');
        p.style.background = coresFw[Math.floor(Math.random() * coresFw.length)];
        p.style.boxShadow = '0 0 10px ' + p.style.background;
        camada.appendChild(p);
        setTimeout(() => p.remove(), 1250);
      }
    }
  };
})();
// ▲▲▲ FIM [M.21]

// ▼▼▼ [M.29-B] INÍCIO — Ferramenta de Comparação (Duelo de Tempos) ───
(function maratonaDueloTempos() {
  if (window.__maratonaDueloTemposOK) return;
  window.__maratonaDueloTemposOK = true;

  document.body.addEventListener('click', async function(e) {
    const tr = e.target.closest('.maratona-tabela-rank tbody tr');
    if (!tr) return;

    const app = window.copaApp;
    if (!app || !app.database) return;

    const tds = tr.querySelectorAll('td');
    if (tds.length < 3) return;

    const tabela = tr.closest('.maratona-tabela-rank');
    const modAtual = _normalizarModalidadeMaratona(
      (tabela && tabela.dataset && tabela.dataset.modalidade) ||
      window._modalidadeRankingMaratonaAtual ||
      "2-5"
    );
    const cfgMod = _obterConfigModalidade(modAtual);
    const eventoIdTabela = (tabela && tabela.dataset && tabela.dataset.eventoId) ? tabela.dataset.eventoId : null;

    let rawName = tds[1].textContent;
    rawName = rawName.replace(/\(.*?\)/g, '');
    rawName = rawName.replace(/← Você/g, '');
    rawName = rawName.replace(/👑|TOP 1|[🥇🥈🥉]/g, '');
    rawName = rawName.replace(/^\d+º\s*/, '');
    const nomeTarget = rawName.trim();
    const turmaTarget = tds[2].textContent.trim();

    const meuNome = app.obterNomeAluno();
    const minhaTurma = app.obterTurmaAluno();

    const overlay = document.createElement('div');
    overlay.className = 'maratona-modal-compare';
    overlay.innerHTML = `
      <div class="maratona-modal-card">
        <div class="maratona-modal-header">
          <h3>⚔️ Duelo de Tempos (${_escapeHtml(cfgMod.nomeCurto)})</h3>
          <button class="maratona-modal-close">&times;</button>
        </div>
        <div class="maratona-modal-body">
          <div class="maratona-ranking-loading">⏳ Cruzando dados...</div>
        </div>
      </div>
    `;
    
    const fecharModal = () => overlay.remove();
    overlay.querySelector('.maratona-modal-close').onclick = fecharModal;
    overlay.onclick = (ev) => { if (ev.target === overlay) fecharModal(); };

    document.body.appendChild(overlay);

    try {
      let eventoId = eventoIdTabela;
      if (!eventoId) {
        const snapEv = await app.database.ref('copa_maratona/eventos').once('value');
        const eventos = snapEv.val() || {};
        let maxTs = 0;
        for (const [id, dados] of Object.entries(eventos)) {
          const meta = dados && dados.meta;
          if (!meta) continue;
          if (meta.ativo === true) { eventoId = id; break; }
          const ts = meta.criadoEm || 0;
          if (ts > maxTs) { maxTs = ts; eventoId = id; }
        }
      }
      if (!eventoId) throw new Error("Evento não encontrado.");

      const baseMod = _baseDadosModalidade(eventoId, modAtual);
      const snapTempos = await app.database.ref(`${baseMod}/tempos`).once('value');
      const tempos = snapTempos.val() || {};

      let dadosMeu = null;
      let dadosTarget = null;

      const limparNome = (n) => String(n || '').toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();
      const limparTurma = (t) => String(t || '').replace(/[^a-z0-9]/g, '').trim();

      const meuNomeLimpo = limparNome(meuNome);
      const minhaTurmaLimpa = limparTurma(minhaTurma);
      const nomeTargetLimpo = limparNome(nomeTarget);
      const turmaTargetLimpa = limparTurma(turmaTarget);

      for (const key in tempos) {
        const t = tempos[key];
        const tNomeLimpo = limparNome(t.nome);
        const tTurmaLimpa = limparTurma(t.turma);

        if (!dadosMeu && tTurmaLimpa === minhaTurmaLimpa) {
          if (tNomeLimpo === meuNomeLimpo || tNomeLimpo.includes(meuNomeLimpo) || meuNomeLimpo.includes(tNomeLimpo)) {
            dadosMeu = t;
          }
        }

        if (!dadosTarget && tTurmaLimpa === turmaTargetLimpa) {
          if (tNomeLimpo === nomeTargetLimpo || tNomeLimpo.includes(nomeTargetLimpo) || nomeTargetLimpo.includes(tNomeLimpo)) {
            dadosTarget = t;
          }
        }
      }

      if (!dadosMeu) throw new Error(`Seus dados na modalidade ${cfgMod.nomeCurto} não foram encontrados.`);
      if (!dadosTarget) throw new Error(`Dados de ${nomeTarget} não encontrados.`);
      
      if (dadosMeu === dadosTarget || (dadosMeu.nome === dadosTarget.nome && dadosMeu.turma === dadosTarget.turma)) {
        alert("Você não pode comparar com você mesmo! (Resultado Nulo)");
        overlay.remove();
        return;
      }

      let htmlRows = '';
      const blocos = [0, 1, 2, 3];

      blocos.forEach(i => {
        const tMeu = (dadosMeu.temposBlocos && dadosMeu.temposBlocos[i] != null) ? dadosMeu.temposBlocos[i] : null;
        const tTarget = (dadosTarget.temposBlocos && dadosTarget.temposBlocos[i] != null) ? dadosTarget.temposBlocos[i] : null;
        const bCfg = cfgMod.blocos[i];
        const blocoTitulo = bCfg ? `Bloco ${i + 1} (${bCfg.rotuloCurto})` : `Bloco ${i + 1}`;

        const valMeu = tMeu != null ? (tMeu / 1000).toFixed(2) : '—';
        const valTarget = tTarget != null ? (tTarget / 1000).toFixed(2) : '—';
        
        let diffHtml = '—';
        if (tMeu != null && tTarget != null) {
          const diff = tTarget - tMeu;
          const diffSegundos = Math.abs(diff / 1000).toFixed(2);
          
          if (diff > 0) diffHtml = `<span style="color:#10b981; font-weight:bold;">+${diffSegundos}s</span>`;
          else if (diff < 0) diffHtml = `<span style="color:#ef4444; font-weight:bold;">-${diffSegundos}s</span>`;
          else diffHtml = `<span style="color:#fbbf24; font-weight:bold;">Empate</span>`;
        }

        htmlRows += `<tr>
          <td>${_escapeHtml(blocoTitulo)}</td>
          <td>${valMeu === '—' ? '—' : valMeu + 's'}</td>
          <td>${valTarget === '—' ? '—' : valTarget + 's'}</td>
          <td>${diffHtml}</td>
        </tr>`;
      });

      const totalMeu = dadosMeu.tempoTotal || 0;
      const totalTarget = dadosTarget.tempoTotal || 0;
      const diffTotal = totalTarget - totalMeu;
      const diffTotalSeg = Math.abs(diffTotal / 1000).toFixed(2);
      
      let totalHtml = '';
      if (diffTotal > 0) totalHtml = `<span style="color:#10b981; font-weight:bold;">+${diffTotalSeg}s</span>`;
      else if (diffTotal < 0) totalHtml = `<span style="color:#ef4444; font-weight:bold;">-${diffTotalSeg}s</span>`;
      else totalHtml = `<span style="color:#fbbf24; font-weight:bold;">Empate</span>`;

      htmlRows += `<tr style="background:rgba(255,215,0,0.1); font-weight:bold; border-top: 2px solid rgba(255,215,0,0.3);">
        <td>TOTAL</td>
        <td>${(totalMeu / 1000).toFixed(2)}s</td>
        <td>${(totalTarget / 1000).toFixed(2)}s</td>
        <td>${totalHtml}</td>
      </tr>`;

      overlay.querySelector('.maratona-modal-body').innerHTML = `
        <p style="text-align:center; margin-top:0; margin-bottom:16px; font-size:14px; color:#e2e8f0;">
          Você 🆚 <strong style="color:#22d3ee;">${_escapeHtml(dadosTarget.nome)}</strong>
        </p>
        <table class="maratona-tabela-compare">
          <thead>
            <tr>
              <th>Bloco</th>
              <th>Você</th>
              <th>${_escapeHtml(String(dadosTarget.nome || '').split(' ')[0])}</th>
              <th>Diferença</th>
            </tr>
          </thead>
          <tbody>${htmlRows}</tbody>
        </table>
      `;

    } catch (err) {
      console.warn("[Duelo] Erro:", err);
      overlay.querySelector('.maratona-modal-body').innerHTML = `
        <p style="color:#ef4444; font-weight:bold; text-align:center;">Erro: ${_escapeHtml(err.message)}</p>
      `;
    }
  });
})();
// ▲▲▲ FIM [M.29-B] ───

// ▼▼▼ [M.30-B] INÍCIO — Hall da Fama Independente da Maratona ───

export async function renderizarHallDaFama(container, app, modalidadeSelecionada = null) {
    try {
      const snapEv = await app.database.ref('copa_maratona/eventos').once('value');
      const eventos = snapEv.val() || {};
      let eventoId = null;
      let maxTs = 0;
      let metaEvento = {};
      
      for (const [id, dados] of Object.entries(eventos)) {
        const meta = dados && dados.meta;
        if (!meta) continue;
        if (meta.ativo === true) { eventoId = id; metaEvento = meta; break; }
        const ts = meta.criadoEm || 0;
        if (ts > maxTs) { maxTs = ts; eventoId = id; metaEvento = meta; }
      }

      if (!eventoId) {
        container.innerHTML = `<div class="maratona-rank-empty">Nenhum evento de maratona encontrado.</div>`;
        return;
      }

      const permitidas = _obterListaModalidadesPermitidas(metaEvento.modalidades);
      const modAtual = (modalidadeSelecionada && MARATONA_MODALIDADES[modalidadeSelecionada])
        ? modalidadeSelecionada
        : permitidas[0];
      const cfgMod = _obterConfigModalidade(modAtual);
      const baseMod = _baseDadosModalidade(eventoId, modAtual);

      const [snapTempos, snapMarcos, snapHist, snapMapas, snapMedalhas, snapRecordesOps, snapTrilhaTempos, snapTamanhos] = await Promise.all([
        app.database.ref(`${baseMod}/tempos`).once('value'),
        app.database.ref(`${baseMod}/marcos`).once('value'),
        app.database.ref(`copa_maratona/eventos/${eventoId}/historico`).once('value'),
        app.database.ref(`copa_maratona/eventos/${eventoId}/mapas`).once('value'),
        app.database.ref(`copa_maratona/eventos/${eventoId}/medalhas`).once('value'),
        app.database.ref(`copa_maratona/eventos/${eventoId}/recordes_operacoes`).once('value').catch(() => null),
        app.database.ref(`copa_maratona/eventos/${eventoId}/trilha_tempos`).once('value').catch(() => null),
        app.database.ref('config/tamanho_turmas').once('value').catch(() => null)
      ]);

      const tempos = snapTempos.val() || {};
      const marcos = snapMarcos.val() || {};
      const historico = snapHist.val() || {};
      const mapas = snapMapas.val() || {};
      const medalhas = snapMedalhas.val() || {};
      const recordesOps = (snapRecordesOps && snapRecordesOps.val()) ? snapRecordesOps.val() : {};
      const trilhaTemposAll = (snapTrilhaTempos && snapTrilhaTempos.val()) ? snapTrilhaTempos.val() : {};
      const tamanhosTurmas = (snapTamanhos && snapTamanhos.val()) ? snapTamanhos.val() : {};

      // 1. Mestre da Velocidade
      const completos = Object.values(tempos).filter(t => t && t.status === 'completo').sort((a, b) => a.tempoTotal - b.tempoTotal);

      // 2. Maratonista Nato e Métricas de Precisão/Sequência
      const contagemCompletos = {};
      const somaTempos = {};
      const totalErros = {};
      const totalAcertos = {};
      const maxSequencia = {};

      const todasPartidasHist = [];
      Object.values(historico).forEach(alunoHist => {
          if (alunoHist && typeof alunoHist === 'object') {
              Object.values(alunoHist).forEach(partida => {
                  if (partida && typeof partida === 'object' && partida.nome) {
                      todasPartidasHist.push(partida);
                  }
              });
          }
      });

      const partidasDaModalidade = todasPartidasHist.filter(p => _normalizarModalidadeMaratona(p.modalidade) === modAtual);

      partidasDaModalidade.forEach(partida => {
          const key = partida.nome + '|' + partida.turma;
          
          if (!totalErros[key]) totalErros[key] = 0;
          if (!totalAcertos[key]) totalAcertos[key] = 0;
          if (!somaTempos[key]) somaTempos[key] = 0;
          if (!maxSequencia[key] || partida.maxSequencia > maxSequencia[key]) {
              maxSequencia[key] = partida.maxSequencia || 0;
          }

          if (partida.errosTropecos) {
              totalErros[key] += partida.errosTropecos.length;
          }
          
          const blocosFeitos = partida.blocosCompletos || (partida.status === 'completo' ? 4 : 0);
          const porBlocoPartida = Number(partida.perguntasPorBloco) || cfgMod.perguntasPorBloco;
          totalAcertos[key] += (blocosFeitos * porBlocoPartida);

          if (partida.status === 'completo') {
            contagemCompletos[key] = (contagemCompletos[key] || 0) + 1;
            somaTempos[key] += (partida.tempoTotal || 0);
          }
      });

      const maratonistas = Object.entries(contagemCompletos)
        .map(([key, qtd]) => ({ nome: key.split('|')[0], turma: key.split('|')[1], qtd }))
        .sort((a, b) => b.qtd - a.qtd);

      const implacaveis = Object.entries(somaTempos)
        .filter(([key]) => contagemCompletos[key] >= 2)
        .map(([key, soma]) => ({ 
            nome: key.split('|')[0], turma: key.split('|')[1], 
            media: soma / contagemCompletos[key] 
        }))
        .sort((a, b) => a.media - b.media);

      const muralhas = Object.keys(totalAcertos)
        .map(key => {
            const acertos = totalAcertos[key];
            const erros = totalErros[key];
            const total = acertos + erros;
            const precisao = total > 0 ? (acertos / total) * 100 : 0;
            return { nome: key.split('|')[0], turma: key.split('|')[1], precisao, total };
        })
        .filter(x => x.total > 0)
        .sort((a, b) => b.precisao - a.precisao);

      const sequencias = Object.entries(maxSequencia)
        .map(([key, seq]) => ({ nome: key.split('|')[0], turma: key.split('|')[1], seq }))
        .sort((a, b) => b.seq - a.seq);

      // 3. Dono do Mapa (Individual)
      const fatoresMod = cfgMod.fatores;
      const donosMapa = Object.entries(mapas).map(([key, ops]) => {
          let verdes = 0;
          Object.entries(ops).forEach(([opKey, data]) => {
              const fA = parseInt(opKey.split('x')[0]);
              if (!fatoresMod.includes(fA)) return;
              const hist = data.historico || [];
              const s = _statsDaOperacaoMaratona(hist);
              if (s.tentativas >= 5 && s.taxa >= 0.90) verdes++;
          });
          
          const partidaRef = todasPartidasHist.find(p => p.nome && app.chaveAluno(p.nome, p.turma) === key);
          const nomeReal = partidaRef ? partidaRef.nome : key.split('_')[0];
          const turmaReal = partidaRef ? partidaRef.turma : '?';
          
          return { nome: nomeReal, turma: turmaReal, verdes };
      }).filter(x => x.verdes > 0).sort((a, b) => b.verdes - a.verdes);

      // 4. Colecionador de Elite
      const colecionadores = Object.entries(medalhas).map(([key, meds]) => {
          const qtd = Object.keys(meds || {}).length;
          const partidaRef = todasPartidasHist.find(p => p.nome && app.chaveAluno(p.nome, p.turma) === key);
          const nomeReal = partidaRef ? partidaRef.nome : key.split('_')[0];
          const turmaReal = partidaRef ? partidaRef.turma : '?';
          return { nome: nomeReal, turma: turmaReal, qtd };
      }).filter(x => x.qtd > 0).sort((a, b) => b.qtd - a.qtd);

      // 5. Caçador de Pódios
      const podios = {};
      completos.slice(0, 10).forEach((t, i) => {
        if (i < 3) {
          const key = t.nome + '|' + t.turma;
          podios[key] = (podios[key] || 0) + 1;
        }
      });
      const cacadores = Object.entries(podios)
        .map(([key, qtd]) => ({ nome: key.split('|')[0], turma: key.split('|')[1], qtd }))
        .sort((a, b) => b.qtd - a.qtd);

      // 6. Recordistas de Blocos e Tempo Fantasma
      const recordesBloco = [];
      let somaIdeal = 0;
      let temTodos = true;

      cfgMod.blocos.forEach(bCfg => {
        const alunos = marcos[bCfg.id] || {};
        const lista = Object.values(alunos).filter(m => m.tempo).sort((a, b) => a.tempo - b.tempo);
        const top1 = lista[0];
        
        if (top1) somaIdeal += top1.tempo; else temTodos = false;

        recordesBloco.push({
          bloco: `${bCfg.id.toUpperCase()} (${bCfg.rotuloCurto})`,
          nome: top1 ? top1.nome : '—',
          turma: top1 ? top1.turma : '—',
          tempo: top1 ? (top1.tempo / 1000).toFixed(2) + 's' : '—'
        });
      });

      const tempoFantasma = temTodos ? (somaIdeal / 1000).toFixed(2) + 's' : '--';

      const seletorHallHtml = `
        <div class="maratona-hall-mod-bar">
          ${MARATONA_ORDEM_MODALIDADES.map(id => {
            const m = _obterConfigModalidade(id);
            const ativa = id === modAtual;
            return `<button type="button" class="maratona-hall-mod-btn ${ativa ? 'ativa' : ''}" data-hall-mod="${id}">${m.icone} ${_escapeHtml(m.nomeCurto)}</button>`;
          }).join('')}
        </div>
      `;

      const nomeAluno = app ? app.obterNomeAluno() : null;
      const turmaAluno = app ? app.obterTurmaAluno() : null;
      const turmaStrAluno = turmaAluno ? String(turmaAluno).trim() : null;

      // Cálculo híbrido do Mapa Verde por Turma (Maratona)
      const porTurmaMapaMaratona = new Map();
      donosMapa.forEach(m => {
          const t = String(m.turma || "").trim();
          if (!t || t === "?" || t === "—") return;
          if (!porTurmaMapaMaratona.has(t)) porTurmaMapaMaratona.set(t, []);
          const pct = (m.verdes / cfgMod.totalPerguntas) * 100;
          porTurmaMapaMaratona.get(t).push(pct);
      });

      const turmasMapaElegiveis = [];
      const turmasMapaPendentes = {};

      porTurmaMapaMaratona.forEach((pcts, turma) => {
          const nConfig = Number(tamanhosTurmas && tamanhosTurmas[turma]) || 0;
          const ordenados = pcts.slice().sort((a, b) => b - a);
          const ativos = ordenados.length;

          if (nConfig > 0) {
              const somaTotal = ordenados.reduce((s, v) => s + v, 0);
              const divisor = Math.max(nConfig, ativos);
              const media = Math.min(100, somaTotal / divisor);
              turmasMapaElegiveis.push({
                  turma,
                  media,
                  ativos,
                  subTxt: `${ativos}/${nConfig} alunos ativos · chamada ${nConfig}`
              });
          } else if (ativos >= 5) {
              const top5 = ordenados.slice(0, 5);
              const media = top5.reduce((s, v) => s + v, 0) / 5;
              turmasMapaElegiveis.push({
                  turma,
                  media,
                  ativos,
                  subTxt: `Média dos 5 melhores (${ativos} ativos)`
              });
          } else {
              turmasMapaPendentes[turma] = { turma, ativos, faltam: 5 - ativos };
          }
      });

      turmasMapaElegiveis.sort((a, b) => (b.media - a.media) || (b.ativos - a.ativos) || a.turma.localeCompare(b.turma, "pt-BR"));

      let listaTurmasMapaHtml = `<div class="maratona-hall-linha" style="justify-content:center; color:#94a3b8; font-size:12px;">Nenhuma turma atingiu 5 participantes ainda nesta modalidade.</div>`;
      let posTurmaMapaResumo = "";

      if (turmasMapaElegiveis.length > 0) {
          listaTurmasMapaHtml = turmasMapaElegiveis.slice(0, 5).map((t, i) => {
              const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}º`;
              const ehMinha = turmaStrAluno && t.turma === turmaStrAluno;
              const mediaTxt = t.media.toFixed(1).replace(".", ",") + "%";
              return `<div class="maratona-hall-linha ${i < 3 ? `pos-${i + 1}` : ''}" ${ehMinha ? 'style="border:1px solid #10b981; background:rgba(16,185,129,0.14);"' : ''}>
                  <span class="maratona-hall-nome">${medal} Turma ${_escapeHtml(t.turma)} <small>(${_escapeHtml(t.subTxt)})</small>${ehMinha ? ' <strong style="color:#6ee7b7;">← Sua</strong>' : ''}</span>
                  <span class="maratona-hall-valor" style="color:#22c55e;">${mediaTxt}</span>
              </div>`;
          }).join("");

          if (turmaStrAluno) {
              const idx = turmasMapaElegiveis.findIndex(t => t.turma === turmaStrAluno);
              if (idx === 0) {
                  posTurmaMapaResumo = `<div style="margin-top:8px; padding:7px 10px; border-radius:8px; background:rgba(16,185,129,0.12); border:1px solid rgba(16,185,129,0.35); font-size:12px; color:#d1fae5;">👑 Sua turma lidera o Mapa Verde com <strong>${turmasMapaElegiveis[0].media.toFixed(1).replace(".", ",")}%</strong>!</div>`;
              } else if (idx > 0) {
                  posTurmaMapaResumo = `<div style="margin-top:8px; padding:7px 10px; border-radius:8px; background:rgba(16,185,129,0.12); border:1px solid rgba(16,185,129,0.35); font-size:12px; color:#d1fae5;">🏫 Sua turma: <strong>${idx + 1}º</strong> de ${turmasMapaElegiveis.length} · <strong>${turmasMapaElegiveis[idx].media.toFixed(1).replace(".", ",")}%</strong></div>`;
              }
          }
      }

      if (!posTurmaMapaResumo && turmaStrAluno && turmasMapaPendentes[turmaStrAluno]) {
          const p = turmasMapaPendentes[turmaStrAluno];
          posTurmaMapaResumo = `<div style="margin-top:8px; padding:7px 10px; border-radius:8px; background:rgba(148,163,184,0.1); font-size:11.5px; color:#94a3b8;">⏳ Turma ${escaparHtml(turmaStrAluno)} tem <strong>${p.ativos}</strong> aluno(s) no mapa. Faltam <strong>${p.faltam}</strong> para o Top 5!</div>`;
      }

      // --- Montagem do HTML ---
      let html = seletorHallHtml + `<div class="maratona-hall-container-override">`;

      // 1. Mestre da Velocidade
      html += `
        <div class="maratona-hall-card">
          <div class="maratona-hall-card-header"><span class="maratona-hall-card-emoji">🏆</span><h4 class="maratona-hall-card-title">Mestre da Velocidade</h4></div>
          <p class="maratona-hall-card-desc">O aluno mais rápido em ${_escapeHtml(cfgMod.nome)}.</p>
          <div class="maratona-hall-lista">
            ${completos.slice(0, 3).map((m, i) => `
              <div class="maratona-hall-linha pos-${i+1}">
                <span class="maratona-hall-nome">${i===0?'🥇':i===1?'🥈':'🥉'} ${_escapeHtml(m.nome.split(' ')[0])} <small>(${_escapeHtml(m.turma)})</small></span>
                <span class="maratona-hall-valor">${(m.tempoTotal / 1000).toFixed(2)}s</span>
              </div>
            `).join('') || '<div class="maratona-hall-linha" style="justify-content:center; color:#94a3b8; font-size:12px;">Sem registros</div>'}
          </div>
        </div>
      `;

      // 2. Dono do Mapa (Individual)
      html += `
        <div class="maratona-hall-card">
          <div class="maratona-hall-card-header"><span class="maratona-hall-card-emoji">👑</span><h4 class="maratona-hall-card-title">Dono do Mapa</h4></div>
          <p class="maratona-hall-card-desc">Quem mais dominou as operações (${_escapeHtml(cfgMod.nome)}).</p>
          <div class="maratona-hall-lista">
            ${donosMapa.slice(0, 3).map((m, i) => `
              <div class="maratona-hall-linha pos-${i+1}">
                <span class="maratona-hall-nome">${_escapeHtml(m.nome.split(' ')[0])} <small>(${_escapeHtml(m.turma)})</small></span>
                <span class="maratona-hall-valor">${m.verdes}/${cfgMod.totalPerguntas} ops</span>
              </div>
            `).join('') || '<div class="maratona-hall-linha" style="justify-content:center; color:#94a3b8; font-size:12px;">Sem registros</div>'}
          </div>
        </div>
      `;

      // 2-B. Mapa Verde por Turma (Maratona)
      html += `
        <div class="maratona-hall-card">
          <div class="maratona-hall-card-header"><span class="maratona-hall-card-emoji">🏫</span><h4 class="maratona-hall-card-title">Mapa Verde por Turma (%)</h4></div>
          <p class="maratona-hall-card-desc">Domínio médio do mapa verde em ${_escapeHtml(cfgMod.nomeCurto)} (tamanho real ou Top 5).</p>
          <div class="maratona-hall-lista">${listaTurmasMapaHtml}</div>
          ${posTurmaMapaResumo}
        </div>
      `;

      // 3. Colecionador de Elite
      html += `
        <div class="maratona-hall-card">
          <div class="maratona-hall-card-header"><span class="maratona-hall-card-emoji">📖</span><h4 class="maratona-hall-card-title">Colecionador de Elite</h4></div>
          <p class="maratona-hall-card-desc">Quem mais medalhas conquistou no Álbum da Maratona.</p>
          <div class="maratona-hall-lista">
            ${colecionadores.slice(0, 3).map((m, i) => `
              <div class="maratona-hall-linha pos-${i+1}">
                <span class="maratona-hall-nome">${_escapeHtml(m.nome.split(' ')[0])} <small>(${_escapeHtml(m.turma)})</small></span>
                <span class="maratona-hall-valor">${m.qtd} medalhas</span>
              </div>
            `).join('') || '<div class="maratona-hall-linha" style="justify-content:center; color:#94a3b8; font-size:12px;">Sem registros</div>'}
          </div>
        </div>
      `;

      // 4. O Implacável
      html += `
        <div class="maratona-hall-card">
          <div class="maratona-hall-card-header"><span class="maratona-hall-card-emoji">🎯</span><h4 class="maratona-hall-card-title">O Implacável</h4></div>
          <p class="maratona-hall-card-desc">Menor tempo médio em ${_escapeHtml(cfgMod.nomeCurto)} (mín. 2 corridas).</p>
          <div class="maratona-hall-lista">
            ${implacaveis.slice(0, 3).map((m, i) => `
              <div class="maratona-hall-linha pos-${i+1}">
                <span class="maratona-hall-nome">${_escapeHtml(m.nome.split(' ')[0])} <small>(${_escapeHtml(m.turma)})</small></span>
                <span class="maratona-hall-valor">${(m.media / 1000).toFixed(2)}s</span>
              </div>
            `).join('') || '<div class="maratona-hall-linha" style="justify-content:center; color:#94a3b8; font-size:12px;">Sem registros</div>'}
          </div>
        </div>
      `;

      // 5. Muralha de Aço
      html += `
        <div class="maratona-hall-card">
          <div class="maratona-hall-card-header"><span class="maratona-hall-card-emoji">🛡️</span><h4 class="maratona-hall-card-title">Muralha de Aço</h4></div>
          <p class="maratona-hall-card-desc">Maior precisão em ${_escapeHtml(cfgMod.nomeCurto)} (acertos / tentativas).</p>
          <div class="maratona-hall-lista">
            ${muralhas.slice(0, 3).map((m, i) => `
              <div class="maratona-hall-linha pos-${i+1}">
                <span class="maratona-hall-nome">${_escapeHtml(m.nome.split(' ')[0])} <small>(${_escapeHtml(m.turma)})</small></span>
                <span class="maratona-hall-valor">${m.precisao.toFixed(1)}%</span>
              </div>
            `).join('') || '<div class="maratona-hall-linha" style="justify-content:center; color:#94a3b8; font-size:12px;">Sem registros</div>'}
          </div>
        </div>
      `;

      // 6. Sequência de Ouro
      html += `
        <div class="maratona-hall-card">
          <div class="maratona-hall-card-header"><span class="maratona-hall-card-emoji">⚡</span><h4 class="maratona-hall-card-title">Sequência de Ouro</h4></div>
          <p class="maratona-hall-card-desc">Maior sequência de acertos sem errar em ${_escapeHtml(cfgMod.nomeCurto)}.</p>
          <div class="maratona-hall-lista">
            ${sequencias.slice(0, 3).map((m, i) => `
              <div class="maratona-hall-linha pos-${i+1}">
                <span class="maratona-hall-nome">${_escapeHtml(m.nome.split(' ')[0])} <small>(${_escapeHtml(m.turma)})</small></span>
                <span class="maratona-hall-valor">${m.seq} acertos</span>
              </div>
            `).join('') || '<div class="maratona-hall-linha" style="justify-content:center; color:#94a3b8; font-size:12px;">Sem registros</div>'}
          </div>
        </div>
      `;

      // 7. Maratonista Nato
      html += `
        <div class="maratona-hall-card">
          <div class="maratona-hall-card-header"><span class="maratona-hall-card-emoji">🔥</span><h4 class="maratona-hall-card-title">Maratonista Nato</h4></div>
          <p class="maratona-hall-card-desc">Quem mais vezes completou a maratona (${_escapeHtml(cfgMod.nomeCurto)}).</p>
          <div class="maratona-hall-lista">
            ${maratonistas.slice(0, 3).map((m, i) => `
              <div class="maratona-hall-linha pos-${i+1}">
                <span class="maratona-hall-nome">${_escapeHtml(m.nome.split(' ')[0])} <small>(${_escapeHtml(m.turma)})</small></span>
                <span class="maratona-hall-valor">${m.qtd} ${m.qtd === 1 ? 'vez' : 'vezes'}</span>
              </div>
            `).join('') || '<div class="maratona-hall-linha" style="justify-content:center; color:#94a3b8; font-size:12px;">Sem registros</div>'}
          </div>
        </div>
      `;

      // 8. Caçador de Pódios
      html += `
        <div class="maratona-hall-card">
          <div class="maratona-hall-card-header"><span class="maratona-hall-card-emoji">🏅</span><h4 class="maratona-hall-card-title">Caçador de Pódios</h4></div>
          <p class="maratona-hall-card-desc">Quem está no Top 3 Geral em ${_escapeHtml(cfgMod.nomeCurto)}.</p>
          <div class="maratona-hall-lista">
            ${cacadores.slice(0, 3).map((m, i) => `
              <div class="maratona-hall-linha pos-${i+1}">
                <span class="maratona-hall-nome">${_escapeHtml(m.nome.split(' ')[0])} <small>(${_escapeHtml(m.turma)})</small></span>
                <span class="maratona-hall-valor">${m.qtd} pódios</span>
              </div>
            `).join('') || '<div class="maratona-hall-linha" style="justify-content:center; color:#94a3b8; font-size:12px;">Sem registros</div>'}
          </div>
        </div>
      `;

      // 9. TEMPO FANTASMA + RECORDISTAS DE BLOCOS
      html += `
        <div class="maratona-hall-card" style="background: linear-gradient(160deg, rgba(34, 211, 238, 0.1) 0%, rgba(15, 35, 64, 0.95) 100%); border-color: rgba(34, 211, 238, 0.5);">
          <div class="maratona-hall-card-header"><span class="maratona-hall-card-emoji">👻</span><h4 class="maratona-hall-card-title" style="color: var(--neon-cyan);">Tempo Fantasma</h4></div>
          <p class="maratona-hall-card-desc">A soma dos melhores tempos de cada bloco (${_escapeHtml(cfgMod.nomeCurto)}).</p>
          
          <div style="text-align: center; margin: 16px 0; padding: 12px; background: rgba(0,0,0,0.3); border-radius: 10px; border: 1px dashed rgba(34,211,238,0.4);">
              <div style="font-size: 11px; font-weight: 800; color: var(--neon-cyan); letter-spacing: 0.5px; margin-bottom: 4px;">TEMPO IDEAL (B1+B2+B3+B4)</div>
              <div style="font-size: 32px; font-weight: 900; color: #fff; text-shadow: 0 0 15px rgba(34,211,238,0.5);">${tempoFantasma}</div>
          </div>

          <div class="maratona-hall-blocos">
            ${recordesBloco.map(r => `
              <div class="maratona-hall-bloco-mini" style="text-align: left; display: flex; flex-direction: column; gap: 4px;">
                <div class="titulo" style="display: flex; justify-content: space-between; width: 100%;">
                  <span>${_escapeHtml(r.bloco)}</span>
                  <span style="color: var(--neon-gold);">${r.tempo}</span>
                </div>
                <div class="nome" style="font-size: 11.5px; color: #cbd5e1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${_escapeHtml(r.nome)}</div>
              </div>
            `).join('')}
          </div>
        </div>
      `;

      // 10. Álbum da Maratona (Botão)
      html += `
        <div class="maratona-hall-card" style="background: linear-gradient(160deg, rgba(251, 191, 36, 0.1) 0%, rgba(15, 35, 64, 0.95) 100%); border-color: rgba(251,191,36,0.4);">
          <div class="maratona-hall-card-header"><span class="maratona-hall-card-emoji">🎒</span><h4 class="maratona-hall-card-title" style="color: var(--neon-gold);">Seu Álbum</h4></div>
          <p class="maratona-hall-card-desc">Colecione as figurinhas de cada bloco e complete o álbum.</p>
          <div class="maratona-hall-lista" style="flex-grow:1; display:flex; align-items:center; justify-content:center; padding-top:10px;">
            <button class="maratona-btn-comecar" onclick="window.abrirAlbumMaratonaModal()" style="padding:12px 20px; font-size:13px; width:100%; max-width:200px; background: linear-gradient(135deg, #d97706 0%, #b45309 100%); box-shadow: 0 3px 0 #7c2d12;">📖 Abrir Álbum</button>
          </div>
        </div>
      `;

      html += _renderCardsHallTrilhaMaratonaHtml(trilhaTemposAll);
      html += _renderMuralRecordesMaratonaHtml(recordesOps, nomeAluno, turmaAluno);

      html += `</div>`;
      container.innerHTML = html;

      container.querySelectorAll('[data-hall-mod]').forEach(btn => {
        btn.addEventListener('click', () => {
          renderizarHallDaFama(container, app, btn.dataset.hallMod);
        });
      });

      const detalheBox = container.querySelector('[data-mural-maratona-detalhe]');
      container.querySelectorAll('[data-mural-maratona-op]').forEach(cel => {
        cel.addEventListener('click', () => {
          const opKey = cel.dataset.muralMaratonaOp;
          if (detalheBox) {
            detalheBox.innerHTML = _renderDetalheCelulaMuralMaratonaHtml(opKey, recordesOps);
          }
          container.querySelectorAll('[data-mural-maratona-op]').forEach(td => {
            td.style.outline = (td.dataset.muralMaratonaOp === opKey) ? '2px solid #38bdf8' : '';
            td.style.outlineOffset = (td.dataset.muralMaratonaOp === opKey) ? '-2px' : '';
          });
        });
      });

    } catch (e) {
      console.error("Erro no Hall da Maratona:", e);
      container.innerHTML = `<div class="maratona-rank-empty">Erro ao carregar as conquistas da maratona.</div>`;
    }
}

function _renderCardsHallTrilhaMaratonaHtml(trilhaTemposAll) {
    const porAluno25 = {};
    const flashes = [];

    for (let f = 2; f <= 9; f++) {
        const obj = trilhaTemposAll ? (trilhaTemposAll[String(f)] || {}) : {};
        Object.values(obj).forEach(r => {
            if (!r || !r.nome || !r.tempoMs || r.tempoMs <= 0) return;
            flashes.push({ ...r, fator: f });

            if (f >= 2 && f <= 5) {
                const k = `${_normNomeMaratona(r.nome)}|${String(r.turma || "").trim()}`;
                if (!porAluno25[k]) {
                    porAluno25[k] = { nome: r.nome, turma: r.turma, tempos: {} };
                }
                const prev = porAluno25[k].tempos[f];
                if (!prev || r.tempoMs < prev) {
                    porAluno25[k].tempos[f] = r.tempoMs;
                }
            }
        });
    }

    const campeoes25 = Object.values(porAluno25)
        .filter(a => [2, 3, 4, 5].every(f => a.tempos[f] > 0))
        .map(a => ({
            ...a,
            somaMs: a.tempos[2] + a.tempos[3] + a.tempos[4] + a.tempos[5]
        }))
        .sort((a, b) => a.somaMs - b.somaMs);

    flashes.sort((a, b) => a.tempoMs - b.tempoMs);

    const cardCampeoes = `
        <div class="maratona-hall-card">
            <div class="maratona-hall-card-header"><span class="maratona-hall-card-emoji">🧭</span><h4 class="maratona-hall-card-title">Campeão das Trilhas (2–5)</h4></div>
            <p class="maratona-hall-card-desc">Menor soma dos tempos nas 4 trilhas principais (2 + 3 + 4 + 5) no Modo Velocidade.</p>
            <div class="maratona-hall-lista">
                ${campeoes25.slice(0, 3).map((m, i) => `
                    <div class="maratona-hall-linha pos-${i + 1}">
                        <span class="maratona-hall-nome">${i === 0 ? "🥇" : i === 1 ? "🥈" : "🥉"} ${_escapeHtml(_nomePublicoMaratona(m.nome).split(" ")[0])} <small>(${_escapeHtml(m.turma)})</small></span>
                        <span class="maratona-hall-valor">${(m.somaMs / 1000).toFixed(2)}s</span>
                    </div>
                `).join("") || '<div class="maratona-hall-linha" style="justify-content:center; color:#94a3b8; font-size:12px;">Complete as 4 trilhas (2 a 5) em Velocidade</div>'}
            </div>
        </div>
    `;

    const cardFlash = `
        <div class="maratona-hall-card">
            <div class="maratona-hall-card-header"><span class="maratona-hall-card-emoji">⚡</span><h4 class="maratona-hall-card-title">Flash da Varredura (Trilhas)</h4></div>
            <p class="maratona-hall-card-desc">Menor tempo único absoluto completando uma Trilha dos Múltiplos.</p>
            <div class="maratona-hall-lista">
                ${flashes.slice(0, 3).map((m, i) => `
                    <div class="maratona-hall-linha pos-${i + 1}">
                        <span class="maratona-hall-nome">${i === 0 ? "🥇" : i === 1 ? "🥈" : "🥉"} ${_escapeHtml(_nomePublicoMaratona(m.nome).split(" ")[0])} <small>(${_escapeHtml(m.turma)} · Tab ${m.fator})</small></span>
                        <span class="maratona-hall-valor">${(m.tempoMs / 1000).toFixed(2)}s</span>
                    </div>
                `).join("") || '<div class="maratona-hall-linha" style="justify-content:center; color:#94a3b8; font-size:12px;">Sem registros ainda</div>'}
            </div>
        </div>
    `;

    return cardCampeoes + cardFlash;
}

function _renderDetalheCelulaMuralMaratonaHtml(opKey, recordesObj) {
    if (!opKey) {
        return `<div style="font-size:12px; color:#94a3b8; text-align:center; padding:8px;">👆 Toque em qualquer quadradinho da grade para ver quem é o recordista da Maratona!</div>`;
    }
    const [a, b] = opKey.split('x').map(Number);
    const reg = recordesObj ? recordesObj[opKey] : null;
    if (!reg || !reg.nome) {
        return `<div style="font-size:12.5px; color:#cbd5e1; text-align:center; padding:8px;">
            ⚪ <strong>${a} × ${b} = ${a * b}</strong> ainda não tem recordista oficial nesta Maratona!<br>
            <small style="color:#94a3b8;">Complete a Maratona com ≥ 80% de precisão para conquistar essa casa.</small>
        </div>`;
    }
    const nomeExibido = _nomePublicoMaratona(reg.nome);
    const cfgM = _obterConfigModalidade(reg.modalidade || "2-5");
    const tempoStr = (Number(reg.tempoMs) / 1000).toFixed(2);
    return `<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding:4px 2px;">
        <div>
            <div style="font-size:14px; font-weight:900; color:#fde047;">👑 ${a} × ${b} = ${a * b} · ${tempoStr}s</div>
            <div style="font-size:12.5px; color:#f8fafc; margin-top:2px;">Recordista: <strong>${_escapeHtml(nomeExibido)}</strong> <small style="color:#94a3b8;">(Turma ${_escapeHtml(reg.turma)})</small></div>
        </div>
        <div style="font-size:11px; color:#94a3b8; text-align:right;">
            <div>Maratona com Barreiras</div>
            <div>${_escapeHtml(cfgM.nome)}</div>
        </div>
    </div>`;
}


function _renderMuralRecordesMaratonaHtml(recordesObj, nomeAluno, turmaAluno) {
    const porAtleta = new Map();
    let totalOcupadas = 0;

    for (let a = 2; a <= 9; a++) {
        for (let b = 1; b <= 10; b++) {
            const opKey = `${a}x${b}`;
            const reg = recordesObj ? recordesObj[opKey] : null;
            if (!reg || !reg.nome || !reg.tempoMs) continue;
            totalOcupadas++;
            const turma = String(reg.turma || '').trim();
            const key = `${_normNomeMaratona(reg.nome)}__${turma}`;
            if (!porAtleta.has(key)) {
                porAtleta.set(key, { nome: reg.nome, turma, qtd: 0, somaTempoMs: 0 });
            }
            const entry = porAtleta.get(key);
            entry.qtd++;
            entry.somaMs += Number(reg.tempoMs) || 0;
        }
    }

    const ranking = Array.from(porAtleta.values()).map(a => ({
        ...a,
        pct: Math.round((a.qtd / 80) * 100),
        mediaTempoMs: a.qtd > 0 ? (a.somaMs / a.qtd) : 999999
    })).sort((a, b) =>
        (b.qtd - a.qtd) ||
        (a.mediaTempoMs - b.mediaTempoMs) ||
        String(a.nome).localeCompare(String(b.nome), 'pt-BR')
    );

    const normNomeAluno = nomeAluno ? _normNomeMaratona(nomeAluno) : null;
    const turmaStrAluno = turmaAluno ? String(turmaAluno).trim() : null;

    let listaDominioHtml = `<div class="maratona-hall-linha" style="justify-content:center; color:#94a3b8; font-size:12px;">Sem registros ainda — complete a Maratona com ≥ 80% de acerto!</div>`;
    let meuResumoHtml = '';

    const vagasLivresMaratona = Math.max(0, 80 - totalOcupadas);
    const pctLivresMaratona = Math.round((vagasLivresMaratona / 80) * 100);
    const linhaLivreMaratonaAlunos = (vagasLivresMaratona > 0)
        ? `<div class="maratona-hall-linha" style="opacity:0.85; border:1px dashed rgba(148,163,184,0.35); background:rgba(15,23,42,0.4);">
            <span class="maratona-hall-nome" style="color:#94a3b8;">⚪ Sem Recordista <small style="color:#64748b;">(${vagasLivresMaratona}/80 operações livres)</small></span>
            <span class="maratona-hall-valor" style="color:#94a3b8;">${pctLivresMaratona}%</span>
        </div>`
        : "";

    if (ranking.length > 0) {
        listaDominioHtml = ranking.slice(0, 5).map((m, i) => {
            const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}º`;
            const ehVoce = normNomeAluno && turmaStrAluno && _normNomeMaratona(m.nome) === normNomeAluno && m.turma === turmaStrAluno;
            const medStr = (m.mediaTempoMs / 1000).toFixed(2);
            return `<div class="maratona-hall-linha ${i < 3 ? `pos-${i + 1}` : ''}" ${ehVoce ? 'style="border:1px solid #10b981; background:rgba(16,185,129,0.14);"' : ''}>
                <span class="maratona-hall-nome">${medal} ${_escapeHtml(_nomePublicoMaratona(m.nome).split(' ')[0])} <small>(${_escapeHtml(m.turma)}) · ${m.qtd}/80 · ${medStr}s</small>${ehVoce ? ' <strong style="color:#6ee7b7;">← Você</strong>' : ''}</span>
                <span class="maratona-hall-valor" style="color:var(--m-gold);">${m.pct}%</span>
            </div>`;
        }).join('') + linhaLivreMaratonaAlunos;

        if (normNomeAluno && turmaStrAluno) {
            const idx = ranking.findIndex(item => _normNomeMaratona(item.nome) === normNomeAluno && item.turma === turmaStrAluno);
            if (idx !== -1) {
                const meu = ranking[idx];
                meuResumoHtml = `<div style="margin-top:8px; padding:7px 10px; border-radius:8px; background:rgba(16,185,129,0.12); border:1px solid rgba(16,185,129,0.35); font-size:12px; color:#d1fae5;">👑 Sua posição: <strong>${idx + 1}º</strong> de ${ranking.length} · <strong>${meu.pct}%</strong> (${meu.qtd}/80 operações)</div>`;
            } else {
                meuResumoHtml = `<div style="margin-top:8px; padding:7px 10px; border-radius:8px; background:rgba(148,163,184,0.1); font-size:11.5px; color:#94a3b8;">👤 Sua turma ainda não possui casas no mapa da Maratona (0%).</div>`;
            }
        }
    }

    const cardDominio = `
        <div class="maratona-hall-card">
            <div class="maratona-hall-card-header"><span class="maratona-hall-card-emoji">👑</span><h4 class="maratona-hall-card-title">Donos do Mapa (Velocidade %)</h4></div>
            <p class="maratona-hall-card-desc">Percentual das 80 operações (2×1 a 9×10) com menor tempo em corridas completas (≥ 80% acerto · ${totalOcupadas}/80 conquistadas).</p>
            <div class="maratona-hall-lista">${listaDominioHtml}</div>
            ${meuResumoHtml}
        </div>
    `;

    let tabela = `<table class="mapa-grid" style="min-width:640px; width:100%;"><thead><tr><th></th>`;
    for (let b = 1; b <= 10; b++) tabela += `<th>${b}</th>`;
    tabela += `</tr></thead><tbody>`;

    for (let a = 2; a <= 9; a++) {
        tabela += `<tr><th>${a}</th>`;
        for (let b = 1; b <= 10; b++) {
            const opKey = `${a}x${b}`;
            const reg = recordesObj ? recordesObj[opKey] : null;
            const temReg = !!(reg && reg.nome && reg.tempoMs);
            const ehMeu = temReg && normNomeAluno && turmaStrAluno &&
                _normNomeMaratona(reg.nome) === normNomeAluno &&
                String(reg.turma || '').trim() === turmaStrAluno;

            let bg = 'rgba(15,23,42,0.5)';
            let bd = 'rgba(148,163,184,0.16)';
            let corTempo = '#64748b';
            let conteudo = `<div style="font-size:10px; font-weight:700; color:#64748b;">${a}×${b}</div><div style="font-size:9px; color:#475569;">—</div>`;

            if (temReg) {
                const tempoStr = (Number(reg.tempoMs) / 1000).toFixed(2) + 's';
                const nomeCurto = _nomeCurtoMuralMaratona(reg.nome);
                if (ehMeu) {
                    bg = 'rgba(251,191,36,0.18)';
                    bd = 'rgba(251,191,36,0.65)';
                    corTempo = '#fde047';
                } else {
                    bg = 'rgba(56,189,248,0.11)';
                    bd = 'rgba(56,189,248,0.32)';
                    corTempo = '#7dd3fc';
                }
                conteudo = `
                    <div style="font-size:9.5px; font-weight:800; color:#94a3b8; line-height:1.1;">${a}×${b}</div>
                    <div style="font-size:10.5px; font-weight:900; color:${corTempo}; line-height:1.15;">${tempoStr}</div>
                    <div style="font-size:8.5px; font-weight:700; color:#e2e8f0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:56px; margin:0 auto;">${_escapeHtml(nomeCurto)}</div>
                `;
            }

            tabela += `<td data-mural-maratona-op="${opKey}" style="cursor:pointer; padding:4px 2px; text-align:center; background:${bg}; border:1px solid ${bd}; border-radius:6px; vertical-align:middle;" title="${temReg ? `${a}×${b}: ${(Number(reg.tempoMs)/1000).toFixed(2)}s (${_escapeHtml(reg.nome)})` : `${a}×${b}: sem recorde`}">${conteudo}</td>`;
        }
        tabela += `</tr>`;
    }
    tabela += `</tbody></table>`;

    const porTurmaVel = new Map();
    for (let a = 2; a <= 9; a++) {
        for (let b = 1; b <= 10; b++) {
            const reg = recordesObj ? recordesObj[`${a}x${b}`] : null;
            if (!reg || !reg.nome || !reg.tempoMs) continue;
            const t = String(reg.turma || '').trim();
            if (!t) continue;
            if (!porTurmaVel.has(t)) porTurmaVel.set(t, { turma: t, qtd: 0, somaMs: 0 });
            const entry = porTurmaVel.get(t);
            entry.qtd++;
            entry.somaMs += Number(reg.tempoMs) || 0;
        }
    }
    const rankTurmasVel = Array.from(porTurmaVel.values()).map(t => ({
        ...t,
        pct: Math.round((t.qtd / 80) * 100),
        mediaTempoMs: t.qtd > 0 ? (t.somaMs / t.qtd) : 999999
    })).sort((a, b) => (b.qtd - a.qtd) || (a.mediaTempoMs - b.mediaTempoMs) || a.turma.localeCompare(b.turma, 'pt-BR'));

    let listaTurmasHtml = `<div class="maratona-hall-linha" style="justify-content:center; color:#94a3b8; font-size:12px;">Sem registros por turma ainda.</div>`;
    let minhaTurmaResumo = '';

    const linhaTurmaLivreMaratona = (vagasLivresMaratona > 0)
        ? `<div class="maratona-hall-linha" style="opacity:0.85; border:1px dashed rgba(148,163,184,0.35); background:rgba(15,23,42,0.4);">
            <span class="maratona-hall-nome" style="color:#94a3b8;">⚪ Sem Recordista <small style="color:#64748b;">(${vagasLivresMaratona}/80 operações sem turma dona)</small></span>
            <span class="maratona-hall-valor" style="color:#94a3b8;">${pctLivresMaratona}%</span>
        </div>`
        : "";

    if (rankTurmasVel.length > 0) {
        listaTurmasHtml = rankTurmasVel.slice(0, 5).map((t, i) => {
            const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}º`;
            const ehMinha = turmaStrAluno && t.turma === turmaStrAluno;
            const medStr = (t.mediaTempoMs / 1000).toFixed(2);
            return `<div class="maratona-hall-linha ${i < 3 ? `pos-${i + 1}` : ''}" ${ehMinha ? 'style="border:1px solid #10b981; background:rgba(16,185,129,0.14);"' : ''}>
                <span class="maratona-hall-nome">${medal} Turma ${_escapeHtml(t.turma)} <small>(${t.qtd}/80 · ${medStr}s)</small>${ehMinha ? ' <strong style="color:#6ee7b7;">← Sua</strong>' : ''}</span>
                <span class="maratona-hall-valor" style="color:var(--m-cyan);">${t.pct}%</span>
            </div>`;
        }).join('') + linhaTurmaLivreMaratona;

        if (turmaStrAluno) {
            const idx = rankTurmasVel.findIndex(t => t.turma === turmaStrAluno);
            if (idx !== -1) {
                const meu = rankTurmasVel[idx];
                minhaTurmaResumo = `<div style="margin-top:8px; padding:7px 10px; border-radius:8px; background:rgba(16,185,129,0.12); border:1px solid rgba(16,185,129,0.35); font-size:12px; color:#d1fae5;">🏫 Sua turma: <strong>${idx + 1}º</strong> de ${rankTurmasVel.length} · <strong>${meu.pct}%</strong> (${meu.qtd}/80 operações)</div>`;
            } else {
                minhaTurmaResumo = `<div style="margin-top:8px; padding:7px 10px; border-radius:8px; background:rgba(148,163,184,0.1); font-size:11.5px; color:#94a3b8;">👤 Sua turma ainda não possui casas no mapa da Maratona (0%).</div>`;
            }
        }
    }

    const cardTurmasVel = `
        <div class="maratona-hall-card">
            <div class="maratona-hall-card-header"><span class="maratona-hall-card-emoji">🏫</span><h4 class="maratona-hall-card-title">Turmas na Velocidade (%)</h4></div>
            <p class="maratona-hall-card-desc">Percentual das 80 casas do Mural da Maratona (2×1 a 9×10) dominadas por cada turma (${totalOcupadas}/80 conquistadas).</p>
            <div class="maratona-hall-lista">${listaTurmasHtml}</div>
            ${minhaTurmaResumo}
        </div>
    `;

    const cardMural = `
        <div class="maratona-hall-card" style="grid-column: 1 / -1;">
            <div class="maratona-hall-card-header"><span class="maratona-hall-card-emoji">⚡</span><h4 class="maratona-hall-card-title">Mural de Velocidade 8×10 (Maratona)</h4></div>
            <p class="maratona-hall-card-desc">Menor tempo registrado por operação (2×1 a 9×10) em corridas completas com ≥ 80% de precisão. Toque em uma conta para ver os detalhes.</p>
            <div style="display:flex; gap:10px; flex-wrap:wrap; margin:8px 0 10px; font-size:11px; color:#cbd5e1;">
                <span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:rgba(251,191,36,0.45);border:1px solid #fbbf24;margin-right:4px;"></span>Seu recorde</span>
                <span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:rgba(56,189,248,0.28);border:1px solid #38bdf8;margin-right:4px;"></span>Recorde de colega</span>
                <span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:rgba(15,23,42,0.7);border:1px solid rgba(148,163,184,0.3);margin-right:4px;"></span>Sem dono ainda</span>
            </div>
            <div data-mural-maratona-detalhe style="background:rgba(15,23,42,0.65); border:1px solid rgba(56,189,248,0.28); border-radius:10px; padding:10px 12px; margin-bottom:10px;">
                ${_renderDetalheCelulaMuralMaratonaHtml(null, recordesObj)}
            </div>
            <div style="overflow-x:auto;">${tabela}</div>
        </div>
    `;

    return cardDominio + cardTurmasVel + cardMural;
}
// ▲▲▲ FIM [M.30-B]


// ▼▼▼ [M.31] Álbum da Maratona ────────────────────────────── INÍCIO ───

const MEDALHAS_MARATONA = [
    // Primeiros Passos
    { id: "m_estreia", nome: "Estreia", icone: "🆕", secao: "primeiros_passos", raridade: "comum", requisito: "Entrar na pista pela primeira vez.", condicao: d => d.totalPartidas >= 1 },
    { id: "m_primeira_barreira", nome: "Primeira Barreira", icone: "🚧", secao: "primeiros_passos", raridade: "comum", requisito: "Completar o Bloco 1.", condicao: d => d.blocosCompletos >= 1 },
    { id: "m_maratonista", nome: "Maratonista", icone: "🏁", secao: "primeiros_passos", raridade: "incomum", requisito: "Completar os 4 blocos.", condicao: d => d.partidasCompletas >= 1 },
    
    // Velocidade
    { id: "m_velocista_b1", nome: "Velocista B1", icone: "⚡", secao: "velocidade", raridade: "comum", requisito: "Completar o Bloco 1 em menos de 15s (ritmo equiv.).", condicao: d => d.melhorTempoB1 > 0 && d.melhorTempoB1 <= 15000 },
    { id: "m_velocista_b2", nome: "Velocista B2", icone: "💨", secao: "velocidade", raridade: "incomum", requisito: "Completar o Bloco 2 em menos de 20s (ritmo equiv.).", condicao: d => d.melhorTempoB2 > 0 && d.melhorTempoB2 <= 20000 },
    { id: "m_velocista_b3", nome: "Velocista B3", icone: "🚀", secao: "velocidade", raridade: "raro", requisito: "Completar o Bloco 3 em menos de 25s (ritmo equiv.).", condicao: d => d.melhorTempoB3 > 0 && d.melhorTempoB3 <= 25000 },
    { id: "m_velocista_b4", nome: "Velocista B4", icone: "🔥", secao: "velocidade", raridade: "epico", requisito: "Completar o Bloco 4 em menos de 30s (ritmo equiv.).", condicao: d => d.melhorTempoB4 > 0 && d.melhorTempoB4 <= 30000 },

    // Precisão
    { id: "m_sem_tropeco", nome: "Sem Tropeço", icone: "🎯", secao: "precisao", raridade: "raro", requisito: "Completar uma maratona sem errar nenhuma conta.", condicao: d => d.partidasPerfeitas >= 1 },
    { id: "m_impecavel", nome: "Impecável", icone: "💎", secao: "precisao", raridade: "lendario", requisito: "Completar 3 maratonas sem errar.", condicao: d => d.partidasPerfeitas >= 3 },

    // Dedicação
    { id: "m_volta_amanha", nome: "Volta Amanhã", icone: "🌅", secao: "dedicacao", raridade: "comum", requisito: "Jogar em 2 dias diferentes.", condicao: d => d.diasDistintos >= 2 },
    { id: "m_maratonista_nato", nome: "Maratonista Nato", icone: "🏃", secao: "dedicacao", raridade: "raro", requisito: "Completar 5 maratonas.", condicao: d => d.partidasCompletas >= 5 },
    { id: "m_sobrevivente", nome: "Sobrevivente", icone: "🛡️", secao: "dedicacao", raridade: "epico", requisito: "Entrar na pista 10 vezes.", condicao: d => d.totalPartidas >= 10 },

    // Recordes
    { id: "m_recorde_pessoal", nome: "Superação", icone: "📈", secao: "recordes", raridade: "incomum", requisito: "Bater seu próprio recorde de tempo total.", condicao: d => d.bateuRecordePessoal },
    { id: "m_cacador_podio", nome: "Caçador de Pódios", icone: "👑", secao: "recordes", raridade: "lendario", requisito: "Ficar no Top 3 Geral da maratona.", condicao: d => d.melhorPosicaoGlobal > 0 && d.melhorPosicaoGlobal <= 3 },

    // Trilha dos Múltiplos
    { id: "m_trilha_explorador", nome: "Explorador da Trilha", icone: "🧭", secao: "trilha", raridade: "comum", requisito: "Completar sua primeira Trilha dos Múltiplos.", condicao: d => d.trilhaTotalConcluidas >= 1 },
    { id: "m_trilha_certeiro", nome: "Passo Certeiro", icone: "🎯", secao: "trilha", raridade: "incomum", requisito: "Completar uma Trilha com 100% de precisão (0 erros).", condicao: d => d.trilhaPerfeitas >= 1 },
    { id: "m_trilha_relampago", nome: "Olho Rápido", icone: "⚡", secao: "trilha", raridade: "raro", requisito: "Completar uma Trilha em Velocidade em ≤ 10s (≥ 80% prec.).", condicao: d => d.trilhaMelhorTempoSprintMs > 0 && d.trilhaMelhorTempoSprintMs <= 10000 },
    { id: "m_trilha_base_ferro", nome: "Base de Ferro (2–5)", icone: "🗺️", secao: "trilha", raridade: "epico", requisito: "Concluir no Modo Velocidade (≥ 80%) as trilhas do 2, 3, 4 e 5.", condicao: d => d.trilhaBase25SprintOk },
    { id: "m_trilha_rei", nome: "Rei das Trilhas", icone: "👑", secao: "trilha", raridade: "lendario", requisito: "Concluir todas as 8 trilhas (2 a 9) em Velocidade com 0 erros.", condicao: d => d.trilhaTodas8PerfeitasSprint }
];

const SECOES_MARATONA = [
    { id: "primeiros_passos", nome: "Primeiros Passos", icone: "📚" },
    { id: "velocidade", nome: "Velocidade", icone: "⚡" },
    { id: "precisao", nome: "Precisão", icone: "🎯" },
    { id: "dedicacao", nome: "Dedicação", icone: "💪" },
    { id: "recordes", nome: "Recordes", icone: "🏆" },
    { id: "trilha", nome: "Trilha dos Múltiplos", icone: "🧭" }
];

const RARIDADES_MARATONA = {
    comum: { nome: "Comum", emoji: "⚪" },
    incomum: { nome: "Incomum", emoji: "🟢" },
    raro: { nome: "Raro", emoji: "🔵" },
    epico: { nome: "Épico", emoji: "🟣" },
    lendario: { nome: "Lendário", emoji: "🟡" }
};

function _compilarDadosAlbum(historicoObj, temposListaOuObj, nome, turma, trilhaProgObj = null) {
    const partidas = Object.values(historicoObj || {});
    const totalPartidas = partidas.length;
    let partidasCompletas = 0;
    let partidasPerfeitas = 0;
    let diasDistintos = new Set();
    let melhorTempoB1 = Infinity, melhorTempoB2 = Infinity, melhorTempoB3 = Infinity, melhorTempoB4 = Infinity;
    let melhorTempoTotal = Infinity;
    let bateuRecordePessoal = false;
    let maxBlocosCompletos = 0;

    partidas.sort((a, b) => new Date(a.data) - new Date(b.data));
    const recordePorMod = {};

    partidas.forEach(p => {
        if (p.blocosCompletos > maxBlocosCompletos) {
            maxBlocosCompletos = p.blocosCompletos || 0;
        }
        
        if (p.status === 'completo') {
            partidasCompletas++;
            const modP = _normalizarModalidadeMaratona(p.modalidade);
            const fatorEscala = (Number(p.perguntasPorBloco) === 20 || modP === "2-9") ? 0.5 : 1;
            if (p.temposBlocos) {
                if (p.temposBlocos[0] > 0) melhorTempoB1 = Math.min(melhorTempoB1, p.temposBlocos[0] * fatorEscala);
                if (p.temposBlocos[1] > 0) melhorTempoB2 = Math.min(melhorTempoB2, p.temposBlocos[1] * fatorEscala);
                if (p.temposBlocos[2] > 0) melhorTempoB3 = Math.min(melhorTempoB3, p.temposBlocos[2] * fatorEscala);
                if (p.temposBlocos[3] > 0) melhorTempoB4 = Math.min(melhorTempoB4, p.temposBlocos[3] * fatorEscala);
            }
            if (p.tempoTotal > 0) {
                if (recordePorMod[modP] !== undefined && p.tempoTotal < recordePorMod[modP]) {
                    bateuRecordePessoal = true;
                }
                if (recordePorMod[modP] === undefined || p.tempoTotal < recordePorMod[modP]) {
                    recordePorMod[modP] = p.tempoTotal;
                }
                melhorTempoTotal = Math.min(melhorTempoTotal, p.tempoTotal);
            }
            if (p.errosTropecos && p.errosTropecos.length === 0) {
                partidasPerfeitas++;
            } else if (!p.errosTropecos) {
                partidasPerfeitas++;
            }
        }
        if (p.data) {
            const d = new Date(p.data);
            diasDistintos.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
        }
    });

    let melhorPosicaoGlobal = 0;
    const listaTemposObjs = Array.isArray(temposListaOuObj) ? temposListaOuObj : (temposListaOuObj ? [temposListaOuObj] : []);
    listaTemposObjs.forEach(temposObj => {
        if (!temposObj) return;
        const completos = Object.values(temposObj).filter(t => t && t.status === 'completo' && t.tempoTotal != null);
        completos.sort((a,b) => a.tempoTotal - b.tempoTotal);
        const idx = completos.findIndex(t => t.nome === nome && t.turma === turma);
        if (idx !== -1) {
            const pos = idx + 1;
            if (melhorPosicaoGlobal === 0 || pos < melhorPosicaoGlobal) {
                melhorPosicaoGlobal = pos;
            }
        }
    });

    let blocosCompletos = partidasCompletas > 0 ? 4 : maxBlocosCompletos;

    const tp = trilhaProgObj || {};
    let trilhaTotalConcluidas = 0;
    let trilhaPerfeitas = 0;
    let trilhaMelhorTempoSprintMs = Infinity;
    for (let f = 2; f <= 9; f++) {
        const item = tp[String(f)];
        if (!item) continue;
        trilhaTotalConcluidas += Number(item.totalConcluidas) || 0;
        trilhaPerfeitas += Number(item.perfeitas) || 0;
        const mMs = Number(item.melhorTempoMs) || 0;
        if (mMs > 0 && mMs < trilhaMelhorTempoSprintMs) trilhaMelhorTempoSprintMs = mMs;
    }
    const trilhaBase25SprintOk = [2, 3, 4, 5].every(f => Number(tp[String(f)]?.sprintElegiveis) >= 1);
    const trilhaTodas8PerfeitasSprint = [2, 3, 4, 5, 6, 7, 8, 9].every(f => Number(tp[String(f)]?.sprintPerfeitas) >= 1);

    return {
        totalPartidas, partidasCompletas, partidasPerfeitas, blocosCompletos, diasDistintos: diasDistintos.size,
        melhorTempoB1: melhorTempoB1 === Infinity ? 0 : melhorTempoB1,
        melhorTempoB2: melhorTempoB2 === Infinity ? 0 : melhorTempoB2,
        melhorTempoB3: melhorTempoB3 === Infinity ? 0 : melhorTempoB3,
        melhorTempoB4: melhorTempoB4 === Infinity ? 0 : melhorTempoB4,
        melhorTempoTotal: melhorTempoTotal === Infinity ? 0 : melhorTempoTotal,
        melhorPosicaoGlobal, bateuRecordePessoal,
        trilhaTotalConcluidas,
        trilhaPerfeitas,
        trilhaMelhorTempoSprintMs: trilhaMelhorTempoSprintMs === Infinity ? 0 : trilhaMelhorTempoSprintMs,
        trilhaBase25SprintOk,
        trilhaTodas8PerfeitasSprint
    };
}

async function _verificarNovasMedalhas(app, eventoId, chaveAluno) {
    try {
        const nome = app.obterNomeAluno();
        const turma = app.obterTurmaAluno();
        
        const [snapMedals, snapHist, snapTrilhaProg, ...snapsTempos] = await Promise.all([
            app.database.ref(`copa_maratona/eventos/${eventoId}/medalhas/${chaveAluno}`).once('value'),
            app.database.ref(`copa_maratona/eventos/${eventoId}/historico/${chaveAluno}`).once('value'),
            app.database.ref(`copa_maratona/eventos/${eventoId}/trilha_progresso/${chaveAluno}`).once('value').catch(() => null),
            ...MARATONA_ORDEM_MODALIDADES.map(mod =>
                app.database.ref(`${_baseDadosModalidade(eventoId, mod)}/tempos`).once('value').then(s => s.val() || {}).catch(() => ({}))
            )
        ]);
        const medalhasSalvas = snapMedals.val() || {};
        const hist = snapHist.val() || {};
        const trilhaProg = (snapTrilhaProg && snapTrilhaProg.val()) ? snapTrilhaProg.val() : {};

        const dados = _compilarDadosAlbum(hist, snapsTempos, nome, turma, trilhaProg);
        
        const novas = [];
        MEDALHAS_MARATONA.forEach(m => {
            if (!medalhasSalvas[m.id] && m.condicao(dados)) {
                novas.push(m.id);
            }
        });

        if (novas.length > 0) {
            const updates = {};
            const agora = new Date().toISOString();
            novas.forEach(id => {
                updates[`copa_maratona/eventos/${eventoId}/medalhas/${chaveAluno}/${id}`] = { data: agora };
            });
            await app.database.ref().update(updates);
            _mostrarPopupNovasMedalhas(novas);
        }
    } catch (e) {
        console.warn("[Álbum Maratona] Erro ao verificar medalhas:", e);
    }
}

function _mostrarPopupNovasMedalhas(ids) {
    const medalhas = ids.map(id => MEDALHAS_MARATONA.find(m => m.id === id)).filter(Boolean);
    if (!medalhas.length) return;

    const overlay = document.createElement("div");
    overlay.className = "maratona-modal-compare";
    overlay.style.zIndex = "999999";

    const tituloModal = medalhas.length > 1 ? `🎉 NOVAS MEDALHAS! (${medalhas.length})` : "🎉 NOVA MEDALHA!";

    let html = `
        <div class="maratona-modal-card" style="max-width: 420px; text-align: center;" role="dialog" aria-modal="true" aria-label="${tituloModal}">
            <div class="maratona-modal-header">
                <h3>${tituloModal}</h3>
                <button type="button" class="maratona-modal-close" aria-label="Fechar">&times;</button>
            </div>
            <div class="maratona-modal-body" style="padding: 18px 20px;">
    `;

    medalhas.forEach(m => {
        html += `
            <div style="margin-bottom: 12px; display: flex; align-items: center; gap: 12px; background: rgba(0,0,0,0.3); padding: 12px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.1);">
                <span style="font-size: 36px; flex-shrink: 0;">${m.icone}</span>
                <div style="text-align: left;">
                    <div style="font-size: 16px; font-weight: 900; color: #fff;">${_escapeHtml(m.nome)}</div>
                    <div style="font-size: 12px; color: #94a3b8;">${_escapeHtml(m.requisito)}</div>
                </div>
            </div>
        `;
    });

    html += `
            </div>
            <div style="padding: 14px 20px; background: rgba(0,0,0,0.28); border-top: 1px solid rgba(34,211,238,0.2); flex-shrink: 0;">
                <button type="button" class="maratona-btn-comecar" data-fechar-medalhas style="margin-top: 0;">Continuar 🚀</button>
            </div>
        </div>
    `;

    overlay.innerHTML = html;

    const fechar = () => {
        document.removeEventListener("keydown", onEsc);
        overlay.remove();
    };
    const onEsc = (ev) => {
        if (ev.key === "Escape") fechar();
    };

    overlay.querySelector(".maratona-modal-close")?.addEventListener("click", fechar);
    overlay.querySelector("[data-fechar-medalhas]")?.addEventListener("click", fechar);
    overlay.addEventListener("click", (ev) => { if (ev.target === overlay) fechar(); });
    document.addEventListener("keydown", onEsc);

    document.body.appendChild(overlay);
    setTimeout(() => { overlay.querySelector("[data-fechar-medalhas]")?.focus(); }, 60);

    try {
        if (window.maratonaDispararFogos) window.maratonaDispararFogos(3);
        if (window.copaApp && typeof window.copaApp.somNovoRecorde === 'function') window.copaApp.somNovoRecorde();
    } catch(e) {}
}

window.abrirAlbumMaratonaModal = async function() {
    const app = window.copaApp;
    if (!app || !app.database) return;
    
    const nome = app.obterNomeAluno();
    const turma = app.obterTurmaAluno();
    if (!nome || !turma) { app.notificar("Identifique-se para ver o álbum.", "aviso"); return; }
    const chaveAluno = app.chaveAluno(nome, turma);

    const snapEv = await app.database.ref('copa_maratona/eventos').once('value');
    const eventos = snapEv.val() || {};
    let eventoId = null;
    for (const [id, dados] of Object.entries(eventos)) {
        if (dados && dados.meta && dados.meta.ativo === true) { eventoId = id; break; }
    }
    if (!eventoId) { app.notificar("Nenhum evento de maratona ativo.", "aviso"); return; }

    const [snapMedals, snapHist, ...snapsTempos] = await Promise.all([
        app.database.ref(`copa_maratona/eventos/${eventoId}/medalhas/${chaveAluno}`).once('value'),
        app.database.ref(`copa_maratona/eventos/${eventoId}/historico/${chaveAluno}`).once('value'),
        ...MARATONA_ORDEM_MODALIDADES.map(mod =>
            app.database.ref(`${_baseDadosModalidade(eventoId, mod)}/tempos`).once('value').then(s => s.val() || {}).catch(() => ({}))
        )
    ]);

    const medalhasSalvas = snapMedals.val() || {};
    const hist = snapHist.val() || {};
    
    const dados = _compilarDadosAlbum(hist, snapsTempos, nome, turma);

    const overlay = document.createElement("div");
    overlay.className = "maratona-album-overlay";
    
    let html = `
        <div class="maratona-album-modal">
            <div class="maratona-album-header">
                <h3>📖 Álbum da Maratona</h3>
                <button class="maratona-album-close" onclick="this.closest('.maratona-album-overlay').remove()">×</button>
            </div>
            <div class="maratona-album-body">
    `;

    SECOES_MARATONA.forEach(sec => {
        const meds = MEDALHAS_MARATONA.filter(m => m.secao === sec.id);
        const coladas = meds.filter(m => medalhasSalvas[m.id]).length;
        
        html += `
            <div class="album-secao" style="margin-bottom: 24px; border-radius: 12px; padding: 16px; background: rgba(10, 22, 40, 0.6); border: 1px solid rgba(56, 189, 248, 0.2);">
                <div class="album-secao-linha1" style="display: flex; align-items: center; gap: 10px; margin-bottom: 12px;">
                    <span class="album-secao-icone" style="font-size: 24px;">${sec.icone}</span>
                    <span class="album-secao-nome" style="font-size: 15px; font-weight: 900; color: var(--neon-cyan, #22d3ee); text-transform: uppercase;">${_escapeHtml(sec.nome)}</span>
                    <span class="album-secao-prog-num" style="margin-left:auto; font-size: 12px; font-weight: 800; color: #94a3b8;">${coladas}/${meds.length}</span>
                </div>
                <div class="album-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 12px;">
        `;
        
        meds.forEach(m => {
            const colada = !!medalhasSalvas[m.id];
            const rar = RARIDADES_MARATONA[m.raridade];
            
            const cls = colada ? `colada r-${m.raridade}` : `vazia r-${m.raridade}`;
            
            html += `
                <div class="album-figurinha ${cls}" style="cursor: pointer; position: relative; padding: 14px 10px; border-radius: 12px; text-align: center;" onclick="alert('${_escapeHtml(m.requisito)}')">
                    <span style="position: absolute; top: 6px; right: 6px; font-size: 10px; opacity: 0.8; z-index:2;">${rar.emoji}</span>
                    <span class="album-figurinha-icone" style="font-size: 32px; display: block; margin-bottom: 8px; ${colada ? '' : 'filter: grayscale(1) opacity(0.3);'}">${colada ? m.icone : '❓'}</span>
                    <span class="album-figurinha-nome" style="font-size: 12px; font-weight: 800; display: block; margin-bottom: 4px;">${colada ? _escapeHtml(m.nome) : 'Bloqueada'}</span>
                    <span class="album-figurinha-desc" style="font-size: 10.5px; font-weight: 700;">${colada ? '✅ Conquistada' : '🔒 ' + _escapeHtml(m.requisito)}</span>
                </div>
            `;
        });

        html += `</div></div>`;
    });

    html += `</div></div>`;
    overlay.innerHTML = html;
    overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
    document.body.appendChild(overlay);
};

// ▲▲▲ FIM [M.31]


// ▼▼▼ [M.32] Mapa de Tabuadas da Maratona ────────────────── INÍCIO ───

const MAPA_JANELA_AVALIACAO_MARATONA = 10;
const LIMIAR_DOMINIO_MARATONA = 0.90;
const LIMIAR_QUASE_MARATONA = 0.80;
const LIMIAR_DESENV_MARATONA = 0.60;

function _statsDaOperacaoMaratona(historico) {
    const lista = (historico || []).slice(-MAPA_JANELA_AVALIACAO_MARATONA);
    const tentativas = lista.length;
    if (tentativas === 0) return { tentativas: 0, acertos: 0, taxa: 0 };
    const acertos = lista.filter(r => r.acertou).length;
    return { tentativas, acertos, taxa: acertos / tentativas };
}

function _estadoDaOperacaoMaratona(historico, minTent = 5) {
    const s = _statsDaOperacaoMaratona(historico);
    if (s.tentativas === 0) return "cinza";
    if (s.taxa < LIMIAR_DESENV_MARATONA) return "vermelho";
    if (s.taxa < LIMIAR_QUASE_MARATONA) return "amarelo";
    if (s.taxa < LIMIAR_DOMINIO_MARATONA) return "azul";
    if (s.tentativas >= minTent) return "verde";
    return "cinza-parcial";
}

window.abrirMapaMaratonaModal = async function() {
    const app = window.copaApp;
    if (!app || !app.database) return;
    
    const nome = app.obterNomeAluno();
    const turma = app.obterTurmaAluno();
    if (!nome || !turma) { app.notificar("Identifique-se para ver o mapa.", "aviso"); return; }
    const chaveAluno = app.chaveAluno(nome, turma);

    const snapEv = await app.database.ref('copa_maratona/eventos').once('value');
    const eventos = snapEv.val() || {};
    let eventoId = null;
    for (const [id, dados] of Object.entries(eventos)) {
        if (dados && dados.meta && dados.meta.ativo === true) { eventoId = id; break; }
    }
    if (!eventoId) { app.notificar("Nenhum evento ativo.", "aviso"); return; }

    app.notificar("⏳ Carregando mapa...", "info");
    const [snapMapa, snapTrilhaProg] = await Promise.all([
        app.database.ref(`copa_maratona/eventos/${eventoId}/mapas/${chaveAluno}`).once('value'),
        app.database.ref(`copa_maratona/eventos/${eventoId}/trilha_progresso/${chaveAluno}`).once('value').catch(() => null)
    ]);
    const mapaDados = snapMapa.val() || {};
    const trilhaProgDados = (snapTrilhaProg && snapTrilhaProg.val()) ? snapTrilhaProg.val() : {};

    const overlay = document.createElement("div");
    overlay.className = "maratona-mapa-overlay";
    
    let html = `
        <div class="maratona-mapa-modal">
            <div class="maratona-mapa-header">
                <h3>🗺️ Mapa de Tabuadas (Maratona)</h3>
                <button class="maratona-mapa-close" onclick="this.closest('.maratona-mapa-overlay').remove()">×</button>
            </div>
            <div class="maratona-mapa-body">
                <p style="font-size:13px; color:#cbd5e1; margin-bottom:16px; line-height:1.5;">
                    Acompanhe aqui o seu domínio nas operações praticadas durante a Maratona (tabuadas de <strong>2 a 9</strong>, conforme as modalidades liberadas no evento).
                </p>
                <div class="maratona-mapa-grid-wrapper">
                    <table class="maratona-mapa-grid">
                        <thead><tr><th></th>`;
    for (let b = 1; b <= 10; b++) html += `<th>${b}</th>`;
    html += `</tr></thead><tbody>`;

    for (let a = 1; a <= 10; a++) {
        html += `<tr><th>${a}</th>`;
        for (let b = 1; b <= 10; b++) {
            const k = `${a}x${b}`;
            const hist = mapaDados[k] ? mapaDados[k].historico : [];
            const est = _estadoDaOperacaoMaratona(hist);
            const s = _statsDaOperacaoMaratona(hist);
            const tentTxt = s.tentativas > 0 ? `<span style="position:absolute;bottom:2px;right:4px;font-size:9px;opacity:0.7;">${s.tentativas}</span>` : "";
            
            html += `<td class="maratona-mapa-celula ${est}" style="position:relative; cursor:help;" title="${a}x${b} · ${s.acertos}/${s.tentativas} acertos">
                ${a}x${b} ${tentTxt}
            </td>`;
        }
        html += `</tr>`;
    }
    html += `</tbody></table></div>
       <div class="maratona-mapa-legenda">
            <div class="item"><span class="cor" style="background:#22c55e;"></span> Dominada</div>
            <div class="item"><span class="cor" style="background:#e2e8f0; border:2px dashed #0ea5e9;"></span> A confirmar</div>
            <div class="item"><span class="cor" style="background:#38bdf8;"></span> Quase lá</div>
            <div class="item"><span class="cor" style="background:#facc15;"></span> Em treino</div>
            <div class="item"><span class="cor" style="background:#ef4444;"></span> Preciso reforçar</div>
            <div class="item"><span class="cor" style="background:#334155;"></span> Sem prática</div>
        </div>
        <div style="margin-top:20px; padding-top:16px; border-top:1px dashed rgba(148,163,184,0.25);">
            <h4 style="margin:0 0 8px; font-size:14px; font-weight:900; color:#e9d5ff;">🧭 Progresso nas Trilhas dos Múltiplos (2 a 9)</h4>
            <p style="font-size:12px; color:#94a3b8; margin:0 0 12px;">Separado do mapa de cálculo mental acima, acompanhe aqui sua maestria nas sequências de múltiplos:</p>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(95px, 1fr)); gap:8px;">
                ${[2, 3, 4, 5, 6, 7, 8, 9].map(f => {
                    const p = trilhaProgDados[String(f)];
                    let bg = "rgba(15,23,42,0.55)", bd = "rgba(148,163,184,0.22)", st = "⚪ Sem prática", cor = "#94a3b8";
                    if (p) {
                        const mMs = Number(p.melhorTempoMs) || 0;
                        if (mMs > 0 && mMs <= 10000) {
                            bg = "rgba(168,85,247,0.18)"; bd = "rgba(168,85,247,0.55)"; cor = "#e9d5ff";
                            st = `🚀 ${_formatarTempo(mMs)}`;
                        } else if (mMs > 0) {
                            bg = "rgba(251,191,36,0.14)"; bd = "rgba(251,191,36,0.45)"; cor = "#fde047";
                            st = `⚡ ${_formatarTempo(mMs)}`;
                        } else if (p.zenConcluidas > 0) {
                            bg = "rgba(16,185,129,0.14)"; bd = "rgba(16,185,129,0.45)"; cor = "#6ee7b7";
                            st = "🧘 Estudada";
                        }
                    }
                    return `<div style="background:${bg}; border:1px solid ${bd}; border-radius:10px; padding:9px 6px; text-align:center;">
                        <div style="font-size:12.5px; font-weight:900; color:#f8fafc;">Tabuada ${f}</div>
                        <div style="font-size:11px; font-weight:800; color:${cor}; margin-top:3px;">${st}</div>
                    </div>`;
                }).join("")}
            </div>
        </div>
    </div></div>`;
    overlay.innerHTML = html;
    overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
    document.body.appendChild(overlay);
};

// ▲▲▲ FIM [M.32]
