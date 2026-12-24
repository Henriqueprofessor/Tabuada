/**
 * copa/corrida.js
 * Motor das Corridas de Tabuada (Olimpíadas da Tabuada)
 * Extraído dos blocos [18.12] e [18.13] do index.html
 */

   // ▼▼▼ [18.12] Motor da Corrida de Tabuada ─────────────────────────
    // Caminhos CAMINHO_CORRIDAS e CAMINHO_OLIMPIADAS* declarados em [05.02] do index.html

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
            id: "maratona", label: "500m Tabuada", icone: "🏃‍♀️", tipo: "tempo",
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
        },
        "tiro_curto": {
            id: "tiro_curto", label: "Tiro Curto (Reflexo)", icone: "⚡", tipo: "distancia",
            targetPerguntas: 15, penaltyMs: 0, subtitulo: "Treino de reflexo puro · 15 perguntas sem punição"
        },
        "tropecos": {
            id: "tropecos", label: "Tropeços de Pista", icone: "🔁", tipo: "distancia",
            targetPerguntas: 10, penaltyMs: 0, subtitulo: "Treino focado nas suas falhas recentes"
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

        const ehModoLivreOuOlimp = (typeof modoEventoAtual !== "undefined" && (modoEventoAtual === "olimpiadas" || modoEventoAtual === "livre"));
        if (!ehModoLivreOuOlimp) {
            try {
                const fase = await resolverFaseAtual();
                if (!etapaPermiteClassificatoria(fase.tipo)) {
                    if (typeof notificar === "function") notificar("⏸️ A Etapa Classificatória não está aberta. Use o Treino Livre na Home.", "aviso", 6000);
                    return;
                }
            } catch(e) { console.warn("[Corrida] Falha ao validar etapa:", e); }
        }

        selecionarTipoCorrida("tempo");
        _mostrarViewCorrida("selecao");
        if (typeof mostrarTela === "function") mostrarTela("tela-corrida");

        // Atualiza as posições dos cards com base na modalidade ativa
        const modBtn = document.querySelector(".corrida-mod-btn.ativa[data-mod]");
        const modAtiva = modBtn && MODALIDADES[modBtn.dataset.mod] ? modBtn.dataset.mod : "0-10";
        atualizarPosicoesCardsCorrida(nome, turma, modAtiva);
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
        if (!MODALIDADES[mod]) return;
        document.querySelectorAll(".corrida-mod-btn[data-mod]").forEach(btn => {
            const ativa = btn.dataset.mod === mod;
            btn.classList.toggle("ativa", ativa);
            btn.setAttribute("aria-pressed", String(ativa));
        });

        const nome  = (typeof obterNomeSalvoAluno  === "function") ? obterNomeSalvoAluno()  : null;
        const turma = (typeof obterTurmaSalvaAluno === "function") ? obterTurmaSalvaAluno() : null;
        if (nome && turma) {
            atualizarPosicoesCardsCorrida(nome, turma, mod);
        }
    }

async function atualizarPosicoesCardsCorrida(nome, turma, modalidade = "0-10") {
        const provas = ["100m", "200m", "maratona", "sprint_10", "meia_20", "ultra_50"];
        
        provas.forEach(pId => {
            const el = document.getElementById(`corrida-pos-card-${pId}`);
            if (el) el.innerHTML = `<span style="opacity:0.6;font-size:11px;">⏳ Buscando…</span>`;
        });

        if (!nome || !turma || typeof database === "undefined") return;

        const chave = (typeof chaveAlbum === "function") ? chaveAlbum(nome, turma) : null;
        if (!chave) return;

        try {
            const snap = await database.ref(CAMINHO_CORRIDAS).once("value");
            const dados = snap.val() || {};

            provas.forEach(pId => {
                const el = document.getElementById(`corrida-pos-card-${pId}`);
                if (!el) return;

                const pathKey = `${pId}__${modalidade}`;
                const rankingObj = dados[pathKey] || {};
                const meuRegistro = rankingObj[chave] || null;
                const cfg = CORRIDA_DISTANCIAS[pId];

                if (!meuRegistro) {
                    el.innerHTML = `<span style="color:var(--text-muted);font-size:11.5px;font-weight:600;">⚪ Sem tempo registrado</span>`;
                    return;
                }

                const lista = Object.values(rankingObj).filter(r => r && r.elegivel);
                lista.sort((a, b) => {
                    if (cfg && cfg.tipo === "distancia") return (a.tempoTotalMs || 999999) - (b.tempoTotalMs || 999999);
                    if (b.acertos !== a.acertos) return b.acertos - a.acertos;
                    if (Math.abs(b.precisao - a.precisao) > 0.0001) return b.precisao - a.precisao;
                    return (a.tempoMedioMs || 999999) - (b.tempoMedioMs || 999999);
                });

                const idx = lista.findIndex(r => normalizarNome(r.nome || "") === normalizarNome(nome) && String(r.turma || "") === String(turma));
                const pos = idx === -1 ? null : idx + 1;

                const medalha = pos === 1 ? "🥇 1º" : pos === 2 ? "🥈 2º" : pos === 3 ? "🥉 3º" : (pos ? `${pos}º` : "");

                if (pos) {
                    el.innerHTML = `<span style="color:var(--neon-gold);">${medalha} lugar</span>`;
                } else {
                    el.innerHTML = `<span style="color:var(--text-muted);font-size:11.5px;">Fora do ranking (&lt;80% prec.)</span>`;
                }
            });
        } catch(e) {
            console.warn("[Corrida] Erro ao carregar posições nos cards:", e);
        }
    }

    function construirConteudoComoFuncionaCorrida() {
        return `
            <div class="corrida-desc-titulo"><span aria-hidden="true">🏁</span> Como funciona a Corrida de Tabuada</div>

            <div class="corrida-desc-subtitulo">🎯 O que é</div>
            <p>É um modo de jogo focado em <strong>fluência</strong>. Existem duas formas de competir: por <strong>Tempo</strong> ou por <strong>Distância</strong>.</p>

            <div class="corrida-desc-subtitulo">⏱️ Corrida por Tempo</div>
            <ul>
                <li><strong>100m:</strong> 1 minuto, encerra no 3º erro.</li>
                <li><strong>200m:</strong> 2 minutos, encerra no 6º erro.</li>
                <li><strong>500m:</strong> 5 minutos, encerra no 15º erro.</li>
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
            <p>As Corridas têm o seu próprio ranking (separado das partidas de 20 perguntas). Só entra no ranking quem terminar a corrida com <strong>no mínimo 80% de precisão</strong>.</p>

            <div class="corrida-desc-subtitulo">🎓 Integração</div>
            <p>As respostas da Corrida alimentam o <strong>Mapa de Tabuadas</strong> e os <strong>Certificados de Maestria</strong> como se fossem respostas de treino. Elas não entram no ranking oficial das 20 perguntas.</p>

            <span class="corrida-desc-selo">🏁 Corridas de Tabuada · Tempo e Distância.</span>
        `;
    }

    function abrirModalComoFuncionaCorrida() {
        const modal = document.getElementById("modal-explicacao-corrida");
        const corpo = document.getElementById("modal-explicacao-corrida-corpo");
        if (!modal || !corpo) return;
        corpo.innerHTML = construirConteudoComoFuncionaCorrida();
        modal.classList.remove("hidden");
        setTimeout(() => { modal.querySelector(".modal-explicacao-fechar")?.focus(); }, 60);
    }

    function fecharModalComoFuncionaCorrida() {
        const modal = document.getElementById("modal-explicacao-corrida");
        if (modal) modal.classList.add("hidden");
        document.getElementById("btn-como-funciona-corrida")?.focus();
    }

async function iniciarCorrida(distanciaId, modalidadeForcada = null, isTreino = false, deckCustomizado = null) {
        const cfgDist = CORRIDA_DISTANCIAS[distanciaId];
        if (!cfgDist) return;

        const nome  = (typeof obterNomeSalvoAluno  === "function") ? obterNomeSalvoAluno()  : null;
        const turma = (typeof obterTurmaSalvaAluno === "function") ? obterTurmaSalvaAluno() : null;
        if (!nome || !turma) {
            if (typeof notificar === "function") notificar("Identifique-se primeiro.", "aviso");
            if (typeof mostrarTela === "function") mostrarTela("tela-single");
            return;
        }

        const ehTreinoOlimpico = isTreino || distanciaId === "tiro_curto" || distanciaId === "tropecos";

        const ehArenaLivreCorrida = (typeof modoEventoAtual !== "undefined" && modoEventoAtual === "livre");
        if (!ehTreinoOlimpico && !ehArenaLivreCorrida && modoEventoAtual !== "olimpiadas") {
            try {
                const fase = await resolverFaseAtual();
                if (!etapaPermiteClassificatoria(fase.tipo)) {
                    if (typeof notificar === "function") notificar("⏸️ A Etapa Classificatória não está disponível no momento.", "aviso", 6000);
                    return;
                }
            } catch(e) { console.warn("[Corrida] Falha ao validar etapa:", e); }
        }
        const modBtn = document.querySelector(".corrida-mod-btn.ativa[data-mod]");
        const modalidade = (modalidadeForcada && MODALIDADES[modalidadeForcada])
            ? modalidadeForcada
            : (modBtn && MODALIDADES[modBtn.dataset.mod] ? modBtn.dataset.mod : "0-10");

        if (corridaEstado && corridaEstado.timerIntervalId) clearInterval(corridaEstado.timerIntervalId);

        const deckBase = (Array.isArray(deckCustomizado) && deckCustomizado.length > 0)
            ? deckCustomizado.slice()
            : _gerarDeckCorrida(modalidade);

        const cfgDistUsada = { ...cfgDist };
        if (deckCustomizado && deckCustomizado.length > 0 && cfgDistUsada.tipo === "distancia") {
            cfgDistUsada.targetPerguntas = deckCustomizado.length;
        }

       corridaEstado = {
            distanciaId,
            distancia: cfgDistUsada,
            tipo: cfgDistUsada.tipo,
            modalidade,
            nome,
            turma,
            isTreino: ehTreinoOlimpico,
            isDeckCustomizado: Boolean(Array.isArray(deckCustomizado) && deckCustomizado.length > 0),
            deck: deckBase,
            deckIndex: 0,
            perguntaAtual: null,
            tempoInicioConta: 0,

            acertos: 0,
            erros: 0,
            totalRespondidas: 0,
            penaltyMs: 0,
            
            errosDetalhes: [],
            historicoContas: [],
            deltasMapa: {},

            somaReacaoMs: 0,
            somaReacaoCorretasMs: 0,
            emTransicao: false,

            timerInicioMs: performance.now(),
            timerMs: cfgDist.tipo === "tempo" ? cfgDist.duracaoSeg * 1000 : 0,
            timerIntervalId: null,

            ativa: true,
            finalizando: false
        };

        const hudAcertos = document.getElementById("corrida-hud-acertos");
        const hudErros = document.getElementById("corrida-hud-erros");
        if (hudAcertos) hudAcertos.textContent = "0";
        if (hudErros) hudErros.textContent = "0";
        
        if (cfgDist.tipo === "tempo") {
            _atualizarDisplayTimer(corridaEstado.timerMs);
        } else {
            _atualizarDisplayTimerProg(0);
        }
        
        _atualizarDotsErrosCorrida();
        document.body.classList.add("corrida-ativa");

        if (typeof mostrarTela === "function") mostrarTela("tela-corrida");
        _mostrarViewCorrida("jogo");
        _proximaContaCorrida();
        _iniciarTimerCorrida();
    }

    async function iniciarCorridaDireto(distanciaId, modalidade = "0-10") {
        if (typeof selecionarModCorrida === "function") selecionarModCorrida(modalidade);
        const cfg = CORRIDA_DISTANCIAS[distanciaId];
        if (cfg && typeof selecionarTipoCorrida === "function") {
            selecionarTipoCorrida(cfg.tipo || "tempo");
        }
        await iniciarCorrida(distanciaId, modalidade);
    }
    function _gerarDeckCorrida(modalidade) {
        const fatores = MODALIDADES[modalidade]?.fatores || [];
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

    function _obterDecorridoReacaoCorrida() {
        if (!corridaEstado) return 0;
        const base = Number(corridaEstado.somaReacaoMs) || 0;
        if (corridaEstado.emTransicao || !corridaEstado.tempoInicioConta) return base;
        return base + Math.max(0, performance.now() - corridaEstado.tempoInicioConta);
    }

    function _tickTimerCorrida() {
        if (!corridaEstado || !corridaEstado.ativa || corridaEstado.finalizando) return;
        const decorrido = _obterDecorridoReacaoCorrida();
        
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
        corridaEstado.emTransicao = false;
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
        const tempoContaMs = Math.max(1, Math.round(performance.now() - corridaEstado.tempoInicioConta));
        corridaEstado.emTransicao = true;
        corridaEstado.somaReacaoMs = (corridaEstado.somaReacaoMs || 0) + tempoContaMs;
        if (acertou) {
            corridaEstado.somaReacaoCorretasMs = (corridaEstado.somaReacaoCorretasMs || 0) + tempoContaMs;
        }

        corridaEstado.totalRespondidas++;
        if (!corridaEstado.historicoContas) corridaEstado.historicoContas = [];
        corridaEstado.historicoContas.push({ fA: op.fA, fB: op.fB, produto: op.produto, respostaDada: valor, acertou, tempoMs: tempoContaMs });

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

        if (corridaEstado.tipo === "distancia") {
            _atualizarDisplayTimerProg(corridaEstado.somaReacaoMs + (corridaEstado.penaltyMs || 0));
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

    function _obterMarcoRitmoCorrida(tempoMedioMs) {
        if (!tempoMedioMs || tempoMedioMs <= 0) return null;
        const ritmoStr = (tempoMedioMs / 1000).toFixed(2);
        const ritmoNum = Number(ritmoStr);

        if (ritmoNum < 1.20) {
            return {
                id: "elite",
                emoji: "🚀",
                titulo: "Ritmo de Campeão / Elite",
                ritmoStr,
                ritmoNum,
                diffMeta: "0.00",
                corBorda: "#a855f7",
                corFundo: "rgba(168, 85, 247, 0.14)",
                corTexto: "#e9d5ff",
                subtexto: `Ritmo de Campeão / Elite (${ritmoStr}s/conta)! Reflexo absurdo, cotado diretamente para o Ouro 🥇.`
            };
        }

        if (ritmoNum <= 1.49) {
            return {
                id: "ouro",
                emoji: "⚡",
                titulo: "Ritmo de Ouro",
                ritmoStr,
                ritmoNum,
                diffMeta: "0.00",
                corBorda: "#fbbf24",
                corFundo: "rgba(251, 191, 36, 0.12)",
                corTexto: "#fde047",
                subtexto: `Ritmo de Ouro (${ritmoStr}s/conta)! Reflexo extraordinário para disputar e vencer medalhas no pódio olímpico.`
            };
        }

        if (ritmoNum <= 2.00) {
            return {
                id: "pronto",
                emoji: "🥇",
                titulo: "Pronto para as Olimpíadas",
                ritmoStr,
                ritmoNum,
                diffMeta: "0.00",
                corBorda: "#10b981",
                corFundo: "rgba(16, 185, 129, 0.12)",
                corTexto: "#6ee7b7",
                subtexto: `Pronto para as Olimpíadas (${ritmoStr}s/conta)! Reflexo calibrado e aprovado para as provas oficiais.`
            };
        }

        const diff = (ritmoNum - 2.00).toFixed(2);
        return {
            id: "quase",
            emoji: "🥈",
            titulo: "Quase Lá",
            ritmoStr,
            ritmoNum,
            diffMeta: diff,
            corBorda: "#f59e0b",
            corFundo: "rgba(245, 158, 11, 0.10)",
            corTexto: "#fcd34d",
            subtexto: `Quase lá (${ritmoStr}s/conta)! Faltam apenas +${diff}s para quebrar a barreira dos 2,00s.`
        };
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
        const totalMs = Math.round(corridaEstado.somaReacaoMs || 0);
        const penaltyMs = corridaEstado.penaltyMs || 0;
        const tempoTotalMs = _tipo === "distancia" ? totalMs + penaltyMs : totalMs;

        const total = corridaEstado.totalRespondidas;
        const precisao = total > 0 ? (corridaEstado.acertos / total) : 0;
        const tempoMedioMs = corridaEstado.acertos > 0
            ? ((corridaEstado.somaReacaoCorretasMs || 0) / corridaEstado.acertos)
            : 0;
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
            penaltyMs: penaltyMs,
            data: new Date().toISOString(),
            elegivel, motivo,
            historicoContas: Array.isArray(corridaEstado.historicoContas) ? corridaEstado.historicoContas.slice() : [],
            _ehNovoRecorde: false
        };

      resultado.isTreino = !!corridaEstado.isTreino;
      resultado.isDeckCustomizado = !!corridaEstado.isDeckCustomizado;

        _persistirMapaCorrida(resultado).catch(err => { console.warn("[Corrida] Falha mapa:", err); });
        _renderizarResultadoCorrida(resultado);

        if (!resultado.isTreino) {
            _persistirRankingCorrida(resultado).then(record => {
                _persistirHistoricoCorrida(resultado).catch(err => { console.warn("[Corrida] Falha histórico olímpico:", err); });
                _renderRankingCorrida(resultado, record).catch(err => { console.warn("[Corrida] Falha ranking:", err); });
            }).catch(err => {
                console.warn("[Corrida] Falha persist ranking:", err);
                _persistirHistoricoCorrida(resultado).catch(e2 => { console.warn("[Corrida] Falha histórico olímpico:", e2); });
            });

            if (resultado.elegivel && typeof _processarRecordesOperacoesOlimpicas === "function") {
                _processarRecordesOperacoesOlimpicas(resultado).catch(err => {
                    console.warn("[Corrida] Falha recordes por operação:", err);
                });
            }
        } else {
            const containerRank = document.getElementById("corrida-rank-container");
            if (containerRank) {
                const marco = _obterMarcoRitmoCorrida(resultado.tempoMedioMs);
                const precisaoOk = (resultado.precisao || 0) >= 0.80;
                const precisaoPct = Math.round((resultado.precisao || 0) * 100);
                const corBorda = (marco && precisaoOk) ? marco.corBorda : "rgba(16,185,129,0.35)";
                const corFundo = (marco && precisaoOk) ? marco.corFundo : "rgba(16,185,129,0.12)";
                const corTexto = (marco && precisaoOk) ? marco.corTexto : "#6ee7b7";
                const linhaRitmo = marco
                    ? (precisaoOk
                        ? `${marco.emoji} ${marco.titulo} · ${marco.ritmoStr}s por conta`
                        : `🎯 Ritmo médio: ${marco.ritmoStr}s por conta (${precisaoPct}% de precisão)`)
                    : "⚡ Ritmo médio: — por conta";
                containerRank.innerHTML = `
                    <div class="corrida-rank-titulo">
                        <span>🎯 Treino de Pista Finalizado</span>
                        <small>Sem alteração no ranking</small>
                    </div>
                    <div style="background:${corFundo}; border:1px solid ${corBorda}; border-radius:10px; padding:14px; text-align:center; margin-top:8px;">
                        <div style="font-size:16px; font-weight:900; color:${corTexto}; margin-bottom:4px;">${linhaRitmo}</div>
                        <div style="font-size:12.5px; color:#cbd5e1; line-height:1.45;">Suas respostas foram salvas no <strong>Mapa de Tabuadas</strong> e contaram para sua <strong>Ofensiva diária</strong> 🔥! Quando se sentir confiante, dispute a prova oficial valendo medalhas no ranking!</div>
                    </div>
                `;
            }
        }
        _renderizarRevisaoErrosCorrida(resultado);

      setTimeout(async () => {
            if (!resultado.isTreino) {
                try {
                    if (typeof sincronizarMedalhasOlimpicas === "function") {
                        const resOlimp = await sincronizarMedalhasOlimpicas(_nome, _turma, true);
                        if (resOlimp && resOlimp.novas && resOlimp.novas.length > 0 && typeof notificar === "function") {
                            notificar(`🏅 Nova conquista no Álbum Olímpico (${resOlimp.novas.length})! Confira no Álbum.`, "sucesso", 5000);
                        }
                    }
                } catch(e) {}
            }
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
        const opcoesOlimp = { evento: "olimpiadas" };
        const temDeltas = Object.keys(corridaEstado.deltasMapa).length > 0;
        if (temDeltas && typeof incrementarMapaAluno === "function") {
            try { await incrementarMapaAluno(resultado.nome, resultado.turma, resultado.modalidade, corridaEstado.deltasMapa, opcoesOlimp); } catch(e) {}
        } else if (resultado.totalRespondidas > 0 && typeof registrarOfensivaDia === "function") {
            try { await registrarOfensivaDia(resultado.nome, resultado.turma); } catch(e) {}
        }
        if (!temDeltas) return;
        try {
            if (typeof verificarPromocoes === "function" && typeof obterDesempenhoOperacoesGlobal === "function") {
                const mapa = await obterDesempenhoOperacoesGlobal(resultado.nome, resultado.turma, opcoesOlimp);
                await verificarPromocoes(resultado.nome, resultado.turma, resultado.modalidade, mapa, opcoesOlimp);
            }
        } catch(e) {}
    }

    async function _persistirRankingCorrida(resultado) {
        if (!resultado.elegivel) {
            resultado._ehNovoRecorde = false;
            return null;
        }
        if (typeof database === "undefined") return null;

        const caminhoCorridas = (typeof CAMINHO_CORRIDAS !== "undefined") ? CAMINHO_CORRIDAS : "copa_corridas";
        const chave = chaveAlbum(resultado.nome, resultado.turma);
        const pathKey = `${resultado.distanciaId}__${resultado.modalidade}`;
        const ref = database.ref(`${caminhoCorridas}/${pathKey}/${chave}`);

        try {
            const snap = await ref.once("value");
            const existente = snap.val();
            if (existente && !_ehMelhorCorrida(resultado, existente)) {
                resultado._ehNovoRecorde = false;
                return existente;
            }
            
            resultado._ehNovoRecorde = true;
            const record = {
                nome: resultado.nome, turma: resultado.turma, modalidade: resultado.modalidade,
                distanciaId: resultado.distanciaId, tipo: resultado.tipo,
                acertos: resultado.acertos, erros: resultado.erros, totalRespondidas: resultado.totalRespondidas,
                precisao: resultado.precisao, tempoMedioMs: resultado.tempoMedioMs,
                tempoTotalMs: resultado.tempoTotalMs, data: resultado.data, elegivel: true
            };
            await ref.set(record);
            if (typeof _hallOlimpicoDadosCache !== "undefined") _hallOlimpicoDadosCache = null;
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

    function _chaveLocalHistoricoCorrida(nome, turma) {
        const chave = (typeof chaveAlbum === "function") ? chaveAlbum(nome, turma) : "";
        const prefixo = (typeof PREFIXO_LOCAL_OLIMP_HIST !== "undefined") ? PREFIXO_LOCAL_OLIMP_HIST : "copa_olimp_hist_";
        return `${prefixo}${chave}`;
    }

    function _salvarHistoricoCorridaLocal(nome, turma, registro) {
        try {
            const key = _chaveLocalHistoricoCorrida(nome, turma);
            if (!key) return;
            const raw = localStorage.getItem(key);
            const lista = raw ? JSON.parse(raw) : [];
            if (Array.isArray(lista)) {
                lista.push(registro);
                localStorage.setItem(key, JSON.stringify(lista.slice(-100)));
            }
        } catch(e) {}
    }

    function _obterHistoricoCorridaLocal(nome, turma) {
        try {
            const key = _chaveLocalHistoricoCorrida(nome, turma);
            if (!key) return [];
            const raw = localStorage.getItem(key);
            const lista = raw ? JSON.parse(raw) : [];
            return Array.isArray(lista) ? lista : [];
        } catch(e) { return []; }
    }

    async function _persistirHistoricoCorrida(resultado) {
        if (!resultado || !resultado.nome || !resultado.turma) return null;
        if (!resultado.totalRespondidas || resultado.totalRespondidas <= 0) return null;

        const chave = (typeof chaveAlbum === "function") ? chaveAlbum(resultado.nome, resultado.turma) : null;
        if (!chave) return null;

        const registro = {
            chaveAluno: chave,
            nome: resultado.nome,
            turma: resultado.turma,
            modalidade: resultado.modalidade,
            distanciaId: resultado.distanciaId,
            distanciaLabel: resultado.distanciaLabel || (CORRIDA_DISTANCIAS[resultado.distanciaId]?.label || resultado.distanciaId),
            tipo: resultado.tipo,
            acertos: Number(resultado.acertos) || 0,
            erros: Number(resultado.erros) || 0,
            totalRespondidas: Number(resultado.totalRespondidas) || 0,
            precisao: Number(resultado.precisao) || 0,
            tempoMedioMs: Number(resultado.tempoMedioMs) || 0,
            tempoTotalMs: Number(resultado.tempoTotalMs) || 0,
            penaltyMs: Number(resultado.penaltyMs) || 0,
            data: resultado.data || new Date().toISOString(),
            timestamp: Date.now(),
            elegivel: !!resultado.elegivel,
            motivo: resultado.motivo || "",
            ehNovoRecorde: !!resultado._ehNovoRecorde
        };

        _salvarHistoricoCorridaLocal(resultado.nome, resultado.turma, registro);

        if (typeof database === "undefined" || !database) return registro;

        const caminhoHist = (typeof CAMINHO_OLIMPIADAS_HIST !== "undefined")
            ? CAMINHO_OLIMPIADAS_HIST
            : "copa_olimpiadas/historico";

        try {
            const ref = database.ref(`${caminhoHist}/${chave}`).push();
            await ref.set(registro);
            return { id: ref.key, ...registro };
        } catch(e) {
            console.warn("[Corrida] Falha ao salvar histórico olímpico no Firebase:", e);
            return registro;
        }
    }

    async function obterHistoricoCorridasAluno(nome, turma, limite = 100) {
        if (!nome || !turma) return [];
        const chave = (typeof chaveAlbum === "function") ? chaveAlbum(nome, turma) : null;
        if (!chave) return [];

        const caminhoHist = (typeof CAMINHO_OLIMPIADAS_HIST !== "undefined")
            ? CAMINHO_OLIMPIADAS_HIST
            : "copa_olimpiadas/historico";

        if (typeof database !== "undefined" && database) {
            try {
                const snap = await database.ref(`${caminhoHist}/${chave}`).limitToLast(limite).once("value");
                const dados = snap.val();
                if (dados && typeof dados === "object") {
                    const lista = Object.entries(dados)
                        .map(([id, item]) => ({ id, ...item }))
                        .filter(item => item && item.distanciaId);
                    lista.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
                    try {
                        localStorage.setItem(
                            _chaveLocalHistoricoCorrida(nome, turma),
                            JSON.stringify(lista.slice(0, 100).slice().reverse())
                        );
                    } catch(e) {}
                    return lista;
                }
            } catch(e) {
                console.warn("[Corrida] Falha ao ler histórico olímpico do Firebase, usando cache local:", e);
            }
        }

        const local = _obterHistoricoCorridaLocal(nome, turma);
        return local.slice().sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)).slice(0, limite);
    }

    async function obterRankingCorrida(distanciaId, modalidade, limite) {
        if (typeof database === "undefined") return [];
        const pathKey = `${distanciaId}__${modalidade}`;
        try {
            const snap = await database.ref(`${CAMINHO_CORRIDAS}/${pathKey}`).once("value");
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
        const subEl = document.getElementById("corrida-resultado-sub");
        if (!container) return;
        container.innerHTML = `<div class="corrida-loading">⏳ Carregando ranking…</div>`;

        const listaCompleta = await obterRankingCorrida(resultado.distanciaId, resultado.modalidade);
        if (typeof _atualizarRankingParaProjecaoCorrida === "function") {
            _atualizarRankingParaProjecaoCorrida(listaCompleta);
        }
        const lista = listaCompleta.slice(0, 8);
        const nomeAluno = resultado.nome;
        const turmaAluno = resultado.turma;

        if (subEl) {
            if (resultado.elegivel) {
                const idx = listaCompleta.findIndex(r => normalizarNome(r.nome) === normalizarNome(nomeAluno) && r.turma === turmaAluno);
                if (idx !== -1) {
                    const pos = idx + 1;
                    const total = listaCompleta.length;
                    const medalha = pos === 1 ? "🥇" : pos === 2 ? "🥈" : pos === 3 ? "🥉" : "🏅";
                    const tagRecorde = resultado._ehNovoRecorde ? " · 🔥 Novo recorde!" : "";
                    const textoBase = resultado._ehNovoRecorde
                        ? `${medalha} ${pos}º lugar no ranking!`
                        : `${medalha} Sua posição oficial: ${pos}º lugar!`;
                    const textoTotal = total > 1 ? ` (de ${total} atletas)` : " · Líder da prova!";
                    subEl.innerHTML = `<strong style="color:var(--neon-gold);">${textoBase}${textoTotal}${tagRecorde}</strong>`;
                } else {
                    subEl.textContent = "Corrida registrada com elegibilidade!";
                }
            }
        }

        const titulo = `
            <div class="corrida-rank-titulo">
                <span>🏆 Ranking · ${escaparHtml(resultado.distanciaLabel)} · ${escaparHtml(MODALIDADES[resultado.modalidade]?.nome || resultado.modalidade)}</span>
                <small>${lista.length ? `Top ${lista.length}` : ""}</small>
            </div>`;

        if (!lista.length) {
            container.innerHTML = `${titulo}<div class="corrida-revisao-vazio">Ninguém entrou no ranking ainda — seja o primeiro!</div>`;
            return;
        }

        const linhas = lista.map((r, i) => {
            const ehVoce = normalizarNome(r.nome) === normalizarNome(nomeAluno) && r.turma === turmaAluno;
            const pos = i + 1;
            const posTxt = pos === 1 ? "🥇" : pos === 2 ? "🥈" : pos === 3 ? "🥉" : `${pos}º`;
            const precisaoPct = Math.round((r.precisao || 0) * 100);
            const tempoMedio = r.tempoMedioMs ? (r.tempoMedioMs / 1000).toFixed(2) : "—";
            
            const metricTempo = resultado.tipo === "distancia" 
                ? `<span class="corrida-rank-metric"><strong>${(r.tempoTotalMs / 1000).toFixed(2)}s</strong> total</span>`
                : `<span class="corrida-rank-metric"><strong>${r.acertos}</strong> acertos</span>`;
                
            return `<div class="corrida-rank-linha ${ehVoce ? "voce" : ""}">
                <span class="corrida-rank-pos">${posTxt}</span>
                <span class="corrida-rank-nome">${escaparHtml(r.nome)}<small>${escaparHtml(r.turma)}${ehVoce ? " · você" : ""}</small></span>
                ${metricTempo}
                <span class="corrida-rank-metric oculto-mob">${precisaoPct}% prec.</span>
                <span class="corrida-rank-metric">${tempoMedio}s</span>
            </div>`;
        }).join("");

        container.innerHTML = titulo + linhas;
    }

    // Alias de compatibilidade caso outro trecho do código chame pelo nome alternativo
    window._renderizarRankingCorrida = _renderRankingCorrida;

function _renderizarResultadoCorrida(resultado) {
        const emojiEl   = document.getElementById("corrida-resultado-emoji");
        const tituloEl  = document.getElementById("corrida-resultado-titulo");
        const subEl     = document.getElementById("corrida-resultado-sub");
        const acertosEl = document.getElementById("corrida-resultado-acertos");
        const errosEl   = document.getElementById("corrida-resultado-erros");
        const precEl    = document.getElementById("corrida-resultado-precisao");
        const tempoEl   = document.getElementById("corrida-resultado-tempo");
        const elegEl    = document.getElementById("corrida-resultado-eleg");
        document.getElementById("corrida-recordes-ops-banner")?.remove();

        const precisaoPct = Math.round((resultado.precisao || 0) * 100);
        const precisaoOk = (resultado.precisao || 0) >= 0.80;
        const tempoMedioSeg = resultado.tempoMedioMs ? (resultado.tempoMedioMs / 1000) : 0;
        const tempoTotalSeg = resultado.tempoTotalMs ? (resultado.tempoTotalMs / 1000) : 0;
        const ehTreino = !!resultado.isTreino;
        const marco = _obterMarcoRitmoCorrida(resultado.tempoMedioMs);

        let emoji = "💪";
        let titulo = ehTreino
            ? (resultado.distanciaId === "treino_calmo" ? "🧠 Treino Calmo Concluído!" : "🎯 Treino de Pista Concluído!")
            : "Corrida encerrada";
        let sub = "";

        if (ehTreino) {
            if (!marco) {
                emoji = "🎯";
                sub = "Treino finalizado! Continue praticando na pista.";
            } else if (!precisaoOk) {
                emoji = "🎯";
                sub = `Ritmo de ${marco.ritmoStr}s/conta, mas precisão de ${precisaoPct}% — mire em pelo menos 80% de acertos!`;
            } else {
                emoji = marco.emoji;
                sub = marco.subtexto;
            }
        } else {
            sub = resultado.elegivel
                ? "⏳ Calculando sua posição no ranking…"
                : (resultado.motivo === "erros"
                    ? `Limite de ${resultado.erros} erros atingido · Precisão: ${precisaoPct}% (mín. 80% p/ ranking).`
                    : `Precisão de ${precisaoPct}% — faltou atingir 80% para entrar no ranking.`);

            if (resultado.tipo === "distancia") {
                titulo = "Distância concluída!";
                if (resultado.elegivel) sub = `⏱️ ${tempoTotalSeg.toFixed(2)}s · Calculando sua posição no ranking…`;
            } else if (resultado.erros === 0 && resultado.motivo === "tempo" && resultado.totalRespondidas > 0) {
                emoji = "🏆";
                titulo = "Corrida perfeita!";
            } else if (resultado.precisao >= 0.80) {
                emoji = "🌟";
                titulo = "Boa corrida!";
            }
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
            if (ehTreino) {
                if (!precisaoOk) {
                    const ritmoTxt = marco ? `${marco.ritmoStr}s/conta` : "—";
                    elegEl.innerHTML = `
                        <div class="corrida-eleg-card ineleg">
                            <span class="corrida-eleg-icone" aria-hidden="true">🎯</span>
                            <div>
                                <div class="corrida-eleg-titulo">Atenção à Precisão (${precisaoPct}%)</div>
                                <p class="corrida-eleg-desc">Seu ritmo foi de <strong>${ritmoTxt}</strong>, mas nas provas oficiais é exigido no mínimo <strong>80% de precisão</strong> para entrar no ranking. Diminua um pouco a velocidade para garantir os acertos!</p>
                            </div>
                        </div>`;
                } else if (marco && marco.id === "elite") {
                    elegEl.innerHTML = `
                        <div class="corrida-eleg-card eleg" style="border-color:${marco.corBorda}; background:${marco.corFundo};">
                            <span class="corrida-eleg-icone" aria-hidden="true">${marco.emoji}</span>
                            <div>
                                <div class="corrida-eleg-titulo" style="color:${marco.corTexto};">Ritmo de Campeão / Elite! (${marco.ritmoStr}s/conta)</div>
                                <p class="corrida-eleg-desc">Reflexo absurdo com <strong>${precisaoPct}% de precisão</strong>! Você está em nível de elite, cotado(a) diretamente para disputar o <strong>Ouro 🥇</strong> nas provas oficiais.</p>
                            </div>
                        </div>`;
                } else if (marco && marco.id === "ouro") {
                    elegEl.innerHTML = `
                        <div class="corrida-eleg-card eleg" style="border-color:${marco.corBorda}; background:${marco.corFundo};">
                            <span class="corrida-eleg-icone" aria-hidden="true">${marco.emoji}</span>
                            <div>
                                <div class="corrida-eleg-titulo" style="color:${marco.corTexto};">Ritmo de Ouro! (${marco.ritmoStr}s/conta)</div>
                                <p class="corrida-eleg-desc">Reflexo extraordinário com <strong>${precisaoPct}% de precisão</strong>! Você está pronto(a) para disputar e vencer medalhas no pódio olímpico. <em>Próximo desafio: baixar de 1,20s para o Ritmo de Elite 🚀!</em></p>
                            </div>
                        </div>`;
                } else if (marco && marco.id === "pronto") {
                    elegEl.innerHTML = `
                        <div class="corrida-eleg-card eleg" style="border-color:${marco.corBorda}; background:${marco.corFundo};">
                            <span class="corrida-eleg-icone" aria-hidden="true">${marco.emoji}</span>
                            <div>
                                <div class="corrida-eleg-titulo" style="color:${marco.corTexto};">Pronto para as Olimpíadas! (${marco.ritmoStr}s/conta)</div>
                                <p class="corrida-eleg-desc">Reflexo calibrado e aprovado com <strong>${precisaoPct}% de precisão</strong>! Participe com segurança das provas oficiais. <em>Próximo desafio: baixar de 1,50s para o Ritmo de Ouro ⚡!</em></p>
                            </div>
                        </div>`;
                } else if (marco) {
                    elegEl.innerHTML = `
                        <div class="corrida-eleg-card ineleg" style="border-color:${marco.corBorda}; background:${marco.corFundo};">
                            <span class="corrida-eleg-icone" aria-hidden="true">${marco.emoji}</span>
                            <div>
                                <div class="corrida-eleg-titulo" style="color:${marco.corTexto};">Quase Lá! Faltam +${marco.diffMeta}s para os 2,00s</div>
                                <p class="corrida-eleg-desc">Seu ritmo médio foi de <strong>${marco.ritmoStr}s</strong> com <strong>${precisaoPct}% de precisão</strong>. Veja abaixo as <strong>3 contas mais demoradas</strong> e treine para quebrar a barreira dos 2,00s!</p>
                            </div>
                        </div>`;
                }
          } else {
                const infoPunicao = (resultado.tipo === "distancia" && resultado.penaltyMs > 0)
                    ? ` (inclui <strong>+${(resultado.penaltyMs / 1000).toFixed(0)}s</strong> de punição por ${resultado.erros} erro${resultado.erros === 1 ? "" : "s"})`
                    : "";

                if (resultado.elegivel) {
                    const tituloMarco = marco ? ` · ${marco.emoji} ${marco.titulo}` : "";
                    const linhaMarco = marco
                        ? `<div style="margin-top:6px; font-size:12.5px; font-weight:700; color:${marco.corTexto};">${marco.subtexto}</div>`
                        : "";
                    elegEl.innerHTML = `
                        <div class="corrida-eleg-card eleg">
                            <span class="corrida-eleg-icone" aria-hidden="true">🏅</span>
                            <div>
                                <div class="corrida-eleg-titulo">Elegível para o ranking!${tituloMarco}</div>
                                <p class="corrida-eleg-desc">Sua precisão (${precisaoPct}%) atingiu o mínimo de 80%${infoPunicao}. Sua corrida foi registrada.</p>
                                ${linhaMarco}
                            </div>
                        </div>`;
                } else {
                    const faltam = Math.max(0, 80 - precisaoPct);
                    const dicaRitmo = marco
                        ? `<div style="margin-top:6px; font-size:12px; color:#cbd5e1;">Seu ritmo foi de <strong>${marco.ritmoStr}s/conta</strong> — reduza um pouco a pressa ou treine os gargalos abaixo para passar dos 80%!</div>`
                        : "";
                    elegEl.innerHTML = `
                        <div class="corrida-eleg-card ineleg">
                            <span class="corrida-eleg-icone" aria-hidden="true">🎯</span>
                            <div>
                                <div class="corrida-eleg-titulo">Ainda não elegível para o ranking</div>
                                <p class="corrida-eleg-desc">Sua precisão foi de <strong>${precisaoPct}%</strong>${infoPunicao}. Faltaram <strong>${faltam} pontos percentuais</strong> para o mínimo de 80%. Sua corrida contou para o <strong>Mapa das Olimpíadas</strong>.</p>
                                ${dicaRitmo}
                            </div>
                        </div>`;
                }
            }
        }
    }

let _corridaRevisaoState = {
        resultado: null,
        errosLista: [],
        abaAtiva: "resumo",
        ordemTecnica: "ordem",
        analise: null,
        rankingLista: null
    };

    function _atualizarRankingParaProjecaoCorrida(listaCompleta) {
        if (!_corridaRevisaoState || !_corridaRevisaoState.resultado) return;
        _corridaRevisaoState.rankingLista = Array.isArray(listaCompleta) ? listaCompleta.slice() : [];
        if (_corridaRevisaoState.abaAtiva === "tecnica") {
            _renderizarContainerRevisaoComAbas();
        }
    }

function _compararComTreinoAnterior(resultado, mediaReacaoMs) {
        if (!resultado || resultado.isDeckCustomizado) return null;
        if (!resultado.totalRespondidas || !resultado.tempoMedioMs) return null;

        if (resultado.isTreino) {
            if (resultado.totalRespondidas < 10) return null;
            const chaveStorage = `copa_corrida_ult_treino_${resultado.distanciaId}__${resultado.modalidade}`;
            let anterior = null;
            try {
                const raw = localStorage.getItem(chaveStorage);
                if (raw) anterior = JSON.parse(raw);
            } catch(e) {}

            try {
                localStorage.setItem(chaveStorage, JSON.stringify({
                    tempoMedioMs: resultado.tempoMedioMs,
                    mediaReacaoMs: Math.round(mediaReacaoMs),
                    precisao: resultado.precisao,
                    data: resultado.data
                }));
            } catch(e) {}

            if (!anterior || !anterior.tempoMedioMs || anterior.tempoMedioMs <= 0) return null;

            const deltaMs = resultado.tempoMedioMs - anterior.tempoMedioMs;
            const deltaAbsStr = (Math.abs(deltaMs) / 1000).toFixed(2);
            const prevStr = (anterior.tempoMedioMs / 1000).toFixed(2);
            const atualStr = (resultado.tempoMedioMs / 1000).toFixed(2);

            if (deltaAbsStr === "0.00") {
                return {
                    tipo: "igual",
                    texto: `🎯 Consistência: você repetiu exatamente o ritmo do treino anterior (${atualStr}s/conta).`
                };
            }
            if (deltaMs < 0) {
                return {
                    tipo: "melhor",
                    texto: `📈 Evolução na pista: você foi <strong>${deltaAbsStr}s/conta mais rápido</strong> que no treino anterior (${prevStr}s → ${atualStr}s)!`
                };
            }
            return {
                tipo: "pior",
                texto: `📊 Oscilação na pista: <strong>${deltaAbsStr}s/conta mais lento</strong> que no treino anterior (${prevStr}s → ${atualStr}s). Veja os gargalos abaixo!`
            };
        }

        // Comparação para Provas Oficiais (por prova + modalidade)
        const chaveOficial = `copa_corrida_ult_oficial_${resultado.distanciaId}__${resultado.modalidade}`;
        let anteriorOf = null;
        try {
            const raw = localStorage.getItem(chaveOficial);
            if (raw) anteriorOf = JSON.parse(raw);
        } catch(e) {}

        try {
            localStorage.setItem(chaveOficial, JSON.stringify({
                acertos: resultado.acertos,
                tempoTotalMs: resultado.tempoTotalMs,
                tempoMedioMs: resultado.tempoMedioMs,
                precisao: resultado.precisao,
                mediaReacaoMs: Math.round(mediaReacaoMs),
                data: resultado.data
            }));
        } catch(e) {}

        if (!anteriorOf || !anteriorOf.tempoMedioMs) return null;

        if (resultado.tipo === "distancia") {
            const deltaTotalMs = (Number(resultado.tempoTotalMs) || 0) - (Number(anteriorOf.tempoTotalMs) || 0);
            const deltaAbsStr = (Math.abs(deltaTotalMs) / 1000).toFixed(2);
            const prevTotalStr = ((Number(anteriorOf.tempoTotalMs) || 0) / 1000).toFixed(2);
            const atualTotalStr = ((Number(resultado.tempoTotalMs) || 0) / 1000).toFixed(2);

            if (deltaAbsStr === "0.00") {
                return {
                    tipo: "igual",
                    texto: `🎯 Consistência: você repetiu o mesmo tempo total da tentativa anterior (${atualTotalStr}s).`
                };
            }
            if (deltaTotalMs < 0) {
                return {
                    tipo: "melhor",
                    texto: `📈 Evolução na prova: você baixou <strong>${deltaAbsStr}s</strong> do seu tempo anterior (${prevTotalStr}s → ${atualTotalStr}s)!`
                };
            }
            return {
                tipo: "pior",
                texto: `📊 Oscilação na prova: <strong>+${deltaAbsStr}s</strong> em relação à tentativa anterior (${prevTotalStr}s → ${atualTotalStr}s). Veja os gargalos abaixo!`
            };
        }

        const deltaAcertos = (Number(resultado.acertos) || 0) - (Number(anteriorOf.acertos) || 0);
        const prevRitmoStr = (anteriorOf.tempoMedioMs / 1000).toFixed(2);
        const atualRitmoStr = (resultado.tempoMedioMs / 1000).toFixed(2);

        if (deltaAcertos > 0) {
            return {
                tipo: "melhor",
                texto: `📈 Evolução na prova: <strong>+${deltaAcertos} acerto${deltaAcertos === 1 ? "" : "s"}</strong> em relação à tentativa anterior (${anteriorOf.acertos} → ${resultado.acertos} · ritmo ${prevRitmoStr}s → ${atualRitmoStr}s)!`
            };
        }
        if (deltaAcertos === 0) {
            return {
                tipo: "igual",
                texto: `🎯 Mesmo placar de acertos (${resultado.acertos}) da tentativa anterior (ritmo ${prevRitmoStr}s → ${atualRitmoStr}s).`
            };
        }
        return {
            tipo: "pior",
            texto: `📊 Oscilação na prova: <strong>${deltaAcertos} acerto${Math.abs(deltaAcertos) === 1 ? "" : "s"}</strong> em relação à tentativa anterior (${anteriorOf.acertos} → ${resultado.acertos} · ritmo ${prevRitmoStr}s → ${atualRitmoStr}s).`
        };
    }

    function _calcularAnaliseTecnicaCorrida(resultado) {
        const hist = Array.isArray(resultado?.historicoContas) ? resultado.historicoContas : [];
        if (!hist.length) return null;

        const total = hist.length;
        const corretasHist = hist.filter(c => !!c.acertou);
        const somaTodasMs = hist.reduce((acc, c) => acc + Math.max(1, Number(c.tempoMs) || 0), 0);
        const somaCorretasMs = corretasHist.reduce((acc, c) => acc + Math.max(1, Number(c.tempoMs) || 0), 0);
        const mediaReacaoMs = corretasHist.length > 0 ? (somaCorretasMs / corretasHist.length) : (somaTodasMs / total);
        const mediaReacaoStr = (mediaReacaoMs / 1000).toFixed(2);

        const itens = hist.map((c, idx) => {
            const tempoMs = Math.max(1, Number(c.tempoMs) || 0);
            const tempoStr = (tempoMs / 1000).toFixed(2);
            const diffMs = tempoMs - mediaReacaoMs;
            const diffAbsStr = (Math.abs(diffMs) / 1000).toFixed(2);
            const ehAcimaMedia = tempoMs > mediaReacaoMs;
            const naMediaExata = diffAbsStr === "0.00";
            const diffLabel = naMediaExata
                ? "na média"
                : (ehAcimaMedia ? `+${diffAbsStr}s` : `-${diffAbsStr}s`);
            const produtoVal = Number(c.produto ?? (c.fA * c.fB));

            return {
                numero: idx + 1,
                fA: c.fA,
                fB: c.fB,
                produto: produtoVal,
                respostaDada: c.respostaDada,
                acertou: !!c.acertou,
                tempoMs,
                tempoStr,
                ehAcimaMedia,
                naMediaExata,
                diffLabel,
                ehGargalo: ehAcimaMedia || !c.acertou
            };
        });

        const qtdAcima = itens.filter(i => i.ehAcimaMedia).length;
        const qtdAbaixo = total - qtdAcima;
        const pctAcima = Math.round((qtdAcima / total) * 100);
        const pctAbaixo = 100 - pctAcima;

        // Fadiga / Ritmo por blocos (Início · Meio · Fim)
        let fadiga = null;
        if (total >= 6) {
            const terco = Math.floor(total / 3);
            const b1 = itens.slice(0, terco);
            const b2 = itens.slice(terco, terco * 2);
            const b3 = itens.slice(terco * 2);

            const mediaLista = (arr) => arr.reduce((s, i) => s + i.tempoMs, 0) / arr.length;
            const m1 = mediaLista(b1);
            const m2 = mediaLista(b2);
            const m3 = mediaLista(b3);
            const varPct = m1 > 0 ? Math.round(((m3 - m1) / m1) * 100) : 0;

            let leitura = "⚖️ <strong>Ritmo constante</strong> do início ao fim! Boa estabilidade de foco.";
            if (varPct <= -8) {
                leitura = `🔥 <strong>Aquecimento turbo:</strong> você terminou <strong>${Math.abs(varPct)}% mais rápido</strong> do que começou!`;
            } else if (varPct >= 10) {
                leitura = `😮‍💨 <strong>Queda de fôlego no final:</strong> as últimas contas ficaram <strong>${varPct}% mais lentas</strong> que o início.`;
            }

            fadiga = {
                r1: `#1–#${b1[b1.length - 1].numero}`,
                r2: `#${b2[0].numero}–#${b2[b2.length - 1].numero}`,
                r3: `#${b3[0].numero}–#${b3[b3.length - 1].numero}`,
                m1Str: (m1 / 1000).toFixed(2),
                m2Str: (m2 / 1000).toFixed(2),
                m3Str: (m3 / 1000).toFixed(2),
                leitura
            };
        }

        // Simulador de Corte de Gargalos (Top 3 mais lentas)
        const ordenadosDesc = itens.slice().sort((a, b) => b.tempoMs - a.tempoMs);
        const maisRapida = itens.slice().sort((a, b) => a.tempoMs - b.tempoMs)[0];
        const maisLenta = ordenadosDesc[0];
        const amplitudeStr = ((maisLenta.tempoMs - maisRapida.tempoMs) / 1000).toFixed(2);

const topGargalos = ordenadosDesc.filter(i => i.ehAcimaMedia).slice(0, 3);
        let simuladorTexto = null;
        let simulacao = null;
        if (topGargalos.length > 0) {
            const economiaTotalMs = topGargalos.reduce((acc, i) => acc + (i.tempoMs - mediaReacaoMs), 0);
            if (economiaTotalMs >= 150) {
                const ritmoAtualMs = resultado.tempoMedioMs > 0 ? resultado.tempoMedioMs : mediaReacaoMs;
                const economiaCorretasMs = topGargalos.filter(i => i.acertou).reduce((acc, i) => acc + (i.tempoMs - mediaReacaoMs), 0);
                const ritmoNovoMs = corretasHist.length > 0
                    ? Math.max(1, ritmoAtualMs - (economiaCorretasMs / corretasHist.length))
                    : Math.max(1, ritmoAtualMs - (economiaTotalMs / total));
                const contasExtras = (!resultado.isTreino && resultado.tipo === "tempo" && economiaTotalMs >= mediaReacaoMs)
                    ? Math.max(1, Math.floor(economiaTotalMs / mediaReacaoMs))
                    : 0;
                const extraTempo = contasExtras > 0
                    ? ` (tempo suficiente para fazer cerca de <strong>+${contasExtras} conta(s)</strong>!)`
                    : "";
                simuladorTexto = `💡 <strong>Corte de gargalos:</strong> se você baixar apenas suas ${topGargalos.length} contas mais lentas até sua média (${mediaReacaoStr}s), ganha <strong>${(economiaTotalMs / 1000).toFixed(2)}s</strong> e seu ritmo dos acertos cai de <strong>${(ritmoAtualMs / 1000).toFixed(2)}s</strong> para <strong>${(ritmoNovoMs / 1000).toFixed(2)}s/conta</strong>${extraTempo}`;
                simulacao = {
                    economiaTotalMs,
                    ritmoNovoMs,
                    contasExtras
                };
            }
        }

        const penalidadeTexto = (!resultado.isTreino && resultado.tipo === "distancia" && resultado.penaltyMs > 0)
            ? `⚠️ <strong>Impacto das punições:</strong> ${resultado.erros} erro(s) somaram <strong>+${(resultado.penaltyMs / 1000).toFixed(0)}s</strong> extras no seu tempo final.`
            : null;

        // Deck único de gargalos (acima da média ou erradas)
        const vistos = new Set();
        const gargalosDeck = [];
        itens.forEach(item => {
            if (item.ehGargalo) {
                const k = `${item.fA}x${item.fB}`;
                if (!vistos.has(k)) {
                    vistos.add(k);
                    gargalosDeck.push({ fA: item.fA, fB: item.fB, produto: item.produto });
                }
            }
        });

        const comparacaoAnterior = _compararComTreinoAnterior(resultado, mediaReacaoMs);

       return {
            total,
            qtdCorretas: corretasHist.length,
            mediaReacaoMs,
            mediaReacaoStr,
            itens,
            qtdAbaixo,
            qtdAcima,
            pctAbaixo,
            pctAcima,
            fadiga,
            simuladorTexto,
            simulacao,
            penalidadeTexto,
            maisRapidaStr: maisRapida.tempoStr,
            maisLentaStr: maisLenta.tempoStr,
            amplitudeStr,
            gargalosDeck,
            comparacaoAnterior
        };
    }

    function _renderizarResumoPadraoHtml(resultado, errosLista) {
        let errosHtml = "";
        if (!errosLista || errosLista.length === 0) {
            errosHtml = `
                <div class="corrida-revisao-titulo">🔁 Revisão de erros</div>
                <div class="corrida-revisao-vazio">✨ Nenhum erro nesta corrida!</div>`;
        } else {
            const itens = errosLista.slice(0, 12).map(e => `
                <div class="corrida-revisao-item">
                    <span class="corrida-revisao-op">${e.fA} × ${e.fB}</span>
                    <span class="corrida-revisao-sua">${e.respostaDada}</span>
                    <span class="corrida-revisao-certa">${Number(e.produto ?? (e.fA * e.fB))}</span>
                </div>
            `).join("");
            const extra = errosLista.length > 12 ? `<div class="corrida-revisao-vazio" style="padding-top:6px;">…e mais ${errosLista.length - 12} erro(s).</div>` : "";
            errosHtml = `
                <div class="corrida-revisao-titulo">🔁 Revisão de erros <small style="font-weight:700;color:var(--text-muted);text-transform:none;font-size:10.5px;letter-spacing:0;">sua resposta · resposta certa</small></div>
                <div class="corrida-revisao-lista">${itens}</div>
                ${extra}`;
        }

        let rapidasHtml = "";
        let lentasHtml = "";
        if (Array.isArray(resultado.historicoContas) && resultado.historicoContas.length > 0) {
            const validas = resultado.historicoContas.filter(c => c.acertou);
            const ordenadasAsc = validas.slice().sort((a, b) => (a.tempoMs || 0) - (b.tempoMs || 0));
            const topRapidas = ordenadasAsc.slice(0, 3);

            if (topRapidas.length > 0) {
                const itensRapidas = topRapidas.map(c => {
                    const seg = (c.tempoMs / 1000).toFixed(2);
                    const iconeVel = Number(seg) < 1.20 ? "🚀" : "⚡";
                    const prod = Number(c.produto ?? (c.fA * c.fB));
                    return `
                        <div class="corrida-revisao-item" style="border-left: 3px solid #10b981;">
                            <span class="corrida-revisao-op">${c.fA} × ${c.fB} = ${prod}</span>
                            <span class="corrida-revisao-sua" style="color:#6ee7b7; font-weight:800;">${iconeVel} ${seg}s</span>
                            <span class="corrida-revisao-certa" style="color:#6ee7b7; font-size:11px;">✅ Ganhou tempo</span>
                        </div>`;
                }).join("");

                rapidasHtml = `
                    <div style="margin-top:16px;">
                        <div class="corrida-revisao-titulo" style="color:var(--neon-green);">
                            <span>⚡ Onde você voou (As 3 contas mais rápidas)</span>
                            <small style="font-weight:700;color:var(--text-muted);text-transform:none;font-size:10.5px;">reflexo nota 10</small>
                        </div>
                        <div class="corrida-revisao-lista">${itensRapidas}</div>
                    </div>`;
            }

            const ordenadasDesc = resultado.historicoContas.slice().sort((a, b) => (b.tempoMs || 0) - (a.tempoMs || 0));
            const topLentas = ordenadasDesc.slice(0, 3);
            const itensLentas = topLentas.map(c => {
                const seg = (c.tempoMs / 1000).toFixed(2);
                const lenta = Number(seg) > 2.00;
                const prod = Number(c.produto ?? (c.fA * c.fB));
                return `
                    <div class="corrida-revisao-item" style="border-left: 3px solid ${lenta ? '#ef4444' : '#fbbf24'};">
                        <span class="corrida-revisao-op">${c.fA} × ${c.fB} = ${prod}</span>
                        <span class="corrida-revisao-sua" style="color:${lenta ? '#fca5a5' : '#fde047'}; font-weight:800;">⏱️ ${seg}s</span>
                        <span class="corrida-revisao-certa" style="color:${c.acertou ? '#6ee7b7' : '#ef4444'}; font-size:11px;">${c.acertou ? '✅ Acertou' : '❌ Errou'}</span>
                    </div>`;
            }).join("");

            lentasHtml = `
                <div style="margin-top:16px;">
                    <div class="corrida-revisao-titulo" style="color:var(--neon-gold);">
                        <span>⏳ Onde você perdeu tempo (As 3 contas mais demoradas)</span>
                        <small style="font-weight:700;color:var(--text-muted);text-transform:none;font-size:10.5px;">foco para a próxima tentativa</small>
                    </div>
                    <div class="corrida-revisao-lista">${itensLentas}</div>
                </div>`;
        }

        return errosHtml + rapidasHtml + lentasHtml;
    }

    function _renderizarAbaTecnicaHtml(resultado, analise, ordemTecnica) {
        if (!analise) return "";

        const ritmoPistaStr = resultado.tempoMedioMs > 0 ? (resultado.tempoMedioMs / 1000).toFixed(2) : analise.mediaReacaoStr;
        const listaOrdenada = ordemTecnica === "lentas"
            ? analise.itens.slice().sort((a, b) => b.tempoMs - a.tempoMs)
            : analise.itens;

        const linhasHtml = listaOrdenada.map(item => {
            const iconeVel = item.tempoMs < 1200 ? "🚀" : (item.ehAcimaMedia ? "🐢" : "⚡");
            const corBorda = !item.acertou ? "#ef4444" : (item.ehAcimaMedia ? "#f59e0b" : "#10b981");
            const corTempo = !item.acertou ? "#fca5a5" : (item.ehAcimaMedia ? "#fcd34d" : "#6ee7b7");
            const badgeBg = !item.acertou
                ? "rgba(239,68,68,0.16)"
                : (item.ehAcimaMedia ? "rgba(245,158,11,0.15)" : "rgba(16,185,129,0.15)");
            const badgeTxt = !item.acertou
                ? "❌ Errou"
                : (item.ehAcimaMedia ? "Acima da média" : "Abaixo da média");
            const erroTag = !item.acertou
                ? `<span style="font-size:11px; color:#fca5a5; margin-left:6px; font-weight:700;">(deu ${item.respostaDada})</span>`
                : "";

            return `
                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; background:rgba(15,23,42,0.62); border:1px solid rgba(148,163,184,0.14); border-left:3px solid ${corBorda}; border-radius:8px; padding:8px 10px;">
                    <div style="display:flex; align-items:center; gap:8px; min-width:135px;">
                        <span style="font-size:11px; font-weight:800; color:#94a3b8; min-width:24px;">#${item.numero}</span>
                        <span style="font-size:13.5px; font-weight:800; color:#f8fafc;">${item.fA} × ${item.fB} = ${item.produto}${erroTag}</span>
                    </div>
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-left:auto;">
                        <span style="font-size:13px; font-weight:800; color:${corTempo};">${iconeVel} ${item.tempoStr}s</span>
                        <span style="font-size:11px; color:#94a3b8; font-weight:700;">(${item.diffLabel})</span>
                        <span style="font-size:11px; font-weight:800; color:${corTempo}; background:${badgeBg}; padding:3px 8px; border-radius:999px; border:1px solid ${corBorda};">${badgeTxt}</span>
                    </div>
                </div>
            `;
        }).join("");

        const fadigaHtml = analise.fadiga ? `
            <div style="margin-top:8px; padding-top:8px; border-top:1px solid rgba(148,163,184,0.16); font-size:12px; color:#cbd5e1; line-height:1.45;">
                <div>${analise.fadiga.leitura}</div>
                <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:6px; font-size:11.5px; color:#94a3b8;">
                    <span style="background:rgba(30,41,59,0.85); padding:3px 8px; border-radius:6px;">Início (${analise.fadiga.r1}): <strong style="color:#e2e8f0;">${analise.fadiga.m1Str}s</strong></span>
                    <span style="background:rgba(30,41,59,0.85); padding:3px 8px; border-radius:6px;">Meio (${analise.fadiga.r2}): <strong style="color:#e2e8f0;">${analise.fadiga.m2Str}s</strong></span>
                    <span style="background:rgba(30,41,59,0.85); padding:3px 8px; border-radius:6px;">Fim (${analise.fadiga.r3}): <strong style="color:#e2e8f0;">${analise.fadiga.m3Str}s</strong></span>
                </div>
            </div>
        ` : "";

        const compHtml = analise.comparacaoAnterior ? `
            <div style="margin-bottom:8px; font-size:12px; color:#e2e8f0; line-height:1.45;">
                ${analise.comparacaoAnterior.texto}
            </div>
        ` : "";

       const projecaoHtmlTxt = _gerarTextoProjecaoRankingCorrida(resultado, analise, _corridaRevisaoState.rankingLista);
        const simHtml = (analise.simuladorTexto || projecaoHtmlTxt) ? `
            <div style="margin-top:8px; padding-top:8px; border-top:1px solid rgba(148,163,184,0.16); font-size:12px; color:#fde68a; line-height:1.45;">
                ${analise.simuladorTexto ? `<div>${analise.simuladorTexto}</div>` : ""}
                ${projecaoHtmlTxt ? `<div style="margin-top:6px; color:#7dd3fc;">${projecaoHtmlTxt}</div>` : ""}
            </div>
        ` : "";

        const penHtml = analise.penalidadeTexto ? `
            <div style="margin-top:8px; padding-top:8px; border-top:1px solid rgba(148,163,184,0.16); font-size:12px; color:#fca5a5; line-height:1.45;">
                ${analise.penalidadeTexto}
            </div>
        ` : "";

        const btnGargalosHtml = analise.gargalosDeck.length > 0 ? `
            <button type="button" onclick="treinarGargalosAnaliseCorrida()" style="width:100%; margin-top:12px; padding:11px 14px; border-radius:10px; border:1px solid rgba(251,191,36,0.55); background:linear-gradient(135deg, rgba(245,158,11,0.22), rgba(234,88,12,0.22)); color:#fde047; font-size:13px; font-weight:900; cursor:pointer;">
                🔁 Treinar agora as ${analise.gargalosDeck.length} conta(s) acima da média / com erro
            </button>
        ` : "";

        const labelOrdemBtn = ordemTecnica === "lentas"
            ? "🐢 Ordenado: Mais demoradas · Ver #1 → #" + analise.total
            : "🔢 Ordenado: #1 → #" + analise.total + " · Ver mais demoradas";

        const labelAmplitude = resultado.isTreino ? "Amplitude do treino" : "Amplitude da prova";

        return `
            <div style="background:rgba(15,23,42,0.55); border:1px solid rgba(56,189,248,0.28); border-radius:10px; padding:12px; margin-bottom:12px;">
                <div style="display:flex; justify-content:space-between; align-items:baseline; flex-wrap:wrap; gap:6px; margin-bottom:10px;">
                    <span style="font-size:13px; font-weight:900; color:#7dd3fc;">📊 Média dos acertos (${analise.qtdCorretas}/${analise.total}): ${analise.mediaReacaoStr}s</span>
                    <small style="font-size:11px; color:#94a3b8;">${resultado.tipo === "distancia" ? `Tempo total na pista: ${((Number(resultado.tempoTotalMs) || 0) / 1000).toFixed(2)}s` : `Ritmo oficial: ${ritmoPistaStr}s/conta`}</small>
                </div>

                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(135px, 1fr)); gap:8px; margin-bottom:10px;">
                    <div style="background:rgba(16,185,129,0.12); border:1px solid rgba(16,185,129,0.35); border-radius:8px; padding:8px 10px;">
                        <div style="font-size:11px; font-weight:800; color:#6ee7b7;">🟢 Abaixo da média (rápidas)</div>
                        <div style="font-size:16px; font-weight:900; color:#ecfdf5; margin-top:2px;">${analise.pctAbaixo}% <small style="font-size:11.5px; font-weight:700; color:#a7f3d0;">(${analise.qtdAbaixo} de ${analise.total})</small></div>
                    </div>
                    <div style="background:rgba(245,158,11,0.12); border:1px solid rgba(245,158,11,0.35); border-radius:8px; padding:8px 10px;">
                        <div style="font-size:11px; font-weight:800; color:#fcd34d;">🟠 Acima da média (lentas)</div>
                        <div style="font-size:16px; font-weight:900; color:#fffbeb; margin-top:2px;">${analise.pctAcima}% <small style="font-size:11.5px; font-weight:700; color:#fde68a;">(${analise.qtdAcima} de ${analise.total})</small></div>
                    </div>
                </div>

                <div style="height:10px; border-radius:999px; overflow:hidden; display:flex; background:#1e293b; border:1px solid rgba(148,163,184,0.2);" aria-label="Distribuição percentual entre respostas abaixo e acima da média">
                    <div style="width:${analise.pctAbaixo}%; background:#10b981; transition:width .3s;"></div>
                    <div style="width:${analise.pctAcima}%; background:#f59e0b; transition:width .3s;"></div>
                </div>
            </div>

            <div style="background:rgba(15,23,42,0.55); border:1px solid rgba(148,163,184,0.22); border-radius:10px; padding:12px; margin-bottom:12px;">
                <div style="font-size:12.5px; font-weight:900; color:#f8fafc; margin-bottom:8px;">🎙️ Parecer do Técnico</div>
                ${compHtml}
                <div style="font-size:12px; color:#cbd5e1;">
                    📏 ${labelAmplitude}: mais rápida <strong style="color:#6ee7b7;">${analise.maisRapidaStr}s</strong> · mais lenta <strong style="color:#fcd34d;">${analise.maisLentaStr}s</strong> <small style="color:#94a3b8;">(variação de ${analise.amplitudeStr}s)</small>
                </div>
                ${fadigaHtml}
                ${simHtml}
                ${penHtml}
                ${btnGargalosHtml}
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                <span style="font-size:12px; font-weight:900; color:#e2e8f0; text-transform:uppercase; letter-spacing:0.04em;">📋 Todas as ${analise.total} perguntas</span>
                <button type="button" onclick="alternarOrdemAnaliseCorrida()" style="padding:5px 10px; border-radius:8px; border:1px solid rgba(148,163,184,0.3); background:rgba(30,41,59,0.85); color:#cbd5e1; font-size:11.5px; font-weight:700; cursor:pointer;">
                    ${labelOrdemBtn}
                </button>
            </div>

            <div style="display:flex; flex-direction:column; gap:6px;">
                ${linhasHtml}
            </div>
        `;
    }

    function _renderizarContainerRevisaoComAbas() {
        const container = document.getElementById("corrida-revisao-container");
        const { resultado, errosLista, abaAtiva, ordemTecnica, analise } = _corridaRevisaoState;
        if (!container || !resultado) return;

        if (!analise) {
            container.innerHTML = _renderizarResumoPadraoHtml(resultado, errosLista);
            return;
        }

        const isResumo = abaAtiva !== "tecnica";
        const labelResumo = resultado.isTreino ? "📋 Resumo do Treino" : "📋 Resumo da Corrida";
        const estiloAtivo = "background:linear-gradient(135deg, rgba(56,189,248,0.22), rgba(16,185,129,0.22)); border:1px solid #38bdf8; color:#f8fafc;";
        const estiloInativo = "background:rgba(15,23,42,0.55); border:1px solid rgba(148,163,184,0.25); color:#94a3b8;";

        const tabsHtml = `
            <div role="tablist" aria-label="Abas do diagnóstico da prova" style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px;">
                <button type="button" role="tab" aria-selected="${isResumo}" onclick="mudarAbaRevisaoCorrida('resumo')" style="flex:1; min-width:135px; padding:9px 12px; border-radius:9px; font-size:12.5px; font-weight:900; cursor:pointer; ${isResumo ? estiloAtivo : estiloInativo}">
                    ${labelResumo}
                </button>
                <button type="button" role="tab" aria-selected="${!isResumo}" onclick="mudarAbaRevisaoCorrida('tecnica')" style="flex:1; min-width:135px; padding:9px 12px; border-radius:9px; font-size:12.5px; font-weight:900; cursor:pointer; ${!isResumo ? estiloAtivo : estiloInativo}">
                    📊 Análise Técnica (${analise.total})
                </button>
            </div>
        `;

        const conteudoHtml = isResumo
            ? _renderizarResumoPadraoHtml(resultado, errosLista)
            : _renderizarAbaTecnicaHtml(resultado, analise, ordemTecnica);

        container.innerHTML = tabsHtml + conteudoHtml;
    }

    function mudarAbaRevisaoCorrida(aba) {
        _corridaRevisaoState.abaAtiva = (aba === "tecnica") ? "tecnica" : "resumo";
        _renderizarContainerRevisaoComAbas();
    }

    function alternarOrdemAnaliseCorrida() {
        _corridaRevisaoState.ordemTecnica = _corridaRevisaoState.ordemTecnica === "lentas" ? "ordem" : "lentas";
        _renderizarContainerRevisaoComAbas();
    }

    function treinarGargalosAnaliseCorrida() {
        const { resultado, analise } = _corridaRevisaoState;
        if (!resultado || !analise || !analise.gargalosDeck || analise.gargalosDeck.length === 0) return;

        const deck = analise.gargalosDeck.slice();
        for (let i = deck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [deck[i], deck[j]] = [deck[j], deck[i]];
        }
        const distAlvo = resultado.isTreino
            ? (CORRIDA_DISTANCIAS[resultado.distanciaId] ? resultado.distanciaId : "tiro_curto")
            : "tropecos";

        if (!resultado.isTreino && typeof notificar === "function") {
            notificar(`🔁 Treinando ${deck.length} conta(s) gargalo desta corrida (modo treino, sem mexer no ranking)!`, "info", 4000);
        }
        iniciarCorrida(distAlvo, resultado.modalidade, true, deck);
    }

    function _projecaoBateAtletaTempo(acProj, precProj, tmProjMs, atleta) {
        const rAc = Number(atleta.acertos) || 0;
        const rPrec = Number(atleta.precisao) || 0;
        const rTm = Number(atleta.tempoMedioMs) || 999999;
        if (acProj !== rAc) return acProj > rAc;
        if (Math.abs(precProj - rPrec) > 0.0001) return precProj > rPrec;
        return tmProjMs < rTm;
    }

    function _gerarTextoProjecaoRankingCorrida(resultado, analise, rankingLista) {
        if (!resultado || resultado.isTreino || !analise || !analise.simulacao) return null;
        if (!Array.isArray(rankingLista)) return null;

        const { economiaTotalMs, ritmoNovoMs, contasExtras } = analise.simulacao;
        const meuNomeNorm = normalizarNome(resultado.nome || "");
        const minhaTurma = String(resultado.turma || "");

        const meuAtualIdx = rankingLista.findIndex(r =>
            normalizarNome(r.nome || "") === meuNomeNorm && String(r.turma || "") === minhaTurma
        );
        const posOficialAtual = meuAtualIdx !== -1 ? (meuAtualIdx + 1) : null;
        const outros = rankingLista.filter(r =>
            !(normalizarNome(r.nome || "") === meuNomeNorm && String(r.turma || "") === minhaTurma)
        );

        const prefixoCond = !resultado.elegivel ? "⚠️ Mantendo ≥ 80% de precisão: " : "";
        const notaRecorde = (posOficialAtual !== null)
            ? (posProj => (posOficialAtual < posProj
                ? ` <small style="color:#94a3b8;">(seu recorde oficial atual segue em ${posOficialAtual}º lugar)</small>`
                : ""))
            : (() => "");

        if (resultado.tipo === "distancia") {
            const tempoTotalAtualMs = Number(resultado.tempoTotalMs) || 0;
            const tempoTotalProjMs = Math.max(1000, Math.round(tempoTotalAtualMs - economiaTotalMs));
            const tempoProjStr = (tempoTotalProjMs / 1000).toFixed(2);

            const aFrente = outros.filter(r => (Number(r.tempoTotalMs) || 999999) <= tempoTotalProjMs);
            const posProjetada = aFrente.length + 1;
            const iconePos = posProjetada === 1 ? "🥇" : (posProjetada === 2 ? "🥈" : (posProjetada === 3 ? "🥉" : "🎯"));

            if (posProjetada === 1) {
                if (outros.length === 0) {
                    return `${prefixoCond}👑 Com <strong>${tempoProjStr}s</strong>, você ficaria em <strong>1º lugar 🥇</strong> isolado!`;
                }
                const vice = outros[0];
                const viceStr = ((Number(vice.tempoTotalMs) || 0) / 1000).toFixed(2);
                if (posOficialAtual === 1) {
                    return `${prefixoCond}👑 Você já é <strong>1º lugar 🥇</strong>! Com <strong>${tempoProjStr}s</strong>, ampliaria sua folga sobre <strong>${escaparHtml(vice.nome)}</strong> (${viceStr}s).`;
                }
                return `${prefixoCond}🥇 <strong>Projeção no ranking:</strong> com <strong>${tempoProjStr}s</strong>, você tomaria o <strong>1º lugar 🥇</strong> de <strong>${escaparHtml(vice.nome)}</strong> (${viceStr}s)!`;
            }

            const proximoAlvo = aFrente[aFrente.length - 1];
            const faltamSeg = ((tempoTotalProjMs - (Number(proximoAlvo.tempoTotalMs) || 0)) / 1000).toFixed(2);
            const ultrapassados = outros.filter(r => {
                const t = Number(r.tempoTotalMs) || 999999;
                return t > tempoTotalProjMs && t <= tempoTotalAtualMs;
            });

            if (ultrapassados.length === 1) {
                const sup = ultrapassados[0];
                return `${prefixoCond}${iconePos} <strong>Projeção no ranking:</strong> com <strong>${tempoProjStr}s</strong>, você iria para o <strong>${posProjetada}º lugar</strong>, ultrapassando <strong>${escaparHtml(sup.nome)}</strong> (${(sup.tempoTotalMs / 1000).toFixed(2)}s) — a apenas ${faltamSeg}s de <strong>${escaparHtml(proximoAlvo.nome)}</strong>!${notaRecorde(posProjetada)}`;
            }
            if (ultrapassados.length > 1) {
                const sup = ultrapassados[0];
                return `${prefixoCond}${iconePos} <strong>Projeção no ranking:</strong> com <strong>${tempoProjStr}s</strong>, você iria para o <strong>${posProjetada}º lugar</strong>, ultrapassando <strong>${escaparHtml(sup.nome)}</strong> e mais ${ultrapassados.length - 1} atleta(s) — a ${faltamSeg}s de <strong>${escaparHtml(proximoAlvo.nome)}</strong>!${notaRecorde(posProjetada)}`;
            }
            return `${prefixoCond}👀 <strong>Na mira:</strong> com <strong>${tempoProjStr}s</strong>, você ficaria em <strong>${posProjetada}º lugar</strong>, ameaçando <strong>${escaparHtml(proximoAlvo.nome)}</strong> (${(proximoAlvo.tempoTotalMs / 1000).toFixed(2)}s — faltariam ${faltamSeg}s)!${notaRecorde(posProjetada)}`;
        }

        // Provas por Tempo (100m, 200m, 500m)
        const acertosAtuais = Number(resultado.acertos) || 0;
        const acertosProj = acertosAtuais + (contasExtras || 0);
        const precisaoProj = resultado.elegivel ? (Number(resultado.precisao) || 0.80) : 0.80;
        const tempoMedioAtualMs = Number(resultado.tempoMedioMs) || 999999;
        const tempoMedioProjMs = Math.round(ritmoNovoMs);
        const ritmoProjStr = (tempoMedioProjMs / 1000).toFixed(2);

        const aFrente = outros.filter(r => !_projecaoBateAtletaTempo(acertosProj, precisaoProj, tempoMedioProjMs, r));
        const superados = outros.filter(r => _projecaoBateAtletaTempo(acertosProj, precisaoProj, tempoMedioProjMs, r));
        const ultrapassados = superados.filter(r =>
            !_projecaoBateAtletaTempo(acertosAtuais, precisaoProj, tempoMedioAtualMs, r)
        );
        const posProjetada = aFrente.length + 1;
        const iconePos = posProjetada === 1 ? "🥇" : (posProjetada === 2 ? "🥈" : (posProjetada === 3 ? "🥉" : "🎯"));

        if (posProjetada === 1) {
            if (outros.length === 0) {
                return `${prefixoCond}👑 Com ~<strong>${acertosProj} acertos</strong> (${ritmoProjStr}s/conta), você assumiria o <strong>1º lugar 🥇</strong> isolado!`;
            }
            const vice = outros[0];
            if (posOficialAtual === 1) {
                return `${prefixoCond}👑 Você já é <strong>1º lugar 🥇</strong>! Com ~<strong>${acertosProj} acertos</strong> (${ritmoProjStr}s/conta), abriria ainda mais folga sobre <strong>${escaparHtml(vice.nome)}</strong> (${vice.acertos} acertos).`;
            }
            return `${prefixoCond}🥇 <strong>Projeção no ranking:</strong> com ~<strong>${acertosProj} acertos</strong> (${ritmoProjStr}s/conta), você tomaria o <strong>1º lugar 🥇</strong> de <strong>${escaparHtml(vice.nome)}</strong> (${vice.acertos} acertos)!`;
        }

        const proximoAlvo = aFrente[aFrente.length - 1];
        const diffAc = Math.max(0, (Number(proximoAlvo.acertos) || 0) - acertosProj);
        const gapTxt = diffAc > 0
            ? `faltando ${diffAc} acerto${diffAc === 1 ? "" : "s"}`
            : "no desempate de precisão/ritmo";

        if (ultrapassados.length === 1) {
            const sup = ultrapassados[0];
            return `${prefixoCond}${iconePos} <strong>Projeção no ranking:</strong> com ~<strong>${acertosProj} acertos</strong> (${ritmoProjStr}s/conta), você iria para o <strong>${posProjetada}º lugar</strong>, ultrapassando <strong>${escaparHtml(sup.nome)}</strong> (${sup.acertos} acertos) — e ameaçaria <strong>${escaparHtml(proximoAlvo.nome)}</strong> (${proximoAlvo.acertos} acertos, ${gapTxt})!${notaRecorde(posProjetada)}`;
        }
        if (ultrapassados.length > 1) {
            const sup = ultrapassados[0];
            return `${prefixoCond}${iconePos} <strong>Projeção no ranking:</strong> com ~<strong>${acertosProj} acertos</strong> (${ritmoProjStr}s/conta), você iria para o <strong>${posProjetada}º lugar</strong>, ultrapassando <strong>${escaparHtml(sup.nome)}</strong> e mais ${ultrapassados.length - 1} atleta(s) — colando em <strong>${escaparHtml(proximoAlvo.nome)}</strong> (${proximoAlvo.acertos} acertos, ${gapTxt})!${notaRecorde(posProjetada)}`;
        }
        return `${prefixoCond}👀 <strong>Na mira:</strong> com ~<strong>${acertosProj} acertos</strong> (${ritmoProjStr}s/conta), você ficaria em <strong>${posProjetada}º lugar</strong>, ameaçando <strong>${escaparHtml(proximoAlvo.nome)}</strong> (${proximoAlvo.acertos} acertos · ${((Number(proximoAlvo.tempoMedioMs) || 0) / 1000).toFixed(2)}s, ${gapTxt})!${notaRecorde(posProjetada)}`;
    }

    function _renderizarRevisaoErrosCorrida(resultado) {
        const errosLista = (corridaEstado && Array.isArray(corridaEstado.errosDetalhes))
            ? corridaEstado.errosDetalhes.slice()
            : [];

        const analise = (resultado && Array.isArray(resultado.historicoContas) && resultado.historicoContas.length > 0)
            ? _calcularAnaliseTecnicaCorrida(resultado)
            : null;

        _corridaRevisaoState = {
            resultado,
            errosLista,
            abaAtiva: "resumo",
            ordemTecnica: "ordem",
            analise,
            rankingLista: null
        };

        _renderizarContainerRevisaoComAbas();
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
        const modalidade = modBtn && MODALIDADES[modBtn.dataset.mod] ? modBtn.dataset.mod : "0-10";
        const cfgDist = CORRIDA_DISTANCIAS[distanciaId];
        if (!cfgDist) return;

        titulo.innerHTML = `🏆 Ranking · ${cfgDist.label} · ${MODALIDADES[modalidade].nome}`;
        modal.classList.remove("hidden");
        container.innerHTML = `<div class="desempenho-loading">⏳ Carregando ranking…</div>`;
        setTimeout(() => { document.querySelector("#modal-ranking-corrida .modal-close")?.focus(); }, 80);

        try {
            const lista = await obterRankingCorrida(distanciaId, modalidade, 50);
            if (!lista.length) {
                container.innerHTML = `<div class="corrida-revisao-vazio">Ninguém entrou no ranking ainda — seja o primeiro!</div>`;
                return;
            }

            const nomeAluno = obterNomeSalvoAluno();
            const turmaAluno = obterTurmaSalvaAluno();
            
            let html = `<ul class="hall-categoria-lista">`;
            lista.forEach((r, i) => {
                const ehVoce = normalizarNome(r.nome) === normalizarNome(nomeAluno) && r.turma === turmaAluno;
                const pos = i + 1;
                const medal = pos === 1 ? "🥇" : pos === 2 ? "🥈" : pos === 3 ? "🥉" : `${pos}º`;
                const precisaoPct = Math.round((r.precisao || 0) * 100);
                
                const valor = cfgDist.tipo === "distancia" 
                    ? `${(r.tempoTotalMs / 1000).toFixed(2)}s<br><small>${precisaoPct}% prec.</small>`
                    : `${r.acertos} acertos<br><small>${precisaoPct}% · ${(r.tempoMedioMs / 1000).toFixed(2)}s</small>`;
                
                html += `<li class="hall-categoria-item ${ehVoce ? 'voce' : ''}" ${ehVoce ? 'style="border-color: var(--neon-green); box-shadow: 0 0 12px rgba(16,185,129,.4);"' : ""}>
                    <span class="hall-categoria-pos">${medal}</span>
                    <span class="hall-categoria-info">
                        <span class="hall-categoria-nome">${escaparHtml(r.nome)}${ehVoce ? ' <span class="hall-categoria-voce-tag">Você</span>' : ''}</span>
                        <span class="hall-categoria-sub">Turma ${escaparHtml(r.turma)}</span>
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

    document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        const m = document.getElementById("modal-ranking-corrida");
        if (m && !m.classList.contains("hidden")) fecharModalRankingCorrida();
        const mExp = document.getElementById("modal-explicacao-corrida");
        if (mExp && !mExp.classList.contains("hidden")) fecharModalComoFuncionaCorrida();
    });

  function aplicarModoEventoNoCadastro() {
        const elTitulo = document.getElementById("titulo-tela-single");
        const elSubtitulo = document.getElementById("subtitulo-tela-single");
        const elAviso = document.getElementById("aviso-copa-desclassificacao");
        const elModBox = document.getElementById("container-modalidade-single");
        const elBtnPrinc = document.getElementById("btn-single-classificatoria");
        const elBtnTreino = document.getElementById("btn-single-treino");

        if (elTitulo) elTitulo.textContent = "🪪 Identificação";
        if (elSubtitulo) elSubtitulo.textContent = "Preencha seu nome e sua turma uma única vez neste celular para participar de todas as competições e treinos.";
        if (elAviso) elAviso.innerHTML = `<strong>🚨 Atenção:</strong> se o nome estiver abreviado ou fora do padrão, a participação poderá ser <strong>desclassificada</strong>, pois o nome precisa conferir com a chamada oficial da turma.`;
        if (elModBox) elModBox.style.display = "none";
        if (elBtnTreino) elBtnTreino.style.display = "none";

        if (elBtnPrinc) {
            elBtnPrinc.textContent = window._redirecionarParaMaratona
                ? "🏁 Salvar e ir para a Maratona"
                : "✅ Salvar Cadastro e Continuar";
        }
    }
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
                } catch(e) { /* silencioso */ }
            }
            if (id === "tela-inicial") {
                window._contextoTreinoEvento = null;
            }
            original(id);
            if (id === "tela-single") {
                aplicarModoEventoNoCadastro();
            }
            if (id !== "tela-corrida") {
                const tela = document.getElementById("tela-corrida");
                if (tela) tela.classList.add("hidden");
            }
            if (id !== "tela-hall-olimpiadas") {
                const telaHallOlimp = document.getElementById("tela-hall-olimpiadas");
                if (telaHallOlimp) telaHallOlimp.classList.add("hidden");
            }
            if (id === "tela-ranking" && typeof modoEventoAtual !== "undefined" && modoEventoAtual === "olimpiadas") {
                if (typeof resetarRankingParaEstadoLimpo === "function" && typeof tipoRankingAtual !== "undefined" && tipoRankingAtual !== "corridas") {
                    resetarRankingParaEstadoLimpo();
                }
            }
        };
        window.mostrarTela._corridaPatch = true;
    })();
    // ▲▲▲ FIM [18.12]

    // ▼▼▼ [18.13] Modal "Como funciona · Ranking das Corridas" ──────────
    function construirConteudoComoFuncionaRankingCorrida() {
        return `
            <div class="ranking-desc-titulo"><span aria-hidden="true">🏁</span> Como funciona o Ranking das Corridas</div>
            
            <div class="ranking-desc-subtitulo">📊 O que é</div>
            <p>O Ranking das Corridas é a classificação de <strong>fluência</strong> nas modalidades de corrida. Aqui, velocidade e precisão são testadas ao mesmo tempo.</p>
            
            <div class="ranking-desc-subtitulo">🏃 As modalidades</div>
            <ul>
                <li><strong>Por Tempo:</strong> 100m (1 minuto), 200m (2 minutos) e 500m (5 minutos). Vence quem acertar mais antes do tempo acabar.</li>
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

if (!window._modalExplicacaoRankingCorridaEscInstalado) {
        window._modalExplicacaoRankingCorridaEscInstalado = true;
        document.addEventListener("keydown", function (e) {
            if (e.key !== "Escape") return;
            const modal = document.getElementById("modal-explicacao-ranking-corrida");
            if (modal && !modal.classList.contains("hidden")) {
                fecharModalComoFuncionaRankingCorrida();
            }
        });
    }
    // ▲▲▲ FIM [18.13]

// ▼▼▼ [18.14] Hall da Fama Olímpico Independente + Quadro de Medalhas ─────────────────────
    let hallOlimpicoModAtual = "todas";
    let quadroMedalhasAbaAtual = "turmas";
    let quadroMedalhasModAtual = "todas";
    let _hallOlimpicoDadosCache = null;
    let _hallOlimpicoCacheEm = 0;
    let _hallOlimpicoRecordesOpsCache = null;
    let _hallOlimpicoRecordesOpsCacheEm = 0;
    let _muralOpSelecionada = null;
    const HALL_OLIMPICO_CACHE_MS = 30000;

    async function abrirHallDaFamaOlimpiadas(forcarReload = false) {
        if (typeof mostrarTela === "function") mostrarTela("tela-hall-olimpiadas");
        await renderizarHallDaFamaOlimpiadas(forcarReload);
    }

    function mudarModHallOlimpico(mod) {
        hallOlimpicoModAtual = mod || "todas";
        renderizarHallDaFamaOlimpiadas(false);
    }

    async function abrirQuadroMedalhasOlimpiadas(abaOpcional = null, forcarReload = false) {
        if (abaOpcional && (abaOpcional === "turmas" || abaOpcional === "individual")) {
            quadroMedalhasAbaAtual = abaOpcional;
        }
        if (typeof mostrarTela === "function") mostrarTela("tela-quadro-medalhas");
        await renderizarQuadroMedalhasOlimpiadas(forcarReload);
    }

    function mudarAbaQuadroMedalhas(aba) {
        quadroMedalhasAbaAtual = (aba === "individual") ? "individual" : "turmas";
        const btnT = document.getElementById("btn-quadro-tab-turmas");
        const btnI = document.getElementById("btn-quadro-tab-individual");
        if (btnT) {
            btnT.classList.toggle("ativa", quadroMedalhasAbaAtual === "turmas");
            btnT.setAttribute("aria-selected", String(quadroMedalhasAbaAtual === "turmas"));
        }
        if (btnI) {
            btnI.classList.toggle("ativa", quadroMedalhasAbaAtual === "individual");
            btnI.setAttribute("aria-selected", String(quadroMedalhasAbaAtual === "individual"));
        }
        renderizarQuadroMedalhasOlimpiadas(false);
    }

    function mudarModQuadroMedalhas(mod) {
        quadroMedalhasModAtual = mod || "todas";
        document.querySelectorAll("#quadro-medalhas-filtros .desempenho-filtro-btn").forEach(btn => {
            btn.classList.toggle("ativa", btn.dataset.mod === quadroMedalhasModAtual);
        });
        renderizarQuadroMedalhasOlimpiadas(false);
    }

    function _ordenarRankingProvaOlimpica(lista, cfg) {
        return lista.sort((a, b) => {
            if (cfg && cfg.tipo === "distancia") {
                const dt = (a.tempoTotalMs || 999999) - (b.tempoTotalMs || 999999);
                if (dt !== 0) return dt;
                if (Math.abs((b.precisao || 0) - (a.precisao || 0)) > 0.0001) return (b.precisao || 0) - (a.precisao || 0);
                return (b.acertos || 0) - (a.acertos || 0);
            }
            if ((b.acertos || 0) !== (a.acertos || 0)) return (b.acertos || 0) - (a.acertos || 0);
            if (Math.abs((b.precisao || 0) - (a.precisao || 0)) > 0.0001) return (b.precisao || 0) - (a.precisao || 0);
            return (a.tempoMedioMs || 999999) - (b.tempoMedioMs || 999999);
        });
    }

    function _deduplicarMelhorPorAtleta(lista, comparador) {
        const mapa = new Map();
        lista.forEach(item => {
            if (!item || !item.nome || !item.turma) return;
            const normNome = (typeof normalizarNome === "function") ? normalizarNome(item.nome) : String(item.nome).trim().toLowerCase();
            const key = `${normNome}__${String(item.turma).trim()}`;
            const atual = mapa.get(key);
            if (!atual || comparador(item, atual) < 0) {
                mapa.set(key, item);
            }
        });
        return Array.from(mapa.values()).sort(comparador);
    }

    function _compararMedalhistasOlimpicos(a, b) {
        if (b.ouro !== a.ouro) return b.ouro - a.ouro;
        if (b.prata !== a.prata) return b.prata - a.prata;
        if (b.bronze !== a.bronze) return b.bronze - a.bronze;
        const dp = (b.precisaoMedia || 0) - (a.precisaoMedia || 0);
        if (Math.abs(dp) > 0.0001) return dp;
        const dt = (a.tempoMedioGeralMs || 999999) - (b.tempoMedioGeralMs || 999999);
        if (Math.abs(dt) > 0.5) return dt;
        return 0;
    }

    function _temMesmasMedalhas(a, b) {
        return !!a && !!b && a.ouro === b.ouro && a.prata === b.prata && a.bronze === b.bronze;
    }

    function _computarDadosHallOlimpico(dadosBrutos, modFiltro = "todas") {
        const turmasMap = {};
        const atletasMap = {};
        const candidatosBolt = [];
        const candidatosF1 = [];
        const candidatosReiFundo = [];
        const candidatosMuralha = [];
        let totalProvasComPodio = 0;

        Object.entries(dadosBrutos || {}).forEach(([pathKey, rankingObj]) => {
            if (!pathKey || !pathKey.includes("__") || !rankingObj || typeof rankingObj !== "object") return;
            const [provaId, mod] = pathKey.split("__");
            const cfg = CORRIDA_DISTANCIAS[provaId];
            if (!cfg) return;
            if (modFiltro !== "todas" && mod !== modFiltro) return;

            const elegiveis = Object.values(rankingObj).filter(r =>
                r && r.elegivel && r.nome && String(r.turma || "").trim() !== ""
            );
            if (!elegiveis.length) return;

            const ordenada = _ordenarRankingProvaOlimpica(elegiveis.slice(), cfg);
            totalProvasComPodio++;

            // Quadro de Medalhas Olímpicas (Top 3 Geral de cada prova x modalidade)
            ordenada.slice(0, 3).forEach((atleta, idx) => {
                const turma = String(atleta.turma).trim();
                const prec = Number(atleta.precisao) || 0;
                const tempoMed = Number(atleta.tempoMedioMs) > 0
                    ? Number(atleta.tempoMedioMs)
                    : ((Number(atleta.tempoTotalMs) > 0 && Number(atleta.totalRespondidas) > 0)
                        ? (Number(atleta.tempoTotalMs) / Number(atleta.totalRespondidas))
                        : 999999);

                if (!turmasMap[turma]) {
                    turmasMap[turma] = { turma, ouro: 0, prata: 0, bronze: 0, total: 0, somaPrecisao: 0, somaTempoMedioMs: 0 };
                }
                if (idx === 0) turmasMap[turma].ouro++;
                else if (idx === 1) turmasMap[turma].prata++;
                else if (idx === 2) turmasMap[turma].bronze++;
                turmasMap[turma].total++;
                turmasMap[turma].somaPrecisao += prec;
                turmasMap[turma].somaTempoMedioMs += tempoMed;

                const normNome = (typeof normalizarNome === "function") ? normalizarNome(atleta.nome) : String(atleta.nome).trim().toLowerCase();
                const keyAtleta = `${normNome}__${turma}`;
                if (!atletasMap[keyAtleta]) {
                    atletasMap[keyAtleta] = { nome: atleta.nome, turma, ouro: 0, prata: 0, bronze: 0, total: 0, somaPrecisao: 0, somaTempoMedioMs: 0 };
                }
                if (idx === 0) atletasMap[keyAtleta].ouro++;
                else if (idx === 1) atletasMap[keyAtleta].prata++;
                else if (idx === 2) atletasMap[keyAtleta].bronze++;
                atletasMap[keyAtleta].total++;
                atletasMap[keyAtleta].somaPrecisao += prec;
                atletasMap[keyAtleta].somaTempoMedioMs += tempoMed;
            });

            // Alimenta candidatos aos 4 títulos individuais
            elegiveis.forEach(r => {
                const reg = {
                    ...r,
                    provaId,
                    provaLabel: cfg.label,
                    mod,
                    modNome: (typeof MODALIDADES !== "undefined" && MODALIDADES[mod]?.nome) ? MODALIDADES[mod].nome : mod
                };

                // 1) Usain Bolt da Tabuada (100m - menor tempo médio absoluto)
                if (provaId === "100m" && Number(reg.tempoMedioMs) > 0 && Number(reg.acertos) > 0) {
                    candidatosBolt.push(reg);
                }

                // 2) Fórmula 1 (provas de distância: Sprint 10, Meia 20, Ultra 50)
                if (cfg.tipo === "distancia" && Number(reg.tempoTotalMs) > 0 && Number(reg.totalRespondidas) > 0) {
                    reg._ritmoEfetivoMs = reg.tempoTotalMs / reg.totalRespondidas;
                    candidatosF1.push(reg);
                }

                // 3) Rei do Fundo (500m Tabuada - id interno "maratona")
                if (provaId === "maratona" && Number(reg.acertos) > 0) {
                    candidatosReiFundo.push(reg);
                }

                // 4) Muralha de Velocidade (maior precisão em alta velocidade <= 2.50s/conta, mín. 10 contas)
                if (Number(reg.tempoMedioMs) > 0 && Number(reg.tempoMedioMs) <= 2500 && Number(reg.totalRespondidas) >= 10) {
                    candidatosMuralha.push(reg);
                }
            });
        });

        const quadroTurmas = Object.values(turmasMap).map(t => ({
            ...t,
            precisaoMedia: t.total > 0 ? (t.somaPrecisao / t.total) : 0,
            tempoMedioGeralMs: t.total > 0 ? (t.somaTempoMedioMs / t.total) : 999999
        })).sort((a, b) =>
            _compararMedalhistasOlimpicos(a, b) ||
            a.turma.localeCompare(b.turma, "pt-BR")
        );

        const quadroIndividual = Object.values(atletasMap).map(a => ({
            ...a,
            precisaoMedia: a.total > 0 ? (a.somaPrecisao / a.total) : 0,
            tempoMedioGeralMs: a.total > 0 ? (a.somaTempoMedioMs / a.total) : 999999
        })).sort((a, b) =>
            _compararMedalhistasOlimpicos(a, b) ||
            String(a.nome).localeCompare(String(b.nome), "pt-BR")
        );

        const cmpBolt = (a, b) =>
            (a.tempoMedioMs - b.tempoMedioMs) ||
            (b.acertos - a.acertos) ||
            (b.precisao - a.precisao);

        const cmpF1 = (a, b) =>
            (a._ritmoEfetivoMs - b._ritmoEfetivoMs) ||
            (b.totalRespondidas - a.totalRespondidas) ||
            (b.precisao - a.precisao);

        const cmpReiFundo = (a, b) =>
            (b.acertos - a.acertos) ||
            (b.precisao - a.precisao) ||
            ((a.tempoMedioMs || 999999) - (b.tempoMedioMs || 999999));

        const cmpMuralha = (a, b) =>
            (b.precisao - a.precisao) ||
            (a.tempoMedioMs - b.tempoMedioMs) ||
            (b.acertos - a.acertos);

        return {
            quadroTurmas,
            quadroIndividual,
            totalProvasComPodio,
            bolt: _deduplicarMelhorPorAtleta(candidatosBolt, cmpBolt),
            formula1: _deduplicarMelhorPorAtleta(candidatosF1, cmpF1),
            reiFundo: _deduplicarMelhorPorAtleta(candidatosReiFundo, cmpReiFundo),
            muralha: _deduplicarMelhorPorAtleta(candidatosMuralha, cmpMuralha)
        };
    }

    function _renderCardTituloOlimpico(titulo, subtitulo, icone, lista, formatadorValor, formatadorSub, nomeAluno, turmaAluno, msgVazio) {
        if (!lista || !lista.length) {
            return `
                <div class="hall-card">
                    <div class="hall-card-titulo"><span class="icone">${icone}</span> ${titulo}</div>
                    <div class="hall-card-sub">${subtitulo}</div>
                    <div class="hall-vazio">${msgVazio || "Nenhum atleta elegível nesta categoria ainda.<br>Seja o primeiro a conquistar!"}</div>
                </div>`;
        }

        const ehVoceStyle = 'border-color: var(--neon-green); box-shadow: 0 0 12px rgba(16,185,129,.4);';
        const top3 = lista.slice(0, 3);

        const itensHtml = top3.map((item, i) => {
            const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : "🥉";
            const ehVoce = nomeAluno && turmaAluno &&
                typeof normalizarNome === "function" &&
                normalizarNome(item.nome) === normalizarNome(nomeAluno) &&
                String(item.turma).trim() === String(turmaAluno).trim();
            const nomeExibido = (typeof obterNomePublico === "function") ? obterNomePublico(item.nome) : item.nome;

            return `
                <li class="hall-item" ${ehVoce ? `style="${ehVoceStyle}"` : ""}>
                    <span class="hall-item-pos">${medal}</span>
                    <span class="hall-item-nome">${escaparHtml(nomeExibido)}${ehVoce ? ' <span style="color:var(--neon-green);font-weight:800;">← Você</span>' : ''}<small>${formatadorSub(item)}</small></span>
                    <span class="hall-item-valor">${formatadorValor(item)}</span>
                </li>`;
        }).join("");

        let linhaPos = `<div class="hall-card-posicao sem-dados"><span class="icone">👤</span><span>Você ainda não tem marca elegível nesta categoria.</span></div>`;
        if (nomeAluno && turmaAluno && typeof normalizarNome === "function") {
            const idx = lista.findIndex(item =>
                normalizarNome(item.nome) === normalizarNome(nomeAluno) &&
                String(item.turma).trim() === String(turmaAluno).trim()
            );
            if (idx === 0) {
                linhaPos = `<div class="hall-card-posicao lider"><span class="icone">👑</span><span>Você é o <strong>1º lugar geral!</strong></span></div>`;
            } else if (idx > 0) {
                linhaPos = `<div class="hall-card-posicao"><span class="icone">📊</span><span>Sua posição: <strong>${idx + 1}º</strong> de ${lista.length}</span></div>`;
            }
        }

        return `
            <div class="hall-card">
                <div class="hall-card-titulo"><span class="icone">${icone}</span> ${titulo}</div>
                <div class="hall-card-sub">${subtitulo}</div>
                <ul class="hall-lista">${itensHtml}</ul>
                ${linhaPos}
            </div>`;
    }

    function _renderQuadroMedalhasTurmasHtml(quadroTurmas, totalProvasComPodio, turmaAluno) {
        if (!quadroTurmas || !quadroTurmas.length) {
            return `
                <div class="hall-card" style="margin-bottom:14px;">
                    <div class="hall-card-titulo"><span class="icone">🏫</span> Quadro Geral de Medalhas por Turma</div>
                    <div class="hall-card-sub">Soma das medalhas (🥇, 🥈, 🥉) conquistadas pelos alunos no Ranking Geral das provas oficiais.</div>
                    <div class="hall-vazio">Nenhuma medalha olímpica distribuída ainda.<br>Complete uma corrida com ≥ 80% de precisão para pontuar para sua turma!</div>
                </div>`;
        }

        let posAtual = 1;
        const linhas = quadroTurmas.map((t, idx) => {
            if (idx > 0 && _compararMedalhistasOlimpicos(quadroTurmas[idx - 1], t) !== 0) {
                posAtual = idx + 1;
            }
            const empateMedalhas = _temMesmasMedalhas(quadroTurmas[idx - 1], t) || _temMesmasMedalhas(t, quadroTurmas[idx + 1]);
            const empateTotal = (idx > 0 && _compararMedalhistasOlimpicos(quadroTurmas[idx - 1], t) === 0) ||
                                (idx < quadroTurmas.length - 1 && _compararMedalhistasOlimpicos(t, quadroTurmas[idx + 1]) === 0);
            const posTxt = posAtual === 1 ? "🥇" : posAtual === 2 ? "🥈" : posAtual === 3 ? "🥉" : `${posAtual}º`;
            const ehMinha = turmaAluno && String(t.turma).trim() === String(turmaAluno).trim();
            const desempateSub = empateMedalhas
                ? `<span style="display:block; font-size:10.5px; color:var(--text-muted); font-weight:600; margin-top:2px;">Desempate: ${(t.precisaoMedia * 100).toFixed(1)}% prec. · ${(t.tempoMedioGeralMs / 1000).toFixed(2)}s/conta${empateTotal ? ' (emp.)' : ''}</span>`
                : "";
            return `
                <tr ${ehMinha ? 'style="background:rgba(16,185,129,0.14); font-weight:800;"' : ""}>
                    <td style="padding:8px 6px; text-align:center;">${posTxt}</td>
                    <td style="padding:8px 6px; text-align:left;">Turma ${escaparHtml(t.turma)}${ehMinha ? ' <span style="color:var(--neon-green);font-size:11px;">← Sua</span>' : ''}${desempateSub}</td>
                    <td style="padding:8px 6px; text-align:center; color:#fbbf24; font-weight:900;">${t.ouro}</td>
                    <td style="padding:8px 6px; text-align:center; color:#cbd5e1; font-weight:800;">${t.prata}</td>
                    <td style="padding:8px 6px; text-align:center; color:#f59e0b; font-weight:800;">${t.bronze}</td>
                    <td style="padding:8px 6px; text-align:center; color:var(--neon-cyan); font-weight:900;">${t.total}</td>
                </tr>`;
        }).join("");

        return `
            <div class="hall-card" style="margin-bottom:14px;">
                <div class="hall-card-titulo"><span class="icone">🏫</span> Quadro Geral de Medalhas por Turma</div>
                <div class="hall-card-sub">Critério: 🥇 Ouro → 🥈 Prata → 🥉 Bronze → Precisão → Tempo · ${totalProvasComPodio} ${totalProvasComPodio === 1 ? "prova apurada" : "provas apuradas"}.</div>
                <div style="overflow-x:auto; margin-top:8px;">
                    <table style="width:100%; border-collapse:collapse; font-size:13px; font-variant-numeric:tabular-nums;">
                        <thead>
                            <tr style="border-bottom:1px solid rgba(148,163,184,0.25); color:var(--text-muted); font-size:11.5px;">
                                <th style="padding:6px; text-align:center;">Pos</th>
                                <th style="padding:6px; text-align:left;">Turma</th>
                                <th style="padding:6px; text-align:center;" title="Ouro">🥇</th>
                                <th style="padding:6px; text-align:center;" title="Prata">🥈</th>
                                <th style="padding:6px; text-align:center;" title="Bronze">🥉</th>
                                <th style="padding:6px; text-align:center;">Total</th>
                            </tr>
                        </thead>
                        <tbody>${linhas}</tbody>
                    </table>
                </div>
            </div>`;
    }

    function _renderQuadroMedalhasIndividualHtml(quadroIndividual, totalProvasComPodio, nomeAluno, turmaAluno) {
        if (!quadroIndividual || !quadroIndividual.length) {
            return `
                <div class="hall-card" style="margin-bottom:14px;">
                    <div class="hall-card-titulo"><span class="icone">👤</span> Quadro Geral de Medalhas Individual</div>
                    <div class="hall-card-sub">Medalhas (🥇, 🥈, 🥉) conquistadas no Top 3 Geral de cada prova e modalidade.</div>
                    <div class="hall-vazio">Nenhum participante conquistou medalha olímpica ainda.<br>Entre no Top 3 Geral de uma corrida (≥ 80% de precisão) para aparecer aqui!</div>
                </div>`;
        }

        let posAtual = 1;
        const posicoes = quadroIndividual.map((a, idx) => {
            if (idx > 0 && _compararMedalhistasOlimpicos(quadroIndividual[idx - 1], a) !== 0) {
                posAtual = idx + 1;
            }
            return posAtual;
        });

        const linhas = quadroIndividual.map((a, idx) => {
            const pos = posicoes[idx];
            const empateMedalhas = _temMesmasMedalhas(quadroIndividual[idx - 1], a) || _temMesmasMedalhas(a, quadroIndividual[idx + 1]);
            const empateTotal = (idx > 0 && _compararMedalhistasOlimpicos(quadroIndividual[idx - 1], a) === 0) ||
                                (idx < quadroIndividual.length - 1 && _compararMedalhistasOlimpicos(a, quadroIndividual[idx + 1]) === 0);
            const posTxt = pos === 1 ? "🥇" : pos === 2 ? "🥈" : pos === 3 ? "🥉" : `${pos}º`;
            const ehVoce = nomeAluno && turmaAluno &&
                typeof normalizarNome === "function" &&
                normalizarNome(a.nome) === normalizarNome(nomeAluno) &&
                String(a.turma).trim() === String(turmaAluno).trim();
            const nomeExibido = (typeof obterNomePublico === "function") ? obterNomePublico(a.nome) : a.nome;
            const desempateSub = empateMedalhas
                ? `<span style="display:block; font-size:10.5px; color:var(--text-muted); font-weight:600; margin-top:2px;">Desempate: ${(a.precisaoMedia * 100).toFixed(1)}% prec. · ${(a.tempoMedioGeralMs / 1000).toFixed(2)}s/conta${empateTotal ? ' (emp.)' : ''}</span>`
                : "";
            return `
                <tr ${ehVoce ? 'style="background:rgba(16,185,129,0.14); font-weight:800;"' : ""}>
                    <td style="padding:8px 6px; text-align:center;">${posTxt}</td>
                    <td style="padding:8px 6px; text-align:left;">${escaparHtml(nomeExibido)}${ehVoce ? ' <span style="color:var(--neon-green);font-size:11px;">← Você</span>' : ''}${desempateSub}</td>
                    <td style="padding:8px 6px; text-align:center; color:var(--text-muted); font-size:12px;">${escaparHtml(a.turma)}</td>
                    <td style="padding:8px 6px; text-align:center; color:#fbbf24; font-weight:900;">${a.ouro}</td>
                    <td style="padding:8px 6px; text-align:center; color:#cbd5e1; font-weight:800;">${a.prata}</td>
                    <td style="padding:8px 6px; text-align:center; color:#f59e0b; font-weight:800;">${a.bronze}</td>
                    <td style="padding:8px 6px; text-align:center; color:var(--neon-cyan); font-weight:900;">${a.total}</td>
                </tr>`;
        }).join("");

        let resumoHtml = "";
        if (nomeAluno && turmaAluno && typeof normalizarNome === "function") {
            const idxMeu = quadroIndividual.findIndex(a =>
                normalizarNome(a.nome) === normalizarNome(nomeAluno) &&
                String(a.turma).trim() === String(turmaAluno).trim()
            );
            if (idxMeu !== -1) {
                const meu = quadroIndividual[idxMeu];
                const posMinha = posicoes[idxMeu];
                resumoHtml = `<div style="margin:8px 0 10px; padding:10px 12px; border-radius:10px; background:rgba(16,185,129,0.12); border:1px solid rgba(16,185,129,0.35); font-size:12.5px; color:#d1fae5;">
                    🏅 Sua posição individual: <strong>${posMinha}º lugar</strong> · ${meu.ouro}🥇 ${meu.prata}🥈 ${meu.bronze}🥉 (Total: <strong>${meu.total}</strong>)
                </div>`;
            } else {
                resumoHtml = `<div style="margin:8px 0 10px; padding:10px 12px; border-radius:10px; background:rgba(148,163,184,0.1); border:1px solid rgba(148,163,184,0.25); font-size:12.5px; color:var(--text-secondary);">
                    👤 Você ainda não conquistou medalhas no Top 3 Geral neste filtro. Continue correndo!
                </div>`;
            }
        }

        return `
            <div class="hall-card" style="margin-bottom:14px;">
                <div class="hall-card-titulo"><span class="icone">👤</span> Quadro Geral de Medalhas Individual</div>
                <div class="hall-card-sub">Critério: 🥇 Ouro → 🥈 Prata → 🥉 Bronze → Precisão → Tempo · ${totalProvasComPodio} ${totalProvasComPodio === 1 ? "prova apurada" : "provas apuradas"}.</div>
                ${resumoHtml}
                <div style="overflow-x:auto; margin-top:6px;">
                    <table style="width:100%; border-collapse:collapse; font-size:13px; font-variant-numeric:tabular-nums;">
                        <thead>
                            <tr style="border-bottom:1px solid rgba(148,163,184,0.25); color:var(--text-muted); font-size:11.5px;">
                                <th style="padding:6px; text-align:center;">Pos</th>
                                <th style="padding:6px; text-align:left;">Participante</th>
                                <th style="padding:6px; text-align:center;">Turma</th>
                                <th style="padding:6px; text-align:center;" title="Ouro">🥇</th>
                                <th style="padding:6px; text-align:center;" title="Prata">🥈</th>
                                <th style="padding:6px; text-align:center;" title="Bronze">🥉</th>
                                <th style="padding:6px; text-align:center;">Total</th>
                            </tr>
                        </thead>
                        <tbody>${linhas}</tbody>
                    </table>
                </div>
            </div>`;
    }

    async function _carregarDadosOlimpicosComCache(forcarReload = false) {
        const precisaBuscar = forcarReload || !_hallOlimpicoDadosCache || (Date.now() - _hallOlimpicoCacheEm) >= HALL_OLIMPICO_CACHE_MS;
        if (precisaBuscar) {
            const caminhoCorridas = (typeof CAMINHO_CORRIDAS !== "undefined") ? CAMINHO_CORRIDAS : "copa_corridas";
            const snap = await database.ref(caminhoCorridas).once("value");
            _hallOlimpicoDadosCache = snap.val() || {};
            _hallOlimpicoCacheEm = Date.now();
        }
        return _hallOlimpicoDadosCache;
    }

    async function renderizarQuadroMedalhasOlimpiadas(forcarReload = false) {
        const container = document.getElementById("quadro-medalhas-conteudo");
        if (!container) return;

        const btnT = document.getElementById("btn-quadro-tab-turmas");
        const btnI = document.getElementById("btn-quadro-tab-individual");
        if (btnT) {
            btnT.classList.toggle("ativa", quadroMedalhasAbaAtual === "turmas");
            btnT.setAttribute("aria-selected", String(quadroMedalhasAbaAtual === "turmas"));
        }
        if (btnI) {
            btnI.classList.toggle("ativa", quadroMedalhasAbaAtual === "individual");
            btnI.setAttribute("aria-selected", String(quadroMedalhasAbaAtual === "individual"));
        }

        document.querySelectorAll("#quadro-medalhas-filtros .desempenho-filtro-btn").forEach(btn => {
            btn.classList.toggle("ativa", btn.dataset.mod === quadroMedalhasModAtual);
        });

        if (forcarReload || !_hallOlimpicoDadosCache || (Date.now() - _hallOlimpicoCacheEm) >= HALL_OLIMPICO_CACHE_MS) {
            container.innerHTML = `<div class="desempenho-loading">⏳ Apurando medalhas olímpicas…</div>`;
        }

        try {
            const dadosBrutos = await _carregarDadosOlimpicosComCache(forcarReload);
            const modFiltro = quadroMedalhasModAtual || "todas";
            const dados = _computarDadosHallOlimpico(dadosBrutos, modFiltro);
            const nomeAluno = (typeof obterNomeSalvoAluno === "function") ? obterNomeSalvoAluno() : null;
            const turmaAluno = (typeof obterTurmaSalvaAluno === "function") ? obterTurmaSalvaAluno() : null;

            container.innerHTML = (quadroMedalhasAbaAtual === "individual")
                ? _renderQuadroMedalhasIndividualHtml(dados.quadroIndividual, dados.totalProvasComPodio, nomeAluno, turmaAluno)
                : _renderQuadroMedalhasTurmasHtml(dados.quadroTurmas, dados.totalProvasComPodio, turmaAluno);
        } catch(e) {
            console.warn("[Quadro Medalhas] Erro ao carregar corridas:", e);
            container.innerHTML = `<div class="desempenho-empty-msg">Não foi possível carregar o Quadro de Medalhas agora.<br>Tente novamente em alguns instantes.</div>`;
        }
    }

    function abrirModalComoFuncionaQuadroMedalhas() {
        const modal = document.getElementById("modal-explicacao-quadro-medalhas");
        const corpo = document.getElementById("modal-explicacao-quadro-medalhas-corpo");
        if (!modal || !corpo) return;
        corpo.innerHTML = `
            <div class="corrida-desc-titulo"><span aria-hidden="true">🏅</span> Como funciona o Quadro de Medalhas</div>
            <p>O Quadro de Medalhas reúne os pódios oficiais do <strong>Ranking Geral</strong> em todas as provas das Olimpíadas (6 provas × 3 modalidades = 18 disputas).</p>
            <div class="corrida-desc-subtitulo">🥇 Distribuição das Medalhas</div>
            <p>Em cada prova e modalidade, o <strong>1º lugar geral</strong> ganha <strong>🥇 Ouro</strong>, o <strong>2º lugar geral</strong> ganha <strong>🥈 Prata</strong> e o <strong>3º lugar geral</strong> ganha <strong>🥉 Bronze</strong>.</p>
            <div class="corrida-desc-subtitulo">🏫 Geral por Turma vs. 👤 Individual</div>
            <ul>
                <li><strong>🏫 Geral por Turma:</strong> soma todas as medalhas gerais conquistadas pelos integrantes de cada sala.</li>
                <li><strong>👤 Individual:</strong> mostra o ranking dos maiores medalhistas individuais de toda a escola.</li>
            </ul>
            <p><strong>Critério de classificação:</strong> vence quem tiver mais 🥇 Ouros → 🥈 Pratas → 🥉 Bronzes. Em caso de empate nas medalhas, desempata pela <strong>maior precisão média</strong> e, persistindo, pelo <strong>menor tempo médio por conta</strong> (se ainda empatar, ficam na mesma posição).</p>
            <p><strong>Regra de elegibilidade:</strong> apenas corridas concluídas com <strong>≥ 80% de precisão</strong> contam para o pódio.</p>
        `;
        modal.classList.remove("hidden");
        setTimeout(() => { modal.querySelector(".modal-close")?.focus(); }, 50);
    }

    function fecharModalComoFuncionaQuadroMedalhas(e) {
        if (e && e.target && e.target.closest(".modal-card")) return;
        document.getElementById("modal-explicacao-quadro-medalhas")?.classList.add("hidden");
        document.getElementById("btn-como-funciona-quadro-medalhas")?.focus();
    }

   
function _obterCaminhoRecordesOpsOlimpicas() {
        return (typeof CAMINHO_OLIMPIADAS_RECORDES_OPS !== "undefined")
            ? CAMINHO_OLIMPIADAS_RECORDES_OPS
            : "copa_olimpiadas/recordes_operacoes";
    }

    async function _carregarRecordesOperacoesOlimpicas(forcarReload = false) {
        if (typeof database === "undefined" || !database) return {};
        const precisaBuscar = forcarReload || !_hallOlimpicoRecordesOpsCache || (Date.now() - _hallOlimpicoRecordesOpsCacheEm) >= HALL_OLIMPICO_CACHE_MS;
        if (precisaBuscar) {
            const snap = await database.ref(_obterCaminhoRecordesOpsOlimpicas()).once("value");
            _hallOlimpicoRecordesOpsCache = snap.val() || {};
            _hallOlimpicoRecordesOpsCacheEm = Date.now();
        }
        return _hallOlimpicoRecordesOpsCache;
    }

    async function _processarRecordesOperacoesOlimpicas(resultado) {
        if (!resultado || resultado.isTreino || !resultado.elegivel) return [];
        if (!Array.isArray(resultado.historicoContas) || resultado.historicoContas.length === 0) return [];
        if (typeof database === "undefined" || !database) return [];

        // Agrupa pelo menor tempo válido de acerto (>= 300ms anti-toque acidental)
        const melhoresDaCorrida = {};
        resultado.historicoContas.forEach(c => {
            if (!c || !c.acertou || !c.fA || !c.fB) return;
            const tempoMs = Math.round(Number(c.tempoMs) || 0);
            if (tempoMs < 300) return;
            const fA = Number(c.fA);
            const fB = Number(c.fB);
            if (fA < 1 || fA > 10 || fB < 1 || fB > 10) return;
            const opKey = `${fA}x${fB}`;
            if (!melhoresDaCorrida[opKey] || tempoMs < melhoresDaCorrida[opKey].tempoMs) {
                melhoresDaCorrida[opKey] = {
                    op: opKey,
                    fA,
                    fB,
                    tempoMs,
                    nome: resultado.nome,
                    turma: resultado.turma,
                    provaId: resultado.distanciaId,
                    provaLabel: resultado.distanciaLabel || (CORRIDA_DISTANCIAS[resultado.distanciaId]?.label || resultado.distanciaId),
                    modalidade: resultado.modalidade,
                    data: resultado.data || new Date().toISOString()
                };
            }
        });

        const chavesCandidatas = Object.keys(melhoresDaCorrida);
        if (!chavesCandidatas.length) return [];

        const caminhoOps = _obterCaminhoRecordesOpsOlimpicas();
        const refBase = database.ref(caminhoOps);
        const snapAtual = await refBase.once("value");
        const mapaAtual = snapAtual.val() || {};

        const batidos = [];
        chavesCandidatas.forEach(opKey => {
            const cand = melhoresDaCorrida[opKey];
            const atual = mapaAtual[opKey];
            const atualMs = atual && Number(atual.tempoMs) > 0 ? Number(atual.tempoMs) : null;
            if (atualMs === null || cand.tempoMs < atualMs) {
                batidos.push({ opKey, cand, atual });
            }
        });

        if (!batidos.length) return [];

        const conquistados = [];
        await Promise.all(batidos.map(async ({ opKey, cand, atual }) => {
            try {
                const txRes = await refBase.child(opKey).transaction(cur => {
                    const curMs = cur && Number(cur.tempoMs) > 0 ? Number(cur.tempoMs) : null;
                    if (curMs !== null && curMs <= cand.tempoMs) {
                        return; // Outro atleta foi ainda mais rápido no mesmo instante
                    }
                    return cand;
                });
                if (txRes && txRes.committed) {
                    const dadosGravados = txRes.snapshot.val() || cand;
                    mapaAtual[opKey] = dadosGravados;
                    const mesmoDono = atual && atual.nome &&
                        normalizarNome(atual.nome) === normalizarNome(cand.nome) &&
                        String(atual.turma || "") === String(cand.turma || "");
                    conquistados.push({
                        ...cand,
                        anteriorNome: atual?.nome || null,
                        anteriorTurma: atual?.turma || null,
                        anteriorTempoMs: atual?.tempoMs || null,
                        mesmoDono: !!mesmoDono
                    });
                }
            } catch(e) {
                console.warn(`[Recorde Op] Falha na transação de ${opKey}:`, e);
            }
        }));

        if (conquistados.length > 0) {
            _hallOlimpicoRecordesOpsCache = mapaAtual;
            _hallOlimpicoRecordesOpsCacheEm = Date.now();
            _exibirBannerRecordesOperacoesOlimpicas(conquistados, mapaAtual, resultado.nome, resultado.turma);
        }

        return conquistados;
    }

    function _exibirBannerRecordesOperacoesOlimpicas(conquistados, mapaAtual, nomeAluno, turmaAluno) {
        if (!Array.isArray(conquistados) || !conquistados.length) return;
        const elegEl = document.getElementById("corrida-resultado-eleg");
        if (!elegEl || !elegEl.parentNode) return;

        document.getElementById("corrida-recordes-ops-banner")?.remove();

        const normNome = normalizarNome(nomeAluno || "");
        const turmaStr = String(turmaAluno || "").trim();
        let totalMeuDominio = 0;
        Object.values(mapaAtual || {}).forEach(reg => {
            if (reg && reg.nome && normalizarNome(reg.nome) === normNome && String(reg.turma || "").trim() === turmaStr) {
                totalMeuDominio++;
            }
        });

        const itensHtml = conquistados.slice(0, 5).map(rec => {
            const tempoStr = (rec.tempoMs / 1000).toFixed(2);
            let detalheAnt = "primeiro recorde da escola!";
            if (rec.anteriorTempoMs) {
                const antStr = (rec.anteriorTempoMs / 1000).toFixed(2);
                if (rec.mesmoDono) {
                    detalheAnt = `melhorou seu próprio recorde (${antStr}s → ${tempoStr}s)`;
                } else if (rec.anteriorNome) {
                    const antPub = (typeof obterNomePublico === "function") ? obterNomePublico(rec.anteriorNome) : rec.anteriorNome;
                    detalheAnt = `superou ${escaparHtml(antPub)} (${antStr}s)`;
                }
            }
            return `<div style="font-size:12.5px; color:#fef3c7; margin-top:4px;">⚡ <strong>${rec.fA} × ${rec.fB} = ${rec.fA * rec.fB}</strong> em <strong>${tempoStr}s</strong> <small style="color:#fde68a;">(${detalheAnt})</small></div>`;
        }).join("");

        const extraTxt = conquistados.length > 5
            ? `<div style="font-size:11.5px; color:#fde68a; margin-top:4px;">…e mais ${conquistados.length - 5} recorde(s) batido(s) nesta corrida!</div>`
            : "";

        const banner = document.createElement("div");
        banner.id = "corrida-recordes-ops-banner";
        banner.style.cssText = "margin-top:10px; padding:14px; border-radius:12px; border:1px solid rgba(251,191,36,0.55); background:linear-gradient(135deg, rgba(245,158,11,0.16), rgba(168,85,247,0.14)); text-align:left;";
        banner.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                <span style="font-size:13.5px; font-weight:900; color:#fde047;">👑 ${conquistados.length === 1 ? "Novo Recorde no Mapa de Velocidade!" : `${conquistados.length} Novos Recordes no Mapa de Velocidade!`}</span>
                <span style="font-size:11.5px; font-weight:900; color:#e9d5ff; background:rgba(168,85,247,0.28); border:1px solid rgba(168,85,247,0.5); padding:3px 9px; border-radius:999px;">Você domina ${totalMeuDominio}% (${totalMeuDominio}/100)</span>
            </div>
            ${itensHtml}
            ${extraTxt}
        `;

        elegEl.insertAdjacentElement("afterend", banner);
        try { if (typeof somNovoRecorde === "function") somNovoRecorde(); } catch(e) {}
    }

    function _computarRankingDominioOps(recordesObj) {
        const porAtleta = new Map();
        let totalOcupadas = 0;

        for (let a = 1; a <= 10; a++) {
            for (let b = 1; b <= 10; b++) {
                const reg = recordesObj ? recordesObj[`${a}x${b}`] : null;
                if (!reg || !reg.nome || !reg.tempoMs) continue;
                totalOcupadas++;
                const turma = String(reg.turma || "").trim();
                const normNome = (typeof normalizarNome === "function") ? normalizarNome(reg.nome) : String(reg.nome).trim().toLowerCase();
                const key = `${normNome}__${turma}`;
                if (!porAtleta.has(key)) {
                    porAtleta.set(key, {
                        nome: reg.nome,
                        turma,
                        qtd: 0,
                        somaTempoMs: 0,
                        ops: []
                    });
                }
                const entry = porAtleta.get(key);
                entry.qtd++;
                entry.somaTempoMs += Number(reg.tempoMs) || 0;
                entry.ops.push(`${a}×${b}`);
            }
        }

        const ranking = Array.from(porAtleta.values()).map(a => ({
            ...a,
            pct: a.qtd,
            mediaTempoMs: a.qtd > 0 ? (a.somaTempoMs / a.qtd) : 999999
        })).sort((a, b) =>
            (b.qtd - a.qtd) ||
            (a.mediaTempoMs - b.mediaTempoMs) ||
            String(a.nome).localeCompare(String(b.nome), "pt-BR")
        );

        return { ranking, totalOcupadas };
    }

    function _formatarNomeCurtoMural(nome) {
        const pub = (typeof obterNomePublico === "function") ? obterNomePublico(nome) : String(nome || "");
        const partes = pub.trim().split(/\s+/).filter(Boolean);
        if (!partes.length) return "";
        if (partes.length === 1) return partes[0].slice(0, 9);
        const primeiro = partes[0].slice(0, 8);
        const inicialUlt = partes[partes.length - 1].charAt(0).toUpperCase();
        return `${primeiro} ${inicialUlt}.`;
    }

    function _renderizarDetalheCelulaMuralHtml(opKey, recordesObj) {
        if (!opKey) {
            return `<div style="font-size:12px; color:var(--text-muted); text-align:center; padding:8px;">👆 Toque em qualquer quadradinho da grade para ver quem é o dono do recorde!</div>`;
        }
        const [a, b] = opKey.split("x").map(Number);
        const reg = recordesObj ? recordesObj[opKey] : null;
        if (!reg || !reg.nome) {
            return `<div style="font-size:12.5px; color:#cbd5e1; text-align:center; padding:8px;">
                ⚪ <strong>${a} × ${b} = ${a * b}</strong> ainda não tem recordista oficial!<br>
                <small style="color:var(--text-muted);">Corra qualquer prova oficial com ≥ 80% de precisão para conquistar essa casa.</small>
            </div>`;
        }
        const nomeExibido = (typeof obterNomePublico === "function") ? obterNomePublico(reg.nome) : reg.nome;
        const modNome = (typeof MODALIDADES !== "undefined" && MODALIDADES[reg.modalidade]?.nome)
            ? MODALIDADES[reg.modalidade].nome
            : (reg.modalidade || "");
        const tempoStr = (Number(reg.tempoMs) / 1000).toFixed(2);
        return `<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding:4px 2px;">
            <div>
                <div style="font-size:14px; font-weight:900; color:#fde047;">👑 ${a} × ${b} = ${a * b} · ${tempoStr}s</div>
                <div style="font-size:12.5px; color:#f8fafc; margin-top:2px;">Recordista: <strong>${escaparHtml(nomeExibido)}</strong> <small style="color:var(--text-muted);">(Turma ${escaparHtml(reg.turma)})</small></div>
            </div>
            <div style="font-size:11px; color:#94a3b8; text-align:right;">
                <div>${escaparHtml(reg.provaLabel || reg.provaId || "Prova oficial")}</div>
                <div>${escaparHtml(modNome)}</div>
            </div>
        </div>`;
    }

    function selecionarCelulaMuralOlimpico(opKey) {
        _muralOpSelecionada = opKey;
        const detalheEl = document.getElementById("mural-op-detalhe-box");
        if (detalheEl) {
            detalheEl.innerHTML = _renderizarDetalheCelulaMuralHtml(opKey, _hallOlimpicoRecordesOpsCache || {});
        }
        document.querySelectorAll("#mural-ops-olimp-grid .mural-op-cel").forEach(td => {
            td.style.outline = (td.dataset.op === opKey) ? "2px solid #38bdf8" : "";
            td.style.outlineOffset = (td.dataset.op === opKey) ? "-2px" : "";
        });
    }

function _renderMuralRecordesOperacoesHtml(recordesObj, nomeAluno, turmaAluno) {
        const { ranking, totalOcupadas } = _computarRankingDominioOps(recordesObj);
        const normNomeAluno = (nomeAluno && typeof normalizarNome === "function") ? normalizarNome(nomeAluno) : null;
        const turmaStrAluno = turmaAluno ? String(turmaAluno).trim() : null;

        // 1) Card de Ranking "% de Domínio do Mapa" (Individual)
        let rankingHtml = "";
        if (!ranking.length) {
            rankingHtml = `<div class="hall-vazio">Nenhum recorde por operação registrado ainda.<br>Complete uma prova oficial elegível (≥ 80% de precisão) para estrear no Mural!</div>`;
        } else {
            const top5 = ranking.slice(0, 5);
            const ehVoceStyle = 'border-color: var(--neon-green); box-shadow: 0 0 12px rgba(16,185,129,.4);';
            const itensHtml = top5.map((item, i) => {
                const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}º`;
                const ehVoce = normNomeAluno && turmaStrAluno &&
                    normalizarNome(item.nome) === normNomeAluno &&
                    item.turma === turmaStrAluno;
                const nomePub = (typeof obterNomePublico === "function") ? obterNomePublico(item.nome) : item.nome;
                const medStr = (item.mediaTempoMs / 1000).toFixed(2);

                return `<li class="hall-item" ${ehVoce ? `style="${ehVoceStyle}"` : ""}>
                    <span class="hall-item-pos">${medal}</span>
                    <span class="hall-item-nome">${escaparHtml(nomePub)}${ehVoce ? ' <span style="color:var(--neon-green);font-weight:800;">← Você</span>' : ''}<small>Turma ${escaparHtml(item.turma)} · ${item.qtd}/100 operações · média ${medStr}s</small></span>
                    <span class="hall-item-valor" style="color:var(--neon-gold);">${item.pct}%</span>
                </li>`;
            }).join("");

            let posMeuHtml = `<div class="hall-card-posicao sem-dados"><span class="icone">👤</span><span>Você ainda não detém recordes no mapa de velocidade (0%).</span></div>`;
            if (normNomeAluno && turmaStrAluno) {
                const idx = ranking.findIndex(item => normalizarNome(item.nome) === normNomeAluno && item.turma === turmaStrAluno);
                if (idx === 0) {
                    const meu = ranking[0];
                    posMeuHtml = `<div class="hall-card-posicao lider"><span class="icone">👑</span><span>Você é o <strong>1º Dono do Mapa!</strong> Domina <strong>${meu.pct}%</strong> (${meu.qtd}/100 operações)</span></div>`;
                } else if (idx > 0) {
                    const meu = ranking[idx];
                    posMeuHtml = `<div class="hall-card-posicao"><span class="icone">📊</span><span>Sua posição: <strong>${idx + 1}º</strong> de ${ranking.length} · <strong>${meu.pct}%</strong> (${meu.qtd}/100 operações)</span></div>`;
                }
            }

            const linhaLivreOlimpAlunos = (totalOcupadas < 100)
                ? `<li class="hall-item" style="opacity:0.85; border:1px dashed rgba(148,163,184,0.35); background:rgba(15,23,42,0.4);">
                    <span class="hall-item-pos" style="font-size:13px; opacity:0.7;">⚪</span>
                    <span class="hall-item-nome" style="color:var(--text-muted);">Sem Recordista <small>${100 - totalOcupadas}/100 operações livres para conquista</small></span>
                    <span class="hall-item-valor" style="color:var(--text-muted); font-weight:800;">${100 - totalOcupadas}%</span>
                </li>`
                : "";

            rankingHtml = `<ul class="hall-lista">${itensHtml}${linhaLivreOlimpAlunos}</ul>${posMeuHtml}`;
        }

        const cardDominio = `
            <div class="hall-card" style="margin-top:16px;">
                <div class="hall-card-titulo"><span class="icone">👑</span> Donos do Mapa em Velocidade (%)</div>
                <div class="hall-card-sub">Percentual das 100 operações (1×1 a 10×10) em que cada atleta possui o menor tempo oficial da escola (${totalOcupadas}/100 conquistadas).</div>
                ${rankingHtml}
            </div>
        `;

        // 2) Grade Visual 10x10 dos Recordistas por Operação
        let tabela = `<table id="mural-ops-olimp-grid" class="mapa-grid" style="min-width:640px;"><thead><tr><th></th>`;
        for (let b = 1; b <= 10; b++) tabela += `<th>${b}</th>`;
        tabela += `</tr></thead><tbody>`;

        for (let a = 1; a <= 10; a++) {
            tabela += `<tr><th>${a}</th>`;
            for (let b = 1; b <= 10; b++) {
                const opKey = `${a}x${b}`;
                const reg = recordesObj ? recordesObj[opKey] : null;
                const temReg = !!(reg && reg.nome && reg.tempoMs);
                const ehMeu = temReg && normNomeAluno && turmaStrAluno &&
                    normalizarNome(reg.nome) === normNomeAluno &&
                    String(reg.turma || "").trim() === turmaStrAluno;

                let bg = "rgba(15,23,42,0.5)";
                let bd = "rgba(148,163,184,0.16)";
                let corTempo = "#64748b";
                let conteudo = `<div style="font-size:10px; font-weight:700; color:#64748b;">${a}×${b}</div><div style="font-size:9px; color:#475569;">—</div>`;

                if (temReg) {
                    const tempoStr = (Number(reg.tempoMs) / 1000).toFixed(2) + "s";
                    const nomeCurto = _formatarNomeCurtoMural(reg.nome);
                    if (ehMeu) {
                        bg = "rgba(251,191,36,0.18)";
                        bd = "rgba(251,191,36,0.65)";
                        corTempo = "#fde047";
                    } else {
                        bg = "rgba(56,189,248,0.11)";
                        bd = "rgba(56,189,248,0.32)";
                        corTempo = "#7dd3fc";
                    }
                    conteudo = `
                        <div style="font-size:9.5px; font-weight:800; color:#94a3b8; line-height:1.1;">${a}×${b}</div>
                        <div style="font-size:10.5px; font-weight:900; color:${corTempo}; line-height:1.15;">${tempoStr}</div>
                        <div style="font-size:8.5px; font-weight:700; color:#e2e8f0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:56px; margin:0 auto;">${escaparHtml(nomeCurto)}</div>
                    `;
                }

                const outline = (_muralOpSelecionada === opKey) ? "outline:2px solid #38bdf8; outline-offset:-2px;" : "";
                tabela += `<td class="mural-op-cel" data-op="${opKey}" onclick="selecionarCelulaMuralOlimpico('${opKey}')" style="cursor:pointer; padding:4px 2px; text-align:center; background:${bg}; border:1px solid ${bd}; border-radius:6px; vertical-align:middle; ${outline}" title="${temReg ? `${a}×${b}: ${(Number(reg.tempoMs)/1000).toFixed(2)}s (${escaparHtml(reg.nome)})` : `${a}×${b}: sem recorde`}">${conteudo}</td>`;
            }
            tabela += `</tr>`;
        }
        tabela += `</tbody></table>`;

        const cardMural = `
            <div class="hall-card" style="margin-top:16px;">
                <div class="hall-card-titulo"><span class="icone">⚡</span> Mural de Velocidade 10×10 (Mais Rápidos por Operação)</div>
                <div class="hall-card-sub">Menor tempo registrado em provas oficiais elegíveis (≥ 80% de precisão). Toque em uma conta para ver os detalhes.</div>
                <div style="display:flex; gap:10px; flex-wrap:wrap; margin:8px 0 10px; font-size:11px; color:#cbd5e1;">
                    <span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:rgba(251,191,36,0.45);border:1px solid #fbbf24;margin-right:4px;"></span>Seu recorde</span>
                    <span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:rgba(56,189,248,0.28);border:1px solid #38bdf8;margin-right:4px;"></span>Recorde de colega</span>
                    <span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:rgba(15,23,42,0.7);border:1px solid rgba(148,163,184,0.3);margin-right:4px;"></span>Sem dono ainda</span>
                </div>
                <div id="mural-op-detalhe-box" style="background:rgba(15,23,42,0.65); border:1px solid rgba(56,189,248,0.28); border-radius:10px; padding:10px 12px; margin-bottom:10px;">
                    ${_renderizarDetalheCelulaMuralHtml(_muralOpSelecionada, recordesObj)}
                </div>
                <div class="mapa-grid-wrapper">${tabela}</div>
            </div>
        `;

        // 3) Card de Turmas na Velocidade (%)
        const porTurmaVel = new Map();
        for (let a = 1; a <= 10; a++) {
            for (let b = 1; b <= 10; b++) {
                const reg = recordesObj ? recordesObj[`${a}x${b}`] : null;
                if (!reg || !reg.nome || !reg.tempoMs) continue;
                const t = String(reg.turma || "").trim();
                if (!t) continue;
                if (!porTurmaVel.has(t)) porTurmaVel.set(t, { turma: t, qtd: 0, somaMs: 0 });
                const entry = porTurmaVel.get(t);
                entry.qtd++;
                entry.somaMs += Number(reg.tempoMs) || 0;
            }
        }
        const rankTurmasVel = Array.from(porTurmaVel.values()).map(t => ({
            ...t,
            pct: t.qtd,
            mediaTempoMs: t.qtd > 0 ? (t.somaMs / t.qtd) : 999999
        })).sort((a, b) => (b.qtd - a.qtd) || (a.mediaTempoMs - b.mediaTempoMs) || a.turma.localeCompare(b.turma, "pt-BR"));

        const ehVoceStyle = 'border-color: var(--neon-green); box-shadow: 0 0 12px rgba(16,185,129,.4);';
        let htmlTurmasVel = `<div class="hall-vazio">Nenhuma turma conquistou recordes no Mural Olímpico ainda.</div>`;
        let posTurmaVel = "";
        const linhaTurmaLivreOlimp = (totalOcupadas < 100)
            ? `<li class="hall-item" style="opacity:0.85; border:1px dashed rgba(148,163,184,0.35); background:rgba(15,23,42,0.4);">
                <span class="hall-item-pos" style="font-size:13px; opacity:0.7;">⚪</span>
                <span class="hall-item-nome" style="color:var(--text-muted);">Sem Recordista <small>${100 - totalOcupadas}/100 operações ainda sem turma dona</small></span>
                <span class="hall-item-valor" style="color:var(--text-muted); font-weight:800;">${100 - totalOcupadas}%</span>
            </li>`
            : "";

        if (rankTurmasVel.length > 0) {
            htmlTurmasVel = `<ul class="hall-lista">${rankTurmasVel.slice(0, 5).map((t, i) => {
                const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}º`;
                const ehMinha = turmaStrAluno && t.turma === turmaStrAluno;
                return `<li class="hall-item" ${ehMinha ? `style="${ehVoceStyle}"` : ""}>
                    <span class="hall-item-pos">${medal}</span>
                    <span class="hall-item-nome">Turma ${escaparHtml(t.turma)}${ehMinha ? ' <span style="color:var(--neon-green);font-weight:800;">← Sua</span>' : ''}<small>${t.qtd}/100 operações · média ${(t.mediaTempoMs / 1000).toFixed(2)}s</small></span>
                    <span class="hall-item-valor" style="color:var(--neon-cyan);">${t.pct}%</span>
                </li>`;
            }).join("")}${linhaTurmaLivreOlimp}</ul>`;

            if (turmaStrAluno) {
                const idx = rankTurmasVel.findIndex(t => t.turma === turmaStrAluno);
                if (idx === 0) {
                    posTurmaVel = `<div class="hall-card-posicao lider"><span class="icone">👑</span><span>Sua turma lidera a Velocidade Olímpica com <strong>${rankTurmasVel[0].pct}%</strong>!</span></div>`;
                } else if (idx > 0) {
                    posTurmaVel = `<div class="hall-card-posicao"><span class="icone">📊</span><span>Sua turma: <strong>${idx + 1}º</strong> de ${rankTurmasVel.length} · <strong>${rankTurmasVel[idx].pct}%</strong> (${rankTurmasVel[idx].qtd}/100)</span></div>`;
                } else {
                    posTurmaVel = `<div class="hall-card-posicao sem-dados"><span class="icone">👤</span><span>Sua turma ainda não possui casas no Mural (0%).</span></div>`;
                }
            }
        }

        const cardTurmasVel = `
            <div class="hall-card" style="margin-top:16px;">
                <div class="hall-card-titulo"><span class="icone">🏫</span> Turmas na Velocidade (%)</div>
                <div class="hall-card-sub">Percentual das 100 casas do Mural Olímpico dominadas por cada turma (${totalOcupadas}/100 conquistadas).</div>
                ${htmlTurmasVel}
                ${posTurmaVel}
            </div>
        `;

        return `<div class="hall-fama-grid">${cardDominio}${cardTurmasVel}</div>${cardMural}`;
    }

async function renderizarHallDaFamaOlimpiadas(forcarReload = false) {
        const container = document.getElementById("hall-olimpiadas-conteudo");
        if (!container) return;

        if (forcarReload || !_hallOlimpicoDadosCache || (Date.now() - _hallOlimpicoCacheEm) >= HALL_OLIMPICO_CACHE_MS) {
            container.innerHTML = `<div class="desempenho-loading">⏳ Apurando recordes olímpicos…</div>`;
        }

        try {
            const caminhoMapaOlimp = (typeof CAMINHO_OLIMPIADAS_MAPA !== "undefined")
                ? CAMINHO_OLIMPIADAS_MAPA
                : "copa_olimpiadas/mapaTabuadas";

            const [dadosBrutos, recordesOps, snapMapaOlimp, tamanhosTurmas] = await Promise.all([
                _carregarDadosOlimpicosComCache(forcarReload),
                _carregarRecordesOperacoesOlimpicas(forcarReload).catch(() => ({})),
                (typeof database !== "undefined" && database) ? database.ref(caminhoMapaOlimp).once("value").catch(() => null) : Promise.resolve(null),
                (typeof obterTamanhosTurmas === "function") ? obterTamanhosTurmas() : Promise.resolve({})
            ]);
            const dados = _computarDadosHallOlimpico(dadosBrutos, "todas");
            const nomeAluno = (typeof obterNomeSalvoAluno === "function") ? obterNomeSalvoAluno() : null;
            const turmaAluno = (typeof obterTurmaSalvaAluno === "function") ? obterTurmaSalvaAluno() : null;

            // Extrai alunos e operações dominadas no Mapa Olímpico
            const mapaOlimpVal = (snapMapaOlimp && snapMapaOlimp.val()) || {};
            const alunosMapaOlimp = [];
            Object.entries(mapaOlimpVal).forEach(([chave, modsObj]) => {
                if (!modsObj || typeof modsObj !== "object") return;
                const partes = chave.split("|");
                const nomeAlunoChave = partes[0] || "Atleta";
                const turmaAlunoChave = String(partes[1] || "").trim();
                if (!turmaAlunoChave) return;

                const verdesSet = new Set();
                Object.values(modsObj).forEach(opsObj => {
                    if (!opsObj || typeof opsObj !== "object") return;
                    Object.entries(opsObj).forEach(([opKey, val]) => {
                        const h = (typeof normalizarHistoricoOperacao === "function") ? normalizarHistoricoOperacao(val) : (val?.historico || []);
                        if (!h.length) return;
                        const est = (typeof estadoDaOperacao === "function") ? estadoDaOperacao(h) : "cinza";
                        if (est === "verde") verdesSet.add(opKey);
                    });
                });
                if (verdesSet.size > 0) {
                    alunosMapaOlimp.push({
                        nome: nomeAlunoChave,
                        turma: turmaAlunoChave,
                        pct: verdesSet.size
                    });
                }
            });

            let cardTurmasMapaVerdeOlimp = "";
            if (typeof _renderCardTurmasMapaVerdeHtml === "function") {
                cardTurmasMapaVerdeOlimp = _renderCardTurmasMapaVerdeHtml(
                    alunosMapaOlimp,
                    tamanhosTurmas || {},
                    turmaAluno,
                    "Mapa Verde por Turma (Olimpíadas)",
                    "Domínio médio do mapa verde olímpico (≥ 90% em 5+ tentativas) por sala."
                );
            }

            const cardsHtml = [
                _renderCardTituloOlimpico(
                    "Usain Bolt da Tabuada",
                    "Menor tempo médio por resposta nos 100m Tabuada.",
                    "⚡",
                    dados.bolt,
                    r => `${(r.tempoMedioMs / 1000).toFixed(2)}s`,
                    r => `Turma ${escaparHtml(r.turma)} · ${r.acertos} acertos · ${Math.round((r.precisao || 0) * 100)}% · ${escaparHtml(r.modNome)}`,
                    nomeAluno,
                    turmaAluno
                ),
                _renderCardTituloOlimpico(
                    "Fórmula 1",
                    "Mais rápido por conta nas provas de distância (Sprint 10, Meia 20, Ultra 50).",
                    "🏎️",
                    dados.formula1,
                    r => `${(r._ritmoEfetivoMs / 1000).toFixed(2)}s`,
                    r => `Turma ${escaparHtml(r.turma)} · ${escaparHtml(r.provaLabel)} (${(r.tempoTotalMs / 1000).toFixed(2)}s) · ${escaparHtml(r.modNome)}`,
                    nomeAluno,
                    turmaAluno
                ),
                _renderCardTituloOlimpico(
                    "Rei do Fundo",
                    "Maior número de acertos nos 500m Tabuada (resistência de 5 min).",
                    "🏔️",
                    dados.reiFundo,
                    r => `${r.acertos} ✅`,
                    r => `Turma ${escaparHtml(r.turma)} · ${Math.round((r.precisao || 0) * 100)}% prec. · ${(r.tempoMedioMs / 1000).toFixed(2)}s · ${escaparHtml(r.modNome)}`,
                    nomeAluno,
                    turmaAluno
                ),
                _renderCardTituloOlimpico(
                    "Muralha de Velocidade",
                    "Maior precisão correndo em alta velocidade (≤ 2,50s por conta, mín. 10 contas).",
                    "🛡️",
                    dados.muralha,
                    r => `${Math.round((r.precisao || 0) * 100)}% 🎯`,
                    r => `Turma ${escaparHtml(r.turma)} · ${(r.tempoMedioMs / 1000).toFixed(2)}s/conta · ${escaparHtml(r.provaLabel)}`,
                    nomeAluno,
                    turmaAluno,
                    "Nenhum atleta atingiu ≤ 2,50s por conta com ≥ 80% de precisão ainda!"
                )
            ].join("");

            const muralHtml = _renderMuralRecordesOperacoesHtml(recordesOps, nomeAluno, turmaAluno);
            container.innerHTML = `<div class="hall-fama-grid">${cardsHtml}${cardTurmasMapaVerdeOlimp}</div>${muralHtml}`;
        } catch(e) {
            console.warn("[Hall Olímpico] Erro ao carregar corridas:", e);
            container.innerHTML = `<div class="desempenho-empty-msg">Não foi possível carregar o Hall Olímpico agora.<br>Tente novamente em alguns instantes.</div>`;
        }
    }

    function abrirModalComoFuncionaHallOlimpico() {
        const modal = document.getElementById("modal-explicacao-hall-olimpico");
        const corpo = document.getElementById("modal-explicacao-hall-olimpico-corpo");
        if (!modal || !corpo) return;
        corpo.innerHTML = `
            <div class="corrida-desc-titulo"><span aria-hidden="true">🏟️</span> Hall da Fama Olímpico</div>
            <p>Este Hall é <strong>100% exclusivo das Corridas</strong> e destaca os 4 grandes títulos de recordes individuais, além do <strong>Mural de Velocidade por Operação (1×1 a 10×10)</strong>.</p>
            <div class="corrida-desc-subtitulo">🏆 Os 4 Títulos Individuais</div>
            <ul>
                <li><strong>⚡ Usain Bolt da Tabuada:</strong> menor tempo dos acertos nos 100m Tabuada.</li>
                <li><strong>🏎️ Fórmula 1:</strong> ritmo mais rápido nas provas de distância (Sprint 10, Meia 20 e Ultra 50, já contando +3s por erro).</li>
                <li><strong>🏔️ Rei do Fundo:</strong> maior quantidade de acertos nos 500m Tabuada.</li>
                <li><strong>🛡️ Muralha de Velocidade:</strong> maior precisão correndo a ≤ 2,50s por conta (mínimo de 10 perguntas).</li>
            </ul>
            <div class="corrida-desc-subtitulo">👑 Mural de Velocidade 10×10 (%)</div>
            <p>Cada operação de <strong>1×1 até 10×10</strong> registra o aluno com o menor tempo de resposta certa (mín. 0,30s) em corridas oficiais elegíveis. Quanto mais casas você conquistar, maior seu <strong>% de domínio em velocidade</strong>!</p>
            <p><strong>Regra de Ouro:</strong> apenas corridas elegíveis (≥ 80% de precisão) entram no Hall Olímpico.</p>
        `;
        modal.classList.remove("hidden");
        setTimeout(() => { modal.querySelector(".modal-close")?.focus(); }, 50);
    }

    function fecharModalComoFuncionaHallOlimpico(e) {
        if (e && e.target && e.target.closest(".modal-card")) return;
        document.getElementById("modal-explicacao-hall-olimpico")?.classList.add("hidden");
        document.getElementById("btn-como-funciona-hall-olimpico")?.focus();
    }

    if (!window._modalHallOlimpicoEscInstalado) {
        window._modalHallOlimpicoEscInstalado = true;
        document.addEventListener("keydown", (e) => {
            if (e.key !== "Escape") return;
            const m = document.getElementById("modal-explicacao-hall-olimpico");
            if (m && !m.classList.contains("hidden")) fecharModalComoFuncionaHallOlimpico();
            const mq = document.getElementById("modal-explicacao-quadro-medalhas");
            if (mq && !mq.classList.contains("hidden")) fecharModalComoFuncionaQuadroMedalhas();
        });
    }
    // ▲▲▲ FIM [18.14]

