/**
 * copa/progresso.js
 * Mapa de Tabuadas, Certificados, Álbum, Meta Pessoal e Desempenho
 * Extraído dos blocos [09], [10], [11], [15] e [16] do index.html
 */

// ▼▼▼ [09.01] Constantes do mapa + certificados ─────────────────────
    const MAPA_JANELA_AVALIACAO = 10;   // últimas N respostas consideradas
    const MAPA_JANELA_MAX       = 15;   // margem de folga no armazenamento
    const MAPA_MIN_TENT_PADRAO  = 5;    // mínimo de tentativas para "verde"

    const LIMIAR_DOMINIO = 0.90;
    const LIMIAR_QUASE   = 0.80;
    const LIMIAR_DESENV  = 0.60;

    // Níveis de certificado — por MODALIDADE
    const CERT_NIVEIS = {
        prata: {
            id: "prata", nome: "Mestre da Tabuada", icone: "🥈",
            coberturaPct: 85, minTentativas: 5, minTaxa: 0.80,
            maxTempoMediano: null,
            medalhaId: "cert_prata", estrelas: 20, raridade: "raro",
            cor: "prata",
            descricao: "Você demonstrou domínio consistente da maior parte da tabuada."
        },
        ouro: {
            id: "ouro", nome: "Lenda da Tabuada", icone: "🥇",
            coberturaPct: 95, minTentativas: 8, minTaxa: 0.90,
            maxTempoMediano: { "2-5": 2.0, "6-9": 2.5, "0-10": 3.0 },
            medalhaId: "cert_ouro", estrelas: 40, raridade: "epico",
            cor: "ouro",
            descricao: "Você atingiu velocidade e precisão de campeão."
        },
        lendaria: {
            id: "lendaria", nome: "Maestria Total", icone: "💎",
            coberturaPct: 100, minTentativas: 10, minTaxa: 0.90,
            maxTempoMediano: { "2-5": 2.0, "6-9": 2.5, "0-10": 3.0 },
            medalhaId: "cert_lendaria", estrelas: 60, raridade: "lendario",
            cor: "lendaria",
            descricao: "Domínio absoluto e comprovado de todas as tabuadas."
        }
    };
    const CERT_ORDEM = ["lendaria", "ouro", "prata"]; // do mais alto pro mais baixo

    function obterOperacoesDaModalidade(mod) {
        const fatores = MODALIDADES[mod]?.fatores || [];
        const ops = [];
        fatores.forEach(a => { for (let b = 1; b <= 10; b++) ops.push(`${a}x${b}`); });
        return ops;
    }
    // ▲▲▲ FIM [09.01]

    // ▼▼▼ [09.02] Helpers de histórico e estado da operação ─────────────
    // v10.5.5 · Schema estendido: cada resposta pode carregar
    //   { tentativas, pistaUsada }. Isso permite ao motor Aprender
    //   registrar se o aluno chegou sozinho ou precisou de ajuda.
    //
    // Regra de cap (nova em v10.5.5):
    //   · Se nas últimas 5 respostas há pista 3 / "revelou" / 3+ tentativas
    //     → a operação NÃO chega a "verde". Cap em "amarelo".
    //   · Se há pista 1-2 ou 2 tentativas → cap em "azul".
    //   · Caso contrário → sem cap (pode chegar a "verde").
    //
    // Compatibilidade: respostas antigas (sem tentativas/pistaUsada)
    // não sofrem cap — o comportamento anterior é preservado.

    function normalizarHistoricoOperacao(valor) {
        if (!valor) return [];
        if (Array.isArray(valor.historico)) return valor.historico.slice();
        if (Array.isArray(valor.respostas)) {
            return valor.respostas.map(r => {
                const out = { acertou: !!r.acertou, tempo: Number(r.tempo) || 0, data: Date.now() };
                if (r.tentativas !== undefined) out.tentativas = Number(r.tentativas) || 1;
                if (r.pistaUsada !== undefined) out.pistaUsada = r.pistaUsada;
                return out;
            });
        }
        const acertos = Number(valor.acertos) || 0;
        const erros   = Number(valor.erros)   || 0;
        const total   = acertos + erros;
        if (total === 0) return [];
        const pseudo = [];
        const agora = Date.now();
        for (let i = 0; i < Math.min(acertos, MAPA_JANELA_MAX); i++) pseudo.push({ acertou: true,  tempo: 0, data: agora });
        for (let i = 0; i < Math.min(erros,   MAPA_JANELA_MAX); i++) pseudo.push({ acertou: false, tempo: 0, data: agora });
        return pseudo.slice(-MAPA_JANELA_MAX);
    }

    function statsDaOperacao(historico) {
        const lista = (historico || []).slice(-MAPA_JANELA_AVALIACAO);
        const tentativas = lista.length;
        if (tentativas === 0) {
            return { tentativas: 0, acertos: 0, taxa: 0, tempoMediano: null, tempoMedio: null, capMaximo: "verde" };
        }
        const acertos = lista.filter(r => r.acertou).length;
        const taxa = acertos / tentativas;
        const tempos = lista.filter(r => r.acertou && Number.isFinite(r.tempo) && r.tempo > 0)
                            .map(r => r.tempo).sort((a, b) => a - b);
        let mediana = null;
        if (tempos.length) {
            const meio = Math.floor(tempos.length / 2);
            mediana = (tempos.length % 2 === 0) ? (tempos[meio - 1] + tempos[meio]) / 2 : tempos[meio];
        }
        const tMedio = tempos.length ? tempos.reduce((s, v) => s + v, 0) / tempos.length : null;

        // Cap por uso de pista (motor Aprender). Analisa só as últimas 5.
        const recentes = lista.slice(-5);
        let temPistaAlta = false;
        let temPistaBaixa = false;
        for (const r of recentes) {
            const tent = Number(r.tentativas) || 1;
            const pista = r.pistaUsada;
            const pistaNum = (typeof pista === "number") ? pista : null;
            if (pista === "revelou" || (pistaNum !== null && pistaNum >= 3) || tent >= 3) {
                temPistaAlta = true;
            } else if ((pistaNum !== null && pistaNum >= 1) || tent >= 2) {
                temPistaBaixa = true;
            }
        }
        const capMaximo = temPistaAlta ? "amarelo" : (temPistaBaixa ? "azul" : "verde");

        return { tentativas, acertos, taxa, tempoMediano: mediana, tempoMedio: tMedio, capMaximo };
    }

    function estadoDaOperacao(historico, minTent = MAPA_MIN_TENT_PADRAO) {
        const s = statsDaOperacao(historico);
        if (s.tentativas === 0) return "cinza";
        if (s.taxa < LIMIAR_DESENV) return "vermelho";
        if (s.taxa < LIMIAR_QUASE)  return "amarelo";
        if (s.taxa < LIMIAR_DOMINIO) return "azul";
        if (s.tentativas >= minTent) {
            if (s.capMaximo === "amarelo") return "amarelo";
            if (s.capMaximo === "azul")    return "azul";
            return "verde";
        }
        return "cinza-parcial";
    }

    function corDaOperacao(d) {
        return estadoDaOperacao(normalizarHistoricoOperacao(d));
    }
    // ▲▲▲ FIM [09.02]

// ▼▼▼ [09.03] Leitura/escrita do mapa (novo formato) ────────────────
    function _obterCaminhoMapaEvento(opcoes = {}) {
        const ehOlimp = (typeof ehEscopoMapaOlimpiadas === "function") && ehEscopoMapaOlimpiadas(opcoes);
        return ehOlimp ? CAMINHO_OLIMPIADAS_MAPA : CAMINHO_MAPA_TABUADAS;
    }

    function _obterCaminhoCoresEvento(opcoes = {}) {
        const ehOlimp = (typeof ehEscopoMapaOlimpiadas === "function") && ehEscopoMapaOlimpiadas(opcoes);
        return ehOlimp ? CAMINHO_OLIMPIADAS_CORES : CAMINHO_ULTIMAS_CORES;
    }

    async function obterMapaFirebase(nome, turma, mod, opcoes = {}) {
        try {
            const chave = chaveAlunoCopa(nome, turma);
            const caminhoMapa = _obterCaminhoMapaEvento(opcoes);
            const snap = await database.ref(`${caminhoMapa}/${chave}/${mod}`).once("value");
            const dados = snap.val();
            
            if (dados) { 
                localStorage.setItem(chaveLocalMapa(nome, turma, mod, opcoes), JSON.stringify(dados)); 
                return dados; 
            }
            
            localStorage.removeItem(chaveLocalMapa(nome, turma, mod, opcoes));
            return null;
            
        } catch(e) { 
            console.warn("Falha ao ler mapa do Firebase, usando fallback local (offline):", e); 
            return obterMapaLocal(nome, turma, mod, opcoes); 
        }
    }
    
    function obterMapaLocal(nome, turma, mod, opcoes = {}) {
        try { const raw = localStorage.getItem(chaveLocalMapa(nome, turma, mod, opcoes)); return raw ? JSON.parse(raw) : null; }
        catch(e) { return null; }
    }
    
    async function salvarMapaFirebase(nome, turma, mod, dados, opcoes = {}) {
        localStorage.setItem(chaveLocalMapa(nome, turma, mod, opcoes), JSON.stringify(dados));
        try {
            const chave = chaveAlunoCopa(nome, turma);
            const caminhoMapa = _obterCaminhoMapaEvento(opcoes);
            await database.ref(`${caminhoMapa}/${chave}/${mod}`).set(dados);
            // ⚠️ OTIMIZAÇÃO: Limpa o cache da Home pois os dados mudaram
            if (typeof _homeMapaCache !== "undefined") _homeMapaCache = null;
        } catch(e) { console.warn("Mapa salvo apenas localmente:", e); }
    }

    async function incrementarMapaAluno(nome, turma, mod, deltas, opcoes = {}) {
        if (!deltas || Object.keys(deltas).length === 0) return;
        let atual = await obterMapaFirebase(nome, turma, mod, opcoes) || obterMapaLocal(nome, turma, mod, opcoes) || {};
        const agora = Date.now();
        Object.entries(deltas).forEach(([k, d]) => {
            if (!atual[k]) atual[k] = { historico: [] };
            let hist = normalizarHistoricoOperacao(atual[k]);
            if (Array.isArray(d.respostas)) {
                d.respostas.forEach(r => {
                    hist.push({
                        acertou: !!r.acertou,
                        tempo: Number(r.tempo) || 0,
                        data: agora
                    });
                });
            } else if (d.tentativas || d.acertos || d.erros) {
                const tot = (d.acertos || 0) + (d.erros || 0);
                const ac  = d.acertos || 0;
                for (let i = 0; i < tot; i++) hist.push({ acertou: i < ac, tempo: 0, data: agora });
            }
            if (hist.length > MAPA_JANELA_MAX) hist = hist.slice(-MAPA_JANELA_MAX);
            atual[k] = { historico: hist };
        });
        await salvarMapaFirebase(nome, turma, mod, atual, opcoes);
        // ⚠️ OTIMIZAÇÃO: Garante limpeza do cache após salvar
        if (typeof _homeMapaCache !== "undefined") _homeMapaCache = null;

        // Atualiza a Ofensiva diária (Classificatória, Treinos e Corridas passam por aqui)
        registrarOfensivaDia(nome, turma).catch(() => {});

        return atual;
    }

    async function obterDesempenhoOperacoesAgregado(nome, turma, mod, opcoes = {}) {
        let dados = await obterMapaFirebase(nome, turma, mod, opcoes);
        if (!dados || !Object.keys(dados).length) dados = obterMapaLocal(nome, turma, mod, opcoes);
        return dados || {};
    }

    const _PRIORIDADE_ESTADO_MAPA = {
        "verde": 5,
        "azul": 4,
        "cinza-parcial": 3,
        "amarelo": 2,
        "vermelho": 1,
        "cinza": 0
    };

    function _mesclarOperacaoMelhorEstado(listaHistoricos) {
        let melhorHist = [];
        let melhorScore = -1;
        let melhorTent = -1;

        listaHistoricos.forEach(h => {
            if (!Array.isArray(h) || h.length === 0) return;
            const est = estadoDaOperacao(h);
            const score = _PRIORIDADE_ESTADO_MAPA[est] ?? 0;
            if (score > melhorScore || (score === melhorScore && h.length > melhorTent)) {
                melhorScore = score;
                melhorTent = h.length;
                melhorHist = h;
            }
        });
        return melhorHist;
    }

    async function _obterEventoMaratonaMaisRecenteId() {
        if (typeof database === "undefined" || !database) return null;
        try {
            const snap = await database.ref("copa_maratona/eventos").once("value");
            const eventos = snap.val() || {};
            let escolhido = null;
            let maxTs = -1;
            for (const [id, dados] of Object.entries(eventos)) {
                const meta = dados && dados.meta;
                if (!meta) continue;
                if (meta.ativo === true) return id;
                const ts = Number(meta.criadoEm) || 0;
                if (ts > maxTs) { maxTs = ts; escolhido = id; }
            }
            return escolhido;
        } catch(e) {
            return null;
        }
    }

    async function _obterMapaEventoUnico(nome, turma, opcoes) {
        const mods = Object.keys(MODALIDADES);
        const resultados = await Promise.all(
            mods.map(m => obterMapaFirebase(nome, turma, m, opcoes).catch(() => null))
        );
        const combinado = {};
        mods.forEach((m, i) => {
            const dados = resultados[i];
            if (!dados) return;
            Object.entries(dados).forEach(([k, d]) => {
                const h = normalizarHistoricoOperacao(d);
                if (!combinado[k]) combinado[k] = { historico: [] };
                combinado[k].historico = combinado[k].historico.concat(h);
                if (combinado[k].historico.length > MAPA_JANELA_MAX) {
                    combinado[k].historico = combinado[k].historico.slice(-MAPA_JANELA_MAX);
                }
            });
        });
        return combinado;
    }

    async function obterDesempenhoOperacoesGlobalLivre(nome, turma) {
        const chave = chaveAlunoCopa(nome, turma);
        const [mapaClassif, mapaOlimp, eventoMaratonaId] = await Promise.all([
            _obterMapaEventoUnico(nome, turma, { evento: "classificatoria" }).catch(() => ({})),
            _obterMapaEventoUnico(nome, turma, { evento: "olimpiadas" }).catch(() => ({})),
            _obterEventoMaratonaMaisRecenteId().catch(() => null)
        ]);

        let mapaMaratona = {};
        if (eventoMaratonaId && chave && typeof database !== "undefined" && database) {
            try {
                const snapM = await database.ref(`copa_maratona/eventos/${eventoMaratonaId}/mapas/${chave}`).once("value");
                mapaMaratona = snapM.val() || {};
            } catch(e) {}
        }

        const todasChaves = new Set([
            ...Object.keys(mapaClassif || {}),
            ...Object.keys(mapaOlimp || {}),
            ...Object.keys(mapaMaratona || {})
        ]);

        const combinado = {};
        todasChaves.forEach(opKey => {
            const hC = normalizarHistoricoOperacao(mapaClassif[opKey]);
            const hO = normalizarHistoricoOperacao(mapaOlimp[opKey]);
            const hM = normalizarHistoricoOperacao(mapaMaratona[opKey]);
            const melhor = _mesclarOperacaoMelhorEstado([hC, hO, hM]);
            if (melhor.length > 0) {
                combinado[opKey] = { historico: melhor };
            }
        });
        return combinado;
    }

    async function obterDesempenhoOperacoesGlobal(nome, turma, opcoes = {}) {
        const ehLivre = (!opcoes || !opcoes.evento) &&
            !window._contextoTreinoEvento &&
            (typeof modoEventoAtual !== "undefined" && modoEventoAtual === "livre");
        if (ehLivre) {
            return await obterDesempenhoOperacoesGlobalLivre(nome, turma);
        }
        return await _obterMapaEventoUnico(nome, turma, opcoes);
    }

    // ─── Motor de Ofensiva (Streak diária nos 3 eventos) ───
    function _obterDataLocalKey(dt = new Date()) {
        const y = dt.getFullYear();
        const m = String(dt.getMonth() + 1).padStart(2, "0");
        const d = String(dt.getDate()).padStart(2, "0");
        return `${y}-${m}-${d}`;
    }

    function _obterOntemLocalKey() {
        const dt = new Date();
        dt.setDate(dt.getDate() - 1);
        return _obterDataLocalKey(dt);
    }

    function _chaveLocalOfensiva(nome, turma) {
        return `${PREFIXO_LOCAL_OFENSIVA}${chaveAlunoCopa(nome, turma)}`;
    }

    function obterOfensivaLocal(nome, turma) {
        try {
            const raw = localStorage.getItem(_chaveLocalOfensiva(nome, turma));
            return raw ? JSON.parse(raw) : null;
        } catch(e) { return null; }
    }

    async function obterOfensivaAluno(nome, turma) {
        if (!nome || !turma) return null;
        try {
            const chave = chaveAlunoCopa(nome, turma);
            const snap = await database.ref(`${CAMINHO_OFENSIVA}/${chave}`).once("value");
            const dados = snap.val();
            if (dados) {
                try { localStorage.setItem(_chaveLocalOfensiva(nome, turma), JSON.stringify(dados)); } catch(e) {}
                return dados;
            }
            return obterOfensivaLocal(nome, turma);
        } catch(e) {
            return obterOfensivaLocal(nome, turma);
        }
    }

    async function registrarOfensivaDia(nome, turma) {
        if (!nome || !turma) return null;
        const hoje = _obterDataLocalKey();
        const ontem = _obterOntemLocalKey();
        const chave = chaveAlunoCopa(nome, turma);
        if (!chave) return null;

        let atualObj = null;
        try {
            const snap = await database.ref(`${CAMINHO_OFENSIVA}/${chave}`).once("value");
            atualObj = snap.val();
        } catch(e) {
            atualObj = obterOfensivaLocal(nome, turma);
        }
        if (!atualObj) atualObj = obterOfensivaLocal(nome, turma) || {};

        if (atualObj.ultimoDia === hoje) {
            const dias = Array.isArray(atualObj.diasRecentes) ? atualObj.diasRecentes : [];
            if (dias.includes(hoje)) return atualObj;
        }

        let novoAtual = 1;
        let subiuHoje = false;
        if (atualObj.ultimoDia === hoje) {
            novoAtual = Math.max(1, Number(atualObj.atual) || 1);
        } else if (atualObj.ultimoDia === ontem) {
            novoAtual = (Number(atualObj.atual) || 0) + 1;
            subiuHoje = true;
        } else {
            novoAtual = 1;
            subiuHoje = true;
        }

        const novoRecorde = Math.max(Number(atualObj.recorde) || 0, novoAtual);
        const setDias = new Set(Array.isArray(atualObj.diasRecentes) ? atualObj.diasRecentes : []);
        setDias.add(hoje);
        const diasRecentes = Array.from(setDias).sort().slice(-14);

        const novoObj = {
            atual: novoAtual,
            recorde: novoRecorde,
            ultimoDia: hoje,
            diasRecentes,
            atualizadoEm: Date.now()
        };

        try { localStorage.setItem(_chaveLocalOfensiva(nome, turma), JSON.stringify(novoObj)); } catch(e) {}
        try { await database.ref(`${CAMINHO_OFENSIVA}/${chave}`).set(novoObj); } catch(e) {}

        if (subiuHoje && novoAtual >= 2 && typeof notificar === "function") {
            setTimeout(() => {
                notificar(`🔥 Ofensiva: ${novoAtual} dias seguidos treinando!`, "sucesso", 4500);
            }, 600);
        }

        if (typeof renderizarOfensivaHome === "function") {
            renderizarOfensivaHome(nome, turma, novoObj);
        }
        return novoObj;
    }

    function _renderizarHtmlOfensiva(dados) {
        const hoje = _obterDataLocalKey();
        const ontem = _obterOntemLocalKey();
        const diasSet = new Set(Array.isArray(dados?.diasRecentes) ? dados.diasRecentes : []);
        const ultimo = dados?.ultimoDia || null;
        const recorde = Number(dados?.recorde) || 0;
        const atual = Number(dados?.atual) || 0;

        let cls = "nova";
        let titulo = "🔥 Comece sua ofensiva hoje!";
        let sub = "Jogue qualquer partida, treino, corrida ou maratona.";

        if (ultimo === hoje && atual > 0) {
            cls = "ativa";
            titulo = `🔥 ${atual} ${atual === 1 ? "dia seguido" : "dias seguidos"}!`;
            sub = recorde > atual
                ? `Ofensiva garantida hoje · Recorde: ${recorde} dias`
                : `Novo recorde pessoal ativo hoje!`;
        } else if (ultimo === ontem && atual > 0) {
            cls = "risco";
            titulo = `⏳ ${atual} ${atual === 1 ? "dia seguido" : "dias seguidos"} — jogue hoje!`;
            sub = `Faça 1 partida ou treino hoje para não perder sua sequência.`;
        } else if (recorde > 0) {
            cls = "nova";
            titulo = `🔥 Recomece sua ofensiva hoje!`;
            sub = `Seu melhor recorde é de ${recorde} ${recorde === 1 ? "dia" : "dias"}.`;
        }

        const letrasSemana = ["D", "S", "T", "Q", "Q", "S", "S"];
        let dotsHtml = "";
        for (let offset = 6; offset >= 0; offset--) {
            const dt = new Date();
            dt.setDate(dt.getDate() - offset);
            const k = _obterDataLocalKey(dt);
            const letra = letrasSemana[dt.getDay()];
            const feito = diasSet.has(k);
            const ehHoje = offset === 0;
            const dotCls = feito ? "feito" : (ehHoje ? "hoje-pendente" : "");
            const titleTxt = ehHoje ? (feito ? "Hoje: concluído!" : "Hoje: jogue para marcar") : k;
            dotsHtml += `<span class="ofensiva-dia-dot ${dotCls}" title="${titleTxt}">${feito ? "🔥" : letra}</span>`;
        }

        return `
            <div class="ofensiva-pill ${cls}">
                <div class="ofensiva-info">
                    <span class="ofensiva-titulo">${escaparHtml(titulo)}</span>
                    <span class="ofensiva-sub">${escaparHtml(sub)}</span>
                </div>
                <div class="ofensiva-dias-mini" aria-label="Últimos 7 dias de prática">
                    ${dotsHtml}
                </div>
            </div>
        `;
    }

    async function renderizarOfensivaHome(nome, turma, dadosJaCarregados = null) {
        const ctn = document.getElementById("hero-ofensiva-container");
        if (!ctn) return;

        if (!nome || !turma) {
            ctn.innerHTML = "";
            ctn.style.minHeight = "0";
            return;
        }

        ctn.style.minHeight = "";

        if (dadosJaCarregados) {
            ctn.innerHTML = _renderizarHtmlOfensiva(dadosJaCarregados);
            return;
        }

        // Desenha primeiro do cache local para não causar pulo na tela (CLS = 0)
        const local = obterOfensivaLocal(nome, turma);
        ctn.innerHTML = _renderizarHtmlOfensiva(local);

        const remoto = await obterOfensivaAluno(nome, turma);
        if (remoto) {
            ctn.innerHTML = _renderizarHtmlOfensiva(remoto);
        }
    }
    // ▲▲▲ FIM [09.03]
// ▼▼▼ [09.04] Últimas cores + promoções ────────────────────────────
    async function obterUltimasCoresFirebase(nome, turma, mod, opcoes = {}) {
        try {
            const chave = chaveAlunoCopa(nome, turma);
            const caminhoCores = _obterCaminhoCoresEvento(opcoes);
            const snap = await database.ref(`${caminhoCores}/${chave}/${mod}`).once("value");
            const dados = snap.val() || {};
            localStorage.setItem(chaveLocalCores(nome, turma, mod, opcoes), JSON.stringify(dados));
            return dados;
        } catch(e) {
            try { return JSON.parse(localStorage.getItem(chaveLocalCores(nome, turma, mod, opcoes)) || "{}"); }
            catch(_) { return {}; }
        }
    }
    async function salvarUltimasCoresFirebase(nome, turma, mod, cores, opcoes = {}) {
        localStorage.setItem(chaveLocalCores(nome, turma, mod, opcoes), JSON.stringify(cores));
        try {
            const chave = chaveAlunoCopa(nome, turma);
            const caminhoCores = _obterCaminhoCoresEvento(opcoes);
            await database.ref(`${caminhoCores}/${chave}/${mod}`).set(cores);
        } catch(e) { console.warn("Cores salvas apenas localmente:", e); }
    }
    async function verificarPromocoes(nome, turma, mod, fonteAtual, opcoes = {}) {
        const chave = chaveLocalCores(nome, turma, mod, opcoes);
        let anterior;
        try { anterior = JSON.parse(localStorage.getItem(chave) || "null"); } catch(_) { anterior = null; }
        if (!anterior) anterior = await obterUltimasCoresFirebase(nome, turma, mod, opcoes) || {};
        const promocoes = [], novasCores = {};
        let temDados = false;
        Object.entries(fonteAtual).forEach(([op, d]) => {
            const h = normalizarHistoricoOperacao(d);
            if (!h.length) return;
            temDados = true;
            const cor = corDaOperacao(h);
            novasCores[op] = cor;
            const corAnt = anterior[op];
            if (corAnt && corAnt !== "verde" && cor === "verde") promocoes.push(op);
        });
        if (temDados) await salvarUltimasCoresFirebase(nome, turma, mod, novasCores, opcoes);
        return promocoes;
    }
    // ▲▲▲ FIM [09.04]

    // ▼▼▼ [09.05] Listas de treino (fracos + inteligente) ──────────────
    function obterListaFracos() {
        const fonte = modoVisualizacaoMapa === "agregado" ? mapaFonteAgregada : mapaFonteUltima;
        const fatoresMod = MODALIDADES[modalidadeAtual]?.fatores || [];
        const fracos = [];
        fatoresMod.forEach(a => {
            for (let b = 1; b <= 10; b++) {
                const k = `${a}x${b}`;
                const h = normalizarHistoricoOperacao(fonte[k]);
                const s = statsDaOperacao(h);
                const est = estadoDaOperacao(h);
                if (est === "vermelho" || est === "amarelo" || est === "azul" || est === "cinza") {
                    fracos.push({ fA: a, fB: b, cor: est, precisao: s.taxa, tentativas: s.tentativas });
                }
            }
        });
        fracos.sort((x, y) => {
            const ord = { cinza: 0, vermelho: 1, amarelo: 2, azul: 3 };
            return (ord[x.cor] ?? 9) - (ord[y.cor] ?? 9) || x.precisao - y.precisao || x.tentativas - y.tentativas;
        });
        return fracos.slice(0, 15);
    }

    async function montarListaTreinoInteligente(nome, turma, mod, minTent = MAPA_MIN_TENT_PADRAO) {
        const mapaMod = await obterMapaFirebase(nome, turma, mod) || obterMapaLocal(nome, turma, mod) || {};
        const ops = obterOperacoesDaModalidade(mod);
        const lista = ops.map(op => {
            const h = normalizarHistoricoOperacao(mapaMod[op]);
            const est = estadoDaOperacao(h, minTent);
            const s = statsDaOperacao(h);
            let peso = 1;
            if (est === "cinza") peso = 10;
            else if (est === "vermelho") peso = 8;
            else if (est === "amarelo") peso = 6;
            else if (est === "azul") peso = 4;
            else if (est === "cinza-parcial") peso = 3;
            return { op, fA: Number(op.split("x")[0]), fB: Number(op.split("x")[1]), peso, est, stats: s };
        });
        return lista.sort((a, b) => b.peso - a.peso);
    }

    async function contarPendentesTreino(nome, turma, mod, minTent = MAPA_MIN_TENT_PADRAO, opcoes = {}) {
        const mapaMod = await obterMapaFirebase(nome, turma, mod, opcoes) || obterMapaLocal(nome, turma, mod, opcoes) || {};
        const ops = obterOperacoesDaModalidade(mod);
        const cont = { cinza: 0, vermelho: 0, amarelo: 0, azul: 0, parcial: 0, verde: 0 };
        ops.forEach(op => {
            const est = estadoDaOperacao(normalizarHistoricoOperacao(mapaMod[op]), minTent);
            if (est === "cinza") cont.cinza++;
            else if (est === "vermelho") cont.vermelho++;
            else if (est === "amarelo") cont.amarelo++;
            else if (est === "azul") cont.azul++;
            else if (est === "cinza-parcial") cont.parcial++;
            else if (est === "verde") cont.verde++;
        });
        const pendentes = cont.cinza + cont.vermelho + cont.amarelo + cont.azul + cont.parcial;
        return { ...cont, pendentes, total: ops.length };
    }
    // ▲▲▲ FIM [09.05]

    // ▼▼▼ [09.06] Renderização do mapa ─────────────────────────────────
    function renderizarMapa() {
        const fonte = modoVisualizacaoMapa === "agregado" ? mapaFonteAgregada : mapaFonteUltima;
        const cont = { verde: 0, azul: 0, amarelo: 0, vermelho: 0, cinza: 0, parcial: 0 };
        const ops = obterOperacoesDaModalidade(modalidadeAtual);
        ops.forEach(op => {
            const est = estadoDaOperacao(normalizarHistoricoOperacao(fonte[op]));
            const chave = est === "cinza-parcial" ? "parcial" : est;
            cont[chave]++;
        });
        const dominadas = cont.verde;
        const domPct = ops.length ? Math.round((dominadas / ops.length) * 100) : 0;

        let h = `<div class="mapa-tabuadas-v2">`;
        h += `<div class="mapa-toggle">
                <button class="toggle-btn ${modoVisualizacaoMapa === 'agregado' ? 'ativa' : ''}" onclick="mudarVisualizacaoMapa('agregado')">📚 Todas as partidas</button>
                <button class="toggle-btn ${modoVisualizacaoMapa === 'ultima' ? 'ativa' : ''}" onclick="mudarVisualizacaoMapa('ultima')">🎯 Uma partida</button>
              </div>`;
        h += `<p class="mapa-fonte-aviso">${modoVisualizacaoMapa === 'agregado' ? 'Somando o desempenho recente (últimas 10 respostas por operação).' : 'Mostrando apenas uma partida.'}</p>`;

        h += `<div class="mapa-resumo">
                <div class="resumo-titulo">🏆 Domínio: <strong>${domPct}%</strong> <span style="font-size:12px;color:var(--text-muted);">(${dominadas}/${ops.length} operações)</span></div>
                <div class="resumo-contadores">
                    <span class="contador verde">🟢 Dominadas: ${cont.verde}</span>
                    <span class="contador" style="background:#ecfeff;color:#0e7490;border-color:#67e8f9;">🔷 A confirmar: ${cont.parcial}</span>
                    <span class="contador" style="background:#e0f2fe;color:#075985;border-color:#7dd3fc;">🔵 Quase lá: ${cont.azul}</span>
                    <span class="contador amarelo">🟡 Em treino: ${cont.amarelo}</span>
                    <span class="contador vermelho">🔴 Preciso reforçar: ${cont.vermelho}</span>
                    <span class="contador cinza">⚪ Sem prática: ${cont.cinza}</span>
                </div>
              </div>`;

        const ehMapaOlimp = (typeof ehEscopoMapaOlimpiadas === "function") && ehEscopoMapaOlimpiadas();
        if (!ehMapaOlimp) {
            h += renderizarResumoCertificados(fonte, modalidadeAtual);
        }

        const qFracos = cont.vermelho + cont.amarelo + cont.azul + cont.cinza + cont.parcial;
        if (qFracos >= 3) {
            h += `<button class="btn-treinar-fracos btn-treinar-fracos-var" onclick="treinarPontosFracosVariacoes()">🔀 Treinar operações pendentes com variações</button>`;
        }

        h += `<div class="mapa-legenda">
                <span class="legenda-item"><span class="legenda-cor verde"></span> Dominada</span>
                <span class="legenda-item"><span class="legenda-cor parcial"></span> A confirmar</span>
                <span class="legenda-item"><span class="legenda-cor azul" style="background:#38bdf8;"></span> Quase lá</span>
                <span class="legenda-item"><span class="legenda-cor amarelo"></span> Em treino</span>
                <span class="legenda-item"><span class="legenda-cor vermelho"></span> Preciso reforçar</span>
                <span class="legenda-item"><span class="legenda-cor cinza"></span> Sem prática</span>
              </div>`;

        h += `<div class="mapa-grid-wrapper"><table class="mapa-grid"><thead><tr><th></th>`;
        for (let b = 1; b <= 10; b++) h += `<th>${b}</th>`;
        h += `</tr></thead><tbody>`;
        const fatores = MODALIDADES[modalidadeAtual]?.fatores || FATORES_MAPA;
        fatores.forEach(a => {
            h += `<tr><th>${a}</th>`;
            for (let b = 1; b <= 10; b++) {
                const k = `${a}x${b}`;
                const hh = normalizarHistoricoOperacao(fonte[k]);
                const s = statsDaOperacao(hh);
                const est = estadoDaOperacao(hh);
                const classeExtra = est === "cinza-parcial" ? "cinza-parcial" : est;
                const tentTxt = s.tentativas > 0 ? `<span class="mapa-celula-badge-tent">${s.tentativas}</span>` : "";
                const titulo = s.tentativas > 0
                    ? `${a}×${b} · ${s.acertos}/${s.tentativas} acertos (${Math.round(s.taxa*100)}%)`
                    : `${a}×${b} · ainda não praticada`;
                h += `<td class="mapa-celula ${classeExtra}" data-op="${k}" title="${titulo}">${a}×${b}${tentTxt}</td>`;
            }
            h += `</tr>`;
        });
        h += `</tbody></table></div></div>`;
        return h;
    }

    function renderizarResumoCertificados(fonte, mod) {
        const niveis = ["prata", "ouro", "lendaria"];
        let badges = "";
        niveis.forEach(nv => {
            const prog = calcularProgressoCertificado(fonte, mod, nv);
            const cfg = CERT_NIVEIS[nv];
            const cls = prog.conquistado ? "conquistado" : "";
            badges += `<div class="mapa-cert-badge ${cls}">
                <span class="cb-titulo">${cfg.icone} ${cfg.nome}</span>
                <span class="cb-pct">${prog.coberturaPct.toFixed(0)}%</span>
                <span class="cb-sub">${prog.dominadas}/${prog.totalOps} ops · min ${cfg.minTentativas}x</span>
            </div>`;
        });
        return `<div class="mapa-certificados-resumo">${badges}</div>`;
    }

    function mudarVisualizacaoMapa(m) {
        modoVisualizacaoMapa = m;
        // Alvos que podem estar exibindo o mapa agora:
        // - mapa-tabuadas-container (resultado)
        // - perfil-mapa (perfil)
        // - modal-mapa-completo-map-area (área interna do modal do mapa)
        ["mapa-tabuadas-container", "perfil-mapa", "modal-mapa-completo-map-area"].forEach(id => {
            const el = document.getElementById(id);
            if (el && el.innerHTML.trim()) el.innerHTML = renderizarMapa();
        });
    }
    // ▲▲▲ FIM [09.06]

    // ▼▼▼ [09.07] Detalhe da operação (modal) ─────────────────────────
    function gerarDicaDecomposicao(fA, fB) {
        const r = fA * fB;
        if (fA === 1) return `${fA}×${fB} é <strong>${fB}</strong>.`;
        if (fB === 1) return `${fA}×${fB} é <strong>${fA}</strong>.`;
        if (fA === 10) return `${fA}×${fB} = ${fB} com zero no final = <strong>${r}</strong>.`;
        if (fB === 10) return `${fA}×${fB} = ${fA} com zero no final = <strong>${r}</strong>.`;
        if (fA === 9) return `${fA}×${fB} = (10−1)×${fB} = ${10*fB} − ${fB} = <strong>${r}</strong>.`;
        if (fB === 9) return `${fA}×${fB} = ${fA}×(10−1) = ${10*fA} − ${fA} = <strong>${r}</strong>.`;
        if (fA === 5) return `${fA}×${fB} = (10×${fB})÷2 = ${10*fB}÷2 = <strong>${r}</strong>.`;
        if (fB === 5) return `${fA}×${fB} = (10×${fA})÷2 = ${10*fA}÷2 = <strong>${r}</strong>.`;
        if (fB >= 6 && fB <= 8) { const d = 10 - fB; return `${fA}×${fB} = ${fA}×(10−${d}) = ${10*fA} − ${fA*d} = <strong>${r}</strong>.`; }
        if (fA >= 6 && fA <= 8) { const d = 10 - fA; return `${fA}×${fB} = (10−${d})×${fB} = ${10*fB} − ${d*fB} = <strong>${r}</strong>.`; }
        if (fB % 2 === 0) return `${fA}×${fB} = ${fA}×${fB/2}×2 = ${fA*(fB/2)}×2 = <strong>${r}</strong>.`;
        if (fA % 2 === 0) return `${fA}×${fB} = ${fA/2}×2×${fB} = ${fA/2}×${fB*2} = <strong>${r}</strong>.`;
        return `${fA}×${fB} = somar ${fA}, ${fB} vezes = <strong>${r}</strong>.`;
    }
    function abrirDetalheOperacao(k) { pilhaDetalhes = []; renderizarDetalheOperacao(k); }
    function irParaVariacao(k) {
        const atual = document.getElementById("modal-operacao")?.dataset?.opAtual;
        if (atual && atual !== k) pilhaDetalhes.push(atual);
        renderizarDetalheOperacao(k);
    }
    function voltarDetalhe() { if (!pilhaDetalhes.length) return; renderizarDetalheOperacao(pilhaDetalhes.pop()); }

    function renderizarDetalheOperacao(k) {
        const [a, b] = k.split("x").map(Number);
        if (!Number.isFinite(a) || !Number.isFinite(b)) return;
        const fonte = modoVisualizacaoMapa === "agregado" ? mapaFonteAgregada : mapaFonteUltima;
        const hh = normalizarHistoricoOperacao(fonte[k]);
        const s = statsDaOperacao(hh);
        const est = estadoDaOperacao(hh);
        const st = {
            verde: "🟢 Dominada — resolvo com segurança.",
            azul: "🔵 Quase lá — falta pouco para dominar.",
            amarelo: "🟡 Em treino — erro às vezes, mas estou evoluindo.",
            vermelho: "🔴 Preciso reforçar — vou praticar mais.",
            cinza: "⚪ Sem prática — ainda não pratiquei.",
            "cinza-parcial": "🔷 A confirmar — acerto bem, mas faltam tentativas."
        };
        const corStatus = est === "cinza-parcial" ? "azul" : est;

        const variacoes = obterVariacoesDeOperacao(a, b, modalidadeAtual);
        const temVariacoes = variacoes.length > 0;

        let htmlVoltar = "";
        if (pilhaDetalhes.length > 0) {
            const anterior = pilhaDetalhes[pilhaDetalhes.length - 1];
            htmlVoltar = `<button class="btn-voltar-chips" onclick="voltarDetalhe()">← Voltar para ${anterior}</button>`;
        }
        let htmlChips = "";
        if (temVariacoes) {
            const chips = variacoes.map(v => {
                const cls = v.tipo === "comutada" ? "chip-variacao comutada" : "chip-variacao";
                return `<button class="${cls}" onclick="irParaVariacao('${v.fA}x${v.fB}')">${v.fA}×${v.fB}</button>`;
            }).join("");
            htmlChips = `<div class="linha-chips"><span class="rotulo-chips">✨ Também dão ${a*b}:</span></div><div class="chips-variacoes">${chips}</div>`;
        } else {
            htmlChips = `<div class="nota-sem-variacoes">Esta operação não tem variações nesta modalidade.</div>`;
        }

        const precisaoPct = s.tentativas > 0 ? (s.taxa * 100).toFixed(0) : 0;

        document.getElementById("modal-corpo").innerHTML = `
            ${htmlVoltar}
            <div class="modal-operacao-titulo">${a} × ${b} = ?</div>
            <div class="modal-status ${corStatus}">${st[est]}</div>
            <div class="modal-stats">
                <div class="modal-stat"><span class="rotulo">✅ Acertos recentes</span><span class="valor">${s.acertos}</span></div>
                <div class="modal-stat"><span class="rotulo">📈 Tentativas (janela)</span><span class="valor">${s.tentativas}/${MAPA_JANELA_AVALIACAO}</span></div>
                <div class="modal-stat destaque"><span class="rotulo">🎯 Precisão recente</span><span class="valor">${precisaoPct}%</span></div>
                <div class="modal-stat"><span class="rotulo">⏱️ Tempo mediano</span><span class="valor">${s.tempoMediano != null ? s.tempoMediano.toFixed(2)+"s" : "—"}</span></div>
            </div>
            <div class="modal-dica"><strong>💡 Dica de decomposição</strong><br>${gerarDicaDecomposicao(a, b)}</div>
            ${htmlChips}
        `;
        document.getElementById("modal-operacao").dataset.opAtual = k;

        const btnTreinar = document.getElementById("modal-btn-treinar");
        const acoes = document.getElementById("modal-acoes-container");
        if (temVariacoes) {
            btnTreinar.classList.remove("hidden");
            btnTreinar.classList.add("btn-variacoes");
            btnTreinar.innerText = `🔀 Treinar com variações (${1 + variacoes.length})`;
            btnTreinar.onclick = () => treinarComVariacoes([{ fA: a, fB: b }]);
            acoes.classList.remove("uma-coluna");
        } else {
            btnTreinar.classList.add("hidden");
            acoes.classList.add("uma-coluna");
        }
        document.getElementById("modal-operacao").classList.remove("hidden");
    }
    function fecharModalOperacao(e) {
        if (e && e.target && e.target.closest(".modal-card")) return;
        document.getElementById("modal-operacao").classList.add("hidden");
        pilhaDetalhes = [];
    }
    // ▲▲▲ FIM [09.07]

    // ▼▼▼ [09.08] Variações + treino com foco ────────────────────────
    function obterVariacoesDeOperacao(fA, fB, mod = modalidadeAtual) {
        const produto = fA * fB;
        if (produto === 1) return [];
        const fatoresPermitidos = MODALIDADES[mod]?.fatores || [];
        const variacoes = [];
        for (const a of fatoresPermitidos) {
            for (let b = 1; b <= 10; b++) {
                if (a * b !== produto) continue;
                if (a === fA && b === fB) continue;
                const tipo = (a === fB && b === fA) ? "comutada" : "distante";
                variacoes.push({ fA: a, fB: b, tipo });
            }
        }
        variacoes.sort((x, y) => x.tipo === y.tipo ? x.fA - y.fA : (x.tipo === "comutada" ? -1 : 1));
        return variacoes;
    }
    function montarListaComVariacoes(operacoesBase, mod = modalidadeAtual) {
        const mapa = new Map();
        for (const op of operacoesBase) {
            const k = `${op.fA}x${op.fB}`;
            if (!mapa.has(k)) mapa.set(k, { fA: op.fA, fB: op.fB, peso: PESO_ORIGINAL_VARIACAO });
            const varia = obterVariacoesDeOperacao(op.fA, op.fB, mod);
            for (const v of varia) {
                const kv = `${v.fA}x${v.fB}`;
                if (!mapa.has(kv)) mapa.set(kv, { fA: v.fA, fB: v.fB, peso: v.tipo === "comutada" ? PESO_COMUTADA_VARIACAO : PESO_DISTANTE_VARIACAO });
            }
        }
        return Array.from(mapa.values());
    }
    function treinarComVariacoes(operacoesBase) {
        if (!alunoAtual || !turmaAtual || !modalidadeAtual) { notificar("Dados não encontrados.", "aviso"); return; }
        const lista = montarListaComVariacoes(operacoesBase, modalidadeAtual);
        if (!lista.length) { notificar("Nenhuma variação disponível.", "aviso"); return; }
        
        // ⚠️ FIX: Fecha o modal de detalhes da operação antes de iniciar o treino
        fecharModalOperacao();
        fecharMapaCompleto();

        treinoFocoOperacoes = lista;
        modoTreino = true;
        iniciarPartidaTreino();
    }
    function treinarPontosFracosVariacoes() {
        if (!alunoAtual || !turmaAtual || !modalidadeAtual) { notificar("Dados não encontrados.", "aviso"); return; }
        const fracos = obterListaFracos();
        if (!fracos.length) { notificar("🎉 Você não tem pontos fracos! Continue treinando.", "info"); return; }
        treinarComVariacoes(fracos.map(f => ({ fA: f.fA, fB: f.fB })));
    }
    // ▲▲▲ FIM [09.08]

// ▼▼▼ [10.01] Cálculo de progresso por nível ────────────────────────
    function dominadaParaNivel(historico, cfg) {
        const s = statsDaOperacao(historico);
        if (s.tentativas < cfg.minTentativas) return false;
        if (s.taxa < cfg.minTaxa) return false;
        return true;
    }

    function calcularProgressoCertificado(fonte, mod, nivel) {
        const cfg = CERT_NIVEIS[nivel];
        const ops = obterOperacoesDaModalidade(mod);
        const totalOps = ops.length;
        const exigido = Math.ceil((cfg.coberturaPct / 100) * totalOps);

        let dominadas = 0;
        let dominadasRapidas = 0;
        let algumLento = false;

        ops.forEach(op => {
            const h = normalizarHistoricoOperacao(fonte[op]);
            if (!dominadaParaNivel(h, cfg)) return;
            dominadas++;
            if (cfg.maxTempoMediano) {
                const s = statsDaOperacao(h);
                const maxT = cfg.maxTempoMediano[mod];
                if (s.tempoMediano != null && s.tempoMediano <= maxT) dominadasRapidas++;
                else algumLento = true;
            }
        });

        const exigidoVelocidade = !!cfg.maxTempoMediano;
        const velocidadeOk = !exigidoVelocidade || (dominadas > 0 && dominadasRapidas === dominadas);
        const coberturaPct = totalOps ? (dominadas / totalOps) * 100 : 0;
        const conquistado = dominadas >= exigido && velocidadeOk;

        return {
            nivel, mod, cfg,
            conquistado,
            dominadas,
            dominadasRapidas,
            exigido,
            totalOps,
            coberturaPct,
            exigidoVelocidade,
            velocidadeOk,
            algumLento
        };
    }

    function resumoCertificadosModalidade(fonte, mod) {
        const out = {};
        for (const nivel of CERT_ORDEM) out[nivel] = calcularProgressoCertificado(fonte, mod, nivel);
        return out;
    }
    // ▲▲▲ FIM [10.01]

    // ▼▼▼ [10.02] Persistência (Firebase + local) ───────────────────────
    async function obterCertificadosFirebase(nome, turma) {
        try {
            const snap = await database.ref(`${CAMINHO_CERTIFICADOS}/${chaveAlbum(nome, turma)}`).once("value");
            return snap.val() || {};
        } catch(e) { console.warn("Falha ao ler certificados:", e); return {}; }
    }

    async function salvarCertificadoFirebase(nome, turma, mod, nivel, dados) {
        try {
            await database.ref(`${CAMINHO_CERTIFICADOS}/${chaveAlbum(nome, turma)}/${mod}/${nivel}`).set(dados);
        } catch(e) { console.warn("Falha ao salvar certificado:", e); }
    }

    function chaveCertLocal(nome, turma, mod, nivel) {
        return `copa_cert_${chaveAlbum(nome, turma)}_${mod}_${nivel}`;
    }
    function certificadoConquistadoLocalmente(nome, turma, mod, nivel) {
        try { const raw = localStorage.getItem(chaveCertLocal(nome, turma, mod, nivel)); return raw ? JSON.parse(raw) : null; }
        catch(e) { return null; }
    }
    function salvarCertificadoLocal(nome, turma, mod, nivel, dados) {
        try { localStorage.setItem(chaveCertLocal(nome, turma, mod, nivel), JSON.stringify(dados)); } catch(e) {}
    }
    // ▲▲▲ FIM [10.02]

    // ▼▼▼ [10.03] Verificação pós-partida ───────────────────────────────
    async function verificarCertificadosNovos(nome, turma, mod) {
        if (!nome || !turma || !mod) return { novos: [], maisAlto: null };

        const mapaMod = await obterMapaFirebase(nome, turma, mod) || obterMapaLocal(nome, turma, mod) || {};
        const persistidos = await obterCertificadosFirebase(nome, turma);
        const persistidosMod = persistidos[mod] || {};
        const novos = [];

        // CERT_ORDEM = [lendaria, ouro, prata] — do mais alto ao mais baixo
        for (const nivel of CERT_ORDEM) {
            if (persistidosMod[nivel]) continue;
            const prog = calcularProgressoCertificado(mapaMod, mod, nivel);
            if (!prog.conquistado) continue;

            const dados = {
                conquistadoEm: new Date().toISOString(),
                dominadasNoMomento: prog.dominadas,
                coberturaNoMomento: Math.round(prog.coberturaPct),
                modalidade: mod
            };
            await salvarCertificadoFirebase(nome, turma, mod, nivel, dados);
            salvarCertificadoLocal(nome, turma, mod, nivel, dados);
            novos.push({ mod, nivel, prog, dados });
        }

        // Se conquistou mais de um de uma vez, mostra só o mais alto
        const maisAlto = novos.length ? novos[0] : null;
        return { novos, maisAlto, persistidos };
    }

    async function verificarTodosCertificados(nome, turma) {
        const resultados = [];
        for (const mod of Object.keys(MODALIDADES)) {
            const r = await verificarCertificadosNovos(nome, turma, mod);
            if (r.novos.length) resultados.push(...r.novos);
        }
        const ordem = { lendaria: 0, ouro: 1, prata: 2 };
        resultados.sort((a, b) => ordem[a.nivel] - ordem[b.nivel]);
        return resultados;
    }

    function usuarioTemAlgumCertificado(persistidos) {
        if (!persistidos) return false;
        for (const mod of Object.keys(persistidos)) {
            const pMod = persistidos[mod] || {};
            if (Object.keys(pMod).length > 0) return true;
        }
        return false;
    }
    // ▲▲▲ FIM [10.03]

    // ▼▼▼ [10.04] Popup de novo certificado ──────────────────────────
    function mostrarPopupNovoCertificado(cert) {
        const modal = document.getElementById("modal-novo-certificado");
        const card = document.getElementById("modal-novo-certificado-card");
        if (!modal || !card || !cert) return;

        const cfg = CERT_NIVEIS[cert.nivel];
        card.className = "modal-card cert-novo-modal " + cfg.cor;

        document.getElementById("cert-novo-icone").textContent = cfg.icone;
        document.getElementById("cert-novo-nome").textContent = cfg.nome;
        document.getElementById("cert-novo-desc").textContent = cfg.descricao;

        const nomeMod = MODALIDADES[cert.mod]?.nome || cert.mod;
        document.getElementById("cert-novo-stats").innerHTML = `
            <div class="cert-modal-stat">
                <span class="rot">Modalidade</span>
                <span class="val" style="font-size:13px;letter-spacing:0;">${escaparHtml(nomeMod)}</span>
            </div>
            <div class="cert-modal-stat">
                <span class="rot">Operações dominadas</span>
                <span class="val">${cert.prog.dominadas}/${cert.prog.totalOps}</span>
            </div>
            <div class="cert-modal-stat">
                <span class="rot">Cobertura</span>
                <span class="val">${Math.round(cert.prog.coberturaPct)}%</span>
            </div>
            <div class="cert-modal-stat">
                <span class="rot">⭐ Bônus</span>
                <span class="val">+${cfg.estrelas}</span>
            </div>
        `;

        modal.classList.remove("hidden");
        try { somCertificado(); } catch(e) {}
        setTimeout(() => { try { dispararConfetes(); } catch(e) {} }, 200);
        setTimeout(() => { document.querySelector("#modal-novo-certificado .cert-modal-botao")?.focus(); }, 300);
    }

    function fecharModalNovoCertificado(e) {
        if (e && e.target && e.target.closest(".cert-novo-modal")) return;
        document.getElementById("modal-novo-certificado")?.classList.add("hidden");
    }

    // Fila de popups: se ganhou vários de uma vez, mostra em sequência
    let filaCertificadosPopups = [];
    function enfileirarPopupCertificado(cert) {
        filaCertificadosPopups.push(cert);
        if (filaCertificadosPopups.length === 1) mostrarProximoPopupCertificado();
    }
    function mostrarProximoPopupCertificado() {
        if (!filaCertificadosPopups.length) return;
        const cert = filaCertificadosPopups[0];
        mostrarPopupNovoCertificado(cert);
    }
    function fecharModalNovoCertificadoFila(e) {
        if (e && e.target && e.target.closest(".cert-novo-modal")) return;
        document.getElementById("modal-novo-certificado")?.classList.add("hidden");
        filaCertificadosPopups.shift();
        if (filaCertificadosPopups.length) setTimeout(mostrarProximoPopupCertificado, 400);
    }
    // ▲▲▲ FIM [10.04]

    // ▼▼▼ [10.05] Cards no Desempenho + Álbum ──────────────────────────
    async function renderizarCertificadosDesempenho(nome, turma, modalidadeFiltro = "todas") {
        const container = document.getElementById("desempenho-certificados-container");
        if (!container) return;

        if (!nome || !turma) { container.innerHTML = ""; return; }

        container.innerHTML = `<div class="desempenho-loading" style="grid-column:1/-1;">⏳ Carregando certificados…</div>`;

        const persistidos = await obterCertificadosFirebase(nome, turma);
        const mods = modalidadeFiltro === "todas" ? Object.keys(MODALIDADES) : [modalidadeFiltro];

        let html = "";
        let total = 0;

        for (const mod of mods) {
            let mapaMod = await obterMapaFirebase(nome, turma, mod);
            if (!mapaMod || !Object.keys(mapaMod).length) mapaMod = obterMapaLocal(nome, turma, mod) || {};
            const progPorNivel = resumoCertificadosModalidade(mapaMod, mod);

            for (const nivel of ["lendaria", "ouro", "prata"]) {
                const cfg = CERT_NIVEIS[nivel];
                const prog = progPorNivel[nivel];
                const conquistado = !!(persistidos[mod] && persistidos[mod][nivel]);
                const dados = conquistado ? persistidos[mod][nivel] : null;

                // Mostra só se conquistado ou se o aluno já iniciou progresso
                if (!conquistado && prog.dominadas === 0) continue;
                total++;

                const pct = prog.exigido > 0 ? Math.min(100, (prog.dominadas / prog.exigido) * 100) : 0;
                const cls = conquistado ? "conquistado" : "";
                const nomeMod = mod === "2-5" ? "Tab 2-5" : mod === "6-9" ? "Tab 6-9" : "Tab 1-10";

                const btn = conquistado
                    ? `<button class="cert-btn" onclick="abrirCertificadoNivel('${escaparHtml(nome).replace(/'/g,"\\'")}','${turma}','${mod}','${nivel}')">🖨️ Ver / Imprimir</button>`
                    : "";

                const dataTxt = conquistado && dados?.conquistadoEm
                    ? `<div class="cert-data">🏅 ${formatarDataCurta(new Date(dados.conquistadoEm).getTime())}</div>`
                    : "";

                html += `<div class="certificado-card ${cls} ${cfg.cor}">
                    <span class="cert-icone">${cfg.icone}</span>
                    <div class="cert-nome">${cfg.nome}</div>
                    <div class="cert-desc">${nomeMod} · ${cfg.coberturaPct}% do mapa</div>
                    <div class="cert-prog-trilha"><div class="cert-prog-fill" style="width:${pct}%"></div></div>
                    <div class="cert-prog-txt">${prog.dominadas}/${prog.exigido} operações</div>
                    ${conquistado
                        ? `<div class="cert-selo">✅ Conquistado</div>${dataTxt}${btn}`
                        : `<div class="cert-selo" style="background:rgba(148,163,184,.18);color:#94a3b8;border-color:rgba(148,163,184,.4);">🔒 Em progresso</div>`}
                </div>`;
            }
        }

        if (total === 0) {
            container.innerHTML = `<div class="desempenho-empty-msg" style="grid-column:1/-1;">🎯 Jogue para começar a desbloquear certificados.<br>O <strong>🥈 Prata</strong> exige ${CERT_NIVEIS.prata.coberturaPct}% do mapa dominado com pelo menos ${CERT_NIVEIS.prata.minTentativas} tentativas por operação.</div>`;
            return;
        }
        container.innerHTML = html;
    }

    async function renderizarCertificadosAlbum(nome, turma) {
        const container = document.getElementById("album-certificados-container");
        if (!container) return;
        container.innerHTML = "";
        if (!nome || !turma) return;

        const persistidos = await obterCertificadosFirebase(nome, turma);
        if (!usuarioTemAlgumCertificado(persistidos)) return;

        const pills = [];
        for (const mod of Object.keys(MODALIDADES)) {
            const pMod = persistidos[mod] || {};
            for (const nivel of CERT_ORDEM) { // lendaria, ouro, prata
                if (!pMod[nivel]) continue;
                const cfg = CERT_NIVEIS[nivel];
                const nomeMod = mod === "2-5" ? "Tab 2-5" : mod === "6-9" ? "Tab 6-9" : "Tab 1-10";
                pills.push(`<span class="album-cert-pill ${cfg.cor}" title="${escaparHtml(cfg.nome)} · ${escaparHtml(MODALIDADES[mod].nome)}">${cfg.icone} ${cfg.nome} <small>${nomeMod}</small></span>`);
            }
        }
        if (!pills.length) return;

        container.innerHTML = `<div class="album-certificados-row">${pills.join("")}</div>`;
    }
    // ▲▲▲ FIM [10.05]

    // ▼▼▼ [10.06] Modal de impressão por nível ────────────────────────
    function gerarNumeroCertificadoNivel(nome, turma, mod, nivel, isoData) {
        const str = `${normalizarNome(nome)}|${turma}|${mod}|${nivel}|${(isoData || "").slice(0,10)}`;
        let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
        for (let i = 0; i < str.length; i++) {
            const c = str.charCodeAt(i);
            h1 = Math.imul(h1 ^ c, 2654435761);
            h2 = Math.imul(h2 ^ c, 1597334677);
        }
        const n = (Math.abs(h1) ^ Math.abs(h2)) >>> 0;
        return `CEIB-${n.toString(36).toUpperCase().padStart(8, "0").slice(0, 8)}`;
    }

    async function abrirCertificadoNivel(nome, turma, mod, nivel) {
        const container = document.getElementById("certificado-conteudo");
        const modal = document.getElementById("modal-certificado");
        if (!container || !modal) return;

        const cfg = CERT_NIVEIS[nivel];
        const persistidos = await obterCertificadosFirebase(nome, turma);
        const dados = persistidos[mod] && persistidos[mod][nivel];
        if (!dados) { notificar("Certificado ainda não conquistado.", "aviso"); return; }

        const numero = gerarNumeroCertificadoNivel(nome, turma, mod, nivel, dados.conquistadoEm);
        const dataFmt = formatarDataCurta(new Date(dados.conquistadoEm).getTime());
        const nomeMod = MODALIDADES[mod]?.nome || mod;

        // Paleta por nível
        let accent, corFundo, corBorda, corTexto;
        if (nivel === "prata") {
            accent = "#475569"; corBorda = "#475569"; corTexto = "#0f172a";
            corFundo = "linear-gradient(160deg, #f8fafc 0%, #e2e8f0 55%, #cbd5e1 100%)";
        } else if (nivel === "lendaria") {
            accent = "#831843"; corBorda = "#be185d"; corTexto = "#831843";
            corFundo = "linear-gradient(135deg, #fce7f3 0%, #fbcfe8 30%, #fde68a 70%, #fbbf24 100%)";
        } else {
            accent = "#b45309"; corBorda = "#b45309"; corTexto = "#422006";
            corFundo = "linear-gradient(160deg, #fef9e7 0%, #fdf2d0 55%, #fbecb8 100%)";
        }

        // Aplica só as propriedades visuais — preserva padding/border-style do CSS original
        container.style.background = corFundo;
        container.style.borderColor = corBorda;
        container.style.color = corTexto;

        const medalhasArr = nivel === "prata" ? ["🥈","🥈","🥈"] : nivel === "ouro" ? ["🥇","🥇","🥇"] : ["💎","✨","💎"];
        const subtituloNivel = nivel === "lendaria" ? "Maestria Total em Tabuadas" :
                               nivel === "ouro"    ? "Lenda da Tabuada"           :
                                                     "Mestre da Tabuada";

        container.innerHTML = `
            <div class="cert-brasao" aria-hidden="true">🏛️</div>
            <div class="cert-escola" style="color:${accent};">Colégio Estadual Ismael Branco</div>
            <div class="cert-linha-decorativa" style="color:${accent};">❦ ❦ ❦</div>
            <h1 class="cert-titulo" style="color:${accent};">CERTIFICADO</h1>
            <p class="cert-subtitulo" style="color:${accent};">${escaparHtml(subtituloNivel)}</p>
            <p class="cert-texto-intro">Certificamos que</p>
            <div class="cert-nome" style="color:${corTexto};">${escaparHtml(nome)}</div>
            <p class="cert-texto">da turma <strong>${escaparHtml(turma)}</strong></p>
            <p class="cert-texto-corpo">demonstrou <strong>${escaparHtml(cfg.nome)}</strong> na modalidade <strong>${escaparHtml(nomeMod)}</strong>, dominando <strong>${dados.dominadasNoMomento || "—"}</strong> operações com pelo menos <strong>${Math.round(cfg.minTaxa * 100)}%</strong> de acerto recente em cada uma.</p>
            <div class="cert-medalhas" aria-hidden="true">${medalhasArr.map(e => `<span>${e}</span>`).join("")}</div>
            <div class="cert-stats" style="color:${accent};">
                <span>📚 <strong>${dados.dominadasNoMomento || "—"}</strong> operações dominadas</span>
                <span>🎖️ <strong>${cfg.icone} ${escaparHtml(cfg.nome)}</strong></span>
                <span>📅 <strong>${dataFmt}</strong></span>
            </div>
            <div class="cert-assinatura">
                <div class="cert-linha-assinatura" style="background:${accent};"></div>
                <div class="cert-assinatura-nome" style="color:${corTexto};">Prof. Henrique Angelo da Silva</div>
                <div class="cert-assinatura-cargo" style="color:${accent};">Professor de Matemática · CEIB</div>
            </div>
            <div class="cert-rodape" style="color:${accent};border-top-color:${corBorda};">
                <span>Copa da Tabuada CEIB 2026</span>
                <span class="cert-numero">Nº ${numero}</span>
            </div>
        `;
        modal.classList.remove("hidden");
        try { somConclusao(); } catch(e) {}
    }

    function fecharCertificado(e) {
        if (e && e.target && e.target.closest(".cert-modal-card")) return;
        document.getElementById("modal-certificado")?.classList.add("hidden");
    }

    function imprimirCertificado() {
        const modal = document.getElementById("modal-certificado");
        if (!modal || modal.classList.contains("hidden")) return;
        try { window.print(); } catch(e) { console.warn("Falha ao imprimir certificado:", e); }
    }
    // ▲▲▲ FIM [10.06]

    // ▼▼▼ [10.07] Tela "Meu Progresso" — Certificados ────────────
    // v10.5.1 · Bugfix: abrirMeuProgresso() e renderizarMeuProgresso()
    // agora aceitam nome/turma como parâmetros. Quando chamados a partir
    // da tela de Desempenho (professor consultando outro aluno), usa os
    // dados consultados. Sem parâmetros, cai no aluno logado no aparelho.
    // Também exibe o nome do aluno consultado no hero da tela.
    // v10.5.1b · Ajuste: contador do hero agora soma TODOS os certificados
    // conquistados (antes contava 1 por modalidade, mesmo com 2+ certificados).
    // v10.5.1c · Opção A: botões "Treinar" só aparecem quando a tela está
    // mostrando o aluno logado neste aparelho. Quando o professor consulta
    // outro aluno, os botões são ocultados para evitar treino no nome errado.

    function abrirMeuProgresso() {
        // Prioriza os dados preenchidos na tela de Desempenho.
        // Se estiverem vazios, cai para o aluno logado no aparelho.
        const inputNome  = document.getElementById("desempenho-nome");
        const inputTurma = document.getElementById("desempenho-turma");
        const nomeConsultado  = inputNome  ? inputNome.value.trim() : "";
        const turmaConsultada = inputTurma ? inputTurma.value       : "";

        const nome  = nomeConsultado  || obterNomeSalvoAluno();
        const turma = turmaConsultada || obterTurmaSalvaAluno();

        mostrarTela("tela-meu-progresso");
        renderizarMeuProgresso(nome, turma);
    }

    async function renderizarMeuProgresso(nomeParam, turmaParam) {
        const container = document.getElementById("meu-progresso-conteudo");
        if (!container) return;

        const nome  = nomeParam  || obterNomeSalvoAluno();
        const turma = turmaParam || obterTurmaSalvaAluno();

        if (!nome || !turma) {
            container.innerHTML = `<div class="progresso-vazio">🎯 Você precisa se identificar primeiro.<br>Jogue uma partida para liberar seu progresso.</div>`;
            return;
        }

        // v10.5.1c · Detecta se a tela está mostrando o aluno logado neste
        // aparelho. Se sim, os botões "Treinar" aparecem. Se não (professor
        // consultando outro aluno), os botões são ocultados.
        const nomeLogado  = obterNomeSalvoAluno();
        const turmaLogada = obterTurmaSalvaAluno();
        const ehProprioAluno = !!(nomeLogado && turmaLogada
            && normalizarNome(nome) === normalizarNome(nomeLogado)
            && turma === turmaLogada);

        container.innerHTML = `<div class="desempenho-loading" style="padding:40px 20px;text-align:center;color:var(--text-muted);">⏳ Carregando seu progresso…</div>`;

        try {
            const persistidos = await obterCertificadosFirebase(nome, turma);
            const totalPossiveis = Object.keys(MODALIDADES).length * 3;
            const rotulosCurtos = { "2-5": "Tabuadas 2-5", "6-9": "Tabuadas 6-9", "0-10": "Tabuadas 1-10" };
            const icones = { "2-5": "📚", "6-9": "🎯", "0-10": "⭐" };

            const dadosMods = {};
            let totalConquistados = 0;

            for (const mod of Object.keys(MODALIDADES)) {
                let mapaMod = await obterMapaFirebase(nome, turma, mod);
                if (!mapaMod || !Object.keys(mapaMod).length) mapaMod = obterMapaLocal(nome, turma, mod) || {};
                const progPorNivel = resumoCertificadosModalidade(mapaMod, mod);
                const pMod = persistidos[mod] || {};

                // certAtual = certificado mais alto conquistado nesta modalidade
                // (usado para exibir no card da modalidade)
                let certAtual = null;
                // certsNestaMod = TODOS os certificados conquistados nesta modalidade
                // (usado no contador do hero, para bater com a timeline)
                let certsNestaMod = 0;
                for (const nivel of CERT_ORDEM) {
                    if (pMod[nivel]) {
                        if (!certAtual) certAtual = { nivel, dados: pMod[nivel], cfg: CERT_NIVEIS[nivel] };
                        certsNestaMod++;
                    }
                }
                totalConquistados += certsNestaMod;

                let proxNivel = null;
                for (const nivel of ["prata", "ouro", "lendaria"]) {
                    if (!pMod[nivel]) { proxNivel = nivel; break; }
                }

                dadosMods[mod] = { progPorNivel, certAtual, proxNivel, persistidosMod: pMod };
            }

            const pctGeral = totalPossiveis > 0 ? Math.round((totalConquistados / totalPossiveis) * 100) : 0;
            const hero = `
                <div class="progresso-hero">
                    <div class="progresso-hero-conteudo">
                        <div class="progresso-hero-kicker">🎓 JORNADA DE MAESTRIA · TURMA ${escaparHtml(turma)}</div>
                        <h2 class="progresso-hero-titulo">${escaparHtml(nome)}</h2>
                        <p class="progresso-hero-sub">Você conquistou <strong>${totalConquistados}</strong> de <strong>${totalPossiveis}</strong> certificados possíveis.<br>Domine mais operações nas modalidades para desbloquear os próximos.</p>
                        <div class="progresso-hero-barra">
                            <div class="progresso-hero-barra-fill" data-width="${pctGeral}%" style="width:0%"></div>
                        </div>
                        <div class="progresso-hero-barra-info">
                            <span>${totalConquistados} / ${totalPossiveis} certificados</span>
                            <span class="pct">${pctGeral}%</span>
                        </div>
                    </div>
                </div>
            `;

            let melhorAlvo = null;
            for (const mod of Object.keys(MODALIDADES)) {
                const info = dadosMods[mod];
                if (!info.proxNivel) continue;
                const prog = info.progPorNivel[info.proxNivel];
                if (!prog) continue;
                const gap = Math.max(0, prog.exigido - prog.dominadas);
                const semVel = prog.exigidoVelocidade && !prog.velocidadeOk && prog.dominadas > 0;
                const prioridade = (semVel && gap === 0) ? 0 : gap;
                if (!melhorAlvo || prioridade < melhorAlvo.prioridade) {
                    melhorAlvo = { mod, nivel: info.proxNivel, prog, prioridade, semVel };
                }
            }
            const proximoHtml = melhorAlvo ? renderizarProximoPassoProgresso(melhorAlvo, ehProprioAluno) : "";

            let cardsHtml = "";
            for (const mod of Object.keys(MODALIDADES)) {
                cardsHtml += renderizarCardProgressoMod(mod, dadosMods[mod], rotulosCurtos[mod], icones[mod], ehProprioAluno);
            }

            const timelineHtml = renderizarTimelineProgresso(persistidos, rotulosCurtos);

            container.innerHTML = hero + proximoHtml + `<div class="progresso-mod-grid">${cardsHtml}</div>` + timelineHtml;

            requestAnimationFrame(() => {
                container.querySelectorAll("[data-width]").forEach(el => {
                    requestAnimationFrame(() => { el.style.width = el.dataset.width; });
                });
            });

        } catch(e) {
            console.warn("Falha ao renderizar Meu Progresso:", e);
            container.innerHTML = `<div class="progresso-vazio">Não foi possível carregar o progresso agora.<br>Tente novamente em instantes.</div>`;
        }
    }

    function renderizarCardProgressoMod(mod, info, nomeMod, icone, podeTreinar) {
        const { certAtual, proxNivel, progPorNivel } = info;
        const modCls = mod === "2-5" ? "mod-2-5" : mod === "6-9" ? "mod-6-9" : "mod-0-10";

        let certHtml;
        if (certAtual) {
            const dataFmt = certAtual.dados.conquistadoEm
                ? formatarDataCurta(new Date(certAtual.dados.conquistadoEm).getTime())
                : "—";
            certHtml = `<div class="progresso-mod-atual">
                <span class="icone">${certAtual.cfg.icone}</span>
                <span class="nome">${escaparHtml(certAtual.cfg.nome)}<small>Conquistado em ${dataFmt}</small></span>
            </div>`;
        } else {
            certHtml = `<div class="progresso-mod-atual sem-cert">
                <span class="icone">🔒</span>
                <span class="nome">Nenhum certificado ainda<small>Jogue para começar</small></span>
            </div>`;
        }

        let proxHtml = "";
        if (proxNivel) {
            const prog = progPorNivel[proxNivel];
            const cfg = CERT_NIVEIS[proxNivel];
            const gap = Math.max(0, prog.exigido - prog.dominadas);
            const pct = prog.exigido > 0 ? Math.min(100, Math.round((prog.dominadas / prog.exigido) * 100)) : 0;
            const semVel = prog.exigidoVelocidade && !prog.velocidadeOk && prog.dominadas > 0;
            let linhaProx;
            if (semVel && gap === 0) {
                linhaProx = `<strong>${cfg.icone} ${escaparHtml(cfg.nome)}</strong> — falta velocidade`;
            } else if (gap === 0) {
                linhaProx = `<strong>${cfg.icone} ${escaparHtml(cfg.nome)}</strong> — quase lá!`;
            } else {
                linhaProx = `<strong>${cfg.icone} ${escaparHtml(cfg.nome)}</strong> — faltam ${gap} ${gap === 1 ? "operação" : "operações"}`;
            }
            proxHtml = `
                <div class="progresso-mod-prox">Próximo: ${linhaProx}</div>
                <div class="progresso-mod-barra">
                    <div class="progresso-mod-barra-fill ${proxNivel}" data-width="${pct}%" style="width:0%"></div>
                </div>
                <div class="progresso-mod-info">
                    <span>${prog.dominadas} / ${prog.exigido} operações</span>
                    <span class="pct">${pct}%</span>
                </div>
            `;
        } else {
            proxHtml = `<div class="progresso-mod-prox" style="color:#86efac;font-weight:800;">🏆 Você conquistou todos os certificados desta modalidade!</div>`;
        }

        // v10.5.1c · Botão "Treinar" só aparece quando é o próprio aluno logado.
        const botaoTreinar = podeTreinar
            ? `<button class="progresso-mod-btn" onclick="treinarModalidadeProgresso('${mod}')">🎯 Treinar essa modalidade</button>`
            : "";

        return `<div class="progresso-mod-card ${modCls}">
            <div class="progresso-mod-titulo"><span class="icone">${icone}</span>${escaparHtml(nomeMod)}</div>
            ${certHtml}
            ${proxHtml}
            ${botaoTreinar}
        </div>`;
    }

    function renderizarProximoPassoProgresso(alvo, podeTreinar) {
        const { mod, nivel, prog, semVel } = alvo;
        const cfg = CERT_NIVEIS[nivel];
        const rotulos = { "2-5": "Tabuadas 2-5", "6-9": "Tabuadas 6-9", "0-10": "Tabuadas 1-10" };
        const gap = Math.max(0, prog.exigido - prog.dominadas);

        let msg;
        let icone = "🎯";
        if (semVel && gap === 0) {
            icone = "⚡";
            msg = `Você já dominou todas as operações de <strong>${rotulos[mod]}</strong>. Falta <strong>acelerar</strong> para conquistar o <strong>${cfg.icone} ${escaparHtml(cfg.nome)}</strong>.`;
        } else if (gap === 0) {
            msg = `Você está a um passo do <strong>${cfg.icone} ${escaparHtml(cfg.nome)}</strong> em <strong>${rotulos[mod]}</strong>. Jogue mais uma vez para garantir!`;
        } else {
            msg = `Você está a <strong>${gap} ${gap === 1 ? "operação" : "operações"}</strong> do <strong>${cfg.icone} ${escaparHtml(cfg.nome)}</strong> em <strong>${rotulos[mod]}</strong>.`;
        }

        const pct = prog.exigido > 0 ? Math.min(100, Math.round((prog.dominadas / prog.exigido) * 100)) : 0;

        // v10.5.1c · Botão "Treinar agora" só aparece quando é o próprio aluno logado.
        const botaoTreinar = podeTreinar
            ? `<button class="progresso-mod-btn" style="margin-top:12px;" onclick="treinarModalidadeProgresso('${mod}')">🎯 Treinar ${escaparHtml(rotulos[mod])} agora</button>`
            : "";

        return `<div class="alerta-proximidade">
            <div class="alerta-prox-topo">
                <span class="alerta-prox-icone">${icone}</span>
                <div class="alerta-prox-titulo">🚀 PRÓXIMO OBJETIVO</div>
            </div>
            <p class="alerta-prox-mensagem">${msg}</p>
            <div class="alerta-prox-barra">
                <div class="alerta-prox-fill" data-width="${pct}%" style="width:0%"></div>
            </div>
            <div class="alerta-prox-barra-info">
                <span>${prog.dominadas} de ${prog.exigido} operações</span>
                <span class="pct">${pct}%</span>
            </div>
            ${botaoTreinar}
        </div>`;
    }

    function renderizarTimelineProgresso(persistidos, rotulosCurtos) {
        const itens = [];
        for (const mod of Object.keys(MODALIDADES)) {
            const pMod = persistidos[mod] || {};
            for (const nivel of CERT_ORDEM) {
                if (!pMod[nivel] || !pMod[nivel].conquistadoEm) continue;
                itens.push({
                    mod, nivel,
                    cfg: CERT_NIVEIS[nivel],
                    data: pMod[nivel].conquistadoEm,
                    dominadas: pMod[nivel].dominadasNoMomento || 0,
                    cobertura: pMod[nivel].coberturaNoMomento || 0
                });
            }
        }
        itens.sort((a, b) => new Date(b.data) - new Date(a.data));

        if (!itens.length) {
            return `<div class="progresso-timeline-wrap">
                <div class="progresso-secao-titulo"><span class="icone">📅</span> Sua Timeline de Conquistas</div>
                <div class="progresso-vazio">🎯 Você ainda não conquistou nenhum certificado.<br><strong>Continue jogando</strong> — seu primeiro está mais perto do que parece!</div>
            </div>`;
        }

        const itensHtml = itens.map(it => `
            <div class="progresso-timeline-item">
                <div class="progresso-timeline-icone ${it.nivel}">${it.cfg.icone}</div>
                <div class="progresso-timeline-info">
                    <div class="progresso-timeline-titulo"><strong>${escaparHtml(it.cfg.nome)}</strong> · ${it.dominadas} ops</div>
                    <div class="progresso-timeline-sub">Modalidade: <span class="mod">${escaparHtml(rotulosCurtos[it.mod] || it.mod)}</span> · ${it.cobertura}% do mapa</div>
                </div>
                <div class="progresso-timeline-data">${formatarDataCurta(new Date(it.data).getTime())}</div>
            </div>
        `).join("");

        return `<div class="progresso-timeline-wrap">
            <div class="progresso-secao-titulo"><span class="icone">📅</span> Sua Timeline de Conquistas</div>
            <div class="progresso-timeline">${itensHtml}</div>
        </div>`;
    }

    async function treinarModalidadeProgresso(mod) {
        const nome = obterNomeSalvoAluno();
        const turma = obterTurmaSalvaAluno();
        if (!nome || !turma) { notificar("Você precisa se identificar.", "aviso"); return; }
        if (!MODALIDADES[mod]) { notificar("Modalidade inválida.", "aviso"); return; }
        alunoAtual = nome;
        turmaAtual = turma;
        modalidadeAtual = mod;
        treinoAnonimo = false;
        treinoFocoOperacoes = null;
        await carregarFocoTreino(nome, turma, mod);
        await iniciarTreinoInteligente();
    }
    // ▲▲▲ FIM [10.07]

    // ▼▼▼ [10.08] Modal "Como funciona · Meu Progresso" ──────────────
    // v10.6.x · Explicação pedagógica da tela de certificados.
    // Cobre: o que é a tela, os 3 níveis por modalidade, requisitos
    // de velocidade, o que é o "Próximo Objetivo", o que a timeline
    // mostra e por que os certificados não se perdem.
    // Reutiliza as classes genéricas do modal ([02.72]).
    // v10.7.2 · Nova sub-seção "Domínio × Fluência" esclarecendo que
    // os treinos Aprender (Reverso, Decomposição, Espelho, Chunking)
    // desenvolvem domínio mas NÃO comprovam velocidade — que os
    // certificados Ouro/Lendária exigem.

    function construirConteudoComoFuncionaProgresso() {
        return `
            <div class="progresso-desc-titulo"><span aria-hidden="true">📈</span> Como funciona o Meu Progresso</div>

            <div class="progresso-desc-subtitulo">📊 O que é</div>
            <p>Esta tela mostra sua <strong>jornada em direção aos certificados de maestria</strong>. Diferente dos rankings, aqui você não compete com ninguém — a meta é <strong>dominar as operações</strong> da tabuada. É o "raio-x" do seu aprendizado.</p>

            <div class="progresso-desc-subtitulo">🎓 Os 3 níveis de certificado (por modalidade)</div>
            <p>Você pode conquistar <strong>3 certificados em CADA uma das 3 modalidades</strong> (2-5, 6-9 e 1-10). Total de <strong>9 certificados possíveis</strong>:</p>

            <div class="progresso-desc-niveis">
                <div class="progresso-desc-nivel prata">
                    <strong><span class="progresso-desc-emoji">🥈</span> Mestre da Tabuada (Prata)</strong>
                    <strong>85% do mapa</strong> dominado, <strong>5+ tentativas</strong> por operação, <strong>80% de acerto</strong> recente.
                </div>
                <div class="progresso-desc-nivel ouro">
                    <strong><span class="progresso-desc-emoji">🥇</span> Lenda da Tabuada (Ouro)</strong>
                    <strong>95% do mapa</strong>, <strong>8+ tentativas</strong>, <strong>90% de acerto</strong> + exigência de velocidade.
                </div>
                <div class="progresso-desc-nivel lendaria">
                    <strong><span class="progresso-desc-emoji">💎</span> Maestria Total (Lendária)</strong>
                    <strong>100% do mapa</strong>, <strong>10+ tentativas</strong>, <strong>90% de acerto</strong> + exigência de velocidade.
                </div>
            </div>

            <div class="progresso-desc-subtitulo">⚡ Exigência de velocidade</div>
            <p>A partir do Ouro, além de dominar o mapa, você precisa responder <strong>dentro de um tempo médio</strong> em cada operação. As metas variam por modalidade:</p>
            <ul>
                <li>📚 <strong>Tabuadas 2-5</strong> → tempo médio ≤ <strong>2,0s</strong></li>
                <li>🎯 <strong>Tabuadas 6-9</strong> → tempo médio ≤ <strong>2,5s</strong></li>
                <li>⭐ <strong>Tabuadas 1-10</strong> → tempo médio ≤ <strong>3,0s</strong></li>
            </ul>

            <div class="progresso-desc-subtitulo">🎯 Domínio × Fluência — não confunda</div>
            <p>Os certificados medem duas coisas diferentes que é importante separar:</p>
            <ul>
                <li><strong>🎯 Domínio da conta</strong> — você acerta <em>com autonomia</em>, sem pista e sem hesitar muito. Foco em <strong>precisão</strong>. É o que os treinos <strong>Aprender</strong> (Reverso, Decomposição, Espelho, Chunking) constroem.</li>
                <li><strong>⚡ Fluência</strong> — você acerta <em>dentro de um tempo curto</em>. Foco em <strong>velocidade com precisão</strong>. Só o <strong>Progressivo</strong>, o <strong>Desafio</strong> (partidas oficiais) e treinos com cronômetro comprovam isso.</li>
            </ul>
            <div class="progresso-desc-bloco destaque">
                <strong><span class="progresso-desc-emoji">💡</span> Por que isso importa</strong>
                Os treinos de <strong>Aprender não registram tempo</strong>. Eles desenvolvem precisão e autonomia — o que te aproxima do Prata — mas <strong>não contam</strong> para a exigência de velocidade dos certificados Ouro e Lendária. Para esses, é preciso provar o tempo no <strong>Progressivo</strong> ou em <strong>partidas oficiais</strong>.
            </div>

            <div class="progresso-desc-subtitulo">📊 O que é o "Próximo Objetivo"</div>
            <p>No topo da tela, aparece um alerta dourado apontando <strong>o certificado mais próximo de ser conquistado</strong>. Ele mostra:</p>
            <ul>
                <li>Qual certificado está mais perto (ex: "🥇 Ouro · Tabuadas 6-9")</li>
                <li>Quantas operações faltam</li>
                <li>Ou se o problema é <strong>só velocidade</strong> ("falta acelerar")</li>
                <li>Uma barra com o seu progresso atual</li>
            </ul>
            <p>Se o aluno estiver logado no próprio aparelho, aparece um botão <strong>"🎯 Treinar agora"</strong> que leva direto para o treino daquela modalidade.</p>

            <div class="progresso-desc-subtitulo">🎴 Os cards por modalidade</div>
            <p>Cada modalidade tem um card próprio com:</p>
            <ul>
                <li><strong>Certificado atual</strong> — o mais alto já conquistado naquela modalidade (ou "🔒 Nenhum ainda").</li>
                <li><strong>Próximo objetivo</strong> — barra de progresso até o próximo certificado.</li>
                <li><strong>Botão "Treinar essa modalidade"</strong> — leva direto ao treino (só aparece para o próprio aluno).</li>
            </ul>

            <div class="progresso-desc-subtitulo">📅 A Timeline de Conquistas</div>
            <p>No final da tela, uma lista cronológica mostra <strong>todos os certificados que você conquistou</strong>, em ordem do mais recente para o mais antigo. Cada linha mostra:</p>
            <ul>
                <li>O ícone do certificado</li>
                <li>Nome do certificado + quantas operações dominou</li>
                <li>A modalidade em que foi conquistado</li>
                <li>A data exata da conquista</li>
            </ul>
            <p>Se ainda não conquistou nenhum, aparece uma mensagem motivadora.</p>

            <div class="progresso-desc-subtitulo">🔒 Os certificados não se perdem</div>
            <p>Uma vez conquistado, um certificado <strong>fica salvo durante toda a competição</strong>. Mesmo se você parar de jogar por um tempo, ele continua no seu Álbum e nesta timeline. É uma conquista sua nesta Copa.</p>

            <div class="progresso-desc-dica"><strong>💡 Dica:</strong> foque nos certificados mais próximos. Normalmente é mais fácil conquistar o <strong>Ouro em uma modalidade</strong> do que a Lendária em todas. Use o alerta de "Próximo Objetivo" como bússola.</div>

            <span style="display:inline-block;background:rgba(34,211,238,.12);border:1px solid rgba(34,211,238,.35);border-radius:10px;padding:3px 10px;margin-top:10px;font-size:11.5px;font-weight:800;color:#a5f3fc;letter-spacing:.3px;">🎯 9 certificados possíveis · domine as tabuadas e conquiste todos.</span>
        `;
    }

    function abrirModalComoFuncionaProgresso() {
        const modal = document.getElementById("modal-explicacao-progresso");
        const corpo = document.getElementById("modal-explicacao-progresso-corpo");
        if (!modal || !corpo) return;
        if (!corpo.innerHTML.trim()) corpo.innerHTML = construirConteudoComoFuncionaProgresso();
        modal.classList.remove("hidden");
        document.body.style.overflow = "hidden";
        setTimeout(() => {
            modal.querySelector(".modal-explicacao-fechar")?.focus();
        }, 30);
    }

    function fecharModalComoFuncionaProgresso() {
        const modal = document.getElementById("modal-explicacao-progresso");
        if (!modal) return;
        modal.classList.add("hidden");
        document.body.style.overflow = "";
    }

    // Fechar com tecla ESC (instalado uma única vez)
    if (!window._modalExplicacaoProgressoEscInstalado) {
        window._modalExplicacaoProgressoEscInstalado = true;
        document.addEventListener("keydown", function (e) {
            if (e.key !== "Escape") return;
            const modal = document.getElementById("modal-explicacao-progresso");
            if (modal && !modal.classList.contains("hidden")) {
                fecharModalComoFuncionaProgresso();
            }
        });
    }
    // ▲▲▲ FIM [10.08]

// ▼▼▼ [11.01] Persistência — medalhas, seções, estrelas ─────────────
    async function obterMedalsFirebase(nome, turma) {
        try { const snap = await database.ref(`${CAMINHO_MEDALS}/${chaveAlbum(nome, turma)}`).once("value"); return snap.val() || {}; }
        catch(e) { console.warn("Falha ao ler medalhas:", e); return {}; }
    }
    async function salvarMedalsFirebase(nome, turma, medals) {
        try { await database.ref(`${CAMINHO_MEDALS}/${chaveAlbum(nome, turma)}`).set(medals); }
        catch(e) { console.warn("Falha ao salvar medalhas:", e); }
    }
    async function obterBaselinePosicao(nome, turma, modalidade) {
        try { const snap = await database.ref(`${CAMINHO_POSICAO_BASELINE}/${chaveAlbum(nome, turma)}/${modalidade}`).once("value"); return snap.val(); }
        catch(e) { return null; }
    }
    async function registrarBaselineSeVazio(nome, turma, modalidade, posicao) {
        try {
            const chave = chaveAlbum(nome, turma);
            const snap = await database.ref(`${CAMINHO_POSICAO_BASELINE}/${chave}/${modalidade}`).once("value");
            if (snap.val() === null) await database.ref(`${CAMINHO_POSICAO_BASELINE}/${chave}/${modalidade}`).set(posicao);
        } catch(e) {}
    }
    async function registrarSnapshotDiarioSeTop4(nome, turma, posicoesPorModalidade) {
        const chave = chaveAlbum(nome, turma);
        const hoje = chaveDataDia(Date.now());
        const noTop4 = Object.values(posicoesPorModalidade).some(p => p !== null && p <= 4);
        if (!noTop4) return;
        try {
            const ref = database.ref(`${CAMINHO_SNAPSHOT_DIARIO}/${chave}/${hoje}`);
            const snap = await ref.once("value");
            if (snap.val() === null) await ref.set(true);
        } catch(e) {}
    }
    async function contarDiasNoTop4(nome, turma) {
        try { const snap = await database.ref(`${CAMINHO_SNAPSHOT_DIARIO}/${chaveAlbum(nome, turma)}`).once("value"); return Object.keys(snap.val() || {}).length; }
        catch(e) { return 0; }
    }
    async function obterSecoesCompletas(nome, turma) {
        try { const snap = await database.ref(`${CAMINHO_SECOES_COMPLETAS}/${chaveAlbum(nome, turma)}`).once("value"); return snap.val() || {}; }
        catch(e) { return {}; }
    }
    async function salvarSecoesCompletas(nome, turma, dados) {
        try { await database.ref(`${CAMINHO_SECOES_COMPLETAS}/${chaveAlbum(nome, turma)}`).set(dados); }
        catch(e) {}
    }
    async function salvarEstrelasFirebase(nome, turma, total) {
        try { await database.ref(`${CAMINHO_ESTRELAS}/${chaveAlbum(nome, turma)}`).set(total); }
        catch(e) {}
    }
    async function obterEstrelasFirebase(nome, turma) {
        try { const snap = await database.ref(`${CAMINHO_ESTRELAS}/${chaveAlbum(nome, turma)}`).once("value"); return Number(snap.val()) || 0; }
        catch(e) { return 0; }
    }
    // ▲▲▲ FIM [11.01]

    // ▼▼▼ [11.02] Compilação dos dados do aluno ─────────────────────────
    async function compilarDadosAluno(nome, turma) {
        const todasPartidas = await obterHistoricoAluno(nome, turma);
        const partidas = todasPartidas.filter(ehPartidaCompleta);

        const [mapaGlobal, medalhasPersistidas, snapTreinos] = await Promise.all([
            obterDesempenhoOperacoesGlobal(nome, turma),
            obterMedalsFirebase(nome, turma),
            database.ref(`${CAMINHO_TREINOS_FOCADOS}/${chaveAlbum(nome, turma)}`).once("value").catch(() => null)
        ]);

        let listasPorMod = [[], [], []];
        if (modoEventoAtual !== "olimpiadas") {
            listasPorMod = await Promise.all(
                Object.keys(MODALIDADES).map(mod => obterMelhoresDaTurma(mod, turma).catch(() => []))
            );
        }

        const ordenadas = [...partidas].sort((a, b) => new Date(a.data || 0) - new Date(b.data || 0));
        const totalPartidas = partidas.length;
        const melhorPontuacao = partidas.length ? Math.max(...partidas.map(p => Number(p.pontos) || 0)) : 0;
        
        const totalAcertos = todasPartidas.reduce((sum, p) => sum + (Number(p.acertos) || 0), 0);

        const partidasCom20Acertos = partidas.filter(p => Number(p.acertos) === 20).length;
        const maiorSequenciaMax = partidas.length ? Math.max(...partidas.map(p => Number(p.maiorSequencia) || 0)) : 0;
        const temposRapidosMax = partidas.length ? Math.max(...partidas.map(p => Number(p.temposRapidos) || 0)) : 0;

        const temReiChute = partidas.some(p => {
            const chutes = Number(p.chutesRapidos) || 0;
            const acertosP = Number(p.acertos) || 0;
            const errosP = Number(p.erros) || 0;
            const totRespostas = acertosP + errosP;
            const precisao = totRespostas > 0 ? acertosP / totRespostas : 1;
            return chutes >= 3 && precisao < 0.8;
        });

        const partidasValidas = partidas.filter(p => Number(p.acertos) >= 10 && Number(p.tempoMedio) > 0);
        const melhorTempoMedio = partidasValidas.length ? Math.min(...partidasValidas.map(p => Number(p.tempoMedio))) : null;
        
        const perfeitas = partidas.filter(p => Number(p.acertos) === 20 && Number(p.tempoMedio) > 0);
        const melhorTempoMedioPerfeito = perfeitas.length ? Math.min(...perfeitas.map(p => Number(p.tempoMedio))) : null;
        
        let maxTemposRapidosPerfeito = 0;
        let melhorTempoPerfeitoParaHall = null;
        perfeitas.forEach(p => {
            const tr = Number(p.temposRapidos) || 0;
            const tm = Number(p.tempoMedio) || 999;
            if (tr > maxTemposRapidosPerfeito) {
                maxTemposRapidosPerfeito = tr;
                melhorTempoPerfeitoParaHall = tm;
            } else if (tr === maxTemposRapidosPerfeito && (melhorTempoPerfeitoParaHall === null || tm < melhorTempoPerfeitoParaHall)) {
                melhorTempoPerfeitoParaHall = tm;
            }
        });

        const perfeitasOuQuase = partidas.filter(p => Number(p.acertos) >= 19 && Number(p.tempoMedio) > 0);
        const melhorTempoMedio19Ou20 = perfeitasOuQuase.length ? Math.min(...perfeitasOuQuase.map(p => Number(p.tempoMedio))) : null;
        const acertouPrimeiraAlguma = partidas.some(p => p.acertouPrimeira === true);
        const temPartidaComBaixoAcerto = partidas.some(p => Number(p.acertos) < 5);
        
        const diasSet = new Set();
        const partidasPorDia = {};
        ordenadas.forEach(p => {
            if (!p.data) return;
            const k = chaveDataDia(p.data);
            diasSet.add(k);
            partidasPorDia[k] = (partidasPorDia[k] || 0) + 1;
        });
        const diasDistintosJogados = diasSet.size;
        const maxPartidasEmUmDia = Math.max(0, ...Object.values(partidasPorDia));
        const temJogoNoturno = ordenadas.some(p => {
            if (!p.data) return false;
            const h = new Date(p.data).getHours();
            return h >= 22 || h < 6;
        });
        let temVoltaPorCima = false;
        for (let i = 1; i < ordenadas.length; i++) {
            if (Number(ordenadas[i-1].acertos) <= 5 && Number(ordenadas[i].acertos) >= 15) { temVoltaPorCima = true; break; }
        }
        const porMod = {};
        ordenadas.forEach(p => { (porMod[p.modalidade] = porMod[p.modalidade] || []).push(p); });
        const melhorouNaSegundaTentativa = Object.values(porMod).some(l => l.length >= 2 && Number(l[1].pontos) > Number(l[0].pontos));
        const modalidadesJogadas = new Set(partidas.map(p => p.modalidade)).size;

        const operacoesExploradas = Object.values(mapaGlobal).filter(d => normalizarHistoricoOperacao(d).length > 0).length;
        const treinosFocados = snapTreinos && snapTreinos.val() ? Number(snapTreinos.val()) || 0 : 0;

        const posicoes = {};
        const mods = Object.keys(MODALIDADES);
        
        if (modoEventoAtual !== "olimpiadas") {
            mods.forEach((mod, idx) => {
                try {
                    const listaOrdenada = listasPorMod[idx] || [];
                    const idxAluno = listaOrdenada.findIndex(x =>
                        normalizarNome(x.nome) === normalizarNome(nome) && x.turma === turma
                    );
                    posicoes[mod] = idxAluno === -1 ? null : idxAluno + 1;
                } catch(e) {
                    posicoes[mod] = null;
                }
            });
        }

        const posicoesValidas = Object.values(posicoes).filter(p => p !== null);
        const melhorPosicao = posicoesValidas.length ? Math.min(...posicoesValidas) : null;
        const modalidadesTop4 = Object.values(posicoes).filter(p => p !== null && p <= 4).length;
        
        if (modoEventoAtual !== "olimpiadas" && totalPartidas >= 5) {
            await Promise.all(
                Object.keys(MODALIDADES)
                    .filter(mod => posicoes[mod] !== null)
                    .map(mod => registrarBaselineSeVazio(nome, turma, mod, posicoes[mod]).catch(() => {}))
            );
        }
        
        let subiuRanking = false;
        let diasNoTop4 = 0;
        if (modoEventoAtual !== "olimpiadas") {
            const [baselines] = await Promise.all([
                Promise.all(
                    Object.keys(MODALIDADES).map(mod => obterBaselinePosicao(nome, turma, mod).catch(() => null))
                ),
                registrarSnapshotDiarioSeTop4(nome, turma, posicoes).catch(() => {})
            ]);
            subiuRanking = Object.keys(MODALIDADES).some((mod, i) =>
                baselines[i] !== null && posicoes[mod] !== null && posicoes[mod] < baselines[i] - 2
            );
            diasNoTop4 = await contarDiasNoTop4(nome, turma).catch(() => 0);
        }
        
        const conquistasCount = Object.keys(medalhasPersistidas).length;

        const chavesValidas = [];
        FATORES_MAPA.forEach(a => FATORES_MAPA.forEach(b => chavesValidas.push(`${a}x${b}`)));

        function contarDominadas(filtroA) {
            let n = 0;
            chavesValidas.forEach(k => {
                const [a] = k.split("x").map(Number);
                if (filtroA && !filtroA.includes(a)) return;
                const h = normalizarHistoricoOperacao(mapaGlobal[k]);
                if (dominadaParaNivel(h, { minTentativas: MAPA_MIN_TENT_PADRAO, minTaxa: 0.90 })) n++;
            });
            return n;
        }
        function contarPrecisaoAlta(limiar) {
            let n = 0;
            chavesValidas.forEach(k => {
                const h = normalizarHistoricoOperacao(mapaGlobal[k]);
                const s = statsDaOperacao(h);
                if (s.tentativas >= MAPA_MIN_TENT_PADRAO && s.taxa >= limiar) n++;
            });
            return n;
        }
        const operacoesDominadas   = contarDominadas(null);
        const operacoesDominadas25 = contarDominadas([2,3,4,5]);
        const operacoesDominadas69 = contarDominadas([6,7,8,9]);
        const operacoesPrecisao95  = contarPrecisaoAlta(0.95);
        const baseSolida     = operacoesDominadas25 === 40;
        const mestreDesafios = operacoesDominadas69 === 40;
        const mapaCompleto   = operacoesDominadas   === 100;
        const guardaPrecisao = operacoesPrecisao95  === 100;

        const chaveDiasLenda = chaveAlbum(nome, turma) + "|lenda";
        let dias100 = [];
        try { dias100 = JSON.parse(localStorage.getItem(chaveDiasLenda) || "[]"); } catch(e) { dias100 = []; }
        if (mapaCompleto) {
            const hoje = chaveDataDia(Date.now());
            if (!dias100.includes(hoje)) {
                dias100.push(hoje);
                try { localStorage.setItem(chaveDiasLenda, JSON.stringify(dias100.slice(-30))); } catch(e) {}
            }
        }
        const lendaMapa = dias100.length >= 3;

        // Conta quantas partidas o aluno fez com 17.000+ pontos
        let partidasCom17k = 0;
        todasPartidas.forEach(p => {
            if ((Number(p.pontos) || 0) >= 17000) partidasCom17k++;
        });

        const somaPorMod = { "2-5": { total: 0, soma: 0 }, "6-9": { total: 0, soma: 0 }, "0-10": { total: 0, soma: 0 } };
        todasPartidas.forEach(p => {
            const m = p.modalidade;
            if (!somaPorMod[m]) return;
            somaPorMod[m].total++;
            somaPorMod[m].soma += Number(p.pontos) || 0;
        });
        const media25  = somaPorMod["2-5"].total  > 0 ? somaPorMod["2-5"].soma  / somaPorMod["2-5"].total  : 0;
        const media69  = somaPorMod["6-9"].total  > 0 ? somaPorMod["6-9"].soma  / somaPorMod["6-9"].total  : 0;
        const media010 = somaPorMod["0-10"].total > 0 ? somaPorMod["0-10"].soma / somaPorMod["0-10"].total : 0;
        const mediaMaxima = Math.max(media25, media69, media010);
        
        // Descobre quantas partidas tem a modalidade que deu a maior média
        let partidasNaModComMaiorMedia = 0;
        if (mediaMaxima > 0) {
            if (mediaMaxima === media25) partidasNaModComMaiorMedia = somaPorMod["2-5"].total;
            else if (mediaMaxima === media69) partidasNaModComMaiorMedia = somaPorMod["6-9"].total;
            else if (mediaMaxima === media010) partidasNaModComMaiorMedia = somaPorMod["0-10"].total;

            // Se houver empate na média, pega a modalidade com MAIS partidas (mais segura)
            const modsEmpatadas = [];
            if (Math.abs(media25 - mediaMaxima) < 0.01) modsEmpatadas.push("2-5");
            if (Math.abs(media69 - mediaMaxima) < 0.01) modsEmpatadas.push("6-9");
            if (Math.abs(media010 - mediaMaxima) < 0.01) modsEmpatadas.push("0-10");
            let maxPartidas = 0;
            modsEmpatadas.forEach(m => {
                if (somaPorMod[m].total > maxPartidas) maxPartidas = somaPorMod[m].total;
            });
            partidasNaModComMaiorMedia = maxPartidas;
        }

        const modalidadesCom17k = [media25, media69, media010].filter(v => v >= MEDIA_META_TODAS).length;
        const todasMedias17k = modalidadesCom17k === 3;

        return {
            totalPartidas, melhorPontuacao, totalAcertos,
            partidasCom20Acertos, maiorSequenciaMax, conquistasCount,
            temposRapidosMax, melhorTempoMedio, melhorTempoMedioPerfeito, melhorTempoMedio19Ou20,
            maxTemposRapidosPerfeito, melhorTempoPerfeitoParaHall, temReiChute,
            acertouPrimeiraAlguma, temPartidaComBaixoAcerto,
            diasDistintosJogados, maxPartidasEmUmDia, temJogoNoturno,
            temVoltaPorCima, melhorouNaSegundaTentativa,
            modalidadesJogadas, operacoesExploradas, treinosFocados,
            posicoes, melhorPosicao, modalidadesTop4, subiuRanking, diasNoTop4,
            operacoesDominadas, operacoesDominadas25, operacoesDominadas69, operacoesPrecisao95,
            baseSolida, mestreDesafios, mapaCompleto, guardaPrecisao, lendaMapa, diasMapa100: dias100.length,
            media25, media69, media010, mediaMaxima, modalidadesCom17K: modalidadesCom17k, modalidadesCom17k, todasMedias17k,
            partidasNaModComMaiorMedia, partidasCom17k,
            qtd25: somaPorMod["2-5"].total,
            qtd69: somaPorMod["6-9"].total,
            qtd010: somaPorMod["0-10"].total,
            _medalhasPersistidas: medalhasPersistidas
        };
    }
    // ▲▲▲ FIM [11.02]

    // ▼▼▼ [11.03] Cálculo de conquistas + progresso ────────────────────
    const MEDALHAS_OCULTAS_MODO_UNICO = new Set(["poliglota", "classificado_triplo", "lenda_media"]);

    function medalhaVisivelNoModoAtual(m) {
        if (!m) return false;
        if (modoEventoAtual === "olimpiadas" && m.secao === "rumo_final") return false;
        const modUnica = (typeof modalidadeClassificatoriaUnicaAtiva === "function")
            ? modalidadeClassificatoriaUnicaAtiva()
            : null;
        if (modUnica && MEDALHAS_OCULTAS_MODO_UNICO.has(m.id)) return false;
        return true;
    }

    function calcularMedalhasDesbloqueadas(dados) {
        const persistidas = dados._medalhasPersistidas || {};
        const medalhasPermitidas = MEDALS.filter(m => medalhaVisivelNoModoAtual(m));
        const desbloqueadasFiltradas = [];

        // Ordena TODAS as medalhas pela 'ordem' (facilidade).
        const medalhasOrdenadas = [...medalhasPermitidas].sort((a, b) => (a.ordem || 99) - (b.ordem || 99));

        for (const m of medalhasOrdenadas) {
            if (persistidas[m.id]) continue;

            // ⚠️ A MÁGICA ACONTECE AQUI:
            // A ordem da medalha dita quantas partidas o jogador precisa ter no histórico.
            // Ex: Ordem 3 (Dedicado) só pode ser ganha a partir da 3ª partida (totalPartidas >= 3).
            const partidasMinimas = m.ordem || 1;
            if (dados.totalPartidas < partidasMinimas) continue; // Trava o desbloqueio

            let bateuRequisito = false;
            try {
                if (m.id === "colecionador") {
                    const dadosCol = { ...dados, conquistasCount: Object.keys(persistidas).length + desbloqueadasFiltradas.length + 1 };
                    bateuRequisito = m.condicao(dadosCol);
                } else {
                    bateuRequisito = m.condicao(dados);
                }
            } catch(e) { }

            if (bateuRequisito) {
                desbloqueadasFiltradas.push(m);
                // (A trava de seções que causava o acúmulo foi removida)
            }
        }

        return { desbloqueadas: desbloqueadasFiltradas, bloqueadas: [] }; 
    }
    
    const METAS_MEDAL = {
        primeira_vitoria:    { campo: "totalPartidas",            alvo: 1,     unidade: "partidas" },
        iniciante:           { campo: "melhorPontuacao",          alvo: 500,   unidade: "pontos" },
        dedicado:            { campo: "totalPartidas",            alvo: 5,     unidade: "partidas" },
        volta_amanha:        { campo: "diasDistintosJogados",     alvo: 2,     unidade: "dias" },
        rei_chute:           { campo: "temposRapidosMax",         alvo: 3,     unidade: "respostas rápidas" },
        raio:                { campo: "melhorTempoMedio",         alvo: 2.0,   unidade: "s", invertido: true, casa: 2 },
        velocidade_relampago:{ campo: "melhorTempoMedioPerfeito", alvo: 1.2,   unidade: "s", invertido: true, casa: 2 },
        ventania:            { campo: "melhorTempoMedio",         alvo: 1.5,   unidade: "s", invertido: true, casa: 2 },
        sem_hesitar:         { campo: "melhorTempoMedio",         alvo: 1.0,   unidade: "s", invertido: true, casa: 2 },
        rei_pontuacao:       { campo: "melhorPontuacao",          alvo: 17000, unidade: "pontos" },
        boa_sequencia:       { campo: "maiorSequenciaMax",        alvo: 10,    unidade: "acertos seguidos" },
        dominio_total:       { campo: "partidasCom20Acertos",     alvo: 1,     unidade: "partida perfeita" },
        em_chamas:           { campo: "maiorSequenciaMax",        alvo: 15,    unidade: "acertos seguidos" },
        sequencia_perfeita:  { campo: "maiorSequenciaMax",        alvo: 20,    unidade: "acertos seguidos" },
        veterano:            { campo: "totalPartidas",            alvo: 10,    unidade: "partidas" },
        lenda_tabuada:       { campo: "totalPartidas",            alvo: 20,    unidade: "partidas" },
        semana_copa:         { campo: "diasDistintosJogados",     alvo: 5,     unidade: "dias" },
        colecionador:        { campo: "conquistasCount",          alvo: 10,    unidade: "medalhas" },
        maratonista:         { campo: "maxPartidasEmUmDia",       alvo: 3,     unidade: "partidas em 1 dia" },
        cartografo:          { campo: "operacoesExploradas",      alvo: 30,    unidade: "operações" },
        poliglota:           { campo: "modalidadesJogadas",       alvo: 3,     unidade: "modalidades" },
        treinador_elite:     { campo: "treinosFocados",           alvo: 5,     unidade: "treinos" },
        base_solida:         { campo: "operacoesDominadas25",     alvo: 40,    unidade: "operações (2-5)" },
        mestre_desafios:     { campo: "operacoesDominadas69",     alvo: 40,    unidade: "operações (6-9)" },
        mestre_mapa:         { campo: "operacoesDominadas",       alvo: 100,   unidade: "operações dominadas" },
        guarda_precisao:     { campo: "operacoesPrecisao95",      alvo: 100,   unidade: "operações ≥95%" },
        lenda_mapa:          { campo: "diasMapa100",              alvo: 3,     unidade: "dias no 100%" },
        marcha_ligeira:      { campo: "melhorTempoMedio19Ou20",   alvo: 2.0,   unidade: "s", invertido: true, casa: 2 },
        corredor:            { campo: "melhorTempoMedio19Ou20",   alvo: 1.8,   unidade: "s", invertido: true, casa: 2 },
        velocista:           { campo: "melhorTempoMedio19Ou20",   alvo: 1.6,   unidade: "s", invertido: true, casa: 2 },
        trovao:              { campo: "melhorTempoMedioPerfeito", alvo: 1.4,   unidade: "s", invertido: true, casa: 2 },
        furacao:             { campo: "melhorTempoMedioPerfeito", alvo: 1.2,   unidade: "s", invertido: true, casa: 2 },
        meteoro:             { campo: "melhorTempoMedioPerfeito", alvo: 1.1,   unidade: "s", invertido: true, casa: 2 },
        mestre_tabuada:      { campo: "melhorTempoMedioPerfeito", alvo: 1.0,   unidade: "s", invertido: true, casa: 2 },
        na_disputa:          { campo: "melhorPosicao",            alvo: 6,     unidade: "posições", invertido: true },
        subiu_ranking:       { campo: "melhorPosicao",            alvo: 4,     unidade: "posições", invertido: true },
        vaga_garantida:      { campo: "melhorPosicao",            alvo: 4,     unidade: "posições", invertido: true },
        consistente:         { campo: "diasNoTop4",               alvo: 3,     unidade: "dias no top 4" },
        classificado_triplo: { campo: "modalidadesTop4",          alvo: 2,     unidade: "modalidades no top 4" },
        primeira_media:      { campo: "mediaMaxima", alvo: 8000,  unidade: "pts de média" },
        consistente_media:   { campo: "mediaMaxima", alvo: 12000, unidade: "pts de média" },
        regular_media:       { campo: "mediaMaxima", alvo: 15000, unidade: "pts de média" },
        elite_media:         { campo: "mediaMaxima", alvo: 17000, unidade: "pts de média" },
        lenda_media:         { campo: "modalidadesCom17k", alvo: 3, unidade: "modalidades com média ≥ 17.000" }
    };

    function calcularProgressoMedalha(medalha, dados) {
        const meta = METAS_MEDAL[medalha.id];
        if (!meta) return null;
        const valor = dados[meta.campo];
        if (valor === null || valor === undefined) return null;
        let pct, atual, alvo;
        if (meta.invertido) {
            const teto = meta.alvo * 2;
            if (valor <= meta.alvo) { pct = 100; atual = valor; alvo = meta.alvo; }
            else if (valor >= teto) { pct = 0; atual = valor; alvo = meta.alvo; }
            else { pct = ((teto - valor) / (teto - meta.alvo)) * 100; atual = valor; alvo = meta.alvo; }
        } else {
            atual = valor; alvo = meta.alvo;
            pct = Math.max(0, Math.min(100, (atual / alvo) * 100));
        }
        return { atual, alvo, pct, unidade: meta.unidade, casa: meta.casa, invertido: !!meta.invertido };
    }
    
    function encontrarProximaConquista(dados, persistidas) {
        let melhor = null;
        const medalhasPermitidas = MEDALS.filter(m => medalhaVisivelNoModoAtual(m));
        medalhasPermitidas.forEach(m => {
            if (persistidas[m.id]) return;
            const prog = calcularProgressoMedalha(m, dados);
            if (!prog) return;
            if (prog.pct >= 100) return;
            if (!melhor || prog.pct > melhor.prog.pct) melhor = { medalha: m, prog };
        });
        return melhor;
    }
    
    function formatarValorMeta(valor, casa) {
        if (casa !== undefined && casa !== null) return Number(valor).toFixed(casa);
        if (Math.abs(valor) >= 1000) return Math.round(valor).toLocaleString("pt-BR");
        return String(Math.round(valor * 100) / 100);
    }
    // ▲▲▲ FIM [11.03]

    // ▼▼▼ [11.04] Sincronização de medalhas + seções + estrelas ─────────
    async function sincronizarMedalhas(nome, turma, isNewGame = false) {
        const dados = await compilarDadosAluno(nome, turma);
        const persistidas = dados._medalhasPersistidas || {};
        const agora = new Date().toISOString();
        
        const novas = [];
        
        // ⚠️ SÓ desbloqueia novas medalhas se for o fim de uma partida/treino.
        // Se estiver apenas abrindo o álbum, não desbloqueia nada (mantém a regra de 1 por vez).
        if (isNewGame) {
            const { desbloqueadas } = calcularMedalhasDesbloqueadas(dados);
            desbloqueadas.forEach(m => {
                if (!persistidas[m.id]) {
                    persistidas[m.id] = { data: agora }; 
                    novas.push(m.id);
                }
            });
            if (novas.length > 0) await salvarMedalsFirebase(nome, turma, persistidas);
        }
        
        const secoes = await verificarSecoesCompletas(nome, turma, persistidas);
        
        await salvarResumoHall(nome, turma, dados, persistidas, secoes.secoesCompletas, secoes.estrelas);

        return { persistidas, novas, dados, novasSecoes: secoes.novasSecoes, estrelas: secoes.estrelas, secoesCompletas: secoes.reg };
    }

    async function salvarResumoHall(nome, turma, dados, persistidas, secoesCompletas, estrelas) {
        try {
            const chave = chaveAlbum(nome, turma);
            
            const pesosRar = { comum: 1, incomum: 2, raro: 3, epico: 5, lendario: 8 };
            let scoreRaro = 0;
            let qtdRaras = 0;
            Object.keys(persistidas).forEach(id => {
                const m = MEDALS_POR_ID[id];
                if (!m) return;
                scoreRaro += pesosRar[m.raridade] || 1;
                if (m.raridade === "raro" || m.raridade === "epico" || m.raridade === "lendario") qtdRaras++;
            });

            let bonusSecoes = 0;
            let qtdSecoesCompletas = 0;
            SECOES.forEach(s => {
                if (!secoesCompletas || !secoesCompletas[s.id]) return;
                const medsSecao = MEDALS.filter(m => m.secao === s.id);
                const somaPesos = medsSecao.reduce((sum, m) => sum + (pesosRar[m.raridade] || 1), 0);
                bonusSecoes += Math.round(somaPesos * 0.7);
                qtdSecoesCompletas++;
            });

            const scoreAlbum = scoreRaro + bonusSecoes;
            const qtdMedalhas = Object.keys(persistidas).length;
            const pctMapa = Math.round((dados.operacoesDominadas / TOTAL_OPERACOES_MAPA) * 100);

            const resumo = {
                nome: nome,
                turma: turma,
                qtdMedalhas: qtdMedalhas,
                qtdEstrelas: estrelas,
                scoreAlbum: scoreAlbum,
                qtdRaras: qtdRaras,
                qtdSecoesCompletas: qtdSecoesCompletas,
                pctMapa: pctMapa,
                dominadas: dados.operacoesDominadas,
                totalAcertos: dados.totalAcertos,
                totalPartidas: dados.totalPartidas,
                diasDistintos: dados.diasDistintosJogados,
                treinosFocados: dados.treinosFocados,
                maxTemposRapidosPerfeito: dados.maxTemposRapidosPerfeito || 0,
                melhorTempoPerfeito: dados.melhorTempoPerfeitoParaHall || dados.melhorTempoMedioPerfeito || 0,
                mediaGeral: (dados.media25 + dados.media69 + dados.media010) / 3,
                media25: dados.media25,
                media69: dados.media69,
                media010: dados.media010,
                atualizadoEm: Date.now()
            };

            await database.ref(`${CAMINHO_HALL_RESUMO}/${chave}`).set(resumo);
        } catch(e) {
            console.warn("[Hall Resumo] Falha ao salvar boletim:", e);
        }
    }

    async function verificarSecoesCompletas(nome, turma, persistidas) {
        const reg = await obterSecoesCompletas(nome, turma);
        const primeiroAcesso = !reg._vistoEm;
        const novasSecoes = [];
        const agora = new Date().toISOString();
        SECOES.forEach(secao => {
            const meds = MEDALS.filter(m => m.secao === secao.id);
            const coladas = meds.filter(m => persistidas[m.id]).length;
            if (coladas === meds.length && !reg[secao.id]) {
                reg[secao.id] = agora;
                if (!primeiroAcesso) novasSecoes.push(secao);
            }
        });
        if (!reg._vistoEm) reg._vistoEm = agora;
        const alterou = novasSecoes.length > 0 || !reg._vistoEm;
        if (alterou) await salvarSecoesCompletas(nome, turma, reg);

        let estrelas = 0;
        Object.keys(persistidas).forEach(id => { const m = MEDALS_POR_ID[id]; if (m) estrelas += m.recompensaEstrelas; });
        SECOES.forEach(s => { if (reg[s.id]) estrelas += s.recompensaCompleta.estrelas; });

        try {
            const certs = await obterCertificadosFirebase(nome, turma);
            Object.keys(certs || {}).forEach(mod => {
                const pMod = certs[mod] || {};
                Object.keys(pMod).forEach(nivel => {
                    const cfg = CERT_NIVEIS[nivel];
                    if (cfg && cfg.estrelas) estrelas += cfg.estrelas;
                });
            });
        } catch(e) { console.warn("Falha ao somar estrelas de certificados:", e); }

        await salvarEstrelasFirebase(nome, turma, estrelas);
        return { novasSecoes, estrelas, reg, primeiroAcesso };
    }
    // ▲▲▲ FIM [11.04]

    // ▼▼▼ [11.05] Patentes ────────────────────────────────────────────
    function calcularPatente(estrelas) {
        const n = Number(estrelas) || 0;
        let atual = PATENTES[0];
        for (const p of PATENTES) { if (n >= p.minEstrelas) atual = p; else break; }
        return atual;
    }
    function obterPatenteVista() { try { return localStorage.getItem(STORAGE_PATENTE_VISTA) || null; } catch(e) { return null; } }
    function salvarPatenteVista(id) { try { localStorage.setItem(STORAGE_PATENTE_VISTA, id); } catch(e) {} }
    function renderizarBannerPatente() {
        const c = document.getElementById("album-patente-banner-container");
        if (!c) return;
        const p = albumEstado && albumEstado.novaPatente;
        if (!p) { c.innerHTML = ""; return; }
        c.innerHTML = `<div class="album-patente-banner" role="status" aria-live="polite"><span class="album-patente-banner-icone" aria-hidden="true">${p.icone}</span><div class="album-patente-banner-conteudo"><div class="album-patente-banner-titulo">🎉 VOCÊ SUBIU DE PATENTE!</div><div class="album-patente-banner-nome">${escaparHtml(p.nome)}</div><div class="album-patente-banner-frase">${escaparHtml(p.frase)}</div></div><button class="album-patente-banner-fechar" onclick="fecharBannerPatente()" aria-label="Fechar aviso de patente">✕</button></div>`;
        setTimeout(() => { somColarFigurinha(); dispararConfetes(); }, 220);
    }
    function fecharBannerPatente() {
        const c = document.getElementById("album-patente-banner-container");
        if (c) c.innerHTML = "";
        if (albumEstado) albumEstado.novaPatente = null;
    }
    // ▲▲▲ FIM [11.05]

    // ▼▼▼ [11.06] Popups de seção completa e marco ─────────────────────
    function mostrarPopupSecaoCompleta(secoes, estrelasTotal) {
        const lista = document.getElementById("album-modal-secao-lista");
        const modal = document.getElementById("modal-secao-completa");
        if (!lista || !modal || !secoes || secoes.length === 0) return;
        const estrelasGanhas = secoes.reduce((s, sec) => s + sec.recompensaCompleta.estrelas, 0);
        const pluralSec = secoes.length === 1 ? "seção" : "seções";
        const pluralEst = estrelasGanhas === 1 ? "estrela" : "estrelas";
        lista.innerHTML = `<p class="album-modal-secao-intro">Você completou ${secoes.length} ${pluralSec}:</p><div class="album-modal-secao-cards">${secoes.map(sec => `<div class="album-modal-secao-card"><span class="album-modal-secao-icone">${sec.icone}</span><div class="album-modal-secao-info"><strong>${escaparHtml(sec.nome)}</strong><div class="album-modal-secao-reward">+${sec.recompensaCompleta.estrelas} ⭐ de bônus</div><span class="album-modal-secao-badge">${sec.recompensaCompleta.badge}</span></div></div>`).join("")}</div><p class="album-modal-secao-total">+<strong>${estrelasGanhas}</strong> ${pluralEst} ${secoes.length === 1 ? "ganha" : "ganhas"} nesta conquista<small>⭐ Você tem agora <strong>${estrelasTotal}</strong> ${estrelasTotal === 1 ? "estrela" : "estrelas"} no total</small></p>`;
        modal.classList.remove("hidden");
        const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        setTimeout(() => { document.querySelector("#modal-secao-completa .album-modal-secao-botao")?.focus(); }, reduzido ? 0 : 500);
        somSecaoCompleta();
        dispararConfetes();
    }
    function fecharModalSecaoCompleta(e) {
        if (e && e.target && e.target.closest(".album-modal-secao")) return;
        const modal = document.getElementById("modal-secao-completa");
        if (!modal) return;
        modal.classList.add("hidden");
        if (albumEstado) albumEstado.novasSecoes = [];
        document.querySelector("#album-conteudo-view .album-btn-voltar-capa")?.focus();
    }
    function mostrarPopupMarco(m) {
        const modal = document.getElementById("modal-secao-completa");
        const lista = document.getElementById("album-modal-secao-lista");
        const titulo = document.getElementById("album-modal-secao-titulo");
        if (!modal || !lista) return;
        if (titulo) titulo.innerHTML = `${m.icone} ${m.titulo}`;
        lista.innerHTML = `<p class="album-modal-secao-intro">${escaparHtml(m.msg)}</p><div class="album-modal-secao-cards"><div class="album-modal-secao-card"><span class="album-modal-secao-icone">${m.icone}</span><div class="album-modal-secao-info"><strong>Nova medalha no Álbum</strong><div class="album-modal-secao-reward">Veja sua coleção completa</div><span class="album-modal-secao-badge">${m.icone} Conquistada</span></div></div></div><button class="album-modal-secao-botao" onclick="fecharModalSecaoCompleta(); abrirAlbum();">📖 Ver no Álbum →</button>`;
        modal.classList.remove("hidden");
    }
    // ▲▲▲ FIM [11.06]

    // ▼▼▼ [11.07] Badge + CTA pós-partida ─────────────────────────────
    async function verificarBadgeAlbum() {
        const badge = document.getElementById("album-badge");
        if (!badge) return;
        const nome = obterNomeSalvoAluno();
        const turma = obterTurmaSalvaAluno();
        if (!nome || !turma) { badge.classList.add("hidden"); return; }
        try {
            const snap = await database.ref(`${CAMINHO_MEDALS}/${chaveAlbum(nome, turma)}`).once("value");
            const atual = Object.keys(snap.val() || {}).length;
            const vistas = Number(localStorage.getItem(STORAGE_ALBUM_VISTAS)) || 0;
            if (atual > vistas) badge.classList.remove("hidden");
            else badge.classList.add("hidden");
        } catch(e) { badge.classList.add("hidden"); }
    }

    function marcarAlbumVisto(quantidade) {
        try { localStorage.setItem(STORAGE_ALBUM_VISTAS, String(quantidade || 0)); } catch(e) {}
        document.getElementById("album-badge")?.classList.add("hidden");
    }

    // Retorna a lista de IDs de medalhas novas.
    async function verificarAlbumPosPartida(nome, turma, isNewGame = false) {
        if (!nome || !turma) return [];
        try {
            const r = await sincronizarMedalhas(nome, turma, isNewGame);
            const novasIds = r.novas || [];
            await verificarBadgeAlbum();
            return novasIds;
        } catch(e) { 
            console.warn("Falha ao verificar álbum pós-partida:", e); 
            return [];
        }
    }

    // Controla a tela de revelação e a promessa que aguarda o clique
    function iniciarFluxoRevelacao(idsNovas) {
        return new Promise(async (resolve) => {
            const medalhas = idsNovas.map(id => MEDALS_POR_ID[id]).filter(Boolean);
            if (medalhas.length === 0) return resolve();

            const modal = document.getElementById("modal-revelacao-medalha");
            const btn = document.getElementById("btn-revelar-medalha");
            if (!modal || !btn) return resolve();
            
            modal.classList.remove("hidden");
            modal.classList.remove("fade-out");
            
            btn.onclick = async () => {
                btn.disabled = true;
                btn.style.display = 'none';
                
                // Esmaece o fundo escuro para a medalha voar e ser vista
                modal.classList.add("fade-out");
                
                // Aguarda um instante para o fade-out começar
                await new Promise(r => setTimeout(r, 100));

                // ⚠️ LOOP: Anima cada medalha, uma de cada vez
                for (let i = 0; i < medalhas.length; i++) {
                    await dispararVooMedalhaP4(medalhas[i], i + 1, medalhas.length);
                    
                    // Pequena pausa entre as medalhas para dar respiro visual
                    if (i < medalhas.length - 1) {
                        await new Promise(r => setTimeout(r, 300));
                    }
                }
                
                // Finaliza o fluxo
                modal.classList.add("hidden");
                btn.style.display = 'block';
                btn.disabled = false;
                resolve(); // Libera o fluxo para mostrar a tela de resultado
            };
        });
    }

    // Dispara a animação completa do voo (retorna uma Promise)
    function dispararVooMedalhaP4(medalhaVoo, indice, total) {
        return new Promise((resolve) => {
            const contador = total > 1 ? ` (${indice}/${total})` : "";
            
            const titulo = document.createElement("div");
            titulo.className = "p4-titulo-nova-medalha";
            titulo.innerHTML = `
                <div class="kicker">🎉 Nova medalha${contador}!</div>
                <div class="nome">${escaparHtml(medalhaVoo.nome)}</div>
            `;
            document.body.appendChild(titulo);
            setTimeout(() => titulo.remove(), 2200);

            const flash = document.createElement("div");
            flash.className = "p4-flash-central";
            document.body.appendChild(flash);
            setTimeout(() => flash.remove(), 1000);

            const el = document.createElement("div");
            el.className = "medalha-voadora-p4";
            el.textContent = medalhaVoo.icone;
            document.body.appendChild(el);

            requestAnimationFrame(() => {
                el.classList.add("visivel", "fase-aparece");

                setTimeout(() => {
                    el.classList.remove("fase-aparece");
                    el.classList.add("fase-brilha");

                    setTimeout(() => {
                        el.classList.remove("fase-brilha");
                        // ⚠️ Aguarda o voo terminar antes de resolver a Promise
                        executarVooP4(el).then(resolve);
                    }, 900);
                }, 750);
            });
        });
    }

    // Executa o voo até o ícone do Álbum no Bottom Nav (retorna uma Promise)
    function executarVooP4(el) {
        return new Promise((resolve) => {
            const rect = el.getBoundingClientRect();
            const startX = rect.left + rect.width / 2;
            const startY = rect.top + rect.height / 2;

            // NOVO DESTINO: Ícone do Álbum no menu inferior
            const btnAlbum = document.querySelector('#bottom-nav-global .bottom-nav-btn[data-tela="album"]');
            if (!btnAlbum) { el.remove(); return resolve(); }
            
            const destRect = btnAlbum.getBoundingClientRect();
            const endX = destRect.left + destRect.width / 2;
            const endY = destRect.top + destRect.height / 2;

            const dx = endX - startX;
            const dy = endY - startY;
            const duracao = 900;

            iniciarRastroVooP4(startX, startY, dx, dy, duracao);

            el.style.transition = `transform ${duracao}ms cubic-bezier(.5,.05,.35,1), opacity ${duracao}ms cubic-bezier(.5,.05,.35,1)`;
            el.style.transform = `translate(${dx}px, ${dy}px) scale(0.14) rotate(280deg)`;
            el.style.opacity = "0";
            el.style.filter = "drop-shadow(0 0 24px rgba(251,191,36,1))";

            setTimeout(() => {
                el.remove();

                // Flash dourado no ícone do menu inferior
                const flashDestino = document.createElement("div");
                flashDestino.className = "p4-destino-flash";
                flashDestino.style.left = (endX - 60) + "px";
                flashDestino.style.top  = (endY - 60) + "px";
                flashDestino.style.width = "120px";
                flashDestino.style.height = "120px";
                document.body.appendChild(flashDestino);
                setTimeout(() => flashDestino.remove(), 800);

                // Efeito de "pulinho" no ícone do Álbum
                btnAlbum.style.transition = "transform 0.3s ease";
                btnAlbum.style.transform = "scale(1.2)";
                setTimeout(() => { btnAlbum.style.transform = ""; }, 400);

                setTimeout(() => {
                    try { somColarFigurinha(); dispararConfetes(); } catch(e) {}
                }, 350);

                // Dá um pequeno tempo extra para o pulinho do botão terminar antes de ir para a próxima
                setTimeout(() => {
                    resolve();
                }, 400);

            }, duracao);
        });
    }

    function iniciarRastroVooP4(startX, startY, dx, dy, duracao) {
        const inicioTs = performance.now();
        let ultimoRastro = 0;

        function criarParticula(x, y) {
            const r = document.createElement("div");
            r.className = "p4-rastro";
            r.style.left = x + "px";
            r.style.top = y + "px";
            document.body.appendChild(r);
            setTimeout(() => r.remove(), 800);
        }

        function tick(agora) {
            const t = Math.min((agora - inicioTs) / duracao, 1);
            const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            const px = startX + dx * eased;
            const py = startY + dy * eased;

            if (agora - ultimoRastro > 28) {
                criarParticula(px, py);
                ultimoRastro = agora;
            }
            if (t < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    }
    // ▲▲▲ FIM [11.07]

    // ▼▼▼ [11.08] Renderização — capa, cabeçalho, filtros, corpo ────────

    function renderizarCapa() {
        const { nome, turma, persistidas, estrelas } = albumEstado;

        const medalsVisiveis = MEDALS.filter(m => medalhaVisivelNoModoAtual(m));
        const total = medalsVisiveis.length;
        const coladas = medalsVisiveis.filter(m => persistidas[m.id]).length;
        const pct = total ? Math.round((coladas / total) * 100) : 0;

        document.getElementById("album-capa-nome").textContent = nome || "—";
        document.getElementById("album-capa-turma").textContent = turma || "—";
        document.getElementById("album-capa-prog-num").textContent = `${coladas} / ${total} (${pct}%)`;
        const patente = calcularPatente(estrelas);
        document.getElementById("album-capa-estrelas").innerHTML = `⭐ <strong>${estrelas}</strong> estrela${estrelas === 1 ? "" : "s"}<span class="album-patente-pill p-${patente.id}" title="${escaparHtml(patente.frase)}">${patente.icone} ${escaparHtml(patente.nome)}</span>`;
        const fill = document.getElementById("album-capa-prog-fill");
        if (fill) { fill.style.width = "0%"; requestAnimationFrame(() => { fill.style.width = pct + "%"; }); }
    }

    function renderizarCabecalhoAlbum() {
        const container = document.getElementById("album-header");
        if (!container) return;
        const { nome, turma, persistidas, dados, estrelas, secoesCompletas } = albumEstado;

        const medalsVisiveis = MEDALS.filter(m => medalhaVisivelNoModoAtual(m));
        const total = medalsVisiveis.length;
        const coladas = medalsVisiveis.filter(m => persistidas[m.id]).length;
        const pct = total ? Math.round((coladas / total) * 100) : 0;

        const patente = calcularPatente(estrelas);
        const contagemRar = { comum: 0, incomum: 0, raro: 0, epico: 0, lendario: 0 };
        const totalRar    = { comum: 0, incomum: 0, raro: 0, epico: 0, lendario: 0 };
        medalsVisiveis.forEach(m => { totalRar[m.raridade]++; if (persistidas[m.id]) contagemRar[m.raridade]++; });

        const linhasRar = Object.keys(RARIDADES).map(k => {
            const r = RARIDADES[k];
            const completa = contagemRar[k] === totalRar[k] && totalRar[k] > 0;
            return `<div class="album-raridade-linha ${completa ? "completa" : ""}"><span class="rot">${r.emoji} ${r.nome}${completa ? " ✓" : ""}</span><span class="num">${contagemRar[k]} / ${totalRar[k]}</span></div>`;
        }).join("");

        const badgesConquistados = SECOES.filter(s => secoesCompletas && secoesCompletas[s.id]);
        const badgesRow = badgesConquistados.length > 0
            ? `<div class="album-badges-row"><span class="album-badges-rotulo">🏅 Badges:</span>${badgesConquistados.map(s => `<span class="album-badge-pill" title="Seção ${escaparHtml(s.nome)} completa">${s.recompensaCompleta.badge}</span>`).join("")}</div>`
            : "";

        const prox = encontrarProximaConquista(dados, persistidas);
        let htmlProx;
        if (prox) {
            const m = prox.medalha;
            const p = prox.prog;
            const faltaValor = p.invertido ? (p.atual - p.alvo) : (p.alvo - p.atual);
            const faltaTxt = p.invertido
                ? `Faltam <strong>${formatarValorMeta(faltaValor, p.casa)}${p.unidade}</strong> para alcançar o alvo`
                : `Faltam <strong>${formatarValorMeta(faltaValor, p.casa)} ${p.unidade}</strong>`;
            htmlProx = `<div class="album-proxima"><span class="icone">${m.icone}</span><div class="conteudo"><div class="titulo">🎯 PRÓXIMA CONQUISTA</div><div class="nome">${escaparHtml(m.nome)}</div><div class="falta">${faltaTxt} · ${p.pct.toFixed(0)}%</div><div class="mini-barra"><div class="fill" style="width:${p.pct.toFixed(0)}%"></div></div></div></div>`;
        } else {
            const faltamSemMeta = medalsVisiveis.filter(m => !persistidas[m.id] && !METAS_MEDAL[m.id]).length;
            if (coladas === total) htmlProx = `<div class="album-sem-proxima">🏆 <strong>Álbum completo!</strong> Você desbloqueou todas as medalhas disponíveis no modo atual. Parabéns!</div>`;
            else if (faltamSemMeta > 0) htmlProx = `<div class="album-sem-proxima">🎯 Continue jogando — <strong>${faltamSemMeta}</strong> medalha${faltamSemMeta === 1 ? "" : "s"} ${faltamSemMeta === 1 ? "está" : "estão"} prestes a aparecer!</div>`;
            else htmlProx = `<div class="album-sem-proxima">🎯 Continue jogando para desbloquear mais medalhas!</div>`;
        }
        const temMaestria = (dados && dados.mapaCompleto) ? `<span class="album-mestre-selo" title="Você domina 100% do mapa de tabuadas!">🧠 MESTRE DA TABUADA</span>` : "";
        const certBtn = (dados && dados.mapaCompleto) ? `<button class="album-capa-botao" style="margin-top:16px;background:linear-gradient(135deg,#fbbf24 0%,#b45309 100%);box-shadow:0 5px 0 #7c2d12,0 8px 22px rgba(0,0,0,.35);" onclick="abrirCertificadoNivel('${escaparHtml(nome).replace(/'/g,"\\'")}','${escaparHtml(turma)}','0-10','lendaria')">🎓 Ver meu Certificado Lendário</button>` : "";

        container.innerHTML = `<div class="album-header">
            <div class="album-header-saudacao card-titulo-com-ajuda">
                <span>🏆 ÁLBUM DE CONQUISTAS</span>
                <button type="button"
                        id="btn-como-funciona-album"
                        class="btn-como-funciona-inline"
                        onclick="abrirModalComoFuncionaAlbum()"
                        aria-haspopup="dialog"
                        aria-controls="modal-explicacao-album"
                        aria-label="Como funciona o Álbum"
                        title="Como funciona?">?</button>
            </div>
            <div class="album-header-nome">Olá, ${escaparHtml(nome)}!</div>
            <div class="album-header-turma">Turma ${escaparHtml(turma)} · ⭐ ${estrelas} estrela${estrelas === 1 ? "" : "s"}<span class="album-patente-pill p-${patente.id}" title="${escaparHtml(patente.frase)}">${patente.icone} ${escaparHtml(patente.nome)}</span>${temMaestria}</div>${badgesRow}<div class="album-prog-bloco"><div class="album-prog-rotulo"><span>📖 Progresso geral</span><span class="num">${coladas} / ${total} · ${pct}%</span></div><div class="album-prog-trilha"><div class="album-prog-fill" style="width:${pct}%"></div></div></div><div class="album-raridades">${linhasRar}</div>${htmlProx}${certBtn}</div>`;
    }

    function abrirAlbumCapa() {
        document.getElementById("album-capa-view")?.classList.remove("hidden");
        document.getElementById("album-conteudo-view")?.classList.add("hidden");
        document.getElementById("album-capa-card")?.classList.remove("abrindo");
        renderizarCapa();
        setTimeout(() => document.getElementById("album-btn-abrir")?.focus(), 80);
    }
    
    function abrirAlbumConteudo() {
        const capa = document.getElementById("album-capa-card");
        const capaView = document.getElementById("album-capa-view");
        const conteudoView = document.getElementById("album-conteudo-view");
        if (!capa || !capaView || !conteudoView) return;
        somAbrirAlbum();
        const trocar = () => {
            capaView.classList.add("hidden");
            capa.classList.remove("abrindo");
            conteudoView.classList.remove("hidden");
            renderizarCabecalhoAlbum();
            renderizarBannerPatente();
            renderizarCertificadosAlbum(albumEstado.nome, albumEstado.turma);
            renderizarFiltrosAlbum();
            renderizarCorpoAlbum();
        };
        const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduzido) { trocar(); return; }
        capa.classList.add("abrindo");
        setTimeout(trocar, 400);
    }

async function abrirAlbum(forcarEvento = null) {
        if (!forcarEvento && typeof modoEventoAtual !== "undefined" && modoEventoAtual === "livre") {
            if (typeof abrirSeletorEventoLivre === "function") {
                abrirSeletorEventoLivre("album");
                return;
            }
        }

        if (forcarEvento === "maratona") {
            if (window.abrirAlbumMaratonaModal) window.abrirAlbumMaratonaModal();
            return;
        }

        if (forcarEvento === "olimpiadas") {
            await abrirAlbumOlimpiadas();
            return;
        }

        if (forcarEvento !== "classificatoria") {
            // ⚠️ REDIRECIONAMENTO INTELIGENTE: Se houver Maratona ativa, abre o Álbum da Maratona.
            const eventoMaratonaId = await verificarEventoMaratonaAtivo();
            if (eventoMaratonaId && window.abrirAlbumMaratonaModal) {
                window.abrirAlbumMaratonaModal();
                return;
            }

            // ⚠️ REDIRECIONAMENTO OLÍMPICO: Se o evento ativo for Olimpíadas, abre o Álbum Olímpico de Corridas!
            if (typeof modoEventoAtual !== "undefined" && modoEventoAtual === "olimpiadas") {
                await abrirAlbumOlimpiadas();
                return;
            }
        }

        // Se não houver Maratona nem Olimpíadas, abre o Álbum da Copa normal
        mostrarTela("tela-album");
        const btnVoltarCapa = document.querySelector('#tela-album .album-btn-voltar-capa[onclick*="abrirAlbumCapa"]');
        if (btnVoltarCapa) btnVoltarCapa.style.display = "";
        carregarFiltrosAlbum();
        const capaView = document.getElementById("album-capa-view");
        const conteudoView = document.getElementById("album-conteudo-view");
        const info = document.getElementById("album-capa-info");
        const botao = document.getElementById("album-btn-abrir");
        if (!capaView || !conteudoView) return;
        capaView.classList.remove("hidden");
        conteudoView.classList.add("hidden");
        const nome = obterNomeSalvoAluno();
        const turma = obterTurmaSalvaAluno();
        if (!nome || !turma) {
            capaView.innerHTML = `<div class="album-estado-vazio"><span class="emoji">🎯</span><h3>Você ainda não se identificou</h3><p>Jogue uma partida ou use "🔍 Buscar Aluno" para carregar seu álbum.</p><button class="botao-verde" onclick="mostrarTela('tela-inicial')" style="width:auto;margin:0;">🏠 Voltar ao início</button></div>`;
            return;
        }
        if (botao) botao.disabled = true;
        if (info) info.style.opacity = "0.4";
        albumEstado.pronta = false;
        try {
            const chaveCache = `${normalizarNome(nome)}|${turma}`;
            const agora = Date.now();
            const cacheValido = albumSessaoCache.chave === chaveCache
                             && (agora - albumSessaoCache.ts) < ALBUM_CACHE_MS
                             && albumSessaoCache.resultado;
            const resultado = cacheValido
                ? albumSessaoCache.resultado
                : await sincronizarMedalhas(nome, turma);
            if (!cacheValido) {
                albumSessaoCache = { chave: chaveCache, ts: agora, resultado };
            }
            const { persistidas, novas, dados, novasSecoes, estrelas, secoesCompletas } = resultado;
            const patenteAtual = calcularPatente(estrelas);
            const patenteVistaId = obterPatenteVista();
            let novaPatente = null;
            if (patenteVistaId !== null && patenteVistaId !== patenteAtual.id) {
                const vista = PATENTES.find(p => p.id === patenteVistaId);
                if (vista && patenteAtual.minEstrelas > vista.minEstrelas) novaPatente = patenteAtual;
            }
            salvarPatenteVista(patenteAtual.id);
            albumEstado = { nome, turma, persistidas, dados, estrelas, pronta: true, novasMedalhas: novas || [], novasSecoes: novasSecoes || [], secoesCompletas: secoesCompletas || {}, novaPatente };
            renderizarCapa();

            const modUnicaParaContagem = (typeof modalidadeClassificatoriaUnicaAtiva === "function")
                ? modalidadeClassificatoriaUnicaAtiva()
                : null;
            let totalColadas;
            if (modUnicaParaContagem) {
                totalColadas = Object.keys(persistidas)
                    .filter(id => !MEDALHAS_OCULTAS_MODO_UNICO.has(id))
                    .length;
            } else {
                totalColadas = Object.keys(persistidas).length;
            }
            marcarAlbumVisto(totalColadas);

            if (!cacheValido) {
                if (novas && novas.length > 0) setTimeout(() => somColarFigurinha(), 250);
                if (novasSecoes && novasSecoes.length > 0) setTimeout(() => mostrarPopupSecaoCompleta(novasSecoes, estrelas), 550);
            }
        } catch(e) {
            console.error("Erro ao carregar álbum:", e);
            if (info) info.style.opacity = "1";
            if (botao) botao.disabled = false;
            return;
        }
        if (info) info.style.opacity = "1";
        if (botao) botao.disabled = false;
        if (deveMostrarOnboardingAlbum()) setTimeout(() => mostrarOnboardingAlbum(), 320);
    }

    // Função de renderização e abertura do Álbum Olímpico Exclusivo
    async function abrirAlbumOlimpiadas() {
        mostrarTela("tela-album");
        const capaView = document.getElementById("album-capa-view");
        const conteudoView = document.getElementById("album-conteudo-view");
        if (!capaView || !conteudoView) return;
        
        capaView.classList.add("hidden");
        conteudoView.classList.remove("hidden");

        const btnVoltarCapa = document.querySelector('#tela-album .album-btn-voltar-capa[onclick*="abrirAlbumCapa"]');
        if (btnVoltarCapa) btnVoltarCapa.style.display = "none";
        ["album-patente-banner-container", "album-certificados-container", "album-filtros"].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.innerHTML = "";
        });

        const nome = obterNomeSalvoAluno();
        const turma = obterTurmaSalvaAluno();
        const header = document.getElementById("album-header");
        const conteudo = document.getElementById("album-conteudo");

        if (!nome || !turma) {
            if (header) header.innerHTML = "";
            if (conteudo) conteudo.innerHTML = `<div class="album-estado-vazio"><span class="emoji">🎯</span><h3>Identifique-se primeiro</h3><p>Participe das corridas olímpicas para desbloquear suas conquistas.</p></div>`;
            return;
        }

        if (header) header.innerHTML = `<div class="desempenho-loading">⏳ Sincronizando Álbum Olímpico…</div>`;
        if (conteudo) conteudo.innerHTML = "";

        const { persistidas, dados, estrelas } = await sincronizarMedalhasOlimpicas(nome, turma, true);
        const coladas = Object.keys(persistidas).length;
        const total = MEDALHAS_OLIMPICAS.length;
        const pct = Math.round((coladas / total) * 100);

        if (header) {
            header.innerHTML = `
                <div class="album-header" style="background:linear-gradient(135deg, rgba(34,211,238,0.15) 0%, rgba(15,35,64,0.95) 100%); border-color:var(--neon-cyan);">
                    <div class="album-header-saudacao"><span>🏟️ ÁLBUM OLÍMPICO DE CORRIDAS</span></div>
                    <div class="album-header-nome">${escaparHtml(nome)}</div>
                    <div class="album-header-turma">Turma ${escaparHtml(turma)} · ⭐ ${estrelas} estrelas olímpicas</div>
                    <div class="album-prog-bloco" style="margin-top:12px;">
                        <div class="album-prog-rotulo"><span>📖 Conquistas de Velocidade</span><span class="num">${coladas} / ${total} · ${pct}%</span></div>
                        <div class="album-prog-trilha"><div class="album-prog-fill" style="width:${pct}%"></div></div>
                    </div>
                </div>`;
        }

        if (conteudo) {
            let gridHtml = `<div class="album-grid" style="margin-top:16px;">`;
            MEDALHAS_OLIMPICAS.forEach(m => {
                const colada = !!persistidas[m.id];
                const icone = colada ? m.icone : "🔒";
                const classes = ["album-figurinha", colada ? "colada" : "vazia", `r-${m.raridade}`];
                const selo = colada ? `<span class="album-figurinha-selo">Colada</span>` : "";
                const estrelasBadge = `<span class="album-figurinha-estrelas">⭐ ${m.recompensaEstrelas}</span>`;
                gridHtml += `
                    <article class="${classes.join(" ")}" style="cursor:default;">
                        ${selo}
                        <span class="album-figurinha-icone" aria-hidden="true">${icone}</span>
                        ${estrelasBadge}
                        <div class="album-figurinha-nome">${escaparHtml(m.nome)}</div>
                        <div class="album-figurinha-requisito">${escaparHtml(m.requisito)}</div>
                        <div class="album-figurinha-rodape">${colada ? "✅ Conquistada" : "🎯 Corra para liberar"}</div>
                    </article>`;
            });
            gridHtml += `</div>`;
            conteudo.innerHTML = gridHtml;
        }
    }
    // ▲▲▲ FIM [11.08]

    // ▼▼▼ [11.09] Filtros do álbum ───────────────────────────────────
    function carregarFiltrosAlbum() {
        try {
            const raw = localStorage.getItem(STORAGE_ALBUM_FILTROS);
            if (!raw) { albumFiltros = { ...FILTROS_DEFAULT }; return; }
            const p = JSON.parse(raw);
            albumFiltros = {
                status:   (p.status === "coladas" || p.status === "faltantes") ? p.status : "todas",
                raridade: Object.keys(RARIDADES).includes(p.raridade) ? p.raridade : "todas",
                secao:    SECOES.some(s => s.id === p.secao) ? p.secao : "todas",
                ordem:    (p.ordem === "coladas" || p.ordem === "recentes") ? p.ordem : "padrao"
            };
        } catch(e) { albumFiltros = { ...FILTROS_DEFAULT }; }
    }
    function salvarFiltrosAlbum() { try { localStorage.setItem(STORAGE_ALBUM_FILTROS, JSON.stringify(albumFiltros)); } catch(e) {} }
    function temFiltroAtivo() { return albumFiltros.status !== "todas" || albumFiltros.raridade !== "todas" || albumFiltros.secao !== "todas"; }
    function limparFiltrosAlbum() {
        albumFiltros = { ...FILTROS_DEFAULT };
        salvarFiltrosAlbum();
        renderizarFiltrosAlbum();
        renderizarCorpoAlbum();
        notificar("Filtros limpos", "info", 1800);
    }
    function definirFiltroAlbum(campo, valor) {
        if (!(campo in FILTROS_DEFAULT)) return;
        const padrao = campo === "ordem" ? "padrao" : "todas";
        albumFiltros[campo] = (albumFiltros[campo] === valor) ? padrao : valor;
        salvarFiltrosAlbum();
        renderizarFiltrosAlbum();
        renderizarCorpoAlbum();
    }
    function passaFiltrosAlbum(medalha, persistida) {
        if (albumFiltros.status === "coladas"   && !persistida) return false;
        if (albumFiltros.status === "faltantes" &&  persistida) return false;
        if (albumFiltros.raridade !== "todas" && medalha.raridade !== albumFiltros.raridade) return false;
        if (albumFiltros.secao    !== "todas" && medalha.secao    !== albumFiltros.secao)    return false;
        return true;
    }
    function ordenarMedalhasAlbum(lista, persistidas) {
        const arr = [...lista];
        if (albumFiltros.ordem === "coladas") {
            arr.sort((a, b) => { const pa = persistidas[a.id] ? 0 : 1; const pb = persistidas[b.id] ? 0 : 1; return pa - pb; });
        } else if (albumFiltros.ordem === "recentes") {
            arr.sort((a, b) => {
                const pa = persistidas[a.id], pb = persistidas[b.id];
                if (!pa && !pb) return 0;
                if (!pa) return 1;
                if (!pb) return -1;
                return new Date(pb.data).getTime() - new Date(pa.data).getTime();
            });
        }
        return arr;
    }
    function renderizarFiltrosAlbum() {
        const c = document.getElementById("album-filtros");
        if (!c) return;
        const { persistidas } = albumEstado;
        if (!persistidas) { c.innerHTML = ""; return; }
        const totalGeral   = MEDALS.length;
        const coladasGeral = Object.keys(persistidas).length;
        const faltamGeral  = totalGeral - coladasGeral;
        const rarTotais = {}, rarColados = {};
        Object.keys(RARIDADES).forEach(k => { rarTotais[k] = 0; rarColados[k] = 0; });
        const secTotais = {}, secColados = {};
        SECOES.forEach(s => { secTotais[s.id] = 0; secColados[s.id] = 0; });
        MEDALS.forEach(m => {
            rarTotais[m.raridade] = (rarTotais[m.raridade] || 0) + 1;
            if (persistidas[m.id]) rarColados[m.raridade] = (rarColados[m.raridade] || 0) + 1;
            if (secTotais[m.secao] !== undefined) { secTotais[m.secao]++; if (persistidas[m.id]) secColados[m.secao]++; }
        });
        const statusChips = [
            { id: "todas", label: "🌟 Todas", contador: totalGeral },
            { id: "coladas", label: "✅ Coladas", contador: coladasGeral },
            { id: "faltantes", label: "🔒 Faltam", contador: faltamGeral }
        ].map(s => `<button class="album-chip ${albumFiltros.status === s.id ? "ativa" : ""}" onclick="definirFiltroAlbum('status','${s.id}')" aria-pressed="${albumFiltros.status === s.id}">${s.label}<span class="contador">${s.contador}</span></button>`).join("");
        const raridadeChips = [`<button class="album-chip ${albumFiltros.raridade === "todas" ? "ativa" : ""}" onclick="definirFiltroAlbum('raridade','todas')">Todas</button>`].concat(Object.keys(RARIDADES).map(k => {
            const r = RARIDADES[k];
            const ativa = albumFiltros.raridade === k;
            return `<button class="album-chip album-chip-rar r-${k} ${ativa ? "ativa" : ""}" onclick="definirFiltroAlbum('raridade','${k}')" title="${r.nome}" aria-pressed="${ativa}">${r.emoji}<span class="contador">${rarColados[k]}/${rarTotais[k]}</span></button>`;
        })).join("");
        const secaoChips = [`<button class="album-chip ${albumFiltros.secao === "todas" ? "ativa" : ""}" onclick="definirFiltroAlbum('secao','todas')">Todas</button>`].concat(SECOES.map(s => {
            const ativa = albumFiltros.secao === s.id;
            return `<button class="album-chip ${ativa ? "ativa" : ""}" onclick="definirFiltroAlbum('secao','${s.id}')" title="${escaparHtml(s.nome)}" aria-pressed="${ativa}">${s.icone}<span class="contador">${secColados[s.id]}/${secTotais[s.id]}</span></button>`;
        })).join("");
        const ordemChips = [
            { id: "padrao", label: "📚 Padrão" },
            { id: "coladas", label: "✅ Coladas primeiro" },
            { id: "recentes", label: "🆕 Recentes primeiro" }
        ].map(o => `<button class="album-chip ${albumFiltros.ordem === o.id ? "ativa" : ""}" onclick="definirFiltroAlbum('ordem','${o.id}')" aria-pressed="${albumFiltros.ordem === o.id}">${o.label}</button>`).join("");
        const limparBtn = temFiltroAtivo() ? `<button class="album-chip album-chip-limpar" onclick="limparFiltrosAlbum()">🧹 Limpar filtros</button>` : "";
        c.innerHTML = `<div class="album-filtro-linha"><span class="album-filtro-rotulo">Status</span>${statusChips}</div><div class="album-filtro-linha"><span class="album-filtro-rotulo">Raridade</span>${raridadeChips}</div><div class="album-filtro-linha"><span class="album-filtro-rotulo">Seção</span>${secaoChips}</div><div class="album-filtro-linha"><span class="album-filtro-rotulo">Ordenar</span>${ordemChips}${limparBtn}</div>`;
    }
    // ▲▲▲ FIM [11.09]

    // ▼▼▼ [11.10] Corpo do álbum + figurinhas ────────────────────────
    function renderizarCorpoAlbum() {
        const c = document.getElementById("album-conteudo");
        if (!c) return;
        const { persistidas } = albumEstado;
        if (!persistidas) { c.innerHTML = ""; return; }

        const passa = (m) => {
            if (!medalhaVisivelNoModoAtual(m)) return false;
            return passaFiltrosAlbum(m, persistidas[m.id]);
        };

        const medalsVisiveis = MEDALS.filter(m => medalhaVisivelNoModoAtual(m));
        const totalGeral   = medalsVisiveis.length;
        const coladasGeral = medalsVisiveis.filter(m => persistidas[m.id]).length;

        const secoesVisiveis = SECOES.filter(s => MEDALS.some(m => m.secao === s.id && passa(m)));
        if (secoesVisiveis.length === 0) {
            c.innerHTML = `<div class="album-estado-vazio"><span class="emoji">🔍</span><h3>Nenhuma medalha corresponde aos filtros</h3><p>Ajuste os filtros ou limpe tudo para ver o álbum completo.</p><button class="botao-verde" onclick="limparFiltrosAlbum()" style="width:auto;margin:0;">🧹 Limpar filtros</button></div>`;
            return;
        }
        const medalhasAproximadas = Object.values(persistidas).some(p => p && p.aproximada);
        let html = "";
        if (temFiltroAtivo()) {
            const visiveis = medalsVisiveis.filter(passa).length;
            html += `<div class="album-aviso-filtro">🔎 Mostrando <strong>${visiveis}</strong> de <strong>${totalGeral}</strong> medalhas · <button class="album-link-limpar" onclick="limparFiltrosAlbum()">Limpar filtros</button></div>`;
        }
        html += `<div class="album-secoes">`;
        secoesVisiveis.forEach(secao => {
            const todasSecao = medalsVisiveis.filter(m => m.secao === secao.id);
            const medsFiltradas = ordenarMedalhasAlbum(todasSecao.filter(passa), persistidas);
            if (!medsFiltradas.length) return;
            const coladasSecao = todasSecao.filter(m => persistidas[m.id]).length;
            const totalSecao   = todasSecao.length;
            const pctSecao     = totalSecao ? Math.round((coladasSecao / totalSecao) * 100) : 0;
            const completa     = totalSecao > 0 && coladasSecao === totalSecao;
            const estrelasCheias = "⭐".repeat(coladasSecao);
            const estrelasVazias = "⚪".repeat(totalSecao - coladasSecao);
            html += `<section class="album-secao ${completa ? "completa" : ""}" data-secao="${secao.id}" role="region" aria-label="${escaparHtml(secao.nome)} — ${coladasSecao} de ${totalSecao} medalhas coladas${completa ? " — seção completa" : ""}"><header class="album-secao-header"><div class="album-secao-linha1"><span class="album-secao-icone">${secao.icone}</span><span class="album-secao-nome">${escaparHtml(secao.nome)}</span><span class="album-secao-prog-num">${coladasSecao} / ${totalSecao}</span></div><p class="album-secao-desc">${escaparHtml(secao.descricao)}</p><div class="album-secao-stars" aria-hidden="true">${estrelasCheias}${estrelasVazias}</div><div class="album-secao-barra"><div class="album-secao-barra-fill" data-width="${pctSecao}%" style="width:0%"></div></div>${completa ? `<div class="album-secao-msg-completa">🎉 Seção completa! Você é fera em ${escaparHtml(secao.nome)}!</div>` : ""}</header><div class="album-grid">`;
            medsFiltradas.forEach(m => { html += renderizarFigurinhaAlbum(m, persistidas[m.id]); });
            html += `</div></section>`;
        });
        html += `</div>`;
        html += `<p class="album-nota-rodape">🏅 Você já colou <strong>${coladasGeral}</strong> de <strong>${totalGeral}</strong> medalhas. ${medalhasAproximadas ? "Medalhas marcadas com <strong>*</strong> foram registradas antes do lançamento do Álbum — a data é aproximada." : ""} Cada medalha só é colada uma vez na mesma competição. Toque em qualquer medalha para ver como conseguir.</p>`;
        c.innerHTML = html;
        const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!reduzido) {
            requestAnimationFrame(() => { c.querySelectorAll(".album-secao-barra-fill").forEach(bar => { bar.style.width = bar.dataset.width || "0%"; }); });
        } else {
            c.querySelectorAll(".album-secao-barra-fill").forEach(bar => { bar.style.width = bar.dataset.width || "0%"; });
        }
        if (albumEstado.novasMedalhas && albumEstado.novasMedalhas.length > 0) {
            setTimeout(() => { albumEstado.novasMedalhas = []; }, 900);
        }
    }

    function obterAnimacaoDaMedalha(icone) {
        const mapa = {
            "🏆": "anim-glow", "🏅": "anim-glow", "🎖️": "anim-glow",
            "🥇": "anim-glow", "🥈": "anim-glow", "🥉": "anim-glow",
            "⭐": "anim-glow", "🆕": "anim-glow",
            "⚡": "anim-flash", "🌩️": "anim-flash",
            "🎯": "anim-girar", "🎲": "anim-girar", "🌐": "anim-girar",
            "🌀": "anim-girar", "🗺️": "anim-girar", "🎟️": "anim-girar",
            "🔥": "anim-fogo",
            "💎": "anim-cintilar", "☄️": "anim-cintilar", "🔬": "anim-cintilar",
            "🌱": "anim-bounce", "💪": "anim-bounce",
            "📈": "anim-bounce", "📚": "anim-bounce",
            "👑": "anim-balanco", "🎓": "anim-balanco", "⚔️": "anim-balanco",
            "🕰️": "anim-balanco", "📅": "anim-balanco",
            "🚀": "anim-vibrar", "💨": "anim-vibrar",
            "🏃": "anim-vibrar", "🚶": "anim-vibrar",
            "🛡️": "anim-pulse", "🍀": "anim-pulse",
            "🌅": "anim-pulse", "🧱": "anim-pulse"
        };
        return mapa[icone] || "";
    }

    function renderizarFigurinhaAlbum(medalha, persistida) {
        const colada = !!persistida;
        const rar = RARIDADES[medalha.raridade];
        const ehNova = !!(albumEstado.novasMedalhas && albumEstado.novasMedalhas.includes(medalha.id));
        const classes = ["album-figurinha", colada ? "colada" : "vazia", `r-${medalha.raridade}`];
        if (ehNova) classes.push("recem-colada");

        if (colada) {
            const classeAnim = obterAnimacaoDaMedalha(medalha.icone);
            if (classeAnim) classes.push(classeAnim);
        }

        const icone = colada ? medalha.icone : "❓";
        const nome = medalha.nome;
        const partidasMinimas = medalha.ordem || 1;
        
        // Verifica se está trancada apenas por falta de partidas
        const totalPartidas = albumEstado.dados.totalPartidas || 0;
        const precisaMaisPartidas = !colada && totalPartidas < partidasMinimas;
        
        let textoRequisito = medalha.requisito || medalha.descricao;
        if (precisaMaisPartidas) {
            textoRequisito += ` <span style="color:#fbbf24;font-weight:bold;">(🔒 Requer ${partidasMinimas}ª partida)</span>`;
        }

        let progHTML = "";
        if (!colada) {
            if (precisaMaisPartidas) {
                // Se está travada por falta de partidas, mostra a barra de partidas em vez do requisito normal
                const pctP = Math.min(100, (totalPartidas / partidasMinimas) * 100);
                progHTML = `<div class="album-figurinha-prog"><div class="album-figurinha-prog-trilha"><div class="album-figurinha-prog-fill" style="width:${pctP}%; background:#fbbf24;"></div></div><div class="album-figurinha-prog-lbl"><span class="num-atual" style="color:#fbbf24;">${totalPartidas}</span><span>${partidasMinimas} partidas</span></div><div class="album-figurinha-prog-falta">Jogue mais para liberar</div></div>`;
            } else {
                const prog = calcularProgressoMedalha(medalha, albumEstado.dados);
                if (prog) {
                    const pct = Math.max(0, Math.min(100, prog.pct));
                    const cls = pct >= 90 ? "perto" : pct >= 60 ? "quase" : "";
                    const atualFmt = formatarValorMeta(prog.atual, prog.casa);
                    const alvoFmt = formatarValorMeta(prog.alvo, prog.casa);
                    const faltaValor = prog.invertido ? Math.max(0, prog.atual - prog.alvo) : Math.max(0, prog.alvo - prog.atual);
                    const faltaFmt = formatarValorMeta(faltaValor, prog.casa);
                    const faltaTxt = prog.invertido
                        ? `Falta ${faltaFmt}${prog.unidade} para o alvo`
                        : `Faltam ${faltaFmt} ${prog.unidade}`;
                    progHTML = `<div class="album-figurinha-prog ${cls}"><div class="album-figurinha-prog-trilha"><div class="album-figurinha-prog-fill" style="width:${pct}%"></div></div><div class="album-figurinha-prog-lbl"><span class="num-atual">${atualFmt}</span><span>${alvoFmt} ${prog.unidade}</span></div><div class="album-figurinha-prog-falta">${faltaTxt}</div></div>`;
                }
            }
        }

        const rodape = colada
            ? `✅ Colada em ${formatarDataCurta(persistida.data)}${persistida.aproximada ? " *" : ""}`
            : `👆 Toque para ver como conseguir`;
        const selo = colada ? `<span class="album-figurinha-selo">Colada</span>` : "";
        const rarBadge = `<span class="album-figurinha-rar-badge" title="${rar.nome}" style="color:${rar.cor};">${rar.emoji}</span>`;
        const nEst = medalha.recompensaEstrelas || 0;
        const plural = nEst === 1 ? "estrela" : "estrelas";
        const estrelasBadge = `<span class="album-figurinha-estrelas" title="Vale ${nEst} ${plural}" aria-label="Vale ${nEst} ${plural}">⭐ ${nEst}</span>`;
        const tooltipTitulo = colada
            ? `${medalha.descricao} · Vale ${nEst} ${plural}`
            : `${medalha.nome} — ${textoRequisito} · Vale ${nEst} ${plural}`;
        const ariaLabel = colada
            ? `${medalha.nome}, medalha colada em ${formatarDataCurta(persistida.data)}. ${medalha.descricao} Raridade: ${rar.nome}. Vale ${nEst} ${plural}.`
            : `${medalha.nome}, ainda não conquistada. Como conseguir: ${textoRequisito} Raridade: ${rar.nome}. Vale ${nEst} ${plural}. Toque para ver detalhes.`;

        return `<article class="${classes.join(" ")}" data-medalha="${medalha.id}" title="${escaparHtml(tooltipTitulo)}" role="button" tabindex="0" aria-label="${escaparHtml(ariaLabel)}" onclick="abrirDetalheMedalha('${medalha.id}')">
            ${selo}
            ${rarBadge}
            <span class="album-figurinha-icone" aria-hidden="true">${icone}</span>
            ${estrelasBadge}
            <div class="album-figurinha-nome">${escaparHtml(nome)}</div>
            <div class="album-figurinha-requisito">${textoRequisito}</div>
            ${progHTML}
            <div class="album-figurinha-rodape">${rodape}</div>
        </article>`;
    }
    // ▲▲▲ FIM [11.10]

    // ▼▼▼ [11.11] Modal detalhe da medalha ───────────────────────────
    function abrirDetalheMedalha(id) {
        const m = MEDALS_POR_ID[id];
        if (!m) return;
        const persistida = albumEstado.persistidas?.[id];
        const dados = albumEstado.dados || {};
        const secao = SECOES.find(s => s.id === m.secao);
        const rar = RARIDADES[m.raridade];
        const card = document.getElementById("medalha-modal-card");
        if (card) card.className = "modal-card album-medalha-modal r-" + m.raridade;
        document.getElementById("medalha-modal-icone").textContent = persistida ? m.icone : "❓";
        document.getElementById("medalha-modal-nome").textContent = m.nome;
        document.getElementById("medalha-modal-secao").textContent = secao ? `Seção: ${secao.icone} ${secao.nome}` : "—";
        document.getElementById("medalha-modal-tags").innerHTML =
            `<span class="album-medalha-modal-tag r-${m.raridade}">${rar.emoji} ${rar.nome}</span>` +
            `<span class="album-medalha-modal-tag dourada">⭐ ${m.recompensaEstrelas} ${m.recompensaEstrelas === 1 ? "estrela" : "estrelas"}</span>`;
        document.getElementById("medalha-modal-status").innerHTML = persistida
            ? `<span class="album-medalha-modal-status ok">✅ Conquistada em ${formatarDataCurta(persistida.data)}${persistida.aproximada ? " (aproximada)" : ""}</span>`
            : `<span class="album-medalha-modal-status no">🔒 Ainda não conquistada</span>`;
        document.getElementById("medalha-modal-requisito").textContent = m.requisito || m.descricao;

        const progSecao = document.getElementById("medalha-modal-prog-secao");
        const fill = document.getElementById("medalha-modal-prog-fill");
        if (persistida) {
            progSecao.style.display = "none";
        } else {
            progSecao.style.display = "";
            const prog = calcularProgressoMedalha(m, dados);
            if (prog) {
                const pct = Math.max(0, Math.min(100, prog.pct));
                const cls = pct >= 90 ? "perto" : pct >= 60 ? "quase" : "";
                const atualFmt = formatarValorMeta(prog.atual, prog.casa);
                const alvoFmt = formatarValorMeta(prog.alvo, prog.casa);
                document.getElementById("medalha-modal-prog-txt").innerHTML = `Você tem <strong>${atualFmt}</strong> de ${alvoFmt} ${prog.unidade}`;
                document.getElementById("medalha-modal-prog-num").textContent = `${Math.round(pct)}%`;
                fill.className = "album-medalha-modal-prog-fill " + cls;
                fill.style.width = "0%";
                requestAnimationFrame(() => { requestAnimationFrame(() => { fill.style.width = pct + "%"; }); });
            } else {
                document.getElementById("medalha-modal-prog-txt").textContent = "Progresso não rastreável automaticamente.";
                document.getElementById("medalha-modal-prog-num").textContent = "—";
                fill.className = "album-medalha-modal-prog-fill";
                fill.style.width = "0%";
            }
        }

        document.getElementById("medalha-modal-dica").innerHTML = `<strong>💡 Dica:</strong> ${escaparHtml(m.dica)}`;
        document.getElementById("modal-medalha-detalhe").classList.remove("hidden");
        setTimeout(() => { document.querySelector("#modal-medalha-detalhe .album-medalha-modal-close")?.focus(); }, 80);
    }

    function fecharDetalheMedalha(e) {
        if (e && e.target && e.target.closest(".album-medalha-modal")) return;
        document.getElementById("modal-medalha-detalhe")?.classList.add("hidden");
    }
    // ▲▲▲ FIM [11.11]

    // ▼▼▼ [11.12] Onboarding do Álbum ────────────────────────────────
    const STORAGE_ALBUM_ONBOARDING = "copa_album_onboarding_visto";

    function deveMostrarOnboardingAlbum() {
        try { return localStorage.getItem(STORAGE_ALBUM_ONBOARDING) !== "1"; } catch(e) { return true; }
    }
    function marcarOnboardingAlbumVisto() {
        try { localStorage.setItem(STORAGE_ALBUM_ONBOARDING, "1"); } catch(e) {}
    }
    function mostrarOnboardingAlbum() {
        document.getElementById("modal-album-onboarding")?.classList.remove("hidden");
    }
    function fecharOnboardingAlbum(e) {
        if (e && e.target && e.target.closest(".album-onboarding-modal")) return;
        document.getElementById("modal-album-onboarding")?.classList.add("hidden");
        marcarOnboardingAlbumVisto();
    }
    // ▲▲▲ FIM [11.12]

    // ▼▼▼ [11.13] Modal "Como funciona o Álbum" ──────────────────────
    function construirConteudoComoFuncionaAlbum() {
        return `
            <div class="album-desc-titulo"><span aria-hidden="true">🏅</span> Como funciona o Álbum</div>

            <div class="album-desc-subtitulo">📊 O que é</div>
            <p>O Álbum de Conquistas é onde ficam guardadas <strong>todas as medalhas</strong> que você conquistou na Copa. Diferente do ranking, aqui não competimos — cada medalha é <strong>sua, dentro desta competição</strong>. Uma vez colada, não sai mais até a próxima Copa começar.</p>

            <div class="album-desc-subtitulo">🎯 Como conseguir medalhas</div>
            <p>Toque em qualquer medalha para ver o <strong>requisito exato</strong> e o seu progresso. As conquistas vêm de várias frentes:</p>
            <ul>
                <li><strong>Jogar partidas</strong> — a primeira, 5, 10, 20...</li>
                <li><strong>Precisão</strong> — acertar 20/20, sequências longas de acertos</li>
                <li><strong>Velocidade</strong> — tempos médios cada vez menores</li>
                <li><strong>Dedicação</strong> — jogar em dias diferentes, voltar após uma partida ruim</li>
                <li><strong>Explorar o app</strong> — jogar as 3 modalidades, fazer treinos focados</li>
                <li><strong>Dominar o mapa</strong> — deixar todas as operações verdes</li>
                <li><strong>Rumo à Final</strong> — chegar ao Top 4 da sua turma</li>
                <li><strong>Consistência</strong> — manter média alta em cada modalidade</li>
            </ul>

            <div class="album-desc-subtitulo">🔒 Regra do Desbloqueio Sequencial</div>
            <p>Para manter a emoção e evitar que você ganhe várias medalhas de uma vez só, o Álbum usa uma <strong>fila de desbloqueio</strong>.</p>
            <ul>
                <li>As medalhas de cada seção são liberadas <strong>uma de cada vez</strong>.</li>
                <li>Para desbloquear a <strong>1ª medalha</strong>, você precisa ter jogado pelo menos <strong>1 partida</strong> (e cumprir o requisito).</li>
                <li>Para desbloquear a <strong>2ª medalha</strong>, você precisa ter jogado pelo menos <strong>2 partidas</strong> (e cumprir o requisito).</li>
                <li>A <strong>3ª medalha</strong> exige 3 partidas, e assim por diante.</li>
            </ul>
            <p>Ou seja: mesmo que você bata um recorde de 18.000 pontos na sua 1ª partida, a medalha "Iniciante" (que exige 500 pontos) só será liberada quando você jogar a 2ª partida. O próprio card da medalha vai te avisar quando estiver esperando apenas você jogar mais!</p>

            <div class="album-desc-subtitulo">⭐ Estrelas e Patentes</div>
            <p>Cada medalha vale um número de <strong>estrelas</strong> (quanto mais rara, mais vale). Completar uma <strong>seção inteira</strong> dá bônus extra de estrelas. Suas estrelas definem sua patente:</p>
            <div class="album-desc-patentes">
                <span class="album-desc-patente">🥾 Reserva</span>
                <span class="album-desc-patente">⚽ Titular</span>
                <span class="album-desc-patente">⭐ Destaque</span>
                <span class="album-desc-patente">🌟 Craque</span>
                <span class="album-desc-patente">👑 Ídolo</span>
                <span class="album-desc-patente imortal">🏆 Imortal</span>
            </div>

            <div class="album-desc-subtitulo">💎 Raridades das medalhas</div>
            <div class="album-desc-raridades">
                <span class="album-desc-raridade comum">⚪ Comum</span>
                <span class="album-desc-raridade incomum">🟢 Incomum</span>
                <span class="album-desc-raridade raro">🔵 Raro</span>
                <span class="album-desc-raridade epico">🟣 Épico</span>
                <span class="album-desc-raridade lendario">🟡 Lendário</span>
            </div>

            <div class="album-desc-subtitulo">🎓 Certificados de Maestria</div>
            <p>Separados das medalhas, você pode conquistar <strong>3 certificados em CADA modalidade</strong> (2-5, 6-9 e 1-10):</p>
            <ul>
                <li>🥈 <strong>Prata</strong> — 85% do mapa, 5+ tentativas por operação, 80% de acerto</li>
                <li>🥇 <strong>Ouro</strong> — 95% do mapa, 8+ tentativas, 90% de acerto + velocidade</li>
                <li>💎 <strong>Lendária</strong> — 100% do mapa, 10+ tentativas, 90% de acerto + velocidade</li>
            </ul>
            <p>Os certificados ficam salvos durante toda a competição — mesmo se você parar de jogar, a conquista continua no seu Álbum até a próxima Copa começar.</p>

            <div class="album-desc-subtitulo">🎖️ Medalhas de Consistência</div>
            <p>Seção especial com <strong>5 medalhas</strong> que premiam quem <strong>mantém uma média alta</strong> de pontos. Não basta uma partida excepcional — é preciso constância:</p>
            <ul>
                <li>🏅 <strong>Primeira Média</strong> — média ≥ 8.000 pts em qualquer modalidade</li>
                <li>🎖️ <strong>Consistente</strong> — média ≥ 12.000 pts</li>
                <li>🏆 <strong>Regular</strong> — média ≥ 15.000 pts</li>
                <li>💎 <strong>Elite</strong> — média ≥ 17.000 pts</li>
                <li>👑 <strong>Lenda da Média</strong> — média ≥ 17.000 pts nas 3 modalidades ao mesmo tempo</li>
            </ul>

            <div class="album-desc-subtitulo">📖 Filtros</div>
            <p>No topo do Álbum você pode filtrar as medalhas por:</p>
            <ul>
                <li><strong>Status</strong> — todas, coladas ou faltantes</li>
                <li><strong>Raridade</strong> — comum, incomum, raro, épico ou lendário</li>
                <li><strong>Seção</strong> — Primeiros Passos, Velocidade, Precisão...</li>
                <li><strong>Ordem</strong> — padrão, coladas primeiro ou recentes primeiro</li>
            </ul>

            <div class="album-desc-dica"><strong>💡 Dica:</strong> toque em qualquer medalha (mesmo bloqueada) para ver o requisito exato e uma barra com o seu progresso até conquistá-la.</div>

            <span style="display:inline-block;background:rgba(34,211,238,.12);border:1px solid rgba(34,211,238,.35);border-radius:10px;padding:3px 10px;margin-top:10px;font-size:11.5px;font-weight:800;color:#a5f3fc;letter-spacing:.3px;">🎯 Suas conquistas ficam salvas no seu Álbum durante a competição atual.</span>
        `;
    }

    function abrirModalComoFuncionaAlbum() {
        const modal = document.getElementById("modal-explicacao-album");
        const corpo = document.getElementById("modal-explicacao-album-corpo");
        if (!modal || !corpo) return;
        if (!corpo.innerHTML.trim()) corpo.innerHTML = construirConteudoComoFuncionaAlbum();
        modal.classList.remove("hidden");
        document.body.style.overflow = "hidden";
        setTimeout(() => {
            modal.querySelector(".modal-explicacao-fechar")?.focus();
        }, 30);
    }

    function fecharModalComoFuncionaAlbum() {
        const modal = document.getElementById("modal-explicacao-album");
        if (!modal) return;
        modal.classList.add("hidden");
        document.body.style.overflow = "";
    }

    if (!window._modalExplicacaoAlbumEscInstalado) {
        window._modalExplicacaoAlbumEscInstalado = true;
        document.addEventListener("keydown", function (e) {
            if (e.key !== "Escape") return;
            const modal = document.getElementById("modal-explicacao-album");
            if (modal && !modal.classList.contains("hidden")) {
                fecharModalComoFuncionaAlbum();
            }
        });
    }
    // ▲▲▲ FIM [11.13]

// ▼▼▼ [15.01] Marcos + helpers ─────────────────────────────────────
    // v10.13.14 · Força a meta a usar a modalidade ativa se o Modo Único estiver ligado.
    const MARCOS_PONTOS = [
        { pts: 3000,  nome: "Aprendiz",   icone: "🎓" },
        { pts: 6000,  nome: "Praticante", icone: "📘" },
        { pts: 9000,  nome: "Estudioso",  icone: "📚" },
        { pts: 12000, nome: "Avançado",   icone: "🎯" },
        { pts: 14000, nome: "Fera",       icone: "🔥" },
        { pts: 15500, nome: "Elite",      icone: "⭐" },
        { pts: 16500, nome: "Imbatível",  icone: "💪" },
        { pts: 18000, nome: "Mestre",     icone: "👑" }
    ];
    function chaveMetaEstado(nome, turma, mod) { return `${STORAGE_META_PREFIXO}${chaveVinculo(nome, turma)}_${mod}`; }
    function obterEstadoMeta(nome, turma, mod) {
        try { const raw = localStorage.getItem(chaveMetaEstado(nome, turma, mod)); return raw ? JSON.parse(raw) : {}; }
        catch(e) { return {}; }
    }
    function salvarEstadoMeta(nome, turma, mod, estado) {
        try { localStorage.setItem(chaveMetaEstado(nome, turma, mod), JSON.stringify(estado)); } catch(e) {}
    }
    function calcularPctProgressoMeta(atual, alvo) { if (!alvo || alvo <= 0) return 0; return Math.max(0, Math.min(100, (atual / alvo) * 100)); }
    function classeProgressoMeta(pct) {
        if (pct >= 100) return "meta-p-100";
        if (pct >= 67)  return "meta-p-66";
        if (pct >= 34)  return "meta-p-33";
        return "meta-p-0";
    }
    function motivacaoPorPct(pct) {
        if (pct >= 100) return "🎉 Meta conquistada! Estabeleça uma nova!";
        if (pct >= 67)  return "💪 Você está muito perto! Jogue mais uma vez!";
        if (pct >= 34)  return "🔥 Você está no caminho certo!";
        return "💪 Continue firme! Cada partida é uma chance!";
    }
    function formatarPtsMeta(n) { return Math.round(n).toLocaleString("pt-BR"); }
    function obterModalidadeMetaAtual() {
        // ⚠️ v10.13.14 — Prioriza a modalidade do Modo Classificatória Única
        const modUnica = (typeof modalidadeClassificatoriaUnicaAtiva === "function")
            ? modalidadeClassificatoriaUnicaAtiva() : null;
        if (modUnica) return modUnica;
        
        const sel = document.getElementById("modalidade-tabuada");
        return sel && sel.value ? sel.value : "0-10";
    }
    // ▲▲▲ FIM [15.01]

    // ▼▼▼ [15.02] Cálculo da meta pessoal ──────────────────────────────
    async function calcularMetaPessoal(nome, turma, mod) {
        const partidas = await obterHistoricoAluno(nome, turma, mod);
        const ranking = await obterRankingPorPontos(mod, turma);
        const totalPartidas = partidas.length;
        const melhorPontuacao = totalPartidas ? Math.max(...partidas.map(p => Number(p.pontos) || 0)) : 0;
        const idx = ranking.findIndex(r => normalizarNome(r.nome) === normalizarNome(nome) && r.turma === turma);
        const posicao = idx === -1 ? null : idx + 1;
        const estado = obterEstadoMeta(nome, turma, mod);
        const posicaoAnterior = estado.ultimaPosicao || null;
        if (totalPartidas === 0) {
            return { tipo: "primeira_partida", icone: "🎯", mensagem: "🎯 Jogue sua primeira partida para começar!", valorAtual: 0, valorMeta: 0, mostrarComparacao: false, progressoPct: 0, motivacao: "💪 Cada jornada tem um começo!", conquistada: false };
        }
        if (posicao === 1) {
            return { tipo: "lider", icone: "👑", mensagem: "👑 Você é o líder da turma! Defenda sua posição!", valorAtual: melhorPontuacao, valorMeta: melhorPontuacao, mostrarComparacao: false, progressoPct: 100, motivacao: "🎯 Mantenha o ritmo — cada partida conta!", conquistada: false };
        }
        if (melhorPontuacao >= 18000) {
            return { tipo: "mestre", icone: "🌟", mensagem: "🌟 Você é MESTRE! 18.000+ pontos alcançados!", valorAtual: melhorPontuacao, valorMeta: 18000, mostrarComparacao: true, progressoPct: 100, motivacao: "🎉 Meta máxima conquistada! Agora é manter o título!", conquistada: true };
        }
        if (posicaoAnterior && posicao && posicao > posicaoAnterior + 1) {
            const caiu = posicao - posicaoAnterior;
            const proximo = ranking[posicao - 2];
            const alvoValor = proximo ? proximo.pontos + 1 : melhorPontuacao + 100;
            const falta = Math.max(0, alvoValor - melhorPontuacao);
            return { tipo: "recuperar", icone: "📈", mensagem: `📈 Você caiu ${caiu} ${caiu === 1 ? "posição" : "posições"}. Recupere!`, valorAtual: melhorPontuacao, valorMeta: alvoValor, mostrarComparacao: true, progressoPct: calcularPctProgressoMeta(melhorPontuacao, alvoValor), motivacao: `🎯 Faltam ${formatarPtsMeta(falta)} pts para recuperar`, conquistada: false };
        }
        if (posicao && posicao <= 4) {
            const proximo = ranking[posicao - 2];
            const alvoValor = proximo ? proximo.pontos + 1 : melhorPontuacao + 100;
            return { tipo: "classificado", icone: "🎟️", mensagem: `🎟️ Você está CLASSIFICADO! ${posicao}º lugar — não escorregue!`, valorAtual: melhorPontuacao, valorMeta: alvoValor, mostrarComparacao: true, progressoPct: calcularPctProgressoMeta(melhorPontuacao, alvoValor), motivacao: posicao === 1 ? "👑 Você é o líder!" : `🎯 Suba mais ${posicao - 1} ${posicao - 1 === 1 ? "posição" : "posições"} para o 1º lugar`, conquistada: false };
        }
        if (posicao && posicao <= 6) {
            const q4 = ranking[3];
            const alvoValor = q4 ? q4.pontos + 1 : melhorPontuacao + 50;
            const falta = Math.max(0, alvoValor - melhorPontuacao);
            return { tipo: "quase_top4", icone: "💪", mensagem: `💪 Faltam ${formatarPtsMeta(falta)} pts para voltar ao Top 4!`, valorAtual: melhorPontuacao, valorMeta: alvoValor, mostrarComparacao: true, progressoPct: calcularPctProgressoMeta(melhorPontuacao, alvoValor), motivacao: "🔥 Você está na zona de reserva — quase lá!", conquistada: false };
        }
        if (posicao && posicao > 6) {
            const q6 = ranking[5];
            const alvoValor = q6 ? q6.pontos + 1 : melhorPontuacao + 100;
            const falta = Math.max(0, alvoValor - melhorPontuacao);
            return { tipo: "top6", icone: "🎯", mensagem: `🎯 Faltam ${formatarPtsMeta(falta)} pts para entrar no Top 6!`, valorAtual: melhorPontuacao, valorMeta: alvoValor, mostrarComparacao: true, progressoPct: calcularPctProgressoMeta(melhorPontuacao, alvoValor), motivacao: "💪 Cada partida te aproxima da classificação!", conquistada: false };
        }
        for (const marco of MARCOS_PONTOS) {
            if (melhorPontuacao < marco.pts) {
                const pct = calcularPctProgressoMeta(melhorPontuacao, marco.pts);
                return { tipo: "marco_pontos", icone: marco.icone, mensagem: `${marco.icone} Alcance ${formatarPtsMeta(marco.pts)} pontos (${marco.nome})!`, valorAtual: melhorPontuacao, valorMeta: marco.pts, mostrarComparacao: true, progressoPct: pct, motivacao: motivacaoPorPct(pct), conquistada: false };
            }
        }
        const meta = Math.round(melhorPontuacao * 1.03) + 50;
        return { tipo: "recorde_pessoal", icone: "🏆", mensagem: `🏆 Bata seu recorde de ${formatarPtsMeta(melhorPontuacao)} pontos!`, valorAtual: melhorPontuacao, valorMeta: meta, mostrarComparacao: true, progressoPct: 97, motivacao: "💪 Você está muito perto! Jogue mais uma vez!", conquistada: false };
    }
    async function verificarCelebracaoMeta(nome, turma, mod, meta) {
        const estado = obterEstadoMeta(nome, turma, mod);
        const chaveMetaAtual = `${meta.tipo}|${meta.valorMeta}`;
        const jaCelebrou = estado.metaCelebrada === chaveMetaAtual;
        if (meta.conquistada && !jaCelebrou) {
            setTimeout(() => { if (somAtivo) somNovoRecorde(); dispararConfetes(); }, 500);
            estado.metaCelebrada = chaveMetaAtual;
        }
        try {
            const ranking = await obterRankingPorPontos(mod, turma);
            const idx = ranking.findIndex(r => normalizarNome(r.nome) === normalizarNome(nome) && r.turma === turma);
            const posicaoAtual = idx === -1 ? null : idx + 1;
            if (posicaoAtual !== null) estado.ultimaPosicao = posicaoAtual;
        } catch(e) {}
        salvarEstadoMeta(nome, turma, mod, estado);
    }
    // ▲▲▲ FIM [15.02]

    // ▼▼▼ [15.03] Renderização da meta pessoal ─────────────────────────
    async function renderizarMetaPessoal() {
        const container = document.getElementById("meta-pessoal-container");
        if (!container) return;
        const nome = obterNomeSalvoAluno();
        const turma = obterTurmaSalvaAluno();
        const mod = obterModalidadeMetaAtual();
        if (!nome || !turma) {
            container.innerHTML = `<div class="meta-compacta"><div class="meta-compacta-topo"><span class="meta-compacta-titulo">🎯 Sua próxima meta</span></div><div class="meta-compacta-mensagem">🎯 Jogue sua primeira partida para começar!</div></div>`;
            return;
        }
        let meta;
        try { meta = await calcularMetaPessoal(nome, turma, mod); }
        catch(e) { console.warn("Falha ao calcular meta pessoal:", e); container.innerHTML = ""; return; }

        const pct = Math.max(0, Math.min(100, meta.progressoPct || 0));
        const classes = ["meta-compacta"];
        if (meta.conquistada) classes.push("conquistada");

        let html = `<div class="${classes.join(" ")}">`;
        html += `<div class="meta-compacta-topo">`;
        html += `<span class="meta-compacta-titulo">🎯 Sua próxima meta</span>`;
        if (meta.conquistada) html += `<span class="meta-compacta-selo">🎉 Conquistada!</span>`;
        html += `</div>`;
        html += `<div class="meta-compacta-mensagem">${escaparHtml(meta.mensagem)}</div>`;
        if (meta.mostrarComparacao) {
            html += `<div class="meta-compacta-barra">`;
            html += `<span>${formatarPtsMeta(meta.valorAtual)} pts</span>`;
            html += `<div class="meta-compacta-trilha"><div class="meta-compacta-fill" data-width="${pct}%" style="width:0%"></div></div>`;
            html += `<span class="meta-compacta-pct">${Math.round(pct)}%</span>`;
            html += `</div>`;
        }
        html += `</div>`;
        container.innerHTML = html;

        requestAnimationFrame(() => {
            const fill = container.querySelector(".meta-compacta-fill");
            if (fill) { requestAnimationFrame(() => { fill.style.width = fill.dataset.width || "0%"; }); }
        });

        await verificarCelebracaoMeta(nome, turma, mod, meta);
    }
    // ▲▲▲ FIM [15.03]

    // ▼▼▼ [15.04] Card "Treino Inteligente" na Home ───────────────────
    // v10.5.7 · A função renderizarTreinoInteligenteHome() continua no
    // arquivo por compatibilidade, mas o card saiu da Home. O
    // iniciarTreinoInteligenteDaHome() agora aceita mod opcional.

    async function renderizarTreinoInteligenteHome() {
        const c = document.getElementById("home-treino-inteligente-conteudo");
        if (!c) return;
        const nome = obterNomeSalvoAluno();
        const turma = obterTurmaSalvaAluno();
        const mod = obterModalidadeMetaAtual();
        if (!nome || !turma) {
            c.innerHTML = `<div class="home-empty-msg">Jogue uma partida para liberar o treino personalizado.</div>`;
            return;
        }
        try {
            const cont = await contarPendentesTreino(nome, turma, mod);
            if (cont.pendentes === 0) {
                c.innerHTML = `<div class="home-empty-msg">🎉 Você já domina todas as ${cont.total} operações desta modalidade!<br>Jogue uma partida oficial para manter o ritmo.</div>`;
                return;
            }
            const pctDominio = Math.round((cont.verde / cont.total) * 100);
            c.innerHTML = `
                <div class="home-status-etapa" style="gap:6px;">
                    <div style="font-size:13px;line-height:1.5;color:var(--text-secondary);">
                        <strong style="color:var(--neon-cyan);">${cont.pendentes}</strong> operações para reforçar em <strong>${MODALIDADES[mod].nome}</strong>.
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;font-size:11px;font-weight:700;margin-top:4px;">
                        ${cont.cinza ? `<span style="background:rgba(148,163,184,.15);color:#cbd5e1;padding:3px 8px;border-radius:10px;">⚪ ${cont.cinza} não praticadas</span>` : ""}
                        ${cont.vermelho ? `<span style="background:rgba(239,68,68,.15);color:#fca5a5;padding:3px 8px;border-radius:10px;">🔴 ${cont.vermelho} atenção</span>` : ""}
                        ${cont.amarelo ? `<span style="background:rgba(250,204,21,.15);color:#fde68a;padding:3px 8px;border-radius:10px;">🟡 ${cont.amarelo} em dev.</span>` : ""}
                        ${cont.azul ? `<span style="background:rgba(56,189,248,.18);color:#7dd3fc;padding:3px 8px;border-radius:10px;">🔵 ${cont.azul} quase</span>` : ""}
                    </div>
                    <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-muted);margin-top:6px;">
                        <span>Domínio: ${cont.verde}/${cont.total}</span>
                        <span>${pctDominio}%</span>
                    </div>
                    <div style="height:6px;background:rgba(0,0,0,.35);border-radius:4px;overflow:hidden;">
                        <div style="height:100%;border-radius:4px;background:linear-gradient(90deg,#10b981,#22d3ee);width:${pctDominio}%;transition:width .8s ease;"></div>
                    </div>
                </div>
                <button class="btn-treino-inteligente" onclick="iniciarTreinoInteligenteDaHome()">
                    🎯 Praticar agora <span class="badge">~3 min</span>
                </button>
                <p style="font-size:12px;color:var(--text-muted);text-align:center;margin:6px 0 0;line-height:1.45;">
                    Sessão curta com as operações que mais precisam de reforço.
                </p>
                <button class="btn-como-treinar" onclick="abrirGuiaTreino()">
                    📚 Como funciona o treino?
                </button>
            `;
        } catch(e) {
            console.warn("Falha ao renderizar treino inteligente:", e);
            c.innerHTML = `<div class="home-empty-msg">Não foi possível carregar agora.</div>`;
        }
    }

    // Aceita mod opcional. Se não vier, cai no comportamento antigo.
    async function iniciarTreinoInteligenteDaHome(mod) {
        const nome = obterNomeSalvoAluno();
        const turma = obterTurmaSalvaAluno();
        const modalidade = (mod && MODALIDADES[mod]) ? mod : obterModalidadeMetaAtual();
        if (!nome || !turma) { notificar("Você precisa se identificar.", "aviso"); return; }
        alunoAtual = nome; turmaAtual = turma; modalidadeAtual = modalidade;
        treinoAnonimo = false;
        await carregarFocoTreino(nome, turma, modalidade);
        await iniciarTreinoInteligente();
    }
    // ▲▲▲ FIM [15.04]

// ▼▼▼ [16.01] Helpers de formatação do histórico ───────────────────
    function formatarDataHoraHistorico(dataISO) {
        if (!dataISO) return { data: "--", hora: "" };
        const d = new Date(dataISO);
        if (isNaN(d.getTime())) return { data: "--", hora: "" };
        const agora = new Date();
        const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
        const alvo = new Date(d.getFullYear(), d.getMonth(), d.getDate());
        const diffDias = Math.round((hoje - alvo) / (1000 * 60 * 60 * 24));
        const hora = `${String(d.getHours()).padStart(2, "0")}h${String(d.getMinutes()).padStart(2, "0")}`;
        if (diffDias === 0) return { data: "hoje", hora };
        if (diffDias === 1) return { data: "ontem", hora };
        const dd = String(d.getDate()).padStart(2, "0");
        const mm = String(d.getMonth() + 1).padStart(2, "0");
        if (d.getFullYear() === agora.getFullYear()) return { data: `${dd}/${mm}`, hora };
        return { data: `${dd}/${mm}/${String(d.getFullYear()).slice(-2)}`, hora };
    }
    function abreviarModalidade(mod) {
        if (mod === "2-5")  return "2-5";
        if (mod === "6-9")  return "6-9";
        if (mod === "0-10") return "1-10";
        return mod || "—";
    }
    function skeletonStatsCards(qtd = 7) { return Array.from({ length: qtd }, () => `<div class="desempenho-skeleton-card"></div>`).join(""); }
    function skeletonTexto(linhas = 3) {
        const classes = ["media", "longa", "curta", "media", "longa"];
        return `<div class="desempenho-skeleton">${Array.from({ length: linhas }, (_, i) => `<div class="desempenho-skeleton-linha ${classes[i % classes.length]}"></div>`).join("")}</div>`;
    }
    // ▲▲▲ FIM [16.01]

    // ▼▼▼ [16.02] Estatísticas + destaque ─────────────────────────────
    function renderizarEstatisticasDesempenho() {
        const container = document.getElementById("desempenho-stats");
        if (!container) return;
        const modal = desempenhoModalidadeAtual;
        const partidas = (modal === "todas") ? desempenhoPartidasCache : desempenhoPartidasCache.filter(p => p.modalidade === modal);
        desempenhoPartidasFiltradas = partidas;
        if (!partidas.length) {
            const nomeModal = modal === "todas" ? "" : `em <strong>${MODALIDADES[modal]?.nome || modal}</strong>`;
            container.innerHTML = `<div class="desempenho-empty-msg">Você ainda não jogou nenhuma partida ${nomeModal}.<br>Escolha a modalidade e comece a jogar para ver suas estatísticas aqui.</div>`;
            return;
        }
        const n = partidas.length;
        const pontos = partidas.map(p => Number(p.pontos) || 0);
        const melhor = Math.max(...pontos);
        const media = pontos.reduce((a, b) => a + b, 0) / n;
        const totalAcertos = partidas.reduce((s, p) => s + (Number(p.acertos) || 0), 0);
        const totalErros = partidas.reduce((s, p) => s + (Number(p.erros) || 0), 0);
        const totalPerguntas = totalAcertos + totalErros;
        const precisao = totalPerguntas ? (totalAcertos / totalPerguntas) * 100 : 0;
        const tempos = partidas.map(p => Number(p.tempoMedio)).filter(t => Number.isFinite(t) && t > 0);
        const velocidade = tempos.length ? tempos.reduce((a, b) => a + b, 0) / tempos.length : 0;
        const cards = [
            { icone: "🏆", valor: melhor.toLocaleString("pt-BR"), rotulo: "Melhor pontuação", classe: "destaque" },
            { icone: "📊", valor: Math.round(media).toLocaleString("pt-BR"), rotulo: "Média geral" },
            { icone: "🎯", valor: `${precisao.toFixed(0)}%`, rotulo: "Precisão média" },
            { icone: "⚡", valor: velocidade ? `${velocidade.toFixed(2)}s` : "—", rotulo: "Tempo médio dos acertos" },
            { icone: "🎮", valor: n.toLocaleString("pt-BR"), rotulo: n === 1 ? "Partida jogada" : "Partidas jogadas" },
            { icone: "✅", valor: totalAcertos.toLocaleString("pt-BR"), rotulo: "Total de acertos" },
            { icone: "❌", valor: totalErros.toLocaleString("pt-BR"), rotulo: "Total de erros" }
        ];
        container.innerHTML = cards.map(c => `<div class="desempenho-card ${c.classe || ""}"><span class="desempenho-icone">${c.icone}</span><span class="desempenho-valor">${c.valor}</span><span class="desempenho-rotulo">${c.rotulo}</span></div>`).join("");
    }
function calcularMeuDestaque(nome, turma, partidas) {
        if (!partidas || partidas.length < 2) return null;
        const ordenadas = [...partidas].sort((a, b) => new Date(a.data || 0) - new Date(b.data || 0));
        const primeiras = ordenadas.slice(0, Math.min(3, ordenadas.length));
        const ultimas = ordenadas.slice(-Math.min(3, ordenadas.length));
        const mediaIni = primeiras.reduce((s, p) => s + (Number(p.pontos) || 0), 0) / primeiras.length;
        const mediaFim = ultimas.reduce((s, p) => s + (Number(p.pontos) || 0), 0) / ultimas.length;
        const totalAcertos = partidas.reduce((s, p) => s + (Number(p.acertos) || 0), 0);
        const totalErros = partidas.reduce((s, p) => s + (Number(p.erros) || 0), 0);
        const totalPerguntas = totalAcertos + totalErros;
        const precisao = totalPerguntas ? (totalAcertos / totalPerguntas) * 100 : 0;
        const evolucaoPct = mediaIni > 0 
            ? Math.round(((mediaFim - mediaIni) / mediaIni) * 100) 
            : (mediaFim > 0 ? 100 : 0);
        return { mediaIni: Math.round(mediaIni), mediaFim: Math.round(mediaFim), evolucaoPct, totalPartidas: partidas.length, precisao, totalAcertos, totalErros };
    }
    function renderizarMeuDestaque() {
        const container = document.getElementById("desempenho-destaque");
        if (!container) return;
        const nome = obterNomeSalvoAluno();
        const turma = obterTurmaSalvaAluno();
        if (!nome || !turma || !desempenhoPartidasCache || desempenhoPartidasCache.length === 0) {
            container.innerHTML = `<div class="desempenho-destaque-titulo"><span class="em">🏅</span> Seu destaque</div><div class="desempenho-destaque-vazio">🎯 Jogue pelo menos <strong>2 partidas</strong> para ver seu destaque aqui.<br>Cada partida conta — vamos lá!</div>`;
            return;
        }
        const d = calcularMeuDestaque(nome, turma, desempenhoPartidasCache);
        if (!d) {
            container.innerHTML = `<div class="desempenho-destaque-titulo"><span class="em">🏅</span> Seu destaque</div><div class="desempenho-destaque-vazio">🎯 Jogue pelo menos <strong>2 partidas</strong> para ver seu destaque aqui.</div>`;
            return;
        }
        const evolucaoPctArred = Math.round(d.evolucaoPct);
        const ehPositiva = evolucaoPctArred > 0;
        const ehNegativa = evolucaoPctArred < 0;
        const badgeCls = ehPositiva ? "subiu" : (ehNegativa ? "caiu" : "igual");
        const badgeTxt = ehPositiva ? `▲ +${evolucaoPctArred}%` : (ehNegativa ? `▼ ${evolucaoPctArred}%` : "▬ 0%");
        let fraseEvolucao;
        if (ehPositiva) {
            if (evolucaoPctArred >= 50) fraseEvolucao = `🚀 Que salto! Você está <strong>${evolucaoPctArred}%</strong> melhor que no início.`;
            else if (evolucaoPctArred >= 20) fraseEvolucao = `📈 <strong>${evolucaoPctArred}%</strong> de evolução — continue assim!`;
            else fraseEvolucao = `✨ Você melhorou <strong>${evolucaoPctArred}%</strong> desde o início.`;
        } else if (ehNegativa) {
            fraseEvolucao = `💪 Foco! Sua média caiu <strong>${Math.abs(evolucaoPctArred)}%</strong>. Recupere com treino.`;
        } else {
            fraseEvolucao = `🎯 Sua pontuação está estável desde o início.`;
        }
        let fraseVolume;
        if (d.totalPartidas >= 20) fraseVolume = `🏆 Impressionante! <strong>${d.totalPartidas} partidas</strong> desde o início.`;
        else if (d.totalPartidas >= 10) fraseVolume = `💪 <strong>${d.totalPartidas} partidas</strong> — dedicação de campeão.`;
        else if (d.totalPartidas >= 5) fraseVolume = `🔥 <strong>${d.totalPartidas} partidas</strong> — o ritmo está bom!`;
        else fraseVolume = `🌱 <strong>${d.totalPartidas} partidas</strong> — continue jogando!`;
        let frasePrecisao;
        if (d.precisao >= 90) frasePrecisao = `🎯 <strong>${d.precisao.toFixed(0)}%</strong> de acertos — precisão de mestre!`;
        else if (d.precisao >= 75) frasePrecisao = `✅ <strong>${d.precisao.toFixed(0)}%</strong> de acertos — muito bom!`;
        else if (d.precisao >= 60) frasePrecisao = `📊 <strong>${d.precisao.toFixed(0)}%</strong> de acertos — sólido.`;
        else frasePrecisao = `💡 <strong>${d.precisao.toFixed(0)}%</strong> de acertos — o treino vai elevar!`;
        container.innerHTML = `<div class="desempenho-destaque-titulo"><span class="em">🏅</span> Seu destaque</div><div class="desempenho-destaque-grid"><div class="desempenho-destaque-card evolucao"><span class="desempenho-destaque-icone">🚀</span><div class="desempenho-destaque-valor">${ehPositiva ? "+" : ""}${evolucaoPctArred}<span class="pequeno">%</span><span class="desempenho-destaque-badge ${badgeCls}">${badgeTxt}</span></div><span class="desempenho-destaque-rotulo">Evolução de pontuação</span><p class="desempenho-destaque-frase">${fraseEvolucao}</p></div><div class="desempenho-destaque-card volume"><span class="desempenho-destaque-icone">🎮</span><div class="desempenho-destaque-valor">${d.totalPartidas}<span class="pequeno">partidas</span></div><span class="desempenho-destaque-rotulo">Volume jogado</span><p class="desempenho-destaque-frase">${fraseVolume}</p></div><div class="desempenho-destaque-card precisao"><span class="desempenho-destaque-icone">🎯</span><div class="desempenho-destaque-valor">${d.precisao.toFixed(0)}<span class="pequeno">%</span></div><span class="desempenho-destaque-rotulo">Precisão geral</span><p class="desempenho-destaque-frase">${frasePrecisao}</p></div></div>`;
    }
    // ▲▲▲ FIM [16.02]

    // ▼▼▼ [16.03] Gráfico de evolução ────────────────────────────────
    function formatarNumeroEixo(v, yMax) {
        if (v === 0) return "0";
        if (yMax <= 5000) return Math.round(v).toLocaleString("pt-BR");
        return (v / 1000).toFixed((v % 1000 === 0) ? 0 : 1).replace(".", ",") + "k";
    }
    function renderizarGraficoDesempenho() {
        var container = document.getElementById("desempenho-chart");
        var tooltip = document.getElementById("desempenho-tooltip");
        if (!container) return;
        if (tooltip) tooltip.classList.remove("visivel");
        var ordenadas = desempenhoPartidasFiltradas.slice().sort((a, b) => new Date(a.data || 0) - new Date(b.data || 0));
        var MAX_PONTOS = 25;
        var partidasVisiveis = ordenadas.length > MAX_PONTOS ? ordenadas.slice(-MAX_PONTOS) : ordenadas;
        desempenhoPartidasGrafico = partidasVisiveis;
        var n = partidasVisiveis.length;
        if (n === 0) { container.innerHTML = '<div class="desempenho-empty-msg">Nenhuma partida nesta modalidade ainda.</div>'; return; }
        if (n === 1) { container.innerHTML = '<div class="desempenho-empty-msg">Você tem apenas <strong>1 partida</strong> registrada. Jogue mais para desenhar sua linha de evolução!</div>'; return; }

        var VBW = 360, VBH = 280;
        var padL = 42, padR = 14, padT = 26, padB = 38;
        var cW = VBW - padL - padR, cH = VBH - padT - padB;
        var valores = partidasVisiveis.map(p => Number(p.pontos) || 0);
        var maxScore = Math.max(...valores);
        var yMax = Math.max(1000, Math.ceil((maxScore * 1.12) / 500) * 500);
        function xFor(i) { return padL + (i / (n - 1)) * cW; }
        function yFor(v) { return padT + cH - (v / yMax) * cH; }
        var coords = valores.map((v, i) => ({ x: xFor(i), y: yFor(v), valor: v, idx: i }));
        var media = valores.reduce((a, b) => a + b, 0) / n;
        var yMedia = Math.max(padT + 2, Math.min(padT + cH - 2, yFor(media)));
        var idxRecorde = valores.indexOf(maxScore);

        var NS = "http://www.w3.org/2000/svg";
        container.innerHTML = "";
        var svg = document.createElementNS(NS, "svg");
        svg.setAttribute("viewBox", `0 0 ${VBW} ${VBH}`);
        svg.setAttribute("class", "desempenho-svg");
        svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
        svg.setAttribute("role", "img");
        svg.setAttribute("aria-label", "Grafico de evolucao da pontuacao");

        var defs = document.createElementNS(NS, "defs");
        var gradArea = document.createElementNS(NS, "linearGradient");
        gradArea.setAttribute("id", "gradArea");
        gradArea.setAttribute("x1", "0"); gradArea.setAttribute("y1", "0");
        gradArea.setAttribute("x2", "0"); gradArea.setAttribute("y2", "1");
        [["0%", "0.25"], ["100%", "0"]].forEach(([o, op]) => {
            const st = document.createElementNS(NS, "stop");
            st.setAttribute("offset", o); st.setAttribute("stop-color", "#0ea5e9"); st.setAttribute("stop-opacity", op);
            gradArea.appendChild(st);
        });
        var gradLine = document.createElementNS(NS, "linearGradient");
        gradLine.setAttribute("id", "gradLine");
        gradLine.setAttribute("x1", "0"); gradLine.setAttribute("y1", "0");
        gradLine.setAttribute("x2", "1"); gradLine.setAttribute("y2", "0");
        [["0%", "#0284c7"], ["100%", "#0ea5e9"]].forEach(([o, c]) => {
            const st = document.createElementNS(NS, "stop");
            st.setAttribute("offset", o); st.setAttribute("stop-color", c);
            gradLine.appendChild(st);
        });
        defs.appendChild(gradArea); defs.appendChild(gradLine);
        svg.appendChild(defs);

        for (let ti = 0; ti <= 4; ti++) {
            const yTick = padT + (cH * ti / 4);
            const valTick = yMax * (1 - ti / 4);
            const lineGrid = document.createElementNS(NS, "line");
            lineGrid.setAttribute("x1", padL); lineGrid.setAttribute("y1", yTick.toFixed(1));
            lineGrid.setAttribute("x2", padL + cW); lineGrid.setAttribute("y2", yTick.toFixed(1));
            lineGrid.setAttribute("stroke", "rgba(148,163,184,0.18)");
            lineGrid.setAttribute("stroke-width", "1");
            svg.appendChild(lineGrid);
            const textY = document.createElementNS(NS, "text");
            textY.setAttribute("x", padL - 6); textY.setAttribute("y", (yTick + 3.5).toFixed(1));
            textY.setAttribute("text-anchor", "end"); textY.setAttribute("class", "desempenho-axis-label");
            textY.textContent = formatarNumeroEixo(valTick, yMax);
            svg.appendChild(textY);
        }

        const lineBase = document.createElementNS(NS, "line");
        lineBase.setAttribute("x1", padL); lineBase.setAttribute("y1", padT + cH);
        lineBase.setAttribute("x2", padL + cW); lineBase.setAttribute("y2", padT + cH);
        lineBase.setAttribute("stroke", "rgba(148,163,184,0.35)");
        svg.appendChild(lineBase);

        const lineMedia = document.createElementNS(NS, "line");
        lineMedia.setAttribute("x1", padL); lineMedia.setAttribute("y1", yMedia.toFixed(1));
        lineMedia.setAttribute("x2", padL + cW); lineMedia.setAttribute("y2", yMedia.toFixed(1));
        lineMedia.setAttribute("stroke", "#f59e0b"); lineMedia.setAttribute("stroke-width", "1.4");
        lineMedia.setAttribute("stroke-dasharray", "4 3"); lineMedia.setAttribute("opacity", "0.85");
        svg.appendChild(lineMedia);

        const textMedia = document.createElementNS(NS, "text");
        textMedia.setAttribute("x", padL + cW - 3); textMedia.setAttribute("y", (yMedia - 4).toFixed(1));
        textMedia.setAttribute("text-anchor", "end"); textMedia.setAttribute("class", "desempenho-avg-label");
        textMedia.textContent = "media " + formatarNumeroEixo(media, yMax);
        svg.appendChild(textMedia);

        let pathD = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
        for (let pi = 1; pi < coords.length; pi++) pathD += ` L ${coords[pi].x.toFixed(1)} ${coords[pi].y.toFixed(1)}`;
        const lastX = coords[coords.length - 1].x.toFixed(1);
        const baseY = (padT + cH).toFixed(1);
        const firstX = coords[0].x.toFixed(1);
        const areaD = `${pathD} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;

        const pathArea = document.createElementNS(NS, "path");
        pathArea.setAttribute("d", areaD); pathArea.setAttribute("class", "desempenho-area");
        pathArea.setAttribute("fill", "url(#gradArea)");
        svg.appendChild(pathArea);

        const pathLine = document.createElementNS(NS, "path");
        pathLine.setAttribute("d", pathD); pathLine.setAttribute("class", "desempenho-linha");
        pathLine.setAttribute("fill", "none"); pathLine.setAttribute("stroke", "url(#gradLine)");
        pathLine.setAttribute("stroke-width", "2.5"); pathLine.setAttribute("stroke-linecap", "round");
        pathLine.setAttribute("stroke-linejoin", "round");
        svg.appendChild(pathLine);

        coords.forEach((c, i) => {
            const isRecord = i === idxRecorde;
            const delay = 0.25 + (i * (0.85 / n));
            const cls = isRecord ? "desempenho-ponto recorde" : "desempenho-ponto";
            const r = isRecord ? 5.5 : 3.5;
            const circle = document.createElementNS(NS, "circle");
            circle.setAttribute("cx", c.x.toFixed(1)); circle.setAttribute("cy", c.y.toFixed(1));
            circle.setAttribute("r", String(r)); circle.setAttribute("class", cls);
            circle.setAttribute("data-idx", String(i));
            circle.style.animationDelay = isRecord ? `${delay}s, ${delay + 0.4}s` : `${delay}s`;
            svg.appendChild(circle);
        });

        if (coords[idxRecorde]) {
            const rec = coords[idxRecorde];
            const delayCoroa = 0.45 + (idxRecorde * (0.85 / n));
            const textCoroa = document.createElementNS(NS, "text");
            textCoroa.setAttribute("x", rec.x.toFixed(1));
            textCoroa.setAttribute("y", Math.max(14, rec.y - 9).toFixed(1));
            textCoroa.setAttribute("text-anchor", "middle");
            textCoroa.setAttribute("class", "desempenho-recorde-icone");
            textCoroa.style.animationDelay = delayCoroa + "s";
            textCoroa.textContent = "\uD83C\uDFC6";
            svg.appendChild(textCoroa);
        }

        const step = Math.max(1, Math.ceil(n / 8));
        const indices = [];
        for (let ki = 0; ki < n; ki += step) indices.push(ki);
        if (indices[indices.length - 1] !== n - 1) indices.push(n - 1);
        indices.forEach(idxEixo => {
            const textEixo = document.createElementNS(NS, "text");
            textEixo.setAttribute("x", coords[idxEixo].x.toFixed(1));
            textEixo.setAttribute("y", padT + cH + 14);
            textEixo.setAttribute("text-anchor", "middle");
            textEixo.setAttribute("class", "desempenho-axis-label");
            textEixo.textContent = String(idxEixo + 1);
            svg.appendChild(textEixo);
        });

        const textTitulo = document.createElementNS(NS, "text");
        textTitulo.setAttribute("x", padL + cW / 2);
        textTitulo.setAttribute("y", VBH - 5);
        textTitulo.setAttribute("text-anchor", "middle");
        textTitulo.setAttribute("class", "desempenho-axis-title");
        textTitulo.textContent = "Numero da partida";
        svg.appendChild(textTitulo);
        container.appendChild(svg);

        requestAnimationFrame(() => {
            const linha = container.querySelector(".desempenho-linha");
            if (!linha) return;
            try {
                const len = linha.getTotalLength();
                linha.style.strokeDasharray = String(len);
                linha.style.strokeDashoffset = String(len);
                void linha.getBoundingClientRect();
                linha.style.transition = "stroke-dashoffset 1.2s cubic-bezier(0.65, 0, 0.35, 1)";
                linha.style.strokeDashoffset = "0";
            } catch(e) {}
        });
        configurarTooltipsGrafico();
    }

    function configurarTooltipsGrafico() {
        var wrap = document.querySelector(".desempenho-chart-wrap");
        var chart = document.getElementById("desempenho-chart");
        var tooltip = document.getElementById("desempenho-tooltip");
        if (!wrap || !chart || !tooltip) return;
        var svgEl = chart.querySelector("svg");
        if (!svgEl) return;
        var VBW = 360, VBH = 280;
        function mostrar(idx) {
            var partida = desempenhoPartidasGrafico[idx];
            var circle = chart.querySelector(`.desempenho-ponto[data-idx='${idx}']`);
            if (!partida || !circle) return;
            var svgRect = svgEl.getBoundingClientRect();
            var wrapRect = wrap.getBoundingClientRect();
            var cx = parseFloat(circle.getAttribute("cx"));
            var cy = parseFloat(circle.getAttribute("cy"));
            var px = svgRect.left + (cx / VBW) * svgRect.width;
            var py = svgRect.top + (cy / VBH) * svgRect.height;
            tooltip.innerHTML = `<div class="desempenho-tooltip-titulo">🎯 Partida ${idx + 1}</div>` +
                `<div class="desempenho-tooltip-linha"><span>Pontos</span><span class="val">${(Number(partida.pontos) || 0).toLocaleString("pt-BR")}</span></div>` +
                `<div class="desempenho-tooltip-linha"><span>Acertos</span><span class="val">${partida.acertos || 0}/20</span></div>` +
                `<div class="desempenho-tooltip-linha"><span>Tempo</span><span class="val">${(Number(partida.tempoMedio) || 0).toFixed(2)}s</span></div>` +
                `<div class="desempenho-tooltip-linha"><span>Data</span><span class="val">${formatarDataCurta(partida.data)}</span></div>`;
            tooltip.style.left = (px - wrapRect.left) + "px";
            tooltip.style.top = (py - wrapRect.top) + "px";
            tooltip.classList.add("visivel");
        }
        function esconder() { tooltip.classList.remove("visivel"); }
        chart.querySelectorAll(".desempenho-ponto").forEach(circle => {
            const idx = parseInt(circle.dataset.idx, 10);
            circle.addEventListener("mouseenter", () => mostrar(idx));
            circle.addEventListener("mouseleave", esconder);
            circle.addEventListener("touchstart", e => { e.preventDefault(); mostrar(idx); }, { passive: false });
            circle.addEventListener("touchend", () => setTimeout(esconder, 1600));
        });
    }
    // ▲▲▲ FIM [16.03]

    // ▼▼▼ [16.04] Comparativo com a turma ───────────────────────────
    async function renderizarComparativoTurma() {
        const container = document.getElementById("desempenho-turma-container");
        if (!container) return;
        const nome = obterNomeSalvoAluno();
        const turma = obterTurmaSalvaAluno();
        if (!nome || !turma) { container.innerHTML = ""; return; }
        const modal = desempenhoModalidadeAtual;
        if (comparativoTurmaCache && comparativoTurmaCache.turma === turma && comparativoTurmaCache.modalidade === modal) {
            renderizarComparativoComDados(comparativoTurmaCache.dados, nome, turma);
            return;
        }
        container.innerHTML = skeletonTexto(3);
        let dados;
        try { dados = await calcularMetricasTurma(turma, modal); }
        catch(e) { console.warn("Falha ao calcular comparativo:", e); container.innerHTML = `<div class="desempenho-empty-msg">Não foi possível calcular o comparativo com a turma agora.</div>`; return; }
        comparativoTurmaCache = { turma, modalidade: modal, dados };
        renderizarComparativoComDados(dados, nome, turma);
    }

    async function calcularMetricasTurma(turma, modalFiltro) {
        const [partidasAluno, ...rankingsMods] = await Promise.all([
            obterHistoricoAluno(obterNomeSalvoAluno(), turma).catch(() => []),
            ...(modalFiltro === "todas" ? Object.keys(MODALIDADES).map(m => obterMelhoresDaTurma(m, turma).catch(() => [])) : [obterMelhoresDaTurma(modalFiltro, turma).catch(() => [])])
        ]);

        const metricas = { pontos: [], precisao: [], velocidade: [], partidas: [] };
        const alunosMapeados = new Map();

        const nomeAluno = obterNomeSalvoAluno();
        const partidasFiltradasAluno = (modalFiltro === "todas" ? partidasAluno : partidasAluno.filter(p => p.modalidade === modalFiltro));
        const pontosAluno = partidasFiltradasAluno.map(p => Number(p.pontos) || 0);
        const melhorPontoAluno = Math.max(...pontosAluno, 0);
        const acertosAluno = partidasFiltradasAluno.map(p => Number(p.acertos) || 0);
        const melhorAcertosAluno = Math.max(...acertosAluno, 0);
        const temposAluno = partidasFiltradasAluno.map(p => Number(p.tempoMedio)).filter(t => Number.isFinite(t) && t > 0);
        const velAluno = temposAluno.length ? temposAluno.reduce((a, b) => a + b, 0) / temposAluno.length : 999;

        alunosMapeados.set(normalizarNome(nomeAluno), { nome: nomeAluno, melhorPonto: melhorPontoAluno, melhorAcertos: melhorAcertosAluno, vel: velAluno, totalPartidas: partidasFiltradasAluno.length });

        rankingsMods.flat().forEach(r => {
            const k = normalizarNome(r.nome);
            if (!alunosMapeados.has(k)) {
                alunosMapeados.set(k, { 
                    nome: r.nome, 
                    melhorPonto: Number(r.pontos) || 0, 
                    melhorAcertos: Number(r.acertos) || 0, 
                    vel: Number(r.tempoMedio) || 999,
                    totalPartidas: Number(r.totalPartidas) || 1
                });
            }
        });

        alunosMapeados.forEach(al => {
            metricas.pontos.push({ nome: al.nome, valor: al.melhorPonto });
            metricas.precisao.push({ nome: al.nome, valor: (al.melhorAcertos / 20) * 100 });
            metricas.velocidade.push({ nome: al.nome, valor: al.vel });
            metricas.partidas.push({ nome: al.nome, valor: al.totalPartidas });
        });

        return metricas;
    }

    function calcularPosicaoMetrica(lista, nomeAluno, ordem = "desc") {
        const nomeNorm = normalizarNome(nomeAluno);
        const alunoItem = lista.find(i => normalizarNome(i.nome) === nomeNorm);
        if (!alunoItem) return null;
        const valorAluno = alunoItem.valor;
        const sorted = [...lista].sort((a, b) => ordem === "desc" ? b.valor - a.valor : a.valor - b.valor);
        const idx = sorted.findIndex(i => normalizarNome(i.nome) === nomeNorm);
        let pos = 1;
        for (let i = 0; i < idx; i++) { if (ordem === "desc" ? sorted[i].valor > valorAluno : sorted[i].valor < valorAluno) pos++; }
        return { pos, total: sorted.length, valor: valorAluno };
    }

    function calcularMediaMetrica(lista) {
        if (!lista.length) return 0;
        return lista.reduce((s, i) => s + i.valor, 0) / lista.length;
    }

    function renderizarComparativoComDados(dados, nomeAluno, turma) {
        const container = document.getElementById("desempenho-turma-container");
        if (!container) return;
        const mPontos     = calcularPosicaoMetrica(dados.pontos,     nomeAluno, "desc");
        const mPrecisao   = calcularPosicaoMetrica(dados.precisao,   nomeAluno, "desc");
        const mVelocidade = calcularPosicaoMetrica(dados.velocidade, nomeAluno, "asc");
        const mPartidas   = calcularPosicaoMetrica(dados.partidas,   nomeAluno, "desc");
        if (!mPontos && !mPrecisao && !mVelocidade && !mPartidas) { container.innerHTML = `<div class="desempenho-empty-msg">Você ainda não jogou nesta modalidade.</div>`; return; }
        const total = mPontos?.total || 0;
        if (total < 2) { container.innerHTML = `<div class="desempenho-empty-msg">🎯 Ainda há poucos colegas com partidas nesta modalidade. Jogue mais para comparar!</div>`; return; }
        const fillFor = (pos, tot) => tot <= 1 ? 100 : Math.max(8, ((tot - pos) / (tot - 1)) * 100);
        let html = `<div class="desempenho-turma-cabecalho"><span class="desempenho-turma-cabecalho-emoji">👥</span><span class="desempenho-turma-cabecalho-txt">Comparando com <strong>${total}</strong> ${total === 1 ? "colega" : "colegas"} da turma <strong>${turma}</strong></span></div>`;
        const linhaMetrica = ({ icone, label, pos, sub }) => `<div class="desempenho-turma-metrica"><div class="desempenho-turma-metrica-topo"><span class="desempenho-turma-metrica-label">${icone} ${label}</span><span class="desempenho-turma-metrica-valor">${pos}º de ${total}</span></div><div class="desempenho-turma-barra"><div class="desempenho-turma-barra-fill" style="width: ${fillFor(pos, total).toFixed(1)}%"></div></div><div class="desempenho-turma-metrica-sub">${sub}</div></div>`;
        if (mPontos) {
            const media = calcularMediaMetrica(dados.pontos);
            const diff = media > 0 ? ((mPontos.valor - media) / media) * 100 : 0;
            const sub = diff >= 1 ? `Sua melhor pontuação está <strong>${diff.toFixed(0)}% acima</strong> da média da turma` : diff <= -1 ? `Sua melhor pontuação está <strong>${Math.abs(diff).toFixed(0)}% abaixo</strong> da média da turma` : `Sua melhor pontuação está <strong>na média</strong> da turma`;
            html += linhaMetrica({ icone: "🏆", label: "Melhor pontuação", pos: mPontos.pos, sub });
        }
        if (mPrecisao) {
            const media = calcularMediaMetrica(dados.precisao);
            const diff = mPrecisao.valor - media;
            const sub = diff >= 1 ? `Sua melhor precisão está <strong>${diff.toFixed(1)} pontos acima</strong> da média` : diff <= -1 ? `Sua melhor precisão está <strong>${Math.abs(diff).toFixed(1)} pontos abaixo</strong> da média` : `Sua precisão está <strong>na média</strong> da turma`;
            html += linhaMetrica({ icone: "🎯", label: "Precisão (melhor partida)", pos: mPrecisao.pos, sub });
        }
        if (mVelocidade && mVelocidade.valor < 900) {
            const validos = dados.velocidade.filter(v => v.valor < 900);
            const media = calcularMediaMetrica(validos);
            const diff = media > 0 ? ((media - mVelocidade.valor) / media) * 100 : 0;
            const sub = diff >= 1 ? `Seu tempo médio (só acertos) é <strong>${diff.toFixed(0)}% menor</strong> que a média da turma` : diff <= -1 ? `Seu tempo médio (só acertos) é <strong>${Math.abs(diff).toFixed(0)}% maior</strong> que a média da turma` : `Seu tempo médio está <strong>na média</strong> da turma`;
            html += linhaMetrica({ icone: "⚡", label: "Tempo médio dos acertos", pos: mVelocidade.pos, sub });
        }
        if (mPartidas) {
            const qtdAbaixo = dados.partidas.filter(i => i.valor < mPartidas.valor).length;
            const pctAcima = total > 1 ? (qtdAbaixo / (total - 1)) * 100 : 0;
            const sub = `Você jogou mais que <strong>${pctAcima.toFixed(0)}%</strong> da turma${pctAcima < 40 ? " — bora jogar mais!" : pctAcima >= 80 ? " 💪" : ""}`;
            html += linhaMetrica({ icone: "🎮", label: "Partidas jogadas", pos: mPartidas.pos, sub });
        }
        container.innerHTML = html;
    }
    // ▲▲▲ FIM [16.04]

    // ▼▼▼ [16.05] Evolução no ranking + histórico ────────────────────
    async function renderizarEvolucaoRanking() {
        const container = document.getElementById("desempenho-evolucao");
        if (!container) return;
        const nome = obterNomeSalvoAluno();
        const turma = obterTurmaSalvaAluno();
        if (!nome || !turma) { container.innerHTML = ""; return; }
        const modal = desempenhoModalidadeAtual;
        const minhas = (modal === "todas") ? desempenhoPartidasCache : desempenhoPartidasCache.filter(p => p.modalidade === modal);
        if (!minhas.length) { container.innerHTML = `<div class="desempenho-empty-msg">Você ainda não tem partidas nesta modalidade.</div>`; return; }
        
        const minhasOrdenadas = [...minhas].sort((a, b) => new Date(a.data || 0) - new Date(b.data || 0));
        const total = minhasOrdenadas.length;
        if (total < 2) { container.innerHTML = `<div class="desempenho-empty-msg">🎯 Jogue pelo menos <strong>2 partidas</strong> nesta modalidade para ver sua evolução no ranking da turma.</div>`; return; }
        
        const cps = new Set([1]);
        [5, 10, 15, 20].forEach(k => { if (k < total) cps.add(k); });
        cps.add(total);
        const checkpoints = Array.from(cps).sort((a, b) => a - b);
        
        const [partidasAluno, ...rankingsMods] = await Promise.all([
            obterHistoricoAluno(nome, turma).catch(() => []),
            ...(modal === "todas" ? Object.keys(MODALIDADES).map(m => obterMelhoresDaTurma(m, turma).catch(() => [])) : [obterMelhoresDaTurma(modal, turma).catch(() => [])])
        ]);

        const melhoresDaTurma = rankingsMods.flat();
        const minhaChave = normalizarNome(nome);
        const resultados = [];

        for (const cp of checkpoints) {
            const partidaRef = minhasOrdenadas[cp - 1];
            const tsLimite = new Date(partidaRef.data || 0).getTime();
            
            const doAlunoAteCp = partidasAluno.filter(p => new Date(p.data || 0).getTime() <= tsLimite);
            if (doAlunoAteCp.length === 0) continue;
            
            const melhorAlunoAteCp = Math.max(...doAlunoAteCp.map(p => Number(p.pontos) || 0));
            
            let pos = 1;
            melhoresDaTurma.forEach(r => {
                if (normalizarNome(r.nome) !== minhaChave && (Number(r.pontos) || 0) > melhorAlunoAteCp) {
                    pos++;
                }
            });

            resultados.push({ cp, pos, totalAlunos: melhoresDaTurma.length > 0 ? melhoresDaTurma.length : 1 });
        }

        if (resultados.length < 2) { container.innerHTML = `<div class="desempenho-empty-msg">Ainda não há colegas suficientes no ranking para comparar sua evolução. Continue jogando!</div>`; return; }
        
        let html = `<div class="desempenho-evolucao-cabecalho"><span class="desempenho-evolucao-cabecalho-emoji">📉</span><span>Sua trajetória no ranking da turma <strong>${turma}</strong></span></div>`;
        
        resultados.forEach((r, i) => {
            const anterior = i > 0 ? resultados[i - 1] : null;
            const delta = anterior ? anterior.pos - r.pos : 0;
            const isAtual = i === resultados.length - 1;
            let badge;
            if (!anterior) badge = `<span class="evolucao-badge neutro">início</span>`;
            else if (delta > 0) badge = `<span class="evolucao-badge subiu">▲ ${delta}</span>`;
            else if (delta < 0) badge = `<span class="evolucao-badge caiu">▼ ${Math.abs(delta)}</span>`;
            else badge = `<span class="evolucao-badge neutro">▬</span>`;
            const label = r.cp === 1 ? "Primeira partida" : (isAtual ? `Após ${r.cp} partidas <em style="opacity:.7;font-style:normal;">(agora)</em>` : `Após ${r.cp} partidas`);
            html += `<div class="evolucao-linha ${isAtual ? "atual" : ""}"><span class="evolucao-momento">${label}</span><span class="evolucao-posicao">${r.pos}º <small>de ${r.totalAlunos}</small></span>${badge}</div>`;
        });
        
        const primeira = resultados[0].pos;
        const ultima = resultados[resultados.length - 1].pos;
        const ganho = primeira - ultima;
        let fechamento;
        if (ganho > 0) fechamento = `🚀 Você subiu <strong>${ganho} ${ganho === 1 ? "posição" : "posições"}</strong> desde o início da sua trajetória. Continue assim!`;
        else if (ganho < 0) fechamento = `💪 Você caiu <strong>${Math.abs(ganho)} ${Math.abs(ganho) === 1 ? "posição" : "posições"}</strong>. Use o Modo Treino para recuperar o ritmo!`;
        else fechamento = `🎯 Sua posição se manteve estável desde a primeira partida.`;
        html += `<div class="desempenho-evolucao-fechamento">${fechamento}</div>`;
        container.innerHTML = html;
    }

    function renderizarHistoricoPartidas() {
        const container = document.getElementById("desempenho-historico");
        if (!container) return;
        if (!container.querySelector(".desempenho-historico-tabela")) {
            container.innerHTML = `<div class="desempenho-historico-skeleton"><div class="linha-sk"></div><div class="linha-sk"></div><div class="linha-sk"></div><div class="linha-sk"></div><div class="linha-sk"></div></div>`;
        }
        const partidas = desempenhoPartidasFiltradas || [];
        if (!partidas.length) {
            const mod = desempenhoModalidadeAtual;
            const nomeMod = mod === "todas" ? "" : ` em <strong>${MODALIDADES[mod]?.nome || mod}</strong>`;
            container.innerHTML = `<div class="desempenho-empty-msg">Você ainda não jogou nenhuma partida${nomeMod}.<br>Escolha outra modalidade ou comece a jogar para ver seu histórico aqui.</div>`;
            return;
        }
        const ordenadas = [...partidas].sort((a, b) => new Date(b.data || 0) - new Date(a.data || 0));
        const melhorPontos = Math.max(...ordenadas.map(p => Number(p.pontos) || 0));
        let recordeJaMarcado = false;
        const linhas = ordenadas.map(p => {
            const pontos = Number(p.pontos) || 0;
            const acertos = Number(p.acertos) || 0;
            const tempo = Number(p.tempoMedio) || 0;
            const seq = Number(p.maiorSequencia) || 0;
            const { data, hora } = formatarDataHoraHistorico(p.data);
            const ehRecorde = pontos === melhorPontos && !recordeJaMarcado;
            if (ehRecorde) recordeJaMarcado = true;
            const clsAcertos = acertos >= 17 ? "alto" : (acertos <= 10 ? "baixo" : "");
            const clsSeq = seq === 0 ? "zero" : "";
            return `<tr class="${ehRecorde ? "linha-recorde" : ""}"><td class="col-data">${data}<span class="hora">· ${hora}</span></td><td><span class="col-modalidade">${abreviarModalidade(p.modalidade)}</span></td><td class="col-pontos">${pontos.toLocaleString("pt-BR")}${ehRecorde ? '<span class="trofeu">🏆</span>' : ""}</td><td class="col-acertos ${clsAcertos}">${acertos}<span class="denominador">/20</span></td><td class="col-tempo">${tempo.toFixed(2)}s</td><td class="col-sequencia ${clsSeq}">${seq > 0 ? `<span class="fogo">🔥</span>${seq}` : "—"}</td></tr>`;
        }).join("");
        const total = ordenadas.length;
        const pluralPartida = total === 1 ? "partida" : "partidas";
        container.innerHTML = `<div class="desempenho-historico-cabecalho"><div class="desempenho-historico-cabecalho-esq"><span class="desempenho-historico-cabecalho-emoji">📋</span><span class="desempenho-historico-cabecalho-txt">Suas <strong>${total} ${pluralPartida}</strong> registradas</span></div><span class="desempenho-historico-contagem">${total} ${pluralPartida}</span></div><div class="desempenho-historico-scroll"><table class="desempenho-historico-tabela"><thead><tr><th>Data</th><th>Modalidade</th><th class="col-num">Pontos</th><th class="col-num">Acertos</th><th class="col-num">Tempo médio dos acertos</th><th class="col-num">Sequência</th></tr></thead><tbody>${linhas}</tbody></table></div><p class="desempenho-historico-nota">🏆 Marca seu <strong>recorde pessoal</strong> nesta modalidade. ${desempenhoModalidadeAtual !== "todas" ? `Mostrando só partidas de <strong>${MODALIDADES[desempenhoModalidadeAtual]?.nome}</strong>. ` : ""} A lista é atualizada a cada nova partida oficial.</p>`;
    }
    // ▲▲▲ FIM [16.05]

// ▼▼▼ [16.06] Orquestração do Desempenho ────────────────────────
    let desempenhoAbaAtiva = "classificatoria";
    let desempenhoOlimpiadasModAtual = "0-10";

    const PROVAS_OLIMPICAS_CFG = {
        "100m":     { id: "100m",     nome: "100m Tabuada", icone: "🏃",   tipo: "tempo",     sub: "Sprint · 1 min · até 3 erros" },
        "200m":     { id: "200m",     nome: "200m Tabuada", icone: "🏃‍♂️", tipo: "tempo",     sub: "Meia distância · 2 min · até 6 erros" },
        "maratona": { id: "maratona", nome: "500m Tabuada", icone: "🏃‍♀️", tipo: "tempo",     sub: "Resistência · 5 min · até 15 erros" },
        "sprint_10":{ id: "sprint_10",nome: "Sprint 10",    icone: "🎯",   tipo: "distancia", sub: "10 perguntas · +3s por erro" },
        "meia_20":  { id: "meia_20",  nome: "Meia 20",      icone: "🎯",   tipo: "distancia", sub: "20 perguntas · +3s por erro" },
        "ultra_50": { id: "ultra_50", nome: "Ultra 50",     icone: "🎯",   tipo: "distancia", sub: "50 perguntas · +3s por erro" }
    };

    function abrirMeuDesempenho() {
        mostrarTela("tela-desempenho");
        comparativoTurmaCache = null;

        const campo = document.getElementById("desempenho-nome");
        const selTurma = document.getElementById("desempenho-turma");
        const texto = document.getElementById("desempenho-identificacao-texto");
        const conteudo = document.getElementById("desempenho-conteudo");
        const ctnOlimp = document.getElementById("desempenho-olimpiadas-conteudo");
        const vazio = document.getElementById("desempenho-vazio");

        const nome = obterNomeSalvoAluno();
        const turma = obterTurmaSalvaAluno();
        const isProfessor = professorAutenticado();

        if (nome && turma && !isProfessor) {
            if (campo) { campo.value = nome; campo.disabled = true; }
            if (selTurma) { selTurma.value = turma; selTurma.disabled = true; }
            if (texto) texto.textContent = "Ver meu desempenho:";
            carregarMeuDesempenho(nome, turma);
        } else if (nome && turma && isProfessor) {
            if (campo) { campo.value = nome; campo.disabled = false; }
            if (selTurma) { selTurma.value = turma; selTurma.disabled = false; }
            if (texto) texto.textContent = "Ver desempenho de:";
            carregarMeuDesempenho(nome, turma);
        } else {
            if (campo) { campo.value = ""; campo.disabled = false; }
            if (selTurma) { selTurma.value = ""; selTurma.disabled = false; }
            if (texto) texto.textContent = "Você ainda não se identificou neste aparelho. Digite o nome do aluno para ver a trajetória:";
            conteudo?.classList.add("hidden");
            ctnOlimp?.classList.add("hidden");
            vazio?.classList.add("hidden");
        }
    }

    async function carregarMeuDesempenho(nomeForcado, turmaForcada) {
        let nome = nomeForcado;
        let turma = turmaForcada;
        if (!nome || !turma) {
            const vv = validarNomeCompleto(document.getElementById("desempenho-nome").value);
            if (!vv.ok) { notificar(vv.motivo, "aviso", 5000); return; }
            nome = vv.normalizado;
            turma = document.getElementById("desempenho-turma").value;
            if (!turma) { notificar("Selecione a turma.", "aviso"); return; }
            document.getElementById("desempenho-nome").value = nome;
        }

        const meuNome = obterNomeSalvoAluno();
        const minhaTurma = obterTurmaSalvaAluno();
        const isProfessor = professorAutenticado();
        
        if (!isProfessor && (normalizarNome(nome) !== normalizarNome(meuNome) || turma !== minhaTurma)) {
            notificar("Acesso restrito: você só pode visualizar o seu próprio desempenho.", "erro", 6000);
            return;
        }

        document.getElementById("desempenho-vazio").classList.add("hidden");
        document.getElementById("desempenho-nome-curr").textContent = nome;
        document.getElementById("desempenho-turma-curr").textContent = turma;

        // Configura a aba padrão com base no evento ativo
        if (typeof modoEventoAtual !== "undefined" && modoEventoAtual === "olimpiadas") {
            desempenhoAbaAtiva = "olimpiadas";
        } else {
            desempenhoAbaAtiva = "classificatoria";
        }

        const seletorEvento = document.getElementById("desempenho-seletor-evento");
        if (seletorEvento) {
            seletorEvento.classList.remove("hidden");
            seletorEvento.style.display = "flex";
        }

        renderizarHistoricoMaratona(nome, turma);
        await aplicarTrocaAbaDesempenho(nome, turma);
    }

    function alternarAbaDesempenho(aba) {
        desempenhoAbaAtiva = aba;
        const nome = document.getElementById("desempenho-nome-curr")?.textContent || obterNomeSalvoAluno();
        const turma = document.getElementById("desempenho-turma-curr")?.textContent || obterTurmaSalvaAluno();
        aplicarTrocaAbaDesempenho(nome, turma);
    }

    async function aplicarTrocaAbaDesempenho(nome, turma) {
        const isOlimp = desempenhoAbaAtiva === "olimpiadas";
        const ctnClass = document.getElementById("desempenho-conteudo");
        const ctnOlimp = document.getElementById("desempenho-olimpiadas-conteudo");
        const btnOlimp = document.getElementById("btn-desp-aba-olimpiadas");
        const btnClass = document.getElementById("btn-desp-aba-classificatoria");

        if (btnOlimp) btnOlimp.classList.toggle("ativa", isOlimp);
        if (btnClass) btnClass.classList.toggle("ativa", !isOlimp);

        if (isOlimp) {
            ctnClass?.classList.add("hidden");
            if (ctnOlimp) {
                ctnOlimp.classList.remove("hidden");
                await renderizarDesempenhoOlimpiadas(nome, turma);
            }
        } else {
            ctnOlimp?.classList.add("hidden");
            if (ctnClass) {
                ctnClass.classList.remove("hidden");
                await carregarConteudoClassificatoria(nome, turma);
            }
        }
    }

    async function carregarConteudoClassificatoria(nome, turma) {
        document.getElementById("desempenho-stats").innerHTML = skeletonStatsCards(7);
        document.getElementById("desempenho-chart").innerHTML = skeletonTexto(2);
        document.getElementById("desempenho-turma-container").innerHTML = skeletonTexto(3);
        document.getElementById("desempenho-evolucao").innerHTML = skeletonTexto(3);
        document.getElementById("desempenho-historico").innerHTML = `<div class="desempenho-historico-skeleton"><div class="linha-sk"></div><div class="linha-sk"></div><div class="linha-sk"></div></div>`;
        const certCtn = document.getElementById("desempenho-certificados-container");
        if (certCtn) certCtn.innerHTML = `<div class="desempenho-loading" style="grid-column:1/-1;">⏳ Carregando certificados…</div>`;

        let partidas = [];
        try { partidas = await obterHistoricoAluno(nome, turma); }
        catch(e) { console.warn("Falha ao carregar histórico para desempenho:", e); }
        
        try { await renderizarCertificadosDesempenho(nome, turma, "todas"); } catch(e) { console.warn(e); }
        
        if (!partidas.length) {
            document.getElementById("desempenho-conteudo").classList.add("hidden");
            document.getElementById("desempenho-vazio").classList.remove("hidden");
            desempenhoPartidasCache = [];
            desempenhoPartidasFiltradas = [];
            desempenhoPartidasGrafico = [];
            return;
        }
        
        desempenhoPartidasCache = partidas;
        desempenhoModalidadeAtual = "todas";
        document.querySelectorAll(".desempenho-filtro-btn").forEach(b => { b.classList.toggle("ativa", b.dataset.mod === "todas"); });
        renderizarDesempenho();
    }

    function mudarModalidadeDesempenho(mod) {
        desempenhoModalidadeAtual = mod;
        document.querySelectorAll(".desempenho-filtro-btn").forEach(b => { b.classList.toggle("ativa", b.dataset.mod === mod); });
        renderizarDesempenho();
        const nome = obterNomeSalvoAluno();
        const turma = obterTurmaSalvaAluno();
        if (nome && turma) renderizarCertificadosDesempenho(nome, turma, mod);
    }

    function renderizarDesempenho() {
        renderizarMeuDestaque();
        renderizarEstatisticasDesempenho();
        renderizarGraficoDesempenho();
        renderizarComparativoTurma();
        renderizarEvolucaoRanking();
        renderizarHistoricoPartidas();
    }

    // ═══════════════════════════════════════════════════════════════
    // MÓDULO EXCLUSIVO: DESEMPENHO DAS OLIMPÍADAS (CORRIDAS)
    // ═══════════════════════════════════════════════════════════════

    function mudarModalidadeDesempenhoOlimpiadas(mod) {
        desempenhoOlimpiadasModAtual = mod;
        const nome = document.getElementById("desempenho-nome-curr")?.textContent || obterNomeSalvoAluno();
        const turma = document.getElementById("desempenho-turma-curr")?.textContent || obterTurmaSalvaAluno();
        renderizarDesempenhoOlimpiadas(nome, turma);
    }

    async function renderizarDesempenhoOlimpiadas(nome, turma) {
        const ctn = document.getElementById("desempenho-olimpiadas-conteudo");
        if (!ctn) return;

        ctn.innerHTML = `<div class="desempenho-loading">⏳ Buscando seus recordes olímpicos…</div>`;

        const modAtual = desempenhoOlimpiadasModAtual || "0-10";
        const chave = (typeof chaveAlbum === "function") ? chaveAlbum(nome, turma) : null;

        let dadosCorridas = {};
        try {
            if (typeof database !== "undefined") {
                const snap = await database.ref("copa_corridas").once("value");
                dadosCorridas = snap.val() || {};
            }
        } catch(e) {
            console.warn("[Desempenho Olimpíadas] Erro ao ler corridas:", e);
        }

        // Processa as 6 provas olímpicas para o aluno
        const provasIds = ["100m", "200m", "maratona", "sprint_10", "meia_20", "ultra_50"];
        const resultados = {};
        let totalProvasJogadas = 0;
        let totalElegiveis = 0;
        let podiosContador = 0;

        provasIds.forEach(pId => {
            const pathKey = `${pId}__${modAtual}`;
            const rankingObj = dadosCorridas[pathKey] || {};
            const cfg = PROVAS_OLIMPICAS_CFG[pId];

            // Ordena o ranking para calcular a colocação real
            const listaRanking = Object.values(rankingObj).filter(r => r && r.elegivel);
            listaRanking.sort((a, b) => {
                if (cfg.tipo === "distancia") return (a.tempoTotalMs || 999999) - (b.tempoTotalMs || 999999);
                if (b.acertos !== a.acertos) return b.acertos - a.acertos;
                if (Math.abs(b.precisao - a.precisao) > 0.0001) return b.precisao - a.precisao;
                return (a.tempoMedioMs || 999999) - (b.tempoMedioMs || 999999);
            });

            const meuRegistro = (chave && rankingObj[chave]) ? rankingObj[chave] : null;
            let posicao = null;

            if (meuRegistro) {
                totalProvasJogadas++;
                if (meuRegistro.elegivel) totalElegiveis++;

                const idx = listaRanking.findIndex(r => normalizarNome(r.nome || "") === normalizarNome(nome) && String(r.turma || "") === String(turma));
                if (idx !== -1) {
                    posicao = idx + 1;
                    if (posicao <= 3) podiosContador++;
                }
            }

            resultados[pId] = { cfg, meuRegistro, posicao, totalNoRank: listaRanking.length };
        });

        const rotuloMod = { "0-10": "Tabuadas 1-10", "2-5": "Tabuadas 2-5", "6-9": "Tabuadas 6-9" }[modAtual] || modAtual;

        let html = `
            <div class="desempenho-cabecalho" style="border-left: 4px solid var(--neon-cyan); background: linear-gradient(135deg, rgba(34,211,238,0.12) 0%, rgba(19,42,71,0.95) 100%);">
                <div class="desempenho-cabecalho-esq">
                    <span class="desempenho-aluno-nome">${escaparHtml(nome)}</span>
                    <span class="desempenho-aluno-turma">Turma <strong>${escaparHtml(turma)}</strong> · Atleta das Olimpíadas</span>
                </div>
                <span class="desempenho-cabecalho-emoji">🏟️</span>
            </div>

            <!-- Resumo Olímpico -->
            <div class="desempenho-stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); margin-top: 14px;">
                <div class="desempenho-stat-card">
                    <span class="desempenho-stat-rotulo">PROVAS COM RECORDE</span>
                    <span class="desempenho-stat-valor" style="color:var(--neon-cyan);">${totalProvasJogadas}/6</span>
                    <span class="desempenho-stat-desc">nesta modalidade</span>
                </div>
                <div class="desempenho-stat-card">
                    <span class="desempenho-stat-rotulo">ELEGÍVEIS NO RANKING</span>
                    <span class="desempenho-stat-valor" style="color:var(--neon-green);">${totalElegiveis}</span>
                    <span class="desempenho-stat-desc">precisão ≥ 80%</span>
                </div>
                <div class="desempenho-stat-card">
                    <span class="desempenho-stat-rotulo">PÓDIOS (TOP 3)</span>
                    <span class="desempenho-stat-valor" style="color:var(--neon-gold);">${podiosContador}</span>
                    <span class="desempenho-stat-desc">medalhas olímpicas</span>
                </div>
            </div>

            <!-- Seletor de Modalidade Olímpica -->
            <div class="desempenho-filtros" style="margin-top: 18px;">
                <button type="button" class="desempenho-filtro-btn ${modAtual === '0-10' ? 'ativa' : ''}" onclick="mudarModalidadeDesempenhoOlimpiadas('0-10')">⭐ Tabuadas 1-10</button>
                <button type="button" class="desempenho-filtro-btn ${modAtual === '2-5' ? 'ativa' : ''}" onclick="mudarModalidadeDesempenhoOlimpiadas('2-5')">📚 Tabuadas 2-5</button>
                <button type="button" class="desempenho-filtro-btn ${modAtual === '6-9' ? 'ativa' : ''}" onclick="mudarModalidadeDesempenhoOlimpiadas('6-9')">🎯 Tabuadas 6-9</button>
            </div>

            <!-- SEÇÃO 1: Provas por Tempo -->
            <h3 class="desempenho-secao-titulo" style="margin-top:20px; display:flex; justify-content:space-between; align-items:center;">
                <span>⏱️ Corridas por Tempo · ${escaparHtml(rotuloMod)}</span>
                <small style="font-size:11px; color:var(--text-muted); font-weight:700; text-transform:none;">Mais acertos antes do tempo esgotar</small>
            </h3>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; margin-top: 8px;">
        `;

["100m", "200m", "maratona"].forEach(pId => {
            html += _construirCardProvaDesempenho(resultados[pId], modAtual);
        });

        html += `
            </div>

            <!-- SEÇÃO 2: Provas por Distância -->
            <h3 class="desempenho-secao-titulo" style="margin-top:24px; display:flex; justify-content:space-between; align-items:center;">
                <span>🎯 Corridas por Distância · ${escaparHtml(rotuloMod)}</span>
                <small style="font-size:11px; color:var(--text-muted); font-weight:700; text-transform:none;">Menor tempo total (+3s por erro)</small>
            </h3>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; margin-top: 8px;">
        `;

        ["sprint_10", "meia_20", "ultra_50"].forEach(pId => {
            html += _construirCardProvaDesempenho(resultados[pId], modAtual);
        });
        html += `
            </div>

            <div style="margin-top: 24px; text-align: center;">
                <button type="button" class="botao-verde" style="width: 100%; padding: 14px; font-size: 15px; border-radius: 12px;" onclick="abrirCorrida()">
                    🏁 Ir para a Pista de Corrida
                </button>
            </div>
        `;

        ctn.innerHTML = html;
    }

function _construirCardProvaDesempenho(item, modAtual = "0-10") {
        const { cfg, meuRegistro, posicao, totalNoRank } = item;
        const modEsc = escaparHtml(modAtual);

        if (!meuRegistro) {
            return `
                <div style="background: rgba(10,22,40,0.55); border: 1px dashed rgba(56,189,248,0.25); border-radius: 12px; padding: 14px; text-align: left; display:flex; flex-direction:column; justify-content:space-between; gap: 8px;">
                    <div>
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                            <strong style="font-size:14px; color:var(--text-primary);">${cfg.icone} ${escaparHtml(cfg.nome)}</strong>
                            <span style="font-size:10px; background:rgba(148,163,184,0.15); color:var(--text-muted); padding:2px 6px; border-radius:6px; font-weight:800;">SEM REGISTRO</span>
                        </div>
                        <p style="font-size:11.5px; color:var(--text-muted); margin:4px 0 0; line-height:1.4;">${escaparHtml(cfg.sub)}</p>
                    </div>
                    <button type="button" onclick="iniciarCorridaDireto('${cfg.id}', '${modEsc}')" style="width:100%; background:rgba(34,211,238,0.12); border:1px solid rgba(34,211,238,0.4); color:var(--neon-cyan); border-radius:8px; padding:9px; font-size:12.5px; font-weight:800; cursor:pointer; margin:0;">
                        ▶ Disputar prova agora
                    </button>
                </div>
            `;
        }

        const ehDist = cfg.tipo === "distancia";
        const precisaoPct = Math.round((meuRegistro.precisao || 0) * 100);
        const tempoMedio = meuRegistro.tempoMedioMs ? (meuRegistro.tempoMedioMs / 1000).toFixed(2) + "s/conta" : "—";
        const tempoTotal = (meuRegistro.tempoTotalMs / 1000).toFixed(2) + "s";
        
        let posBadge = `<span style="font-size:11px; color:var(--text-muted);">Fora do ranking oficial</span>`;
        if (posicao) {
            const medalha = posicao === 1 ? "🥇 1º" : posicao === 2 ? "🥈 2º" : posicao === 3 ? "🥉 3º" : `${posicao}º`;
            posBadge = `<span style="font-size:11px; font-weight:900; color:var(--neon-gold);">${medalha} lugar <small style="color:var(--text-muted); font-weight:600;">(de ${totalNoRank})</small></span>`;
        }

        const elegBadge = meuRegistro.elegivel
            ? `<span style="font-size:10px; background:rgba(16,185,129,0.2); color:#6ee7b7; border:1px solid #10b981; padding:2px 6px; border-radius:6px; font-weight:900;">🏅 ELEGÍVEL</span>`
            : `<span style="font-size:10px; background:rgba(239,68,68,0.18); color:#fca5a5; border:1px solid #ef4444; padding:2px 6px; border-radius:6px; font-weight:800;">🎯 &lt;80% PREC.</span>`;

        const valorPrincipal = ehDist
            ? `<div style="font-size:24px; font-weight:900; color:var(--neon-gold); font-variant-numeric:tabular-nums;">${tempoTotal} <small style="font-size:11.5px; color:var(--text-muted); font-weight:700;">tempo total</small></div>`
            : `<div style="font-size:24px; font-weight:900; color:var(--neon-green); font-variant-numeric:tabular-nums;">${meuRegistro.acertos} <small style="font-size:11.5px; color:var(--text-muted); font-weight:700;">acertos</small></div>`;

        return `
            <div style="background: linear-gradient(160deg, rgba(19,42,71,0.95) 0%, rgba(15,35,64,0.95) 100%); border: 1px solid var(--border-neon); border-radius: 12px; padding: 14px; text-align: left; display:flex; flex-direction:column; justify-content:space-between; gap: 8px; box-shadow: var(--shadow-card);">
                <div>
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <strong style="font-size:14px; color:var(--text-primary);">${cfg.icone} ${escaparHtml(cfg.nome)}</strong>
                        ${elegBadge}
                    </div>
                    <div style="margin: 8px 0 4px;">
                        ${valorPrincipal}
                    </div>
                    <div style="display:flex; justify-content:space-between; font-size:11.5px; color:var(--text-secondary); margin-top:4px;">
                        <span>Precisão: <strong style="color:#fff;">${precisaoPct}%</strong></span>
                        <span>Ritmo: <strong style="color:#fff;">${tempoMedio}</strong></span>
                    </div>
                </div>
                <div style="border-top:1px dashed rgba(148,163,184,0.2); padding-top:6px; margin-top:4px; display:flex; justify-content:space-between; align-items:center;">
                    ${posBadge}
                    <div style="display:flex; gap:8px; align-items:center;">
                        <button type="button" onclick="iniciarCorridaDireto('${cfg.id}', '${modEsc}')" style="background:rgba(34,211,238,0.12); border:1px solid rgba(34,211,238,0.3); color:var(--neon-cyan); font-size:11px; font-weight:800; cursor:pointer; padding:3px 7px; border-radius:5px;">▶ Correr</button>
                        <button type="button" onclick="abrirRankingCorrida('${cfg.id}')" style="background:none; border:none; color:var(--text-muted); font-size:11px; font-weight:700; cursor:pointer; padding:0; text-decoration:underline;">Top 50</button>
                    </div>
                </div>
            </div>
        `;
    }    // ▲▲▲ FIM [16.06]

    // ▼▼▼ [16.08] Maestria absoluta (certificado lendário 0-10) ────────
    async function verificarMaestriaAbsoluta(nome, turma) {
        if (!nome || !turma) return;
        try {
            const mapa = await obterDesempenhoOperacoesGlobal(nome, turma);
            const prog = calcularProgressoCertificado(mapa, "0-10", "lendaria");
            if (!prog.conquistado) return;
            const persistidos = await obterCertificadosFirebase(nome, turma);
            if (persistidos["0-10"]?.lendaria) return;
            const dados = { conquistadoEm: new Date().toISOString(), dominadasNoMomento: prog.dominadas, coberturaNoMomento: 100, modalidade: "0-10" };
            await salvarCertificadoFirebase(nome, turma, "0-10", "lendaria", dados);
            salvarCertificadoLocal(nome, turma, "0-10", "lendaria", dados);
            setTimeout(() => {
                try { dispararConfetes(); somSecaoCompleta(); } catch(e) {}
                enfileirarPopupCertificado({ mod: "0-10", nivel: "lendaria", prog, dados });
            }, 700);
        } catch(e) { console.warn("Falha ao verificar maestria:", e); }
    }
    // ▲▲▲ FIM [16.08]

    // ▼▼▼ [16.09] Autocomplete de nomes — Meu Desempenho + Pesquisar Aluno ───
    const AUTOCOMPLETE_NOMES_CACHE_MS = 60 * 1000;
    let _autocompleteNomesCache = null;
    let _autocompleteNomesTs = 0;

    async function carregarNomesParaAutocomplete(forcar) {
        const agora = Date.now();
        if (!forcar && _autocompleteNomesCache && (agora - _autocompleteNomesTs) < AUTOCOMPLETE_NOMES_CACHE_MS) {
            return _autocompleteNomesCache;
        }
        
        try {
            if (typeof professorAutenticado === "function" && !professorAutenticado()) {
                const meuNome = obterNomeSalvoAluno();
                const minhaTurma = obterTurmaSalvaAluno();
                if (meuNome && minhaTurma) {
                    return [{ nome: meuNome, turmas: [minhaTurma] }];
                }
                return [];
            }

            const rank = await obterRanking();
            const mapa = new Map();
            (rank || []).forEach(r => {
                if (!r || !r.nome) return;
                const k = normalizarNome(r.nome);
                if (!mapa.has(k)) mapa.set(k, { nome: r.nome, turmas: new Set() });
                if (r.turma) mapa.get(k).turmas.add(String(r.turma));
            });
            _autocompleteNomesCache = Array.from(mapa.values())
                .map(x => ({ nome: x.nome, turmas: Array.from(x.turmas).sort() }))
                .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
            _autocompleteNomesTs = agora;
            return _autocompleteNomesCache;
        } catch(e) {
            console.warn("[Autocomplete] Falha ao carregar nomes:", e);
            return [];
        }
    }

    function configurarAutocomplete(inputId, listaId, selectTurmaId) {
        const input = document.getElementById(inputId);
        const lista = document.getElementById(listaId);
        if (!input || !lista) return;

        let sugestoes = [];
        let idxAtivo = -1;

        function fechar() {
            sugestoes = [];
            idxAtivo = -1;
            lista.classList.add("hidden");
            lista.innerHTML = "";
            input.setAttribute("aria-expanded", "false");
        }

        function renderizar() {
            if (!sugestoes.length) { fechar(); return; }
            lista.innerHTML = sugestoes.map((s, i) =>
                `<button type="button" role="option" aria-selected="${i === idxAtivo}" class="autocomplete-item ${i === idxAtivo ? "ativo" : ""}">` +
                    `<span class="autocomplete-nome">${escaparHtml(s.nome)}</span>` +
                    `<span class="autocomplete-turma">${s.turmas.length ? s.turmas.map(t => "Turma " + escaparHtml(t)).join(" · ") : "Sem turma"}</span>` +
                `</button>`
            ).join("");
            lista.classList.remove("hidden");
            input.setAttribute("aria-expanded", "true");
            Array.from(lista.querySelectorAll(".autocomplete-item")).forEach((el, i) => {
                el.addEventListener("click", () => escolher(i));
                el.addEventListener("mousedown", (ev) => ev.preventDefault());
            });
        }

        async function filtrar() {
            const q = input.value.trim();
            if (q.length < 2) { fechar(); return; }
            const todos = await carregarNomesParaAutocomplete(false);
            const qNorm = normalizarNome(q);
            sugestoes = todos.filter(x => normalizarNome(x.nome).includes(qNorm)).slice(0, 8);
            idxAtivo = sugestoes.length > 0 ? 0 : -1;
            renderizar();
        }

        function escolher(i) {
            const s = sugestoes[i];
            if (!s) return;
            input.value = s.nome;
            if (selectTurmaId && s.turmas.length === 1) {
                const selTurma = document.getElementById(selectTurmaId);
                if (selTurma) {
                    const opts = Array.from(selTurma.options).map(o => o.value);
                    if (opts.includes(s.turmas[0])) selTurma.value = s.turmas[0];
                }
            }
            fechar();
            input.focus();
        }

        input.addEventListener("input", filtrar);
        input.addEventListener("focus", () => {
            if (input.value.trim().length >= 2) filtrar();
        });
        input.addEventListener("blur", () => {
            setTimeout(fechar, 180);
        });

        input.addEventListener("keydown", (e) => {
            if (lista.classList.contains("hidden") || !sugestoes.length) return;
            if (e.key === "ArrowDown") {
                e.preventDefault();
                idxAtivo = (idxAtivo + 1) % sugestoes.length;
                renderizar();
            } else if (e.key === "ArrowUp") {
                e.preventDefault();
                idxAtivo = (idxAtivo - 1 + sugestoes.length) % sugestoes.length;
                renderizar();
            } else if (e.key === "Enter" && idxAtivo >= 0) {
                e.preventDefault();
                escolher(idxAtivo);
            } else if (e.key === "Escape") {
                fechar();
            }
        });
    }

    function inicializarAutocompletesNomes() {
        configurarAutocomplete("desempenho-nome", "desempenho-autocomplete", "desempenho-turma");
        configurarAutocomplete("perfil-nome",    "perfil-autocomplete",    "perfil-turma");
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", inicializarAutocompletesNomes);
    } else {
        inicializarAutocompletesNomes();
    }
    // ▲▲▲ FIM [16.09]

    // ▼▼▼ [16.10] Modal "Como funciona · Desempenho" ────────────────
    function construirConteudoComoFuncionaDesempenho() {
        return `
            <div class="desempenho-desc-titulo"><span aria-hidden="true">📊</span> Como funciona o Desempenho</div>

            <div class="desempenho-desc-subtitulo">📊 O que é</div>
            <p>O Desempenho é a sua <strong>central de análise pessoal</strong>. Aqui você vê todos os números das suas partidas oficiais: pontuação, precisão, velocidade, evolução e sua posição na turma. É o painel para entender <strong>onde você está e para onde pode ir</strong>.</p>

            <div class="desempenho-desc-subtitulo">🔍 Buscando outro aluno</div>
            <p>Você pode consultar <strong>qualquer aluno do colégio</strong>. Digite 2 letras do nome, escolha na lista de sugestões e clique em <strong>🔍 Ver desempenho</strong>. Se você estiver logado, o formulário já vem pré-preenchido com seu nome.</p>

            <div class="desempenho-desc-subtitulo">📚 Filtros de modalidade</div>
            <p>Botões que filtram todas as seções abaixo para uma modalidade específica:</p>
            <ul>
                <li><strong>📚 Todas</strong> — soma o desempenho nas 3 modalidades</li>
                <li><strong>2-5</strong> · <strong>6-9</strong> · <strong>1-10</strong> — foca em uma modalidade só</li>
            </ul>

            <div class="desempenho-desc-subtitulo">🏅 Seu destaque</div>
            <div class="desempenho-desc-bloco destaque">
                <strong><span class="desempenho-desc-emoji">🎯</span> 3 cards de leitura rápida</strong>
                Mostram sua <strong>evolução</strong> (quanto você melhorou desde o início), seu <strong>volume de jogo</strong> (quantas partidas) e sua <strong>precisão geral</strong> (percentual de acerto). Cada card traz uma frase interpretativa.
            </div>

            <div class="desempenho-desc-subtitulo">📈 Estatísticas</div>
            <div class="desempenho-desc-bloco estatisticas">
                <strong><span class="desempenho-desc-emoji">📊</span> 7 números principais</strong>
                Melhor pontuação · Média geral · Precisão média · Tempo médio · Partidas jogadas · Total de acertos · Total de erros.
            </div>

            <div class="desempenho-desc-subtitulo">📉 Gráfico de evolução</div>
            <div class="desempenho-desc-bloco grafico">
                <strong><span class="desempenho-desc-emoji">📈</span> Sua trajetória visual</strong>
                Cada ponto é uma partida. A linha mostra sua evolução. A linha tracejada laranja é sua <strong>média geral</strong>, e o 🏆 marca o seu <strong>recorde pessoal</strong>. Toque nos pontos para ver os detalhes daquela partida.
            </div>

            <div class="desempenho-desc-subtitulo">🏫 Posição na turma</div>
            <div class="desempenho-desc-bloco turma">
                <strong><span class="desempenho-desc-emoji">👥</span> Comparativo com os colegas</strong>
                Mostra sua posição em <strong>pontuação</strong>, <strong>precisão</strong>, <strong>velocidade</strong> e <strong>engajamento</strong> em relação aos colegas da sua turma. Cada barra mostra onde você está — e uma frase explica se você está acima, abaixo ou na média.
            </div>

            <div class="desempenho-desc-subtitulo">🏁 Evolução no ranking</div>
            <div class="desempenho-desc-bloco evolucao">
                <strong><span class="desempenho-desc-emoji">📉</span> Timeline de posições</strong>
                Mostra sua posição na turma em <strong>momentos-chave</strong>: primeira partida, 5ª, 10ª, 15ª, 20ª e agora. Com badges ▲ (subiu) e ▼ (caiu) em cada salto.
            </div>

            <div class="desempenho-desc-subtitulo">📋 Histórico completo</div>
            <div class="desempenho-desc-bloco historico">
                <strong><span class="desempenho-desc-emoji">📋</span> Tabela de todas as partidas</strong>
                Data · Modalidade · Pontos · Acertos · Tempo médio · Sequência. A partida com seu <strong>recorde</strong> fica destacada em dourado com um 🏆.
            </div>

            <div class="desempenho-desc-subtitulo">🎓 Certificados resumidos</div>
            <p>No topo da tela, você vê os <strong>3 certificados de cada modalidade</strong> em miniatura. Se um está conquistado, aparece com selo verde e data. Se ainda está em progresso, aparece com barra de progresso. O botão <strong>"📈 Ver progresso detalhado"</strong> leva para a tela completa de Meu Progresso.</p>

            <div class="desempenho-desc-dica"><strong>💡 Dica:</strong> use os filtros de modalidade para focar onde você quer melhorar. Se seu tempo médio em 6-9 está alto, filtre só por 6-9 e veja o gráfico — você enxerga exatamente o que precisa treinar.</div>

            <span style="display:inline-block;background:rgba(34,211,238,.12);border:1px solid rgba(34,211,238,.35);border-radius:10px;padding:3px 10px;margin-top:10px;font-size:11.5px;font-weight:800;color:#a5f3fc;letter-spacing:.3px;">📊 Estatísticas completas · todas as partidas oficiais contam.</span>
        `;
    }

    function abrirModalComoFuncionaDesempenho() {
        const modal = document.getElementById("modal-explicacao-desempenho");
        const corpo = document.getElementById("modal-explicacao-desempenho-corpo");
        if (!modal || !corpo) return;
        if (!corpo.innerHTML.trim()) corpo.innerHTML = construirConteudoComoFuncionaDesempenho();
        modal.classList.remove("hidden");
        document.body.style.overflow = "hidden";
        setTimeout(() => {
            modal.querySelector(".modal-explicacao-fechar")?.focus();
        }, 30);
    }

    function fecharModalComoFuncionaDesempenho() {
        const modal = document.getElementById("modal-explicacao-desempenho");
        if (!modal) return;
        modal.classList.add("hidden");
        document.body.style.overflow = "";
    }

    if (!window._modalExplicacaoDesempenhoEscInstalado) {
        window._modalExplicacaoDesempenhoEscInstalado = true;
        document.addEventListener("keydown", function (e) {
            if (e.key !== "Escape") return;
            const modal = document.getElementById("modal-explicacao-desempenho");
            if (modal && !modal.classList.contains("hidden")) {
                fecharModalComoFuncionaDesempenho();
            }
        });
    }
    // ▲▲▲ FIM [16.10]
    // ▲▲▲ FIM [16] JS-DESP

// ▼▼▼ [11.EXCLUSIVO] Álbum e Conquistas Olímpicas (Olimpíadas da Tabuada) ───
    const CAMINHO_OLIMP_ALBUM = "copa_olimpiadas/album";

    const MEDALHAS_OLIMPICAS = [
        { id: "olimp_debut", nome: "Atleta Olímpico", icone: "🏃", raridade: "comum", secao: "olimp_pista", requisito: "Completar sua primeira corrida olímpica.", recompensaEstrelas: 10, condicao: d => d.totalCorridas >= 1 },
        { id: "olimp_sprint_10", nome: "Velocista Nato", icone: "🎯", raridade: "incomum", secao: "olimp_pista", requisito: "Terminar o Sprint 10 com elegibilidade.", recompensaEstrelas: 15, condicao: d => d.sprint10Elegivel >= 1 },
        { id: "olimp_sub_20", nome: "Sub-20s no Sprint", icone: "⚡", raridade: "raro", secao: "olimp_pista", requisito: "Concluir o Sprint 10 em menos de 20 segundos (elegível).", recompensaEstrelas: 25, condicao: d => d.melhorSprint10Seg !== null && d.melhorSprint10Seg <= 20 },
        { id: "olimp_podio", nome: "Pódio Olímpico", icone: "🥇", raridade: "epico", secao: "olimp_podio", requisito: "Conquistar 1º, 2º ou 3º lugar em qualquer prova olímpica.", recompensaEstrelas: 40, condicao: d => d.melhorPosicaoPodio !== null && d.melhorPosicaoPodio <= 3 },
        { id: "olimp_resistencia", nome: "Resistência de Aço", icone: "🏔️", raridade: "raro", secao: "olimp_pista", requisito: "Completar os 500m Tabuada com elegibilidade.", recompensaEstrelas: 30, condicao: d => d.maratonaElegivel >= 1 },
        { id: "olimp_muralha", nome: "Muralha Olímpica", icone: "🛡️", raridade: "lendario", secao: "olimp_podio", requisito: "Manter precisão de 100% em uma corrida com 20+ acertos.", recompensaEstrelas: 60, condicao: d => d.temCorridaPerfeita20 || d.temCorridaPerfeitaUltra }
    ];

    async function obterMedalhasOlimpicasFirebase(nome, turma) {
        try {
            const chave = (typeof chaveAlbum === "function") ? chaveAlbum(nome, turma) : `${nome}_${turma}`;
            const snap = await database.ref(`${CAMINHO_OLIMP_ALBUM}/${chave}`).once("value");
            return snap.val() || {};
        } catch(e) { return {}; }
    }

    async function salvarMedalhasOlimpicasFirebase(nome, turma, medals) {
        try {
            const chave = (typeof chaveAlbum === "function") ? chaveAlbum(nome, turma) : `${nome}_${turma}`;
            await database.ref(`${CAMINHO_OLIMP_ALBUM}/${chave}`).set(medals);
        } catch(e) {}
    }

    async function compilarDadosOlimpicosAluno(nome, turma) {
        let historico = [];
        if (typeof obterHistoricoCorridasAluno === "function") {
            historico = await obterHistoricoCorridasAluno(nome, turma, 200);
        }

        let totalCorridas = historico.length;
        let sprint10Elegivel = historico.filter(h => h.distanciaId === "sprint_10" && h.elegivel).length;
        let maratonaElegivel = historico.filter(h => h.distanciaId === "maratona" && h.elegivel).length;

        let melhorSprint10Seg = null;
        historico.filter(h => h.distanciaId === "sprint_10" && h.elegivel).forEach(h => {
            const t = (Number(h.tempoTotalMs) || 999999) / 1000;
            if (melhorSprint10Seg === null || t < melhorSprint10Seg) melhorSprint10Seg = t;
        });

        let temCorridaPerfeita20 = historico.some(h => (h.acertos || 0) >= 20 && (h.erros || 0) === 0 && h.elegivel);
        let temCorridaPerfeitaUltra = historico.some(h => h.distanciaId === "ultra_50" && (h.erros || 0) === 0 && h.elegivel);

        let melhorPosicaoPodio = null;
        try {
            if (typeof database !== "undefined") {
                const pathCorridas = (typeof CAMINHO_CORRIDAS !== "undefined") ? CAMINHO_CORRIDAS : "copa_corridas";
                const snap = await database.ref(pathCorridas).once("value");
                const dadosCorridas = snap.val() || {};

                Object.entries(dadosCorridas).forEach(([pathKey, rankingObj]) => {
                    if (!rankingObj || typeof rankingObj !== "object") return;
                    const provaId = pathKey.split("__")[0];
                    const ehDist = (provaId === "sprint_10" || provaId === "meia_20" || provaId === "ultra_50");

                    const lista = Object.values(rankingObj).filter(r => r && r.elegivel);
                    lista.sort((a, b) => {
                        if (ehDist) return (a.tempoTotalMs || 999999) - (b.tempoTotalMs || 999999);
                        if ((b.acertos || 0) !== (a.acertos || 0)) return (b.acertos || 0) - (a.acertos || 0);
                        if (Math.abs((b.precisao || 0) - (a.precisao || 0)) > 0.0001) return (b.precisao || 0) - (a.precisao || 0);
                        return (a.tempoMedioMs || 999999) - (b.tempoMedioMs || 999999);
                    });

                    const idx = lista.findIndex(r => normalizarNome(r.nome || "") === normalizarNome(nome) && String(r.turma || "") === String(turma));
                    if (idx !== -1) {
                        const pos = idx + 1;
                        if (melhorPosicaoPodio === null || pos < melhorPosicaoPodio) melhorPosicaoPodio = pos;

                        // Aproveita recordes salvos em copa_corridas mesmo antes da Onda 1
                        const reg = lista[idx];
                        if (totalCorridas === 0) totalCorridas++;
                        if (provaId === "sprint_10") {
                            if (sprint10Elegivel === 0) sprint10Elegivel = 1;
                            const t = (Number(reg.tempoTotalMs) || 999999) / 1000;
                            if (melhorSprint10Seg === null || t < melhorSprint10Seg) melhorSprint10Seg = t;
                        }
                        if (provaId === "maratona" && maratonaElegivel === 0) maratonaElegivel = 1;
                        if ((reg.acertos || 0) >= 20 && (reg.erros || 0) === 0) temCorridaPerfeita20 = true;
                        if (provaId === "ultra_50" && (reg.erros || 0) === 0) temCorridaPerfeitaUltra = true;
                    }
                });
            }
        } catch(e) {}

        const medalhasPersistidas = await obterMedalhasOlimpicasFirebase(nome, turma);

        return {
            totalCorridas,
            sprint10Elegivel,
            maratonaElegivel,
            melhorSprint10Seg,
            temCorridaPerfeita20,
            temCorridaPerfeitaUltra,
            melhorPosicaoPodio,
            _medalhasPersistidas: medalhasPersistidas
        };
    }

    async function sincronizarMedalhasOlimpicas(nome, turma, isNewGame = false) {
        const dados = await compilarDadosOlimpicosAluno(nome, turma);
        const persistidas = dados._medalhasPersistidas || {};
        const agora = new Date().toISOString();
        const novas = [];

        if (isNewGame) {
            MEDALHAS_OLIMPICAS.forEach(m => {
                if (!persistidas[m.id]) {
                    try {
                        if (m.condicao(dados)) {
                            persistidas[m.id] = { data: agora };
                            novas.push(m.id);
                        }
                    } catch(e) {}
                }
            });
            if (novas.length > 0) await salvarMedalhasOlimpicasFirebase(nome, turma, persistidas);
        }

        let estrelas = 0;
        Object.keys(persistidas).forEach(id => {
            const m = MEDALHAS_OLIMPICAS.find(x => x.id === id);
            if (m) estrelas += m.recompensaEstrelas;
        });

        return { persistidas, novas, dados, estrelas };
    }
    // ▲▲▲ FIM [11.EXCLUSIVO]

