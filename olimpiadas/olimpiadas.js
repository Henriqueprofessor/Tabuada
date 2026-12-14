// ═══════════════════════════════════════════════════════════════════════
// OLIMPÍADAS DA TABUADA CEIB 2026 — MÓDULO 100% INDEPENDENTE
// Arquivo: olimpiadas/olimpiadas.js
// Isolado em Firebase: copa_olimpiadas/*  |  localStorage: olimp_*
// ═══════════════════════════════════════════════════════════════════════
(function () {
    "use strict";

    // ─── [1] Constantes e Caminhos Isolados ────────────────────────────
    const CAMINHO_OLIMP = "copa_olimpiadas";
    const CAMINHO_META = `${CAMINHO_OLIMP}/meta`;
    const CAMINHO_RANKINGS = `${CAMINHO_OLIMP}/rankings`;
    const CAMINHO_HISTORICO = `${CAMINHO_OLIMP}/historico`;
    const CAMINHO_RESUMO = `${CAMINHO_OLIMP}/resumo_alunos`;
    const CAMINHO_MAPA = `${CAMINHO_OLIMP}/mapa`;
    const CAMINHO_MEDALS = `${CAMINHO_OLIMP}/medals`;
    const CAMINHO_ESTRELAS = `${CAMINHO_OLIMP}/estrelas`;
    const CAMINHO_SECOES = `${CAMINHO_OLIMP}/secoes_completas`;

    const PREFIXO_LOCAL_MAPA = "olimp_mapa_";
    const PREFIXO_LOCAL_ALBUM_VISTAS = "olimp_album_vistas_";
    const STORAGE_OLIMP_COACH_ABERTO = "olimp_coach_aberto";

    const TURMAS_LISTA = ["901", "1001", "1002", "1003", "1004", "2001", "2002", "2003", "3001", "3002"];
    const MIN_ALUNOS_TURMA_OLIMP = 3;
    const JANELA_MAPA_OLIMP = 10;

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

    const OLIMP_SECOES = [
        { id: "largada", nome: "Largada Olímpica", icone: "🚦", descricao: "Seus primeiros passos na pista.", bonusEstrelas: 5, badge: "🚦 Largada" },
        { id: "tempo_pista", nome: "Reis do Cronômetro", icone: "⏱️", descricao: "Provas por tempo: 100m, 200m e Maratona.", bonusEstrelas: 8, badge: "⏱️ Cronômetro" },
        { id: "distancia_pista", nome: "Especialistas em Distância", icone: "🎯", descricao: "Sprint 10, Meia 20 e Ultra 50.", bonusEstrelas: 8, badge: "🎯 Precisão Veloz" },
        { id: "precisao_olimpica", nome: "Mira Olímpica", icone: "🏹", descricao: "Velocidade sem perder a pontaria.", bonusEstrelas: 10, badge: "🏹 Cirúrgico" },
        { id: "espirito_olimpico", nome: "Espírito Olímpico", icone: "🔥", descricao: "Constância, polivalência e dedicação.", bonusEstrelas: 10, badge: "🔥 Atleta Completo" }
    ];

    const OLIMP_RARIDADES = {
        comum:    { nome: "Comum",    emoji: "⚪", cor: "#94a3b8" },
        incomum:  { nome: "Incomum",  emoji: "🟢", cor: "#22c55e" },
        raro:     { nome: "Raro",     emoji: "🔵", cor: "#0ea5e9" },
        epico:    { nome: "Épico",    emoji: "🟣", cor: "#a855f7" },
        lendario: { nome: "Lendário", emoji: "🟡", cor: "#f59e0b" }
    };

    const OLIMP_PATENTES = [
        { id: "aspirante",      nome: "Aspirante",      icone: "👟", minEstrelas: 0,   frase: "Você entrou na pista olímpica!" },
        { id: "velocista",      nome: "Velocista",      icone: "⚡", minEstrelas: 10,  frase: "Seu ritmo já impressiona!" },
        { id: "atleta",         nome: "Atleta",         icone: "🏃", minEstrelas: 25,  frase: "Firme em todas as provas!" },
        { id: "campeao",        nome: "Campeão",        icone: "🏅", minEstrelas: 45,  frase: "Disputando o topo olímpico!" },
        { id: "olimpico",       nome: "Olímpico",       icone: "🌟", minEstrelas: 70,  frase: "Referência em velocidade e precisão!" },
        { id: "lenda_olimpica", nome: "Lenda Olímpica", icone: "👑", minEstrelas: 100, frase: "Entrou para a história das Olimpíadas!" }
    ];

    const OLIMP_MEDALS = [
        // Largada
        { id: "olimp_estreia", nome: "Primeira Largada", icone: "🚦", secao: "largada", raridade: "comum", estrelas: 1, requisito: "Completar 1 corrida oficial nas Olimpíadas.", dica: "Escolha qualquer prova e corra até o fim!", condicao: r => r.totalCorridas >= 1, progresso: r => ({ atual: r.totalCorridas, alvo: 1, unidade: "corridas" }) },
        { id: "olimp_elegivel", nome: "Qualificado!", icone: "🎟️", secao: "largada", raridade: "comum", estrelas: 2, requisito: "Entrar no ranking (≥ 80% de precisão) em qualquer prova.", dica: "Acerte pelo menos 80% das contas em uma corrida.", condicao: r => r.corridasElegiveis >= 1, progresso: r => ({ atual: r.corridasElegiveis, alvo: 1, unidade: "qualificadas" }) },
        { id: "olimp_treino", nome: "Aquecimento Olímpico", icone: "🎯", secao: "largada", raridade: "comum", estrelas: 1, requisito: "Concluir 1 Treino Olímpico.", dica: "Use o modo Treino Olímpico para aquecer.", condicao: r => r.treinosConcluidos >= 1, progresso: r => ({ atual: r.treinosConcluidos, alvo: 1, unidade: "treinos" }) },
        { id: "olimp_volta_amanha", nome: "Rotina de Atleta", icone: "🌅", secao: "largada", raridade: "incomum", estrelas: 2, requisito: "Correr nas Olimpíadas em 2 dias diferentes.", dica: "Volte amanhã para mais uma corrida!", condicao: r => r.diasDistintosCount >= 2, progresso: r => ({ atual: r.diasDistintosCount, alvo: 2, unidade: "dias" }) },

        // Reis do Cronômetro (Tempo)
        { id: "olimp_100m_veloz", nome: "Velocista 100m", icone: "🏃", secao: "tempo_pista", raridade: "incomum", estrelas: 3, requisito: "Fazer 25+ acertos nos 100m (elegível ≥ 80%).", dica: "Corra os 100m com foco em ritmo contínuo.", condicao: r => (r.melhoresPorProva?.["100m"]?.acertos || 0) >= 25, progresso: r => ({ atual: r.melhoresPorProva?.["100m"]?.acertos || 0, alvo: 25, unidade: "acertos (100m)" }) },
        { id: "olimp_100m_ouro", nome: "Relâmpago 100m", icone: "⚡", secao: "tempo_pista", raridade: "epico", estrelas: 6, requisito: "Fazer 40+ acertos nos 100m (elegível ≥ 80%).", dica: "Mais de 1 acerto a cada 1,5 segundo!", condicao: r => (r.melhoresPorProva?.["100m"]?.acertos || 0) >= 40, progresso: r => ({ atual: r.melhoresPorProva?.["100m"]?.acertos || 0, alvo: 40, unidade: "acertos (100m)" }) },
        { id: "olimp_200m_veloz", nome: "Corredor 200m", icone: "🏃‍♂️", secao: "tempo_pista", raridade: "incomum", estrelas: 3, requisito: "Fazer 45+ acertos nos 200m (elegível ≥ 80%).", dica: "Mantenha a concentração pelos 2 minutos.", condicao: r => (r.melhoresPorProva?.["200m"]?.acertos || 0) >= 45, progresso: r => ({ atual: r.melhoresPorProva?.["200m"]?.acertos || 0, alvo: 45, unidade: "acertos (200m)" }) },
        { id: "olimp_200m_ouro", nome: "Meteoro 200m", icone: "☄️", secao: "tempo_pista", raridade: "epico", estrelas: 6, requisito: "Fazer 75+ acertos nos 200m (elegível ≥ 80%).", dica: "Ritmo constante sem gastar erros!", condicao: r => (r.melhoresPorProva?.["200m"]?.acertos || 0) >= 75, progresso: r => ({ atual: r.melhoresPorProva?.["200m"]?.acertos || 0, alvo: 75, unidade: "acertos (200m)" }) },
        { id: "olimp_maratona_finisher", nome: "Maratonista", icone: "🏃‍♀️", secao: "tempo_pista", raridade: "raro", estrelas: 4, requisito: "Completar os 5 min da Maratona com ≥ 80% de precisão.", dica: "Resistência pura: não deixe os erros acumularem!", condicao: r => !!r.melhoresPorProva?.["maratona"]?.elegivel, progresso: r => ({ atual: r.melhoresPorProva?.["maratona"]?.elegivel ? 1 : 0, alvo: 1, unidade: "maratona" }) },
        { id: "olimp_maratona_lenda", nome: "Titã da Maratona", icone: "🏆", secao: "tempo_pista", raridade: "lendario", estrelas: 10, requisito: "Fazer 150+ acertos na Maratona (elegível ≥ 80%).", dica: "Para os mestres absolutos da resistência.", condicao: r => (r.melhoresPorProva?.["maratona"]?.acertos || 0) >= 150, progresso: r => ({ atual: r.melhoresPorProva?.["maratona"]?.acertos || 0, alvo: 150, unidade: "acertos" }) },

        // Especialistas em Distância
        { id: "olimp_sprint10_ok", nome: "Partida Sprint 10", icone: "🎯", secao: "distancia_pista", raridade: "incomum", estrelas: 2, requisito: "Entrar no ranking do Sprint 10 (≥ 80%).", dica: "Acerte pelo menos 8 das 10 contas.", condicao: r => !!r.melhoresPorProva?.["sprint_10"]?.elegivel, progresso: r => ({ atual: r.melhoresPorProva?.["sprint_10"]?.elegivel ? 1 : 0, alvo: 1, unidade: "prova" }) },
        { id: "olimp_sprint10_flash", nome: "Flash Sprint 10", icone: "💨", secao: "distancia_pista", raridade: "raro", estrelas: 5, requisito: "Completar Sprint 10 em até 18,0s (elegível ≥ 80%).", dica: "Sem erros e respondendo em menos de 1,8s por conta.", condicao: r => (r.melhoresPorProva?.["sprint_10"]?.tempoTotalMs || 999999) <= 18000, progresso: null },
        { id: "olimp_meia20_flash", nome: "Águia Meia 20", icone: "🦅", secao: "distancia_pista", raridade: "epico", estrelas: 6, requisito: "Completar Meia 20 em até 35,0s (elegível ≥ 80%).", dica: "Evite punições de +3s mantendo foco total.", condicao: r => (r.melhoresPorProva?.["meia_20"]?.tempoTotalMs || 999999) <= 35000, progresso: null },
        { id: "olimp_ultra50_mestre", nome: "Lenda Ultra 50", icone: "💎", secao: "distancia_pista", raridade: "lendario", estrelas: 10, requisito: "Completar Ultra 50 em até 90,0s (elegível ≥ 80%).", dica: "50 contas em alto nível de concentração.", condicao: r => (r.melhoresPorProva?.["ultra_50"]?.tempoTotalMs || 999999) <= 90000, progresso: null },

        // Mira Olímpica
        { id: "olimp_zero_erro", nome: "Mira Perfeita", icone: "🏹", secao: "precisao_olimpica", raridade: "raro", estrelas: 4, requisito: "Terminar uma corrida (10+ contas) com 100% de precisão.", dica: "Zero erros do início ao fim!", condicao: r => (r.corridasPerfeitas || 0) >= 1, progresso: r => ({ atual: r.corridasPerfeitas || 0, alvo: 1, unidade: "perfeita" }) },
        { id: "olimp_cirurgico", nome: "Atirador de Elite", icone: "🎖️", secao: "precisao_olimpica", raridade: "epico", estrelas: 7, requisito: "Acumular 5 corridas oficiais com 100% de precisão.", dica: "Consistência impecável na mira.", condicao: r => (r.corridasPerfeitas || 0) >= 5, progresso: r => ({ atual: r.corridasPerfeitas || 0, alvo: 5, unidade: "perfeitas" }) },
        { id: "olimp_500_acertos", nome: "Artilheiro Olímpico", icone: "✅", secao: "precisao_olimpica", raridade: "epico", estrelas: 8, requisito: "Somar 500 acertos acumulados nas Olimpíadas.", dica: "Cada corrida oficial soma acertos no seu total.", condicao: r => (r.totalAcertos || 0) >= 500, progresso: r => ({ atual: r.totalAcertos || 0, alvo: 500, unidade: "acertos" }) },

        // Espírito Olímpico
        { id: "olimp_5_corridas", nome: "Ritmo de Pista", icone: "👟", secao: "espirito_olimpico", raridade: "comum", estrelas: 2, requisito: "Completar 5 corridas oficiais.", dica: "Pratique em provas curtas ou longas.", condicao: r => (r.totalCorridas || 0) >= 5, progresso: r => ({ atual: r.totalCorridas || 0, alvo: 5, unidade: "corridas" }) },
        { id: "olimp_15_corridas", nome: "Incansável", icone: "🔥", secao: "espirito_olimpico", raridade: "raro", estrelas: 5, requisito: "Completar 15 corridas oficiais.", dica: "Dedicação total às Olimpíadas!", condicao: r => (r.totalCorridas || 0) >= 15, progresso: r => ({ atual: r.totalCorridas || 0, alvo: 15, unidade: "corridas" }) },
        { id: "olimp_polivalente", nome: "Triatleta", icone: "🌐", secao: "espirito_olimpico", raridade: "raro", estrelas: 5, requisito: "Ser elegível (≥ 80%) em 3 provas diferentes.", dica: "Experimente provas por tempo e por distância.", condicao: r => contarProvasElegiveis(r) >= 3, progresso: r => ({ atual: contarProvasElegiveis(r), alvo: 3, unidade: "provas" }) },
        { id: "olimp_hexatleta", nome: "Hexatleta Supremo", icone: "👑", secao: "espirito_olimpico", raridade: "lendario", estrelas: 12, requisito: "Ser elegível (≥ 80%) nas 6 provas olímpicas.", dica: "100m, 200m, Maratona, Sprint 10, Meia 20 e Ultra 50!", condicao: r => contarProvasElegiveis(r) >= 6, progresso: r => ({ atual: contarProvasElegiveis(r), alvo: 6, unidade: "provas" }) }
    ];

    const OLIMP_MEDALS_POR_ID = Object.fromEntries(OLIMP_MEDALS.map(m => [m.id, m]));

    function contarProvasElegiveis(r) {
        if (!r || !r.melhoresPorProva) return 0;
        return Object.values(r.melhoresPorProva).filter(p => p && p.elegivel).length;
    }

    // ─── [2] Estado Interno do Módulo ──────────────────────────────────
    let corridaEstado = null;
    let corridaModoSelecionado = "oficial"; // "oficial" | "treino"
    let corridaTipoSelecionado = "tempo";   // "tempo" | "distancia"
    let corridaModSelecionada = "0-10";

    let rankEscopo = "geral";     // "geral" | "turmas" | "porTurma"
    let rankTipo = "tempo";       // "tempo" | "distancia"
    let rankDistId = "100m";
    let rankMod = "0-10";
    let rankTurma = null;

    let albumEstado = { nome: null, turma: null, persistidas: {}, resumo: null, estrelas: 0, secoes: {}, filtroStatus: "todas", filtroSecao: "todas" };
    let hallCache = { dados: null, ts: 0 };
    let metaCache = { dados: null, ts: 0 };

    // ─── [3] Ponte Segura com o App Principal ──────────────────────────
    function app() { return window.copaApp || {}; }
    function db() { return app().database || (typeof database !== "undefined" ? database : null); }
    function getNome() { return app().obterNomeAluno ? app().obterNomeAluno() : (localStorage.getItem("nomeAlunoAtual") || ""); }
    function getTurma() { return app().obterTurmaAluno ? app().obterTurmaAluno() : (localStorage.getItem("turmaAlunoAtual") || ""); }
    function getChave(n, t) {
        if (app().chaveAluno) return app().chaveAluno(n, t);
        return `${String(n || "").trim().toLowerCase().replace(/\s+/g, " ")}|${t}`.replace(/[.#$\/\[\]]/g, "_");
    }
    function esc(s) {
        if (app().escaparHtml) return app().escaparHtml(s);
        const d = document.createElement("div"); d.innerText = s == null ? "" : String(s); return d.innerHTML;
    }
    function norm(s) {
        if (app().normalizarNome) return app().normalizarNome(s);
        return String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
    }
    function nomePublico(n) {
        if (app().obterNomePublico) return app().obterNomePublico(n);
        const p = String(n || "").trim().split(/\s+/);
        if (p.length <= 1) return p[0] || "Anônimo";
        if (p.length === 2) return `${p[0]} ${p[1].charAt(0)}.`;
        return `${p[0]} ${p[p.length - 1]}`;
    }
    function ehProf() { return app().professorAutenticado ? app().professorAutenticado() : false; }
    function exigirProf() { return app().exigirProfessorAutenticado ? app().exigirProfessorAutenticado() : false; }
    function notif(m, t = "info", d = 3500) { if (app().notificar) app().notificar(m, t, d); }
    function getMods() {
        return app().MODALIDADES || {
            "2-5": { nome: "Tabuadas do 2 ao 5", fatores: [2, 3, 4, 5] },
            "6-9": { nome: "Tabuadas do 6 ao 9", fatores: [6, 7, 8, 9] },
            "0-10": { nome: "Completa - Tabuadas do 1 ao 10", fatores: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }
        };
    }
    function fmtDataCurta(ts) { return app().formatarDataCurta ? app().formatarDataCurta(ts) : "--"; }
    function fmtDataHora(ts) { return app().formatarDataHoraCurta ? app().formatarDataHoraCurta(ts) : "--"; }
    function chaveDia(ts) {
        const d = new Date(ts || Date.now());
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }

    function _irParaTelaOlimpiadas(abaNavAtiva) {
        const todas = document.querySelectorAll('main > .card');
        todas.forEach(c => c.classList.add("hidden"));
        const host = document.getElementById("tela-olimpiadas");
        if (host) host.classList.remove("hidden");

        const nav = document.getElementById("bottom-nav-global");
        if (nav) {
            const mostrarNav = abaNavAtiva !== "jogo";
            nav.classList.toggle("hidden", !mostrarNav);
            nav.querySelectorAll(".bottom-nav-btn").forEach(b => {
                b.classList.toggle("ativo", b.dataset.tela === abaNavAtiva);
            });
        }
        const fab = document.getElementById("coach-fab");
        if (fab) {
            if (abaNavAtiva === "jogo") fab.classList.add("hidden");
            else fab.classList.remove("hidden");
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    // ─── [4] Ciclo Independente do Evento Olimpíadas ───────────────────
    async function obterMeta(forcar = false) {
        const agora = Date.now();
        if (!forcar && metaCache.dados && (agora - metaCache.ts) < 25000) return metaCache.dados;
        const databaseRef = db();
        if (!databaseRef) return { status: "ativa", nome: "Olimpíadas da Tabuada CEIB 2026" };
        try {
            const snap = await databaseRef.ref(CAMINHO_META).once("value");
            const val = snap.val() || { status: "ativa", nome: "Olimpíadas da Tabuada CEIB 2026" };
            if (!val.status) val.status = "ativa";
            metaCache = { dados: val, ts: agora };
            return val;
        } catch (e) {
            return { status: "ativa", nome: "Olimpíadas da Tabuada CEIB 2026" };
        }
    }

    // ─── [5] Home Independente das Olimpíadas ──────────────────────────
    async function renderizarHome() {
        const telaInicial = document.getElementById("tela-inicial");
        if (!telaInicial) return;

        let container = document.getElementById("olimpiadas-home-container");
        if (!container) {
            container = document.createElement("div");
            container.id = "olimpiadas-home-container";
            const hero = document.getElementById("hero-classificatoria-normal");
            if (hero && hero.nextSibling) telaInicial.insertBefore(container, hero.nextSibling);
            else telaInicial.appendChild(container);
        }

        const nome = getNome();
        const turma = getTurma();
        const meta = await obterMeta();
        const status = meta.status || "ativa";

        const badgeStatus =
            status === "ativa" ? `<span class="olimp-badge-status ativa">🟢 Pista Aberta</span>` :
            status === "pausada" ? `<span class="olimp-badge-status pausada">⏸️ Pausada</span>` :
            `<span class="olimp-badge-status encerrada">🏁 Encerrada</span>`;

        let statsHtml = `<div class="olimp-home-empty">Identifique-se para registrar seus recordes, medalhas e evolução olímpica.</div>`;
        if (nome && turma) {
            try {
                const resumo = await obterResumoAluno(nome, turma);
                const qtdMed = Object.keys(await obterMedalsAluno(nome, turma)).length;
                const estrelas = await obterEstrelasAluno(nome, turma);
                const patente = calcularPatente(estrelas);
                statsHtml = `
                    <div class="olimp-home-stats">
                        <div class="olimp-home-stat"><strong>${resumo.totalCorridas || 0}</strong><span>Corridas</span></div>
                        <div class="olimp-home-stat"><strong>${resumo.corridasElegiveis || 0}</strong><span>Elegíveis</span></div>
                        <div class="olimp-home-stat"><strong>${qtdMed}/${OLIMP_MEDALS.length}</strong><span>Medalhas</span></div>
                        <div class="olimp-home-stat"><strong>${patente.icone} ${estrelas}⭐</strong><span>${esc(patente.nome)}</span></div>
                    </div>`;
            } catch (e) { }
        }

        const btnOficialDis = status !== "ativa" ? "disabled" : "";
        const avisoStatus = status !== "ativa"
            ? `<div class="olimp-aviso-pausa">${status === "pausada" ? "⏸️ As corridas oficiais estão pausadas temporariamente. Aproveite o Treino Olímpico!" : "🏁 As Olimpíadas encerraram! Confira o Ranking e o Hall da Fama."}</div>`
            : "";

        container.innerHTML = `
            <div class="olimp-home-card">
                <div class="olimp-home-topo">
                    <div class="olimp-home-titulo">🏟️ ${esc(meta.nome || "Olimpíadas da Tabuada")}</div>
                    ${badgeStatus}
                </div>
                <p class="olimp-home-desc">Competições independentes de <strong>velocidade e fluência</strong>. Escolha provas por Tempo ou Distância — com <strong>≥ 80% de precisão</strong> você entra no Ranking Olímpico!</p>
                ${statsHtml}
                ${avisoStatus}
                <div class="olimp-home-acoes">
                    <button class="olimp-btn-primary" onclick="OlimpiadasModule.abrir('oficial')" ${btnOficialDis}>🏁 Correr Oficial</button>
                    <button class="olimp-btn-treino" onclick="OlimpiadasModule.abrir('treino')">🎯 Treino Olímpico</button>
                </div>
                <div class="olimp-home-links">
                    <button class="home-btn-link" onclick="OlimpiadasModule.abrirRanking()">🏆 Ranking Olímpico</button>
                    <button class="home-btn-link" onclick="OlimpiadasModule.abrirDesempenho()">📊 Meu Desempenho</button>
                </div>
            </div>
        `;
        atualizarBadgeAlbum();
    }

    function limparHome() {
        document.getElementById("olimpiadas-home-container")?.remove();
    }

    // ─── [6] Tela Principal: Seleção, Pista e Resultado ────────────────
    async function abrir(modoInicial = "oficial") {
        const nome = getNome();
        const turma = getTurma();

        if (!nome || !turma) {
            notif("Para participar das Olimpíadas, identifique-se primeiro.", "aviso", 4000);
            window._redirecionarParaOlimpiadas = true;
            if (typeof mostrarTela === "function") mostrarTela("tela-single");
            return;
        }
        if (corridaEstado && corridaEstado.ativa) {
            notif("Você já tem uma corrida em andamento.", "aviso", 3500);
            return;
        }

        const meta = await obterMeta(true);
        if (modoInicial === "oficial" && meta.status !== "ativa") {
            notif(meta.status === "pausada" ? "⏸️ As corridas oficiais estão pausadas. Abrindo em Modo Treino!" : "🏁 Evento encerrado. Abrindo em Modo Treino!", "info", 4500);
            corridaModoSelecionado = "treino";
        } else {
            corridaModoSelecionado = modoInicial === "treino" ? "treino" : "oficial";
        }

        _irParaTelaOlimpiadas(null);
        await _renderizarSelecaoCorrida();
    }

    async function _renderizarSelecaoCorrida() {
        const host = document.getElementById("tela-olimpiadas");
        if (!host) return;

        const nome = getNome();
        const turma = getTurma();
        const resumo = (nome && turma) ? await obterResumoAluno(nome, turma) : {};
        const mods = getMods();
        const meta = await obterMeta();
        const podeOficial = meta.status === "ativa";

        const modBtns = Object.entries(mods).map(([k, v]) => {
            const ativa = corridaModSelecionada === k ? "ativa" : "";
            const sub = k === "0-10" ? "100 operações" : "40 operações";
            return `<button type="button" class="corrida-mod-btn ${ativa}" data-mod="${k}" onclick="OlimpiadasModule.selecionarMod('${k}')">${k === "2-5" ? "📚" : k === "6-9" ? "🎯" : "⭐"} ${esc(v.nome)}<small>${sub}</small></button>`;
        }).join("");

        const renderCardDist = (d) => {
            const cls = d.id === "100m" || d.id === "sprint_10" ? "dist-100" : d.id === "200m" || d.id === "meia_20" ? "dist-200" : "dist-maratona";
            const chips = d.tipo === "tempo"
                ? `<span class="corrida-dist-chip">⏱️ ${d.duracaoSeg / 60} min</span><span class="corrida-dist-chip">❌ ${d.errosMax} erros</span>`
                : `<span class="corrida-dist-chip">🔢 ${d.targetPerguntas} perguntas</span><span class="corrida-dist-chip">⏱️ +3s por erro</span>`;

            const rec = resumo?.melhoresPorProva?.[d.id];
            let recHtml = `<div class="olimp-card-rec vazio">Sem marca oficial ainda</div>`;
            if (rec && rec.elegivel) {
                const marca = d.tipo === "tempo" ? `${rec.acertos} acertos` : `${(rec.tempoTotalMs / 1000).toFixed(2)}s`;
                recHtml = `<div class="olimp-card-rec">🏅 Melhor: <strong>${marca}</strong> (${Math.round((rec.precisao || 0) * 100)}%)</div>`;
            }

            return `
                <div class="corrida-dist-card ${cls}">
                    <span class="corrida-dist-icone">${d.icone}</span>
                    <div class="corrida-dist-nome">${esc(d.label)}</div>
                    <p class="corrida-dist-desc">${esc(d.subtitulo)}</p>
                    <div class="corrida-dist-detalhes">${chips}</div>
                    ${recHtml}
                    <button class="corrida-dist-btn" onclick="OlimpiadasModule.iniciar('${d.id}')">▶ ${corridaModoSelecionado === "treino" ? "Treinar" : "Correr"} ${esc(d.label)}</button>
                    <button class="corrida-dist-btn sec" style="background:rgba(34,211,238,.1);color:#22d3ee;border:1px solid rgba(34,211,238,.3);box-shadow:none;margin-top:6px;font-size:12px;padding:8px;" onclick="OlimpiadasModule.abrirRanking('${d.id}')">🏆 Ver Ranking</button>
                </div>`;
        };

        const cardsTempo = ["100m", "200m", "maratona"].map(id => renderCardDist(CORRIDA_DISTANCIAS[id])).join("");
        const cardsDist = ["sprint_10", "meia_20", "ultra_50"].map(id => renderCardDist(CORRIDA_DISTANCIAS[id])).join("");

        host.innerHTML = `
            <div class="corrida-view">
                <div class="corrida-cabecalho">
                    <div class="corrida-cabecalho-esq">
                        <button class="corrida-btn-sair" onclick="mostrarTela('tela-inicial')">← Início</button>
                        <div class="card-titulo-com-ajuda" style="margin:0;">
                            <h2 class="corrida-titulo-tela" style="margin:0;">🏟️ Corridas Olímpicas</h2>
                            <button type="button" class="btn-como-funciona-inline" onclick="OlimpiadasModule.abrirComoFunciona()" title="Como funciona?">?</button>
                        </div>
                    </div>
                </div>

                <div class="olimp-modo-switch">
                    <button type="button" class="olimp-modo-btn ${corridaModoSelecionado === "oficial" ? "ativa" : ""}" onclick="OlimpiadasModule.selecionarModo('oficial')" ${podeOficial ? "" : "disabled"}>🏆 Modo Oficial <small>${podeOficial ? "Vale ranking e medalhas" : "Indisponível agora"}</small></button>
                    <button type="button" class="olimp-modo-btn treino ${corridaModoSelecionado === "treino" ? "ativa" : ""}" onclick="OlimpiadasModule.selecionarModo('treino')">🎯 Treino Olímpico <small>Livre · não entra no ranking</small></button>
                </div>

                <div class="corrida-selecao-secao">
                    <div class="corrida-selecao-rotulo">📚 Modalidade</div>
                    <div class="corrida-selecao-mods">${modBtns}</div>
                </div>

                <div class="corrida-tipo-seletor" role="tablist">
                    <button type="button" class="corrida-tipo-btn ${corridaTipoSelecionado === "tempo" ? "ativa" : ""}" onclick="OlimpiadasModule.selecionarTipo('tempo')">⏱️ Corrida por Tempo</button>
                    <button type="button" class="corrida-tipo-btn ${corridaTipoSelecionado === "distancia" ? "ativa" : ""}" onclick="OlimpiadasModule.selecionarTipo('distancia')">🎯 Corrida por Distância</button>
                </div>

                <div class="corrida-selecao-dists ${corridaTipoSelecionado === "tempo" ? "" : "hidden"}">${cardsTempo}</div>
                <div class="corrida-selecao-dists ${corridaTipoSelecionado === "distancia" ? "" : "hidden"}">${cardsDist}</div>
            </div>`;
    }

    function selecionarModo(modo) {
        corridaModoSelecionado = modo === "treino" ? "treino" : "oficial";
        _renderizarSelecaoCorrida();
    }
    function selecionarMod(mod) {
        if (!getMods()[mod]) return;
        corridaModSelecionada = mod;
        _renderizarSelecaoCorrida();
    }
    function selecionarTipo(tipo) {
        corridaTipoSelecionado = tipo === "distancia" ? "distancia" : "tempo";
        _renderizarSelecaoCorrida();
    }

    async function iniciar(distanciaId, focoOperacoesCustom = null) {
        const cfgDist = CORRIDA_DISTANCIAS[distanciaId];
        if (!cfgDist) return;

        const nome = getNome();
        const turma = getTurma();
        if (!nome || !turma) {
            notif("Identifique-se primeiro.", "aviso");
            window._redirecionarParaOlimpiadas = true;
            if (typeof mostrarTela === "function") mostrarTela("tela-single");
            return;
        }

        const ehTreino = corridaModoSelecionado === "treino" || !!focoOperacoesCustom;
        if (!ehTreino) {
            const meta = await obterMeta(true);
            if (meta.status !== "ativa") {
                notif("⏸️ A pista oficial não está aberta no momento. Use o Treino Olímpico.", "aviso", 5000);
                return;
            }
            if (typeof app().verificarVinculo === "function") {
                try {
                    const vinc = await app().verificarVinculo(nome, turma);
                    if (!vinc.permitido) {
                        notif(vinc.mensagem, "aviso", 7000);
                        return;
                    }
                } catch (e) { }
            }
        }

        if (corridaEstado && corridaEstado.timerIntervalId) clearInterval(corridaEstado.timerIntervalId);

        corridaEstado = {
            distanciaId,
            distancia: cfgDist,
            tipo: cfgDist.tipo,
            modalidade: corridaModSelecionada,
            ehTreino,
            nome,
            turma,
            deck: _gerarDeck(corridaModSelecionada, focoOperacoesCustom),
            deckIndex: 0,
            focoCustom: focoOperacoesCustom,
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

        _irParaTelaOlimpiadas("jogo");
        _renderizarTelaJogo();
        _iniciarTimer();
        _proximaConta();
    }

    function _renderizarTelaJogo() {
        const host = document.getElementById("tela-olimpiadas");
        if (!host || !corridaEstado) return;
        const badgeModo = corridaEstado.ehTreino ? "🎯 TREINO OLÍMPICO" : `🏆 OFICIAL · ${esc(corridaEstado.distancia.label)}`;

        host.innerHTML = `
            <div class="corrida-view">
                <div class="olimp-jogo-topo">
                    <span class="olimp-jogo-badge ${corridaEstado.ehTreino ? "treino" : ""}">${badgeModo}</span>
                    <button type="button" class="corrida-btn-sair" onclick="OlimpiadasModule.cancelarCorrida()">✕ Sair</button>
                </div>
                <div class="corrida-hud">
                    <div class="corrida-hud-lado">
                        <span class="corrida-hud-rotulo">✅ Acertos</span>
                        <span class="corrida-hud-valor acertos" id="olimp-hud-acertos">0</span>
                    </div>
                    <div class="corrida-hud-centro">
                        <div class="corrida-timer-display" id="olimp-timer-display">${corridaEstado.tipo === "tempo" ? "0:00" : "0:00.0"}</div>
                        <div class="corrida-timer-barra" id="olimp-timer-barra">
                            <div class="corrida-timer-fill" id="olimp-timer-fill"></div>
                        </div>
                    </div>
                    <div class="corrida-hud-lado">
                        <span class="corrida-hud-rotulo">❌ Erros</span>
                        <span class="corrida-hud-valor erros" id="olimp-hud-erros">0</span>
                        <div class="corrida-erros-dots" id="olimp-erros-dots" aria-hidden="true"></div>
                    </div>
                </div>
                <div class="corrida-jogo-card">
                    <div class="corrida-conta" id="olimp-conta">× = ?</div>
                    <div class="corrida-opcoes" id="olimp-opcoes">
                        <button type="button" class="corrida-opcao" onclick="OlimpiadasModule.responder(this)"></button>
                        <button type="button" class="corrida-opcao" onclick="OlimpiadasModule.responder(this)"></button>
                        <button type="button" class="corrida-opcao" onclick="OlimpiadasModule.responder(this)"></button>
                        <button type="button" class="corrida-opcao" onclick="OlimpiadasModule.responder(this)"></button>
                    </div>
                </div>
            </div>`;
        _atualizarDotsErros();
        if (corridaEstado.tipo === "tempo") _atualizarDisplayTimer(corridaEstado.timerMs);
        else _atualizarDisplayTimerProg(0);
    }

    function _gerarDeck(modalidade, focoOps) {
        if (Array.isArray(focoOps) && focoOps.length > 0) {
            const ops = [];
            while (ops.length < 30) {
                focoOps.forEach(op => ops.push({ fA: op.fA, fB: op.fB, produto: op.fA * op.fB }));
            }
            for (let i = ops.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [ops[i], ops[j]] = [ops[j], ops[i]];
            }
            return ops;
        }
        const fatores = getMods()[modalidade]?.fatores || [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
        const ops = [];
        fatores.forEach(a => { for (let b = 1; b <= 10; b++) ops.push({ fA: a, fB: b, produto: a * b }); });
        for (let i = ops.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [ops[i], ops[j]] = [ops[j], ops[i]];
        }
        return ops;
    }

    function _iniciarTimer() {
        if (!corridaEstado) return;
        corridaEstado.timerIntervalId = setInterval(_tickTimer, 100);
    }

    function _tickTimer() {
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
        const display = document.getElementById("olimp-timer-display");
        const barra = document.getElementById("olimp-timer-barra");
        const fill = document.getElementById("olimp-timer-fill");
        if (!display) return;
        const seg = Math.max(0, Math.ceil(restanteMs / 1000));
        display.textContent = `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, "0")}`;
        const pct = corridaEstado ? (restanteMs / corridaEstado.timerMs) : 0;
        if (fill) fill.style.width = Math.max(0, Math.min(100, pct * 100)) + "%";
        const urgente = pct <= 0.15;
        const apertado = pct <= 0.35 && !urgente;
        display.classList.toggle("urgente", urgente);
        display.classList.toggle("apertado", apertado);
        if (barra) { barra.classList.toggle("urgente", urgente); barra.classList.toggle("apertado", apertado); }
    }

    function _atualizarDisplayTimerProg(totalMs) {
        const display = document.getElementById("olimp-timer-display");
        const fill = document.getElementById("olimp-timer-fill");
        if (!display || !corridaEstado) return;
        const seg = Math.floor(totalMs / 1000);
        const ms = Math.floor((totalMs % 1000) / 100);
        display.textContent = `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, "0")}.${ms}`;
        const pct = (corridaEstado.totalRespondidas / corridaEstado.distancia.targetPerguntas) * 100;
        if (fill) fill.style.width = Math.max(0, Math.min(100, pct)) + "%";
    }

    function _proximaConta() {
        if (!corridaEstado || !corridaEstado.ativa || corridaEstado.finalizando) return;
        if (corridaEstado.deckIndex >= corridaEstado.deck.length) {
            corridaEstado.deck = _gerarDeck(corridaEstado.modalidade, corridaEstado.focoCustom);
            corridaEstado.deckIndex = 0;
        }
        const op = corridaEstado.deck[corridaEstado.deckIndex++];
        corridaEstado.perguntaAtual = op;
        const contaEl = document.getElementById("olimp-conta");
        if (contaEl) {
            contaEl.textContent = `${op.fA} × ${op.fB} = ?`;
            contaEl.classList.remove("erro-visual");
        }
        const opcoes = _gerarDistratores(op);
        document.querySelectorAll("#olimp-opcoes .corrida-opcao").forEach((btn, i) => {
            btn.classList.remove("certo", "errado");
            btn.disabled = false;
            btn.textContent = opcoes[i] !== undefined ? String(opcoes[i]) : "";
        });
        corridaEstado.tempoInicioConta = performance.now();
    }

    function _gerarDistratores(op) {
        if (typeof app().gerarDistratoresInteligentes === "function") {
            try { return app().gerarDistratoresInteligentes(op.fA, op.fB, op.produto, 4, corridaEstado.modalidade); } catch (e) { }
        }
        const arr = [op.produto];
        while (arr.length < 4) {
            const delta = (Math.floor(Math.random() * 7) - 3) || 2;
            const v = op.produto + delta;
            if (v > 0 && v <= 100 && !arr.includes(v)) arr.push(v);
        }
        return arr.sort((a, b) => a - b);
    }

    function responder(btn) {
        if (!corridaEstado || !corridaEstado.ativa || corridaEstado.finalizando || btn.disabled) return;
        const valor = parseInt(btn.textContent, 10);
        const op = corridaEstado.perguntaAtual;
        if (!Number.isFinite(valor) || !op) return;

        const acertou = valor === op.produto;
        const tempoMs = Math.max(1, performance.now() - corridaEstado.tempoInicioConta);
        corridaEstado.totalRespondidas++;

        document.querySelectorAll("#olimp-opcoes .corrida-opcao").forEach(b => { b.disabled = true; });

        if (acertou) {
            btn.classList.add("certo");
            if (app().somAcerto) app().somAcerto();
            corridaEstado.acertos++;
        } else {
            btn.classList.add("errado");
            if (app().somErro) app().somErro();
            const contaEl = document.getElementById("olimp-conta");
            if (contaEl) {
                contaEl.classList.add("erro-visual");
                setTimeout(() => contaEl.classList.remove("erro-visual"), 320);
            }
            corridaEstado.erros++;
            if (corridaEstado.tipo === "distancia") {
                corridaEstado.penaltyMs += corridaEstado.distancia.penaltyMs;
                const display = document.getElementById("olimp-timer-display");
                if (display) { display.style.color = "#ef4444"; setTimeout(() => { display.style.color = ""; }, 600); }
            }
            corridaEstado.errosDetalhes.push({ fA: op.fA, fB: op.fB, produto: op.produto, respostaDada: valor });
        }

        const k = `${op.fA}x${op.fB}`;
        if (!corridaEstado.deltasMapa[k]) corridaEstado.deltasMapa[k] = { respostas: [] };
        corridaEstado.deltasMapa[k].respostas.push({ acertou, tempo: tempoMs / 1000 });

        const hudA = document.getElementById("olimp-hud-acertos");
        const hudE = document.getElementById("olimp-hud-erros");
        if (hudA) hudA.textContent = String(corridaEstado.acertos);
        if (hudE) hudE.textContent = String(corridaEstado.erros);
        _atualizarDotsErros();

        if (corridaEstado.tipo === "tempo" && corridaEstado.erros >= corridaEstado.distancia.errosMax) {
            setTimeout(() => finalizarCorrida("erros"), 220);
            return;
        }
        if (corridaEstado.tipo === "distancia" && corridaEstado.totalRespondidas >= corridaEstado.distancia.targetPerguntas) {
            setTimeout(() => finalizarCorrida("completo"), 220);
            return;
        }

        setTimeout(() => {
            if (corridaEstado && corridaEstado.ativa && !corridaEstado.finalizando) _proximaConta();
        }, 220);
    }

    function _atualizarDotsErros() {
        const dots = document.getElementById("olimp-erros-dots");
        if (!dots || !corridaEstado) return;
        const max = corridaEstado.tipo === "tempo" ? corridaEstado.distancia.errosMax : corridaEstado.distancia.targetPerguntas;
        let html = "";
        for (let i = 0; i < Math.min(max, 25); i++) {
            html += `<span class="corrida-erro-dot ${i < corridaEstado.erros ? "usado" : ""}"></span>`;
        }
        dots.innerHTML = html;
    }

    function cancelarCorrida() {
        if (!corridaEstado || !corridaEstado.ativa) return;
        if (!confirm("Deseja sair da pista agora? Esta tentativa não será salva.")) return;
        if (corridaEstado.timerIntervalId) clearInterval(corridaEstado.timerIntervalId);
        corridaEstado = null;
        if (typeof mostrarTela === "function") mostrarTela("tela-inicial");
    }

    // ─── [7] Finalização e Persistência Isolada ────────────────────────
    async function finalizarCorrida(motivo) {
        if (!corridaEstado || corridaEstado.finalizando) return;
        corridaEstado.finalizando = true;
        corridaEstado.ativa = false;
        if (corridaEstado.timerIntervalId) { clearInterval(corridaEstado.timerIntervalId); corridaEstado.timerIntervalId = null; }

        const st = corridaEstado;
        const totalMs = Math.round(performance.now() - st.timerInicioMs);
        const tempoTotalMs = st.tipo === "distancia" ? totalMs + st.penaltyMs : totalMs;
        const total = st.totalRespondidas;
        const precisao = total > 0 ? (st.acertos / total) : 0;
        const tempoMedioMs = total > 0 ? (totalMs / total) : 0;
        const elegivel = !st.ehTreino && precisao >= 0.80 && total > 0;

        const resultado = {
            id: `olimp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            nome: st.nome,
            turma: st.turma,
            modalidade: st.modalidade,
            distanciaId: st.distanciaId,
            distanciaLabel: st.distancia.label,
            tipo: st.tipo,
            ehTreino: st.ehTreino,
            acertos: st.acertos,
            erros: st.erros,
            totalRespondidas: total,
            precisao: Math.round(precisao * 10000) / 10000,
            tempoMedioMs: Math.round(tempoMedioMs),
            tempoTotalMs,
            data: new Date().toISOString(),
            elegivel,
            motivo,
            errosDetalhes: st.errosDetalhes || []
        };

        _irParaTelaOlimpiadas(null);
        _renderizarResultadoCorrida(resultado);

        try {
            await _incrementarMapaOlimpico(st.nome, st.turma, st.modalidade, st.deltasMapa);
            if (!st.ehTreino) {
                await _salvarHistoricoCorrida(resultado);
                if (elegivel) await _persistirRankingCorrida(resultado);
            }
            const resumoAtualizado = await _atualizarResumoAluno(resultado);
            const novasMedalhas = await _sincronizarMedalhasOlimpicas(st.nome, st.turma, resumoAtualizado);

            if (!st.ehTreino) {
                _renderMiniRankingResultado(resultado);
            }
            if (novasMedalhas.length > 0) {
                _exibirBannerNovasMedalhas(novasMedalhas);
                if (app().somColarFigurinha) app().somColarFigurinha();
                if (app().dispararConfetes) app().dispararConfetes();
            } else if (resultado.acertos > 0 && resultado.erros === 0 && !st.ehTreino) {
                if (app().somNovoRecorde) app().somNovoRecorde();
                if (app().dispararConfetes) app().dispararConfetes();
            } else if (app().somConclusao) {
                app().somConclusao();
            }
            atualizarBadgeAlbum();
            hallCache = { dados: null, ts: 0 };
        } catch (e) {
            console.warn("[Olimpíadas] Falha na persistência:", e);
        }
    }

    function _renderizarResultadoCorrida(resultado) {
        const host = document.getElementById("tela-olimpiadas");
        if (!host) return;

        const precisaoPct = Math.round((resultado.precisao || 0) * 100);
        const tempoMedioSeg = resultado.tempoMedioMs ? (resultado.tempoMedioMs / 1000) : 0;
        const tempoTotalSeg = resultado.tempoTotalMs ? (resultado.tempoTotalMs / 1000) : 0;

        let emoji = resultado.ehTreino ? "🎯" : "💪";
        let titulo = resultado.ehTreino ? "Treino Olímpico concluído!" : "Corrida encerrada";
        let sub = resultado.motivo === "erros" ? `Limite de ${resultado.erros} erros atingido.` : "Tempo concluído!";

        if (resultado.tipo === "distancia") {
            titulo = resultado.ehTreino ? "Treino de Distância concluído!" : "Distância concluída!";
            sub = `${resultado.totalRespondidas} perguntas em ${tempoTotalSeg.toFixed(2)}s.`;
        } else if (resultado.erros === 0 && resultado.motivo === "tempo") {
            emoji = "🏆";
            titulo = resultado.ehTreino ? "Treino perfeito!" : "Corrida perfeita!";
            sub = `${resultado.acertos} acertos sem nenhum erro!`;
        } else if (resultado.precisao >= 0.80 && !resultado.ehTreino) {
            emoji = "🌟";
            titulo = "Boa corrida!";
        }

        let elegHtml = "";
        if (resultado.ehTreino) {
            elegHtml = `<div class="corrida-eleg-card" style="background:rgba(124,58,237,0.14);border:1px solid rgba(168,85,247,0.45);border-left:4px solid #a855f7;">
                <span class="corrida-eleg-icone">🎯</span>
                <div>
                    <div class="corrida-eleg-titulo" style="color:#e9d5ff;">Modo Treino Olímpico</div>
                    <p class="corrida-eleg-desc" style="color:#ddd6fe;">Este treino contou para o seu <strong>Mapa Olímpico</strong> e medalhas de treino, sem entrar no ranking oficial.</p>
                </div>
            </div>`;
        } else if (resultado.elegivel) {
            elegHtml = `<div class="corrida-eleg-card eleg">
                <span class="corrida-eleg-icone">🏅</span>
                <div>
                    <div class="corrida-eleg-titulo">Elegível para o Ranking Olímpico!</div>
                    <p class="corrida-eleg-desc">Sua precisão (${precisaoPct}%) atingiu o mínimo de 80%. Marca registrada!</p>
                </div>
            </div>`;
        } else {
            const faltam = Math.max(0, 80 - precisaoPct);
            elegHtml = `<div class="corrida-eleg-card ineleg">
                <span class="corrida-eleg-icone">🎯</span>
                <div>
                    <div class="corrida-eleg-titulo">Abaixo de 80% de precisão</div>
                    <p class="corrida-eleg-desc">Você fez <strong>${precisaoPct}%</strong> (faltaram ${faltam}%). Sua corrida ficou salva no seu Desempenho e no Mapa Olímpico, mas não entrou no ranking.</p>
                </div>
            </div>`;
        }

        const errosHtml = (!resultado.errosDetalhes || !resultado.errosDetalhes.length)
            ? `<div class="corrida-revisao-vazio">✨ Nenhum erro nesta corrida!</div>`
            : `<div class="corrida-revisao-lista">${resultado.errosDetalhes.slice(0, 12).map(e => `
                <div class="corrida-revisao-item">
                    <span class="corrida-revisao-op">${e.fA} × ${e.fB}</span>
                    <span class="corrida-revisao-sua">${e.respostaDada}</span>
                    <span class="corrida-revisao-certa">${e.produto}</span>
                </div>`).join("")}</div>`;

        const tempoVal = resultado.tipo === "distancia" ? `${tempoTotalSeg.toFixed(2)}s` : (tempoMedioSeg > 0 ? `${tempoMedioSeg.toFixed(2)}s` : "—");
        const tempoLbl = resultado.tipo === "distancia" ? "⏱️ Tempo Total" : "⚡ Tempo Médio";

        host.innerHTML = `
            <div class="corrida-view">
                <div class="corrida-resultado-hero">
                    <span class="corrida-resultado-emoji">${emoji}</span>
                    <h2 class="corrida-resultado-titulo">${titulo}</h2>
                    <p class="corrida-resultado-sub">${esc(sub)}</p>
                </div>

                <div id="olimp-novas-medalhas-slot"></div>

                <div class="corrida-resultado-stats">
                    <div class="corrida-stat-card"><span class="corrida-stat-rotulo">✅ Acertos</span><span class="corrida-stat-valor acertos">${resultado.acertos}</span></div>
                    <div class="corrida-stat-card"><span class="corrida-stat-rotulo">❌ Erros</span><span class="corrida-stat-valor erros">${resultado.erros}</span></div>
                    <div class="corrida-stat-card"><span class="corrida-stat-rotulo">🎯 Precisão</span><span class="corrida-stat-valor precisao">${precisaoPct}%</span></div>
                    <div class="corrida-stat-card"><span class="corrida-stat-rotulo">${tempoLbl}</span><span class="corrida-stat-valor tempo">${tempoVal}</span></div>
                </div>

                ${elegHtml}

                ${!resultado.ehTreino ? `<div class="corrida-rank-card" id="olimp-res-rank-container"><div class="corrida-loading">⏳ Carregando ranking…</div></div>` : ""}

                <div class="corrida-revisao-card">
                    <div class="corrida-revisao-titulo">🔁 Revisão de erros <small style="font-weight:700;color:var(--text-muted);text-transform:none;font-size:10.5px;">sua · certa</small></div>
                    ${errosHtml}
                </div>

                <div class="corrida-acoes duas-colunas">
                    <button class="corrida-btn-principal" onclick="OlimpiadasModule.iniciar('${resultado.distanciaId}')">🏁 Correr novamente</button>
                    <button class="corrida-btn-treinar" onclick="OlimpiadasModule.abrir('${resultado.ehTreino ? "oficial" : "treino"}')">${resultado.ehTreino ? "🏆 Ir para Oficial" : "🎯 Treinar"}</button>
                </div>
                <button class="corrida-btn-secundario" style="margin-top:6px;width:100%;padding:13px 16px;border-radius:10px;font-weight:800;font-size:14px;" onclick="mostrarTela('tela-inicial')">🏠 Voltar ao início</button>
            </div>`;
    }

    function _exibirBannerNovasMedalhas(novas) {
        const slot = document.getElementById("olimp-novas-medalhas-slot");
        if (!slot || !novas.length) return;
        const chips = novas.map(m => `<span class="olimp-nova-medalha-chip">${m.icone} ${esc(m.nome)} (+${m.estrelas}⭐)</span>`).join("");
        slot.innerHTML = `
            <div class="olimp-novas-medalhas-banner">
                <div class="olimp-novas-med-titulo">🏅 ${novas.length === 1 ? "Nova Medalha Olímpica Conquistada!" : `${novas.length} Novas Medalhas Olímpicas!`}</div>
                <div class="olimp-novas-med-chips">${chips}</div>
                <button type="button" class="olimp-novas-med-btn" onclick="OlimpiadasModule.abrirAlbum()">📖 Ver no Álbum Olímpico →</button>
            </div>`;
    }

    async function _renderMiniRankingResultado(resultado) {
        const ctn = document.getElementById("olimp-res-rank-container");
        if (!ctn) return;
        const lista = await obterRankingCorrida(resultado.distanciaId, resultado.modalidade, null, 8);
        const nomeMod = getMods()[resultado.modalidade]?.nome || resultado.modalidade;
        const titulo = `<div class="corrida-rank-titulo"><span>🏆 Top 8 · ${esc(resultado.distanciaLabel)} · ${esc(nomeMod)}</span></div>`;
        if (!lista.length) {
            ctn.innerHTML = `${titulo}<div class="corrida-revisao-vazio">Ninguém entrou no ranking ainda — seja o primeiro!</div>`;
            return;
        }
        const linhas = lista.map((r, i) => {
            const ehVoce = norm(r.nome) === norm(resultado.nome) && r.turma === resultado.turma;
            const pos = i + 1;
            const posTxt = pos === 1 ? "🥇" : pos === 2 ? "🥈" : pos === 3 ? "🥉" : `${pos}º`;
            const nomeExib = (ehVoce || ehProf() || r.turma === resultado.turma) ? r.nome : nomePublico(r.nome);
            const metric = resultado.tipo === "distancia"
                ? `<span class="corrida-rank-metric"><strong>${(r.tempoTotalMs / 1000).toFixed(2)}s</strong></span>`
                : `<span class="corrida-rank-metric"><strong>${r.acertos}</strong> acertos</span>`;
            return `<div class="corrida-rank-linha ${ehVoce ? "voce" : ""}">
                <span class="corrida-rank-pos">${posTxt}</span>
                <span class="corrida-rank-nome">${esc(nomeExib)}<small>${esc(r.turma)}${ehVoce ? " · você" : ""}</small></span>
                ${metric}
                <span class="corrida-rank-metric oculto-mob">${Math.round((r.precisao || 0) * 100)}%</span>
                <span class="corrida-rank-metric">${r.tempoMedioMs ? (r.tempoMedioMs / 1000).toFixed(2) + "s" : "—"}</span>
            </div>`;
        }).join("");
        ctn.innerHTML = titulo + linhas;
    }

    // ─── [8] Persistência Firebase + Local (Mapa, Histórico, Ranking, Resumo) ─
    async function _obterMapaMod(nome, turma, mod) {
        const chave = getChave(nome, turma);
        const localKey = `${PREFIXO_LOCAL_MAPA}${chave}_${mod}`;
        const databaseRef = db();
        if (databaseRef) {
            try {
                const snap = await databaseRef.ref(`${CAMINHO_MAPA}/${chave}/${mod}`).once("value");
                const val = snap.val();
                if (val) {
                    try { localStorage.setItem(localKey, JSON.stringify(val)); } catch (e) { }
                    return val;
                }
            } catch (e) { }
        }
        try { return JSON.parse(localStorage.getItem(localKey) || "{}"); } catch (e) { return {}; }
    }

    async function _obterMapaGlobalOlimpico(nome, turma) {
        const mods = Object.keys(getMods());
        const res = await Promise.all(mods.map(m => _obterMapaMod(nome, turma, m).catch(() => ({}))));
        const comb = {};
        res.forEach(dadosMod => {
            Object.entries(dadosMod || {}).forEach(([op, d]) => {
                const h = Array.isArray(d?.historico) ? d.historico : [];
                if (!comb[op]) comb[op] = { historico: [] };
                comb[op].historico = comb[op].historico.concat(h).slice(-15);
            });
        });
        return comb;
    }

    async function _incrementarMapaOlimpico(nome, turma, mod, deltas) {
        if (!deltas || !Object.keys(deltas).length) return;
        const chave = getChave(nome, turma);
        const localKey = `${PREFIXO_LOCAL_MAPA}${chave}_${mod}`;
        const atual = await _obterMapaMod(nome, turma, mod) || {};
        const agora = Date.now();
        Object.entries(deltas).forEach(([op, d]) => {
            if (!atual[op]) atual[op] = { historico: [] };
            let hist = Array.isArray(atual[op].historico) ? atual[op].historico.slice() : [];
            (d.respostas || []).forEach(r => {
                hist.push({ acertou: !!r.acertou, tempo: Number(r.tempo) || 0, data: agora });
            });
            if (hist.length > 15) hist = hist.slice(-15);
            atual[op] = { historico: hist };
        });
        try { localStorage.setItem(localKey, JSON.stringify(atual)); } catch (e) { }
        const databaseRef = db();
        if (databaseRef) {
            try { await databaseRef.ref(`${CAMINHO_MAPA}/${chave}/${mod}`).set(atual); } catch (e) { }
        }
    }

    async function _salvarHistoricoCorrida(resultado) {
        const databaseRef = db();
        if (!databaseRef) return;
        const chave = getChave(resultado.nome, resultado.turma);
        await databaseRef.ref(`${CAMINHO_HISTORICO}/${chave}/${resultado.id}`).set(resultado);
    }

    function _ehMelhorCorrida(novo, existente) {
        if (!existente) return true;
        if (novo.tipo === "distancia") return novo.tempoTotalMs < existente.tempoTotalMs;
        if (novo.acertos !== existente.acertos) return novo.acertos > existente.acertos;
        if (Math.abs(novo.precisao - existente.precisao) > 0.0001) return novo.precisao > existente.precisao;
        return novo.tempoMedioMs < existente.tempoMedioMs;
    }

    async function _persistirRankingCorrida(resultado) {
        const databaseRef = db();
        if (!databaseRef || !resultado.elegivel) return null;
        const chave = getChave(resultado.nome, resultado.turma);
        const pathKey = `${resultado.distanciaId}__${resultado.modalidade}`;
        const ref = databaseRef.ref(`${CAMINHO_RANKINGS}/${pathKey}/${chave}`);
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
    }

    async function obterResumoAluno(nome, turma) {
        const databaseRef = db();
        const vazio = { nome, turma, totalCorridas: 0, corridasElegiveis: 0, corridasPerfeitas: 0, treinosConcluidos: 0, totalAcertos: 0, totalErros: 0, diasMapa: {}, diasDistintosCount: 0, melhoresPorProva: {}, qtdMedalhas: 0, qtdEstrelas: 0 };
        if (!databaseRef || !nome || !turma) return vazio;
        try {
            const snap = await databaseRef.ref(`${CAMINHO_RESUMO}/${getChave(nome, turma)}`).once("value");
            return { ...vazio, ...(snap.val() || {}) };
        } catch (e) { return vazio; }
    }

    async function _atualizarResumoAluno(resultado) {
        const databaseRef = db();
        const chave = getChave(resultado.nome, resultado.turma);
        const resumo = await obterResumoAluno(resultado.nome, resultado.turma);
        resumo.nome = resultado.nome;
        resumo.turma = resultado.turma;

        if (resultado.ehTreino) {
            resumo.treinosConcluidos = (Number(resumo.treinosConcluidos) || 0) + 1;
        } else {
            resumo.totalCorridas = (Number(resumo.totalCorridas) || 0) + 1;
            if (resultado.elegivel) resumo.corridasElegiveis = (Number(resumo.corridasElegiveis) || 0) + 1;
            if (resultado.erros === 0 && resultado.totalRespondidas >= 10) {
                resumo.corridasPerfeitas = (Number(resumo.corridasPerfeitas) || 0) + 1;
            }
            resumo.totalAcertos = (Number(resumo.totalAcertos) || 0) + (resultado.acertos || 0);
            resumo.totalErros = (Number(resumo.totalErros) || 0) + (resultado.erros || 0);

            if (!resumo.diasMapa) resumo.diasMapa = {};
            resumo.diasMapa[chaveDia(resultado.data)] = true;
            resumo.diasDistintosCount = Object.keys(resumo.diasMapa).length;

            if (!resumo.melhoresPorProva) resumo.melhoresPorProva = {};
            const atualProva = resumo.melhoresPorProva[resultado.distanciaId];
            if (resultado.elegivel && (!atualProva || _ehMelhorCorrida(resultado, atualProva))) {
                resumo.melhoresPorProva[resultado.distanciaId] = {
                    acertos: resultado.acertos,
                    precisao: resultado.precisao,
                    tempoMedioMs: resultado.tempoMedioMs,
                    tempoTotalMs: resultado.tempoTotalMs,
                    modalidade: resultado.modalidade,
                    tipo: resultado.tipo,
                    elegivel: true,
                    data: resultado.data
                };
            }
        }
        resumo.atualizadoEm = Date.now();
        if (databaseRef) {
            await databaseRef.ref(`${CAMINHO_RESUMO}/${chave}`).set(resumo);
        }
        return resumo;
    }

    // ─── [9] Medalhas, Estrelas, Patentes e Álbum Olímpico ──────────────
    async function obterMedalsAluno(nome, turma) {
        const databaseRef = db();
        if (!databaseRef || !nome || !turma) return {};
        try {
            const snap = await databaseRef.ref(`${CAMINHO_MEDALS}/${getChave(nome, turma)}`).once("value");
            return snap.val() || {};
        } catch (e) { return {}; }
    }

    async function obterEstrelasAluno(nome, turma) {
        const databaseRef = db();
        if (!databaseRef || !nome || !turma) return 0;
        try {
            const snap = await databaseRef.ref(`${CAMINHO_ESTRELAS}/${getChave(nome, turma)}`).once("value");
            return Number(snap.val()) || 0;
        } catch (e) { return 0; }
    }

    function calcularPatente(estrelas) {
        const n = Number(estrelas) || 0;
        let atual = OLIMP_PATENTES[0];
        for (const p of OLIMP_PATENTES) {
            if (n >= p.minEstrelas) atual = p;
            else break;
        }
        return atual;
    }

    async function _sincronizarMedalhasOlimpicas(nome, turma, resumo) {
        const databaseRef = db();
        if (!databaseRef) return [];
        const chave = getChave(nome, turma);
        const persistidas = await obterMedalsAluno(nome, turma);
        const snapSec = await databaseRef.ref(`${CAMINHO_SECOES}/${chave}`).once("value");
        const secoesCompletas = snapSec.val() || {};

        const agora = new Date().toISOString();
        const novas = [];
        for (const m of OLIMP_MEDALS) {
            if (persistidas[m.id]) continue;
            try {
                if (m.condicao(resumo)) {
                    persistidas[m.id] = { data: agora };
                    novas.push(m);
                }
            } catch (e) { }
        }
        if (novas.length > 0) {
            await databaseRef.ref(`${CAMINHO_MEDALS}/${chave}`).set(persistidas);
        }

        let secAlterou = false;
        OLIMP_SECOES.forEach(s => {
            const medsSec = OLIMP_MEDALS.filter(m => m.secao === s.id);
            if (medsSec.length > 0 && medsSec.every(m => persistidas[m.id]) && !secoesCompletas[s.id]) {
                secoesCompletas[s.id] = agora;
                secAlterou = true;
            }
        });
        if (secAlterou) {
            await databaseRef.ref(`${CAMINHO_SECOES}/${chave}`).set(secoesCompletas);
        }

        let estrelas = 0;
        Object.keys(persistidas).forEach(id => { if (OLIMP_MEDALS_POR_ID[id]) estrelas += OLIMP_MEDALS_POR_ID[id].estrelas; });
        OLIMP_SECOES.forEach(s => { if (secoesCompletas[s.id]) estrelas += s.bonusEstrelas; });

        await databaseRef.ref(`${CAMINHO_ESTRELAS}/${chave}`).set(estrelas);
        await databaseRef.ref(`${CAMINHO_RESUMO}/${chave}`).update({
            qtdMedalhas: Object.keys(persistidas).length,
            qtdEstrelas: estrelas
        });

        return novas;
    }

    async function atualizarBadgeAlbum() {
        const badge = document.getElementById("album-badge");
        if (!badge) return;
        const nome = getNome(), turma = getTurma();
        if (!nome || !turma) { badge.classList.add("hidden"); return; }
        try {
            const persistidas = await obterMedalsAluno(nome, turma);
            const atual = Object.keys(persistidas).length;
            const vistas = Number(localStorage.getItem(`${PREFIXO_LOCAL_ALBUM_VISTAS}${getChave(nome, turma)}`)) || 0;
            badge.classList.toggle("hidden", atual <= vistas);
        } catch (e) { badge.classList.add("hidden"); }
    }

    async function abrirAlbum() {
        _irParaTelaOlimpiadas("album");
        const host = document.getElementById("tela-olimpiadas");
        if (!host) return;

        const nome = getNome(), turma = getTurma();
        if (!nome || !turma) {
            host.innerHTML = `<div class="album-estado-vazio"><span class="emoji">🏅</span><h3>Identifique-se para abrir seu Álbum Olímpico</h3><p>Faça uma corrida ou cadastre seu nome para colecionar medalhas olímpicas.</p><button class="botao-verde" style="width:auto;" onclick="mostrarTela('tela-inicial')">🏠 Início</button></div>`;
            return;
        }

        host.innerHTML = `<div class="desempenho-loading">⏳ Carregando Álbum Olímpico…</div>`;
        const chave = getChave(nome, turma);
        const resumo = await obterResumoAluno(nome, turma);
        await _sincronizarMedalhasOlimpicas(nome, turma, resumo);

        const [persistidas, estrelas, snapSec] = await Promise.all([
            obterMedalsAluno(nome, turma),
            obterEstrelasAluno(nome, turma),
            db().ref(`${CAMINHO_SECOES}/${chave}`).once("value").then(s => s.val() || {}).catch(() => ({}))
        ]);

        try { localStorage.setItem(`${PREFIXO_LOCAL_ALBUM_VISTAS}${chave}`, String(Object.keys(persistidas).length)); } catch (e) { }
        atualizarBadgeAlbum();

        albumEstado = { ...albumEstado, nome, turma, persistidas, resumo, estrelas, secoes: snapSec };
        _renderizarAlbum();
    }

    function _renderizarAlbum() {
        const host = document.getElementById("tela-olimpiadas");
        if (!host) return;
        const { nome, turma, persistidas, resumo, estrelas, secoes, filtroStatus, filtroSecao } = albumEstado;

        const total = OLIMP_MEDALS.length;
        const coladas = Object.keys(persistidas).filter(id => OLIMP_MEDALS_POR_ID[id]).length;
        const pct = total ? Math.round((coladas / total) * 100) : 0;
        const patente = calcularPatente(estrelas);

        const badgesSecao = OLIMP_SECOES.filter(s => secoes[s.id]).map(s => `<span class="album-badge-pill">${s.badge}</span>`).join("");

        const filtrosStatusHtml = [
            { id: "todas", label: `🌟 Todas (${total})` },
            { id: "coladas", label: `✅ Conquistadas (${coladas})` },
            { id: "faltantes", label: `🔒 Faltam (${total - coladas})` }
        ].map(f => `<button class="album-chip ${filtroStatus === f.id ? "ativa" : ""}" onclick="OlimpiadasModule.filtrarAlbum('status','${f.id}')">${f.label}</button>`).join("");

        const filtrosSecaoHtml = [`<button class="album-chip ${filtroSecao === "todas" ? "ativa" : ""}" onclick="OlimpiadasModule.filtrarAlbum('secao','todas')">Todas seções</button>`]
            .concat(OLIMP_SECOES.map(s => `<button class="album-chip ${filtroSecao === s.id ? "ativa" : ""}" onclick="OlimpiadasModule.filtrarAlbum('secao','${s.id}')">${s.icone} ${esc(s.nome)}</button>`)).join("");

        let secoesHtml = "";
        OLIMP_SECOES.forEach(sec => {
            if (filtroSecao !== "todas" && filtroSecao !== sec.id) return;
            const medsSec = OLIMP_MEDALS.filter(m => m.secao === sec.id);
            const filtradas = medsSec.filter(m => {
                const tem = !!persistidas[m.id];
                if (filtroStatus === "coladas" && !tem) return false;
                if (filtroStatus === "faltantes" && tem) return false;
                return true;
            });
            if (!filtradas.length) return;

            const colSec = medsSec.filter(m => persistidas[m.id]).length;
            const comp = colSec === medsSec.length;
            const pctSec = Math.round((colSec / medsSec.length) * 100);

            const cardsHtml = filtradas.map(m => {
                const colada = !!persistidas[m.id];
                const rar = OLIMP_RARIDADES[m.raridade];
                let progHtml = "";
                if (!colada && m.progresso) {
                    const p = m.progresso(resumo);
                    if (p) {
                        const ppct = Math.max(0, Math.min(100, (p.atual / p.alvo) * 100));
                        progHtml = `<div class="album-figurinha-prog"><div class="album-figurinha-prog-trilha"><div class="album-figurinha-prog-fill" style="width:${ppct}%"></div></div><div class="album-figurinha-prog-lbl"><span class="num-atual">${p.atual}</span><span>${p.alvo} ${p.unidade}</span></div></div>`;
                    }
                }
                return `<article class="album-figurinha ${colada ? "colada" : "vazia"} r-${m.raridade}" onclick="OlimpiadasModule.abrirDetalheMedalha('${m.id}')">
                    ${colada ? `<span class="album-figurinha-selo">Colada</span>` : ""}
                    <span class="album-figurinha-rar-badge" title="${rar.nome}">${rar.emoji}</span>
                    <span class="album-figurinha-icone">${colada ? m.icone : "❓"}</span>
                    <span class="album-figurinha-estrelas">⭐ ${m.estrelas}</span>
                    <div class="album-figurinha-nome">${esc(m.nome)}</div>
                    <div class="album-figurinha-requisito">${esc(m.requisito)}</div>
                    ${progHtml}
                    <div class="album-figurinha-rodape">${colada ? `✅ ${fmtDataCurta(persistidas[m.id].data)}` : "👆 Toque p/ detalhes"}</div>
                </article>`;
            }).join("");

            secoesHtml += `
                <section class="album-secao ${comp ? "completa" : ""}">
                    <header class="album-secao-header">
                        <div class="album-secao-linha1">
                            <span class="album-secao-icone">${sec.icone}</span>
                            <span class="album-secao-nome">${esc(sec.nome)}</span>
                            <span class="album-secao-prog-num">${colSec} / ${medsSec.length}</span>
                        </div>
                        <p class="album-secao-desc">${esc(sec.descricao)} (Bônus completa: +${sec.bonusEstrelas}⭐)</p>
                        <div class="album-secao-barra"><div class="album-secao-barra-fill" style="width:${pctSec}%"></div></div>
                    </header>
                    <div class="album-grid">${cardsHtml}</div>
                </section>`;
        });

        if (!secoesHtml) secoesHtml = `<div class="album-estado-vazio"><span class="emoji">🔍</span><h3>Nenhuma medalha neste filtro</h3></div>`;

        host.innerHTML = `
            <div class="album-header">
                <div class="album-header-saudacao">🏅 ÁLBUM OLÍMPICO</div>
                <div class="album-header-nome">${esc(nome)}</div>
                <div class="album-header-turma">Turma ${esc(turma)} · ⭐ ${estrelas} estrela${estrelas === 1 ? "" : "s"} <span class="album-patente-pill p-destaque">${patente.icone} ${esc(patente.nome)}</span></div>
                ${badgesSecao ? `<div class="album-badges-row"><span class="album-badges-rotulo">🏅 Badges:</span>${badgesSecao}</div>` : ""}
                <div class="album-prog-bloco">
                    <div class="album-prog-rotulo"><span>📖 Coleção Olímpica</span><span class="num">${coladas} / ${total} · ${pct}%</span></div>
                    <div class="album-prog-trilha"><div class="album-prog-fill" style="width:${pct}%"></div></div>
                </div>
            </div>
            <div class="album-filtros">
                <div class="album-filtro-linha"><span class="album-filtro-rotulo">Status</span>${filtrosStatusHtml}</div>
                <div class="album-filtro-linha"><span class="album-filtro-rotulo">Seção</span>${filtrosSecaoHtml}</div>
            </div>
            <div class="album-secoes">${secoesHtml}</div>
            <button class="botao-verde" style="margin-top:16px;" onclick="mostrarTela('tela-inicial')">🏠 Voltar ao Início</button>`;
    }

    function filtrarAlbum(campo, val) {
        if (campo === "status") albumEstado.filtroStatus = val;
        if (campo === "secao") albumEstado.filtroSecao = val;
        _renderizarAlbum();
    }

    function abrirDetalheMedalha(id) {
        const m = OLIMP_MEDALS_POR_ID[id];
        if (!m) return;
        const persistida = albumEstado.persistidas[id];
        const rar = OLIMP_RARIDADES[m.raridade];
        const sec = OLIMP_SECOES.find(s => s.id === m.secao);
        _abrirModalDinamico("olimp-modal-medalha", `
            <div style="text-align:center;">
                <div style="font-size:64px;line-height:1;margin-bottom:8px;">${persistida ? m.icone : "❓"}</div>
                <h2 class="album-medalha-modal-nome">${esc(m.nome)}</h2>
                <div class="album-medalha-modal-sub">${sec ? `${sec.icone} ${esc(sec.nome)}` : ""}</div>
                <div class="album-medalha-modal-tags">
                    <span class="album-medalha-modal-tag r-${m.raridade}">${rar.emoji} ${rar.nome}</span>
                    <span class="album-medalha-modal-tag dourada">⭐ ${m.estrelas} estrelas</span>
                </div>
                <div class="album-medalha-modal-status ${persistida ? "ok" : "no"}">${persistida ? `✅ Conquistada em ${fmtDataCurta(persistida.data)}` : "🔒 Ainda não conquistada"}</div>
                <div class="album-medalha-modal-secao">
                    <div class="album-medalha-modal-secao-rotulo">🎯 Como conquistar</div>
                    <p class="album-medalha-modal-requisito">${esc(m.requisito)}</p>
                </div>
                <div class="album-medalha-modal-dica"><strong>💡 Dica Olímpica:</strong> ${esc(m.dica)}</div>
                <button class="album-medalha-modal-botao" onclick="OlimpiadasModule.fecharModalDinamico('olimp-modal-medalha')">Entendi! 👍</button>
            </div>`);
    }

    // ─── [10] Rankings Independentes (Geral, Turmas, Por Turma) ─────────
    async function obterRankingCorrida(distanciaId, modalidade, turma = null, limite = null) {
        const databaseRef = db();
        if (!databaseRef) return [];
        const pathKey = `${distanciaId}__${modalidade}`;
        try {
            const snap = await databaseRef.ref(`${CAMINHO_RANKINGS}/${pathKey}`).once("value");
            let lista = Object.values(snap.val() || {}).filter(r => r && r.elegivel);
            if (turma) lista = lista.filter(r => String(r.turma) === String(turma));
            const cfg = CORRIDA_DISTANCIAS[distanciaId];
            lista.sort((a, b) => {
                if (cfg && cfg.tipo === "distancia") {
                    return (a.tempoTotalMs || 999999) - (b.tempoTotalMs || 999999) || (b.precisao || 0) - (a.precisao || 0);
                }
                if (b.acertos !== a.acertos) return b.acertos - a.acertos;
                if (Math.abs(b.precisao - a.precisao) > 0.0001) return b.precisao - a.precisao;
                return (a.tempoMedioMs || 999999) - (b.tempoMedioMs || 999999);
            });
            return limite ? lista.slice(0, limite) : lista;
        } catch (e) { return []; }
    }

    async function abrirRanking(distanciaInicial = null) {
        if (distanciaInicial && CORRIDA_DISTANCIAS[distanciaInicial]) {
            rankDistId = distanciaInicial;
            rankTipo = CORRIDA_DISTANCIAS[distanciaInicial].tipo;
        }
        if (!rankTurma) rankTurma = getTurma() || "901";
        _irParaTelaOlimpiadas("ranking");
        await _renderizarRankingTela();
    }

    async function _renderizarRankingTela() {
        const host = document.getElementById("tela-olimpiadas");
        if (!host) return;

        const mods = getMods();
        const cfg = CORRIDA_DISTANCIAS[rankDistId];
        const isDist = cfg.tipo === "distancia";
        const nomeAluno = getNome(), turmaAluno = getTurma();

        const subProvas = rankTipo === "tempo"
            ? ["100m", "200m", "maratona"]
            : ["sprint_10", "meia_20", "ultra_50"];

        const modOpts = Object.entries(mods).map(([k, v]) => `<option value="${k}" ${rankMod === k ? "selected" : ""}>${esc(v.nome)}</option>`).join("");
        const turmaOpts = TURMAS_LISTA.map(t => `<option value="${t}" ${rankTurma === t ? "selected" : ""}>Turma ${t}</option>`).join("");

        host.innerHTML = `
            <div class="corrida-view">
                <div class="corrida-cabecalho">
                    <div class="corrida-cabecalho-esq">
                        <button class="corrida-btn-sair" onclick="mostrarTela('tela-inicial')">← Início</button>
                        <div class="card-titulo-com-ajuda" style="margin:0;">
                            <h2 class="corrida-titulo-tela" style="margin:0;">🏆 Ranking Olímpico</h2>
                            <button type="button" class="btn-como-funciona-inline" onclick="OlimpiadasModule.abrirComoFuncionaRanking()" title="Como funciona?">?</button>
                        </div>
                    </div>
                </div>

                <div class="olimp-rank-escopos">
                    <button class="aba-principal ${rankEscopo === "geral" ? "ativa" : ""}" onclick="OlimpiadasModule.mudarRank('escopo','geral')">🌍 Geral</button>
                    <button class="aba-principal ${rankEscopo === "turmas" ? "ativa" : ""}" onclick="OlimpiadasModule.mudarRank('escopo','turmas')">🏫 Turmas</button>
                    <button class="aba-principal ${rankEscopo === "porTurma" ? "ativa" : ""}" onclick="OlimpiadasModule.mudarRank('escopo','porTurma')">👤 Por Turma</button>
                </div>

                <div class="corrida-tipo-seletor" style="margin-bottom:4px;">
                    <button class="corrida-tipo-btn ${rankTipo === "tempo" ? "ativa" : ""}" onclick="OlimpiadasModule.mudarRank('tipo','tempo')">⏱️ Por Tempo</button>
                    <button class="corrida-tipo-btn ${rankTipo === "distancia" ? "ativa" : ""}" onclick="OlimpiadasModule.mudarRank('tipo','distancia')">🎯 Por Distância</button>
                </div>

                <div class="olimp-rank-provas">
                    ${subProvas.map(id => `<button class="album-chip ${rankDistId === id ? "ativa" : ""}" onclick="OlimpiadasModule.mudarRank('dist','${id}')">${CORRIDA_DISTANCIAS[id].icone} ${esc(CORRIDA_DISTANCIAS[id].label)}</button>`).join("")}
                </div>

                <div class="olimp-rank-filtros">
                    <select onchange="OlimpiadasModule.mudarRank('mod', this.value)">${modOpts}</select>
                    ${rankEscopo === "porTurma" ? `<select onchange="OlimpiadasModule.mudarRank('turma', this.value)">${turmaOpts}</select>` : ""}
                </div>

                <div id="olimp-rank-tabela-area"><div class="desempenho-loading">⏳ Carregando ranking…</div></div>
                <button class="botao-verde" onclick="mostrarTela('tela-inicial')">🏠 Voltar ao Início</button>
            </div>`;

        const area = document.getElementById("olimp-rank-tabela-area");
        if (!area) return;

        if (rankEscopo === "turmas") {
            const lista = await obterRankingCorrida(rankDistId, rankMod, null, null);
            const porTurma = {};
            lista.forEach(r => {
                if (!porTurma[r.turma]) porTurma[r.turma] = [];
                porTurma[r.turma].push(r);
            });
            const rankingTurmas = [];
            Object.entries(porTurma).forEach(([t, arr]) => {
                if (arr.length < MIN_ALUNOS_TURMA_OLIMP) return;
                const top = arr.slice(0, MIN_ALUNOS_TURMA_OLIMP);
                const mediaVal = isDist
                    ? top.reduce((s, x) => s + (x.tempoTotalMs || 0), 0) / MIN_ALUNOS_TURMA_OLIMP
                    : top.reduce((s, x) => s + (x.acertos || 0), 0) / MIN_ALUNOS_TURMA_OLIMP;
                rankingTurmas.push({ turma: t, mediaVal, totalElegiveis: arr.length, lider: top[0] });
            });
            rankingTurmas.sort((a, b) => isDist ? a.mediaVal - b.mediaVal : b.mediaVal - a.mediaVal);

            if (!rankingTurmas.length) {
                area.innerHTML = `<div class="ranking-vazio"><span class="emoji-vazio">🏫</span>Nenhuma turma atingiu <strong>${MIN_ALUNOS_TURMA_OLIMP} atletas elegíveis</strong> nesta prova ainda.</div>`;
                return;
            }
            const linhas = rankingTurmas.map((t, i) => {
                const pos = i + 1;
                const med = pos === 1 ? "🥇" : pos === 2 ? "🥈" : pos === 3 ? "🥉" : `${pos}º`;
                const ehMinha = turmaAluno && String(t.turma) === String(turmaAluno);
                const valTxt = isDist ? `${(t.mediaVal / 1000).toFixed(2)}s` : `${t.mediaVal.toFixed(1)} acertos`;
                return `<tr class="${ehMinha ? "voce-linha" : ""}"><td>${med}</td><td>Turma ${esc(t.turma)}${ehMinha ? ' <span class="ranking-voce-tag">Sua</span>' : ""}</td><td><strong>${valTxt}</strong></td><td>${t.totalElegiveis} atletas</td></tr>`;
            }).join("");

            area.innerHTML = `<div class="tabela-container"><table><thead><tr><th>Pos.</th><th>Turma</th><th>Média Top ${MIN_ALUNOS_TURMA_OLIMP}</th><th>Elegíveis</th></tr></thead><tbody>${linhas}</tbody></table></div>`;
            return;
        }

        const filtroTurma = rankEscopo === "porTurma" ? rankTurma : null;
        const lista = await obterRankingCorrida(rankDistId, rankMod, filtroTurma, 100);
        if (!lista.length) {
            area.innerHTML = `<div class="ranking-vazio"><span class="emoji-vazio">🏁</span>Nenhum atleta elegível (≥ 80% precisão) nesta prova ainda.</div>`;
            return;
        }

        const colMetric = isDist ? "Tempo Total" : "Acertos";
        const linhas = lista.map((r, i) => {
            const pos = i + 1;
            const med = pos === 1 ? "🥇" : pos === 2 ? "🥈" : pos === 3 ? "🥉" : `${pos}º`;
            const ehVoce = nomeAluno && turmaAluno && norm(r.nome) === norm(nomeAluno) && String(r.turma) === String(turmaAluno);
            const podeVerCompleto = ehProf() || (rankEscopo === "porTurma" && String(r.turma) === String(turmaAluno));
            const nomeExib = podeVerCompleto ? r.nome : nomePublico(r.nome);
            const metricVal = isDist ? `${(r.tempoTotalMs / 1000).toFixed(2)}s` : `${r.acertos}`;
            return `<tr class="${pos <= 3 ? `podio-${pos}` : ""} ${ehVoce ? "voce-linha" : ""}">
                <td>${med}</td>
                <td>${esc(nomeExib)}${ehVoce ? ' <span class="ranking-voce-tag">Você</span>' : ""}</td>
                <td>${esc(r.turma)}</td>
                <td><strong style="color:var(--neon-gold);">${metricVal}</strong></td>
                <td>${Math.round((r.precisao || 0) * 100)}%</td>
                <td>${(r.tempoMedioMs / 1000).toFixed(2)}s</td>
            </tr>`;
        }).join("");

        area.innerHTML = `<div class="tabela-container"><table><thead><tr><th>Pos.</th><th>Nome</th><th>Turma</th><th>${colMetric}</th><th>Precisão</th><th>Média/q</th></tr></thead><tbody>${linhas}</tbody></table></div>`;
    }

    function mudarRank(campo, valor) {
        if (campo === "escopo") rankEscopo = valor;
        if (campo === "tipo") {
            rankTipo = valor;
            rankDistId = valor === "tempo" ? "100m" : "sprint_10";
        }
        if (campo === "dist") rankDistId = valor;
        if (campo === "mod") rankMod = valor;
        if (campo === "turma") rankTurma = valor;
        _renderizarRankingTela();
    }

    // ─── [11] Hall da Fama Olímpico Independente ───────────────────────
    async function abrirHallDaFama() {
        _irParaTelaOlimpiadas("hall");
        const host = document.getElementById("tela-olimpiadas");
        if (!host) return;

        host.innerHTML = `
            <div class="corrida-view">
                <div class="corrida-cabecalho">
                    <div class="corrida-cabecalho-esq">
                        <button class="corrida-btn-sair" onclick="mostrarTela('tela-inicial')">← Início</button>
                        <h2 class="corrida-titulo-tela">🌟 Hall da Fama Olímpico</h2>
                    </div>
                </div>
                <p class="corrida-subtitulo">Os recordistas absolutos das Olimpíadas da Tabuada.</p>
                <div id="olimp-hall-grid" class="hall-fama-grid"><div class="desempenho-loading">⏳ Carregando recordes olímpicos…</div></div>
                <button class="botao-verde" onclick="mostrarTela('tela-inicial')">🏠 Voltar ao Início</button>
            </div>`;

        const grid = document.getElementById("olimp-hall-grid");
        const databaseRef = db();
        if (!databaseRef || !grid) return;

        try {
            let resumos;
            if (hallCache.dados && (Date.now() - hallCache.ts) < 120000) {
                resumos = hallCache.dados;
            } else {
                const snap = await databaseRef.ref(CAMINHO_RESUMO).once("value");
                resumos = Object.values(snap.val() || {}).filter(r => r && r.nome);
                hallCache = { dados: resumos, ts: Date.now() };
            }

            const nomeAluno = getNome(), turmaAluno = getTurma();

            const buildCard = (titulo, sub, icone, lista, fmtVal) => {
                if (!lista.length) {
                    return `<div class="hall-card"><div class="hall-card-titulo"><span class="icone">${icone}</span> ${titulo}</div><div class="hall-card-sub">${sub}</div><div class="hall-vazio">Sem registros ainda.</div></div>`;
                }
                const itens = lista.slice(0, 3).map((it, i) => {
                    const med = i === 0 ? "🥇" : i === 1 ? "🥈" : "🥉";
                    const ehVoce = nomeAluno && turmaAluno && norm(it.nome) === norm(nomeAluno) && String(it.turma) === String(turmaAluno);
                    const exib = (ehProf() || ehVoce) ? it.nome : nomePublico(it.nome);
                    return `<li class="hall-item" ${ehVoce ? 'style="border-color:var(--neon-green);"' : ""}>
                        <span class="hall-item-pos">${med}</span>
                        <span class="hall-item-nome">${esc(exib)}${ehVoce ? ' <span style="color:var(--neon-green);">← Você</span>' : ""}<small>Turma ${esc(it.turma)}</small></span>
                        <span class="hall-item-valor">${fmtVal(it)}</span>
                    </li>`;
                }).join("");

                let posHtml = "";
                if (nomeAluno && turmaAluno) {
                    const idx = lista.findIndex(it => norm(it.nome) === norm(nomeAluno) && String(it.turma) === String(turmaAluno));
                    posHtml = idx === -1
                        ? `<div class="hall-card-posicao sem-dados"><span class="icone">👤</span><span>Você ainda não entrou nesta categoria.</span></div>`
                        : `<div class="hall-card-posicao ${idx === 0 ? "lider" : ""}"><span class="icone">${idx === 0 ? "👑" : "📊"}</span><span>Sua posição: <strong>${idx + 1}º</strong> de ${lista.length}</span></div>`;
                }
                return `<div class="hall-card"><div class="hall-card-titulo"><span class="icone">${icone}</span> ${titulo}</div><div class="hall-card-sub">${sub}</div><ul class="hall-lista">${itens}</ul>${posHtml}</div>`;
            };

            const porProvaTempo = (id) => resumos
                .filter(r => r.melhoresPorProva?.[id]?.elegivel)
                .sort((a, b) => (b.melhoresPorProva[id].acertos || 0) - (a.melhoresPorProva[id].acertos || 0) || (b.melhoresPorProva[id].precisao || 0) - (a.melhoresPorProva[id].precisao || 0));

            const porProvaDist = (id) => resumos
                .filter(r => r.melhoresPorProva?.[id]?.elegivel && r.melhoresPorProva[id].tempoTotalMs > 0)
                .sort((a, b) => a.melhoresPorProva[id].tempoTotalMs - b.melhoresPorProva[id].tempoTotalMs);

            let html = "";
            html += buildCard("Rei dos 100m", "Maior nº de acertos em 1 min (≥ 80%).", "🏃", porProvaTempo("100m"), r => `${r.melhoresPorProva["100m"].acertos} ✅`);
            html += buildCard("Rei dos 200m", "Maior nº de acertos em 2 min (≥ 80%).", "🏃‍♂️", porProvaTempo("200m"), r => `${r.melhoresPorProva["200m"].acertos} ✅`);
            html += buildCard("Rei da Maratona", "Maior nº de acertos em 5 min (≥ 80%).", "🏃‍♀️", porProvaTempo("maratona"), r => `${r.melhoresPorProva["maratona"].acertos} ✅`);
            html += buildCard("Flash Sprint 10", "Menor tempo total nas 10 contas (≥ 80%).", "⚡", porProvaDist("sprint_10"), r => `${(r.melhoresPorProva["sprint_10"].tempoTotalMs / 1000).toFixed(2)}s`);
            html += buildCard("Mestre Meia 20", "Menor tempo total nas 20 contas (≥ 80%).", "🎯", porProvaDist("meia_20"), r => `${(r.melhoresPorProva["meia_20"].tempoTotalMs / 1000).toFixed(2)}s`);
            html += buildCard("Lenda Ultra 50", "Menor tempo total nas 50 contas (≥ 80%).", "🚀", porProvaDist("ultra_50"), r => `${(r.melhoresPorProva["ultra_50"].tempoTotalMs / 1000).toFixed(2)}s`);

            const maisMedalhas = [...resumos].filter(r => (r.qtdMedalhas || 0) > 0).sort((a, b) => (b.qtdMedalhas || 0) - (a.qtdMedalhas || 0) || (b.qtdEstrelas || 0) - (a.qtdEstrelas || 0));
            const maisEstrelas = [...resumos].filter(r => (r.qtdEstrelas || 0) > 0).sort((a, b) => (b.qtdEstrelas || 0) - (a.qtdEstrelas || 0));
            const maisAcertos = [...resumos].filter(r => (r.totalAcertos || 0) > 0).sort((a, b) => (b.totalAcertos || 0) - (a.totalAcertos || 0));
            const maisCorridas = [...resumos].filter(r => (r.totalCorridas || 0) > 0).sort((a, b) => (b.totalCorridas || 0) - (a.totalCorridas || 0));
            const maisDias = [...resumos].filter(r => (r.diasDistintosCount || 0) > 0).sort((a, b) => (b.diasDistintosCount || 0) - (a.diasDistintosCount || 0) || (b.totalCorridas || 0) - (a.totalCorridas || 0));

            html += buildCard("Mais Medalhas", "Colecionadores do Álbum Olímpico.", "🏅", maisMedalhas, r => `${r.qtdMedalhas} 🏅`);
            html += buildCard("Mais Estrelas", "Total de estrelas acumuladas.", "⭐", maisEstrelas, r => `${r.qtdEstrelas} ⭐`);
            html += buildCard("Artilheiro Olímpico", "Soma de acertos em todas as corridas.", "✅", maisAcertos, r => `${r.totalAcertos} ✅`);
            html += buildCard("Maratonista de Pista", "Maior número de corridas oficiais.", "🏟️", maisCorridas, r => `${r.totalCorridas} 🏁`);
            html += buildCard("Presença Olímpica", "Quem correu em mais dias diferentes.", "📅", maisDias, r => `${r.diasDistintosCount} dias`);

            // Turma Olímpica de Elite (por total de acertos acumulados dos atletas)
            const porTurma = {};
            resumos.forEach(r => {
                if (!r.turma) return;
                if (!porTurma[r.turma]) porTurma[r.turma] = { turma: r.turma, acertos: 0, atletas: 0 };
                porTurma[r.turma].acertos += (r.totalAcertos || 0);
                if ((r.totalCorridas || 0) > 0) porTurma[r.turma].atletas++;
            });
            const rankTurmas = Object.values(porTurma).filter(t => t.atletas >= 1).sort((a, b) => b.acertos - a.acertos);
            if (rankTurmas.length) {
                const linhasT = rankTurmas.slice(0, 3).map((t, i) => {
                    const med = i === 0 ? "🥇" : i === 1 ? "🥈" : "🥉";
                    const ehMinha = turmaAluno && String(t.turma) === String(turmaAluno);
                    return `<li class="hall-item" ${ehMinha ? 'style="border-color:var(--neon-green);"' : ""}>
                        <span class="hall-item-pos">${med}</span>
                        <span class="hall-item-nome">Turma ${esc(t.turma)}${ehMinha ? ' <span style="color:var(--neon-green);">← Sua</span>' : ""}<small>${t.atletas} atletas ativos</small></span>
                        <span class="hall-item-valor">${t.acertos} ✅</span>
                    </li>`;
                }).join("");
                html += `<div class="hall-card"><div class="hall-card-titulo"><span class="icone">🏫</span> Turma Olímpica</div><div class="hall-card-sub">Turmas que mais acumularam acertos nas Olimpíadas.</div><ul class="hall-lista">${linhasT}</ul></div>`;
            }

            grid.innerHTML = html;
        } catch (e) {
            console.warn("[Hall Olimpíadas] Falha:", e);
            grid.innerHTML = `<div class="desempenho-empty-msg">Não foi possível carregar o Hall Olímpico.</div>`;
        }
    }

    // ─── [12] Desempenho Olímpico Independente ─────────────────────────
    async function abrirDesempenho(nomeForcado = null, turmaForcada = null) {
        _irParaTelaOlimpiadas("desempenho");
        const host = document.getElementById("tela-olimpiadas");
        if (!host) return;

        const meuNome = getNome(), minhaTurma = getTurma();
        const nome = nomeForcado || meuNome;
        const turma = turmaForcada || minhaTurma;

        if (!ehProf() && nome && meuNome && (norm(nome) !== norm(meuNome) || String(turma) !== String(minhaTurma))) {
            notif("Por privacidade (LGPD), você só pode ver o seu próprio desempenho.", "erro", 5000);
            return;
        }

        if (!nome || !turma) {
            host.innerHTML = `<div class="desempenho-empty-state"><span class="desempenho-empty-icone">📊</span><h3>Identifique-se primeiro</h3><p>Faça sua primeira corrida olímpica para ver estatísticas, marcas pessoais e histórico.</p><button class="botao-verde" onclick="mostrarTela('tela-inicial')">🏠 Voltar ao início</button></div>`;
            return;
        }

        host.innerHTML = `<div class="desempenho-loading">⏳ Carregando seu Desempenho Olímpico…</div>`;

        try {
            const databaseRef = db();
            const chave = getChave(nome, turma);
            const [resumo, snapHist, mapaGlobal] = await Promise.all([
                obterResumoAluno(nome, turma),
                databaseRef.ref(`${CAMINHO_HISTORICO}/${chave}`).once("value").then(s => Object.values(s.val() || {})).catch(() => []),
                _obterMapaGlobalOlimpico(nome, turma)
            ]);

            const hist = snapHist.sort((a, b) => new Date(b.data || 0) - new Date(a.data || 0));
            const totalTent = (resumo.totalAcertos || 0) + (resumo.totalErros || 0);
            const precGeral = totalTent > 0 ? Math.round((resumo.totalAcertos / totalTent) * 100) : 0;

            const cardsProvas = Object.values(CORRIDA_DISTANCIAS).map(d => {
                const rec = resumo.melhoresPorProva?.[d.id];
                const marca = rec && rec.elegivel
                    ? (d.tipo === "tempo" ? `${rec.acertos} acertos` : `${(rec.tempoTotalMs / 1000).toFixed(2)}s`)
                    : "—";
                const sub = rec && rec.elegivel ? `${Math.round((rec.precisao || 0) * 100)}% prec.` : "Sem marca";
                return `<div class="olimp-prova-stat-card">
                    <div class="olimp-prova-stat-topo">${d.icone} ${esc(d.label)}</div>
                    <div class="olimp-prova-stat-val">${marca}</div>
                    <div class="olimp-prova-stat-sub">${sub}</div>
                </div>`;
            }).join("");

            // Análise de operações com maior dificuldade no mapa olímpico
            const probs = [];
            Object.entries(mapaGlobal || {}).forEach(([op, val]) => {
                const h = Array.isArray(val?.historico) ? val.historico.slice(-JANELA_MAPA_OLIMP) : [];
                if (h.length < 2) return;
                const ac = h.filter(x => x.acertou).length;
                const taxa = ac / h.length;
                if (taxa < 0.80) {
                    const [fA, fB] = op.split("x").map(Number);
                    probs.push({ op, fA, fB, taxa, ac, tot: h.length });
                }
            });
            probs.sort((a, b) => a.taxa - b.taxa || b.tot - a.tot);

            let probsHtml = `<div class="desempenho-empty-msg">✅ Nenhuma operação crítica nas corridas até agora!</div>`;
            if (probs.length > 0) {
                const chips = probs.slice(0, 8).map(p => `<span class="olimp-erro-op-chip">${p.fA}×${p.fB} <small>${Math.round(p.taxa * 100)}%</small></span>`).join("");
                probsHtml = `<div class="olimp-erros-ops-wrap">
                    <div class="olimp-erros-ops-chips">${chips}</div>
                    <button class="btn-treino-inteligente" style="margin-top:12px;" onclick="OlimpiadasModule.treinarPontosFracos()">🎯 Treinar essas operações agora</button>
                </div>`;
            }

            // Gráfico SVG simples das últimas 20 corridas (precisão %)
            let graficoHtml = `<div class="desempenho-empty-msg">Complete pelo menos 2 corridas oficiais para ver o gráfico de evolução.</div>`;
            if (hist.length >= 2) {
                const ultimas = hist.slice(0, 20).reverse();
                const W = 340, H = 130, pad = 22;
                const cW = W - pad * 2, cH = H - pad * 2;
                const pts = ultimas.map((c, i) => {
                    const x = pad + (i / (ultimas.length - 1)) * cW;
                    const y = pad + cH - ((c.precisao || 0) * cH);
                    return `${x.toFixed(1)},${y.toFixed(1)}`;
                }).join(" ");
                const y80 = (pad + cH - 0.8 * cH).toFixed(1);
                graficoHtml = `
                    <svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:520px;height:auto;display:block;margin:0 auto;">
                        <line x1="${pad}" y1="${y80}" x2="${W - pad}" y2="${y80}" stroke="#22c55e" stroke-dasharray="4 3" stroke-width="1.2" opacity="0.7" />
                        <text x="${W - pad}" y="${Number(y80) - 4}" text-anchor="end" fill="#6ee7b7" font-size="9" font-weight="bold">Meta 80%</text>
                        <polyline fill="none" stroke="#22d3ee" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${pts}" />
                        ${ultimas.map((c, i) => {
                            const x = pad + (i / (ultimas.length - 1)) * cW;
                            const y = pad + cH - ((c.precisao || 0) * cH);
                            const cor = c.elegivel ? "#10b981" : "#f59e0b";
                            return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="${cor}" stroke="#0f2340" stroke-width="1.5"><title>${esc(c.distanciaLabel)}: ${Math.round((c.precisao || 0) * 100)}%</title></circle>`;
                        }).join("")}
                    </svg>`;
            }

            const histLinhas = !hist.length
                ? `<div class="desempenho-empty-msg">Nenhuma corrida oficial registrada ainda.</div>`
                : `<div class="desempenho-historico-scroll"><table class="desempenho-historico-tabela">
                    <thead><tr><th>Data</th><th>Prova</th><th>Mod.</th><th class="col-num">Acertos</th><th class="col-num">Precisão</th><th class="col-num">Tempo</th><th>Status</th></tr></thead>
                    <tbody>${hist.slice(0, 40).map(h => {
                        const prec = Math.round((h.precisao || 0) * 100);
                        const tStr = h.tipo === "distancia" ? `${(h.tempoTotalMs / 1000).toFixed(2)}s` : `${(h.tempoMedioMs / 1000).toFixed(2)}s/q`;
                        const stBadge = h.elegivel ? `<span class="tag tag-classificado">Elegível</span>` : `<span class="tag tag-participante">&lt;80%</span>`;
                        return `<tr>
                            <td class="col-data">${fmtDataHora(h.data)}</td>
                            <td>${esc(h.distanciaLabel || h.distanciaId)}</td>
                            <td><span class="col-modalidade">${esc(h.modalidade)}</span></td>
                            <td class="col-acertos">${h.acertos}</td>
                            <td class="col-pontos">${prec}%</td>
                            <td class="col-tempo">${tStr}</td>
                            <td>${stBadge}</td>
                        </tr>`;
                    }).join("")}</tbody></table></div>`;

            host.innerHTML = `
                <div class="corrida-view">
                    <div class="corrida-cabecalho">
                        <div class="corrida-cabecalho-esq">
                            <button class="corrida-btn-sair" onclick="mostrarTela('tela-inicial')">← Início</button>
                            <h2 class="corrida-titulo-tela">📊 Desempenho Olímpico</h2>
                        </div>
                    </div>

                    <div class="desempenho-cabecalho">
                        <div class="desempenho-cabecalho-esq">
                            <span class="desempenho-aluno-nome">${esc(nome)}</span>
                            <span class="desempenho-aluno-turma">Turma ${esc(turma)} · Olimpíadas</span>
                        </div>
                        <span class="desempenho-cabecalho-emoji">🏟️</span>
                    </div>

                    <div class="desempenho-stats-grid">
                        <div class="desempenho-card destaque"><span class="desempenho-icone">🏁</span><span class="desempenho-valor">${resumo.totalCorridas || 0}</span><span class="desempenho-rotulo">Corridas Oficiais</span></div>
                        <div class="desempenho-card"><span class="desempenho-icone">🎟️</span><span class="desempenho-valor">${resumo.corridasElegiveis || 0}</span><span class="desempenho-rotulo">Elegíveis (≥80%)</span></div>
                        <div class="desempenho-card"><span class="desempenho-icone">🎯</span><span class="desempenho-valor">${precGeral}%</span><span class="desempenho-rotulo">Precisão Média</span></div>
                        <div class="desempenho-card"><span class="desempenho-icone">✅</span><span class="desempenho-valor">${resumo.totalAcertos || 0}</span><span class="desempenho-rotulo">Total Acertos</span></div>
                        <div class="desempenho-card"><span class="desempenho-icone">🧠</span><span class="desempenho-valor">${resumo.treinosConcluidos || 0}</span><span class="desempenho-rotulo">Treinos Olímpicos</span></div>
                    </div>

                    <h3 class="desempenho-secao-titulo">🏅 Melhores Marcas por Prova</h3>
                    <div class="olimp-provas-grid">${cardsProvas}</div>

                    <h3 class="desempenho-secao-titulo">📈 Evolução da Precisão (últimas corridas)</h3>
                    <div class="desempenho-chart-wrap">${graficoHtml}</div>

                    <h3 class="desempenho-secao-titulo">⚠️ Operações para Reforçar nas Olimpíadas</h3>
                    ${probsHtml}

                    <h3 class="desempenho-secao-titulo">📋 Histórico de Corridas</h3>
                    <div class="desempenho-historico-wrap">${histLinhas}</div>

                    <button class="botao-verde" onclick="mostrarTela('tela-inicial')">🏠 Voltar ao Início</button>
                </div>`;
        } catch (e) {
            console.warn("[Desempenho Olimpíadas] Falha:", e);
            host.innerHTML = `<div class="desempenho-empty-msg">Erro ao carregar desempenho olímpico.</div>`;
        }
    }

    async function treinarPontosFracos() {
        const nome = getNome(), turma = getTurma();
        if (!nome || !turma) return;
        const mapa = await _obterMapaGlobalOlimpico(nome, turma);
        const probs = [];
        Object.entries(mapa).forEach(([op, val]) => {
            const h = Array.isArray(val?.historico) ? val.historico.slice(-JANELA_MAPA_OLIMP) : [];
            if (!h.length) return;
            const taxa = h.filter(x => x.acertou).length / h.length;
            if (taxa < 0.85) {
                const [fA, fB] = op.split("x").map(Number);
                if (Number.isFinite(fA) && Number.isFinite(fB)) probs.push({ fA, fB, taxa });
            }
        });
        probs.sort((a, b) => a.taxa - b.taxa);
        if (!probs.length) {
            notif("Você não tem pontos fracos pendentes! Abrindo treino completo.", "info");
            abrir("treino");
            return;
        }
        corridaModoSelecionado = "treino";
        corridaModSelecionada = "0-10";
        iniciar("meia_20", probs.slice(0, 10));
    }

    // ─── [13] Coach Olímpico Independente (IA) ─────────────────────────
    async function abrirCoach() {
        const modal = document.getElementById("modal-ajuda-ia");
        const loading = document.getElementById("ia-modal-loading");
        const conteudo = document.getElementById("ia-modal-conteudo");
        const ta = document.getElementById("ia-modal-textarea");
        const badge = document.getElementById("ia-modal-personalizado-badge");
        const tituloEl = document.getElementById("ia-modal-titulo");
        const btn = document.getElementById("ia-btn-copiar");
        if (!modal || !loading || !conteudo || !ta) return;

        try { localStorage.setItem(STORAGE_OLIMP_COACH_ABERTO, "1"); } catch (e) { }
        document.getElementById("coach-fab")?.classList.remove("pulse");

        if (tituloEl) tituloEl.textContent = "🤖 Seu Coach Olímpico";
        loading.classList.remove("hidden");
        conteudo.classList.add("hidden");
        if (btn) { btn.classList.remove("copiado"); btn.textContent = "📋 Copiar prompt"; btn.disabled = true; }
        modal.classList.remove("hidden");

        const nome = getNome(), turma = getTurma();
        let promptTxt = "";

        if (nome && turma) {
            const [resumo, medalhas, estrelas, mapa] = await Promise.all([
                obterResumoAluno(nome, turma),
                obterMedalsAluno(nome, turma),
                obterEstrelasAluno(nome, turma),
                _obterMapaGlobalOlimpico(nome, turma)
            ]);
            promptTxt = _construirPromptOlimpico(nome, turma, resumo, medalhas, estrelas, mapa);
            if (badge) {
                badge.classList.remove("vazio");
                badge.innerHTML = `🏟️ <strong>${esc(nomePublico(nome))}</strong> · Turma <strong>${esc(turma)}</strong> · <strong>${resumo.totalCorridas || 0}</strong> corridas · <strong>${Object.keys(medalhas).length}/${OLIMP_MEDALS.length}</strong> medalhas`;
            }
        } else {
            promptTxt = _construirPromptOlimpico("", "", null, {}, 0, {});
            if (badge) {
                badge.classList.add("vazio");
                badge.innerHTML = `⚠️ Identifique-se para o Coach Olímpico analisar suas corridas`;
            }
        }

        ta.value = promptTxt;
        loading.classList.add("hidden");
        conteudo.classList.remove("hidden");
        if (btn) btn.disabled = false;
        setTimeout(() => document.getElementById("ia-btn-copiar")?.focus(), 80);
    }

    function _construirPromptOlimpico(nome, turma, resumo, medalhas, estrelas, mapa) {
        const temIdent = !!(nome && turma);
        const ident = temIdent
            ? `O atleta se chama ${nomePublico(nome)} (turma ${turma}).`
            : `O atleta ainda não se identificou no app.`;

        let blocoDados = "";
        if (temIdent && resumo) {
            const totalTent = (resumo.totalAcertos || 0) + (resumo.totalErros || 0);
            const prec = totalTent > 0 ? Math.round((resumo.totalAcertos / totalTent) * 100) : 0;
            const patente = calcularPatente(estrelas);

            const linhasProvas = Object.values(CORRIDA_DISTANCIAS).map(d => {
                const rec = resumo.melhoresPorProva?.[d.id];
                if (!rec || !rec.elegivel) return `  • ${d.label}: sem marca elegível (≥80%)`;
                const val = d.tipo === "tempo" ? `${rec.acertos} acertos` : `${(rec.tempoTotalMs / 1000).toFixed(2)}s`;
                return `  • ${d.label}: ${val} (${Math.round((rec.precisao || 0) * 100)}% precisão, ${(rec.tempoMedioMs / 1000).toFixed(2)}s/conta)`;
            }).join("\n");

            const probs = [];
            Object.entries(mapa || {}).forEach(([op, val]) => {
                const h = Array.isArray(val?.historico) ? val.historico.slice(-JANELA_MAPA_OLIMP) : [];
                if (h.length < 2) return;
                const taxa = h.filter(x => x.acertou).length / h.length;
                if (taxa < 0.75) probs.push(`${op.replace("x", "×")} (${Math.round(taxa * 100)}%)`);
            });

            const faltamMeds = OLIMP_MEDALS.filter(m => !medalhas[m.id]).slice(0, 4).map(m => `${m.icone} ${m.nome}: ${m.requisito}`).join("\n  • ");

            blocoDados = `
═══ DADOS OLÍMPICOS DO ATLETA ═══
• Corridas oficiais: ${resumo.totalCorridas || 0} (Elegíveis ≥80%: ${resumo.corridasElegiveis || 0})
• Corridas perfeitas (100%): ${resumo.corridasPerfeitas || 0}
• Treinos olímpicos concluídos: ${resumo.treinosConcluidos || 0}
• Precisão média geral: ${prec}% (${resumo.totalAcertos || 0} acertos / ${resumo.totalErros || 0} erros)
• Álbum Olímpico: ${Object.keys(medalhas).length}/${OLIMP_MEDALS.length} medalhas · ${estrelas}⭐ (${patente.nome})

🏁 MELHORES MARCAS POR PROVA:
${linhasProvas}

⚠️ OPERAÇÕES COM MAIS ERROS NAS OLIMPÍADAS:
${probs.length ? "  • " + probs.slice(0, 8).join(", ") : "  • Nenhuma operação crítica registrada ainda."}

🎯 PRÓXIMAS MEDALHAS OLÍMPICAS SUGERIDAS:
  • ${faltamMeds || "Todas conquistadas!"}
`;
        }

        return `Você é o COACH OLÍMPICO das "Olimpíadas da Tabuada CEIB 2026" — um evento 100% focado em Corridas de Tabuada (velocidade e fluência).

REGRAS DAS OLIMPÍADAS:
- Provas por Tempo: 100m (1 min, máx 3 erros), 200m (2 min, máx 6 erros), Maratona (5 min, máx 15 erros). Vence quem fizer mais acertos.
- Provas por Distância: Sprint 10 (10 contas), Meia 20 (20 contas), Ultra 50 (50 contas). Cada erro soma +3 segundos. Vence o menor tempo total.
- Regra de ouro: Só entra no Ranking Olímpico quem terminar a corrida com pelo menos 80% de precisão!

${ident}
${blocoDados}

═══ SUA MISSÃO ═══
Na primeira resposta:
1. Saudação energética de treinador olímpico.
2. Diagnóstico curto com números reais (ponto forte, ponto fraco e situação da elegibilidade ≥80%).
3. Apresente este menu numerado:
   1️⃣ 📊 Analisar minhas marcas nas 6 provas
   2️⃣ 🎯 Como manter ≥80% de precisão e não ser eliminado
   3️⃣ ⚡ Treino para baixar meu tempo no Sprint 10 / Meia 20 / Ultra 50
   4️⃣ 🏃 Estratégia para os 100m, 200m e Maratona (5 min)
   5️⃣ 🔥 Corrigir as contas que mais erro nas corridas
   6️⃣ 🏅 Plano para minhas próximas medalhas olímpicas
   7️⃣ 💬 Outra dúvida

Peça para o aluno digitar o número ou perguntar!`;
    }

    // ─── [14] Painel do Professor — Gestão Independente das Olimpíadas ─
    async function renderizarPainelProfessor() {
        const ctn = document.getElementById("painel-olimpiadas-conteudo");
        if (!ctn) return;
        ctn.innerHTML = `<div class="desempenho-loading">⏳ Carregando dados das Olimpíadas…</div>`;

        try {
            const databaseRef = db();
            const [meta, snapResumo] = await Promise.all([
                obterMeta(true),
                databaseRef.ref(CAMINHO_RESUMO).once("value")
            ]);
            const resumos = Object.values(snapResumo.val() || {});
            const totalAtletas = resumos.length;
            const totalCorridas = resumos.reduce((s, r) => s + (Number(r.totalCorridas) || 0), 0);
            const totalElegiveis = resumos.reduce((s, r) => s + (Number(r.corridasElegiveis) || 0), 0);
            const totalTreinos = resumos.reduce((s, r) => s + (Number(r.treinosConcluidos) || 0), 0);

            const st = meta.status || "ativa";
            const stTxt = st === "ativa" ? "🟢 Pista Aberta (Oficial ativo)" : st === "pausada" ? "⏸️ Pausada (apenas treino)" : "🏁 Encerrada";

            ctn.innerHTML = `
                <div class="painel-etapa-linha"><span class="painel-etapa-rotulo">Status das Olimpíadas</span><span class="painel-etapa-valor">${stTxt}</span></div>
                <div class="painel-etapa-linha"><span class="painel-etapa-rotulo">Atletas participantes</span><span class="painel-etapa-valor">${totalAtletas}</span></div>
                <div class="painel-etapa-linha"><span class="painel-etapa-rotulo">Corridas oficiais</span><span class="painel-etapa-valor">${totalCorridas} (${totalElegiveis} elegíveis)</span></div>
                <div class="painel-etapa-linha"><span class="painel-etapa-rotulo">Treinos olímpicos</span><span class="painel-etapa-valor">${totalTreinos}</span></div>

                <div class="painel-etapa-acoes" style="margin-top:12px;">
                    <button class="${st === "ativa" ? "botao-verde" : "botao-secundario"}" onclick="OlimpiadasModule.alterarStatusPainel('ativa')">▶ Ativar</button>
                    <button class="${st === "pausada" ? "botao-forcar" : "botao-secundario"}" onclick="OlimpiadasModule.alterarStatusPainel('pausada')">⏸️ Pausar</button>
                    <button class="${st === "encerrada" ? "botao-forcar" : "botao-secundario"}" onclick="OlimpiadasModule.alterarStatusPainel('encerrada')">🏁 Encerrar</button>
                </div>

                <div class="painel-etapa-acoes" style="margin-top:10px;">
                    <button class="botao-secundario" onclick="OlimpiadasModule.exportarCSV()">📎 Exportar CSV Olimpíadas</button>
                    <button class="botao-forcar" onclick="OlimpiadasModule.resetarOlimpiadas()">🗑️ Resetar Só Olimpíadas</button>
                </div>`;
        } catch (e) {
            ctn.innerHTML = `<div class="desempenho-empty-msg">Erro ao carregar painel olímpico.</div>`;
        }
    }

    async function alterarStatusPainel(novoStatus) {
        if (!exigirProf()) return;
        const databaseRef = db();
        if (!databaseRef) return;
        try {
            await databaseRef.ref(CAMINHO_META).update({ status: novoStatus, atualizadoEm: Date.now() });
            metaCache = { dados: null, ts: 0 };
            notif(`Status das Olimpíadas alterado para: ${novoStatus.toUpperCase()}`, "sucesso");
            renderizarPainelProfessor();
        } catch (e) { notif("Erro ao alterar status.", "erro"); }
    }

    async function exportarCSV() {
        if (!exigirProf()) return;
        const databaseRef = db();
        if (!databaseRef) return;
        notif("⏳ Gerando CSV das Olimpíadas…", "info", 3000);
        try {
            const [snapRank, snapHist] = await Promise.all([
                databaseRef.ref(CAMINHO_RANKINGS).once("value"),
                databaseRef.ref(CAMINHO_HISTORICO).once("value")
            ]);
            let csv = "\ufeffTIPO,PROVA,MODALIDADE,NOME,TURMA,ACERTOS,ERROS,PRECISAO_PCT,TEMPO_MEDIO_S,TEMPO_TOTAL_S,ELEGIVEL,DATA\n";
            const escCsv = s => `"${String(s == null ? "" : s).replace(/"/g, '""')}"`;

            Object.entries(snapRank.val() || {}).forEach(([chaveProva, alunos]) => {
                Object.values(alunos || {}).forEach(r => {
                    csv += `RECORDE,${escCsv(r.distanciaId)},${escCsv(r.modalidade)},${escCsv(r.nome)},${escCsv(r.turma)},${r.acertos},${r.erros},${Math.round((r.precisao || 0) * 100)},${((r.tempoMedioMs || 0) / 1000).toFixed(2)},${((r.tempoTotalMs || 0) / 1000).toFixed(2)},${r.elegivel ? "SIM" : "NAO"},${escCsv(r.data)}\n`;
                });
            });

            Object.values(snapHist.val() || {}).forEach(corridasAluno => {
                Object.values(corridasAluno || {}).forEach(h => {
                    csv += `HISTORICO,${escCsv(h.distanciaId)},${escCsv(h.modalidade)},${escCsv(h.nome)},${escCsv(h.turma)},${h.acertos},${h.erros},${Math.round((h.precisao || 0) * 100)},${((h.tempoMedioMs || 0) / 1000).toFixed(2)},${((h.tempoTotalMs || 0) / 1000).toFixed(2)},${h.elegivel ? "SIM" : "NAO"},${escCsv(h.data)}\n`;
                });
            });

            const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `olimpiadas_exportacao_${new Date().toISOString().slice(0, 10)}.csv`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 5000);
            notif("✅ CSV das Olimpíadas exportado!", "sucesso");
        } catch (e) { notif("Erro ao exportar CSV.", "erro"); }
    }

    async function resetarOlimpiadas() {
        if (!exigirProf()) return;
        if (!confirm("🗑️ RESETAR APENAS AS OLIMPÍADAS?\n\nIsso apagará todos os recordes, histórico, medalhas, álbum, mapa e resumos das Olimpíadas.\n\n✅ A Classificatória e a Maratona NÃO serão afetadas!\n\nContinuar?")) return;
        const databaseRef = db();
        if (!databaseRef) return;
        try {
            await databaseRef.ref(CAMINHO_OLIMP).remove();
            for (let i = localStorage.length - 1; i >= 0; i--) {
                const k = localStorage.key(i);
                if (k && k.startsWith("olimp_")) localStorage.removeItem(k);
            }
            hallCache = { dados: null, ts: 0 };
            metaCache = { dados: null, ts: 0 };
            notif("✅ Dados das Olimpíadas apagados com sucesso!", "sucesso", 5000);
            renderizarPainelProfessor();
        } catch (e) { notif("Erro ao resetar Olimpíadas.", "erro"); }
    }

    // ─── [15] Modais Dinâmicos de Explicação ───────────────────────────
    function _abrirModalDinamico(id, htmlConteudo) {
        let overlay = document.getElementById(id);
        if (!overlay) {
            overlay = document.createElement("div");
            overlay.id = id;
            overlay.className = "modal-explicacao-overlay";
            overlay.onclick = (e) => { if (e.target === overlay) fecharModalDinamico(id); };
            overlay.innerHTML = `
                <div class="modal-explicacao-caixa">
                    <button type="button" class="modal-explicacao-fechar" aria-label="Fechar" onclick="OlimpiadasModule.fecharModalDinamico('${id}')">✕</button>
                    <div class="olimp-modal-dinamico-corpo"></div>
                </div>`;
            document.body.appendChild(overlay);
        }
        overlay.querySelector(".olimp-modal-dinamico-corpo").innerHTML = htmlConteudo;
        overlay.classList.remove("hidden");
        document.body.style.overflow = "hidden";
    }

    function fecharModalDinamico(id) {
        const el = document.getElementById(id);
        if (el) el.classList.add("hidden");
        document.body.style.overflow = "";
    }

    function abrirComoFunciona() {
        _abrirModalDinamico("olimp-modal-info", `
            <div class="corrida-descricao">
                <div class="corrida-desc-titulo">🏟️ Como funcionam as Olimpíadas</div>
                <div class="corrida-desc-subtitulo">⏱️ Provas por Tempo</div>
                <ul>
                    <li><strong>100m:</strong> 1 minuto, termina no 3º erro.</li>
                    <li><strong>200m:</strong> 2 minutos, termina no 6º erro.</li>
                    <li><strong>Maratona:</strong> 5 minutos, termina no 15º erro.</li>
                    <li>Vence quem fizer o <strong>maior número de acertos</strong>.</li>
                </ul>
                <div class="corrida-desc-subtitulo">🎯 Provas por Distância</div>
                <ul>
                    <li><strong>Sprint 10 / Meia 20 / Ultra 50:</strong> responda 10, 20 ou 50 contas.</li>
                    <li>Cada erro adiciona <strong>+3 segundos</strong> no tempo final.</li>
                    <li>Vence quem terminar no <strong>menor tempo total</strong>.</li>
                </ul>
                <div class="corrida-desc-subtitulo">🚧 Regra de Qualificação (80%)</div>
                <p>Só entra no Ranking Olímpico quem terminar com <strong>pelo menos 80% de precisão</strong>.</p>
                <div class="corrida-desc-dica"><strong>💡 Independência total:</strong> Seus pontos, medalhas, álbum, desempenho e Coach das Olimpíadas são exclusivos deste evento!</div>
            </div>`);
    }

    function abrirComoFuncionaRanking() {
        _abrirModalDinamico("olimp-modal-rank-info", `
            <div class="ranking-descricao">
                <div class="ranking-desc-titulo">🏆 Como funciona o Ranking Olímpico</div>
                <p>O Ranking Olímpico exibe apenas os melhores recordes de atletas que atingiram <strong>≥ 80% de precisão</strong> na corrida.</p>
                <ul>
                    <li><strong>🌍 Geral:</strong> compara todos os atletas do colégio (nomes abreviados por privacidade).</li>
                    <li><strong>🏫 Turmas:</strong> média dos ${MIN_ALUNOS_TURMA_OLIMP} melhores atletas da turma na prova selecionada.</li>
                    <li><strong>👤 Por Turma:</strong> disputa direta dentro da turma escolhida.</li>
                </ul>
            </div>`);
    }

    document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        ["olimp-modal-medalha", "olimp-modal-info", "olimp-modal-rank-info"].forEach(id => {
            const el = document.getElementById(id);
            if (el && !el.classList.contains("hidden")) fecharModalDinamico(id);
        });
    });

    // ─── [16] Exportação Pública ───────────────────────────────────────
    window.OlimpiadasModule = {
        CORRIDA_DISTANCIAS,
        renderizarHome,
        limparHome,
        abrir,
        selecionarModo,
        selecionarMod,
        selecionarTipo,
        iniciar,
        responder,
        cancelarCorrida,
        abrirRanking,
        mudarRank,
        abrirHallDaFama,
        abrirDesempenho,
        treinarPontosFracos,
        abrirAlbum,
        filtrarAlbum,
        abrirDetalheMedalha,
        atualizarBadgeAlbum,
        abrirCoach,
        renderizarPainelProfessor,
        alterarStatusPainel,
        exportarCSV,
        resetarOlimpiadas,
        abrirComoFunciona,
        abrirComoFuncionaRanking,
        fecharModalDinamico,
        obterRankingCorrida,
        estaAtivoNaCorrida: () => !!(corridaEstado && corridaEstado.ativa)
    };

    // Compatibilidade com chamadas diretas legadas
    window.abrirCorrida = () => abrir("oficial");
    window.obterRankingCorrida = (d, m, l) => obterRankingCorrida(d, m, null, l);
    window.CORRIDA_DISTANCIAS = CORRIDA_DISTANCIAS;
})();
