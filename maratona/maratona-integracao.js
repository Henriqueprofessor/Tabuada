/**
 * maratona/maratona-integracao.js
 * Ponte de integração, Painel do Professor e Ranking da Maratona
 * Extraído dos blocos [19.11], [19.12] e [19.13] do index.html
 * Atualizado para suportar modalidades 2-5, 6-9 e 2-9
 */

const _MARATONA_MODULO_URL = (typeof document !== "undefined" && document.currentScript && document.currentScript.src)
    ? new URL("./maratona.js", document.currentScript.src).href
    : "./maratona/maratona.js";

const _MARATONA_ORDEM_MODS = ["2-5", "6-9", "2-9"];
const _MARATONA_MODS_CFG = {
    "2-5": {
        id: "2-5",
        nome: "Tabuadas de 2 a 5",
        nomeCurto: "2 a 5",
        icone: "🔢",
        totalPerguntas: 40,
        perguntasPorBloco: 10,
        blocos: [
            { id: "b1", rotuloCurto: "Tab 2", rotulo: "Tabuada do 2" },
            { id: "b2", rotuloCurto: "Tab 3", rotulo: "Tabuada do 3" },
            { id: "b3", rotuloCurto: "Tab 4", rotulo: "Tabuada do 4" },
            { id: "b4", rotuloCurto: "Tab 5", rotulo: "Tabuada do 5" }
        ]
    },
    "6-9": {
        id: "6-9",
        nome: "Tabuadas de 6 a 9",
        nomeCurto: "6 a 9",
        icone: "🔥",
        totalPerguntas: 40,
        perguntasPorBloco: 10,
        blocos: [
            { id: "b1", rotuloCurto: "Tab 6", rotulo: "Tabuada do 6" },
            { id: "b2", rotuloCurto: "Tab 7", rotulo: "Tabuada do 7" },
            { id: "b3", rotuloCurto: "Tab 8", rotulo: "Tabuada do 8" },
            { id: "b4", rotuloCurto: "Tab 9", rotulo: "Tabuada do 9" }
        ]
    },
    "2-9": {
        id: "2-9",
        nome: "Tabuadas de 2 a 9",
        nomeCurto: "2 a 9",
        icone: "🏆",
        totalPerguntas: 80,
        perguntasPorBloco: 20,
        blocos: [
            { id: "b1", rotuloCurto: "Tab 2-3", rotulo: "Tabuadas do 2 e 3" },
            { id: "b2", rotuloCurto: "Tab 4-5", rotulo: "Tabuadas do 4 e 5" },
            { id: "b3", rotuloCurto: "Tab 6-7", rotulo: "Tabuadas do 6 e 7" },
            { id: "b4", rotuloCurto: "Tab 8-9", rotulo: "Tabuadas do 8 e 9" }
        ]
    }
};

function _maratonaNormalizarMod(mod) {
    if (typeof mod === "string" && _MARATONA_MODS_CFG[mod]) return mod;
    return "2-5";
}

function _maratonaObterCfgMod(mod) {
    return _MARATONA_MODS_CFG[_maratonaNormalizarMod(mod)];
}

function _maratonaPermitidas(meta) {
    if (meta && Array.isArray(meta.modalidades) && meta.modalidades.length > 0) {
        const validas = _MARATONA_ORDEM_MODS.filter(m => meta.modalidades.includes(m));
        if (validas.length > 0) return validas;
    }
    return ["2-5"];
}

function _maratonaBaseDados(eventoId, mod) {
    const modNorm = _maratonaNormalizarMod(mod);
    if (modNorm === "2-5") return `copa_maratona/eventos/${eventoId}`;
    return `copa_maratona/eventos/${eventoId}/porModalidade/${modNorm}`;
}

    // ▼▼▼ [19.11] Integração: abrirMaratona() + import dinâmico ────────
    let _maratonaController = null;
    let _maratonaEventoIdAtivo = null;

    async function verificarEventoMaratonaAtivo() {
        try {
            const snap = await database.ref('copa_maratona/eventos').once('value');
            const eventos = snap.val() || {};
            for (const [id, dados] of Object.entries(eventos)) {
                if (dados && dados.meta && dados.meta.ativo === true) return id;
            }
            return null;
        } catch (e) { return null; }
    }

    async function abrirMaratona(modalidadeOpcional = null) {
        const nome = obterNomeSalvoAluno();
        const turma = obterTurmaSalvaAluno();
        if (!nome || !turma) {
            notificar("Para jogar a Maratona, você precisa se identificar primeiro.", "aviso", 4000);
            window._redirecionarParaMaratona = true;
            mostrarTela("tela-single");
            return;
        }
        notificar("⏳ Verificando evento da Maratona...", "info", 2000);
        const eventoId = await verificarEventoMaratonaAtivo();
        if (!eventoId) { notificar("Não há nenhuma Maratona ativa no momento.", "aviso", 5000); return; }

        let meta = {};
        try {
            const snapMeta = await database.ref(`copa_maratona/eventos/${eventoId}/meta`).once('value');
            meta = snapMeta.val() || {};
        } catch (e) {}

        const modalidadesPermitidas = _maratonaPermitidas(meta);
        const modInicial = (modalidadeOpcional && modalidadesPermitidas.includes(modalidadeOpcional))
            ? modalidadeOpcional
            : modalidadesPermitidas[0];

        mostrarTela("tela-maratona");
        const host = document.getElementById("tela-maratona");
        if (!host) return;
        host.innerHTML = `<div style="text-align:center; padding: 40px; color: var(--neon-cyan);">⏳ Carregando módulo Maratona...</div>`;

        try {
            const modulo = await import(_MARATONA_MODULO_URL);
            if (_maratonaController) { _maratonaController.destroy(); _maratonaController = null; }
            host.innerHTML = "";
            _maratonaController = modulo.render(host, {
                eventoId: eventoId,
                modalidade: modInicial,
                modalidadesPermitidas: modalidadesPermitidas,
                onSair: function() { mostrarTela("tela-inicial"); _maratonaController = null; },
                onFinalizar: function(res) {},
                onVerRanking: function(opts) {
                    try {
                        _maratonaController = null;
                        try { host.innerHTML = ""; } catch(e) {}
                        abrirRankingMaratona(opts || {});
                    } catch(e) { mostrarTela("tela-inicial"); }
                }
            });
            _maratonaEventoIdAtivo = eventoId;
        } catch (e) {
            console.error("[Maratona] Erro ao carregar módulo:", e);
            host.innerHTML = `<div class="card" style="text-align: center; padding: 40px; margin: 20px auto; max-width: 500px;"><div style="font-size: 40px; margin-bottom: 10px;">⚠️</div><h2 style="color: var(--neon-red);">Erro ao carregar</h2><button onclick="mostrarTela('tela-inicial')" class="botao-verde">Voltar</button></div>`;
        }
    }

   async function injetarBotaoMaratonaNaHome() {
        const telaInicial = document.getElementById("tela-inicial");
        if (!telaInicial) return;
        let container = document.getElementById("maratona-home-container");
        if (container) container.remove();

        const ctnPosicoes = document.getElementById("acao-principal-container");
        const ctnRitmo = document.getElementById("ritmo-copa-container");
        const ctnMeta = document.getElementById("meta-pessoal-container");
        const ctnMapa = document.getElementById("mapa-home-container");
        const ctnStatusCopa = telaInicial.querySelector(".home-card:last-of-type");

        const modoAtual = (typeof obterModoEvento === "function")
            ? await obterModoEvento()
            : (typeof modoEventoAtual !== "undefined" ? modoEventoAtual : "classificatoria");

       if (modoAtual === "livre") {
            window._maratonaAtivaNaHome = false;
            if (typeof atualizarHeaderModoEvento === "function") atualizarHeaderModoEvento();
            if (ctnPosicoes) ctnPosicoes.style.display = "";
            if (ctnRitmo) ctnRitmo.style.display = "";
            if (ctnMeta) ctnMeta.style.display = "";
            if (ctnMapa) ctnMapa.style.display = "";
            if (ctnStatusCopa) ctnStatusCopa.style.display = "";
            return;
        }

        const eventoId = await verificarEventoMaratonaAtivo();
        if (!eventoId) {
            window._maratonaAtivaNaHome = false;
            if (typeof atualizarHeaderModoEvento === "function") atualizarHeaderModoEvento();
            if (ctnPosicoes) ctnPosicoes.style.display = "";
            if (ctnRitmo) ctnRitmo.style.display = "";
            if (ctnMeta) ctnMeta.style.display = "";
            if (ctnMapa) ctnMapa.style.display = "";
            if (ctnStatusCopa) ctnStatusCopa.style.display = "";
            return;
        }

        let meta = {};
        try {
            const snapMeta = await database.ref(`copa_maratona/eventos/${eventoId}/meta`).once('value');
            meta = snapMeta.val() || {};
        } catch (e) {}

        const permitidas = _maratonaPermitidas(meta);
        const unicaMod = permitidas.length === 1 ? _maratonaObterCfgMod(permitidas[0]) : null;

        if (ctnPosicoes) ctnPosicoes.style.display = "none";
        if (ctnRitmo) ctnRitmo.style.display = "none";
        if (ctnMeta) ctnMeta.style.display = "none";
        if (ctnMapa) ctnMapa.style.display = "none";
        if (ctnStatusCopa) ctnStatusCopa.style.display = "none";

        const atalhosModsHtml = permitidas.length > 1
            ? `<div class="maratona-home-mods-grid">${permitidas.map(id => {
                const cfg = _maratonaObterCfgMod(id);
                return `<button type="button" class="maratona-home-mod-pill" onclick="abrirMaratona('${id}')">
                    <span class="pill-icone">${cfg.icone}</span>
                    <span class="pill-nome">${escaparHtml(cfg.nomeCurto)}</span>
                    <span class="pill-meta">${cfg.totalPerguntas} contas</span>
                </button>`;
            }).join('')}</div>`
            : "";

        const descTexto = unicaMod
            ? `O evento oficial do momento (${escaparHtml(unicaMod.nome)})! São 4 blocos, ${unicaMod.totalPerguntas} perguntas e um cronômetro. Vença as barreiras e bata o recorde!`
            : `O evento oficial do momento! Escolha sua faixa de tabuadas (${permitidas.map(id => escaparHtml(_maratonaObterCfgMod(id).nomeCurto)).join(', ')}), vença os 4 blocos e bata o recorde!`;

        const hero = telaInicial.querySelector(".hero-esports");
        container = document.createElement("div");
        container.id = "maratona-home-container";
        container.className = "mapa-home-card";
        container.style.borderLeft = "4px solid var(--neon-gold)";
        container.style.background = "linear-gradient(135deg, rgba(251,191,36,0.15) 0%, rgba(19,42,71,0.95) 100%)";
        container.style.marginTop = "16px";
        container.innerHTML = `
            <div class="mapa-home-titulo" style="color: var(--neon-gold); font-size: 16px;">🏁 Maratona com Barreiras</div>
            <div style="font-size: 13.5px; color: var(--text-secondary); margin-bottom: 14px; line-height:1.5;">${descTexto}</div>
            ${atalhosModsHtml}
            <button id="btn-jogar-maratona" class="botao-verde" style="width: 100%; margin: 0; padding:16px; font-size:16px; color: #ffffff; background: linear-gradient(135deg, #b45309 0%, #92400e 100%); box-shadow: 0 4px 0 #78350f;" onclick="abrirMaratona()">▶ JOGAR MARATONA AGORA${unicaMod ? ` (${escaparHtml(unicaMod.nomeCurto)})` : ''}</button>
            <button class="home-btn-link" style="margin-top:12px; border-color:var(--neon-gold); color:var(--neon-gold);" onclick="abrirRankingMaratona()">🏆 Ver Ranking do Evento</button>
        `;
       if (hero && hero.nextSibling) telaInicial.insertBefore(container, hero.nextSibling);
        else telaInicial.prepend(container);

        window._maratonaAtivaNaHome = true;
        if (typeof atualizarHeaderModoEvento === "function") atualizarHeaderModoEvento();
    }

    async function abrirHallDaFamaMaratona() {
        mostrarTela("tela-hall-maratona");
        const container = document.getElementById("hall-maratona-conteudo");
        if (!container) return;
        container.innerHTML = `<div class="desempenho-loading">⏳ Buscando recordes...</div>`;
        try {
            const modulo = await import(_MARATONA_MODULO_URL);
            await modulo.renderizarHallDaFama(container, window.copaApp);
        } catch (e) {
            console.warn("[Hall Maratona] Erro ao carregar módulo:", e);
            container.innerHTML = `<div class="desempenho-empty-msg">Não foi possível carregar o Hall da Fama.</div>`;
        }
    }
    // ▲▲▲ FIM [19.11]



    // ▼▼▼ [19.12] Painel do Professor: Gerenciar Maratona ──────────────
    async function renderizarPainelMaratona() {
        const container = document.getElementById("painel-maratona-conteudo");
        const statsContainer = document.getElementById("painel-maratona-stats-conteudo");
        if (!container) return;
        try {
            const snap = await database.ref('copa_maratona/eventos').once('value');
            const eventos = snap.val() || {};
            const listaIds = Object.keys(eventos).sort((a, b) => (eventos[b]?.meta?.criadoEm || 0) - (eventos[a]?.meta?.criadoEm || 0));

            let html = `
                <div class="maratona-painel-criar-box">
                    <div class="maratona-painel-criar-titulo">➕ Criar Novo Evento da Maratona</div>
                    <input type="text" id="maratona-novo-evento-nome" class="maratona-painel-input" placeholder="Nome do evento (ex: Maratona CEIB)" value="" />
                    <div class="maratona-painel-mods-check-label">Modalidades liberadas para os alunos:</div>
                    <div class="maratona-painel-mods-checks">
                        ${_MARATONA_ORDEM_MODS.map(id => {
                            const cfg = _maratonaObterCfgMod(id);
                            return `<label class="maratona-painel-check-pill">
                                <input type="checkbox" id="maratona-novo-mod-${id}" value="${id}" checked />
                                <span>${cfg.icone} ${escaparHtml(cfg.nomeCurto)} <small>(${cfg.totalPerguntas}q)</small></span>
                            </label>`;
                        }).join('')}
                    </div>
                    <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:10px;">
                        <button onclick="criarEventoMaratona()" class="botao-verde" style="margin:0; flex:1;">➕ Criar Evento</button>
                        <button onclick="renderizarPainelMaratona()" class="botao-secundario" style="margin:0; width:auto; padding:12px 20px;">🔄 Atualizar</button>
                    </div>
                </div>
            `;

            if (listaIds.length === 0) {
                html += `<div style="text-align:center; padding:20px; color:var(--text-muted); font-size:13px;">Nenhum evento de Maratona criado ainda.</div>`;
                if (statsContainer) statsContainer.style.display = "none";
            } else {
                html += `<div style="display:flex; flex-direction:column; gap:10px;">`;
                for (const id of listaIds) {
                    const ev = eventos[id]; const meta = ev.meta || {}; const ativo = meta.ativo === true;
                    const permitidas = _maratonaPermitidas(meta);
                    const badge = ativo ? `<span style="background:rgba(16,185,129,0.2); color:#6ee7b7; padding:4px 10px; border-radius:12px; font-size:11px; font-weight:800;">🟢 ATIVO</span>` : `<span style="background:rgba(148,163,184,0.2); color:#cbd5e1; padding:4px 10px; border-radius:12px; font-size:11px; font-weight:800;">⚪ INATIVO</span>`;

                    const botoesModHtml = _MARATONA_ORDEM_MODS.map(modId => {
                        const cfg = _maratonaObterCfgMod(modId);
                        const marcada = permitidas.includes(modId);
                        return `<button type="button" onclick="alternarModalidadeEventoMaratona('${id}', '${modId}')" class="maratona-painel-mod-toggle ${marcada ? 'ativa' : ''}" title="Clique para ativar ou desativar ${escaparHtml(cfg.nome)}">
                            ${marcada ? '✅' : '⬜'} ${cfg.icone} ${escaparHtml(cfg.nomeCurto)}
                        </button>`;
                    }).join('');

                    html += `<div style="background:rgba(10,22,40,0.5); border:1px solid var(--border-neon); border-radius:12px; padding:14px;">
                        <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:10px;">
                            <div><div style="font-weight:800; color:var(--text-primary); font-size:14px;">${escaparHtml(meta.nome || 'Evento')}</div><div style="font-size:11px; color:var(--text-muted); margin-top:2px;">ID: ${id}</div></div>${badge}
                        </div>
                        <div style="margin-bottom:10px;">
                            <div style="font-size:11px; font-weight:700; color:var(--text-secondary); margin-bottom:6px;">Modalidades ativas neste evento:</div>
                            <div class="maratona-painel-mods-toggles">${botoesModHtml}</div>
                        </div>
                        <div style="display:flex; gap:6px; flex-wrap:wrap;">
                            ${!ativo ? `<button onclick="ativarEventoMaratona('${id}')" class="botao-verde" style="margin:0; flex:1; padding:8px; font-size:12px;">▶ Ativar</button>` : `<button onclick="encerrarEventoMaratona('${id}')" class="botao-forcar" style="margin:0; flex:1; padding:8px; font-size:12px; background:#b45309;">⏹ Encerrar</button>`}
                            <button onclick="exportarCSVMaratona('${id}')" class="botao-secundario" style="margin:0; flex:1; padding:8px; font-size:12px;">📎 CSV</button>
                        </div>
                    </div>`;
                }
                html += `</div>`;

                if (statsContainer) {
                    statsContainer.style.display = "block";
                    statsContainer.innerHTML = `<div class="desempenho-loading">⏳ Calculando estatísticas...</div>`;
                    import(_MARATONA_MODULO_URL).then(modulo => {
                        modulo.renderizarEstatisticasMaratona(statsContainer, window.copaApp, eventos);
                    }).catch(e => { statsContainer.innerHTML = `<div class="desempenho-empty-msg">Erro ao carregar estatísticas.</div>`; });
                }
            }
            container.innerHTML = html;
        } catch(e) { container.innerHTML = `<div class="desempenho-empty-msg">Erro ao carregar eventos.</div>`; }
    }

    async function criarEventoMaratona() {
        if (!exigirProfessorAutenticado()) return;
        const inputNome = document.getElementById("maratona-novo-evento-nome");
        let nome = inputNome ? inputNome.value.trim() : "";
        if (!nome) {
            nome = prompt("📛 Nome do evento da Maratona:", "Maratona CEIB");
            if (!nome || !nome.trim()) return;
            nome = nome.trim();
        }

        const modalidades = [];
        _MARATONA_ORDEM_MODS.forEach(id => {
            const cb = document.getElementById(`maratona-novo-mod-${id}`);
            if (!cb || cb.checked) modalidades.push(id);
        });
        if (modalidades.length === 0) {
            notificar("Selecione pelo menos 1 modalidade para criar o evento.", "aviso");
            return;
        }

        try {
            const novoId = 'maratona_' + Date.now();
            await database.ref(`copa_maratona/eventos/${novoId}/meta`).set({
                nome,
                criadoEm: Date.now(),
                ativo: false,
                modalidades
            });
            notificar("Evento criado com sucesso!", "sucesso");
            renderizarPainelMaratona();
        } catch (e) { notificar("Erro ao criar evento.", "erro"); }
    }

    async function alternarModalidadeEventoMaratona(eventoId, modId) {
        if (!exigirProfessorAutenticado()) return;
        if (!_MARATONA_MODS_CFG[modId]) return;
        try {
            const snap = await database.ref(`copa_maratona/eventos/${eventoId}/meta`).once('value');
            const meta = snap.val() || {};
            const atuais = _maratonaPermitidas(meta);
            let novas;
            if (atuais.includes(modId)) {
                if (atuais.length <= 1) {
                    notificar("O evento precisa ter pelo menos 1 modalidade ativa.", "aviso");
                    return;
                }
                novas = atuais.filter(m => m !== modId);
            } else {
                novas = _MARATONA_ORDEM_MODS.filter(m => atuais.includes(m) || m === modId);
            }
            await database.ref(`copa_maratona/eventos/${eventoId}/meta/modalidades`).set(novas);
            notificar(`Modalidades atualizadas: ${novas.map(m => _maratonaObterCfgMod(m).nomeCurto).join(", ")}`, "sucesso");
            await renderizarPainelMaratona();
            if (meta.ativo === true) {
                await injetarBotaoMaratonaNaHome();
            }
        } catch (e) {
            notificar("Erro ao atualizar modalidades do evento.", "erro");
        }
    }

    async function ativarEventoMaratona(id) {
        if (!exigirProfessorAutenticado()) return;
        if (!confirm(`Ativar este evento na Home?`)) return;
        try {
            const snap = await database.ref('copa_maratona/eventos').once('value');
            const eventos = snap.val() || {};
            const updates = {};
            for (const key of Object.keys(eventos)) {
                updates[`copa_maratona/eventos/${key}/meta/ativo`] = (key === id);
            }
            await database.ref().update(updates);
            notificar("Evento ativado na Home!", "sucesso");
            renderizarPainelMaratona();
            await injetarBotaoMaratonaNaHome();
        } catch (e) { notificar("Erro ao ativar evento.", "erro"); }
    }

    async function encerrarEventoMaratona(id) {
        if (!exigirProfessorAutenticado()) return;
        if (!confirm("Encerrar este evento?")) return;
        try {
            await database.ref(`copa_maratona/eventos/${id}/meta/ativo`).set(false);
            notificar("Evento encerrado.", "info");
            renderizarPainelMaratona();
            await injetarBotaoMaratonaNaHome();
        } catch (e) { notificar("Erro ao encerrar evento.", "erro"); }
    }

    async function exportarCSVMaratona(eventoId) {
        try {
            const modulo = await import(_MARATONA_MODULO_URL);
            modulo.exportarCSVMaratona(eventoId, window.copaApp);
        } catch (e) { notificar("Erro ao exportar CSV da maratona.", "erro"); }
    }
    // ▲▲▲ FIM [19.12]



    // ▼▼▼ [19.13] Lógica do Ranking da Maratona (Aluno) ───────────────
    let _modalidadeRankingMaratona = '2-5';
    let _escopoRankingMaratona = 'geral';
    let _metricaRankingMaratona = 'tempo';
    let _blocoRankingMaratona = 'b1';
    let _turmaFiltrada = null;
    let _eventoRankingMaratonaId = null;
    let _eventoRankingMaratonaMeta = null;

    if (typeof window !== "undefined") {
        window._modalidadeRankingMaratonaAtual = _modalidadeRankingMaratona;
    }

    function _safeNomeExibicaoMaratona(nome, turma) {
        if (typeof _obterNomeExibicaoRankingMaratona === "function") {
            return _obterNomeExibicaoRankingMaratona(nome || "", turma || "");
        }
        return nome || "Aluno";
    }

    function _safeFormatarDataCurtaMaratona(data) {
        if (typeof formatarDataCurta === "function") {
            return formatarDataCurta(data);
        }
        if (!data) return "—";
        const dt = new Date(data);
        if (isNaN(dt.getTime())) return "—";
        return dt.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
    }

    function _safeFatorBlocoMaratona(bloco) {
        const cfg = _maratonaObterCfgMod(_modalidadeRankingMaratona);
        const encontrado = cfg.blocos.find(b => b.id === bloco);
        if (encontrado) return encontrado.rotulo;
        if (typeof _BLOCO_FATORES_RANK !== "undefined" && _BLOCO_FATORES_RANK && _BLOCO_FATORES_RANK[bloco] !== undefined) {
            return _BLOCO_FATORES_RANK[bloco];
        }
        const padrao = { b1: 2, b2: 3, b3: 4, b4: 5 };
        return padrao[bloco] || "";
    }

    function _safeRenderEmptyMaratona(msg) {
        if (typeof _renderEmptyRankingMaratona === "function") {
            return _renderEmptyRankingMaratona(msg);
        }
        return `<div class="maratona-rank-empty"><span class="maratona-rank-empty-emoji">🏁</span>${escaparHtml(msg)}</div>`;
    }

    function _safeRenderNotaMaratona(tipo, total, num, fator) {
        const cfg = _maratonaObterCfgMod(_modalidadeRankingMaratona);
        if (tipo === 'barreira') {
            const fatorTxt = fator
                ? (String(fator).toLowerCase().startsWith("tabuada") ? String(fator) : `Tabuada do ${String(fator)}`)
                : "";
            return `<div class="maratona-rank-nota">🏁 Bloco ${escaparHtml(String(num || ''))}${fatorTxt ? ` (${escaparHtml(fatorTxt)})` : ''} · ${escaparHtml(cfg.nomeCurto)} · ${total} registro(s).</div>`;
        }
        return `<div class="maratona-rank-nota">⏱️ ${total} aluno(s) completaram a modalidade ${escaparHtml(cfg.nomeCurto)}.</div>`;
    }

    async function abrirRankingMaratona(opts = {}) {
        mostrarTela("tela-ranking-maratona");
        const container = document.getElementById("ranking-maratona-conteudo");
        const infoEl = document.getElementById("maratona-rank-evento-info");
        const infoTxt = document.getElementById("maratona-rank-evento-texto");
        document.getElementById("maratona-tempo-ideal-container")?.remove();
        if (!container) return;

        _escopoRankingMaratona = (opts.escopo && ['geral', 'turmas', 'porTurma'].includes(opts.escopo)) ? opts.escopo : 'geral';
        _metricaRankingMaratona = (opts.metrica && ['tempo', 'barreira'].includes(opts.metrica)) ? opts.metrica : 'tempo';
        _blocoRankingMaratona = (opts.bloco && ['b1', 'b2', 'b3', 'b4'].includes(opts.bloco)) ? opts.bloco : 'b1';
        _turmaFiltrada = opts.turma || obterTurmaSalvaAluno() || null;
        _eventoRankingMaratonaMeta = null;

        document.getElementById("maratona-meus-recordes")?.classList.add("hidden");
        container.innerHTML = `<div class="desempenho-loading">⏳ Buscando evento ativo…</div>`;
        if (infoEl) infoEl.style.display = "flex";
        if (infoTxt) infoTxt.innerHTML = `⏳ Buscando evento ativo…`;

        try {
            const snap = await database.ref('copa_maratona/eventos').once('value');
            const eventos = snap.val() || {};
            let ativoId = null, ultimoId = null, maxTs = 0, metaAtiva = null, metaUltima = null;

            for (const [id, dados] of Object.entries(eventos)) {
                const meta = dados && dados.meta;
                if (!meta) continue;
                if (meta.ativo === true) { ativoId = id; metaAtiva = meta; }
                const ts = meta.criadoEm || 0;
                if (ts > maxTs) { maxTs = ts; ultimoId = id; metaUltima = meta; }
            }

            _eventoRankingMaratonaId = ativoId || ultimoId;
            _eventoRankingMaratonaMeta = ativoId ? metaAtiva : metaUltima;

            if (!_eventoRankingMaratonaId) {
                if (infoEl) infoEl.style.display = "none";
                container.innerHTML = `<div class="maratona-rank-empty"><span class="maratona-rank-empty-emoji">🏁</span>Nenhum evento de Maratona criado ainda.</div>`;
                return;
            }

            const permitidas = _maratonaPermitidas(_eventoRankingMaratonaMeta);
            _modalidadeRankingMaratona = (opts.modalidade && _MARATONA_MODS_CFG[opts.modalidade])
                ? opts.modalidade
                : permitidas[0];
            window._modalidadeRankingMaratonaAtual = _modalidadeRankingMaratona;

            if (infoTxt) {
                const meta = _eventoRankingMaratonaMeta || {};
                infoTxt.innerHTML = `${escaparHtml(meta.nome || 'Evento')} · ${meta.ativo === true ? '🟢 em andamento' : '⚪ encerrado'}`;
            }
        } catch (e) {
            if (infoEl) infoEl.style.display = "none";
            container.innerHTML = `<div class="maratona-rank-empty">Erro ao carregar eventos.</div>`;
            return;
        }

        _atualizarBotoesRankingMaratona();
        await _popularDropdownTurmasMaratona();
        await renderizarTempoIdealMaratona(_eventoRankingMaratonaId);
        carregarMeusRecordesMaratona();
        carregarDadosRankingMaratona();
    }

    async function mudarModalidadeRankingMaratona(mod) {
        _modalidadeRankingMaratona = _maratonaNormalizarMod(mod);
        window._modalidadeRankingMaratonaAtual = _modalidadeRankingMaratona;
        _atualizarBotoesRankingMaratona();
        await _popularDropdownTurmasMaratona();
        await renderizarTempoIdealMaratona(_eventoRankingMaratonaId);
        carregarMeusRecordesMaratona();
        carregarDadosRankingMaratona();
    }

    async function renderizarTempoIdealMaratona(eventoId) {
        if (!eventoId) return;
        let containerIdeal = document.getElementById("maratona-tempo-ideal-container");
        if (!containerIdeal) {
            containerIdeal = document.createElement("div");
            containerIdeal.id = "maratona-tempo-ideal-container";
            const escopoEl = document.querySelector(".maratona-escopo");
            if (escopoEl && escopoEl.parentNode) escopoEl.parentNode.insertBefore(containerIdeal, escopoEl);
            else {
                const conteudoEl = document.getElementById("ranking-maratona-conteudo");
                if (conteudoEl && conteudoEl.parentNode) conteudoEl.parentNode.insertBefore(containerIdeal, conteudoEl);
            }
        }
        containerIdeal.innerHTML = `<div style="padding:15px; text-align:center; color:#94a3b8; font-size:12.5px;">⏳ Calculando Tempo Fantasma...</div>`;

        const cfg = _maratonaObterCfgMod(_modalidadeRankingMaratona);
        const baseMod = _maratonaBaseDados(eventoId, _modalidadeRankingMaratona);

        try {
            const [snapMarcos, snapTempos] = await Promise.all([
                database.ref(`${baseMod}/marcos`).once('value'),
                database.ref(`${baseMod}/tempos`).once('value')
            ]);
            const marcos = snapMarcos.val() || {}, tempos = snapTempos.val() || {};
            let b1 = Infinity, b2 = Infinity, b3 = Infinity, b4 = Infinity;
            if (marcos.b1) Object.values(marcos.b1).forEach(m => { if (m.tempo > 0) b1 = Math.min(b1, m.tempo); });
            if (marcos.b2) Object.values(marcos.b2).forEach(m => { if (m.tempo > 0) b2 = Math.min(b2, m.tempo); });
            if (marcos.b3) Object.values(marcos.b3).forEach(m => { if (m.tempo > 0) b3 = Math.min(b3, m.tempo); });
            if (marcos.b4) Object.values(marcos.b4).forEach(m => { if (m.tempo > 0) b4 = Math.min(b4, m.tempo); });

            let somaIdeal = 0, temTodos = true;
            if (b1 !== Infinity) somaIdeal += b1; else temTodos = false;
            if (b2 !== Infinity) somaIdeal += b2; else temTodos = false;
            if (b3 !== Infinity) somaIdeal += b3; else temTodos = false;
            if (b4 !== Infinity) somaIdeal += b4; else temTodos = false;

            let listaGeral = Object.values(tempos).filter(t => t && t.status === 'completo' && t.tempoTotal != null);
            listaGeral.sort((a, b) => a.tempoTotal - b.tempoTotal);
            const melhorHumano = listaGeral.length > 0 ? listaGeral[0] : null;

            let html = `<div class="maratona-tempo-ideal-card"><div class="maratona-ideal-header"><span class="icone-ghost">👻</span> Tempo Fantasma (${escaparHtml(cfg.nomeCurto)})</div>`;
            if (temTodos) {
                html += `<div class="maratona-ideal-tempo">${(somaIdeal / 1000).toFixed(2)}s</div><div class="maratona-ideal-sub">A Corrida Perfeita (Soma dos recordes B1 + B2 + B3 + B4)</div>`;
            } else {
                html += `<div class="maratona-ideal-tempo" style="color:#64748b;">--</div><div class="maratona-ideal-sub">Faltam recordes em alguns blocos (${escaparHtml(cfg.nomeCurto)}) para calcular a soma ideal.</div>`;
            }
            if (melhorHumano) {
                html += `<div class="maratona-ideal-humano">🏆 Humano mais perto: <strong>${escaparHtml(melhorHumano.nome.split(' ')[0])} (${escaparHtml(melhorHumano.turma)})</strong> com ${(melhorHumano.tempoTotal / 1000).toFixed(2)}s</div>`;
            }
            if (temTodos) {
                html += `<button class="maratona-btn-comecar" onclick="duelarComFantasma()" style="margin-top: 12px; padding: 10px 16px; font-size: 13px; width: auto; background: linear-gradient(135deg, #22d3ee 0%, #0369a1 100%);">⚔️ Duelar com o Fantasma</button>`;
            }
            html += `</div>`;
            containerIdeal.innerHTML = html;
        } catch (e) { containerIdeal.innerHTML = ""; }
    }

    async function duelarComFantasma() {
        const app = window.copaApp;
        if (!app || !app.database) return;
        const nomeAluno = app.obterNomeAluno(), turmaAluno = app.obterTurmaAluno(), chaveAluno = app.chaveAluno(nomeAluno, turmaAluno);
        if (!nomeAluno || !turmaAluno) { notificar("Identifique-se para duelar.", "aviso"); return; }

        const cfg = _maratonaObterCfgMod(_modalidadeRankingMaratona);
        const baseMod = _maratonaBaseDados(_eventoRankingMaratonaId, _modalidadeRankingMaratona);

        const overlay = document.createElement('div');
        overlay.className = 'maratona-modal-compare';
        overlay.innerHTML = `<div class="maratona-modal-card"><div class="maratona-modal-header"><h3>⚔️ Você vs. Fantasma (${escaparHtml(cfg.nomeCurto)})</h3><button class="maratona-modal-close">&times;</button></div><div class="maratona-modal-body"><div class="maratona-ranking-loading">⏳ Cruzando dados...</div></div></div>`;
        const fecharModal = () => overlay.remove();
        overlay.querySelector('.maratona-modal-close').onclick = fecharModal;
        overlay.onclick = (ev) => { if (ev.target === overlay) fecharModal(); };
        document.body.appendChild(overlay);

        try {
            const snapMeuTempo = await app.database.ref(`${baseMod}/tempos/${chaveAluno}`).once('value');
            const dadosMeu = snapMeuTempo.val();
            if (!dadosMeu || dadosMeu.status !== 'completo') throw new Error(`Você precisa completar a modalidade ${cfg.nomeCurto} pelo menos uma vez!`);

            const snapMarcos = await app.database.ref(`${baseMod}/marcos`).once('value');
            const marcos = snapMarcos.val() || {};
            let b1 = Infinity, b2 = Infinity, b3 = Infinity, b4 = Infinity;
            if (marcos.b1) Object.values(marcos.b1).forEach(m => { if (m.tempo > 0) b1 = Math.min(b1, m.tempo); });
            if (marcos.b2) Object.values(marcos.b2).forEach(m => { if (m.tempo > 0) b2 = Math.min(b2, m.tempo); });
            if (marcos.b3) Object.values(marcos.b3).forEach(m => { if (m.tempo > 0) b3 = Math.min(b3, m.tempo); });
            if (marcos.b4) Object.values(marcos.b4).forEach(m => { if (m.tempo > 0) b4 = Math.min(b4, m.tempo); });

            let totalFantasma = b1 + b2 + b3 + b4;
            let htmlRows = '';
            [0, 1, 2, 3].forEach(i => {
                const tMeu = dadosMeu.temposBlocos?.[i];
                const tTarget = [b1, b2, b3, b4][i];
                const bCfg = cfg.blocos[i];
                const tituloBloco = bCfg ? `Bloco ${i + 1} (${bCfg.rotuloCurto})` : `Bloco ${i + 1}`;
                const valMeu = tMeu != null ? (tMeu / 1000).toFixed(2) : '—';
                const valTarget = tTarget !== Infinity ? (tTarget / 1000).toFixed(2) : '—';
                let diffHtml = '—';
                if (tMeu != null && tTarget !== Infinity) {
                    const diff = tTarget - tMeu;
                    const diffS = Math.abs(diff / 1000).toFixed(2);
                    diffHtml = diff > 0 ? `<span style="color:#10b981;font-weight:bold;">+${diffS}s</span>` : diff < 0 ? `<span style="color:#ef4444;font-weight:bold;">-${diffS}s</span>` : `Empate`;
                }
                htmlRows += `<tr><td>${escaparHtml(tituloBloco)}</td><td>${valMeu}s</td><td>${valTarget}s</td><td>${diffHtml}</td></tr>`;
            });
            const diffTot = totalFantasma - dadosMeu.tempoTotal;
            const diffTotS = Math.abs(diffTot / 1000).toFixed(2);
            const totHtml = diffTot > 0 ? `<span style="color:#10b981;font-weight:bold;">+${diffTotS}s</span>` : diffTot < 0 ? `<span style="color:#ef4444;font-weight:bold;">-${diffTotS}s</span>` : `Empate`;
            htmlRows += `<tr style="background:rgba(255,215,0,0.1);font-weight:bold;"><td>TOTAL</td><td>${(dadosMeu.tempoTotal/1000).toFixed(2)}s</td><td>${(totalFantasma/1000).toFixed(2)}s</td><td>${totHtml}</td></tr>`;

            overlay.querySelector('.maratona-modal-body').innerHTML = `<table class="maratona-tabela-compare"><thead><tr><th>Bloco</th><th>Você</th><th>Fantasma</th><th>Diferença</th></tr></thead><tbody>${htmlRows}</tbody></table>`;
        } catch (err) {
            overlay.querySelector('.maratona-modal-body').innerHTML = `<p style="color:#ef4444;text-align:center;">${escaparHtml(err.message)}</p>`;
        }
    }

    async function _popularDropdownTurmasMaratona() {
        const sel = document.getElementById("maratona-turma-select");
        if (!sel || !_eventoRankingMaratonaId) return;
        const baseMod = _maratonaBaseDados(_eventoRankingMaratonaId, _modalidadeRankingMaratona);
        try {
            const snap = await database.ref(`${baseMod}/tempos`).once('value');
            const tempos = snap.val() || {};
            const turmas = new Set();
            Object.values(tempos).forEach(t => { if (t && t.status === 'completo' && t.turma) turmas.add(String(t.turma)); });
            const lista = Array.from(turmas).sort();
            if (!lista.length) { sel.innerHTML = `<option value="">(sem turmas)</option>`; sel.disabled = true; return; }
            sel.disabled = false;
            const turmaAluno = obterTurmaSalvaAluno();
            const selecionada = (_turmaFiltrada && lista.includes(String(_turmaFiltrada))) ? String(_turmaFiltrada) : (turmaAluno && lista.includes(String(turmaAluno)) ? String(turmaAluno) : lista[0]);
            _turmaFiltrada = selecionada;
            sel.innerHTML = lista.map(t => `<option value="${escaparHtml(t)}" ${t === selecionada ? "selected" : ""}>Turma ${escaparHtml(t)}</option>`).join("");
        } catch (e) { sel.innerHTML = `<option value="">(erro)</option>`; sel.disabled = true; }
    }

    function mudarEscopoRankingMaratona(escopo) { _escopoRankingMaratona = escopo; _atualizarBotoesRankingMaratona(); carregarDadosRankingMaratona(); }
    function mudarMetricaRankingMaratona(metrica) { _metricaRankingMaratona = metrica; _atualizarBotoesRankingMaratona(); carregarDadosRankingMaratona(); }
    function mudarBlocoRankingMaratona(bloco) { _blocoRankingMaratona = bloco; _atualizarBotoesRankingMaratona(); carregarDadosRankingMaratona(); }
    function mudarTurmaRankingMaratona(turma) { _turmaFiltrada = turma || null; _atualizarBotoesRankingMaratona(); carregarDadosRankingMaratona(); }

    function _atualizarBotoesRankingMaratona() {
        _MARATONA_ORDEM_MODS.forEach(mod => {
            const btnMod = document.getElementById(`btn-rank-mar-mod-${mod}`);
            if (btnMod) {
                const ativa = (_modalidadeRankingMaratona === mod);
                btnMod.classList.toggle("ativa", ativa);
                btnMod.setAttribute("aria-selected", ativa ? "true" : "false");
            }
        });

        ['geral', 'turmas', 'porTurma'].forEach(esc => {
            const id = esc === 'geral' ? 'btn-rank-mar-geral' : esc === 'turmas' ? 'btn-rank-mar-turmas' : 'btn-rank-mar-porturma';
            document.getElementById(id)?.classList.toggle("ativa", _escopoRankingMaratona === esc);
        });
        document.getElementById("aba-rank-mar-tempo")?.classList.toggle("ativa", _metricaRankingMaratona === 'tempo');
        document.getElementById("aba-rank-mar-barreira")?.classList.toggle("ativa", _metricaRankingMaratona === 'barreira');

        const cfg = _maratonaObterCfgMod(_modalidadeRankingMaratona);
        ['b1', 'b2', 'b3', 'b4'].forEach((b, idx) => {
            const btnB = document.getElementById(`aba-rank-mar-${b}`);
            if (btnB) {
                btnB.classList.toggle("ativa", _blocoRankingMaratona === b);
                const bCfg = cfg.blocos[idx];
                if (bCfg) btnB.textContent = `B${idx + 1} · ${bCfg.rotuloCurto}`;
            }
        });
        document.getElementById("maratona-turma-select-wrap")?.classList.toggle("hidden", _escopoRankingMaratona !== 'porTurma');
        document.getElementById("maratona-metrica-wrap")?.classList.toggle("hidden", _escopoRankingMaratona === 'turmas');
        document.getElementById("maratona-blocos-wrap")?.classList.toggle("hidden", _metricaRankingMaratona !== 'barreira');
    }

    async function irParaRankingGlobal() {
        const eventoId = await verificarEventoMaratonaAtivo();
        if (eventoId) abrirRankingMaratona();
        else mostrarTela('tela-ranking');
    }

    async function carregarDadosRankingMaratona() {
        const container = document.getElementById("ranking-maratona-conteudo");
        if (!container || !_eventoRankingMaratonaId) return;
        container.innerHTML = `<div class="desempenho-loading">⏳ Carregando ranking…</div>`;
        try {
            if (_escopoRankingMaratona === 'turmas') await _renderRankingTurmasAgregadas(container);
            else if (_metricaRankingMaratona === 'tempo') await _renderRankingTempoTotal(container);
            else await _renderRankingBarreira(container);
        } catch (e) {
            console.error("[Ranking Maratona] Erro ao carregar dados:", e);
            container.innerHTML = `<div class="maratona-rank-empty">Erro ao carregar dados.</div>`;
        }
    }

    async function carregarMeusRecordesMaratona() {
        const container = document.getElementById("maratona-meus-recordes");
        if (!container) return;
        const nome = obterNomeSalvoAluno(), turma = obterTurmaSalvaAluno();
        if (!nome || !turma || !_eventoRankingMaratonaId) { container.classList.add("hidden"); return; }
        const chave = chaveAlbum(nome, turma);
        const cfg = _maratonaObterCfgMod(_modalidadeRankingMaratona);
        const baseMod = _maratonaBaseDados(_eventoRankingMaratonaId, _modalidadeRankingMaratona);

        try {
            const [b1, b2, b3, b4, tempoTotal] = await Promise.all([
                database.ref(`${baseMod}/marcos/b1/${chave}`).once('value'),
                database.ref(`${baseMod}/marcos/b2/${chave}`).once('value'),
                database.ref(`${baseMod}/marcos/b3/${chave}`).once('value'),
                database.ref(`${baseMod}/marcos/b4/${chave}`).once('value'),
                database.ref(`${baseMod}/tempos/${chave}`).once('value')
            ]);
            const recB1 = b1.val()?.tempo, recB2 = b2.val()?.tempo, recB3 = b3.val()?.tempo, recB4 = b4.val()?.tempo;
            const tTotal = tempoTotal.val()?.status === 'completo' ? tempoTotal.val().tempoTotal : null;
            if (!recB1 && !recB2 && !recB3 && !recB4 && !tTotal) { container.classList.add("hidden"); return; }
            const fmt = (ms) => ms ? (ms / 1000).toFixed(2) + 's' : '—';
            container.innerHTML = `<div class="maratona-recorde-card"><div class="maratona-recorde-titulo">🏅 Seus Recordes (${escaparHtml(cfg.nomeCurto)})</div><div class="maratona-recorde-grid"><div class="maratona-recorde-item"><span class="rotulo">B1</span><span class="valor">${fmt(recB1)}</span></div><div class="maratona-recorde-item"><span class="rotulo">B2</span><span class="valor">${fmt(recB2)}</span></div><div class="maratona-recorde-item"><span class="rotulo">B3</span><span class="valor">${fmt(recB3)}</span></div><div class="maratona-recorde-item"><span class="rotulo">B4</span><span class="valor">${fmt(recB4)}</span></div><div class="maratona-recorde-item destaque"><span class="rotulo">Total</span><span class="valor">${fmt(tTotal)}</span></div></div></div>`;
            container.classList.remove("hidden");
        } catch (e) { container.classList.add("hidden"); }
    }

    async function _renderRankingTempoTotal(container) {
        const cfg = _maratonaObterCfgMod(_modalidadeRankingMaratona);
        const baseMod = _maratonaBaseDados(_eventoRankingMaratonaId, _modalidadeRankingMaratona);
        const snap = await database.ref(`${baseMod}/tempos`).once('value');
        let lista = Object.values(snap.val() || {}).filter(t => t && t.status === 'completo' && t.tempoTotal != null);
        if (_escopoRankingMaratona === 'porTurma' && _turmaFiltrada) lista = lista.filter(t => String(t.turma) === String(_turmaFiltrada));
        lista.sort((a, b) => a.tempoTotal - b.tempoTotal || new Date(a.data || 0) - new Date(b.data || 0));

        if (!lista.length) { container.innerHTML = _safeRenderEmptyMaratona(`Ninguém completou a modalidade ${cfg.nomeCurto} ainda.`); return; }
        const nomeAluno = obterNomeSalvoAluno(), turmaAluno = obterTurmaSalvaAluno();

        let html = `<div class="tabela-container"><table class="maratona-tabela-rank" data-modalidade="${escaparHtml(_modalidadeRankingMaratona)}" data-evento-id="${escaparHtml(_eventoRankingMaratonaId)}"><thead><tr><th class="center" style="width:56px;">Pos.</th><th>Nome</th><th class="center" style="width:70px;">Turma</th><th style="text-align:right;">Tempo Total</th><th class="center" style="width:80px;">Data</th></tr></thead><tbody>`;
        lista.forEach((r, i) => {
            const pos = i + 1;
            const rNome = r.nome || "";
            const rTurma = r.turma || "";
            const ehVoce = (nomeAluno && turmaAluno && normalizarNome(rNome) === normalizarNome(nomeAluno) && String(rTurma) === String(turmaAluno));
            const medalha = pos === 1 ? "🥇" : pos === 2 ? "🥈" : pos === 3 ? "🥉" : `${pos}º`;
            const nomeExibicao = _safeNomeExibicaoMaratona(rNome, rTurma);
            html += `<tr class="${pos <= 3 ? `podio-${pos}` : ""} ${ehVoce ? "voce-linha" : ""}"><td class="center" style="font-weight:800;">${medalha}</td><td>${escaparHtml(nomeExibicao)}${pos === 1 ? '<span class="maratona-badge-recorde">👑 TOP 1</span>' : ''}${ehVoce ? ' <span class="ranking-voce-tag">Você</span>' : ''}</td><td class="center">${escaparHtml(rTurma)}</td><td class="tempo">${(Number(r.tempoTotal) / 1000).toFixed(2)}s</td><td class="center tempo data">${_safeFormatarDataCurtaMaratona(r.data)}</td></tr>`;
        });
        html += `</tbody></table></div>` + _safeRenderNotaMaratona('tempo', lista.length);
        container.innerHTML = html;
    }

    async function _renderRankingBarreira(container) {
        const cfg = _maratonaObterCfgMod(_modalidadeRankingMaratona);
        const baseMod = _maratonaBaseDados(_eventoRankingMaratonaId, _modalidadeRankingMaratona);
        const bloco = _blocoRankingMaratona || 'b1', num = bloco.replace('b', '');
        const snap = await database.ref(`${baseMod}/marcos/${bloco}`).once('value');
        let lista = Object.values(snap.val() || {}).filter(m => m && m.tempo != null && Number(m.tempo) > 0);
        if (_escopoRankingMaratona === 'porTurma' && _turmaFiltrada) lista = lista.filter(m => String(m.turma) === String(_turmaFiltrada));
        lista.sort((a, b) => a.tempo - b.tempo || new Date(a.data || 0) - new Date(b.data || 0));

        if (!lista.length) { container.innerHTML = _safeRenderEmptyMaratona(`Nenhum recorde do Bloco ${num} (${cfg.nomeCurto}) registrado.`); return; }
        const nomeAluno = obterNomeSalvoAluno(), turmaAluno = obterTurmaSalvaAluno();

        let html = `<div class="tabela-container"><table class="maratona-tabela-rank" data-modalidade="${escaparHtml(_modalidadeRankingMaratona)}" data-evento-id="${escaparHtml(_eventoRankingMaratonaId)}"><thead><tr><th class="center" style="width:56px;">Pos.</th><th>Nome</th><th class="center" style="width:70px;">Turma</th><th style="text-align:right;">Tempo B${num}</th><th class="center" style="width:80px;">Data</th></tr></thead><tbody>`;
        lista.forEach((r, i) => {
            const pos = i + 1;
            const rNome = r.nome || "";
            const rTurma = r.turma || "";
            const ehVoce = (nomeAluno && turmaAluno && normalizarNome(rNome) === normalizarNome(nomeAluno) && String(rTurma) === String(turmaAluno));
            const medalha = pos === 1 ? "🥇" : pos === 2 ? "🥈" : pos === 3 ? "🥉" : `${pos}º`;
            const nomeExibicao = _safeNomeExibicaoMaratona(rNome, rTurma);
            html += `<tr class="${pos <= 3 ? `podio-${pos}` : ""} ${ehVoce ? "voce-linha" : ""}"><td class="center" style="font-weight:800;">${medalha}</td><td>${escaparHtml(nomeExibicao)}${pos === 1 ? '<span class="maratona-badge-recorde">👑 TOP 1</span>' : ''}${ehVoce ? ' <span class="ranking-voce-tag">Você</span>' : ''}</td><td class="center">${escaparHtml(rTurma)}</td><td class="tempo">${(Number(r.tempo) / 1000).toFixed(2)}s</td><td class="center tempo data">${_safeFormatarDataCurtaMaratona(r.data)}</td></tr>`;
        });
        html += `</tbody></table></div>` + _safeRenderNotaMaratona('barreira', lista.length, num, _safeFatorBlocoMaratona(bloco));
        container.innerHTML = html;
    }

    async function _renderRankingTurmasAgregadas(container) {
        const cfg = _maratonaObterCfgMod(_modalidadeRankingMaratona);
        const baseMod = _maratonaBaseDados(_eventoRankingMaratonaId, _modalidadeRankingMaratona);
        const snap = await database.ref(`${baseMod}/tempos`).once('value');
        const porTurma = {};
        Object.values(snap.val() || {}).forEach(t => {
            if (!t || t.status !== 'completo' || t.tempoTotal == null || !t.turma) return;
            if (!porTurma[t.turma]) porTurma[t.turma] = [];
            porTurma[t.turma].push(t);
        });

        const MIN = 3;
        const agregados = [];
        Object.entries(porTurma).forEach(([turma, lista]) => {
            const ordenada = [...lista].sort((a, b) => a.tempoTotal - b.tempoTotal);
            if (ordenada.length < MIN) return;
            const top3 = ordenada.slice(0, MIN);
            agregados.push({ turma, media: top3.reduce((s, t) => s + t.tempoTotal, 0) / MIN, melhorAluno: ordenada[0], totalCompletos: ordenada.length });
        });
        agregados.sort((a, b) => a.media - b.media || String(a.turma).localeCompare(String(b.turma)));

        if (!agregados.length) { container.innerHTML = _safeRenderEmptyMaratona(`Nenhuma turma tem ${MIN} alunos completos em ${cfg.nomeCurto}.`); return; }
        const turmaAluno = obterTurmaSalvaAluno();

        let html = `<div class="tabela-container"><table class="maratona-tabela-turmas"><thead><tr><th class="center" style="width:56px;">Pos.</th><th>Turma</th><th style="text-align:right;">Média Top ${MIN}</th><th>Melhor Aluno</th><th class="center" style="width:90px;">Completos</th></tr></thead><tbody>`;
        agregados.forEach((t, i) => {
            const pos = i + 1, ehMinha = turmaAluno && String(t.turma) === String(turmaAluno);
            const mNome = t.melhorAluno?.nome || "Aluno";
            const mTurma = t.melhorAluno?.turma || "";
            const mTempo = Number(t.melhorAluno?.tempoTotal || 0);
            html += `<tr class="${pos <= 3 ? `podio-${pos}` : ""} ${ehMinha ? "turma-aluno" : ""}"><td class="center" style="font-weight:800;">${pos === 1 ? "🥇" : pos === 2 ? "🥈" : pos === 3 ? "🥉" : `${pos}º`}</td><td>Turma ${escaparHtml(t.turma)}${ehMinha ? ' <span class="ranking-voce-tag">Sua</span>' : ''}</td><td class="tempo">${(t.media / 1000).toFixed(2)}s</td><td>${escaparHtml(_safeNomeExibicaoMaratona(mNome, mTurma))} <small>(${(mTempo/1000).toFixed(2)}s)</small></td><td class="center">${t.totalCompletos}</td></tr>`;
        });
        html += `</tbody></table></div><div class="maratona-rank-nota">📊 Média dos ${MIN} melhores tempos de cada turma (${escaparHtml(cfg.nomeCurto)}).</div>`;
        container.innerHTML = html;
    }
    // ▲▲▲ FIM [19.13]

// ▼▼▼ [16.07] Histórico da Maratona no Desempenho ───────────────
    async function renderizarHistoricoMaratona(nome, turma) {
        const container = document.getElementById("desempenho-maratona-historico-container");
        if (!container) return;

        if (!nome || !turma) {
            container.innerHTML = "";
            container.classList.add("hidden");
            return;
        }

        const chave = chaveAlbum(nome, turma);

        try {
            const snapEv = await database.ref('copa_maratona/eventos').once('value');
            const eventos = snapEv.val() || {};
            let eventoId = null;

            for (const [id, dados] of Object.entries(eventos)) {
                const meta = dados && dados.meta;
                if (meta && meta.ativo === true) {
                    eventoId = id;
                    break;
                }
            }

            if (!eventoId) {
                container.innerHTML = "";
                container.classList.add("hidden");
                return;
            }

            const snapHist = await database.ref(`copa_maratona/eventos/${eventoId}/historico/${chave}`).once('value');
            const dadosHist = snapHist.val();

            if (!dadosHist) {
                container.innerHTML = "";
                container.classList.add("hidden");
                return;
            }

            const lista = Object.values(dadosHist)
                .filter(c => c && typeof c === "object")
                .sort((a, b) => new Date(b.data || 0) - new Date(a.data || 0));

            if (!lista.length) {
                container.innerHTML = "";
                container.classList.add("hidden");
                return;
            }

            let html = `
                <div class="maratona-hist-wrap">
                    <div class="maratona-hist-cabecalho">
                        <div class="maratona-hist-titulo">🏁 Histórico da Maratona</div>
                        <span style="font-size:11.5px;color:var(--text-muted);">${lista.length} ${lista.length === 1 ? "corrida" : "corridas"}</span>
                    </div>
                    <div class="maratona-hist-lista">
            `;

            lista.forEach(corrida => {
                const dataFmt = (typeof formatarDataHoraCurta === "function")
                    ? formatarDataHoraCurta(corrida.data)
                    : (corrida.data ? new Date(corrida.data).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—");
                const ehCompleto = corrida.status === "completo";
                const cfgMod = _maratonaObterCfgMod(corrida.modalidade);

                const tempoTotalStr = (corrida.tempoTotal > 0)
                    ? (corrida.tempoTotal / 1000).toFixed(2) + 's'
                    : '—';

                let blocosHtml = "";
                for (let i = 0; i < 4; i++) {
                    const t = corrida.temposBlocos && corrida.temposBlocos[i];
                    if (t > 0) {
                        blocosHtml += `<span class="maratona-hist-bloco-tag completo">B${i + 1}: ${(t / 1000).toFixed(1)}s</span>`;
                    } else if (!ehCompleto && i === (corrida.temposBlocos ? corrida.temposBlocos.length : 0)) {
                        blocosHtml += `<span class="maratona-hist-bloco-tag">B${i + 1}: Parou</span>`;
                    } else {
                        blocosHtml += `<span class="maratona-hist-bloco-tag">B${i + 1}: —</span>`;
                    }
                }

                html += `
                    <div class="maratona-hist-item ${ehCompleto ? '' : 'dnf'}">
                        <div class="maratona-hist-data">${escaparHtml(dataFmt)} <span class="maratona-hist-mod-tag">${cfgMod.icone} ${escaparHtml(cfgMod.nomeCurto)}</span></div>
                        <div class="maratona-hist-blocos">${blocosHtml}</div>
                        <div class="maratona-hist-tempo ${ehCompleto ? '' : 'dnf-tempo'}">
                            ${ehCompleto ? tempoTotalStr : 'DNF'}
                        </div>
                    </div>
                `;
            });

            html += `
                    </div>
                </div>
            `;

            container.innerHTML = html;
            container.classList.remove("hidden");

        } catch (e) {
            console.warn("[Desempenho] Falha ao renderizar histórico da maratona:", e);
            container.innerHTML = "";
            container.classList.add("hidden");
        }
    }
    // ▲▲▲ FIM [16.07]
