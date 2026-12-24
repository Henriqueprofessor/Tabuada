/**
 * copa/painel-home.js
 * Painel do Professor, Home E-Sports, Hall da Fama e Coach IA
 * Extraído dos blocos [17] e [18.01]..[18.11] do index.html
 */

// ▼▼▼ [17.01] Autenticação ────────────────────────────────────────
    async function autenticarProfessor() {
        const i = document.getElementById("senha-professor");
        const s = i.value;
        try {
            const h = await gerarHashSenha(s);
            if (h !== SENHA_PROFESSOR_HASH && h !== SENHA_PROFESSOR_HASH_FALLBACK) { notificar("Senha incorreta", "erro"); return; }
            sessionStorage.setItem("professorCEIBAuth", String(Date.now()));
            i.value = "";
            document.getElementById("painel-conteudo").classList.remove("hidden");
            notificar("Acesso concedido!", "sucesso");
            
            await renderizarPainelEtapa();
            await renderizarPainelVersao();
            await renderizarPainelModoEvento();
            await renderizarPainelVotacao();
            await renderizarPainelConfig();
            await renderizarDestaquesPainel();
            await carregarMensagensPainel();
            await renderizarPainelEvento();
            await renderizarPainelOtimizacao();
        } catch(e) { 
            console.warn("[Painel] Falha ao autenticar:", e);
            notificar("Não foi possível validar a senha.", "erro", 5000); 
        }
    }
    // ▲▲▲ FIM [17.01]

    // ▼▼▼ [17.02] Ciclo da etapa ──────────────────────────────────────
    async function renderizarPainelEtapa() {
        const container = document.getElementById("painel-etapa-conteudo");
        if (!container) return;
        container.innerHTML = `<div class="desempenho-loading">⏳ Carregando…</div>`;
        let d = {};
        try { d = await obterDadosEtapa(true); } catch(e) { container.innerHTML = `<div class="desempenho-empty-msg">Não foi possível carregar o ciclo da etapa agora.</div>`; return; }
        const fase = calcularFaseEtapa(d);
        const fmtDataHora = (ts) => ts ? formatarDataHoraCurta(ts) : "—";
        
        const faseLabel = {
            [ETAPA_FASES.sem_agendamento]: "⚪ Não agendada",
            [ETAPA_FASES.pre_evento]: "🟣 Pré-evento (aguardando início)",
            [ETAPA_FASES.etapa_aberta]: "🔵 Etapa ativa · Votação não iniciada",
            [ETAPA_FASES.etapa_votacao]: "🟠 Etapa ativa · Votação em andamento",
            [ETAPA_FASES.etapa_definida]: "🟢 Etapa ativa · Prazo definido",
            [ETAPA_FASES.congelada]: "⏸️ Pausada (congelada para correção)",
            [ETAPA_FASES.encerrada]: "🏁 Encerrada"
        }[fase];
        
        let html = `<div class="painel-etapa-linha"><span class="painel-etapa-rotulo">Status</span><span class="painel-etapa-valor">${faseLabel}</span></div>`;
        html += `<div class="painel-etapa-linha"><span class="painel-etapa-rotulo">Início agendado</span><span class="painel-etapa-valor">${fmtDataHora(d.inicioEm)}</span></div>`;
        if (d.iniciadaEm) html += `<div class="painel-etapa-linha"><span class="painel-etapa-rotulo">Início efetivo</span><span class="painel-etapa-valor">${fmtDataHora(d.iniciadaEm)}</span></div>`;
        if (d.votacaoFechadaEm) html += `<div class="painel-etapa-linha"><span class="painel-etapa-rotulo">Votação fechada em</span><span class="painel-etapa-valor">${fmtDataHora(d.votacaoFechadaEm)}</span></div>`;
        if (d.duracaoEscolhida) html += `<div class="painel-etapa-linha"><span class="painel-etapa-rotulo">Duração escolhida</span><span class="painel-etapa-valor">${d.duracaoEscolhida} dias</span></div>`;
        if (d.fimPrevistoEm) html += `<div class="painel-etapa-linha"><span class="painel-etapa-rotulo">Encerramento previsto</span><span class="painel-etapa-valor">${fmtDataHora(d.fimPrevistoEm)}</span></div>`;
        if (d.congeladoEm) html += `<div class="painel-etapa-linha"><span class="painel-etapa-rotulo">Congelada em</span><span class="painel-etapa-valor">${fmtDataHora(d.congeladoEm)}</span></div>`;
        if (d.motivoCongelamento) html += `<div class="painel-etapa-linha"><span class="painel-etapa-rotulo">Motivo</span><span class="painel-etapa-valor">${escaparHtml(d.motivoCongelamento)}</span></div>`;
        if (d.encerradoEm) html += `<div class="painel-etapa-linha"><span class="painel-etapa-rotulo">Encerrada em</span><span class="painel-etapa-valor">${fmtDataHora(d.encerradoEm)}</span></div>`;
        if (d.modoTeste) html += `<div class="painel-etapa-linha"><span class="painel-etapa-rotulo">Modo</span><span class="painel-etapa-valor" style="color:#b45309;">🧪 TESTE (encerramento liberado)</span></div>`;
        
        html += `<div class="painel-etapa-rotulo" style="margin-top:14px;font-weight:700;color:#102a43;">Ações</div>`;
        html += `<div class="painel-etapa-acoes">`;
        
        if (fase === ETAPA_FASES.sem_agendamento) {
            html += `<button onclick="agendarInicioEtapa()" class="botao-verde">📅 Agendar início</button>`;
        } else if (fase === ETAPA_FASES.pre_evento) {
            html += `<button onclick="iniciarEtapaAgora()" class="botao-verde">▶️ Iniciar agora</button>`;
            html += `<button onclick="agendarInicioEtapa()" class="botao-secundario">✏️ Reagendar</button>`;
        } else if (fase === ETAPA_FASES.etapa_aberta || fase === ETAPA_FASES.etapa_votacao || fase === ETAPA_FASES.etapa_definida) {
            html += `<button onclick="congelarEtapa()" class="botao-forcar">⏸️ Congelar etapa</button>`;
            if (d.modoTeste) html += `<button onclick="encerrarEtapa()" class="botao-forcar">🏁 Encerrar agora (teste)</button>`;
        } else if (fase === ETAPA_FASES.congelada) {
            html += `<button onclick="descongelarEtapa()" class="botao-verde">▶️ Descongelar</button>`;
            html += `<button onclick="encerrarEtapa()" class="botao-forcar">🏁 Encerrar etapa</button>`;
        } else if (fase === ETAPA_FASES.encerrada) {
            html += `<button onclick="resetarCicloEtapa()" class="botao-forcar">🗑️ Resetar ciclo da etapa</button>`;
        }
        html += `</div>`;
        html += `<div class="painel-etapa-teste-aviso"><p>🧪 <strong>Modo Teste:</strong> quando ativo, o professor pode encerrar a etapa a qualquer momento (útil antes do evento oficial).</p>`;
        if (d.modoTeste) html += `<button onclick="desativarModoTeste()" class="botao-secundario" style="margin:0;">🚫 Desativar modo teste</button>`;
        else html += `<button onclick="ativarModoTeste()" class="botao-secundario" style="margin:0;">🧪 Ativar modo teste</button>`;
        html += `</div>`;

        html += renderizarBlocoExtensaoPrazo(d, fase);
        container.innerHTML = html;
    }

    function renderizarBlocoExtensaoPrazo(d, fase) {
        const fasesValidas = [ETAPA_FASES.etapa_aberta, ETAPA_FASES.etapa_definida, ETAPA_FASES.etapa_votacao, ETAPA_FASES.congelada, ETAPA_FASES.encerrada];
        if (!fasesValidas.includes(fase)) return "";

        const sugestao = d.fimPrevistoEm || (Date.now() + 7 * 24 * 60 * 60 * 1000);
        const inputValue = timestampParaDataInput(sugestao);
        const atualTxt = d.fimPrevistoEm ? formatarDataHoraCurta(d.fimPrevistoEm) : "não definido";

        const avisoTest = d.modoTeste ? ` <span class="aviso-test">🧪 Modo teste ativo — encerramento liberado a qualquer momento</span>` : "";

        let auditoria = "";
        if (d.ultimaExtensao && d.ultimaExtensao.em) {
            const deTxt = d.ultimaExtensao.deTs ? formatarDataCurta(d.ultimaExtensao.deTs) : "—";
            const paraTxt = d.ultimaExtensao.paraTs ? formatarDataCurta(d.ultimaExtensao.paraTs) : "—";
            const motivo = d.ultimaExtensao.motivo ? escaparHtml(d.ultimaExtensao.motivo) : "não informado";
            auditoria = `<span class="extensao-etapa-auditoria">↩️ Última alteração: ${formatarDataHoraCurta(d.ultimaExtensao.em)} · ${deTxt} → ${paraTxt} · motivo: ${motivo}</span>`;
        }

        const podeReverter = !!(d.inicioEm && d.duracaoEscolhida);
        const btnReverterDis = podeReverter ? "" : "disabled";

        return `<div class="extensao-etapa-wrap">
            <div class="extensao-etapa-titulo">📅 Estender encerramento da etapa</div>
            <p class="extensao-etapa-sub">Use quando precisar adiar o fim da etapa por atraso, feriado ou decisão pedagógica. Não afeta partidas nem ranking.</p>
            <div class="extensao-etapa-atual">
                <span>Encerramento atual: <strong>${atualTxt}</strong>${avisoTest}</span>
                ${auditoria}
            </div>
            <div class="extensao-etapa-grid">
                <div class="extensao-etapa-campo">
                    <label class="extensao-etapa-label" for="extensao-nova-data">Nova data e hora de encerramento</label>
                    <input type="datetime-local" id="extensao-nova-data" class="extensao-etapa-input" value="${inputValue}">
                </div>
                <div class="extensao-etapa-campo">
                    <label class="extensao-etapa-label" for="extensao-motivo">Motivo (opcional — fica registrado)</label>
                    <input type="text" id="extensao-motivo" class="extensao-etapa-input" placeholder="Ex: feriado escolar, ajuste pedagógico…" maxlength="200">
                </div>
            </div>
            <div class="extensao-etapa-btns">
                <button class="extensao-etapa-btn-aplicar" onclick="estenderEncerramentoEtapa()">📅 Aplicar novo encerramento</button>
                <button class="botao-secundario" onclick="reverterExtensaoEtapa()" ${btnReverterDis}>↩️ Reverter para ${d.duracaoEscolhida || 7} dias</button>
            </div>
            <div id="extensao-msg" class="extensao-etapa-msg hidden"></div>
        </div>`;
    }

    function timestampParaDataInput(ts) {
        const d = new Date(ts);
        const pad = (n) => String(n).padStart(2, "0");
        return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }
    function dataInputParaTimestamp(valor) {
        if (!valor) return null;
        const t = new Date(valor).getTime();
        return Number.isFinite(t) ? t : null;
    }
    
    async function estenderEncerramentoEtapa() {
        if (!exigirProfessorAutenticado()) return;
        const inputData = document.getElementById("extensao-nova-data");
        const inputMotivo = document.getElementById("extensao-motivo");
        const valor = inputData ? inputData.value : "";
        const motivo = (inputMotivo && inputMotivo.value ? inputMotivo.value : "").trim();
        if (!valor) { mostrarMsgExtensao("erro", "❌ Escolha uma nova data e hora antes de aplicar."); return; }
        const novoTs = dataInputParaTimestamp(valor);
        if (!Number.isFinite(novoTs)) { mostrarMsgExtensao("erro", "❌ Data inválida. Use o seletor do campo."); return; }
        if (novoTs <= Date.now()) { mostrarMsgExtensao("erro", "❌ A nova data precisa estar no futuro."); return; }
        const d = await obterDadosEtapa(true);
        const fmtNova = formatarDataHoraCurta(novoTs);
        const fmtAtual = d.fimPrevistoEm ? formatarDataHoraCurta(d.fimPrevistoEm) : "não definido";
        const confirmacao = `📅 Estender o encerramento da etapa?\n\nDe: ${fmtAtual}\nPara: ${fmtNova}\n` + (motivo ? `Motivo: ${motivo}\n` : "") + `\n✅ Partidas e ranking NÃO são afetados.\n⚠️ O app vai encerrar automaticamente após a nova data/hora.`;
        if (!confirm(confirmacao)) return;
        try {
            const patch = { fimPrevistoEm: novoTs, ultimaExtensao: { em: Date.now(), deTs: d.fimPrevistoEm || null, paraTs: novoTs, motivo: motivo || "não informado" } };
            if (d.status === "encerrada") { patch.status = "ativa"; patch.encerradoEm = null; }
            await salvarDadosEtapa(patch);
            etapaEstadoCache = null;
            mostrarMsgExtensao("ok", `✅ Encerramento atualizado para ${fmtNova}.`);
            notificar(`Encerramento estendido para ${fmtNova}.`, "sucesso", 5000);
            try { somNovoRecorde(); } catch(e) {}
            setTimeout(async () => {
                try { await renderizarPainelEtapa(); } catch(e) {}
                try { await atualizarTelaInicialComEtapa(); } catch(e) {}
            }, 900);
        } catch(e) {
            console.warn("[P34] Falha ao estender encerramento:", e);
            mostrarMsgExtensao("erro", "❌ Não foi possível salvar. Verifique a conexão e tente novamente.");
        }
    }

    async function reverterExtensaoEtapa() {
        if (!exigirProfessorAutenticado()) return;
        const d = await obterDadosEtapa(true);
        if (!d.inicioEm || !d.duracaoEscolhida) { mostrarMsgExtensao("erro", "❌ Não há prazo natural para reverter (falta início agendado ou duração escolhida)."); return; }
        const fimNatural = calcularFimPrevisto(d.inicioEm, d.duracaoEscolhida);
        if (!Number.isFinite(fimNatural)) { mostrarMsgExtensao("erro", "❌ Não foi possível recalcular o prazo natural."); return; }
        const fmtAtual = d.fimPrevistoEm ? formatarDataCurta(d.fimPrevistoEm) : "—";
        const fmtNovo = formatarDataCurta(fimNatural);
        if (!confirm(`↩️ Reverter para o prazo natural da votação?\n\nAtual: ${fmtAtual}\nNatural: ${fmtNovo} (${d.duracaoEscolhida} dias após o início)\n\nContinuar?`)) return;
        try {
            await salvarDadosEtapa({ fimPrevistoEm: fimNatural, ultimaExtensao: { em: Date.now(), deTs: d.fimPrevistoEm || null, paraTs: fimNatural, motivo: "reversão para prazo natural" } });
            etapaEstadoCache = null;
            mostrarMsgExtensao("ok", `✅ Revertido para o prazo natural: ${fmtNovo}.`);
            notificar(`Prazo revertido para ${fmtNovo}.`, "info", 4000);
            setTimeout(async () => {
                try { await renderizarPainelEtapa(); } catch(e) {}
                try { await atualizarTelaInicialComEtapa(); } catch(e) {}
            }, 900);
        } catch(e) {
            console.warn("[P34] Falha ao reverter extensão:", e);
            mostrarMsgExtensao("erro", "❌ Não foi possível reverter. Verifique a conexão.");
        }
    }

    function mostrarMsgExtensao(tipo, texto) {
        const el = document.getElementById("extensao-msg");
        if (!el) return;
        el.className = "extensao-etapa-msg " + (tipo === "ok" ? "ok" : "erro");
        el.textContent = texto;
        el.classList.remove("hidden");
    }

    async function agendarInicioEtapa() {
        if (!exigirProfessorAutenticado()) return;
        const d = await obterDadosEtapa(true);
        let sug;
        if (d.inicioEm) sug = timestampParaDataInput(d.inicioEm);
        else {
            const dt = new Date(Date.now() + 24*60*60*1000);
            dt.setHours(8, 0, 0, 0);
            sug = timestampParaDataInput(dt.getTime());
        }
        const resp = prompt("📅 Data e hora de início da etapa (formato: AAAA-MM-DDTHH:MM):", sug);
        if (!resp) return;
        const ts = new Date(resp).getTime();
        if (!Number.isFinite(ts)) { notificar("Data inválida.", "erro"); return; }
        if (ts <= Date.now() - 60000) { notificar("A data precisa estar no futuro.", "aviso"); return; }
        try {
            await salvarDadosEtapa({ inicioEm: ts, status: "agendada", iniciadaEm: null, votacaoFechadaEm: null, duracaoEscolhida: null, fimPrevistoEm: null, congeladoEm: null, motivoCongelamento: null, encerradoEm: null, votacaoAberta: false });
            notificar(`Etapa agendada para ${formatarDataHoraCurta(ts)}.`, "sucesso", 5000);
            await renderizarPainelEtapa();
            await atualizarTelaInicialComEtapa();
        } catch(e) { notificar("Não foi possível agendar.", "erro"); }
    }
    
    async function iniciarEtapaAgora() {
        if (!exigirProfessorAutenticado()) return;
        if (!confirm("Iniciar a etapa agora? A votação poderá ser aberta manualmente depois.")) return;
        const agora = Date.now();
        try {
            await salvarDadosEtapa({ inicioEm: agora, iniciadaEm: agora, status: "ativa", votacaoFechadaEm: null, duracaoEscolhida: null, fimPrevistoEm: null, votacaoAberta: false });
            notificar("Etapa iniciada! Abra a votação quando quiser.", "sucesso", 5000);
            await renderizarPainelEtapa();
            await renderizarPainelVotacao();
            await atualizarTelaInicialComEtapa();
        } catch(e) { notificar("Não foi possível iniciar a etapa.", "erro"); }
    }
    
    async function congelarEtapa() {
        if (!exigirProfessorAutenticado()) return;
        if (!confirm("⏸️ Congelar a etapa?\n\n• Alunos não poderão jogar a classificatória (apenas treino livre).\n• O ranking fica visível mas não muda.\n• ⚠️ A pausa INTERROMPE o ciclo automático.\n\nDeseja continuar?")) return;
        const motivo = prompt("📝 Motivo do congelamento (opcional, ficará registrado no painel):");
        if (motivo === null) return;
        try {
            await salvarDadosEtapa({ status: "congelada", congeladoEm: Date.now(), motivoCongelamento: motivo.trim() || "não informado" });
            notificar("Etapa congelada.", "aviso", 5000);
            await renderizarPainelEtapa();
            await atualizarTelaInicialComEtapa();
        } catch(e) { notificar("Não foi possível congelar.", "erro"); }
    }
    
    async function descongelarEtapa() {
        if (!exigirProfessorAutenticado()) return;
        if (!confirm("▶️ Descongelar a etapa? Alunos poderão voltar a jogar a classificatória.")) return;
        try {
            await salvarDadosEtapa({ status: "ativa", congeladoEm: null, motivoCongelamento: null });
            notificar("Etapa descongelada.", "sucesso");
            await renderizarPainelEtapa();
            await atualizarTelaInicialComEtapa();
        } catch(e) { notificar("Não foi possível descongelar.", "erro"); }
    }
    
    async function encerrarEtapa() {
        if (!exigirProfessorAutenticado()) return;
        const d = await obterDadosEtapa(true);
        const agora = Date.now();
        const fase = calcularFaseEtapa(d);
        if (!d.modoTeste && fase !== ETAPA_FASES.congelada) {
            if (d.fimPrevistoEm && agora < d.fimPrevistoEm) { notificar("A etapa ainda não pode ser encerrada — o prazo ainda não venceu. Ative o modo teste para encerrar antes.", "aviso", 6000); return; }
            if (!d.fimPrevistoEm) { notificar("Ainda não há prazo definido. Aguarde o fechamento da votação.", "aviso", 6000); return; }
        }
        if (!confirm("🏁 Encerrar a etapa?\n\nO ranking ficará congelado (só leitura). Esta ação pode ser resetada depois usando 'Resetar ciclo'.")) return;
        try {
            await salvarDadosEtapa({ status: "encerrada", encerradoEm: Date.now() });
            notificar("Etapa encerrada! Ranking congelado.", "sucesso", 5000);
            await renderizarPainelEtapa();
            await atualizarTelaInicialComEtapa();
        } catch(e) { notificar("Não foi possível encerrar.", "erro"); }
    }
    
    async function resetarCicloEtapa() {
        if (!exigirProfessorAutenticado()) return;
        if (!confirm("🗑️ Resetar o ciclo da etapa?\n\n• Volta ao estado 'Não agendada'\n• NÃO apaga partidas nem ranking\n\nContinuar?")) return;
        try {
            await database.ref(CAMINHO_ETAPA).remove();
            etapaEstadoCache = null;
            notificar("Ciclo resetado. Pronto para reagendar.", "sucesso");
            await renderizarPainelEtapa();
            await atualizarTelaInicialComEtapa();
        } catch(e) { notificar("Não foi possível resetar.", "erro"); }
    }
    
    async function ativarModoTeste() {
        if (!exigirProfessorAutenticado()) return;
        try {
            await salvarDadosEtapa({ modoTeste: true });
            notificar("🧪 Modo teste ATIVADO.", "sucesso", 5000);
            await renderizarPainelEtapa();
            await atualizarTelaInicialComEtapa();
        } catch(e) { notificar("Não foi possível ativar modo teste.", "erro"); }
    }
    
    async function desativarModoTeste() {
        if (!exigirProfessorAutenticado()) return;
        try {
            await salvarDadosEtapa({ modoTeste: false });
            notificar("Modo teste desativado.", "info");
            await renderizarPainelEtapa();
            await atualizarTelaInicialComEtapa();
        } catch(e) { notificar("Não foi possível desativar.", "erro"); }
    }
    // ▲▲▲ FIM [17.02]

// ▼▼▼ [17.03] Configuração de elegibilidade + Tamanho das Turmas ───
    const CAMINHO_TAMANHO_TURMAS = "config/tamanho_turmas";
    const TURMAS_LISTA_PAINEL = ["901", "1001", "1002", "1003", "1004", "2001", "2002", "2003", "3001", "3002"];

    async function obterTamanhosTurmas() {
        try {
            const snap = await database.ref(CAMINHO_TAMANHO_TURMAS).once("value");
            const d = snap.val() || {};
            const out = {};
            Object.entries(d).forEach(([t, v]) => {
                const n = Number(v);
                if (Number.isFinite(n) && n > 0) out[String(t).trim()] = Math.round(n);
            });
            return out;
        } catch(e) { return {}; }
    }

    async function salvarTamanhosTurmasPainel() {
        if (!exigirProfessorAutenticado()) return;
        const inputs = document.querySelectorAll("[data-painel-tam-turma]");
        const novos = {};
        inputs.forEach(inp => {
            const turma = inp.dataset.painelTamTurma;
            const raw = String(inp.value || "").trim();
            if (raw !== "") {
                const n = Math.round(Number(raw));
                if (Number.isFinite(n) && n > 0) {
                    novos[turma] = n;
                }
            }
        });
        try {
            await database.ref(CAMINHO_TAMANHO_TURMAS).set(novos);
            if (typeof hallFamaCache !== "undefined") hallFamaCache = null;
            if (typeof _hallLivreCache !== "undefined") _hallLivreCache = null;
            notificar("✅ Tamanho das turmas salvo! O ranking de Mapa Verde já usa a nova fórmula.", "sucesso", 4500);
        } catch(e) {
            console.warn("[Painel] Falha ao salvar tamanho das turmas:", e);
            notificar("Não foi possível salvar o tamanho das turmas.", "erro");
        }
    }

    async function obterConfiguracao() {
        try {
            const snap = await database.ref(CAMINHO_CONFIG).once("value");
            const d = snap.val() || {};
            return {
                percentualMapa: Number.isFinite(Number(d.percentualMapa)) ? Number(d.percentualMapa) : CONFIG_DEFAULT.percentualMapa,
                minPartidas: Number.isFinite(Number(d.minPartidas)) ? Number(d.minPartidas) : CONFIG_DEFAULT.minPartidas
            };
        } catch(e) { return { ...CONFIG_DEFAULT }; }
    }
    
    async function salvarConfiguracao(cfg) { 
        await database.ref(CAMINHO_CONFIG).update({ 
            percentualMapa: cfg.percentualMapa, 
            minPartidas: cfg.minPartidas 
        }); 
    }
    
    function calcularMinVerdes(percentualMapa) { 
        return Math.max(1, Math.ceil((percentualMapa / 100) * TOTAL_OPERACOES_MAPA)); 
    }
    
async function renderizarPainelConfig() {
        const inp1 = document.getElementById("config-percentual-mapa");
        const inp2 = document.getElementById("config-min-partidas");
        if (!inp1 || !inp2) return;

        // Só renderiza se o professor já estiver autenticado e com o painel aberto
        const painelLogado = document.getElementById("painel-conteudo");
        if (painelLogado && painelLogado.classList.contains("hidden")) {
            document.getElementById("painel-tamanho-turmas-box")?.remove();
            return;
        }

        const [cfg, tamanhos] = await Promise.all([
            obterConfiguracao(),
            obterTamanhosTurmas()
        ]);
        inp1.value = cfg.percentualMapa;
        inp2.value = cfg.minPartidas;

        const cardPai = inp2.closest(".painel-card, .painel-bloco, .painel-secao, section, .card") || inp2.parentElement?.parentElement;
        if (!cardPai) return;

        let box = document.getElementById("painel-tamanho-turmas-box");
        if (!box) {
            box = document.createElement("div");
            box.id = "painel-tamanho-turmas-box";
            cardPai.appendChild(box);
        }

        const turmasUnidas = Array.from(new Set([...TURMAS_LISTA_PAINEL, ...Object.keys(tamanhos)]));
        const camposHtml = turmasUnidas.map(t => {
            const val = tamanhos[t] ? String(tamanhos[t]) : "";
            return `
                <div style="background:rgba(15,23,42,0.7); border:1px solid rgba(56,189,248,0.22); border-radius:8px; padding:7px 8px; display:flex; align-items:center; justify-content:space-between; gap:6px;">
                    <label for="tam-turma-${escaparHtml(t)}" style="font-size:12px; font-weight:800; color:#e2e8f0; margin:0;">${escaparHtml(t)}</label>
                    <input type="number" min="0" max="99" id="tam-turma-${escaparHtml(t)}" data-painel-tam-turma="${escaparHtml(t)}" value="${escaparHtml(val)}" placeholder="Top 5" style="width:66px; padding:4px 6px; border-radius:6px; border:1px solid rgba(148,163,184,0.35); background:#0f172a; color:#f8fafc; font-size:12px; font-weight:800; text-align:center; margin:0;">
                </div>
            `;
        }).join("");

        box.innerHTML = `
            <div style="margin-top:16px; padding-top:14px; border-top:1px dashed rgba(148,163,184,0.25); text-align:left;">
                <div style="font-size:13px; font-weight:900; color:var(--neon-cyan, #22d3ee); margin-bottom:4px;">🏫 Tamanho Real das Turmas (Ranking do Mapa Verde)</div>
                <p style="font-size:11.5px; color:var(--text-secondary, #cbd5e1); margin:0 0 10px; line-height:1.45;">
                    Informe quantos alunos existem na chamada de cada turma. <strong>Deixando vazio</strong>, o sistema calcula automaticamente a <strong>média dos 5 melhores alunos</strong> (mínimo 5 participantes). Preenchendo o total real, soma todos e divide pelo tamanho da sala!
                </p>
                <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(125px, 1fr)); gap:8px; margin-bottom:10px;">
                    ${camposHtml}
                </div>
                <button type="button" class="botao-verde" onclick="salvarTamanhosTurmasPainel()" style="width:100%; margin:0; padding:10px; font-size:13px;">💾 Salvar Tamanho das Turmas</button>
            </div>
        `;
    }
    
    async function salvarConfiguracaoPainel() {
        if (!exigirProfessorAutenticado()) return;
        const pct = Number(document.getElementById("config-percentual-mapa").value);
        const mp  = Number(document.getElementById("config-min-partidas").value);
        if (!Number.isFinite(pct) || pct < 1 || pct > 100) { notificar("Percentual deve estar entre 1 e 100.", "aviso"); return; }
        if (!Number.isFinite(mp) || mp < 1) { notificar("Número de partidas deve ser pelo menos 1.", "aviso"); return; }
        try {
            await salvarConfiguracao({ percentualMapa: pct, minPartidas: mp });
            notificar("Configurações salvas!", "sucesso");
            await renderizarCardVotacao();
            await renderizarPainelVotacao();
        } catch(e) { notificar("Não foi possível salvar as configurações.", "erro"); }
    }
    // ▲▲▲ FIM [17.03]

    // ▼▼▼ [17.04] Votação (aluno + painel) ────────────────────────────
    function calcularFechamentoVotacao(inicioTs, fimEtapaTs = null) {
        const d = new Date(inicioTs);
        d.setHours(23, 59, 59, 999);
        d.setDate(d.getDate() + 3);
        const fechamentoVotacao = d.getTime();
        if (fimEtapaTs && fimEtapaTs < fechamentoVotacao) return fimEtapaTs;
        return fechamentoVotacao;
    }

    async function obterDadosVotacao() {
        try { const snap = await database.ref(CAMINHO_VOTACAO).once("value"); return snap.val() || {}; }
        catch(e) { console.warn("Falha ao ler votação:", e); return {}; }
    }
    
    async function calcularElegibilidadeVoto(nome, turma) {
        const cfg = await obterConfiguracao();
        const minVerdes = calcularMinVerdes(cfg.percentualMapa);
        if (!nome || !turma) return { totalPartidas: 0, verdes: 0, minPartidas: cfg.minPartidas, minVerdes, percentualMapa: cfg.percentualMapa, elegivel: false };
        try {
            const partidas = (await obterHistoricoAluno(nome, turma)).filter(ehPartidaCompleta);
            const totalPartidas = partidas.length;
            const mapaGlobal = await obterDesempenhoOperacoesGlobal(nome, turma);
            let verdes = 0;
            const chaves = [];
            FATORES_MAPA.forEach(a => FATORES_MAPA.forEach(b => chaves.push(`${a}x${b}`)));
            chaves.forEach(k => {
                const h = normalizarHistoricoOperacao(mapaGlobal[k]);
                if (dominadaParaNivel(h, { minTentativas: MAPA_MIN_TENT_PADRAO, minTaxa: 0.9 })) verdes++;
            });
            return { totalPartidas, verdes, minPartidas: cfg.minPartidas, minVerdes, percentualMapa: cfg.percentualMapa, elegivel: totalPartidas >= cfg.minPartidas && verdes >= minVerdes };
        } catch(e) { return { totalPartidas: 0, verdes: 0, minPartidas: cfg.minPartidas, minVerdes, percentualMapa: cfg.percentualMapa, elegivel: false }; }
    }

    async function registrarVoto(opcaoId) {
        const nome = obterNomeSalvoAluno();
        const turma = obterTurmaSalvaAluno();
        if (!nome || !turma) { notificar("Você precisa se identificar para votar.", "aviso"); return; }
        
        const dados = await obterDadosVotacao();
        if (!dados.aberta) { notificar("A votação não está aberta.", "aviso"); return; }
        
        const eleg = await calcularElegibilidadeVoto(nome, turma);
        if (!eleg.elegivel) { notificar("Você ainda não atingiu o critério de participação.", "aviso"); return; }
        
        const chave = chaveVinculo(nome, turma);
        try {
            await database.ref(`${CAMINHO_VOTACAO}/votos/${chave}`).set({ nome, turma, opcao: String(opcaoId), data: Date.now() });
            notificar(`Voto registrado! 🗳️`, "sucesso");
            await renderizarCardVotacao();
            await renderizarPainelVotacao();
        } catch(e) { notificar("Não foi possível registrar seu voto.", "erro"); console.warn(e); }
    }
    
    function tempoRestanteHumano(ms) {
        if (ms <= 0) return "encerrada";
        const dias = Math.floor(ms / (1000*60*60*24));
        const horas = Math.floor((ms % (1000*60*60*24)) / (1000*60*60));
        const minutos = Math.floor((ms % (1000*60*60)) / (1000*60));
        if (dias > 0) return `${dias}d ${horas}h`;
        if (horas > 0) return `${horas}h ${minutos}min`;
        return `${minutos}min`;
    }
    
    function renderizarGraficoVotacao(dadosVot, votos, totalVotos) {
        if (totalVotos === 0) return `<div class="votacao-grafico"><div style="text-align:center;color:#ede9fe;font-size:13px;padding:14px 0;">Nenhum voto ainda. Seja o primeiro!</div></div>`;
        
        const v1 = votos.filter(v => String(v.opcao) === "op1").length;
        const v2 = votos.filter(v => String(v.opcao) === "op2").length;
        const pct1 = Math.round((v1 / totalVotos) * 100);
        const pct2 = Math.round((v2 / totalVotos) * 100);
        const isDese = dadosVot.tipo === "duracao_etapa";
        const label1 = isDese ? "🗓️ 7 dias" : escaparHtml(dadosVot.opcao1 || "Opção 1");
        const label2 = isDese ? "📆 14 dias" : escaparHtml(dadosVot.opcao2 || "Opção 2");

        return `<div class="votacao-grafico"><div style="font-size:12px;font-weight:800;color:#ddd6fe;letter-spacing:.08em;margin-bottom:10px;">RESULTADO PARCIAL</div>
            <div class="barra-voto"><div class="rotulo-barra"><span>${label1}</span><span class="num">${pct1}% · ${v1} ${v1 === 1 ? "voto" : "votos"}</span></div><div class="trilha"><div class="preenchimento set" style="width:${pct1}%"></div></div></div>
            <div class="barra-voto"><div class="rotulo-barra"><span>${label2}</span><span class="num">${pct2}% · ${v2} ${v2 === 1 ? "voto" : "votos"}</span></div><div class="trilha"><div class="preenchimento qua" style="width:${pct2}%"></div></div></div>
            <div style="text-align:center;color:#ede9fe;font-size:11.5px;margin-top:8px;">${totalVotos} ${totalVotos === 1 ? "voto computado" : "votos computados"} até agora</div></div>`;
    }
    
    async function renderizarCardVotacao() {
        const card = document.getElementById("card-votacao");
        const timerContainer = document.getElementById("votacao-timer-container");
        const corpo = document.getElementById("votacao-corpo");
        const btnMenu = document.getElementById("btn-votacao-menu");
        const badgeMenu = document.getElementById("votacao-badge-menu");
        if (!card || !corpo) return;
        
        const etapa = await obterDadosEtapa();
        const dados = await obterDadosVotacao();
        
        if (btnMenu) btnMenu.style.display = (dados.aberta) ? "" : "none";
        
        if (!dados.aberta) {
            if (badgeMenu) badgeMenu.classList.add("hidden");
            return;
        }
        
        const agora = Date.now();
        const encerrada = !dados.aberta || (dados.fim && agora > dados.fim) || !!dados.fechadaEm;
        const restanteMs = dados.fim ? (dados.fim - agora) : 0;
        
        const votos = dados.votos ? Object.values(dados.votos) : [];
        const totalVotos = votos.length;
        const nome = obterNomeSalvoAluno();
        const turma = obterTurmaSalvaAluno();
        const eleg = (nome && turma) ? await calcularElegibilidadeVoto(nome, turma) : await obterConfiguracao().then(cfg => ({ totalPartidas: 0, verdes: 0, minPartidas: cfg.minPartidas, minVerdes: calcularMinVerdes(cfg.percentualMapa), percentualMapa: cfg.percentualMapa, elegivel: false }));
        const chave = (nome && turma) ? chaveVinculo(nome, turma) : null;
        const meuVoto = chave && dados.votos && dados.votos[chave] ? String(dados.votos[chave].opcao) : null;
        
        if (badgeMenu) {
            if (!encerrada && eleg.elegivel && !meuVoto) badgeMenu.classList.remove("hidden");
            else badgeMenu.classList.add("hidden");
        }
        
        const isDese = dados.tipo === "duracao_etapa";
        const titulo = escaparHtml(dados.titulo || (isDese ? "Quanto tempo deve durar a etapa classificatória?" : "Pesquisa de Opinião"));
        
        let descricaoHtml = "";
        if (isDese) {
            descricaoHtml = `<p class="votacao-descricao">A duração da etapa será <strong>decidida pelos alunos</strong> que atingiram o critério de participação. A votação fecha automaticamente e a maioria define o prazo oficial.</p>
                             <p class="votacao-descricao" style="background:rgba(255,255,255,.12);border-radius:10px;padding:10px 14px;border:1px solid rgba(255,255,255,.22);font-size:12.5px;">📌 <strong>Todas as partidas realizadas desde o início da etapa continuarão válidas</strong>, independentemente do resultado da votação.</p>`;
        } else {
            descricaoHtml = `<p class="votacao-descricao">Esta é uma <strong>pesquisa de opinião</strong>. Sua resposta é muito importante para planejarmos as próximas edições da Copa.</p>
                             <p class="votacao-descricao" style="background:rgba(255,255,255,.12);border-radius:10px;padding:10px 14px;border:1px solid rgba(255,255,255,.22);font-size:12.5px;">📌 <strong>Atenção:</strong> Esta pesquisa <strong>não altera a data de encerramento</strong> da etapa atual. O prazo continua o mesmo!</p>`;
        }
        
        if (encerrada) {
            const v1 = votos.filter(v => String(v.opcao) === "op1").length;
            const v2 = votos.filter(v => String(v.opcao) === "op2").length;
            const ganhador = v2 > v1 ? (dados.opcao2 || "Opção 2") : (dados.opcao1 || "Opção 1");
            const msgGanhador = isDese ? `A etapa foi estendida para <strong>${ganhador}</strong>` : `A opção mais votada foi <strong>${ganhador}</strong>`;
            
            timerContainer.innerHTML = `<span class="votacao-status-timer">🔒 Votação encerrada</span>`;
            corpo.innerHTML = `<div class="votacao-resultado-final"><div class="ganhador">${msgGanhador}</div><div class="detalhe-final">${totalVotos} ${totalVotos === 1 ? "voto" : "votos"} no total</div></div>${renderizarGraficoVotacao(dados, votos, totalVotos)}`;
            return;
        }
        
        timerContainer.innerHTML = `<span class="votacao-status-timer">⏱️ Fecha em ${tempoRestanteHumano(restanteMs)}</span>`;
        
        const tituloEl = document.getElementById("votacao-titulo");
        if (tituloEl) tituloEl.innerHTML = titulo;
        
        const descContainers = card.querySelectorAll(".votacao-descricao");
        if (descContainers.length > 0) {
            const tempDiv = document.createElement("div");
            tempDiv.innerHTML = descricaoHtml;
            const novosP = Array.from(tempDiv.children);
            descContainers.forEach((el, i) => { if (novosP[i]) el.replaceWith(novosP[i]); });
        }
        
        if (!eleg.elegivel) {
            const faltaPartidas = Math.max(0, eleg.minPartidas - eleg.totalPartidas);
            const faltaVerdes = Math.max(0, eleg.minVerdes - eleg.verdes);
            corpo.innerHTML = `<div class="votacao-progresso"><div style="font-weight:800;color:#fff;margin-bottom:6px;">Para votar, você precisa cumprir o critério:</div><div class="linha-prog ${eleg.totalPartidas >= eleg.minPartidas ? 'completa' : ''}"><span class="rotulo">Partidas jogadas</span><span class="valor">${eleg.totalPartidas} / ${eleg.minPartidas}</span></div><div class="linha-prog ${eleg.verdes >= eleg.minVerdes ? 'completa' : ''}"><span class="rotulo">Operações dominadas (${eleg.percentualMapa}% do mapa)</span><span class="valor">${eleg.verdes} / ${eleg.minVerdes}</span></div></div>`;
            return;
        }
        
        if (meuVoto) {
            const labelVoto = meuVoto === "op2" ? (dados.opcao2 || "Opção 2") : (dados.opcao1 || "Opção 1");
            corpo.innerHTML = `<div class="votacao-seu-voto">Você votou em <strong>${escaparHtml(labelVoto)}</strong>. Obrigado!</div>${renderizarGraficoVotacao(dados, votos, totalVotos)}`;
            return;
        }
        
        const label1 = isDese ? "7 dias" : escaparHtml(dados.opcao1 || "Opção 1");
        const label2 = isDese ? "14 dias" : escaparHtml(dados.opcao2 || "Opção 2");
        
        corpo.innerHTML = `<div class="votacao-botoes">
            <button class="btn-voto" onclick="registrarVoto('op1')"><strong>${label1}</strong></button>
            <button class="btn-voto" onclick="registrarVoto('op2')"><strong>${label2}</strong></button>
        </div><div style="font-size:12px;color:#ede9fe;text-align:center;margin-top:10px;line-height:1.5;">Sua escolha não pode ser alterada.</div>`;
    }
    
    async function abrirVotacao() {
        const modal = document.getElementById("modal-votacao");
        if (!modal) return;
        await renderizarCardVotacao();
        modal.classList.remove("hidden");
        setTimeout(() => { document.querySelector("#modal-votacao .votacao-modal-close")?.focus(); }, 80);
    }
    
    function fecharModalVotacao(e) {
        if (e && e.target && e.target.closest(".votacao-modal-card")) return;
        document.getElementById("modal-votacao")?.classList.add("hidden");
    }
    
    async function renderizarPainelVotacao() {
        const container = document.getElementById("painel-votacao-conteudo");
        if (!container) return;
        const etapa = await obterDadosEtapa(true);
        const dados = await obterDadosVotacao();
        
        let html = `<div style="background:rgba(0,0,0,0.2); padding:14px; border-radius:8px; margin-bottom:14px;">
            <h5 style="margin:0 0 10px 0; font-size:14px; color:var(--neon-cyan);">🗳️ Configurar Nova Votação</h5>
            <div style="display:grid; grid-template-columns:1fr; gap:10px; margin-bottom:10px;">
                <div><label style="font-size:12px; font-weight:bold; display:block; margin-bottom:4px;">Título da Votação</label>
                <input type="text" id="vot-titulo" class="extensao-etapa-input" value="${escaparHtml(dados.titulo || 'Duração da Etapa')}" placeholder="Ex: Duração da Etapa"></div>
                
                <div><label style="font-size:12px; font-weight:bold; display:block; margin-bottom:4px;">Opção 1</label>
                <input type="text" id="vot-op1" class="extensao-etapa-input" value="${escaparHtml(dados.opcao1 || '7 dias')}" placeholder="Ex: 7 dias"></div>
                
                <div><label style="font-size:12px; font-weight:bold; display:block; margin-bottom:4px;">Opção 2</label>
                <input type="text" id="vot-op2" class="extensao-etapa-input" value="${escaparHtml(dados.opcao2 || '14 dias')}" placeholder="Ex: 14 dias"></div>
                
                <div><label style="font-size:12px; font-weight:bold; display:block; margin-bottom:4px;">Tipo de Votação</label>
                <select id="vot-tipo" class="extensao-etapa-input" onchange="ajustarCamposVotacaoPorTipo()">
                    <option value="duracao_etapa" ${dados.tipo === 'duracao_etapa' ? 'selected' : ''}>Duração da Etapa (afeta o prazo da Copa)</option>
                    <option value="livre" ${dados.tipo === 'livre' ? 'selected' : ''}>Pesquisa Livre (NÃO afeta o prazo)</option>
                </select></div>
                
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                    <div><label style="font-size:12px; font-weight:bold; display:block; margin-bottom:4px;">Abertura</label>
                    <input type="datetime-local" id="vot-inicio" class="extensao-etapa-input" value="${timestampParaDataInput(dados.inicio || Date.now())}"></div>
                    <div><label style="font-size:12px; font-weight:bold; display:block; margin-bottom:4px;">Fechamento</label>
                    <input type="datetime-local" id="vot-fim" class="extensao-etapa-input" value="${timestampParaDataInput(dados.fim || (Date.now() + 4*24*60*60*1000))}"></div>
                </div>
            </div>
            <button onclick="salvarConfiguracaoVotacao()" class="botao-verde" style="margin:0; width:100%;">💾 Salvar e Agendar Votação</button>
        </div>`;

        if (!dados.configurada) {
            html += `<div class="desempenho-empty-msg" style="margin-top:10px;">Nenhuma votação configurada.</div>`;
            container.innerHTML = html;
            return;
        }

        const agora = Date.now();
        const encerrada = !dados.aberta || (dados.fim && agora > dados.fim) || !!dados.fechadaEm;
        const abertura = dados.inicio && agora < dados.inicio;
        const votos = dados.votos ? Object.values(dados.votos) : [];
        
        let statusTxt = "🔒 Encerrada";
        if (!encerrada && !abertura) statusTxt = "🟢 Em andamento";
        else if (!encerrada && abertura) statusTxt = "⏳ Agendada";

        const tipoTxt = dados.tipo === "duracao_etapa" ? "Muda a data final" : "Apenas pesquisa";
        
        html += `<div style="margin-top:20px; border-top:1px dashed #334155; padding-top:14px;">
            <h5 style="margin:0 0 10px 0; font-size:13px; color:var(--text-primary);">Status da Votação Atual</h5>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:12px; font-size:13px;">
                <div><strong>Estado:</strong><br>${statusTxt}</div>
                <div><strong>Tipo:</strong><br>${tipoTxt}</div>
                <div><strong>Total de Votos:</strong><br>${votos.length}</div>
                <div><strong>Fecha em:</strong><br>${formatarDataHoraCurta(dados.fim)}</div>
            </div>
            <button onclick="limparVotacao()" class="botao-forcar" style="margin:0; width:100%;">🗑️ Limpar Votação</button>
        </div>`;

        container.innerHTML = html;
    }

    function ajustarCamposVotacaoPorTipo() {
        const tipo = document.getElementById("vot-tipo").value;
        const op1 = document.getElementById("vot-op1");
        const op2 = document.getElementById("vot-op2");
        const titulo = document.getElementById("vot-titulo");
        
        if (tipo === "livre") {
            if (titulo.value === "Duração da Etapa") titulo.value = "Pesquisa de Opinião";
            if (op1.value === "7 dias") op1.value = "Sim";
            if (op2.value === "14 dias") op2.value = "Não";
            op1.placeholder = "Ex: Sim, Excelente";
            op2.placeholder = "Ex: Não, Ruim";
        } else {
            if (titulo.value === "Pesquisa de Opinião") titulo.value = "Duração da Etapa";
            if (op1.value === "Sim") op1.value = "7 dias";
            if (op2.value === "Não") op2.value = "14 dias";
            op1.placeholder = "Ex: 7 dias";
            op2.placeholder = "Ex: 14 dias";
        }
    }

    async function salvarConfiguracaoVotacao() {
        if (!exigirProfessorAutenticado()) return;
        const titulo = document.getElementById("vot-titulo").value.trim();
        const op1 = document.getElementById("vot-op1").value.trim();
        const op2 = document.getElementById("vot-op2").value.trim();
        const tipo = document.getElementById("vot-tipo").value;
        const inicio = new Date(document.getElementById("vot-inicio").value).getTime();
        const fim = new Date(document.getElementById("vot-fim").value).getTime();

        if (!titulo || !op1 || !op2) { notificar("Preencha o título e as duas opções.", "aviso"); return; }
        if (isNaN(inicio) || isNaN(fim)) { notificar("Datas inválidas.", "aviso"); return; }
        if (fim <= inicio) { notificar("A data de fim deve ser depois da data de início.", "aviso"); return; }

        try {
            await database.ref(CAMINHO_VOTACAO).update({
                configurada: true,
                titulo, opcao1: op1, opcao2: op2, tipo,
                inicio, fim,
                aberta: Date.now() >= inicio,
                fechadaEm: null
            });
            notificar("Votação salva e agendada!", "sucesso");
            await renderizarPainelVotacao();
            await renderizarCardVotacao();
            await atualizarTelaInicialComEtapa();
        } catch(e) {
            console.warn(e);
            notificar("Não foi possível salvar a votação.", "erro");
        }
    }

    async function limparVotacao() {
        if (!exigirProfessorAutenticado()) return;
        if (!confirm("⚠️ Apagar esta votação e todos os votos?")) return;
        try {
            await database.ref(CAMINHO_VOTACAO).remove();
            await salvarDadosEtapa({ votacaoFechadaEm: null, duracaoEscolhida: null, votacaoAberta: false });
            notificar("Votação apagada.", "sucesso");
            await renderizarPainelVotacao();
            await renderizarCardVotacao();
            await atualizarTelaInicialComEtapa();
        } catch(e) { notificar("Não foi possível apagar.", "erro"); }
    }
    // ▲▲▲ FIM [17.04]

    // ▼▼▼ [17.05] Destaques do professor ─────────────────────────────
    function calcularDestaques(partidas, filtroTurma) {
        const porAluno = new Map();
        partidas.forEach(p => {
            if (filtroTurma && filtroTurma !== "todas" && p.turma !== filtroTurma) return;
            const k = `${normalizarNome(p.nome)}|${p.turma}`;
            if (!porAluno.has(k)) porAluno.set(k, { nome: p.nome, turma: p.turma, partidas: [] });
            porAluno.get(k).partidas.push(p);
        });
        const MIN_PARTIDAS = 3;
        const candidatos = [];
        porAluno.forEach(({ nome, turma, partidas }) => {
            if (partidas.length < MIN_PARTIDAS) return;
            const ordenadas = [...partidas].sort((a, b) => new Date(a.data || 0) - new Date(b.data || 0));
            const primeiras = ordenadas.slice(0, 3);
            const ultimas = ordenadas.slice(-3);
            const mediaIni = primeiras.reduce((s, p) => s + (Number(p.pontos) || 0), 0) / primeiras.length;
            const mediaFim = ultimas.reduce((s, p) => s + (Number(p.pontos) || 0), 0) / ultimas.length;
            const totalAcertos = partidas.reduce((s, p) => s + (Number(p.acertos) || 0), 0);
            const totalErros = partidas.reduce((s, p) => s + (Number(p.erros) || 0), 0);
            const totalPerguntas = totalAcertos + totalErros;
            const precisao = totalPerguntas ? (totalAcertos / totalPerguntas) * 100 : 0;
            const evolucaoPct = mediaIni > 0 ? ((mediaFim - mediaIni) / mediaIni) * 100 : 0;
            candidatos.push({ nome, turma, totalPartidas: partidas.length, mediaIni: Math.round(mediaIni), mediaFim: Math.round(mediaFim), evolucaoPct, precisao, totalAcertos, totalErros });
        });
        const evolucao = [...candidatos].filter(c => c.evolucaoPct > 0).sort((a, b) => b.evolucaoPct - a.evolucaoPct).slice(0, 3);
        const precisao = [...candidatos].sort((a, b) => b.precisao - a.precisao || b.totalPartidas - a.totalPartidas).slice(0, 3);
        const volume = [...candidatos].sort((a, b) => b.totalPartidas - a.totalPartidas || b.precisao - a.precisao).slice(0, 3);
        return { evolucao, precisao, volume, totalConsiderados: candidatos.length };
    }
    async function renderizarDestaquesPainel() {
        const container = document.getElementById("destaques-painel-conteudo");
        if (!container) return;
        container.innerHTML = `<div class="desempenho-loading">⏳ Calculando destaques…</div>`;
        const sel = document.getElementById("destaque-filtro-turma");
        const turma = sel ? sel.value : "todas";
        try {
            const partidas = await obterPartidas();
            const d = calcularDestaques(partidas, turma);
            let mestres = [];
            try {
                const alunosUnicos = new Map();
                partidas.forEach(p => {
                    if (turma !== "todas" && p.turma !== turma) return;
                    const k = `${normalizarNome(p.nome)}|${p.turma}`;
                    if (!alunosUnicos.has(k)) alunosUnicos.set(k, { nome: p.nome, turma: p.turma });
                });
                const alunosArr = Array.from(alunosUnicos.values());
                for (const a of alunosArr) {
                    const mapa = await obterDesempenhoOperacoesGlobal(a.nome, a.turma);
                    const prog = calcularProgressoCertificado(mapa, "0-10", "lendaria");
                    if (prog.conquistado) mestres.push(a);
                }
            } catch(e) { console.warn("Falha ao listar mestres:", e); }

            const blocoHtml = (titulo, icone, classe, arr, renderLinha) => {
                if (!arr.length) return `<div class="destaques-prof-bloco ${classe}"><div class="destaques-prof-cabecalho"><span class="icone">${icone}</span> ${titulo}</div><div class="destaques-prof-vazio">Nenhum aluno com mínimo de 3 partidas.</div></div>`;
                return `<div class="destaques-prof-bloco ${classe}"><div class="destaques-prof-cabecalho"><span class="icone">${icone}</span> ${titulo}</div><ul class="destaques-prof-lista">${arr.map((item, i) => renderLinha(item, i)).join("")}</ul></div>`;
            };
            const htmlMestres = `<div class="destaques-prof-bloco" style="border-left:4px solid #fbbf24;"><div class="destaques-prof-cabecalho"><span class="icone">🧠</span> Mestres da Tabuada (100% do mapa · Lendária)</div>${mestres.length === 0 ? `<div class="destaques-prof-vazio">Nenhum aluno atingiu 100% do mapa ainda.</div>` : `<ul class="destaques-prof-lista">${mestres.map(m => `<li class="destaques-prof-item pos-1"><span class="destaques-prof-posicao">🎖️</span><span class="destaques-prof-info"><span class="destaques-prof-nome">${escaparHtml(m.nome)}</span><span class="destaques-prof-turma">${escaparHtml(m.turma)}</span></span><span class="destaques-prof-valor">💎</span></li>`).join("")}</ul>`}</div>`;
            const htmlEvolucao = blocoHtml("Quem mais evoluiu", "🚀", "ouro", d.evolucao, (item, i) => `<li class="destaques-prof-item ${i === 0 ? "pos-1" : ""}"><span class="destaques-prof-posicao">${i + 1}º</span><span class="destaques-prof-info"><span class="destaques-prof-nome">${escaparHtml(item.nome)}</span><span class="destaques-prof-turma">${escaparHtml(item.turma)}</span></span><span class="destaques-prof-valor">+${Math.round(item.evolucaoPct)}%</span></li>`);
            const htmlPrecisao = blocoHtml("Melhor precisão", "🎯", "prata", d.precisao, (item, i) => `<li class="destaques-prof-item ${i === 0 ? "pos-1" : ""}"><span class="destaques-prof-posicao">${i + 1}º</span><span class="destaques-prof-info"><span class="destaques-prof-nome">${escaparHtml(item.nome)}</span><span class="destaques-prof-turma">${escaparHtml(item.turma)}</span></span><span class="destaques-prof-valor">${item.precisao.toFixed(1)}%</span></li>`);
            const htmlVolume = blocoHtml("Quem mais jogou", "🎮", "bronze", d.volume, (item, i) => `<li class="destaques-prof-item ${i === 0 ? "pos-1" : ""}"><span class="destaques-prof-posicao">${i + 1}º</span><span class="destaques-prof-info"><span class="destaques-prof-nome">${escaparHtml(item.nome)}</span><span class="destaques-prof-turma">${escaparHtml(item.turma)}</span></span><span class="destaques-prof-valor">${item.totalPartidas} partidas</span></li>`);
            const filtroTxt = turma === "todas" ? "todas as turmas" : `turma ${turma}`;
            const nota = d.totalConsiderados > 0 ? `<p style="font-size:11px;color:#94a3b8;margin:8px 0 0;line-height:1.5;text-align:left;">📊 ${d.totalConsiderados} aluno${d.totalConsiderados === 1 ? "" : "s"} considerado${d.totalConsiderados === 1 ? "" : "s"} em ${filtroTxt} (mín. 3 partidas).</p>` : "";
            container.innerHTML = `<div class="destaques-prof">${htmlMestres}${htmlEvolucao}${htmlPrecisao}${htmlVolume}</div>${nota}`;
        } catch(e) {
            console.warn("Falha ao calcular destaques do painel:", e);
            container.innerHTML = `<div class="desempenho-empty-msg">Não foi possível calcular os destaques agora.</div>`;
        }
    }
    // ▲▲▲ FIM [17.05]

    // ▼▼▼ [17.06] Resets administrativos ─────────────────────────────
    function abrirResetTurma() {
        if (!exigirProfessorAutenticado()) return;
        const el = document.getElementById("painel-reset");
        if (el) el.classList.toggle("hidden");
    }

    async function confirmarReset() {
        if (!exigirProfessorAutenticado()) return;
        
        const turma = document.getElementById("reset-turma").value;
        const modalidade = document.getElementById("reset-modalidade").value;
        const limparVinculos = document.getElementById("reset-limpar-vinculos").checked;

        const msgTurma = turma === "todas" ? "TODAS AS TURMAS" : `TURMA ${turma}`;
        const msgMod = modalidade === "todas" ? "TODAS AS MODALIDADES" : `MODALIDADE ${modalidade}`;

        if (!confirm(`⚠️ ATENÇÃO — RESET DE RANKING\n\nTurma: ${msgTurma}\nModalidade: ${msgMod}\nLimpar Vínculos: ${limparVinculos ? 'SIM' : 'NÃO'}\n\nIsso apagará os dados de partidas, ranking, medalhas, mapas e certificados dos alunos afetados.\n\nDeseja continuar?`)) return;

        const btn = document.querySelector('button[onclick="confirmarReset()"]');
        if (btn) { btn.disabled = true; btn.textContent = "⏳ Apagando... (aguarde)"; }
        
        try {
            notificar("⏳ Iniciando reset. Não feche a página...", "info", 4000);
            
            const [snapPartidas, snapRank] = await Promise.all([
                database.ref(CAMINHO_PARTIDAS).once("value"),
                database.ref(CAMINHO_RANKING).once("value")
            ]);
            
            const todasPartidas = snapPartidas.val() || {};
            const todosResultados = snapRank.val() || {};
            
            const alunosAfetados = new Set();
            const partidasParaApagar = [];
            const resultadosParaApagar = [];

            for (const [id, p] of Object.entries(todasPartidas)) {
                if (turma !== "todas" && p.turma !== turma) continue;
                if (modalidade !== "todas" && p.modalidade !== modalidade) continue;
                
                partidasParaApagar.push(id);
                alunosAfetados.add(chaveAlbum(p.nome, p.turma));
            }

            for (const [chave, r] of Object.entries(todosResultados)) {
                if (turma !== "todas" && r.turma !== turma) continue;
                if (modalidade !== "todas" && r.modalidade !== modalidade) continue;
                resultadosParaApagar.push(chave);
                alunosAfetados.add(chaveAlbum(r.nome, r.turma));
            }

            const updates = {};
            partidasParaApagar.forEach(id => { updates[`${CAMINHO_PARTIDAS}/${id}`] = null; });
            resultadosParaApagar.forEach(id => { updates[`${CAMINHO_RANKING}/${id}`] = null; });
            
            alunosAfetados.forEach(alunoKey => {
                updates[`${CAMINHO_MEDALS}/${alunoKey}`] = null;
                updates[`${CAMINHO_MEDALS_VISTAS}/${alunoKey}`] = null;
                updates[`${CAMINHO_ESTRELAS}/${alunoKey}`] = null;
                updates[`${CAMINHO_SECOES_COMPLETAS}/${alunoKey}`] = null;
                updates[`${CAMINHO_CERTIFICADOS}/${alunoKey}`] = null;
                updates[`${CAMINHO_TREINOS_FOCADOS}/${alunoKey}`] = null;
                updates[`${CAMINHO_TREINOS_POR_MOD}/${alunoKey}`] = null;
                updates[`${CAMINHO_POSICAO_BASELINE}/${alunoKey}`] = null;
                updates[`${CAMINHO_SNAPSHOT_DIARIO}/${alunoKey}`] = null;
                updates[`${CAMINHO_HALL_RESUMO}/${alunoKey}`] = null;
                updates[`${CAMINHO_PARTIDAS_POR_ALUNO}/${alunoKey}`] = null;
                updates[`${CAMINHO_MAPA_TABUADAS}/${alunoKey}`] = null;
                
                if (limparVinculos) {
                    updates[`${CAMINHO_VINCULOS}/${alunoKey}`] = null;
                }
            });

            const snapResumo = await database.ref(CAMINHO_RANKING_RESUMO).once("value");
            const resumo = snapResumo.val() || {};
            
            for (const mod of ["2-5", "6-9", "0-10"]) {
                if (modalidade !== "todas" && modalidade !== mod) continue;
                if (resumo.best && resumo.best[mod]) {
                    alunosAfetados.forEach(alunoKey => {
                        updates[`${CAMINHO_RANKING_RESUMO}/best/${mod}/${alunoKey}`] = null;
                    });
                }
                if (resumo.media && resumo.media[mod]) {
                    alunosAfetados.forEach(alunoKey => {
                        updates[`${CAMINHO_RANKING_RESUMO}/media/${mod}/${alunoKey}`] = null;
                    });
                }
            }
            
            if (resumo.best_turma) {
                for (const t of Object.keys(resumo.best_turma)) {
                    if (turma !== "todas" && turma !== t) continue;
                    for (const mod of Object.keys(resumo.best_turma[t])) {
                        if (modalidade !== "todas" && modalidade !== mod) continue;
                        alunosAfetados.forEach(alunoKey => {
                            updates[`${CAMINHO_RANKING_RESUMO}/best_turma/${t}/${mod}/${alunoKey}`] = null;
                        });
                    }
                }
            }

            await database.ref().update(updates);
            
            notificar("✅ Reset concluído com sucesso!", "sucesso", 6000);
            try { somConclusao(); } catch(e) {}
            
            document.getElementById("painel-reset").classList.add("hidden");
            setTimeout(() => { location.reload(); }, 2000);

        } catch(e) {
            console.error("Erro no reset:", e);
            notificar("❌ Erro ao resetar. Verifique o console.", "erro", 6000);
        } finally {
            if (btn) { btn.disabled = false; btn.textContent = "⚠️ CONFIRMAR RESET"; }
        }
    }

    async function confirmarResetDefinitivo() {
        if (!exigirProfessorAutenticado()) return;
        
        if (!confirm("🚨 ATENÇÃO MÁXIMA 🚨\n\nIsso vai apagar ABSOLUTAMENTE TUDO: partidas, rankings, medalhas, mapas, histórico, certificados, corridas, maratona, mensagens, hall da fama E A ETAPA ATUAL.\n\nO painel, a senha e a versão do app serão mantidos.\n\nDeseja continuar?")) return;
        
        if (!confirm("Última confirmação: apagar todos os dados dos alunos e da etapa agora?")) return;

        const btn = document.querySelector('button[onclick="confirmarResetDefinitivo()"]');
        if (btn) {
            btn.disabled = true;
            btn.textContent = "⏳ APAGANDO... (aguarde)";
        }

        const caminhos = [
            "resultados", "partidas", "partidas_por_aluno", "ranking_resumo",
            "copaV2", "copa_medals", "copa_estrelas", "copa_secoes_completas",
            "copa_posicao_baseline", "copa_snapshot_diario", "copa_certificados",
            "copa_treinos_focados", "copa_treinos_por_modalidade", "copa_corridas",
            "mensagens", "vinculos", "copa_hall_resumo",
            "copa_etapa", "votacao", "copa_evento",
            "copa_maratona"
        ];
        
        console.log("⏳ [Reset Definitivo] Iniciando a limpeza...");
        notificar("Iniciando limpeza geral. Não feche a página...", "info", 4000);
        let erroPermissao = false;

        for (const c of caminhos) {
            console.log("Apagando nó: " + c + "...");
            try { 
                await database.ref(c).remove(); 
            } catch(e) { 
                console.warn("Aviso ao apagar " + c + ":", e); 
                if (e.message && e.message.includes("permission_denied")) {
                    erroPermissao = true;
                }
            }
        }

        try {
            await database.ref("config/modo_evento").set("classificatoria");
            await database.ref("config/modo_classificatoria").set("normal");
            await database.ref("config/otimizacao_v109").update({ ativo: false });
        } catch(e) {
            console.warn("Aviso ao resetar config:", e);
            if (e.message && e.message.includes("permission_denied")) erroPermissao = true;
        }
        
        try {
            const chavesParaLimpar = [];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && (key.startsWith('copa') || key.startsWith('turmaAluno') || key.startsWith('nomeAluno') || key === 'rankingCEIB' || key === 'partidasCEIB')) {
                    chavesParaLimpar.push(key);
                }
            }
            chavesParaLimpar.forEach(k => localStorage.removeItem(k));
            
            albumSessaoCache = { chave: null, ts: 0, resultado: null };
            hallFamaCache = null;
            etapaEstadoCache = null;
            perfilSyncCache = { chave: null, ts: 0 };
        } catch(e) {}

        try {
            await database.ref("config/comando_limpar_storage").set(Date.now());
            await database.ref("config/comando_reload").set(Date.now());
            console.log("✅ Comandos de limpeza remota enviados para os alunos.");
        } catch(e) {
            console.warn("Falha ao enviar comando remoto:", e);
        }

        if (erroPermissao) {
            notificar("⚠️ ATENÇÃO: O Firebase bloqueou a exclusão de alguns dados (permission_denied).\n\nVá no Console do Firebase e apague os nós manualmente.", "erro", 10000);
            console.error("❌ O Firebase bloqueou a exclusão de alguns dados. Verifique as regras (Rules) do Realtime Database.");
        } else {
            console.log("✅ TUDO APAGADO COM SUCESSO!");
            notificar("✅ Reset Definitivo concluído! O app está limpo.", "sucesso", 8000);
            try { somConclusao(); dispararConfetes(); } catch(e) {}
        }
        
        if (btn) {
            btn.disabled = false;
            btn.textContent = "🚨 APAGAR TUDO (Reset Definitivo)";
        }

        setTimeout(() => { location.reload(); }, 3000);
    }
    // ▲▲▲ FIM [17.06]

// ▼▼▼ [17.07] Gerenciamento de alunos, Ficha PDF e CSV ───────────────
    let alunosParaGerenciar = [];

    async function abrirGerenciarAlunos() {
        if (!exigirProfessorAutenticado()) return;
        const modal = document.getElementById("painel-alunos");
        const container = document.getElementById("lista-alunos-container");
        if (!modal || !container) return;

        modal.classList.remove("hidden");
        container.innerHTML = `<div class="desempenho-loading">⏳ Buscando alunos...</div>`;

        try {
            const snap = await database.ref(CAMINHO_HALL_RESUMO).once("value");
            const dados = snap.val() || {};
            
            alunosParaGerenciar = Object.values(dados).map(al => ({
                nome: al.nome,
                turma: al.turma,
                totalPartidas: al.totalPartidas || 0,
                melhor: al.mediaGeral ? Math.round(al.mediaGeral) : 0
            })).sort((a, b) => a.nome.localeCompare(b.nome));

            renderizarListaAlunos(alunosParaGerenciar);
        } catch (e) {
            console.warn("Erro ao buscar alunos:", e);
            container.innerHTML = `<div class="desempenho-empty-msg">Erro ao carregar. Tente novamente.</div>`;
        }
    }

    function fecharGerenciarAlunos() {
        document.getElementById("painel-alunos")?.classList.add("hidden");
    }

    function renderizarListaAlunos(lista) {
        const container = document.getElementById("lista-alunos-container");
        if (!container) return;

        if (lista.length === 0) {
            container.innerHTML = `<div class="desempenho-empty-msg">Nenhum aluno encontrado.</div>`;
            return;
        }

        let html = `<table class="alunos-table" style="width:100%; text-align:left;">
            <thead><tr><th>Nome</th><th>Turma</th><th>Partidas</th><th>Ações</th></tr></thead><tbody>`;
        
        lista.forEach(al => {
            const nomeEsc = escaparHtml(al.nome);
            const turmaEsc = escaparHtml(al.turma);
            html += `<tr>
                <td style="color:var(--text-primary);font-weight:700;">${nomeEsc}</td>
                <td>${turmaEsc}</td>
                <td style="text-align:center;">${al.totalPartidas}</td>
                <td style="text-align:right; white-space:nowrap;">
                    <button type="button" class="btn-ficha-tabela" data-nome="${nomeEsc}" data-turma="${turmaEsc}" onclick="abrirFichaIndividualAluno(this.dataset.nome, this.dataset.turma)">📄 Ficha</button>
                    <button class="btn-excluir" onclick="excluirAlunoPainel('${nomeEsc.replace(/'/g,"\\'")}', '${turmaEsc}')">Excluir</button>
                </td>
            </tr>`;
        });
        html += `</tbody></table>`;
        container.innerHTML = html;
    }

    function filtrarAlunos() {
        const txt = (document.getElementById("filtro-alunos")?.value || "").toLowerCase();
        const turma = document.getElementById("filtro-turma-alunos")?.value || "";
        
        const filtrados = alunosParaGerenciar.filter(al => {
            const matchNome = al.nome.toLowerCase().includes(txt);
            const matchTurma = turma === "" || al.turma === turma;
            return matchNome && matchTurma;
        });
        renderizarListaAlunos(filtrados);
    }

    async function carregarAlunosParaFichaPainel(turma) {
        const sel = document.getElementById("ficha-select-aluno");
        if (!sel) return;
        if (!turma) {
            sel.innerHTML = `<option value="">Escolha a turma primeiro</option>`;
            sel.disabled = true;
            return;
        }
        sel.disabled = true;
        sel.innerHTML = `<option value="">⏳ Carregando alunos…</option>`;

        try {
            const [snapHall, snapRank] = await Promise.all([
                database.ref(CAMINHO_HALL_RESUMO).once("value").catch(() => null),
                database.ref(CAMINHO_RANKING).once("value").catch(() => null)
            ]);

            const mapaAlunos = new Map();
            const addAluno = (n, t) => {
                if (!n || String(t) !== String(turma)) return;
                const k = normalizarNome(n);
                if (!mapaAlunos.has(k)) mapaAlunos.set(k, n);
            };

            Object.values((snapHall && snapHall.val()) || {}).forEach(a => addAluno(a?.nome, a?.turma));
            Object.values((snapRank && snapRank.val()) || {}).forEach(r => addAluno(r?.nome, r?.turma));

            const lista = Array.from(mapaAlunos.values()).sort((a, b) => a.localeCompare(b, "pt-BR"));
            if (!lista.length) {
                sel.innerHTML = `<option value="">Nenhum aluno com dados nesta turma</option>`;
                sel.disabled = true;
                return;
            }

            sel.disabled = false;
            sel.innerHTML = `<option value="">Selecione o aluno (${lista.length})</option>` +
                lista.map(n => `<option value="${escaparHtml(n)}">${escaparHtml(n)}</option>`).join("");
        } catch (e) {
            console.warn("[Ficha] Erro ao listar alunos:", e);
            sel.innerHTML = `<option value="">Erro ao carregar</option>`;
            sel.disabled = true;
        }
    }

    function abrirFichaSelecionadaPainel() {
        if (!exigirProfessorAutenticado()) return;
        const turma = document.getElementById("ficha-filtro-turma")?.value || "";
        const nome = document.getElementById("ficha-select-aluno")?.value || "";
        if (!turma) { notificar("Selecione uma turma primeiro.", "aviso"); return; }
        if (!nome) { notificar("Selecione um aluno na lista.", "aviso"); return; }
        abrirFichaIndividualAluno(nome, turma);
    }

    async function abrirFichaIndividualAluno(nome, turma) {
        if (!exigirProfessorAutenticado()) return;
        if (!nome || !turma) return;

        const modal = document.getElementById("modal-ficha-aluno");
        const corpo = document.getElementById("ficha-aluno-conteudo");
        if (!modal || !corpo) return;

        modal.classList.remove("hidden");
        corpo.innerHTML = `<div class="desempenho-loading" style="color:#334155;">⏳ Compilando ficha pedagógica de ${escaparHtml(nome)}…</div>`;

        const chave = chaveAlbum(nome, turma);
        try {
            const [partidas, mapaGlobal, certs, snapMedals, snapTreinos, ofensiva, snapCorridas] = await Promise.all([
                (typeof obterHistoricoAluno === "function" ? obterHistoricoAluno(nome, turma).catch(() => []) : Promise.resolve([])),
                (typeof obterDesempenhoOperacoesGlobal === "function" ? obterDesempenhoOperacoesGlobal(nome, turma).catch(() => ({})) : Promise.resolve({})),
                (typeof obterCertificadosFirebase === "function" ? obterCertificadosFirebase(nome, turma).catch(() => ({})) : Promise.resolve({})),
                database.ref(`${CAMINHO_MEDALS}/${chave}`).once("value").catch(() => null),
                database.ref(`${CAMINHO_TREINOS_FOCADOS}/${chave}`).once("value").catch(() => null),
                (typeof obterOfensivaAluno === "function" ? obterOfensivaAluno(nome, turma).catch(() => null) : Promise.resolve(null)),
                database.ref("copa_corridas").once("value").catch(() => null)
            ]);

            // 1. Estatísticas de partidas
            const totalPartidas = partidas.length;
            const totalTreinos = Number(snapTreinos && snapTreinos.val()) || 0;
            const totalMedalhas = Object.keys((snapMedals && snapMedals.val()) || {}).length;
            const melhorPontuacao = partidas.reduce((m, p) => Math.max(m, Number(p.pontos) || 0), 0);
            const somaAcertos = partidas.reduce((s, p) => s + (Number(p.acertos) || 0), 0);
            const somaErros = partidas.reduce((s, p) => s + (Number(p.erros) || 0), 0);
            const totalQ = somaAcertos + somaErros;
            const precisaoGeral = totalQ > 0 ? Math.round((somaAcertos / totalQ) * 100) : 0;

            // 2. Domínio por tabuada (2 a 9) e operações críticas
            const minTent = (typeof MAPA_MIN_TENT_PADRAO !== "undefined") ? MAPA_MIN_TENT_PADRAO : 5;
            const fatoresMapa = (typeof FATORES_MAPA !== "undefined") ? FATORES_MAPA : [1,2,3,4,5,6,7,8,9,10];
            const tabuadasInfo = [];
            let totalDominadas = 0;

            [2, 3, 4, 5, 6, 7, 8, 9].forEach(tab => {
                let dom = 0, prat = 0;
                for (let b = 1; b <= 10; b++) {
                    const h = (typeof normalizarHistoricoOperacao === "function")
                        ? normalizarHistoricoOperacao(mapaGlobal[`${tab}x${b}`])
                        : [];
                    if (h.length > 0) prat++;
                    const dominada = (typeof dominadaParaNivel === "function")
                        ? dominadaParaNivel(h, { minTentativas: minTent, minTaxa: 0.9 })
                        : false;
                    if (dominada) dom++;
                }
                totalDominadas += dom;
                const pct = Math.round((dom / 10) * 100);
                tabuadasInfo.push({ tab, dom, prat, pct });
            });

            const opsFracas = [];
            if (typeof normalizarHistoricoOperacao === "function" && typeof statsDaOperacao === "function") {
                fatoresMapa.forEach(a => {
                    fatoresMapa.forEach(b => {
                        const h = normalizarHistoricoOperacao(mapaGlobal[`${a}x${b}`]);
                        if (h.length === 0) return;
                        const s = statsDaOperacao(h);
                        if (s.taxa < 0.75) {
                            opsFracas.push({ op: `${a}×${b}`, taxa: s.taxa, acertos: s.acertos, tentativas: s.tentativas });
                        }
                    });
                });
                opsFracas.sort((x, y) => x.taxa - y.taxa || y.tentativas - x.tentativas);
            }

            // 3. Certificados conquistados
            const certsLista = [];
            const rotMod = { "2-5": "2-5", "6-9": "6-9", "0-10": "1-10" };
            const nomesCert = { prata: "🥈 Prata", ouro: "🥇 Ouro", lendaria: "👑 Lendária" };
            for (const mod of ["2-5", "6-9", "0-10"]) {
                const pm = (certs && certs[mod]) || {};
                for (const nv of ["lendaria", "ouro", "prata"]) {
                    if (pm[nv]) certsLista.push(`${nomesCert[nv]} (${rotMod[mod]})`);
                }
            }

            // 4. Corridas / Olimpíadas (se tiver)
            const corridasDados = (snapCorridas && snapCorridas.val()) || {};
            const nomesProvas = {
                "100m": "100m", "200m": "200m", "maratona": "500m",
                "sprint_10": "Sprint 10", "meia_20": "Meia 20", "ultra_50": "Ultra 50"
            };
            const corridasAluno = [];
            Object.entries(corridasDados).forEach(([pathKey, alunosObj]) => {
                if (!alunosObj || !alunosObj[chave]) return;
                const reg = alunosObj[chave];
                const [pId, mod] = pathKey.split("__");
                const nomeProva = nomesProvas[pId] || pId;
                const metrica = reg.tipo === "distancia"
                    ? `${(Number(reg.tempoTotalMs || 0) / 1000).toFixed(2)}s`
                    : `${reg.acertos || 0} acertos`;
                corridasAluno.push(`${nomeProva} (${mod}): <strong>${metrica}</strong> · ${Math.round((reg.precisao || 0) * 100)}%`);
            });

            // 5. Parecer pedagógico automático
            const fortes = tabuadasInfo.filter(t => t.pct >= 80).map(t => t.tab);
            const reforco = tabuadasInfo.filter(t => t.prat > 0 && t.pct < 50).map(t => t.tab);
            let parecer = "";
            if (totalPartidas === 0 && totalTreinos === 0 && corridasAluno.length === 0) {
                parecer = "O aluno ainda não possui registros suficientes de prática no aplicativo para diagnóstico detalhado.";
            } else {
                const partesParecer = [];
                if (fortes.length) partesParecer.push(`demonstra ótimo domínio nas tabuadas do <strong>${fortes.join(", ")}</strong>`);
                if (reforco.length) partesParecer.push(`necessita de reforço direcionado nas tabuadas do <strong>${reforco.join(", ")}</strong>`);
                if (opsFracas.length) partesParecer.push(`com atenção especial às operações: <strong>${opsFracas.slice(0, 5).map(o => o.op).join(", ")}</strong>`);
                parecer = partesParecer.length
                    ? `No acompanhamento atual, o aluno ${partesParecer.join("; ")}.`
                    : `O aluno está em progresso regular (${totalDominadas}/80 operações principais dominadas) com ${precisaoGeral}% de precisão geral.`;
            }

            const ofensivaAtual = Number(ofensiva?.atual) || 0;
            const ofensivaRec = Number(ofensiva?.recorde) || 0;
            const dataEmissao = new Date().toLocaleDateString("pt-BR");

            let html = `
                <div class="ficha-topo">
                    <div>
                        <div class="ficha-escola">Colégio Estadual Ismael Branco · Copa da Tabuada 2026</div>
                        <div class="ficha-doc-titulo">Ficha Pedagógica Individual</div>
                        <div class="ficha-aluno-dados"><strong>Aluno(a):</strong> ${escaparHtml(nome)} &nbsp;|&nbsp; <strong>Turma:</strong> ${escaparHtml(turma)}</div>
                    </div>
                    <div class="ficha-meta-dir">
                        <div><strong>Emissão:</strong> ${dataEmissao}</div>
                        <div><strong>Ofensiva:</strong> 🔥 ${ofensivaAtual}d (Rec: ${ofensivaRec}d)</div>
                    </div>
                </div>

                <div class="ficha-kpis">
                    <div class="ficha-kpi">
                        <span class="ficha-kpi-rotulo">Partidas Oficiais</span>
                        <span class="ficha-kpi-valor">${totalPartidas}</span>
                    </div>
                    <div class="ficha-kpi">
                        <span class="ficha-kpi-rotulo">Treinos</span>
                        <span class="ficha-kpi-valor">${totalTreinos}</span>
                    </div>
                    <div class="ficha-kpi">
                        <span class="ficha-kpi-rotulo">Precisão Geral</span>
                        <span class="ficha-kpi-valor">${totalQ > 0 ? precisaoGeral + "%" : "—"}</span>
                    </div>
                    <div class="ficha-kpi">
                        <span class="ficha-kpi-rotulo">Melhor Pontuação</span>
                        <span class="ficha-kpi-valor">${melhorPontuacao > 0 ? melhorPontuacao.toLocaleString("pt-BR") : "—"}</span>
                    </div>
                </div>

                <div class="ficha-secao-titulo">🗺️ Raio-X por Tabuada (Domínio das Operações)</div>
                <div class="ficha-tabuadas-grid">
                    ${tabuadasInfo.map(t => {
                        const clsCor = t.pct >= 80 ? "ok" : (t.pct >= 50 ? "medio" : "baixo");
                        const statusTxt = t.prat === 0 ? "⬜ Não praticada"
                            : t.pct >= 80 ? "✅ Dominada"
                            : t.pct >= 50 ? "⚡ Em evolução"
                            : "⚠️ Reforço";
                        return `<div class="ficha-tab-card">
                            <div class="ficha-tab-l1"><span>Tabuada do ${t.tab}</span><span>${t.pct}%</span></div>
                            <div class="ficha-tab-barra"><div class="ficha-tab-fill ${clsCor}" style="width:${t.pct}%"></div></div>
                            <div class="ficha-tab-status">${statusTxt} (${t.dom}/10)</div>
                        </div>`;
                    }).join("")}
                </div>

                <div class="ficha-colunas">
                    <div class="ficha-box">
                        <strong style="display:block; margin-bottom:6px; color:#0f172a;">🔴 Operações Críticas para Reforço</strong>
                        ${opsFracas.length
                            ? opsFracas.slice(0, 6).map(o => `<div>• <strong>${o.op}</strong> — ${Math.round(o.taxa * 100)}% de acerto (${o.acertos}/${o.tentativas})</div>`).join("")
                            : `<div>✨ Nenhuma operação crítica abaixo de 75% detectada.</div>`
                        }
                    </div>
                    <div class="ficha-box">
                        <strong style="display:block; margin-bottom:6px; color:#0f172a;">🏅 Conquistas & Olimpíadas</strong>
                        <div>• Medalhas no Álbum: <strong>${totalMedalhas}</strong></div>
                        <div>• Certificados: <strong>${certsLista.length ? certsLista.join(", ") : "Nenhum ainda"}</strong></div>
                        ${corridasAluno.length ? `<div style="margin-top:4px;">• Corridas: ${corridasAluno.slice(0, 3).join(" | ")}</div>` : ""}
                    </div>
                </div>

                <div class="ficha-parecer">
                    <strong>💡 Síntese Pedagógica:</strong> ${parecer}
                </div>

                <div class="ficha-assinaturas">
                    <div class="ficha-ass-linha">Prof. Henrique Angelo da Silva · Matemática</div>
                    <div class="ficha-ass-linha">Ciente do Responsável</div>
                </div>
            `;

            corpo.innerHTML = html;
        } catch (e) {
            console.warn("[Ficha] Falha ao gerar ficha:", e);
            corpo.innerHTML = `<div class="desempenho-empty-msg" style="color:#b91c1c;">Erro ao gerar ficha do aluno.</div>`;
        }
    }

    function fecharFichaIndividualAluno(e) {
        if (e && e.target && e.target.closest(".modal-card")) return;
        document.body.classList.remove("imprimindo-ficha");
        document.getElementById("modal-ficha-aluno")?.classList.add("hidden");
    }

    function imprimirFichaAluno() {
        document.body.classList.add("imprimindo-ficha");
        const limpar = () => { document.body.classList.remove("imprimindo-ficha"); };
        window.addEventListener("afterprint", limpar, { once: true });
        setTimeout(() => { window.print(); }, 60);
    }

    async function excluirAlunoPainel(nome, turma) {
        if (!exigirProfessorAutenticado()) return;
        if (!confirm(`⚠️ EXCLUIR ALUNO\n\nTem certeza que deseja apagar TODOS os dados de ${nome} (Turma ${turma})?\n\nIsso apagará partidas, medalhas, mapas e vínculos.`)) return;

        try {
            const chave = chaveAlbum(nome, turma);
            const updates = {};
            
            updates[`${CAMINHO_VINCULOS}/${chave}`] = null;
            updates[`${CAMINHO_MEDALS}/${chave}`] = null;
            updates[`${CAMINHO_MAPA_TABUADAS}/${chave}`] = null;
            updates[`${CAMINHO_RANKING_RESUMO}/best/2-5/${chave}`] = null;
            updates[`${CAMINHO_RANKING_RESUMO}/best/6-9/${chave}`] = null;
            updates[`${CAMINHO_RANKING_RESUMO}/best/0-10/${chave}`] = null;
            updates[`${CAMINHO_RANKING_RESUMO}/best_turma/${turma}/2-5/${chave}`] = null;
            updates[`${CAMINHO_RANKING_RESUMO}/best_turma/${turma}/6-9/${chave}`] = null;
            updates[`${CAMINHO_RANKING_RESUMO}/best_turma/${turma}/0-10/${chave}`] = null;
            updates[`${CAMINHO_RANKING_RESUMO}/media/2-5/${chave}`] = null;
            updates[`${CAMINHO_RANKING_RESUMO}/media/6-9/${chave}`] = null;
            updates[`${CAMINHO_RANKING_RESUMO}/media/0-10/${chave}`] = null;
            updates[`${CAMINHO_HALL_RESUMO}/${chave}`] = null;
            updates[`${CAMINHO_PARTIDAS_POR_ALUNO}/${chave}`] = null;

            await database.ref().update(updates);
            notificar(`Aluno ${nome} excluído com sucesso.`, "sucesso");
            abrirGerenciarAlunos();
        } catch (e) {
            console.warn(e);
            notificar("Erro ao excluir aluno.", "erro");
        }
    }

    async function exportarCSV() {
        if (!exigirProfessorAutenticado()) return;
        notificar("⏳ Gerando CSV... aguarde", "info", 3000);
        
        try {
            const [snapBest, snapPartidas] = await Promise.all([
                database.ref(`${CAMINHO_RANKING_RESUMO}/best`).once("value"),
                database.ref(CAMINHO_PARTIDAS).once("value")
            ]);
            
            const dadosBest = snapBest.val() || {};
            const partidas = Object.values(snapPartidas.val() || {});
            
            let csv = "\ufeffTIPO,NOME,TURMA,MODALIDADE,PONTOS,ACERTOS,TEMPO_MEDIO,DATA\n";
            
            for (const mod of ["2-5", "6-9", "0-10"]) {
                const alunosMod = dadosBest[mod] || {};
                Object.values(alunosMod).forEach(r => {
                    csv += `RECORDE,"${r.nome}","${r.turma}","${mod}",${r.pontos},${r.acertos},${r.tempoMedio},"${r.data || ''}"\n`;
                });
            }

            partidas.sort((a,b) => new Date(b.data || 0) - new Date(a.data || 0));
            partidas.forEach(p => {
                csv += `PARTIDA,"${p.nome}","${p.turma}","${p.modalidade}",${p.pontos},${p.acertos},${p.tempoMedio},"${p.data || ''}"\n`;
            });

            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `copa_exportacao_${new Date().toISOString().slice(0,10)}.csv`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 3000);
            
            notificar("✅ CSV exportado com sucesso!", "sucesso");
        } catch(e) {
            console.warn(e);
            notificar("Erro ao exportar CSV.", "erro");
        }
    }
    // ▲▲▲ FIM [17.07]

    // ▼▼▼ [17.08] Modais auxiliares — Guia de Treino ─────────────────
    function abrirGuiaTreino() {
        const m = document.getElementById("modal-guia-treino");
        if (!m) return;
        m.classList.remove("hidden");
        setTimeout(() => { document.querySelector("#modal-guia-treino .guia-treino-close")?.focus(); }, 80);
    }
    function fecharGuiaTreino(e) {
        if (e && e.target && e.target.closest(".guia-treino-modal")) return;
        document.getElementById("modal-guia-treino")?.classList.add("hidden");
    }
    // ▲▲▲ FIM [17.08]

    // ▼▼▼ [17.09] Modais auxiliares — Como funciona ──────────────────
    function abrirComoFunciona() {
        const m = document.getElementById("modal-como-funciona");
        if (!m) return;
        m.classList.remove("hidden");
        setTimeout(() => { document.querySelector("#modal-como-funciona .modal-close")?.focus(); }, 80);
    }
    function fecharComoFunciona(e) {
        if (e && e.target && e.target.closest(".info-modal-card")) return;
        document.getElementById("modal-como-funciona")?.classList.add("hidden");
    }
    // ▲▲▲ FIM [17.09]

    // ▼▼▼ [17.10] Modais auxiliares — Changelog ──────────────────────
    function abrirChangelog() { 
        document.getElementById("modal-changelog")?.classList.remove("hidden"); 
    }
    function fecharChangelog(e) {
        if (e && e.target && e.target.closest(".modal-card")) return;
        document.getElementById("modal-changelog")?.classList.add("hidden");
    }
    // ▲▲▲ FIM [17.10]

    // ▼▼▼ [17.11] Painel — Heatmap de Turma ──────────────────────────
    const HEATMAP_TABUADAS = [2, 3, 4, 5, 6, 7, 8, 9, 10];

    let heatmapEstado = {
        turma: null,
        dados: {},
        tabuadaAtiva: 7,
        mostrarSemDados: false,
        carregando: false
    };

    async function renderizarHeatmapTurma() {
        const sel = document.getElementById("heatmap-filtro-turma");
        const container = document.getElementById("heatmap-conteudo");
        if (!sel || !container) return;

        const turma = sel.value;
        if (!turma) {
            container.innerHTML = `<div class="heatmap-vazio">🎯 Selecione uma turma acima para ver o mapa da turma.</div>`;
            heatmapEstado.turma = null;
            heatmapEstado.dados = {};
            renderizarSugestoesIntervencao();
            return;
        }

        if (heatmapEstado.carregando) return;
        heatmapEstado.carregando = true;
        heatmapEstado.turma = turma;
        container.innerHTML = `<div class="heatmap-loading">⏳ Carregando dados da turma ${escaparHtml(turma)}…</div>`;

        try {
            const dados = await carregarDadosHeatmap(turma);
            heatmapEstado.dados = dados;
            heatmapEstado.carregando = false;
            renderizarHeatmapCompleto();
            renderizarSugestoesIntervencao();
        } catch(e) {
            console.warn("[Heatmap] Falha ao carregar:", e);
            heatmapEstado.carregando = false;
            container.innerHTML = `<div class="heatmap-vazio">Não foi possível carregar os dados da turma agora.</div>`;
        }
    }

    async function carregarDadosHeatmap(turma) {
        const alunos = await obterRankingPorPontos("0-10", turma).catch(() => []);
        if (!alunos.length) return {};

        const promessas = alunos.map(async (aluno) => {
            try {
                const chave = chaveAlunoCopa(aluno.nome, aluno.turma);
                const snap = await database.ref(`${CAMINHO_MAPA_TABUADAS}/${chave}`).once("value");
                const dadosMods = snap.val() || {};

                const combinado = {};
                for (const m of Object.keys(MODALIDADES)) {
                    const dadosMod = dadosMods[m] || {};
                    Object.entries(dadosMod).forEach(([k, d]) => {
                        const h = normalizarHistoricoOperacao(d);
                        if (!combinado[k]) combinado[k] = { historico: [] };
                        combinado[k].historico = combinado[k].historico.concat(h);
                        if (combinado[k].historico.length > MAPA_JANELA_MAX) {
                            combinado[k].historico = combinado[k].historico.slice(-MAPA_JANELA_MAX);
                        }
                    });
                }

                const operacoes = {};
                FATORES_MAPA.forEach(a => FATORES_MAPA.forEach(b => {
                    const k = `${a}x${b}`;
                    const h = normalizarHistoricoOperacao(combinado[k]);
                    operacoes[k] = estadoDaOperacao(h);
                }));

                return { chave, nome: aluno.nome, turma: aluno.turma, operacoes };
            } catch(e) {
                console.warn("[Heatmap] Falha ao ler mapa de", aluno.nome, e);
                return null;
            }
        });

        const resultados = await Promise.all(promessas);
        const dadosPorChave = {};
        resultados.forEach(r => { if (r) dadosPorChave[r.chave] = r; });
        return dadosPorChave;
    }

    function renderizarHeatmapCompleto() {
        const container = document.getElementById("heatmap-conteudo");
        if (!container) return;

        const alunos = Object.values(heatmapEstado.dados);
        if (alunos.length === 0) {
            container.innerHTML = `<div class="heatmap-vazio">Nenhum aluno desta turma jogou ainda.<br>Quando algum aluno da turma jogar, ele aparecerá aqui.</div>`;
            return;
        }

        let html = `<div class="heatmap-wrap">`;
        html += renderizarPanoramaHeatmap();
        html += renderizarTabsHeatmap();
        html += renderizarGridHeatmap();
        html += `
            <div class="heatmap-legenda">
                <span class="item"><span class="amostra" style="background:#22c55e;"></span> Dominada</span>
                <span class="item"><span class="amostra" style="background:#e2e8f0;border:1px dashed #0ea5e9;"></span> A confirmar</span>
                <span class="item"><span class="amostra" style="background:#38bdf8;"></span> Quase lá</span>
                <span class="item"><span class="amostra" style="background:#facc15;"></span> Em treino</span>
                <span class="item"><span class="amostra" style="background:#ef4444;"></span> Preciso reforçar</span>
                <span class="item"><span class="amostra" style="background:#334155;"></span> Sem dados</span>
            </div>
        `;
        html += `</div>`;
        container.innerHTML = html;
    }

    function renderizarPanoramaHeatmap() {
        const alunos = Object.values(heatmapEstado.dados);
        if (alunos.length === 0) return "";

        const stats = {};
        FATORES_MAPA.forEach(a => FATORES_MAPA.forEach(b => {
            stats[`${a}x${b}`] = { verde: 0, parcial: 0, azul: 0, amarelo: 0, vermelho: 0, cinza: 0, total: 0 };
        }));

        alunos.forEach(al => {
            FATORES_MAPA.forEach(a => FATORES_MAPA.forEach(b => {
                const k = `${a}x${b}`;
                const cor = al.operacoes[k] || "cinza";
                const chave = cor === "cinza-parcial" ? "parcial" : cor;
                stats[k][chave] = (stats[k][chave] || 0) + 1;
                stats[k].total++;
            }));
        });

        function classificar(s) {
            if (s.total === 0) return "vazio";
            if (s.vermelho === 0) return "todos-ok";
            if (s.vermelho === 1) return "quase";
            return "critico";
        }

        let html = `<div class="heatmap-panorama">
            <div class="heatmap-panorama-titulo">🔥 Panorama da Turma · ${alunos.length} ${alunos.length === 1 ? "aluno" : "alunos"}</div>
            <div class="heatmap-panorama-grid">
                <div class="heatmap-panorama-cabecalho"></div>`;
        for (let b = 1; b <= 10; b++) html += `<div class="heatmap-panorama-cabecalho">${b}</div>`;
        html += `</div>`;

        html += `<div class="heatmap-panorama-grid">`;
        FATORES_MAPA.forEach(a => {
            html += `<div class="heatmap-panorama-cabecalho">${a}</div>`;
            for (let b = 1; b <= 10; b++) {
                const k = `${a}x${b}`;
                const s = stats[k];
                const cls = classificar(s);
                const ruins = s.vermelho;
                const titulo = `${a}×${b} · ${ruins} ${ruins === 1 ? "aluno travado" : "alunos travados"}`;
                html += `<button type="button" class="heatmap-panorama-celula ${cls}" onclick="abrirHeatmapOperacao(${a}, ${b})" title="${titulo}" aria-label="${titulo}">${a*b}</button>`;
            }
            html += `</div><div class="heatmap-panorama-grid">`;
        });
        html = html.replace(/<div class="heatmap-panorama-grid">$/, "");
        html += `</div>`;

        return html;
    }

    function renderizarTabsHeatmap() {
        let html = `<div class="heatmap-tabs" role="tablist" aria-label="Tabuada do heatmap">`;
        HEATMAP_TABUADAS.forEach(tab => {
            const ativa = heatmapEstado.tabuadaAtiva === tab;
            html += `<button type="button" role="tab" aria-selected="${ativa}" class="heatmap-tab ${ativa ? "ativa" : ""}" onclick="mudarTabuadaHeatmap(${tab})">${tab}</button>`;
        });
        html += `</div>`;
        return html;
    }

    function renderizarGridHeatmap() {
        const alunos = Object.values(heatmapEstado.dados);
        const tab = heatmapEstado.tabuadaAtiva;
        const nomeAluno = obterNomeSalvoAluno();
        const turmaAluno = obterTurmaSalvaAluno();

        const comDados = alunos.filter(al => Object.values(al.operacoes || {}).some(c => c && c !== "cinza"));
        const semDados = alunos.filter(al => !comDados.includes(al));
        const lista = heatmapEstado.mostrarSemDados ? [...comDados, ...semDados] : comDados;

        if (lista.length === 0) {
            return `<div class="heatmap-vazio">Nenhum aluno com dados nesta turma.</div>`;
        }

        lista.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

        let html = `<div class="heatmap-grid-wrap"><table class="heatmap-tabela">
            <thead><tr><th class="aluno-col">Aluno</th>`;
        for (let b = 1; b <= 10; b++) html += `<th>×${b}</th>`;
        html += `</tr></thead><tbody>`;

        lista.forEach(al => {
            const ehVoce = nomeAluno && turmaAluno
                && normalizarNome(al.nome) === normalizarNome(nomeAluno)
                && al.turma === turmaAluno;
            const semDados = !comDados.includes(al);
            const classesLinha = [ehVoce ? "voce-linha" : "", semDados ? "sem-dados-linha" : ""].filter(Boolean).join(" ");

            const nomeEscapado = escaparHtml(al.nome).replace(/'/g, "\\'");
            html += `<tr class="${classesLinha}">
                <td class="aluno-col" onclick="abrirPerfilAlunoHeatmap('${nomeEscapado}','${al.turma}')" title="Clique para ver o perfil completo deste aluno">
                    ${escaparHtml(al.nome)}${ehVoce ? ' <span style="color:var(--neon-green);">← Você</span>' : ''}${semDados ? ' <span style="font-size:10px;opacity:.7;">(sem dados)</span>' : ''}
                </td>`;

            for (let b = 1; b <= 10; b++) {
                const k = `${tab}x${b}`;
                const cor = al.operacoes[k] || "cinza";
                const exibir = semDados ? "—" : `${tab}×${b}`;
                html += `<td class="heatmap-celula ${cor}" title="${tab}×${b}">${exibir}</td>`;
            }
            html += `</tr>`;
        });

        html += `</tbody></table></div>`;
        return html;
    }

    function mudarTabuadaHeatmap(tab) {
        if (!HEATMAP_TABUADAS.includes(tab)) return;
        heatmapEstado.tabuadaAtiva = tab;
        renderizarHeatmapCompleto();
    }

    function abrirHeatmapOperacao(a, b) {
        if (HEATMAP_TABUADAS.includes(a)) {
            heatmapEstado.tabuadaAtiva = a;
            renderizarHeatmapCompleto();
            requestAnimationFrame(() => {
                const wrap = document.querySelector("#heatmap-conteudo .heatmap-grid-wrap");
                if (wrap) wrap.scrollIntoView({ behavior: "smooth", block: "nearest" });
            });
        }
    }

    function alternarMostrarSemDados() {
        const cb = document.getElementById("heatmap-mostrar-sem-dados");
        if (!cb) return;
        heatmapEstado.mostrarSemDados = !!cb.checked;
        renderizarHeatmapCompleto();
    }

    function abrirPerfilAlunoHeatmap(nome, turma) {
        mostrarTela("tela-perfil");
        const inNome = document.getElementById("perfil-nome");
        const selTurma = document.getElementById("perfil-turma");
        if (inNome) inNome.value = nome;
        if (selTurma) selTurma.value = turma;
        if (typeof carregarPerfil === "function") carregarPerfil();
    }

    async function renderizarRankingMapaPercentual() {
        const sel = document.getElementById("ranking-mapa-filtro-turma");
        const container = document.getElementById("ranking-mapa-conteudo");
        if (!sel || !container) return;

        const turma = sel.value;
        if (!turma) {
            container.innerHTML = `<div class="heatmap-vazio">🎯 Selecione uma turma acima para ver o ranking.</div>`;
            return;
        }

        container.innerHTML = `<div class="heatmap-loading">⏳ Calculando percentuais…</div>`;

        try {
            let dados = {};
            if (heatmapEstado.turma === turma && Object.keys(heatmapEstado.dados).length > 0) {
                dados = heatmapEstado.dados;
            } else {
                dados = await carregarDadosHeatmap(turma);
            }

            const alunos = Object.values(dados);
            if (alunos.length === 0) {
                container.innerHTML = `<div class="heatmap-vazio">Nenhum aluno com dados nesta turma.</div>`;
                return;
            }

            const lista = alunos.map(al => {
                let dominadas = 0;
                Object.values(al.operacoes || {}).forEach(cor => {
                    if (cor === "verde") dominadas++;
                });
                return { nome: al.nome, dominadas, pct: Math.round((dominadas / 100) * 100) };
            });

            lista.sort((a, b) => b.dominadas - a.dominadas || a.nome.localeCompare(b.nome));

            let html = `<div style="display: flex; flex-direction: column; gap: 6px;">`;
            
            lista.forEach((item, i) => {
                const pos = i + 1;
                const medal = pos === 1 ? "🥇" : pos === 2 ? "🥈" : pos === 3 ? "🥉" : `${pos}º`;
                const corBarra = item.pct >= 90 ? "#10b981" : item.pct >= 50 ? "#fbbf24" : "#ef4444";
                
                html += `<div style="display: grid; grid-template-columns: 35px 1fr 80px 50px; align-items: center; gap: 10px; padding: 10px 12px; background: rgba(10,22,40,0.6); border-radius: 8px; border: 1px solid rgba(56,189,248,0.15);">
                    <span style="font-size: 14px; font-weight: 900; color: var(--text-secondary); text-align: center;">${medal}</span>
                    <span style="font-size: 13.5px; font-weight: 700; color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escaparHtml(item.nome)}</span>
                    <div style="width: 100%; height: 8px; background: rgba(0,0,0,0.4); border-radius: 4px; overflow: hidden;">
                        <div style="height: 100%; width: ${item.pct}%; background: ${corBarra}; border-radius: 4px;"></div>
                    </div>
                    <span style="font-size: 15px; font-weight: 900; color: ${corBarra}; text-align: right;">${item.pct}%</span>
                </div>`;
            });
            
            html += `</div>`;
            container.innerHTML = html;

        } catch(e) {
            console.warn("[Painel] Falha ao renderizar ranking do mapa:", e);
            container.innerHTML = `<div class="heatmap-vazio">Não foi possível carregar os dados agora.</div>`;
        }
    }
    // ▲▲▲ FIM [17.11]

    // ▼▼▼ [17.12] Painel — Sugestões de Intervenção ────────────────────
    function renderizarSugestoesIntervencao() {
        const container = document.getElementById("sugestoes-painel-conteudo");
        if (!container) return;

        if (!heatmapEstado.turma || !heatmapEstado.dados || Object.keys(heatmapEstado.dados).length === 0) {
            container.innerHTML = `<div class="sugestoes-vazio">🎯 Selecione uma turma no bloco <strong>Mapa da Turma</strong> acima para ver as sugestões.</div>`;
            return;
        }

        const alunos = Object.values(heatmapEstado.dados);
        const sugestoes = analisarSugestoes(alunos);

        if (sugestoes.length === 0) {
            container.innerHTML = `<div class="sugestoes-vazio">✅ Nenhuma sugestão no momento — a turma está em bom ritmo.</div>`;
            return;
        }

        let html = `<div class="sugestoes-lista">`;
        sugestoes.forEach(s => { html += renderizarCardSugestao(s); });
        html += `</div>`;
        container.innerHTML = html;
    }

    function analisarSugestoes(alunos) {
        const sugestoes = [];
        const nomeCurto = (n) => escaparHtml(String(n).split(" ")[0]);

        const travados = alunos.filter(al => {
            const vermelhas = Object.values(al.operacoes || {}).filter(c => c === "vermelho").length;
            return vermelhas >= 3;
        });
        if (travados.length > 0) {
            const lista = travados.slice(0, 3).map(a => nomeCurto(a.nome)).join(", ");
            const extra = travados.length > 3 ? ` e mais ${travados.length - 3}` : "";
            sugestoes.push({
                tipo: "critica",
                icone: "🚨",
                titulo: `${travados.length} ${travados.length === 1 ? "aluno precisa" : "alunos precisam"} de atenção`,
                descricao: `<strong>${lista}</strong>${extra} ${travados.length === 1 ? "tem" : "têm"} 3 ou mais operações em vermelho. Sugira treino focado.`,
                acao: null
            });
        }

        const statsOp = {};
        FATORES_MAPA.forEach(a => FATORES_MAPA.forEach(b => { statsOp[`${a}x${b}`] = 0; }));
        alunos.forEach(al => {
            Object.entries(al.operacoes || {}).forEach(([k, cor]) => {
                if (cor === "vermelho" && statsOp[k] !== undefined) statsOp[k]++;
            });
        });
        const opsCriticas = Object.entries(statsOp)
            .filter(([k, n]) => n >= 4)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);
        if (opsCriticas.length > 0) {
            const lista = opsCriticas.map(([k, n]) => `${k} (${n})`).join(" · ");
            sugestoes.push({
                tipo: "critica",
                icone: "🎯",
                titulo: `${opsCriticas.length} ${opsCriticas.length === 1 ? "operação crítica" : "operações críticas"} na turma`,
                descricao: `Mais de 4 alunos travados em: <strong>${lista}</strong>. Vale revisar em sala.`,
                acao: null
            });
        }

        const statsTab = {};
        HEATMAP_TABUADAS.forEach(t => { statsTab[t] = { total: 0, vermelhas: 0 }; });
        alunos.forEach(al => {
            HEATMAP_TABUADAS.forEach(t => {
                for (let b = 1; b <= 10; b++) {
                    const cor = (al.operacoes || {})[`${t}x${b}`] || "cinza";
                    statsTab[t].total++;
                    if (cor === "vermelho") statsTab[t].vermelhas++;
                }
            });
        });
        const tabuadaPior = Object.entries(statsTab)
            .map(([t, s]) => ({ t: Number(t), pct: s.total ? (s.vermelhas / s.total) * 100 : 0 }))
            .filter(x => x.pct >= 15)
            .sort((a, b) => b.pct - a.pct)[0];
        if (tabuadaPior) {
            sugestoes.push({
                tipo: "atencao",
                icone: "📚",
                titulo: `Tabuada do ${tabuadaPior.t} está fraca`,
                descricao: `<strong>${tabuadaPior.pct.toFixed(0)}%</strong> das operações avaliadas dessa tabuada estão em vermelho. Sugira treino focado nela.`,
                acao: { label: "📊 Ver no mapa", onclick: `mudarTabuadaHeatmap(${tabuadaPior.t})` }
            });
        }

        const prontos = alunos.filter(al => {
            const ops = Object.values(al.operacoes || {});
            if (!ops.length) return false;
            return ops.every(c => c === "verde");
        });
        if (prontos.length > 0) {
            const lista = prontos.slice(0, 3).map(a => nomeCurto(a.nome)).join(", ");
            const extra = prontos.length > 3 ? ` e mais ${prontos.length - 3}` : "";
            sugestoes.push({
                tipo: "oportunidade",
                icone: "🏆",
                titulo: `${prontos.length} ${prontos.length === 1 ? "aluno domina" : "alunos dominam"} 100% do mapa`,
                descricao: `<strong>${lista}</strong>${extra} ${prontos.length === 1 ? "está pronto" : "estão prontos"} para a Final. Parabenize!`,
                acao: null
            });
        }

        const emEvolucao = alunos.filter(al => {
            const verdes = Object.values(al.operacoes || {}).filter(c => c === "verde").length;
            return verdes >= 50 && verdes < 100;
        });
        if (emEvolucao.length >= 3) {
            sugestoes.push({
                tipo: "info",
                icone: "🚀",
                titulo: `${emEvolucao.length} alunos em boa evolução`,
                descricao: `Já dominam metade do mapa. Continuem o ritmo — a Final está próxima!`,
                acao: null
            });
        }

        const stats = { verde: 0, parcial: 0, azul: 0, amarelo: 0, vermelho: 0, cinza: 0, total: 0 };
        alunos.forEach(al => {
            Object.values(al.operacoes || {}).forEach(cor => {
                const chave = cor === "cinza-parcial" ? "parcial" : cor;
                stats[chave] = (stats[chave] || 0) + 1;
                stats.total++;
            });
        });
        if (stats.total > 0) {
            const pctVerde = Math.round((stats.verde / stats.total) * 100);
            sugestoes.push({
                tipo: "info",
                icone: "📊",
                titulo: `Turma está com ${pctVerde}% do mapa dominado`,
                descricao: `${stats.verde} de ${stats.total} operações-avaliadas estão verdes. ${stats.vermelho} ainda em vermelho.`,
                acao: null
            });
        }

        const ordem = { critica: 0, atencao: 1, oportunidade: 2, info: 3 };
        sugestoes.sort((a, b) => (ordem[a.tipo] || 9) - (ordem[b.tipo] || 9));

        return sugestoes;
    }

    function renderizarCardSugestao(s) {
        const acaoHtml = s.acao
            ? `<button type="button" class="sugestao-acao" onclick="${s.acao.onclick}">${escaparHtml(s.acao.label)}</button>`
            : "";
        return `<div class="sugestao-card tipo-${s.tipo}">
            <div class="sugestao-topo">
                <span class="sugestao-icone" aria-hidden="true">${s.icone}</span>
                <div style="flex:1;min-width:0;">
                    <h5 class="sugestao-titulo">${escaparHtml(s.titulo)}</h5>
                    <p class="sugestao-descricao">${s.descricao}</p>
                </div>
            </div>
            ${acaoHtml}
        </div>`;
    }
    // ▲▲▲ FIM [17.12]

    // ▼▼▼ [17.13] Painel — Publicação de versão ───────────────────────
    const CAMINHO_ULTIMA_VERSAO_PAINEL = "config/ultimaVersao";
    const CAMINHO_VERSAO_META_PAINEL = "config/ultimaVersaoMeta";

    async function renderizarPainelVersao() {
        const container = document.getElementById("painel-versao-conteudo");
        if (!container) return;
        container.innerHTML = `<div class="desempenho-loading">⏳ Carregando…</div>`;

        try {
            const snap = await database.ref(CAMINHO_ULTIMA_VERSAO_PAINEL).once("value");
            const publicadaRaw = snap.val();
            const publicada = normalizarVersao(publicadaRaw);

            let metaVal = null;
            try {
                const meta = await database.ref(CAMINHO_VERSAO_META_PAINEL).once("value");
                metaVal = meta.val();
            } catch(e) { metaVal = null; }

            const versaoLocal = normalizarVersao(APP_VERSION);
            const fmtData = (ts) => ts ? new Date(ts).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—";

            let linhaPublicada;
            if (publicada) {
                linhaPublicada = `<span style="color: var(--neon-cyan); font-weight: 800;">${escaparHtml(publicada)}</span>`;
            } else {
                linhaPublicada = `<span style="color: var(--text-muted); font-style: italic;">— (não publicada)</span>`;
            }

            let avisoStatus = "";
            if (publicada) {
                const cmp = compararVersoes(publicada, versaoLocal);
                if (cmp < 0) {
                    avisoStatus = `<div style="font-size:11.5px;color:#fde68a;padding-top:8px;border-top:1px dashed rgba(148,163,184,.2);margin-top:10px;line-height:1.5;">⚠️ Existe uma versão mais nova rodando (v${escaparHtml(versaoLocal)}). Publique quando quiser avisar os alunos.</div>`;
                } else if (cmp === 0) {
                    avisoStatus = `<div style="font-size:11.5px;color:#86efac;padding-top:8px;border-top:1px dashed rgba(148,163,184,.2);margin-top:10px;line-height:1.5;">✓ Tudo em dia — a versão publicada é igual à que você está rodando.</div>`;
                } else {
                    avisoStatus = `<div style="font-size:11.5px;color:#93c5fd;padding-top:8px;border-top:1px dashed rgba(148,163,184,.2);margin-top:10px;line-height:1.5;">ℹ️ A versão publicada é mais nova que a sua. Verifique se o deploy do HTML foi feito corretamente.</div>`;
                }
            }

            const dataTxt = (metaVal && metaVal.publicadaEm) ? fmtData(metaVal.publicadaEm) : "—";

            container.innerHTML = `
                <div class="painel-etapa-linha">
                    <span class="painel-etapa-rotulo">📱 Rodando agora (neste navegador)</span>
                    <span class="painel-etapa-valor" style="font-weight:800;color:var(--neon-gold);">v${escaparHtml(versaoLocal)}</span>
                </div>
                <div class="painel-etapa-linha">
                    <span class="painel-etapa-rotulo">☁️ Publicada no Firebase</span>
                    <span class="painel-etapa-valor">${linhaPublicada}</span>
                </div>
                <div class="painel-etapa-linha">
                    <span class="painel-etapa-rotulo">📅 Última publicação</span>
                    <span class="painel-etapa-valor">${dataTxt}</span>
                </div>
                ${avisoStatus}
                <div class="painel-etapa-acoes" style="margin-top:14px;">
                    <button onclick="publicarVersaoAtual()" class="botao-verde">📤 Publicar minha versão atual (v${escaparHtml(versaoLocal)})</button>
                    <button onclick="digitarOutraVersaoParaPublicar()" class="botao-secundario">✏️ Digitar outra versão</button>
                    ${publicada ? `<button onclick="desativarVerificacaoVersao()" class="botao-forcar">🗑️ Desativar verificação</button>` : ""}
                </div>
            `;
        } catch(e) {
            console.warn("[Painel Versão] Falha ao carregar:", e);
            container.innerHTML = `<div class="desempenho-empty-msg">Não foi possível carregar o estado da versão agora. Verifique a conexão.</div>`;
        }
    }

    async function publicarVersaoAtual() {
        if (!exigirProfessorAutenticado()) return;

        const versaoLocal = normalizarVersao(APP_VERSION);

        let publicada = "";
        try {
            const snap = await database.ref(CAMINHO_ULTIMA_VERSAO_PAINEL).once("value");
            publicada = normalizarVersao(snap.val());
        } catch(e) {
            notificar("❌ Não foi possível ler o estado atual. Verifique a conexão.", "erro", 5000);
            return;
        }

        if (publicada === versaoLocal) {
            const ok = confirm(
                `📤 Reforçar a publicação da versão v${versaoLocal}?\n\n` +
                `A versão já está publicada com esse mesmo número.\n` +
                `Isso apenas atualiza a data de publicação.`
            );
            if (!ok) return;

        } else if (publicada && compararVersoes(publicada, versaoLocal) > 0) {
            const ok = confirm(
                `⚠️ ATENÇÃO — Publicar uma versão MAIS ANTIGA\n\n` +
                `Versão publicada agora: v${publicada}\n` +
                `Versão que você vai publicar: v${versaoLocal}\n\n` +
                `Os alunos serão convidados a "atualizar" para uma versão antiga.\n\n` +
                `Tem certeza que quer continuar?`
            );
            if (!ok) return;

        } else {
            const ok = confirm(
                `📤 Publicar a versão v${versaoLocal} como oficial?\n\n` +
                `Os alunos que estiverem em versões anteriores vão ver o badge âmbar no cabeçalho e serão convidados a recarregar.\n\n` +
                `Confirme que o HTML novo já está no ar.`
            );
            if (!ok) return;
        }

        try {
            await database.ref(CAMINHO_ULTIMA_VERSAO_PAINEL).set(versaoLocal);
            await database.ref(CAMINHO_VERSAO_META_PAINEL).set({ publicadaEm: Date.now() });
            notificar(`✅ Versão v${versaoLocal} publicada com sucesso!`, "sucesso", 4000);
            await renderizarPainelVersao();
            try { verificarVersaoPublicada(); } catch(e) {}
            try { somNovoRecorde(); } catch(e) {}
        } catch(e) {
            console.warn("[Painel Versão] Falha ao publicar:", e);
            notificar("❌ Não foi possível publicar. Verifique a conexão.", "erro", 5000);
        }
    }

    async function digitarOutraVersaoParaPublicar() {
        if (!exigirProfessorAutenticado()) return;

        let atualPublicada = "";
        try {
            const snap = await database.ref(CAMINHO_ULTIMA_VERSAO_PAINEL).once("value");
            atualPublicada = normalizarVersao(snap.val());
        } catch(e) { atualPublicada = ""; }

        const sugestao = atualPublicada || normalizarVersao(APP_VERSION);
        const resposta = prompt("✏️ Digite a versão a publicar (ex.: 10.5.1):", sugestao);
        if (resposta === null) return;

        const versaoNova = normalizarVersao(resposta);
        if (!versaoNova) {
            notificar("Versão inválida. Use um formato como 10.5.1.", "aviso", 5000);
            return;
        }

        if (!/^\d+(\.\d+){1,3}$/.test(versaoNova)) {
            const ok = confirm(
                `⚠️ A versão "${versaoNova}" tem formato incomum.\n\n` +
                `O padrão recomendado é algo como "10.5.0".\n\n` +
                `Publicar mesmo assim?`
            );
            if (!ok) return;
        }

        if (atualPublicada && compararVersoes(versaoNova, atualPublicada) < 0) {
            const ok = confirm(
                `⚠️ ATENÇÃO — Publicar uma versão MAIS ANTIGA\n\n` +
                `Versão publicada agora: v${atualPublicada}\n` +
                `Versão que você vai publicar: v${versaoNova}\n\n` +
                `Tem certeza?`
            );
            if (!ok) return;
        }

        try {
            await database.ref(CAMINHO_ULTIMA_VERSAO_PAINEL).set(versaoNova);
            await database.ref(CAMINHO_VERSAO_META_PAINEL).set({ publicadaEm: Date.now() });
            notificar(`✅ Versão v${versaoNova} publicada!`, "sucesso", 4000);
            await renderizarPainelVersao();
            try { verificarVersaoPublicada(); } catch(e) {}
        } catch(e) {
            console.warn("[Painel Versão] Falha ao publicar:", e);
            notificar("❌ Não foi possível publicar. Verifique a conexão.", "erro", 5000);
        }
    }

    async function desativarVerificacaoVersao() {
        if (!exigirProfessorAutenticado()) return;

        const ok = confirm(
            `🗑️ Desativar a verificação de versão?\n\n` +
            `• Os alunos deixarão de ver o aviso de "nova versão disponível".\n` +
            `• Nada quebra — o app continua funcionando normalmente.\n` +
            `• Você pode reativar publicando uma versão de novo.\n\n` +
            `Confirmar?`
        );
        if (!ok) return;

        try {
            await database.ref(CAMINHO_ULTIMA_VERSAO_PAINEL).remove();
            try { await database.ref(CAMINHO_VERSAO_META_PAINEL).remove(); } catch(e) {}
            notificar("Verificação de versão desativada.", "info", 4000);
            await renderizarPainelVersao();
            try { verificarVersaoPublicada(); } catch(e) {}
        } catch(e) {
            console.warn("[Painel Versão] Falha ao desativar:", e);
            notificar("❌ Não foi possível desativar. Verifique a conexão.", "erro", 5000);
        }
    }
    // ▲▲▲ FIM [17.13]

    // ▼▼▼ [17.14] Painel — Modo do Evento (Classificatória ou Olimpíadas) ───
    const CAMINHO_MODO_EVENTO = "config/modo_evento";
    const CAMINHO_MODO_CLASSIFICATORIA = "config/modo_classificatoria";

    const MODO_CLASSIFICATORIA_NORMAL = "normal";
    const MODOS_CLASSIFICATORIA_VALIDOS = ["normal", "2-5", "6-9", "0-10"];

    let modoEventoAtual = "classificatoria";
    let modoClassificatoriaAtual = MODO_CLASSIFICATORIA_NORMAL;

    let _modoClassificatoriaCache = { valor: null, ts: 0 };
    const _MODO_CLASSIFICATORIA_CACHE_MS = 30 * 1000;
    let _modoClassificatoriaSemPermissaoAvisado = false;

    function invalidarCacheModoClassificatoria() {
        _modoClassificatoriaCache = { valor: null, ts: 0 };
    }

function atualizarHeaderModoEvento() {
        const elNome = document.getElementById("header-nome-evento");
        const elTituloEtapa = document.getElementById("home-titulo-etapa");
        const tituloOriginal = "Copa da Tabuada CEIB 2026 · Classificatória";
        const tituloOlimpiadas = "Olimpíadas da Tabuada CEIB 2026";
        const tituloMaratona = "Maratona com Barreiras CEIB 2026";
        const tituloLivre = "Copa da Tabuada CEIB 2026 · Arena Livre";

        if (modoEventoAtual === "livre") {
            if (elNome) elNome.textContent = "Arena Livre";
            if (elTituloEtapa) elTituloEtapa.textContent = "🌍 Modo Livre (3 Eventos)";
            document.title = tituloLivre;
        } else if (window._maratonaAtivaNaHome === true) {
            if (elNome) elNome.textContent = "Maratona";
            if (elTituloEtapa) elTituloEtapa.textContent = "🏁 Maratona com Barreiras";
            document.title = tituloMaratona;
        } else if (modoEventoAtual === "olimpiadas") {
            if (elNome) elNome.textContent = "Olimpíadas";
            if (elTituloEtapa) elTituloEtapa.textContent = "🏟️ Etapa das Olimpíadas";
            document.title = tituloOlimpiadas;
        } else {
            if (elNome) elNome.textContent = "Classificatória";
            if (elTituloEtapa) elTituloEtapa.textContent = "📅 Etapa Classificatória";
            document.title = tituloOriginal;
        }
    }

   let _modoEventoCache = { valor: null, ts: 0 };
    let _modoEventoInFlight = null;

   async function obterModoEvento(forcar = false) {
        const agora = Date.now();
        if (!forcar && _modoEventoCache.valor && (agora - _modoEventoCache.ts) < 10000) {
            return _modoEventoCache.valor;
        }
        if (!forcar && _modoEventoInFlight) {
            return _modoEventoInFlight;
        }
        _modoEventoInFlight = (async () => {
            try {
                let modo = null;
                let leu = false;
                if (!forcar && window._modoEventoPrefetch) {
                    const p = window._modoEventoPrefetch;
                    window._modoEventoPrefetch = null;
                    const res = await p;
                    if (res && res.ok) { modo = res.val; leu = true; }
                }
                if (!leu && typeof fetch === "function" && typeof firebaseConfig !== "undefined" && firebaseConfig?.databaseURL) {
                    try {
                        const resp = await fetch(`${firebaseConfig.databaseURL}/${CAMINHO_MODO_EVENTO}.json`, { cache: "no-store" });
                        if (resp && resp.ok) { modo = await resp.json(); leu = true; }
                    } catch(e) {}
                }
                if (!leu && typeof database !== "undefined" && database) {
                    const snap = await database.ref(CAMINHO_MODO_EVENTO).once("value");
                    modo = snap.val();
                }
                modo = modo || "classificatoria";
                modoEventoAtual = (modo === "olimpiadas" || modo === "livre") ? modo : "classificatoria";
                _modoEventoCache = { valor: modoEventoAtual, ts: Date.now() };
                atualizarHeaderModoEvento();
                return modoEventoAtual;
            } catch(e) {
                console.warn("[Modo Evento] Falha ao ler, assumindo classificatoria:", e);
                atualizarHeaderModoEvento();
                return "classificatoria";
            } finally {
                _modoEventoInFlight = null;
            }
        })();
        return _modoEventoInFlight;
    }

    async function obterModoClassificatoria(forcar = false) {
        const agora = Date.now();
        if (!forcar && _modoClassificatoriaCache.valor !== null
                    && (agora - _modoClassificatoriaCache.ts) < _MODO_CLASSIFICATORIA_CACHE_MS) {
            return _modoClassificatoriaCache.valor;
        }
        try {
            const snap = await database.ref(CAMINHO_MODO_CLASSIFICATORIA).once("value");
            const bruto = String(snap.val() || MODO_CLASSIFICATORIA_NORMAL);
            const valido = MODOS_CLASSIFICATORIA_VALIDOS.includes(bruto) ? bruto : MODO_CLASSIFICATORIA_NORMAL;
            modoClassificatoriaAtual = valido;
            _modoClassificatoriaCache = { valor: valido, ts: agora };
            return valido;
        } catch(e) {
            const ehPermissao = !!(e && e.message && e.message.includes("permission_denied"));
            if (ehPermissao && !_modoClassificatoriaSemPermissaoAvisado) {
                _modoClassificatoriaSemPermissaoAvisado = true;
                console.info("[Modo Classificatória] Sem permissão para ler config/modo_classificatoria. Assumindo 'normal'.");
            } else if (!ehPermissao) {
                console.warn("[Modo Classificatória] Falha ao ler:", e);
            }
            modoClassificatoriaAtual = MODO_CLASSIFICATORIA_NORMAL;
            _modoClassificatoriaCache = { valor: MODO_CLASSIFICATORIA_NORMAL, ts: agora };
            return MODO_CLASSIFICATORIA_NORMAL;
        }
    }

function modalidadeClassificatoriaUnicaAtiva() {
        if (modoEventoAtual === "olimpiadas" || modoEventoAtual === "livre") return null;
        if (!modoClassificatoriaAtual || modoClassificatoriaAtual === MODO_CLASSIFICATORIA_NORMAL) return null;
        return MODALIDADES[modoClassificatoriaAtual] ? modoClassificatoriaAtual : null;
    }

    async function _ajustarMaratonaNaTrocaModo(novoModo) {
        try {
            const snap = await database.ref("copa_maratona/eventos").once("value");
            const eventos = snap.val() || {};
            const ids = Object.keys(eventos);

            if (novoModo === "livre") {
                const jaTemAtiva = ids.some(id => eventos[id]?.meta?.ativo === true);
                if (!jaTemAtiva) {
                    if (ids.length > 0) {
                        const maisRecente = ids.sort((a, b) => (eventos[b]?.meta?.criadoEm || 0) - (eventos[a]?.meta?.criadoEm || 0))[0];
                        await database.ref(`copa_maratona/eventos/${maisRecente}/meta/ativo`).set(true);
                    } else {
                        const novoId = "maratona_livre_" + Date.now();
                        await database.ref(`copa_maratona/eventos/${novoId}/meta`).set({
                            nome: "Maratona · Modo Livre",
                            criadoEm: Date.now(),
                            ativo: true
                        });
                    }
                }
            } else {
                const updates = {};
                let mudou = false;
                ids.forEach(id => {
                    if (eventos[id]?.meta?.ativo === true) {
                        updates[`copa_maratona/eventos/${id}/meta/ativo`] = false;
                        mudou = true;
                    }
                });
                if (mudou) await database.ref().update(updates);
            }
            if (typeof renderizarPainelMaratona === "function") renderizarPainelMaratona();
        } catch(e) {
            console.warn("[Modo Evento] Aviso ao ajustar Maratona:", e);
        }
    }

    async function alterarModoEvento(novoModo) {
        if (!exigirProfessorAutenticado()) return;
        if (novoModo !== "classificatoria" && novoModo !== "olimpiadas" && novoModo !== "livre") return;

        let msg = "";
        if (novoModo === "olimpiadas") {
            msg = "🏟️ MUDAR PARA MODO OLIMPÍADAS\n\nO foco do app será 100% as Corridas de Tabuada, ativando o Hall da Fama Olímpico e o Álbum Olímpico exclusivos.\n\n⚠️ O Modo Classificatória Única será desativado e eventual Maratona ativa será pausada.\n\nConfirmar?";
        } else if (novoModo === "livre") {
            msg = "🌍 ATIVAR MODO LIVRE (3 EVENTOS)\n\nClassificatória, Olimpíadas e Maratona com Barreiras ficarão TODAS ativas na página inicial, sem data de término, até você trocar para um modo único.\n\n⚠️ O Modo Classificatória Única será desativado (volta para 'Normal').\n\nConfirmar?";
        } else if (novoModo === "classificatoria") {
            msg = "🏆 MUDAR PARA MODO SÓ CLASSIFICATÓRIA\n\nO foco do app voltará a ser as partidas oficiais de 20 perguntas. Corridas e eventual Maratona ativa serão desativadas.\n\nConfirmar?";
        }

        if (!confirm(msg)) return;

        try {
            await database.ref(CAMINHO_MODO_EVENTO).set(novoModo);
            modoEventoAtual = novoModo;
            _modoEventoCache = { valor: novoModo, ts: Date.now() };

            if ((novoModo === "olimpiadas" || novoModo === "livre") && modoClassificatoriaAtual !== MODO_CLASSIFICATORIA_NORMAL) {
                try {
                    await database.ref(CAMINHO_MODO_CLASSIFICATORIA).set(MODO_CLASSIFICATORIA_NORMAL);
                    modoClassificatoriaAtual = MODO_CLASSIFICATORIA_NORMAL;
                } catch(e) {
                    console.warn("[Modo Classificatória] Falha ao zerar flag:", e);
                }
            }

            await _ajustarMaratonaNaTrocaModo(novoModo);

            invalidarCacheModoClassificatoria();
            atualizarHeaderModoEvento();
            notificar(`Modo alterado para: ${novoModo === "livre" ? "MODO LIVRE (3 EVENTOS)" : novoModo.toUpperCase()}`, "sucesso");

            hallFamaCache = null;
            if (typeof _hallLivreCache !== "undefined") _hallLivreCache = null;
            if (typeof _hallOlimpicoDadosCache !== "undefined") _hallOlimpicoDadosCache = null;
            albumSessaoCache = { chave: null, ts: 0, resultado: null };
            comparativoTurmaCache = null;
            _homeMapaCache = null;
            window._contextoTreinoEvento = null;

            await atualizarTelaInicialComEtapa();
            if (typeof renderizarMapaHome === "function") await renderizarMapaHome();
            if (typeof injetarBotaoMaratonaNaHome === "function") await injetarBotaoMaratonaNaHome();
            resetarRankingParaEstadoLimpo();
            atualizarVisibilidadeMenuMais();
            renderizarPainelModoEvento();
        } catch(e) {
            console.warn("[Modo Evento] Falha ao salvar:", e);
            notificar("Não foi possível alterar o modo.", "erro");
        }
    }
    async function alterarModoClassificatoria(novoModo) {
        if (!exigirProfessorAutenticado()) return;
        if (!MODOS_CLASSIFICATORIA_VALIDOS.includes(novoModo)) return;

       const modoEvento = await obterModoEvento(true);
        if (modoEvento === "olimpiadas" || modoEvento === "livre") {
            notificar("⚠️ O Modo Classificatória Única só funciona em 'Só Classificatória'.", "aviso", 6000);
            return;
        }

        const rotulos = {
            "normal": "Todas as modalidades (Normal)",
            "2-5":    "Só Tabuadas 2-5",
            "6-9":    "Só Tabuadas 6-9",
            "0-10":   "Só Tabuadas 1-10"
        };
        const atualTxt = rotulos[modoClassificatoriaAtual] || modoClassificatoriaAtual;
        const novoRotulo = rotulos[novoModo];

        let aviso;
        if (novoModo === MODO_CLASSIFICATORIA_NORMAL) {
            aviso = `↩️ VOLTAR AO MODO NORMAL\n\nAs 3 modalidades voltam a ficar disponíveis para a etapa oficial.\n\nConfirmar?`;
        } else {
            aviso =
                `🎯 ATIVAR MODO CLASSIFICATÓRIA ÚNICA\n\n` +
                `De: ${atualTxt}\n` +
                `Para: ${novoRotulo}\n\n` +
                `Impacto:\n` +
                `• Botão "▶ Jogar" das outras modalidades fica bloqueado na Home\n` +
                `• Ranking oficial passa a mostrar apenas essa modalidade\n` +
                `• Medalhas que dependem das 3 modalidades são ocultadas do Álbum\n` +
                `• Partidas já registradas nas outras modalidades NÃO são apagadas\n\n` +
                `Continuar?`;
        }

        if (!confirm(aviso)) return;

        try {
            await database.ref(CAMINHO_MODO_CLASSIFICATORIA).set(novoModo);
            modoClassificatoriaAtual = novoModo;
            invalidarCacheModoClassificatoria();

            _homeMapaCache = null;
            hallFamaCache = null;
            albumSessaoCache = { chave: null, ts: 0, resultado: null };
            comparativoTurmaCache = null;

            notificar(`Modo Classificatória Única: ${novoRotulo}`, "sucesso", 5000);
            try { somNovoRecorde(); } catch(e) {}

            renderizarPainelModoEvento();
            try { await atualizarTelaInicialComEtapa(); } catch(e) {}
        } catch(e) {
            console.warn("[Modo Classificatória] Falha ao salvar:", e);
            if (e && e.message && e.message.includes("permission_denied")) {
                notificar("❌ Sem permissão para gravar em config/modo_classificatoria. Veja as regras do Firebase.", "erro", 8000);
            } else {
                notificar("❌ Não foi possível alterar o modo.", "erro", 5000);
            }
        }
    }

    async function renderizarPainelModoEvento() {
        const container = document.getElementById("painel-modo-evento-conteudo");
        if (!container) return;

        const modoEvento = await obterModoEvento(true);
        const modoClassif = await obterModoClassificatoria(true);

        atualizarHeaderModoEvento();

       const btnClass = modoEvento === "classificatoria" ? "botao-verde" : "botao-secundario";
        const btnOlim  = modoEvento === "olimpiadas"     ? "botao-verde" : "botao-secundario";
        const btnLivre = modoEvento === "livre"          ? "botao-verde" : "botao-secundario";

        const labelEvento =
            modoEvento === "olimpiadas" ? "🏟️ Olimpíadas (Corridas em foco)" :
            modoEvento === "livre"      ? "🌍 Modo Livre (Os 3 eventos abertos sem data de término)" :
                                          "🏆 Só Classificatória (Partidas em foco)";

        let html = `
            <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
                <button class="${btnClass}" onclick="alterarModoEvento('classificatoria')" style="margin:0; flex:1 1 30%;">🏆 Só Classificatória</button>
                <button class="${btnOlim}"  onclick="alterarModoEvento('olimpiadas')"     style="margin:0; flex:1 1 30%;">🏟️ Só Olimpíadas</button>
                <button class="${btnLivre}" onclick="alterarModoEvento('livre')"          style="margin:0; flex:1 1 30%;">🌍 Modo Livre</button>
            </div>
            <div style="font-size:12px; color:var(--text-secondary); text-align:center; margin-bottom:18px;">
                Modo ativo agora: <strong style="color:var(--neon-cyan);">${labelEvento}</strong>
            </div>
        `;

        const bloqueadoPorOlimpiadas = (modoEvento === "olimpiadas" || modoEvento === "livre");
        const rotulos = {
            "normal": "Normal (3 modalidades)",
            "2-5":    "Só 2-5",
            "6-9":    "Só 6-9",
            "0-10":   "Só 1-10"
        };

        const botao = (valor) => {
            const ativo = modoClassif === valor;
            const cls = ativo ? "botao-verde" : "botao-secundario";
            const dis = bloqueadoPorOlimpiadas ? "disabled" : "";
            const op = bloqueadoPorOlimpiadas ? "opacity:.5; cursor:not-allowed;" : "";
            return `<button class="${cls}" onclick="alterarModoClassificatoria('${valor}')" ${dis}
                style="margin:0; flex:1 1 22%; ${op}">${rotulos[valor]}</button>`;
        };

        html += `
            <div style="border-top:1px dashed rgba(148,163,184,.25); padding-top:16px; margin-top:4px;">
                <h5 style="margin:0 0 8px 0; font-size:13px; color:var(--text-primary); display:flex; align-items:center; gap:6px;">
                    🎯 Modo Classificatória Única
                </h5>
                <p style="font-size:11.5px; color:var(--text-secondary); margin:0 0 12px 0; line-height:1.5;">
                    Foca a etapa oficial em <strong>uma única modalidade</strong>. Bloqueia o botão Jogar
                    das outras modalidades na Home, recorta o Ranking oficial e oculta medalhas
                    que dependem das 3 modalidades. O Modo Olimpíadas ignora esta regra.
                </p>
                <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
                    ${botao("normal")}
                    ${botao("2-5")}
                    ${botao("6-9")}
                    ${botao("0-10")}
                </div>
                ${bloqueadoPorOlimpiadas
                    ? `<div style="font-size:11.5px; color:#fde68a; background:rgba(251,191,36,.08); border-left:3px solid #fbbf24; border-radius:8px; padding:8px 12px; line-height:1.5;">
                        ⚠️ O Modo Olimpíadas está ativo. A Classificatória Única só funciona em <strong>Só Classificatória</strong>.
                    </div>`
                    : `<div style="font-size:11.5px; color:var(--text-secondary); text-align:center;">
                        Modo ativo agora: <strong style="color:var(--neon-cyan);">${rotulos[modoClassif] || modoClassif}</strong>
                    </div>`
                }
            </div>
        `;

        container.innerHTML = html;
    }

    function atualizarVisibilidadeMenuMais() {
        const btnCorrida = document.getElementById("btn-menu-corrida");
        if (btnCorrida) {
            btnCorrida.style.display = (modoEventoAtual === "classificatoria") ? "none" : "flex";
        }
    }
    // ▲▲▲ FIM [17.14]

    // ▼▼▼ [17.15] Lógica de Abas do Painel do Professor ───────────────
    function mudarAbaPainel(abaId) {
        document.querySelectorAll(".painel-aba-conteudo").forEach(el => el.classList.remove("ativa"));
        document.querySelectorAll(".painel-aba-btn").forEach(el => el.classList.remove("ativa"));

        const conteudo = document.getElementById(`painel-aba-${abaId}`);
        const botao = document.getElementById(`btn-aba-${abaId}`);
        
        if (conteudo) conteudo.classList.add("ativa");
        if (botao) botao.classList.add("ativa");

        if (abaId === "analise") {
            if (typeof renderizarDestaquesPainel === "function") renderizarDestaquesPainel();
        }
    }
    // ▲▲▲ FIM [17.15]

    // ▼▼▼ [17.16] Forçar Atualização Global ───────────────────────────
    async function forcarAtualizacaoGlobal() {
        if (!exigirProfessorAutenticado()) return;
        
        const ok = confirm(
            "🚀 FORÇAR ATUALIZAÇÃO\n\n" +
            "Todos os alunos que estiverem com o aplicativo aberto neste momento terão a tela recarregada automaticamente.\n\n" +
            "Deseja enviar o comando?"
        );
        if (!ok) return;

        try {
            await database.ref("config/comando_reload").set(Date.now());
            notificar("✅ Comando de atualização enviado!", "sucesso", 4000);
            try { somNovoRecorde(); } catch(e) {}
        } catch(e) {
            console.warn("[Sistema] Falha ao enviar comando:", e);
            notificar("❌ Não foi possível enviar o comando.", "erro");
        }
    }

    async function forcarLimpezaStorage() {
        if (!exigirProfessorAutenticado()) return;
        
        const ok = confirm(
            "🧹 LIMPAR DADOS LOCAIS DOS ALUNOS\n\n" +
            "Isso apagará o nome, a turma e os caches salvos no celular de TODOS os alunos conectados.\n" +
            "O app deles será recarregado e voltará para a tela de cadastro.\n\n" +
            "Use isso APÓS um Reset Definitivo. Deseja continuar?"
        );
        if (!ok) return;

        try {
            await database.ref("config/comando_limpar_storage").set(Date.now());
            notificar("✅ Comando de limpeza enviado!", "sucesso", 4000);
            try { somNovoRecorde(); } catch(e) {}
        } catch(e) {
            console.warn("[Sistema] Falha ao enviar comando de limpeza:", e);
            notificar("❌ Não foi possível enviar o comando.", "erro");
        }
    }
    // ▲▲▲ FIM [17.16]

    // ▼▼▼ [17.17] Gerenciar Conexões (Forçar Logout) ──────────────────
    let conexoesAlunosCache = [];

    async function abrirGerenciarConexoes() {
        if (!exigirProfessorAutenticado()) return;
        
        const modal = document.getElementById("modal-gerenciar-conexoes");
        const container = document.getElementById("lista-conexoes-container");
        const chkTodos = document.getElementById("chk-todos-conexoes");
        if (!modal || !container) return;

        modal.classList.remove("hidden");
        if (chkTodos) chkTodos.checked = false;
        container.innerHTML = `<div class="desempenho-loading">⏳ Buscando conexões ativas…</div>`;

        try {
            const snapHall = await database.ref(CAMINHO_HALL_RESUMO).once("value");
            const dadosHall = snapHall.val() || {};
            
            const snapVinc = await database.ref(CAMINHO_VINCULOS).once("value");
            const dadosVinc = snapVinc.val() || {};

            conexoesAlunosCache = Object.values(dadosHall).map(al => {
                const chave = chaveAlbum(al.nome, al.turma);
                const temVinculo = !!dadosVinc[chave];
                return {
                    nome: al.nome,
                    turma: al.turma,
                    chave: chave,
                    conectado: temVinculo
                };
            }).sort((a, b) => a.nome.localeCompare(b.nome));

            renderizarListaConexoes();
        } catch(e) {
            console.warn("[Conexões] Falha ao carregar:", e);
            container.innerHTML = `<div class="desempenho-empty-msg">Erro ao buscar conexões.</div>`;
        }
    }

    function renderizarListaConexoes() {
        const container = document.getElementById("lista-conexoes-container");
        if (!container) return;

        if (conexoesAlunosCache.length === 0) {
            container.innerHTML = `<div class="desempenho-empty-msg">Nenhum aluno registrado no sistema ainda.</div>`;
            return;
        }

        let html = "";
        conexoesAlunosCache.forEach((aluno, idx) => {
            const desabilitado = !aluno.conectado;
            const opacity = desabilitado ? "0.5" : "1";
            const cursor = desabilitado ? "not-allowed" : "pointer";
            const statusTxt = desabilitado ? `<span style="font-size:10px;color:#fca5a5;font-style:italic;">(já desconectado)</span>` : "";

            html += `<label class="conexao-item" style="opacity: ${opacity}; cursor: ${cursor};">
                <input type="checkbox" class="chk-aluno-conexao" data-idx="${idx}" ${desabilitado ? "disabled" : ""} onchange="atualizarContadorConexoes()">
                <span class="conexao-nome">${escaparHtml(aluno.nome)} ${statusTxt}</span>
                <span class="conexao-turma">Turma ${escaparHtml(aluno.turma)}</span>
            </label>`;
        });
        container.innerHTML = html;
    }

    function toggleSelecionarTodosConexoes() {
        const chkTodos = document.getElementById("chk-todos-conexoes");
        const checkboxes = document.querySelectorAll(".chk-aluno-conexao:not(:disabled)");
        const marcar = chkTodos ? chkTodos.checked : false;
        checkboxes.forEach(chk => { chk.checked = marcar; });
    }

    function atualizarContadorConexoes() {
        const chkTodos = document.getElementById("chk-todos-conexoes");
        const checkboxes = document.querySelectorAll(".chk-aluno-conexao:not(:disabled)");
        const marcados = document.querySelectorAll(".chk-aluno-conexao:checked");
        if (chkTodos && checkboxes.length > 0) {
            chkTodos.checked = (marcados.length === checkboxes.length);
        }
    }

    async function confirmarDesconexaoSelecionados() {
        if (!exigirProfessorAutenticado()) return;
        
        const selecionados = document.querySelectorAll(".chk-aluno-conexao:checked");
        if (selecionados.length === 0) {
            notificar("Selecione pelo menos um aluno.", "aviso");
            return;
        }

        const confirmar = confirm(`⚠️ Desconectar ${selecionados.length} aparelho(s)?\n\nO app deles será reiniciado e pedirá o nome novamente. As notas e medalhas serão mantidas.`);
        if (!confirmar) return;

        const updates = {};
        selecionados.forEach(chk => {
            const idx = Number(chk.dataset.idx);
            const aluno = conexoesAlunosCache[idx];
            if (aluno) {
                updates[`${CAMINHO_VINCULOS}/${aluno.chave}`] = null;
            }
        });

        try {
            await database.ref().update(updates);
            notificar(`✅ ${selecionados.length} conexões encerradas com sucesso.`, "sucesso", 4000);
            try { somConclusao(); } catch(e) {}
            abrirGerenciarConexoes();
        } catch(e) {
            console.warn("[Conexões] Falha ao desconectar:", e);
            notificar("❌ Erro ao desconectar. Verifique a conexão.", "erro", 5000);
        }
    }

    function fecharGerenciarConexoes() {
        document.getElementById("modal-gerenciar-conexoes")?.classList.add("hidden");
    }
    // ▲▲▲ FIM [17.17]
    // ▲▲▲ FIM [17] JS-PROF

// ▼▼▼ [18.01] Home E-Sports — Hero com saudação + Ritmo na Copa ─
    async function preencherHomeEsports() {
        const nome = obterNomeSalvoAluno();
        const turma = obterTurmaSalvaAluno();

        const pillNome = document.getElementById("perfil-pill-nome");
        const pillTurma = document.getElementById("perfil-pill-turma");
        if (pillNome) pillNome.textContent = nome || "Meu Perfil";
        if (pillTurma) pillTurma.textContent = turma || "--";

        const heroNome = document.getElementById("hero-nome-destaque");
        if (heroNome) heroNome.textContent = nome ? nome.split(" ")[0] : "Aluno";

        if (typeof renderizarOfensivaHome === "function") {
            renderizarOfensivaHome(nome, turma);
        }

        if (typeof obterModoEvento === "function") {
            await obterModoEvento();
        }

        const heroSub = document.getElementById("hero-sub-dinamica");
        if (modoEventoAtual === "olimpiadas") {
            if (heroSub) heroSub.innerHTML = "Bem-vindo às <strong>Olimpíadas da Tabuada</strong>! Mostre sua velocidade e precisão nas Corridas.";
            renderizarRitmoCopa(null);
            if (typeof renderizarModalidadesHome === "function") renderizarModalidadesHome(null);
            return;
        }
        if (modoEventoAtual === "livre") {
            if (heroSub) heroSub.innerHTML = "Bem-vindo à <strong>Arena Livre</strong>! Escolha qualquer um dos 3 eventos abaixo para jogar.";
            renderizarRitmoCopa(null);
            if (typeof renderizarModalidadesHome === "function") renderizarModalidadesHome(null);
            return;
        }

        if (!nome || !turma) {
            atualizarFraseHero(null);
            renderizarRitmoCopa(null);
            return;
        }
        const modUnica = (typeof modalidadeClassificatoriaUnicaAtiva === "function")
            ? modalidadeClassificatoriaUnicaAtiva() : null;
        
        if (modUnica && heroSub) {
            heroSub.innerHTML = `🎯 Etapa Classificatória Única: Foco total em <strong>${escaparHtml(MODALIDADES[modUnica].nome)}</strong>.`;
        }

        setTimeout(async () => {
            try {
                const chave = chaveAlbum(nome, turma);
                let oficiais = 0;
                let treinos = 0;

                if (modUnica) {
                    const partidas = await obterHistoricoAluno(nome, turma, modUnica).catch(() => []);
                    oficiais = partidas.length;
                    const snapTreinos = await database.ref(`${CAMINHO_TREINOS_POR_MOD}/${chave}/${modUnica}`).once("value").catch(() => null);
                    treinos = (snapTreinos && snapTreinos.val()) ? Number(snapTreinos.val()) : 0;
                } else {
                    const partidas = await obterHistoricoAluno(nome, turma).catch(() => []);
                    oficiais = partidas.length;
                    const snapTreinos = await database.ref(`${CAMINHO_TREINOS_FOCADOS}/${chave}`).once("value").catch(() => null);
                    treinos = (snapTreinos && snapTreinos.val()) ? Number(snapTreinos.val()) : 0;
                }

                atualizarFraseHero({ oficiais, treinos }, modUnica);
                renderizarRitmoCopa({ oficiais, treinos }, modUnica);

            } catch (e) {
                console.warn("[Home] Falha ao preencher hero em background:", e);
            }
        }, 10);
    }

    function atualizarFraseHero(dados, modUnica = null) {
        const el = document.getElementById("hero-sub-dinamica");
        if (!el) return;

        if (modUnica) return;

        if (!dados || (dados.oficiais === 0 && dados.treinos === 0)) {
            el.textContent = "Sua jornada na Copa começa na primeira partida oficial!";
            return;
        }
        const { oficiais, treinos } = dados;
        if (oficiais === 0) {
            el.textContent = `Você já fez ${treinos} ${treinos === 1 ? "treino" : "treinos"} — hora de estrear numa partida oficial!`;
            return;
        }
        if (treinos === 0) {
            el.textContent = `Você já jogou ${oficiais} ${oficiais === 1 ? "partida oficial" : "partidas oficiais"} — comece a treinar para acelerar!`;
            return;
        }
        const total = oficiais + treinos;
        const pctOfi = Math.round((oficiais / total) * 100);
        if (pctOfi >= 70)      el.textContent = "Você tem dado mais prioridade às partidas oficiais.";
        else if (pctOfi <= 30) el.textContent = "Você tem dedicado mais tempo aos treinos.";
        else                   el.textContent = "Você tem equilibrado treinos e partidas oficiais.";
    }

    function renderizarRitmoCopa(dados, modUnica = null) {
        const ctn = document.getElementById("ritmo-copa-container");
        if (!ctn) return;

        if (!dados) {
            ctn.innerHTML = "";
            return;
        }

        const { oficiais, treinos } = dados;
        const total = oficiais + treinos;
        const sufixoMod = modUnica ? ` · ${escaparHtml(MODALIDADES[modUnica].nome)}` : "";

        if (total === 0) {
            ctn.innerHTML = `<div class="home-ritmo-card">
                <div class="home-ritmo-cabecalho">
                    <span class="home-ritmo-titulo">
                        🎯 Seu Ritmo na Copa${sufixoMod}
                        <button type="button" id="btn-como-funciona-ritmo" class="btn-como-funciona-inline" onclick="abrirModalComoFuncionaRitmo()" aria-haspopup="dialog" aria-controls="modal-explicacao-ritmo" aria-label="Como funciona o Ritmo na Copa" title="Como funciona?">?</button>
                    </span>
                </div>
                <div class="home-ritmo-vazio"><strong>Comece agora!</strong> Jogue uma partida oficial ou faça um treino para acompanhar seu ritmo aqui.</div>
            </div>`;
            return;
        }

        const pctOfi = Math.round((oficiais / total) * 100);
        const pctTre = 100 - pctOfi;

        ctn.innerHTML = `<div class="home-ritmo-card">
            <div class="home-ritmo-cabecalho">
                <span class="home-ritmo-titulo">
                    🎯 Seu Ritmo na Copa${sufixoMod}
                    <button type="button" id="btn-como-funciona-ritmo" class="btn-como-funciona-inline" onclick="abrirModalComoFuncionaRitmo()" aria-haspopup="dialog" aria-controls="modal-explicacao-ritmo" aria-label="Como funciona o Ritmo na Copa" title="Como funciona?">?</button>
                </span>
                <span class="home-ritmo-numeros">
                    <span><span class="num cyan">${oficiais.toLocaleString("pt-BR")}</span>${oficiais === 1 ? "partida oficial" : "partidas oficiais"}</span>
                    <span><span class="num gold">${treinos.toLocaleString("pt-BR")}</span>${treinos === 1 ? "treino" : "treinos"}</span>
                </span>
            </div>
            <div class="home-ritmo-barra" role="img" aria-label="Proporção: ${pctOfi}% partidas oficiais, ${pctTre}% treinos">
                <div class="home-ritmo-fill oficiais" style="width: ${pctOfi}%"></div>
                <div class="home-ritmo-fill treinos" style="width: ${pctTre}%"></div>
            </div>
            <div class="home-ritmo-legenda">
                <span>🎮 Oficiais <span class="pct">${pctOfi}%</span></span>
                <span>🎯 Treinos <span class="pct">${pctTre}%</span></span>
            </div>
        </div>`;
    }

    function classificarZonaHome(pos) {
        if (!pos) return { cls: "sem-dados", icone: "⚪", label: "Sem partida ainda" };
        if (pos <= 4) return { cls: "zona-top4", icone: "🎟️", label: "Zona de classificação" };
        if (pos <= 6) return { cls: "zona-reserva", icone: "🔄", label: "Zona de reserva" };
        return { cls: "zona-disputa", icone: "🎯", label: "Em disputa" };
    }

    function atualizarHomeValores(dados) {
        const elRankingLista = document.getElementById("ranking-home-lista");
        const elDistancia = document.getElementById("home-distancia-container");
        if (elDistancia) elDistancia.innerHTML = "";

        if (!dados) {
            if (elRankingLista) elRankingLista.innerHTML = `<div class="ranking-home-linha"><span class="ranking-home-pos">-</span><span class="ranking-home-nome" style="color:var(--text-muted);">Jogue para ver suas posições</span><span class="ranking-home-pontos">—</span></div>`;
            return;
        }

        const { modalidadesInfo } = dados;
        if (elRankingLista && modalidadesInfo && modalidadesInfo.length) {
            let html = "";
            modalidadesInfo.forEach((m) => {
                const zona = classificarZonaHome(m.posicao);
                const posTxt = m.posicao ? `${m.posicao}º <small style="opacity:.7;font-weight:700;">de ${m.total}</small>` : "—";
                const ptsTxt = m.jogou ? `${m.pontos.toLocaleString('pt-BR')} pts` : "sem partida";
                html += `<div class="ranking-home-modalidade ${zona.cls}">
                    <div class="ranking-home-mod-linha1">
                        <span class="ranking-home-mod-nome">${zona.icone} ${escaparHtml(m.nome)}</span>
                        <span class="ranking-home-mod-pos">${posTxt}</span>
                    </div>
                    <div class="ranking-home-mod-linha2">
                        <span class="ranking-home-mod-status">${zona.label}</span>
                        <span class="ranking-home-mod-pts">${ptsTxt}</span>
                    </div>
                </div>`;
            });
            elRankingLista.innerHTML = html;
        }
    }

    function atualizarRankingTurmasHome(info, turmaAluno) {
        const container = document.getElementById("ranking-turmas-lista");
        if (!container) return;

        if (!info || !info.medias) {
            container.innerHTML = `<div class="ranking-turmas-linha"><span class="ranking-turmas-pos">-</span><span class="ranking-turmas-nome" style="color:var(--text-muted);">Jogue para ver o ranking das turmas</span><span class="ranking-turmas-pontos">—</span></div>`;
            return;
        }

        const medias = info.medias;
        const minha = info.minhaTurma;
        const minimo = info.minimo || MIN_ALUNOS_RANKING_TURMA;

        let html = "";
        if (medias.length > 0) {
            const top4 = medias.slice(0, 4);
            const minhaEsta = top4.some(t => t.turma === turmaAluno);
            top4.forEach((t, i) => {
                const ehMinha = t.turma === turmaAluno;
                html += `<div class="ranking-turmas-linha ${ehMinha ? "minha-turma" : ""}">
                    <span class="ranking-turmas-pos">${i + 1}</span>
                    <span class="ranking-turmas-nome">Turma ${escaparHtml(t.turma)}${ehMinha ? " ← Sua" : ""}</span>
                    <span class="ranking-turmas-pontos">${t.media.toLocaleString("pt-BR")}</span>
                </div>`;
            });
            if (!minhaEsta && turmaAluno) {
                const idx = medias.findIndex(t => t.turma === turmaAluno);
                if (idx !== -1) {
                    html += `<div class="ranking-turmas-linha divisor-turma">· · ·</div>`;
                    const t = medias[idx];
                    html += `<div class="ranking-turmas-linha minha-turma">
                        <span class="ranking-turmas-pos">${idx + 1}</span>
                        <span class="ranking-turmas-nome">Turma ${escaparHtml(t.turma)} ← Sua</span>
                        <span class="ranking-turmas-pontos">${t.media.toLocaleString("pt-BR")}</span>
                    </div>`;
                }
            }
        } else {
            html = `<div class="home-turmas-vazio">Nenhuma turma com <strong>${minimo} alunos</strong> ainda.</div>`;
        }

        container.innerHTML = html;

        const avisoContainerId = "home-aviso-turma-fora";
        let avisoEl = document.getElementById(avisoContainerId);
        if (!avisoEl) {
            avisoEl = document.createElement("div");
            avisoEl.id = avisoContainerId;
            container.parentNode.insertBefore(avisoEl, container.nextSibling);
        }
        avisoEl.innerHTML = minha ? renderizarAvisoTurmaFora(minha, info.modalidade) : "";
    }
    // ▲▲▲ FIM [18.01]

// ▼▼▼ [18.02] Hall da Fama ──────────────────────────────────────
    let _seletorLivreDestino = null;

    function abrirSeletorEventoLivre(destino) {
        _seletorLivreDestino = destino;
        const modal = document.getElementById("modal-seletor-evento-livre");
        const titulo = document.getElementById("seletor-livre-titulo");
        const sub = document.getElementById("seletor-livre-sub");
        if (!modal) return;

        const textos = {
            hall:    { t: "🏅 Qual Hall da Fama você quer ver?", s: "Cada evento tem seu próprio Hall da Fama e recordes exclusivos." },
            ranking: { t: "🏆 Qual Ranking você quer ver?",      s: "Escolha de qual competição você quer consultar a classificação." },
            album:   { t: "📖 Qual Álbum você quer abrir?",       s: "Cada evento guarda suas próprias medalhas e conquistas." }
        };
        const cfg = textos[destino] || { t: "🌍 Escolha o Evento", s: "Qual evento você quer abrir agora?" };
        if (titulo) titulo.textContent = cfg.t;
        if (sub) sub.textContent = cfg.s;

        modal.classList.remove("hidden");
        setTimeout(() => { modal.querySelector(".modal-close")?.focus(); }, 50);
    }

    function fecharSeletorEventoLivre(e) {
        if (e && e.target && e.target.closest(".modal-card")) return;
        document.getElementById("modal-seletor-evento-livre")?.classList.add("hidden");
    }

    async function selecionarEventoNoSeletorLivre(evento) {
        const destino = _seletorLivreDestino;
        document.getElementById("modal-seletor-evento-livre")?.classList.add("hidden");

        if (destino === "hall") await abrirHallDaFama(evento);
        else if (destino === "ranking") await abrirRankingInteligente(evento);
        else if (destino === "album") await abrirAlbum(evento);
    }

    if (!window._seletorLivreEscInstalado) {
        window._seletorLivreEscInstalado = true;
        document.addEventListener("keydown", (e) => {
            if (e.key !== "Escape") return;
            const m = document.getElementById("modal-seletor-evento-livre");
            if (m && !m.classList.contains("hidden")) fecharSeletorEventoLivre();
        });
    }

    async function abrirRankingInteligente(forcarEvento = null) {
        if (!window._mantendoOrigemClassif) {
            window._telaRetornoClassificatoria = null;
        }
        if (!forcarEvento && typeof modoEventoAtual !== "undefined" && modoEventoAtual === "livre") {
            abrirSeletorEventoLivre("ranking");
            return;
        }
        if (forcarEvento === "maratona") {
            if (typeof abrirRankingMaratona === "function") abrirRankingMaratona();
            return;
        }
        if (forcarEvento === "olimpiadas") {
            mostrarTela("tela-ranking");
            if (typeof resetarRankingParaEstadoLimpo === "function") resetarRankingParaEstadoLimpo();
            if (typeof mudarEscopoRanking === "function") mudarEscopoRanking("corridas");
            return;
        }
        if (forcarEvento === "classificatoria") {
            mostrarTela("tela-ranking");
            if (typeof resetarRankingParaEstadoLimpo === "function") resetarRankingParaEstadoLimpo();
            if (typeof mudarEscopoRanking === "function") mudarEscopoRanking("turma");
            return;
        }
        if (typeof irParaRankingGlobal === "function") await irParaRankingGlobal();
        else mostrarTela("tela-ranking");
    }

    async function abrirHallDaFama(forcarEvento = null) {
        if (!forcarEvento && typeof modoEventoAtual !== "undefined" && modoEventoAtual === "livre") {
            abrirSeletorEventoLivre("hall");
            return;
        }
        if (forcarEvento === "maratona") {
            abrirHallDaFamaMaratona();
            return;
        }
        if (forcarEvento === "olimpiadas") {
            if (typeof abrirHallDaFamaOlimpiadas === "function") await abrirHallDaFamaOlimpiadas();
            return;
        }
        if (forcarEvento === "classificatoria") {
            mostrarTela("tela-hall-fama");
            await renderizarHallDaFama();
            return;
        }

        const eventoMaratonaId = await verificarEventoMaratonaAtivo();
        if (eventoMaratonaId) {
            abrirHallDaFamaMaratona();
        } else if (typeof modoEventoAtual !== "undefined" && modoEventoAtual === "olimpiadas") {
            if (typeof abrirHallDaFamaOlimpiadas === "function") {
                await abrirHallDaFamaOlimpiadas();
            } else {
                mostrarTela("tela-hall-fama");
                await renderizarHallDaFama();
            }
        } else {
            mostrarTela("tela-hall-fama");
            await renderizarHallDaFama();
        }
    }
    function hallFormatarValor(item, tipoValor) {
        if (tipoValor === "medalhas")      return `${item.qtdMedalhas} 🏅`;
        if (tipoValor === "estrelas")      return `${item.qtdEstrelas} ⭐`;
        if (tipoValor === "album")         return `${item.scoreAlbum} pts`;
        if (tipoValor === "mapa")          return `${item.pctMapa}%`;
        if (tipoValor === "velocidade")    return `${item.maxTemposRapidosPerfeito} ⚡`;
        if (tipoValor === "acertos")       return `${item.totalAcertos} ✅`;
        if (tipoValor === "maratonista")   return `${item.totalPartidas} 🎮`;
        if (tipoValor === "presenca")      return `${item.diasDistintos} dias`;
        if (tipoValor === "treino")        return `${item.treinosFocados} 🧠`;
        if (tipoValor === "turmas")        return `${item.media.toLocaleString("pt-BR")} pts`;
        if (tipoValor === "media")         return `${Math.round(item.mediaGeral).toLocaleString("pt-BR")} pts`;
        return "";
    }

    function hallFormatarSubLinha(item, tipoValor) {
        let sub = `Turma ${escaparHtml(item.turma)}`;
        if (tipoValor === "album") {
            sub += ` · ${item.qtdRaras} raras · ${item.qtdSecoesCompletas} ${item.qtdSecoesCompletas === 1 ? "seção" : "seções"}`;
        } else if (tipoValor === "velocidade") {
            const tPerf = Number.isFinite(item.melhorTempoPerfeito) && item.melhorTempoPerfeito > 0
                ? item.melhorTempoPerfeito.toFixed(2) + "s" : "—";
            sub += ` · ${item.totalPartidas} partidas · ${tPerf}`;
        } else if (tipoValor === "maratonista") {
            sub += ` · média ${Math.round(item.mediaGeral).toLocaleString("pt-BR")} pts`;
        } else if (tipoValor === "presenca") {
            sub += ` · ${item.totalPartidas} partidas`;
        } else if (tipoValor === "treino") {
            sub += ` · ${item.totalAcertos} acertos totais`;
        } else if (tipoValor === "turmas") {
            sub = `Média dos ${item.totalJogadores} melhores de ${item.totalTurma} alunos`;
        } else if (tipoValor === "media") {
            sub += ` · 📚 ${Math.round(item.media25).toLocaleString("pt-BR")} · 🎯 ${Math.round(item.media69).toLocaleString("pt-BR")} · ⭐ ${Math.round(item.media010).toLocaleString("pt-BR")}`;
        }
        return sub;
    }

    function hallPosicaoAluno(lista, tipoValor) {
        const nomeAluno = obterNomeSalvoAluno();
        const turmaAluno = obterTurmaSalvaAluno();
        if (!nomeAluno || !turmaAluno) return null;
        if (tipoValor === "turmas") return null;
        if (!lista || !lista.length) return null;
        const idx = lista.findIndex(item =>
            normalizarNome(item.nome) === normalizarNome(nomeAluno) &&
            item.turma === turmaAluno
        );
        if (idx === -1) return null;
        return { posicao: idx + 1, total: lista.length };
    }

    function hallLinhaPosicao(lista, tipoValor) {
        const pos = hallPosicaoAluno(lista, tipoValor);
        if (!pos) {
            return `<div class="hall-card-posicao sem-dados">
                <span class="icone">👤</span>
                <span>Você ainda não tem classificação nesta categoria.</span>
            </div>`;
        }
        if (pos.posicao === 1) {
            return `<div class="hall-card-posicao lider">
                <span class="icone">👑</span>
                <span>Você está em <strong>1º lugar!</strong></span>
            </div>`;
        }
        return `<div class="hall-card-posicao">
            <span class="icone">📊</span>
            <span>Sua posição: <strong>${pos.posicao}º</strong> de ${pos.total}</span>
        </div>`;
    }

    async function renderizarHallDaFama() {
        const container = document.getElementById("hall-fama-conteudo");
        if (!container) return;

        if (hallFamaCache && (Date.now() - hallFamaUltimaAtualizacao) < HALL_FAMA_CACHE_MS) {
            renderizarHallComDados(hallFamaCache);
            return;
        }

        container.innerHTML = `<div class="desempenho-loading">⏳ Carregando os destaques da Copa…</div>`;

        const modUnica = (typeof modalidadeClassificatoriaUnicaAtiva === "function")
            ? modalidadeClassificatoriaUnicaAtiva() : null;

        try {
            const caminhoRecOps = (typeof CAMINHO_CLASSIFICATORIA_RECORDES_OPS !== "undefined")
                ? CAMINHO_CLASSIFICATORIA_RECORDES_OPS
                : "copaV2/recordes_operacoes";
            const [snapHall, turmaInfo, snapRecordesOps, tamanhosTurmas] = await Promise.all([
                database.ref(CAMINHO_HALL_RESUMO).once("value"),
                (modoEventoAtual !== "olimpiadas" && !modUnica)
                    ? calcularMediasTop4Turmas("0-10").catch(() => null)
                    : Promise.resolve(null),
                database.ref(caminhoRecOps).once("value").catch(() => null),
                (typeof obterTamanhosTurmas === "function") ? obterTamanhosTurmas() : Promise.resolve({})
            ]);

            const dadosHall = snapHall.val() || {};
            const destaques = { medalhas: [], estrelas: [], album: [], mapa: [], velocidade: [], acertos: [], maratonista: [], presenca: [], treino: [], media: [] };

            Object.values(dadosHall).forEach(aluno => {
                if (!aluno || !aluno.nome) return;

                destaques.medalhas.push(aluno);
                destaques.estrelas.push(aluno);
                destaques.album.push(aluno);
                destaques.mapa.push(aluno);
                destaques.velocidade.push(aluno);
                destaques.acertos.push(aluno);
                destaques.maratonista.push(aluno);
                destaques.presenca.push(aluno);
                destaques.treino.push(aluno);
                destaques.media.push(aluno);
            });

            destaques.medalhas.sort((a, b) => b.qtdMedalhas - a.qtdMedalhas);
            destaques.estrelas.sort((a, b) => b.qtdEstrelas - a.qtdEstrelas);
            destaques.album.sort((a, b) => b.scoreAlbum - a.scoreAlbum || b.qtdMedalhas - a.qtdMedalhas);
            destaques.mapa.sort((a, b) => b.pctMapa - a.pctMapa || b.dominadas - a.dominadas);
            destaques.velocidade.sort((a, b) => b.maxTemposRapidosPerfeito - a.maxTemposRapidosPerfeito || a.melhorTempoPerfeito - b.melhorTempoPerfeito);
            destaques.acertos.sort((a, b) => b.totalAcertos - a.totalAcertos);
            destaques.maratonista.sort((a, b) => b.totalPartidas - a.totalPartidas);
            destaques.presenca.sort((a, b) => b.diasDistintos - a.diasDistintos || b.totalPartidas - a.totalPartidas);
            destaques.treino.sort((a, b) => b.treinosFocados - a.treinosFocados || b.totalAcertos - a.totalAcertos);

            let listaMedia = [];
            if (!modUnica) {
                try { listaMedia = await obterRankingMediaGeralCombinada(null); } catch(e) {}
            }
            destaques.media = listaMedia;

            const mestresEmJornada = await calcularMestresMapa(destaques.mapa);

            hallFamaCache = {
                medalhas:     destaques.medalhas,
                estrelas:     destaques.estrelas,
                album:        destaques.album,
                mapa:         destaques.mapa,
                mestres:      mestresEmJornada.mestres,
                emJornada:    mestresEmJornada.emJornada,
                velocidade:   destaques.velocidade,
                acertos:      destaques.acertos,
                maratonista:  destaques.maratonista,
                presenca:     destaques.presenca,
                treino:       destaques.treino,
                media:        destaques.media,
                turmas:       turmaInfo ? turmaInfo.ranking : [],
                minhaTurmaTurmas: turmaInfo ? turmaInfo.minhaTurma : null,
                minimoTurma:  turmaInfo ? turmaInfo.minimo : MIN_ALUNOS_RANKING_TURMA,
                recordesOps:    (snapRecordesOps && snapRecordesOps.val()) ? snapRecordesOps.val() : {},
                tamanhosTurmas: tamanhosTurmas || {},
                totalAlunos:    Object.keys(dadosHall).length
            };
            hallFamaUltimaAtualizacao = Date.now();
            renderizarHallComDados(hallFamaCache);

        } catch(e) {
            console.warn("Falha ao renderizar Hall da Fama:", e);
            container.innerHTML = `<div class="desempenho-empty-msg">Não foi possível carregar o Hall da Fama agora.<br>Tente novamente em alguns instantes.</div>`;
        }
    }

    function renderizarHallComDados(dados) {
        const container = document.getElementById("hall-fama-conteudo");
        if (!container) return;
        const nomeAluno = obterNomeSalvoAluno();
        const turmaAluno = obterTurmaSalvaAluno();
        const ehVoceStyle = 'border-color: var(--neon-green); box-shadow: 0 0 12px rgba(16,185,129,.4);';

        const modUnica = (typeof modalidadeClassificatoriaUnicaAtiva === "function")
            ? modalidadeClassificatoriaUnicaAtiva() : null;

        const buildCard = (titulo, subtitulo, iconeTitulo, lista, tipoValor) => {
            if (!lista || lista.length === 0) {
                return `<div class="hall-card">
                    <div class="hall-card-titulo"><span class="icone">${iconeTitulo}</span> ${titulo}</div>
                    <div class="hall-card-sub">${subtitulo}</div>
                    <div class="hall-vazio">Nenhum aluno nesta categoria ainda.<br>Seja o primeiro a se destacar!</div>
                </div>`;
            }

            const top3 = lista.slice(0, 3);
            const itensHtml = top3.map((item, i) => {
                const pos = i + 1;
                const medal = pos === 1 ? "🥇" : pos === 2 ? "🥈" : "🥉";
                const ehVoce = nomeAluno && turmaAluno &&
                    normalizarNome(item.nome) === normalizarNome(nomeAluno) &&
                    item.turma === turmaAluno;

                return `<li class="hall-item" ${ehVoce ? `style="${ehVoceStyle}"` : ""}>
                    <span class="hall-item-pos">${medal}</span>
                    <span class="hall-item-nome">${escaparHtml(obterNomePublico(item.nome))}${ehVoce ? ' <span style="color:var(--neon-green);font-weight:800;">← Você</span>' : ''}<small>${hallFormatarSubLinha(item, tipoValor)}</small></span>
                    <span class="hall-item-valor">${hallFormatarValor(item, tipoValor)}</span>
                </li>`;
            }).join("");

            const linhaPosicao = hallLinhaPosicao(lista, tipoValor);

            return `<div class="hall-card">
                <div class="hall-card-titulo"><span class="icone">${iconeTitulo}</span> ${titulo}</div>
                <div class="hall-card-sub">${subtitulo}</div>
                <ul class="hall-lista">${itensHtml}</ul>
                ${linhaPosicao}
            </div>`;
        };

        let html = "";
        html += buildCard("Mais Medalhas", "Quem colecionou o maior número de medalhas no Álbum.", "🏅", dados.medalhas, "medalhas");
        html += buildCard("Mais Estrelas", "Quem acumulou mais estrelas — as medalhas raras valem mais.", "⭐", dados.estrelas, "estrelas");
        html += buildCard("Álbum de Elite", "Raridade das medalhas + bônus por seções completas.", "💎", dados.album, "album");
        html += buildCard("Maior Mapa Verde", "Quem dominou mais operações do mapa (90% de acerto em 5+ tentativas).", "🗺️", dados.mapa, "mapa");
        html += buildCard("Mestre da Velocidade", "Quem acertou 20/20 e deu mais respostas em até 1 segundo.", "🏆", dados.velocidade, "velocidade");
        
        html += buildCard("Presença VIP", "Quem jogou em mais dias diferentes.", "📅", dados.presenca, "presenca");
        html += buildCard("Mestre do Treino", "Quem mais completou treinos identificados.", "🧠", dados.treino, "treino");

        if (modoEventoAtual !== "olimpiadas") {
            html += buildCard("Total de Acertos", "Soma de todos os acertos acumulados.", "✅", dados.acertos, "acertos");
            html += buildCard("Maratonista da Copa", "Quem jogou o maior número de partidas.", "🏃", dados.maratonista, "maratonista");
            if (!modUnica) {
                html += buildCard("Média Consistente", "Quem mantém a maior média geral somando as 3 modalidades.", "📊", dados.media, "media");
            }
        }

        const minimo = dados.minimoTurma || MIN_ALUNOS_RANKING_TURMA;
        const minhaTurmaTurmas = dados.minhaTurmaTurmas;

        if (modoEventoAtual !== "olimpiadas" && !modUnica) {
            if (dados.turmas && dados.turmas.length > 0) {
                const top3 = dados.turmas.slice(0, 3);
                const itensHtml = top3.map((t, i) => {
                    const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : "🥉";
                    const ehMinha = turmaAluno && t.turma === turmaAluno;
                    return `<li class="hall-item" ${ehMinha ? `style="${ehVoceStyle}"` : ""}>
                        <span class="hall-item-pos">${medal}</span>
                        <span class="hall-item-nome">Turma ${escaparHtml(t.turma)}${ehMinha ? ' <span style="color:var(--neon-green);font-weight:800;">← Sua</span>' : ''}<small>${hallFormatarSubLinha(t, "turmas")}</small></span>
                        <span class="hall-item-valor">${hallFormatarValor(t, "turmas")}</span>
                    </li>`;
                }).join("");
                html += `<div class="hall-card">
                    <div class="hall-card-titulo"><span class="icone">🏫</span> Turma de Elite</div>
                    <div class="hall-card-sub">Turma com a melhor média dos 4 melhores alunos. Mínimo de <strong>${minimo} alunos</strong>.</div>
                    <ul class="hall-lista">${itensHtml}</ul>
                    ${minhaTurmaTurmas ? renderizarAvisoTurmaFora(minhaTurmaTurmas, "0-10") : ""}
                </div>`;
            } else {
                html += `<div class="hall-card"><div class="hall-card-titulo"><span class="icone">🏫</span> Turma de Elite</div><div class="hall-card-sub">Turma com a melhor média dos 4 melhores alunos.</div><div class="hall-vazio">Nenhuma turma tem <strong>${minimo} alunos</strong> com resultado ainda.</div>${minhaTurmaTurmas ? renderizarAvisoTurmaFora(minhaTurmaTurmas, "0-10") : ""}</div>`;
            }
        }
if (typeof _renderCardTurmasMapaVerdeHtml === "function") {
            html += _renderCardTurmasMapaVerdeHtml(
                dados.mapa || [],
                dados.tamanhosTurmas || {},
                turmaAluno,
                "Mapa Verde por Turma (%)",
                "Domínio médio do mapa verde (≥ 90% em 5+ tentativas) por sala."
            );
        }

        if (typeof _renderMuralRecordesClassificatoriaHtml === "function") {
            html += _renderMuralRecordesClassificatoriaHtml(dados.recordesOps || {}, nomeAluno, turmaAluno);
        }

        container.innerHTML = html;
    }

    function _computarRankingTurmasMapaVerde(alunosLista, tamanhosTurmas) {
        const porTurma = new Map();
        (alunosLista || []).forEach(a => {
            const turma = String(a?.turma || "").trim();
            if (!turma || turma === "—") return;
            const pct = Number(a.pctMapa ?? a.pct ?? a.dominadas ?? 0);
            if (!porTurma.has(turma)) porTurma.set(turma, []);
            porTurma.get(turma).push(pct);
        });

        const elegiveis = [];
        const pendentes = {};

        porTurma.forEach((pcts, turma) => {
            const nConfig = Number(tamanhosTurmas && tamanhosTurmas[turma]) || 0;
            const ordenados = pcts.slice().sort((a, b) => b - a);
            const ativos = ordenados.length;

            if (nConfig > 0) {
                const somaTotal = ordenados.reduce((s, v) => s + v, 0);
                const divisor = Math.max(nConfig, ativos);
                const media = Math.min(100, somaTotal / divisor);
                elegiveis.push({
                    turma,
                    media,
                    ativos,
                    divisor,
                    modo: "oficial",
                    subTxt: `${ativos}/${nConfig} alunos ativos · chamada ${nConfig}`
                });
            } else if (ativos >= 5) {
                const top5 = ordenados.slice(0, 5);
                const media = top5.reduce((s, v) => s + v, 0) / 5;
                elegiveis.push({
                    turma,
                    media,
                    ativos,
                    divisor: 5,
                    modo: "top5",
                    subTxt: `Média dos 5 melhores (${ativos} ativos)`
                });
            } else {
                pendentes[turma] = { turma, ativos, faltam: 5 - ativos };
            }
        });

        elegiveis.sort((a, b) => (b.media - a.media) || (b.ativos - a.ativos) || a.turma.localeCompare(b.turma, "pt-BR"));
        return { elegiveis, pendentes };
    }

    function _renderCardTurmasMapaVerdeHtml(alunosLista, tamanhosTurmas, turmaAluno, titulo, subtitulo) {
        const { elegiveis, pendentes } = _computarRankingTurmasMapaVerde(alunosLista, tamanhosTurmas);
        const turmaStr = turmaAluno ? String(turmaAluno).trim() : null;
        const ehVoceStyle = 'border-color: var(--neon-green); box-shadow: 0 0 12px rgba(16,185,129,.4);';

        let bodyHtml = "";
        if (!elegiveis.length) {
            bodyHtml = `<div class="hall-vazio">Nenhuma turma atingiu 5 participantes ainda (ou tamanho configurado pelo professor).</div>`;
        } else {
            bodyHtml = `<ul class="hall-lista">${elegiveis.slice(0, 5).map((t, i) => {
                const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}º`;
                const ehMinha = turmaStr && t.turma === turmaStr;
                const mediaTxt = t.media.toFixed(1).replace(".", ",") + "%";
                return `<li class="hall-item" ${ehMinha ? `style="${ehVoceStyle}"` : ""}>
                    <span class="hall-item-pos">${medal}</span>
                    <span class="hall-item-nome">Turma ${escaparHtml(t.turma)}${ehMinha ? ' <span style="color:var(--neon-green);font-weight:800;">← Sua</span>' : ''}<small>${escaparHtml(t.subTxt)}</small></span>
                    <span class="hall-item-valor" style="color:var(--neon-green);">${mediaTxt}</span>
                </li>`;
            }).join("")}</ul>`;
        }

        let posHtml = "";
        if (turmaStr) {
            const idx = elegiveis.findIndex(t => t.turma === turmaStr);
            if (idx === 0) {
                posHtml = `<div class="hall-card-posicao lider"><span class="icone">👑</span><span>Sua turma lidera o Mapa Verde com <strong>${elegiveis[0].media.toFixed(1).replace(".", ",")}%</strong>!</span></div>`;
            } else if (idx > 0) {
                posHtml = `<div class="hall-card-posicao"><span class="icone">📊</span><span>Sua turma: <strong>${idx + 1}º</strong> de ${elegiveis.length} · <strong>${elegiveis[idx].media.toFixed(1).replace(".", ",")}%</strong></span></div>`;
            } else if (pendentes[turmaStr]) {
                const p = pendentes[turmaStr];
                posHtml = `<div class="hall-card-posicao sem-dados"><span class="icone">⏳</span><span>Turma ${escaparHtml(turmaStr)} tem <strong>${p.ativos}</strong> aluno(s). Faltam <strong>${p.faltam}</strong> para o Top 5!</span></div>`;
            } else {
                posHtml = `<div class="hall-card-posicao sem-dados"><span class="icone">👤</span><span>Sua turma ainda não tem registros no mapa verde.</span></div>`;
            }
        }

        return `
            <div class="hall-card">
                <div class="hall-card-titulo"><span class="icone">🏫</span> ${escaparHtml(titulo)}</div>
                <div class="hall-card-sub">${escaparHtml(subtitulo)}</div>
                ${bodyHtml}
                ${posHtml}
            </div>
        `;
    }

    let _muralClassifOpSelecionada = null;

    function _formatarNomeCurtoMuralClassif(nome) {
        const pub = (typeof obterNomePublico === "function") ? obterNomePublico(nome) : String(nome || "");
        const partes = pub.trim().split(/\s+/).filter(Boolean);
        if (!partes.length) return "";
        if (partes.length === 1) return partes[0].slice(0, 9);
        return `${partes[0].slice(0, 8)} ${partes[partes.length - 1].charAt(0).toUpperCase()}.`;
    }

    function _renderizarDetalheCelulaMuralClassifHtml(opKey, recordesObj) {
        if (!opKey) {
            return `<div style="font-size:12px; color:var(--text-muted); text-align:center; padding:8px;">👆 Toque em qualquer quadradinho da grade para ver o dono do recorde na Classificatória!</div>`;
        }
        const [a, b] = opKey.split("x").map(Number);
        const reg = recordesObj ? recordesObj[opKey] : null;
        if (!reg || !reg.nome) {
            return `<div style="font-size:12.5px; color:#cbd5e1; text-align:center; padding:8px;">
                ⚪ <strong>${a} × ${b} = ${a * b}</strong> ainda não tem recordista oficial na Copa!<br>
                <small style="color:var(--text-muted);">Complete uma partida oficial com ≥ 80% de acerto para conquistar essa casa.</small>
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
                <div>Partida Oficial (Copa)</div>
                <div>${escaparHtml(modNome)}</div>
            </div>
        </div>`;
    }

    function selecionarCelulaMuralClassificatoria(opKey) {
        _muralClassifOpSelecionada = opKey;
        const detalheEl = document.getElementById("mural-op-classif-detalhe-box");
        if (detalheEl) {
            const recObj = (typeof hallFamaCache !== "undefined" && hallFamaCache && hallFamaCache.recordesOps) ? hallFamaCache.recordesOps : {};
            detalheEl.innerHTML = _renderizarDetalheCelulaMuralClassifHtml(opKey, recObj);
        }
        document.querySelectorAll("#mural-ops-classif-grid .mural-op-classif-cel").forEach(td => {
            td.style.outline = (td.dataset.op === opKey) ? "2px solid #38bdf8" : "";
            td.style.outlineOffset = (td.dataset.op === opKey) ? "-2px" : "";
        });
    }

function _renderMuralRecordesClassificatoriaHtml(recordesObj, nomeAluno, turmaAluno) {
    const porAtleta = new Map();
    let totalOcupadas = 0;

    for (let a = 1; a <= 10; a++) {
        for (let b = 1; b <= 10; b++) {
            const opKey = `${a}x${b}`;
            const reg = recordesObj ? recordesObj[opKey] : null;
            if (!reg || !reg.nome || !reg.tempoMs) continue;
            totalOcupadas++;
            const turma = String(reg.turma || "").trim();
            const key = `${normalizarNome(reg.nome)}__${turma}`;
            if (!porAtleta.has(key)) {
                porAtleta.set(key, { nome: reg.nome, turma, qtd: 0, somaTempoMs: 0 });
            }
            const entry = porAtleta.get(key);
            entry.qtd++;
            entry.somaTempoMs += Number(reg.tempoMs) || 0;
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

    const normNomeAluno = nomeAluno ? normalizarNome(nomeAluno) : null;
    const turmaStrAluno = turmaAluno ? String(turmaAluno).trim() : null;
    const ehVoceStyle = 'border-color: var(--neon-green); box-shadow: 0 0 12px rgba(16,185,129,.4);';

    let rankingHtml = "";
    if (!ranking.length) {
        rankingHtml = `<div class="hall-vazio">Nenhum recorde por operação registrado ainda.<br>Complete uma partida oficial com ≥ 80% de acerto para estrear aqui!</div>`;
    } else {
        const top3 = ranking.slice(0, 5);
        const itensHtml = top3.map((item, i) => {
            const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}º`;
            const ehVoce = normNomeAluno && turmaStrAluno &&
                normalizarNome(item.nome) === normNomeAluno &&
                item.turma === turmaStrAluno;
            const medStr = (item.mediaTempoMs / 1000).toFixed(2);
            return `<li class="hall-item" ${ehVoce ? `style="${ehVoceStyle}"` : ""}>
                <span class="hall-item-pos">${medal}</span>
                <span class="hall-item-nome">${escaparHtml(obterNomePublico(item.nome))}${ehVoce ? ' <span style="color:var(--neon-green);font-weight:800;">← Você</span>' : ''}<small>Turma ${escaparHtml(item.turma)} · ${item.qtd}/100 operações · média ${medStr}s</small></span>
                <span class="hall-item-valor" style="color:var(--neon-gold);">${item.pct}%</span>
            </li>`;
        }).join("");

        let posMeu = `<div class="hall-card-posicao sem-dados"><span class="icone">👤</span><span>Você ainda não detém recordes no mapa de velocidade (0%).</span></div>`;
        if (normNomeAluno && turmaStrAluno) {
            const idx = ranking.findIndex(item => normalizarNome(item.nome) === normNomeAluno && item.turma === turmaStrAluno);
            if (idx === 0) {
                posMeu = `<div class="hall-card-posicao lider"><span class="icone">👑</span><span>Você é o <strong>1º Dono do Mapa!</strong> Domina <strong>${ranking[0].pct}%</strong> (${ranking[0].qtd}/100)</span></div>`;
            } else if (idx > 0) {
                posMeu = `<div class="hall-card-posicao"><span class="icone">📊</span><span>Sua posição: <strong>${idx + 1}º</strong> de ${ranking.length} · <strong>${ranking[idx].pct}%</strong> (${ranking[idx].qtd}/100)</span></div>`;
            }
        }
        const linhaLivreAlunos = (totalOcupadas < 100)
            ? `<li class="hall-item" style="opacity:0.85; border:1px dashed rgba(148,163,184,0.35); background:rgba(15,23,42,0.4);">
                <span class="hall-item-pos" style="font-size:13px; opacity:0.7;">⚪</span>
                <span class="hall-item-nome" style="color:var(--text-muted);">Sem Recordista <small>${100 - totalOcupadas}/100 operações livres para conquista</small></span>
                <span class="hall-item-valor" style="color:var(--text-muted); font-weight:800;">${100 - totalOcupadas}%</span>
            </li>`
            : "";
        rankingHtml = `<ul class="hall-lista">${itensHtml}${linhaLivreAlunos}</ul>${posMeu}`;
    }

    const cardDominio = `
        <div class="hall-card">
            <div class="hall-card-titulo"><span class="icone">👑</span> Donos do Mapa em Velocidade (%)</div>
            <div class="hall-card-sub">Percentual das 100 operações (1×1 a 10×10) com menor tempo em partidas oficiais (≥ 80% acerto · ${totalOcupadas}/100 conquistadas).</div>
            ${rankingHtml}
        </div>
    `;

    let tabela = `<table id="mural-ops-classif-grid" class="mapa-grid" style="min-width:640px;"><thead><tr><th></th>`;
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
                const nomeCurto = _formatarNomeCurtoMuralClassif(reg.nome);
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

            const outline = (_muralClassifOpSelecionada === opKey) ? "outline:2px solid #38bdf8; outline-offset:-2px;" : "";
            tabela += `<td class="mural-op-classif-cel" data-op="${opKey}" onclick="selecionarCelulaMuralClassificatoria('${opKey}')" style="cursor:pointer; padding:4px 2px; text-align:center; background:${bg}; border:1px solid ${bd}; border-radius:6px; vertical-align:middle; ${outline}" title="${temReg ? `${a}×${b}: ${(Number(reg.tempoMs)/1000).toFixed(2)}s (${escaparHtml(reg.nome)})` : `${a}×${b}: sem recorde`}">${conteudo}</td>`;
        }
        tabela += `</tr>`;
    }
    tabela += `</tbody></table>`;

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

    let htmlTurmasVel = `<div class="hall-vazio">Nenhuma turma conquistou recordes no Mural ainda.</div>`;
    let posTurmaVel = "";
    const linhaTurmaLivre = (totalOcupadas < 100)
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
        }).join("")}${linhaTurmaLivre}</ul>`;

        if (turmaStrAluno) {
            const idx = rankTurmasVel.findIndex(t => t.turma === turmaStrAluno);
            if (idx === 0) {
                posTurmaVel = `<div class="hall-card-posicao lider"><span class="icone">👑</span><span>Sua turma lidera a Velocidade com <strong>${rankTurmasVel[0].pct}%</strong> do mural!</span></div>`;
            } else if (idx > 0) {
                posTurmaVel = `<div class="hall-card-posicao"><span class="icone">📊</span><span>Sua turma: <strong>${idx + 1}º</strong> de ${rankTurmasVel.length} · <strong>${rankTurmasVel[idx].pct}%</strong> (${rankTurmasVel[idx].qtd}/100)</span></div>`;
            } else {
                posTurmaVel = `<div class="hall-card-posicao sem-dados"><span class="icone">👤</span><span>Sua turma ainda não possui casas no Mural (0%).</span></div>`;
            }
        }
    }

    const cardTurmasVelocidade = `
        <div class="hall-card">
            <div class="hall-card-titulo"><span class="icone">🏫</span> Turmas na Velocidade (%)</div>
            <div class="hall-card-sub">Percentual das 100 casas do Mural da Classificatória dominadas por cada turma (${totalOcupadas}/100 ocupadas).</div>
            ${htmlTurmasVel}
            ${posTurmaVel}
        </div>
    `;

    const cardMural = `
        <div class="hall-card" style="grid-column: 1 / -1;">
            <div class="hall-card-titulo"><span class="icone">⚡</span> Mural de Velocidade 10×10 (Classificatória)</div>
            <div class="hall-card-sub">Menor tempo registrado em partidas oficiais completas (≥ 80% de acerto). Toque em uma conta para ver os detalhes.</div>
            <div style="display:flex; gap:10px; flex-wrap:wrap; margin:8px 0 10px; font-size:11px; color:#cbd5e1;">
                <span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:rgba(251,191,36,0.45);border:1px solid #fbbf24;margin-right:4px;"></span>Seu recorde</span>
                <span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:rgba(56,189,248,0.28);border:1px solid #38bdf8;margin-right:4px;"></span>Recorde de colega</span>
                <span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:rgba(15,23,42,0.7);border:1px solid rgba(148,163,184,0.3);margin-right:4px;"></span>Sem dono ainda</span>
            </div>
            <div id="mural-op-classif-detalhe-box" style="background:rgba(15,23,42,0.65); border:1px solid rgba(56,189,248,0.28); border-radius:10px; padding:10px 12px; margin-bottom:10px;">
                ${_renderizarDetalheCelulaMuralClassifHtml(_muralClassifOpSelecionada, recordesObj)}
            </div>
            <div class="mapa-grid-wrapper">${tabela}</div>
        </div>
    `;

    return cardDominio + cardTurmasVelocidade + cardMural;
}

    let _hallLivreCache = null;
    let _hallLivreCacheEm = 0;
    const HALL_LIVRE_CACHE_MS = 45000;
    let _muralLivreOpSelecionada = null;

    async function abrirHallDaFamaArenaLivre(forcarReload = false) {
        if (typeof mostrarTela === "function") mostrarTela("tela-hall-livre");
        await renderizarHallDaFamaArenaLivre(forcarReload);
    }

    function _formatarNomeDeChaveLivre(chave) {
        const [nRaw, tRaw] = String(chave || "").split("|");
        const nomeBonito = (nRaw || "Atleta").trim().replace(/\b\w/g, c => c.toUpperCase());
        return { nome: nomeBonito, turma: (tRaw || "—").trim() };
    }

    function _extrairVerdesPorAlunoDeMapaMod(mapaAlunos, verdesPorChave, tentPorChave) {
        Object.entries(mapaAlunos || {}).forEach(([chaveAluno, modsObj]) => {
            if (!modsObj || typeof modsObj !== "object") return;
            if (!verdesPorChave[chaveAluno]) verdesPorChave[chaveAluno] = new Set();
            if (!tentPorChave[chaveAluno]) tentPorChave[chaveAluno] = 0;

            Object.values(modsObj).forEach(opsObj => {
                if (!opsObj || typeof opsObj !== "object") return;
                Object.entries(opsObj).forEach(([opKey, val]) => {
                    const h = normalizarHistoricoOperacao(val);
                    if (!h.length) return;
                    tentPorChave[chaveAluno] += h.length;
                    if (estadoDaOperacao(h) === "verde") {
                        verdesPorChave[chaveAluno].add(opKey);
                    }
                });
            });
        });
    }

    function _extrairVerdesPorAlunoDeMapaSimples(mapaAlunos, verdesPorChave, tentPorChave) {
        Object.entries(mapaAlunos || {}).forEach(([chaveAluno, opsObj]) => {
            if (!opsObj || typeof opsObj !== "object") return;
            if (!verdesPorChave[chaveAluno]) verdesPorChave[chaveAluno] = new Set();
            if (!tentPorChave[chaveAluno]) tentPorChave[chaveAluno] = 0;

            Object.entries(opsObj).forEach(([opKey, val]) => {
                const h = normalizarHistoricoOperacao(val);
                if (!h.length) return;
                tentPorChave[chaveAluno] += h.length;
                if (estadoDaOperacao(h) === "verde") {
                    verdesPorChave[chaveAluno].add(opKey);
                }
            });
        });
    }

    function _renderizarDetalheCelulaMuralLivreHtml(opKey, recordesObj) {
        if (!opKey) {
            return `<div style="font-size:12px; color:var(--text-muted); text-align:center; padding:8px;">👆 Toque em qualquer quadradinho da grade para ver de qual evento veio o recorde absoluto!</div>`;
        }
        const [a, b] = opKey.split("x").map(Number);
        const reg = recordesObj ? recordesObj[opKey] : null;
        if (!reg || !reg.nome) {
            return `<div style="font-size:12.5px; color:#cbd5e1; text-align:center; padding:8px;">
                ⚪ <strong>${a} × ${b} = ${a * b}</strong> ainda não tem recordista oficial em nenhum dos 3 eventos!<br>
                <small style="color:var(--text-muted);">Jogue Copa, Olimpíadas ou Maratona com ≥ 80% de acerto para conquistar essa casa.</small>
            </div>`;
        }
        const nomeExibido = obterNomePublico(reg.nome);
        const tempoStr = (Number(reg.tempoMs) / 1000).toFixed(2);
        return `<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding:4px 2px;">
            <div>
                <div style="font-size:14px; font-weight:900; color:#fde047;">👑 ${a} × ${b} = ${a * b} · ${tempoStr}s</div>
                <div style="font-size:12.5px; color:#f8fafc; margin-top:2px;">Recordista: <strong>${escaparHtml(nomeExibido)}</strong> <small style="color:var(--text-muted);">(Turma ${escaparHtml(reg.turma)})</small></div>
            </div>
            <div style="font-size:11.5px; font-weight:800; color:#e9d5ff; background:rgba(168,85,247,0.22); border:1px solid rgba(168,85,247,0.45); padding:4px 10px; border-radius:999px;">
                ${escaparHtml(reg._eventoIcone)} ${escaparHtml(reg._eventoLabel)}
            </div>
        </div>`;
    }

    function selecionarCelulaMuralArenaLivre(opKey) {
        _muralLivreOpSelecionada = opKey;
        const detalheEl = document.getElementById("mural-op-livre-detalhe-box");
        if (detalheEl) {
            const recObj = (_hallLivreCache && _hallLivreCache.recordesUnificados) ? _hallLivreCache.recordesUnificados : {};
            detalheEl.innerHTML = _renderizarDetalheCelulaMuralLivreHtml(opKey, recObj);
        }
        document.querySelectorAll("#mural-ops-livre-grid .mural-op-livre-cel").forEach(td => {
            td.style.outline = (td.dataset.op === opKey) ? "2px solid #a855f7" : "";
            td.style.outlineOffset = (td.dataset.op === opKey) ? "-2px" : "";
        });
    }

async function renderizarHallDaFamaArenaLivre(forcarReload = false) {
        const container = document.getElementById("hall-livre-conteudo");
        if (!container) return;

        if (!forcarReload && _hallLivreCache && (Date.now() - _hallLivreCacheEm) < HALL_LIVRE_CACHE_MS) {
            _renderizarConteudoHallLivreComDados(container, _hallLivreCache);
            return;
        }

        container.innerHTML = `<div class="desempenho-loading">⏳ Unificando mapas e recordes da Copa, Olimpíadas e Maratona…</div>`;

        try {
            const caminhoClassifOps = (typeof CAMINHO_CLASSIFICATORIA_RECORDES_OPS !== "undefined")
                ? CAMINHO_CLASSIFICATORIA_RECORDES_OPS : "copaV2/recordes_operacoes";
            const caminhoOlimpOps = (typeof CAMINHO_OLIMPIADAS_RECORDES_OPS !== "undefined")
                ? CAMINHO_OLIMPIADAS_RECORDES_OPS : "copa_olimpiadas/recordes_operacoes";
            const caminhoMapaOlimp = (typeof CAMINHO_OLIMPIADAS_MAPA !== "undefined")
                ? CAMINHO_OLIMPIADAS_MAPA : "copa_olimpiadas/mapaTabuadas";

            const eventoMaratonaId = (typeof _obterEventoMaratonaMaisRecenteId === "function")
                ? await _obterEventoMaratonaMaisRecenteId()
                : null;

            const [
                snapHallResumo,
                snapMapaClassif,
                snapMapaOlimp,
                snapMapaMaratona,
                snapRecClassif,
                snapRecOlimp,
                snapRecMaratona,
                tamanhosTurmas
            ] = await Promise.all([
                database.ref(CAMINHO_HALL_RESUMO).once("value").catch(() => null),
                database.ref(CAMINHO_MAPA_TABUADAS).once("value").catch(() => null),
                database.ref(caminhoMapaOlimp).once("value").catch(() => null),
                eventoMaratonaId ? database.ref(`copa_maratona/eventos/${eventoMaratonaId}/mapas`).once("value").catch(() => null) : Promise.resolve(null),
                database.ref(caminhoClassifOps).once("value").catch(() => null),
                database.ref(caminhoOlimpOps).once("value").catch(() => null),
                eventoMaratonaId ? database.ref(`copa_maratona/eventos/${eventoMaratonaId}/recordes_operacoes`).once("value").catch(() => null) : Promise.resolve(null),
                (typeof obterTamanhosTurmas === "function") ? obterTamanhosTurmas() : Promise.resolve({})
            ]);

            const hallResumo = (snapHallResumo && snapHallResumo.val()) || {};
            const mapaClassif = (snapMapaClassif && snapMapaClassif.val()) || {};
            const mapaOlimp = (snapMapaOlimp && snapMapaOlimp.val()) || {};
            const mapaMaratona = (snapMapaMaratona && snapMapaMaratona.val()) || {};

            const recClassif = (snapRecClassif && snapRecClassif.val()) || {};
            const recOlimp = (snapRecOlimp && snapRecOlimp.val()) || {};
            const recMaratona = (snapRecMaratona && snapRecMaratona.val()) || {};

            // 1) Fusão do Mapa Verde (1x1..10x10)
            const verdesPorChave = {};
            const tentPorChave = {};
            _extrairVerdesPorAlunoDeMapaMod(mapaClassif, verdesPorChave, tentPorChave);
            _extrairVerdesPorAlunoDeMapaMod(mapaOlimp, verdesPorChave, tentPorChave);
            _extrairVerdesPorAlunoDeMapaSimples(mapaMaratona, verdesPorChave, tentPorChave);

            const todosAlunosMapaVerde = Object.keys(verdesPorChave).map(chave => {
                const resumoAluno = hallResumo[chave];
                const parsed = _formatarNomeDeChaveLivre(chave);
                const dominadas = verdesPorChave[chave].size;
                return {
                    chave,
                    nome: resumoAluno?.nome || parsed.nome,
                    turma: resumoAluno?.turma || parsed.turma,
                    dominadas,
                    pct: dominadas,
                    tentativas: tentPorChave[chave] || 0
                };
            }).filter(x => x.tentativas > 0 || x.dominadas > 0);

            const rankingMapaVerde = todosAlunosMapaVerde.filter(x => x.dominadas > 0).sort((a, b) =>
                (b.dominadas - a.dominadas) ||
                (b.tentativas - a.tentativas) ||
                String(a.nome).localeCompare(String(b.nome), "pt-BR")
            );

            // 2) Fusão do Mural de Velocidade (1x1..10x10 — menor tempo absoluto)
            const recordesUnificados = {};
            const porAtletaVel = new Map();
            const porTurmaVel = new Map();
            const eventosTotais = { classif: 0, olimp: 0, maratona: 0 };
            let totalOcupadas = 0;

            for (let a = 1; a <= 10; a++) {
                for (let b = 1; b <= 10; b++) {
                    const opKey = `${a}x${b}`;
                    const candidatos = [];
                    if (recClassif[opKey] && Number(recClassif[opKey].tempoMs) >= 300) {
                        candidatos.push({ ...recClassif[opKey], _eventoId: "classif", _eventoIcone: "🏆", _eventoLabel: "Classificatória" });
                    }
                    if (recOlimp[opKey] && Number(recOlimp[opKey].tempoMs) >= 300) {
                        candidatos.push({ ...recOlimp[opKey], _eventoId: "olimp", _eventoIcone: "🏟️", _eventoLabel: "Olimpíadas" });
                    }
                    if (a >= 2 && a <= 9 && recMaratona[opKey] && Number(recMaratona[opKey].tempoMs) >= 300) {
                        candidatos.push({ ...recMaratona[opKey], _eventoId: "maratona", _eventoIcone: "🚧", _eventoLabel: "Maratona" });
                    }
                    if (!candidatos.length) continue;

                    candidatos.sort((x, y) => Number(x.tempoMs) - Number(y.tempoMs));
                    const vencedor = candidatos[0];
                    recordesUnificados[opKey] = vencedor;
                    totalOcupadas++;
                    if (vencedor._eventoId && eventosTotais[vencedor._eventoId] !== undefined) {
                        eventosTotais[vencedor._eventoId]++;
                    }

                    const turma = String(vencedor.turma || "").trim();
                    const keyAt = `${normalizarNome(vencedor.nome)}__${turma}`;
                    if (!porAtletaVel.has(keyAt)) {
                        porAtletaVel.set(keyAt, {
                            nome: vencedor.nome,
                            turma,
                            qtd: 0,
                            qtdClassif: 0,
                            qtdOlimp: 0,
                            qtdMaratona: 0,
                            somaTempoMs: 0
                        });
                    }
                    const entry = porAtletaVel.get(keyAt);
                    entry.qtd++;
                    if (vencedor._eventoId === "classif") entry.qtdClassif++;
                    else if (vencedor._eventoId === "olimp") entry.qtdOlimp++;
                    else if (vencedor._eventoId === "maratona") entry.qtdMaratona++;
                    entry.somaTempoMs += Number(vencedor.tempoMs) || 0;

                    if (turma) {
                        if (!porTurmaVel.has(turma)) {
                            porTurmaVel.set(turma, {
                                turma,
                                qtd: 0,
                                qtdClassif: 0,
                                qtdOlimp: 0,
                                qtdMaratona: 0,
                                somaTempoMs: 0
                            });
                        }
                        const tEntry = porTurmaVel.get(turma);
                        tEntry.qtd++;
                        if (vencedor._eventoId === "classif") tEntry.qtdClassif++;
                        else if (vencedor._eventoId === "olimp") tEntry.qtdOlimp++;
                        else if (vencedor._eventoId === "maratona") tEntry.qtdMaratona++;
                        tEntry.somaTempoMs += Number(vencedor.tempoMs) || 0;
                    }
                }
            }

            const rankingVelocidade = Array.from(porAtletaVel.values()).map(item => ({
                ...item,
                pct: item.qtd,
                mediaTempoMs: item.qtd > 0 ? (item.somaTempoMs / item.qtd) : 999999
            })).sort((a, b) =>
                (b.qtd - a.qtd) ||
                (a.mediaTempoMs - b.mediaTempoMs) ||
                String(a.nome).localeCompare(String(b.nome), "pt-BR")
            );

            const rankingTurmasVelocidade = Array.from(porTurmaVel.values()).map(t => ({
                ...t,
                pct: t.qtd,
                mediaTempoMs: t.qtd > 0 ? (t.somaTempoMs / t.qtd) : 999999
            })).sort((a, b) =>
                (b.qtd - a.qtd) ||
                (a.mediaTempoMs - b.mediaTempoMs) ||
                a.turma.localeCompare(b.turma, "pt-BR")
            );

            _hallLivreCache = {
                todosAlunosMapaVerde,
                rankingMapaVerde,
                rankingVelocidade,
                rankingTurmasVelocidade,
                tamanhosTurmas: tamanhosTurmas || {},
                recordesUnificados,
                eventosTotais,
                totalOcupadas
            };
            _hallLivreCacheEm = Date.now();
            _renderizarConteudoHallLivreComDados(container, _hallLivreCache);
        } catch(e) {
            console.warn("[Hall Arena Livre] Falha ao carregar:", e);
            container.innerHTML = `<div class="desempenho-empty-msg">Não foi possível carregar o Hall da Arena Livre agora.<br>Tente novamente em instantes.</div>`;
        }
    }

function _renderizarConteudoHallLivreComDados(container, dados) {
        const nomeAluno = obterNomeSalvoAluno();
        const turmaAluno = obterTurmaSalvaAluno();
        const normNomeAluno = nomeAluno ? normalizarNome(nomeAluno) : null;
        const turmaStrAluno = turmaAluno ? String(turmaAluno).trim() : null;
        const ehVoceStyle = 'border-color: var(--neon-green); box-shadow: 0 0 12px rgba(16,185,129,.4);';

        // Card 1: Maior Mapa Verde Unificado (Individual)
        let listaVerdeHtml = `<div class="hall-vazio">Nenhuma operação dominada ainda.<br>Pratique em qualquer um dos 3 eventos para conquistar o mapa!</div>`;
        let posVerdeHtml = "";
        if (dados.rankingMapaVerde.length > 0) {
            listaVerdeHtml = `<ul class="hall-lista">${dados.rankingMapaVerde.slice(0, 5).map((item, i) => {
                const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}º`;
                const ehVoce = normNomeAluno && turmaStrAluno && normalizarNome(item.nome) === normNomeAluno && String(item.turma) === turmaStrAluno;
                return `<li class="hall-item" ${ehVoce ? `style="${ehVoceStyle}"` : ""}>
                    <span class="hall-item-pos">${medal}</span>
                    <span class="hall-item-nome">${escaparHtml(obterNomePublico(item.nome))}${ehVoce ? ' <span style="color:var(--neon-green);font-weight:800;">← Você</span>' : ''}<small>Turma ${escaparHtml(item.turma)} · ${item.dominadas}/100 operações verdes</small></span>
                    <span class="hall-item-valor" style="color:var(--neon-green);">${item.pct}%</span>
                </li>`;
            }).join("")}</ul>`;

            if (normNomeAluno && turmaStrAluno) {
                const idx = dados.rankingMapaVerde.findIndex(item => normalizarNome(item.nome) === normNomeAluno && String(item.turma) === turmaStrAluno);
                if (idx === 0) {
                    posVerdeHtml = `<div class="hall-card-posicao lider"><span class="icone">👑</span><span>Você lidera o Mapa Unificado com <strong>${dados.rankingMapaVerde[0].pct}%</strong>!</span></div>`;
                } else if (idx > 0) {
                    posVerdeHtml = `<div class="hall-card-posicao"><span class="icone">📊</span><span>Sua posição: <strong>${idx + 1}º</strong> de ${dados.rankingMapaVerde.length} · <strong>${dados.rankingMapaVerde[idx].pct}%</strong></span></div>`;
                } else {
                    posVerdeHtml = `<div class="hall-card-posicao sem-dados"><span class="icone">👤</span><span>Você ainda não dominou nenhuma operação em verde (0%).</span></div>`;
                }
            }
        }

        const cardMapaVerde = `
            <div class="hall-card">
                <div class="hall-card-titulo"><span class="icone">🗺️</span> Maior Mapa Verde Unificado (%)</div>
                <div class="hall-card-sub">Operações dominadas (≥ 90% em 5+ tentativas) somando Classificatória, Olimpíadas e Maratona.</div>
                ${listaVerdeHtml}
                ${posVerdeHtml}
            </div>
        `;

        // Card 2: Mapa Verde por Turma (%)
        const cardTurmasMapaVerde = _renderCardTurmasMapaVerdeHtml(
            dados.todosAlunosMapaVerde || dados.rankingMapaVerde || [],
            dados.tamanhosTurmas || {},
            turmaStrAluno,
            "Mapa Verde por Turma (%)",
            "Domínio médio do mapa verde unificado por sala (tamanho real da turma ou Top 5)."
        );

        // Card 3: Donos do Mapa em Velocidade (%) (Individual)
        const evTot = dados.eventosTotais || { classif: 0, olimp: 0, maratona: 0 };
        const pctC = Number(evTot.classif) || 0;
        const pctO = Number(evTot.olimp) || 0;
        const pctM = Number(evTot.maratona) || 0;
        const pctLivres = Math.max(0, 100 - (pctC + pctO + pctM));

        let listaVelHtml = `<div class="hall-vazio">Nenhum recorde de velocidade registrado ainda.<br>Complete partidas oficiais com ≥ 80% de precisão!</div>`;
        let posVelHtml = "";
        if (dados.rankingVelocidade.length > 0) {
            listaVelHtml = `<ul class="hall-lista">${dados.rankingVelocidade.slice(0, 5).map((item, i) => {
                const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}º`;
                const ehVoce = normNomeAluno && turmaStrAluno && normalizarNome(item.nome) === normNomeAluno && item.turma === turmaStrAluno;
                const medStr = (item.mediaTempoMs / 1000).toFixed(2);
                const qC = item.qtdClassif || 0;
                const qO = item.qtdOlimp || 0;
                const qM = item.qtdMaratona || 0;
                return `<li class="hall-item" ${ehVoce ? `style="${ehVoceStyle}"` : ""}>
                    <span class="hall-item-pos">${medal}</span>
                    <span class="hall-item-nome">${escaparHtml(obterNomePublico(item.nome))}${ehVoce ? ' <span style="color:var(--neon-green);font-weight:800;">← Você</span>' : ''}<small>Turma ${escaparHtml(item.turma)} · 🏆 ${qC}% · 🏟️ ${qO}% · 🚧 ${qM}% · ${medStr}s</small></span>
                    <span class="hall-item-valor" style="color:var(--neon-gold);">${item.pct}%</span>
                </li>`;
            }).join("")}</ul>`;

if (normNomeAluno && turmaStrAluno) {
                const idx = dados.rankingVelocidade.findIndex(item => normalizarNome(item.nome) === normNomeAluno && item.turma === turmaStrAluno);
                if (idx === 0) {
                    posVelHtml = `<div class="hall-card-posicao lider"><span class="icone">👑</span><span>Você é o <strong>1º Dono do Mapa!</strong> <strong>${meu.pct}%</strong> (🏆 ${meu.qtdClassif || 0}% · 🏟️ ${meu.qtdOlimp || 0}% · 🚧 ${meu.qtdMaratona || 0}%)</span></div>`;
                } else if (idx > 0) {
                    posVelHtml = `<div class="hall-card-posicao"><span class="icone">📊</span><span>Sua posição: <strong>${idx + 1}º</strong> de ${dados.rankingVelocidade.length} · <strong>${meu.pct}%</strong> (🏆 ${meu.qtdClassif || 0}% · 🏟️ ${meu.qtdOlimp || 0}% · 🚧 ${meu.qtdMaratona || 0}%)</span></div>`;
                } else {
                    posVelHtml = `<div class="hall-card-posicao sem-dados"><span class="icone">👤</span><span>Você ainda não detém recordes de velocidade (0%).</span></div>`;
                }
            }
        }

        const linhaLivreLivreAlunos = (dados.totalOcupadas < 100)
            ? `<li class="hall-item" style="opacity:0.85; border:1px dashed rgba(148,163,184,0.35); background:rgba(15,23,42,0.4);">
                <span class="hall-item-pos" style="font-size:13px; opacity:0.7;">⚪</span>
                <span class="hall-item-nome" style="color:var(--text-muted);">Sem Recordista <small>${100 - dados.totalOcupadas}/100 operações livres nos 3 eventos</small></span>
                <span class="hall-item-valor" style="color:var(--text-muted); font-weight:800;">${100 - dados.totalOcupadas}%</span>
            </li>`
            : "";

        const cardVelocidade = `
            <div class="hall-card">
                <div class="hall-card-titulo"><span class="icone">👑</span> Donos da Velocidade (%)</div>
                <div class="hall-card-sub">Percentual das 100 operações com menor tempo absoluto somando os 3 eventos (${dados.totalOcupadas}/100 conquistadas).</div>
                ${dados.rankingVelocidade.length > 0 ? `<ul class="hall-lista">${dados.rankingVelocidade.slice(0, 5).map((item, i) => {
                    const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}º`;
                    const ehVoce = normNomeAluno && turmaStrAluno && normalizarNome(item.nome) === normNomeAluno && item.turma === turmaStrAluno;
                    const medStr = (item.mediaTempoMs / 1000).toFixed(2);
                    const qC = item.qtdClassif || 0;
                    const qO = item.qtdOlimp || 0;
                    const qM = item.qtdMaratona || 0;
                    return `<li class="hall-item" ${ehVoce ? `style="${ehVoceStyle}"` : ""}>
                        <span class="hall-item-pos">${medal}</span>
                        <span class="hall-item-nome">${escaparHtml(obterNomePublico(item.nome))}${ehVoce ? ' <span style="color:var(--neon-green);font-weight:800;">← Você</span>' : ''}<small>Turma ${escaparHtml(item.turma)} · 🏆 ${qC}% · 🏟️ ${qO}% · 🚧 ${qM}% · ${medStr}s</small></span>
                        <span class="hall-item-valor" style="color:var(--neon-gold);">${item.pct}%</span>
                    </li>`;
                }).join("")}${linhaLivreLivreAlunos}</ul>` : listaVelHtml}
                ${posVelHtml}
            </div>
        `;

        // Card 4: Turmas na Velocidade (%)
        const rankTurmasVel = dados.rankingTurmasVelocidade || [];
        let htmlTurmasVel = `<div class="hall-vazio">Nenhuma turma conquistou recordes no Mural ainda.</div>`;
        let posTurmasVel = "";
        const linhaTurmaLivreLivre = (dados.totalOcupadas < 100)
            ? `<li class="hall-item" style="opacity:0.85; border:1px dashed rgba(148,163,184,0.35); background:rgba(15,23,42,0.4);">
                <span class="hall-item-pos" style="font-size:13px; opacity:0.7;">⚪</span>
                <span class="hall-item-nome" style="color:var(--text-muted);">Sem Recordista <small>${100 - dados.totalOcupadas}/100 operações ainda sem turma dona</small></span>
                <span class="hall-item-valor" style="color:var(--text-muted); font-weight:800;">${100 - dados.totalOcupadas}%</span>
            </li>`
            : "";

        if (rankTurmasVel.length > 0) {
            htmlTurmasVel = `<ul class="hall-lista">${rankTurmasVel.slice(0, 5).map((t, i) => {
                const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}º`;
                const ehMinha = turmaStrAluno && t.turma === turmaStrAluno;
                const medStr = (t.mediaTempoMs / 1000).toFixed(2);
                return `<li class="hall-item" ${ehMinha ? `style="${ehVoceStyle}"` : ""}>
                    <span class="hall-item-pos">${medal}</span>
                    <span class="hall-item-nome">Turma ${escaparHtml(t.turma)}${ehMinha ? ' <span style="color:var(--neon-green);font-weight:800;">← Sua</span>' : ''}<small>🏆 ${t.qtdClassif}% · 🏟️ ${t.qtdOlimp}% · 🚧 ${t.qtdMaratona}% · ${medStr}s</small></span>
                    <span class="hall-item-valor" style="color:var(--neon-cyan);">${t.pct}%</span>
                </li>`;
            }).join("")}${linhaTurmaLivreLivre}</ul>`;

            if (turmaStrAluno) {
                const idx = rankTurmasVel.findIndex(t => t.turma === turmaStrAluno);
                if (idx === 0) {
                    const meu = rankTurmasVel[0];
                    posTurmasVel = `<div class="hall-card-posicao lider"><span class="icone">👑</span><span>Sua turma lidera a Velocidade com <strong>${meu.pct}%</strong> (🏆 ${meu.qtdClassif}% · 🏟️ ${meu.qtdOlimp}% · 🚧 ${meu.qtdMaratona}%)</span></div>`;
                } else if (idx > 0) {
                    const meu = rankTurmasVel[idx];
                    posTurmasVel = `<div class="hall-card-posicao"><span class="icone">📊</span><span>Sua turma: <strong>${idx + 1}º</strong> de ${rankTurmasVel.length} · <strong>${meu.pct}%</strong> (🏆 ${meu.qtdClassif}% · 🏟️ ${meu.qtdOlimp}% · 🚧 ${meu.qtdMaratona}%)</span></div>`;
                } else {
                    posTurmasVel = `<div class="hall-card-posicao sem-dados"><span class="icone">👤</span><span>Sua turma ainda não possui casas no Mural (0%).</span></div>`;
                }
            }
        }

        const cardTurmasVelocidade = `
            <div class="hall-card">
                <div class="hall-card-titulo"><span class="icone">🏫</span> Turmas na Velocidade (%)</div>
                <div class="hall-card-sub">Percentual das 100 casas do Mural da Arena Livre dominadas por cada turma (${dados.totalOcupadas}/100 ocupadas).</div>
                ${htmlTurmasVel}
                ${posTurmasVel}
            </div>
        `;

        // Card 5: Mural 10x10 Unificado
        const placarEventosHtml = `
            <div style="background:rgba(15,23,42,0.55); border:1px solid rgba(148,163,184,0.2); border-radius:10px; padding:10px 12px; margin:8px 0 10px;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                    <span style="font-size:11.5px; font-weight:800; color:#e2e8f0;">📊 Domínio no Mural por Evento:</span>
                    <div style="display:flex; gap:6px; flex-wrap:wrap; font-size:11.5px;">
                        <span style="background:rgba(34,211,238,0.14); border:1px solid rgba(34,211,238,0.45); color:#67e8f9; padding:2px 9px; border-radius:999px; font-weight:800;" title="Classificatória: ${pctC} de 100 operações">🏆 ${pctC}%</span>
                        <span style="background:rgba(16,185,129,0.14); border:1px solid rgba(16,185,129,0.45); color:#6ee7b7; padding:2px 9px; border-radius:999px; font-weight:800;" title="Olimpíadas: ${pctO} de 100 operações">🏟️ ${pctO}%</span>
                        <span style="background:rgba(251,191,36,0.14); border:1px solid rgba(251,191,36,0.45); color:#fde047; padding:2px 9px; border-radius:999px; font-weight:800;" title="Maratona: ${pctM} de 100 operações">🚧 ${pctM}%</span>
                        ${pctLivres > 0 ? `<span style="background:rgba(148,163,184,0.12); border:1px solid rgba(148,163,184,0.3); color:#cbd5e1; padding:2px 9px; border-radius:999px; font-weight:700;" title="Operações ainda sem recorde">${pctLivres}% livre</span>` : ""}
                    </div>
                </div>
                <div style="height:9px; border-radius:999px; overflow:hidden; display:flex; background:#1e293b; border:1px solid rgba(148,163,184,0.22); margin-top:8px;" aria-label="Domínio por evento no mural: 🏆 ${pctC}%, 🏟️ ${pctO}%, 🚧 ${pctM}%">
                    ${pctC > 0 ? `<div style="width:${pctC}%; background:#22d3ee; transition:width .3s;" title="🏆 ${pctC}%"></div>` : ""}
                    ${pctO > 0 ? `<div style="width:${pctO}%; background:#10b981; transition:width .3s;" title="🏟️ ${pctO}%"></div>` : ""}
                    ${pctM > 0 ? `<div style="width:${pctM}%; background:#fbbf24; transition:width .3s;" title="🚧 ${pctM}%"></div>` : ""}
                </div>
            </div>
        `;

        let tabela = `<table id="mural-ops-livre-grid" class="mapa-grid" style="min-width:640px;"><thead><tr><th></th>`;
        for (let b = 1; b <= 10; b++) tabela += `<th>${b}</th>`;
        tabela += `</tr></thead><tbody>`;

        for (let a = 1; a <= 10; a++) {
            tabela += `<tr><th>${a}</th>`;
            for (let b = 1; b <= 10; b++) {
                const opKey = `${a}x${b}`;
                const reg = dados.recordesUnificados ? dados.recordesUnificados[opKey] : null;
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
                    const nomeCurto = _formatarNomeCurtoMuralClassif(reg.nome);
                    if (ehMeu) {
                        bg = "rgba(251,191,36,0.18)";
                        bd = "rgba(251,191,36,0.65)";
                        corTempo = "#fde047";
                    } else {
                        bg = "rgba(168,85,247,0.12)";
                        bd = "rgba(168,85,247,0.35)";
                        corTempo = "#d8b4fe";
                    }
                    conteudo = `
                        <div style="font-size:9px; font-weight:800; color:#94a3b8; line-height:1.1;">${reg._eventoIcone || ""}${a}×${b}</div>
                        <div style="font-size:10.5px; font-weight:900; color:${corTempo}; line-height:1.15;">${tempoStr}</div>
                        <div style="font-size:8.5px; font-weight:700; color:#e2e8f0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:56px; margin:0 auto;">${escaparHtml(nomeCurto)}</div>
                    `;
                }

                const outline = (_muralLivreOpSelecionada === opKey) ? "outline:2px solid #a855f7; outline-offset:-2px;" : "";
                tabela += `<td class="mural-op-livre-cel" data-op="${opKey}" onclick="selecionarCelulaMuralArenaLivre('${opKey}')" style="cursor:pointer; padding:4px 2px; text-align:center; background:${bg}; border:1px solid ${bd}; border-radius:6px; vertical-align:middle; ${outline}" title="${temReg ? `${a}×${b}: ${(Number(reg.tempoMs)/1000).toFixed(2)}s (${escaparHtml(reg.nome)} · ${escaparHtml(reg._eventoLabel)})` : `${a}×${b}: sem recorde`}">${conteudo}</td>`;
            }
            tabela += `</tr>`;
        }
        tabela += `</tbody></table>`;

        const cardMural = `
            <div class="hall-card" style="grid-column: 1 / -1;">
                <div class="hall-card-titulo"><span class="icone">⚡</span> Mural de Velocidade 10×10 · Arena Livre</div>
                <div class="hall-card-sub">Menor tempo absoluto entre 🏆 Classificatória, 🏟️ Olimpíadas e 🚧 Maratona. Toque em uma conta para ver de qual evento veio!</div>
                <div style="display:flex; gap:10px; flex-wrap:wrap; margin:8px 0 6px; font-size:11px; color:#cbd5e1;">
                    <span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:rgba(251,191,36,0.45);border:1px solid #fbbf24;margin-right:4px;"></span>Seu recorde</span>
                    <span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:rgba(168,85,247,0.32);border:1px solid #a855f7;margin-right:4px;"></span>Recorde de colega</span>
                    <span>🏆 Copa · 🏟️ Olimpíadas · 🚧 Maratona</span>
                </div>
                ${placarEventosHtml}
                <div id="mural-op-livre-detalhe-box" style="background:rgba(15,23,42,0.65); border:1px solid rgba(168,85,247,0.35); border-radius:10px; padding:10px 12px; margin-bottom:10px;">
                    ${_renderizarDetalheCelulaMuralLivreHtml(_muralLivreOpSelecionada, dados.recordesUnificados)}
                </div>
                <div class="mapa-grid-wrapper">${tabela}</div>
            </div>
        `;

        container.innerHTML = cardMapaVerde + cardTurmasMapaVerde + cardVelocidade + cardTurmasVelocidade + cardMural;
    }
    // ▲▲▲ FIM [18.02]

    // ▼▼▼ [18.03] Métricas acumulativas do Hall da Fama ───────────────
    async function calcularMetricasHallFama() {
        const porAluno = new Map();
        
        if (await otimizacaoV109Ativa()) {
            const [snapBest, snapMedia] = await Promise.all([
                database.ref(`${CAMINHO_RANKING_RESUMO}/best`).once("value"),
                database.ref(`${CAMINHO_RANKING_RESUMO}/media`).once("value")
            ]);
            const dadosBest = snapBest.val() || {};
            const dadosMedia = snapMedia.val() || {};
            
            for (const mod of ["2-5", "6-9", "0-10"]) {
                const alunosMedia = dadosMedia[mod] || {};
                Object.values(alunosMedia).forEach(m => {
                    if (!m || !m.nome) return;
                    const k = `${normalizarNome(m.nome)}|${m.turma}`;
                    if (!porAluno.has(k)) {
                        porAluno.set(k, {
                            nome: m.nome, turma: m.turma,
                            totalAcertos: 0, totalPartidas: 0, somaPontos: 0,
                            partidasPerfeitas: 0, maxTemposRapidosPerfeito: 0,
                            melhorTempoPerfeito: Infinity, diasSet: new Set(), treinosFocados: 0
                        });
                    }
                    const a = porAluno.get(k);
                    a.totalPartidas += (Number(m.partidasOficiais) || 0);
                    a.somaPontos += (Number(m.somaPontos) || 0);
                });
            }

            for (const mod of ["2-5", "6-9", "0-10"]) {
                const alunosBest = dadosBest[mod] || {};
                Object.values(alunosBest).forEach(b => {
                    if (!b || !b.nome) return;
                    const k = `${normalizarNome(b.nome)}|${b.turma}`;
                    if (!porAluno.has(k)) return;
                    
                    const a = porAluno.get(k);
                    const acertos = Number(b.acertos) || 0;
                    const tm = Number(b.tempoMedio) || 0;
                    const tr = Number(b.temposRapidos) || 0;
                    
                    a.totalAcertos += acertos;
                    if (acertos === 20) {
                        a.partidasPerfeitas++;
                        if (tr > a.maxTemposRapidosPerfeito) {
                            a.maxTemposRapidosPerfeito = tr;
                            a.melhorTempoPerfeito = tm;
                        }
                    }
                    if (b.data) {
                        const d = new Date(b.data);
                        a.diasSet.add(`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`);
                    }
                });
            }
        } else {
            const todasPartidas = await obterPartidas();
            todasPartidas.filter(ehPartidaCompleta).forEach(p => {
                const k = `${normalizarNome(p.nome)}|${p.turma}`;
                if (!porAluno.has(k)) porAluno.set(k, { nome: p.nome, turma: p.turma, totalAcertos: 0, totalPartidas: 0, somaPontos: 0, partidasPerfeitas: 0, maxTemposRapidosPerfeito: 0, melhorTempoPerfeito: Infinity, diasSet: new Set(), treinosFocados: 0 });
                const a = porAluno.get(k);
                const acertos = Number(p.acertos) || 0;
                const pontos = Number(p.pontos) || 0;
                const tm = Number(p.tempoMedio) || 0;
                const tr = Number(p.temposRapidos) || 0;
                a.totalAcertos += acertos; a.totalPartidas++; a.somaPontos += pontos;
                if (acertos === 20) {
                    a.partidasPerfeitas++;
                    if (tr > a.maxTemposRapidosPerfeito) { a.maxTemposRapidosPerfeito = tr; a.melhorTempoPerfeito = tm; }
                }
                if (p.data) { const d = new Date(p.data); a.diasSet.add(`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`); }
            });
        }

        try {
            const snapTreinos = await database.ref(CAMINHO_TREINOS_FOCADOS).once("value");
            const treinosFirebase = snapTreinos.val() || {};
            porAluno.forEach((a) => {
                const chave = chaveAlbum(a.nome, a.turma);
                if (treinosFirebase[chave]) a.treinosFocados = Number(treinosFirebase[chave]) || 0;
            });
        } catch(e) {}

        const lista = Array.from(porAluno.values()).map(a => ({ 
            ...a, 
            diasDistintos: a.diasSet.size, 
            mediaPontos: a.totalPartidas > 0 ? a.somaPontos / a.totalPartidas : 0 
        }));

        const listaMedia = await obterRankingMediaGeralCombinada(null);

        return {
            velocidade: [...lista].filter(a => a.partidasPerfeitas >= 1).sort((a, b) => b.maxTemposRapidosPerfeito - a.maxTemposRapidosPerfeito || a.melhorTempoPerfeito - b.melhorTempoPerfeito || b.partidasPerfeitas - a.partidasPerfeitas),
            acertos: [...lista].sort((a, b) => b.totalAcertos - a.totalAcertos || b.totalPartidas - a.totalPartidas),
            maratonista: [...lista].sort((a, b) => b.totalPartidas - a.totalPartidas || b.mediaPontos - a.mediaPontos),
            presenca: [...lista].sort((a, b) => b.diasDistintos - a.diasDistintos || b.totalPartidas - a.totalPartidas || b.mediaPontos - a.mediaPontos),
            treino: [...lista].filter(a => a.treinosFocados > 0).sort((a, b) => b.treinosFocados - a.treinosFocados || b.totalAcertos - a.totalAcertos),
            media: listaMedia
        };
    }
    // ▲▲▲ FIM [18.03]

    // ▼▼▼ [18.04] Detalhes da etapa (modal) ───────────────────────────
    async function abrirDetalhesEtapa() {
        const container = document.getElementById("detalhes-etapa-conteudo");
        const modal = document.getElementById("modal-detalhes-etapa");
        if (!container || !modal) return;
        const etapa = await obterDadosEtapa();
        const fase = calcularFaseEtapa(etapa);
        
        const faseLabel = {
            [ETAPA_FASES.sem_agendamento]: "⚪ Não agendada",
            [ETAPA_FASES.pre_evento]: "🟣 Pré-evento (aguardando início)",
            [ETAPA_FASES.etapa_aberta]: "🔵 Etapa ativa · Votação não iniciada",
            [ETAPA_FASES.etapa_votacao]: "🟠 Etapa ativa · Votação em andamento",
            [ETAPA_FASES.etapa_definida]: "🟢 Etapa ativa · Prazo definido",
            [ETAPA_FASES.congelada]: "⏸️ Pausada (congelada)",
            [ETAPA_FASES.encerrada]: "🏁 Encerrada"
        }[fase];
        
        let html = "";
        html += `<div class="info-secao"><span class="info-icone">📍</span><div class="info-conteudo"><h4 class="info-titulo">Status Atual</h4><p class="info-texto"><strong>${faseLabel}</strong></p></div></div>`;

        const modUnica = (typeof modalidadeClassificatoriaUnicaAtiva === "function")
            ? modalidadeClassificatoriaUnicaAtiva()
            : null;
        if (modUnica) {
            const nomeMod = MODALIDADES[modUnica]?.nome || modUnica;
            html += `<div class="info-secao">
                <span class="info-icone">🎯</span>
                <div class="info-conteudo">
                    <h4 class="info-titulo">Foco da Etapa: Modo Classificatória Única</h4>
                    <p class="info-texto">Para manter o foco e a equidade, a classificação oficial desta etapa está avaliando apenas a modalidade <strong>${escaparHtml(nomeMod)}</strong>.</p>
                    <div class="info-destaque azul" style="margin-top:8px;">
                        💡 As demais modalidades estão disponíveis apenas para <strong>treino</strong> e não contam pontos para o ranking oficial.
                    </div>
                </div>
            </div>`;
        }

        if (etapa.inicioEm) html += `<div class="info-secao"><span class="info-icone">📅</span><div class="info-conteudo"><h4 class="info-titulo">Data de Início</h4><p class="info-texto">${formatarDataHoraCurta(etapa.inicioEm)}</p></div></div>`;
        if (etapa.fimPrevistoEm) html += `<div class="info-secao"><span class="info-icone">🏁</span><div class="info-conteudo"><h4 class="info-titulo">Encerramento Previsto</h4><p class="info-texto">${formatarDataHoraCurta(etapa.fimPrevistoEm)}</p></div></div>`;
        
        html += `<div class="info-secao"><span class="info-icone">📋</span><div class="info-conteudo"><h4 class="info-titulo">Regras da Etapa</h4><ul class="info-lista"><li><strong>20 questões</strong> de multiplicação</li><li>Até <strong>10 segundos</strong> por questão</li><li><strong>Calculadora permitida</strong> para conferência</li><li>Os <strong>4 melhores</strong> de cada turma/modalidade avançam para a Final</li></ul></div></div>`;
        
        html += `<div class="info-secao"><span class="info-icone">🎓</span><div class="info-conteudo"><h4 class="info-titulo">Certificados de Maestria</h4><p class="info-texto">Você pode conquistar <strong>3 certificados</strong> por modalidade conforme domina as operações:</p><ul class="info-lista"><li>🥈 <strong>Mestre da Tabuada (Prata)</strong> — 85% do mapa com 5+ tentativas por operação e 80% de acerto recente</li><li>🥇 <strong>Lenda da Tabuada (Ouro)</strong> — 95% do mapa, 8+ tentativas, 90% de acerto e velocidade</li><li>💎 <strong>Maestria Total (Lendária)</strong> — 100% do mapa, 10+ tentativas, 90% + velocidade comprovada</li></ul><div class="info-destaque verde">🏆 O certificado fica salvo para sempre no seu Álbum. Se você cair de rendimento depois, ele <strong>não é perdido</strong> — é uma conquista histórica!</div></div></div>`;
        
        if (fase === ETAPA_FASES.etapa_votacao) {
            const dadosVot = await obterDadosVotacao();
            const fechamento = dadosVot.inicio ? calcularFechamentoVotacao(dadosVot.inicio, etapa.fimPrevistoEm) : null;
            const votos = dadosVot.votos ? Object.values(dadosVot.votos) : [];
            const v7 = votos.filter(v => String(v.opcao) === "7").length;
            const v14 = votos.filter(v => String(v.opcao) === "14").length;
            html += `<div class="info-secao"><span class="info-icone">🗳️</span><div class="info-conteudo"><h4 class="info-titulo">Votação em Andamento</h4><p class="info-texto">Placar parcial: <strong>7 dias</strong> (${v7} votos) vs <strong>14 dias</strong> (${v14} votos).</p>${fechamento ? `<p class="info-texto" style="font-size:12px;color:#6c757d;">A votação fecha em ${formatarDataCurta(fechamento)}.</p>` : ""}</div></div>`;
        } else if (fase === ETAPA_FASES.etapa_definida && etapa.duracaoEscolhida) {
            html += `<div class="info-secao"><span class="info-icone">✅</span><div class="info-conteudo"><h4 class="info-titulo">Votação Encerrada</h4><p class="info-texto">A duração oficial da etapa foi definida em <strong>${etapa.duracaoEscolhida} dias</strong>.</p></div></div>`;
        }
        
        html += `<div class="info-secao"><span class="info-icone">🚨</span><div class="info-conteudo"><div class="info-destaque vermelho" style="margin:0;">Lembre-se: seu nome deve estar completo e idêntico à chamada oficial.</div></div></div>`;
        
        container.innerHTML = html;
        modal.classList.remove("hidden");
        setTimeout(() => document.querySelector("#modal-detalhes-etapa .modal-close")?.focus(), 80);
    }
    function fecharDetalhesEtapa(e) {
        if (e && e.target && e.target.closest(".modal-card")) return;
        document.getElementById("modal-detalhes-etapa")?.classList.add("hidden");
    }
    // ▲▲▲ FIM [18.04]

    // ▼▼▼ [18.05] Alerta proativo: falta pouco pro 100% ────────────
    const STORAGE_ALERTA_FOCO_DIA = "copa_alerta_foco_dispensado_dia";

    function diaDeHoje() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    }

    function foiDispensadoHoje() {
        try { return localStorage.getItem(STORAGE_ALERTA_FOCO_DIA) === diaDeHoje(); }
        catch(e) { return false; }
    }

    function dispensarAlertaFocoDia() {
        try { localStorage.setItem(STORAGE_ALERTA_FOCO_DIA, diaDeHoje()); } catch(e) {}
        const c = document.getElementById("alerta-foco-absoluto-container");
        if (c) c.innerHTML = "";
    }

    async function renderizarAlertaFocoAbsoluto() {
        const container = document.getElementById("alerta-foco-absoluto-container");
        if (!container) return;
        container.innerHTML = "";

        if (foiDispensadoHoje()) return;

        const nome = obterNomeSalvoAluno();
        const turma = obterTurmaSalvaAluno();
        if (!nome || !turma) return;

        try {
            const mapaGlobal = _homeMapaCache || await obterDesempenhoOperacoesGlobal(nome, turma);
            _homeMapaCache = mapaGlobal;

            const pendentesPorMod = {};
            let totalPendentes = 0;
            for (const mod of Object.keys(MODALIDADES)) {
                const ops = obterOperacoesDaModalidade(mod);
                let pend = 0;
                ops.forEach(op => {
                    const h = normalizarHistoricoOperacao(mapaGlobal[op]);
                    if (estadoDaOperacao(h) !== "verde") pend++;
                });
                pendentesPorMod[mod] = pend;
                totalPendentes += pend;
            }

            if (totalPendentes === 0 || totalPendentes > 5) return;

            const modAlvo = Object.keys(pendentesPorMod)
                .filter(m => pendentesPorMod[m] > 0)
                .sort((a, b) => pendentesPorMod[b] - pendentesPorMod[a])[0];
            if (!modAlvo) return;

            const pendNaAlvo = pendentesPorMod[modAlvo];
            const rotulos = { "2-5": "Tabuadas 2-5", "6-9": "Tabuadas 6-9", "0-10": "Tabuadas 1-10" };
            const icones  = { "2-5": "📚", "6-9": "🎯", "0-10": "⭐" };

            const pluralOp = pendNaAlvo === 1 ? "operação" : "operações";
            const rotuloMod = `${icones[modAlvo]} ${rotulos[modAlvo]}`;

            container.innerHTML = `
                <div class="alerta-foco-absoluto" role="status" aria-live="polite">
                    <button class="alerta-foco-fechar" onclick="dispensarAlertaFocoDia()" aria-label="Dispensar por hoje">✕</button>
                    <div class="alerta-foco-topo">
                        <span class="alerta-foco-icone" aria-hidden="true">🎯</span>
                        <div class="alerta-foco-texto">
                            <div class="alerta-foco-titulo">Falta pouco pro 100%!</div>
                            <div class="alerta-foco-sub">
                                Você tem <strong>${pendNaAlvo} ${pluralOp}</strong> para dominar em <strong>${rotuloMod}</strong>.
                                ${totalPendentes > pendNaAlvo ? `No total, faltam <strong>${totalPendentes}</strong> no mapa.` : ""}
                            </div>
                        </div>
                    </div>
                    <button class="alerta-foco-botao" onclick="iniciarFocoAbsolutoDaHome('${modAlvo}')">
                        🎯 Focar agora <small>~3 min</small>
                    </button>
                </div>
            `;
        } catch(e) {
            console.warn("[Alerta Foco] Falha ao renderizar:", e);
        }
    }

    function ativarObserverAlertaFoco() {
        const telaInicial = document.getElementById("tela-inicial");
        if (!telaInicial) return;
        const disparar = () => {
            if (!telaInicial.classList.contains("hidden")) {
                setTimeout(() => { renderizarAlertaFocoAbsoluto(); }, 250);
            }
        };
        const obs = new MutationObserver(disparar);
        obs.observe(telaInicial, { attributes: true, attributeFilter: ["class"] });
        disparar();
    }
    // ▲▲▲ FIM [18.05]

    // ▼▼▼ [18.06] Hall da Fama — Card "Maior Mapa Verde" reformulado ──
    const HALL_MAPA_LIMITE_CARD = 3;

    async function calcularMestresMapa(listaMapa) {
        if (!Array.isArray(listaMapa) || listaMapa.length === 0) {
            return { mestres: [], emJornada: [] };
        }

        const mestres = [];
        const emJornada = [];

        for (const item of listaMapa) {
            if (item.pctMapa === 100) {
                mestres.push({ ...item, conquistadoEm: new Date().toISOString() });
            } else {
                emJornada.push(item);
            }
        }

        mestres.sort((a, b) => a.nome.localeCompare(b.nome));
        return { mestres, emJornada };
    }

    function renderizarCardMaiorMapaVerde(dados) {
        const nomeAluno = obterNomeSalvoAluno();
        const turmaAluno = obterTurmaSalvaAluno();
        const LIMITE = HALL_MAPA_LIMITE_CARD;
        const mestres = (dados && dados.mestres) || [];
        const emJornada = (dados && dados.emJornada) || [];
        const totalMestres = mestres.length;
        const totalGeral = totalMestres + emJornada.length;

        if (totalGeral === 0) {
            return `<div class="hall-card">
                <div class="hall-card-titulo"><span class="icone">🗺️</span> Maior Mapa Verde</div>
                <div class="hall-card-sub">Quem dominou mais operações no mapa de tabuadas.</div>
                <div class="hall-vazio">Nenhum aluno com operações dominadas ainda.<br>Seja o primeiro a colorir o mapa!</div>
            </div>`;
        }

        const mestresVisiveis = mestres.slice(0, LIMITE);
        const espacoRestante = Math.max(0, LIMITE - mestresVisiveis.length);
        const jornadaVisiveis = emJornada.slice(0, espacoRestante);

        const ehVoceStyle = 'border-color: var(--neon-green); box-shadow: 0 0 12px rgba(16,185,129,.4);';

        let html = `<div class="hall-card">
            <div class="hall-card-titulo"><span class="icone">🗺️</span> Maior Mapa Verde</div>
            <div class="hall-card-sub">Quem dominou mais operações no mapa de tabuadas.</div>`;

        if (mestresVisiveis.length > 0) {
            const plural = totalMestres === 1 ? "aluno fechou 100%" : "alunos fecharam 100%";
            html += `<div class="hall-secao-titulo">🏆 Mestres <span class="contagem">· ${totalMestres} ${plural}</span></div>`;
            html += `<ul class="hall-lista">`;
            mestresVisiveis.forEach((m) => {
                const ehVoce = nomeAluno && turmaAluno && normalizarNome(m.nome) === normalizarNome(nomeAluno) && m.turma === turmaAluno;
                html += `<li class="hall-item hall-item-mestre" ${ehVoce ? `style="${ehVoceStyle}"` : ""}>
                    <span class="hall-item-pos">🏆</span>
                    <span class="hall-item-nome">${escaparHtml(m.nome)}${ehVoce ? ' <span style="color:var(--neon-green);font-weight:800;">← Você</span>' : ''}<small>Turma ${escaparHtml(m.turma)}</small></span>
                    <span class="hall-item-valor">100%</span>
                </li>`;
            });
            html += `</ul>`;
        }

        if (jornadaVisiveis.length > 0) {
            html += `<div class="hall-secao-titulo em-jornada">📊 Em Jornada</div>`;
            html += `<ul class="hall-lista">`;
            jornadaVisiveis.forEach((item, i) => {
                const pos = totalMestres + i + 1;
                const ehVoce = nomeAluno && turmaAluno && normalizarNome(item.nome) === normalizarNome(nomeAluno) && item.turma === turmaAluno;
                html += `<li class="hall-item" ${ehVoce ? `style="${ehVoceStyle}"` : ""}>
                    <span class="hall-item-pos">${pos}º</span>
                    <span class="hall-item-nome">${escaparHtml(item.nome)}${ehVoce ? ' <span style="color:var(--neon-green);font-weight:800;">← Você</span>' : ''}<small>Turma ${escaparHtml(item.turma)}</small></span>
                    <span class="hall-item-valor">${item.pctMapa}%</span>
                </li>`;
            });
            html += `</ul>`;
        }

        html += hallLinhaPosicao((dados && dados.mapa) || [], "mapa");
        html += `</div>`;
        return html;
    }
    // ▲▲▲ FIM [18.06]

    // ▼▼▼ [18.07] Hall da Fama — Modal Ranking Completo + CSV ─────────
    async function abrirModalHallMestres() {
        const modal = document.getElementById("modal-hall-mestres");
        if (!modal) return;
        modal.classList.remove("hidden");
        await renderizarModalHallMestres();
        setTimeout(() => { document.querySelector("#modal-hall-mestres .modal-close")?.focus(); }, 80);
    }

    function fecharModalHallMestres(e) {
        if (e && e.target && e.target.closest(".hall-mestres-modal-card")) return;
        document.getElementById("modal-hall-mestres")?.classList.add("hidden");
    }

    async function renderizarModalHallMestres() {
        const container = document.getElementById("hall-mestres-conteudo");
        if (!container) return;

        if (!hallFamaCache || !Array.isArray(hallFamaCache.mestres) || !Array.isArray(hallFamaCache.emJornada)) {
            container.innerHTML = `<div class="desempenho-loading">⏳ Carregando ranking…</div>`;
            hallFamaCache = null;
            hallFamaUltimaAtualizacao = 0;
            try {
                await renderizarHallDaFama();
            } catch(e) {
                console.warn("[Hall/Modal] Falha ao recalcular:", e);
            }
        }

        const dados = hallFamaCache;
        if (!dados || !Array.isArray(dados.mestres) || !Array.isArray(dados.emJornada)) {
            container.innerHTML = `<div class="hall-vazio">Não foi possível carregar o ranking agora.<br>Tente novamente em instantes.</div>`;
            return;
        }

        const nomeAluno = obterNomeSalvoAluno();
        const turmaAluno = obterTurmaSalvaAluno();
        const mestres = dados.mestres;
        const emJornada = dados.emJornada;
        const totalMestres = mestres.length;
        const totalGeral = totalMestres + emJornada.length;

        if (totalGeral === 0) {
            container.innerHTML = `<div class="hall-vazio">Nenhum aluno com operações dominadas ainda.</div>`;
            return;
        }

        const rotuloMestres = totalMestres === 1
            ? "aluno já dominou"
            : "alunos já dominaram";
        const ehVoceStyle = 'border-color: var(--neon-green); box-shadow: 0 0 12px rgba(16,185,129,.4);';

        let html = `<div class="hall-mestres-resumo">
            <strong>${totalMestres}</strong> ${rotuloMestres} <strong>100%</strong> do mapa (modalidade completa · 1 ao 10).<br>
            Total no ranking: <strong>${totalGeral}</strong> ${totalGeral === 1 ? "aluno" : "alunos"}.
        </div>`;

        html += `<ul class="hall-mestres-lista">`;

        mestres.forEach((m) => {
            const ehVoce = nomeAluno && turmaAluno
                && normalizarNome(m.nome) === normalizarNome(nomeAluno)
                && m.turma === turmaAluno;
            html += `<li class="hall-item hall-item-mestre" ${ehVoce ? `style="${ehVoceStyle}"` : ""}>
                <span class="hall-item-pos">🏆</span>
                <span class="hall-item-nome">${escaparHtml(m.nome)}${ehVoce ? ' <span style="color:var(--neon-green);font-weight:800;">← Você</span>' : ''}<small>Turma ${escaparHtml(m.turma)}</small></span>
                <span class="hall-item-valor">100%</span>
            </li>`;
        });

        emJornada.forEach((item, i) => {
            const pos = totalMestres + i + 1;
            const ehVoce = nomeAluno && turmaAluno
                && normalizarNome(item.nome) === normalizarNome(nomeAluno)
                && item.turma === turmaAluno;
            const pct = Number.isFinite(item.pctMapa)
                ? item.pctMapa
                : Math.round(((item.dominadas || 0) / TOTAL_OPERACOES_MAPA) * 100);
            html += `<li class="hall-item" ${ehVoce ? `style="${ehVoceStyle}"` : ""}>
                <span class="hall-item-pos">${pos}º</span>
                <span class="hall-item-nome">${escaparHtml(item.nome)}${ehVoce ? ' <span style="color:var(--neon-green);font-weight:800;">← Você</span>' : ''}<small>Turma ${escaparHtml(item.turma)}</small></span>
                <span class="hall-item-valor">${pct}% (${item.dominadas || 0}/${TOTAL_OPERACOES_MAPA})</span>
            </li>`;
        });

        html += `</ul>`;
        container.innerHTML = html;
    }

    function exportarCSVHallMestres() {
        const dados = hallFamaCache;
        if (!dados || !Array.isArray(dados.mestres) || !Array.isArray(dados.emJornada)) {
            notificar("Ranking ainda não carregado. Abra o modal primeiro.", "aviso");
            return;
        }
        const mestres = dados.mestres;
        const emJornada = dados.emJornada;
        const esc = (s) => `"${String(s == null ? "" : s).replace(/"/g, '""')}"`;

        let csv = "Posicao,Nome,Turma,Percentual\n";
        mestres.forEach((m) => {
            csv += `Mestre,${esc(m.nome)},${esc(m.turma)},100%\n`;
        });
        const totalMestres = mestres.length;
        emJornada.forEach((item, i) => {
            const pos = totalMestres + i + 1;
            const pct = Number.isFinite(item.pctMapa)
                ? item.pctMapa
                : Math.round(((item.dominadas || 0) / TOTAL_OPERACOES_MAPA) * 100);
            csv += `${pos},${esc(item.nome)},${esc(item.turma)},${pct}%\n`;
        });

        const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `hall_mapa_verde_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        notificar("CSV exportado!", "sucesso");
    }

    document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        const m = document.getElementById("modal-hall-mestres");
        if (m && !m.classList.contains("hidden")) fecharModalHallMestres();
    });
    // ▲▲▲ FIM [18.07]

    // ▼▼▼ [18.08] Hall da Fama — Modal Categoria (Ranking Completo) ───
    function abrirHallCategoria(categoriaId) {
        console.info("[Hall] O ranking completo foi desativado para economizar dados.");
    }

    function fecharModalHallCategoria(e) {
        document.getElementById("modal-hall-categoria")?.classList.add("hidden");
    }

    function exportarCSVHallCategoria() {
        notificar("A exportação do ranking completo foi desativada.", "aviso");
    }
    // ▲▲▲ FIM [18.08]

  // ▼▼▼ [18.09] Home — Card de modalidades + ação de jogar/treinar ─
    let _homeModalidadesToken = 0;

    function modalidadePermitidaParaOficial(mod) {
        const modUnica = (typeof modalidadeClassificatoriaUnicaAtiva === "function")
            ? modalidadeClassificatoriaUnicaAtiva()
            : null;
        return !modUnica || mod === modUnica;
    }

    function renderizarModalidadesHome(fase) {
        const ctn = document.getElementById("acao-principal-container");
        if (!ctn) return;

      if (modoEventoAtual === "olimpiadas") {
            ctn.innerHTML = `
                <div class="home-modalidades-card" style="text-align: center; padding: 22px;">
                    <div class="home-modalidades-titulo" style="justify-content: center; font-size: 18px; margin-bottom: 10px;">🏟️ Olimpíadas da Tabuada</div>
                    <p style="color: var(--text-secondary); margin-bottom: 18px; font-size: 13.5px; line-height: 1.5;">O foco agora é velocidade e precisão! Dispute as 6 provas no Ranking Geral, conquiste medalhas no Quadro Oficial e complete seu Álbum Olímpico.</p>
                    <button type="button" class="botao-verde" style="width: 100%; padding: 16px; font-size: 16px; border-radius: 12px; background: linear-gradient(135deg, #047857 0%, #065f46 100%); color: #ffffff; box-shadow: 0 4px 0 #022c22;" onclick="abrirCorrida()">
                        🏁 Ir para a Pista de Corrida
                    </button>
                    <button type="button" class="botao-secundario" style="width: 100%; margin-top: 10px; padding: 13px; font-size: 14px; font-weight: 800; border-color: rgba(251, 191, 36, 0.45); color: var(--neon-gold);" onclick="abrirQuadroMedalhasOlimpiadas()">
                        🏅 Quadro de Medalhas
                    </button>
                    <button type="button" class="botao-secundario" style="width: 100%; margin-top: 10px; padding: 12px;" onclick="abrirMenuTreino('0-10')">
                        🎯 Treinar para as Olimpíadas
                    </button>
                </div>
            `;
            return;
        }

        if (modoEventoAtual === "livre") {
            ctn.innerHTML = `
                <div style="display:flex; flex-direction:column; gap:14px;">
                    <div class="home-modalidades-card" style="padding: 18px; border-left: 4px solid var(--neon-cyan);">
                        <div class="home-modalidades-titulo" style="font-size: 16px; margin-bottom: 6px;">🏆 Copa Classificatória</div>
                        <p style="color: var(--text-secondary); font-size: 12.5px; margin: 0 0 12px; line-height: 1.4;">Partidas de 20 questões, Treino Inteligente e Ranking por modalidade.</p>
                        <button type="button" class="botao-verde" style="width:100%; margin:0; padding:13px; font-size:14.5px; background:linear-gradient(135deg,#047857 0%,#065f46 100%); color:#ffffff; box-shadow:0 4px 0 #022c22;" onclick="abrirCopaClassificatoria()">🏆 Entrar na Copa Classificatória</button>
                    </div>

                    <div class="home-modalidades-card" style="padding: 18px; border-left: 4px solid var(--neon-green);">
                        <div class="home-modalidades-titulo" style="font-size: 16px; margin-bottom: 6px;">🏟️ Olimpíadas da Tabuada</div>
                        <p style="color: var(--text-secondary); font-size: 12.5px; margin: 0 0 12px; line-height: 1.4;">Corridas por Tempo e por Distância.</p>
                        <button type="button" class="botao-verde" style="width:100%; margin:0; padding:13px; font-size:14.5px; background:linear-gradient(135deg,#047857 0%,#065f46 100%); color:#ffffff; box-shadow:0 4px 0 #022c22;" onclick="abrirCorrida()">🏁 Ir para a Pista de Corrida</button>
                    </div>

                    <div class="home-modalidades-card" style="padding: 18px; border-left: 4px solid var(--neon-gold);">
                        <div class="home-modalidades-titulo" style="font-size: 16px; margin-bottom: 6px; color: var(--neon-gold);">🚧 Maratona com Barreiras</div>
                        <p style="color: var(--text-secondary); font-size: 12.5px; margin: 0 0 12px; line-height: 1.4;">Blocos 2 ao 5, Tempo Fantasma e Duelo.</p>
                        <button type="button" class="botao-verde" style="width:100%; margin:0; padding:13px; font-size:14.5px; color:#fff; background:linear-gradient(135deg,#b45309 0%,#92400e 100%); box-shadow:0 4px 0 #78350f;" onclick="abrirMaratona()">🚧 Jogar Maratona Agora</button>
                    </div>

                    <div class="home-modalidades-card" style="padding: 18px; border-left: 4px solid #a855f7; background: linear-gradient(135deg, rgba(168,85,247,0.14) 0%, rgba(15,23,42,0.92) 100%);">
                        <div class="home-modalidades-titulo" style="font-size: 16px; margin-bottom: 6px; color: #e9d5ff;">🌍 Hall da Fama · Arena Livre</div>
                        <p style="color: var(--text-secondary); font-size: 12.5px; margin: 0 0 12px; line-height: 1.4;">Ranking de Domínio do Mapa Verde (%) e Mural de Velocidade 10×10 unificando os 3 eventos.</p>
                        <button type="button" class="botao-verde" style="width:100%; margin:0; padding:13px; font-size:14.5px; color:#fff; background:linear-gradient(135deg,#7c3aed 0%,#5b21b6 100%); box-shadow:0 4px 0 #3b0764;" onclick="abrirHallDaFamaArenaLivre()">👑 Ver Hall da Arena Livre →</button>
                    </div>
                </div>
            `;
            return;
        }

        const nome = obterNomeSalvoAluno();
        const turma = obterTurmaSalvaAluno();
        const modUnicaAtiva = (typeof modalidadeClassificatoriaUnicaAtiva === "function")
            ? modalidadeClassificatoriaUnicaAtiva() : null;

        const etapaAtiva = (fase && (
            fase.tipo === ETAPA_FASES.etapa_aberta || 
            fase.tipo === ETAPA_FASES.etapa_votacao || 
            fase.tipo === ETAPA_FASES.etapa_definida
        ));
        
        const tituloAcao = "Minhas Posições";
        let subtitulo = "";
        
        if (etapaAtiva) {
            subtitulo = modUnicaAtiva
                ? `A etapa oficial está focada em <strong>${escaparHtml(MODALIDADES[modUnicaAtiva].nome)}</strong>.`
                : "Escolha uma modalidade para jogar a classificatória ou para treinar. Só o seu melhor resultado oficial conta.";
        } else {
            subtitulo = "A etapa classificatória não está aberta agora. Você pode treinar à vontade — o treino alimenta seu mapa e certificados.";
        }

        const icones  = { "2-5": "📚", "6-9": "🎯", "0-10": "⭐" };
        const rotulos = { "2-5": "Tabuadas 2-5", "6-9": "Tabuadas 6-9", "0-10": "Tabuadas 1-10" };
        
        const modsParaRenderizar = modUnicaAtiva ? [modUnicaAtiva] : ["2-5", "6-9", "0-10"];
        const modsBloqueadas = modUnicaAtiva ? ["2-5", "6-9", "0-10"].filter(m => m !== modUnicaAtiva) : [];

        let linhasBase = "";
        modsParaRenderizar.forEach(mod => {
            const jogavelNestaMod = etapaAtiva;
            const jogarCls = jogavelNestaMod ? "jogar" : "jogar desabilitado";
            
            linhasBase += `<div class="home-modalidade-linha sem-dados">
                <div class="home-mod-l1">
                    <span class="home-mod-nome">${icones[mod]} ${escaparHtml(rotulos[mod])}</span>
                    <span class="home-mod-pos" id="home-pos-${mod}">—</span>
                </div>
                <div class="home-mod-l2">
                    <span class="home-mod-status" id="home-status-${mod}">Sem partida ainda</span>
                    <span class="home-mod-pts" id="home-pts-${mod}">—</span>
                </div>
                <div class="home-mod-barra-bloco" id="home-barra-${mod}">
                    <div class="home-mod-barra"><div class="home-mod-barra-vazia"></div></div>
                    <div class="home-mod-barra-legenda"><span class="legenda-vazia">Nenhuma partida registrada nesta modalidade</span></div>
                </div>
                <div class="home-mod-acoes">
                    <button type="button" class="home-mod-btn ${jogarCls}" onclick="jogarModalidadeHome('${mod}')" ${jogavelNestaMod ? "" : ' aria-disabled="true"'}>▶ Jogar</button>
                    <button type="button" class="home-mod-btn treinar" onclick="treinarModalidadeHome('${mod}')">🎯 Treinar</button>
                </div>
            </div>`;
        });

        let rodapeOutrasMods = "";
        if (modUnicaAtiva && modsBloqueadas.length > 0) {
            const botoesExtras = modsBloqueadas.map(mod => 
                `<button class="home-outras-btn" onclick="treinarModalidadeHome('${mod}')">${icones[mod]} Treinar ${rotulos[mod]}</button>`
            ).join("");
            
            rodapeOutrasMods = `<div class="home-outras-modalidades">
                <span class="home-outras-rotulo">Quer treinar as outras?</span>
                ${botoesExtras}
            </div>`;
        }

        const slotAtalho = `<div id="home-modalidades-atalho-slot"></div>`;

        ctn.innerHTML = `<div class="home-modalidades-card">
            <div class="home-modalidades-titulo">
                <span>🏆 ${escaparHtml(tituloAcao)} ${modUnicaAtiva ? '<span style="font-size:10px; background:var(--neon-cyan); color:#000; padding:2px 6px; border-radius:10px; vertical-align:middle; margin-left:4px;">MODO ÚNICO</span>' : ''}</span>
                <button type="button" id="btn-como-funciona-minhas-pos" class="btn-como-funciona-inline" onclick="abrirModalComoFuncionaMinhasPos()" aria-haspopup="dialog" aria-controls="modal-explicacao-minhas-pos" aria-label="Como funciona o card Minhas Posições" title="Como funciona?">?</button>
            </div>
            <div class="home-modalidades-sub" style="margin-top:-4px;">${subtitulo}</div>
            <div class="home-modalidades-lista ${modUnicaAtiva ? 'modo-unico' : ''}">${linhasBase}</div>
            ${rodapeOutrasMods}
            <div class="home-modalidades-rodape" style="margin-top:12px;">⚠️ Classificação provisória · Top 4 avança para a Final</div>
            ${slotAtalho}
        </div>`;

        if (nome && turma) {
            const meuToken = ++_homeModalidadesToken;
            
            const fetchRankings = modsParaRenderizar.map(m => obterRankingPorPontos(m, turma).catch(() => []));
            
            Promise.all([
                ...fetchRankings,
                obterHistoricoAluno(nome, turma).catch(() => []),
                database.ref(`${CAMINHO_TREINOS_POR_MOD}/${chaveAlbum(nome, turma)}`).once("value").catch(() => null)
            ]).then((results) => {
                if (meuToken !== _homeModalidadesToken) return;
                
                const partidas = results[results.length - 2] || [];
                const snapTreinos = results[results.length - 1];
                const treinosPorMod = (snapTreinos && snapTreinos.val()) || {};

                modsParaRenderizar.forEach((mod, index) => {
                    const ranking = results[index] || [];
                    const idx = ranking.findIndex(r => normalizarNome(r.nome) === normalizarNome(nome) && r.turma === turma);
                    const posicao = idx === -1 ? null : idx + 1;
                    const minhas = partidas.filter(p => p.modalidade === mod);
                    const melhor = minhas.length ? minhas.reduce((a, b) => (Number(b.pontos) || 0) > (Number(a.pontos) || 0) ? b : a) : null;
                    const pontos = melhor ? (Number(melhor.pontos) || 0) : 0;
                    const oficiais = minhas.length;
                    const treinos = Number(treinosPorMod[mod]) || 0;
                    const jogou = !!melhor;
                    const totalJogos = oficiais + treinos;

                    const elLinha = document.getElementById(`home-pos-${mod}`)?.closest('.home-modalidade-linha');
                    const elPos = document.getElementById(`home-pos-${mod}`);
                    const elStatus = document.getElementById(`home-status-${mod}`);
                    const elPts = document.getElementById(`home-pts-${mod}`);
                    const elBarra = document.getElementById(`home-barra-${mod}`);

                    // BLINDAGEM CIRÚRGICA CONTRA NULL (Evita TypeError no textContent)
                    if (jogou) {
                        if (elLinha) {
                            if (posicao <= 4) elLinha.classList.add("zona-top4");
                            else if (posicao <= 6) elLinha.classList.add("zona-reserva");
                        }
                        if (elStatus) {
                            if (posicao <= 4) elStatus.textContent = "Zona de classificação";
                            else if (posicao <= 6) elStatus.textContent = "Zona de reserva";
                            else elStatus.textContent = "Em disputa";
                        }
                        if (elPos) elPos.innerHTML = `${posicao}º <small>de ${ranking.length}</small>`;
                        if (elPts) elPts.textContent = `${pontos.toLocaleString("pt-BR")} pts`;
                    } else if (treinos > 0) {
                        if (elStatus) elStatus.textContent = "Sem partida oficial";
                    }

                    if (totalJogos > 0 && elBarra) {
                        const pctOfi = (oficiais / totalJogos) * 100;
                        const pctTre = (treinos / totalJogos) * 100;
                        elBarra.innerHTML = `
                            <div class="home-mod-barra">
                                ${oficiais > 0 ? `<div class="home-mod-barra-fill oficiais" style="width:${pctOfi.toFixed(1)}%"></div>` : ""}
                                ${treinos  > 0 ? `<div class="home-mod-barra-fill treinos"  style="width:${pctTre.toFixed(1)}%"></div>` : ""}
                            </div>
                            <div class="home-mod-barra-legenda">
                                <span>Ritmo da modalidade</span>
                                <span class="numeros">
                                    <span class="num-of">${oficiais} oficial${oficiais === 1 ? "" : "is"}</span>
                                    <span class="num-tr">${treinos} treino${treinos === 1 ? "" : "s"}</span>
                                </span>
                            </div>`;
                    }
                });

                _carregarAtalhoModalidadesAsync(nome, turma, rotulos, modUnicaAtiva);
            });
        }
    }

    async function _carregarAtalhoModalidadesAsync(nome, turma, rotulos, modUnicaAtiva) {
        const meuToken = _homeModalidadesToken;
        try {
            let c25, c69, c010;
            if (modUnicaAtiva) {
                const c = await contarPendentesTreino(nome, turma, modUnicaAtiva).catch(() => ({ pendentes: 0 }));
                c25  = modUnicaAtiva === "2-5"  ? c : { pendentes: 0 };
                c69  = modUnicaAtiva === "6-9"  ? c : { pendentes: 0 };
                c010 = modUnicaAtiva === "0-10" ? c : { pendentes: 0 };
            } else {
                [c25, c69, c010] = await Promise.all([
                    contarPendentesTreino(nome, turma, "2-5").catch(() => ({ pendentes: 0 })),
                    contarPendentesTreino(nome, turma, "6-9").catch(() => ({ pendentes: 0 })),
                    contarPendentesTreino(nome, turma, "0-10").catch(() => ({ pendentes: 0 }))
                ]);
            }

            if (meuToken !== _homeModalidadesToken) return;

            const pend = { "2-5": c25.pendentes || 0, "6-9": c69.pendentes || 0, "0-10": c010.pendentes || 0 };
            const ordenado = Object.keys(pend).sort((a, b) => pend[b] - pend[a]);

            const slot = document.getElementById("home-modalidades-atalho-slot");
            if (!slot) return;

            if (ordenado.length && pend[ordenado[0]] > 0) {
                const modComMaisPend = ordenado[0];
                const pendentesDaMais = pend[modComMaisPend];
                const plural = pendentesDaMais === 1 ? "operação" : "operações";
                const rotuloMod = rotulos[modComMaisPend] || modComMaisPend;
                slot.innerHTML = `<button type="button" class="home-modalidades-atalho" onclick="iniciarTreinoInteligenteParaMod('${modComMaisPend}')" aria-label="Treinar as pendências em ${escaparHtml(rotuloMod)}">🧠 Treinar as ${pendentesDaMais} ${plural} pendentes em ${escaparHtml(rotuloMod)} →</button>`;
            } else {
                slot.innerHTML = `<div class="home-modalidades-atalho-placeholder" aria-hidden="true" style="height:44px;margin:10px 0 0;"></div>`;
            }
        } catch(e) { console.warn(e); }
    }

   async function jogarModalidadeHome(mod) {
        window._contextoTreinoEvento = "classificatoria";
        if (!MODALIDADES[mod]) return;

        if (!modalidadePermitidaParaOficial(mod)) {
            const modUnica = (typeof modalidadeClassificatoriaUnicaAtiva === "function")
                ? modalidadeClassificatoriaUnicaAtiva() : null;
            const nomeMod = modUnica && MODALIDADES[modUnica] ? MODALIDADES[modUnica].nome : "outra modalidade";
            notificar(`🎯 A etapa oficial está focada em ${nomeMod}. Use o botão Treinar para praticar aqui.`, "aviso", 6000);
            return;
        }

        const selMod = document.getElementById("modalidade-tabuada");
        if (selMod) selMod.value = mod;
        const nome  = obterNomeSalvoAluno();
        const turma = obterTurmaSalvaAluno();
        if (!nome || !turma) { mostrarTela("tela-single"); return; }

        const ehArenaLivre = (typeof modoEventoAtual !== "undefined" && modoEventoAtual === "livre");

        if (!ehArenaLivre) {
            const fase = await resolverFaseAtual();
            const etapaAtiva = (
                fase.tipo === ETAPA_FASES.etapa_aberta || 
                fase.tipo === ETAPA_FASES.etapa_votacao || 
                fase.tipo === ETAPA_FASES.etapa_definida
            );
            
            if (!etapaAtiva) {
                notificar("⏸️ A etapa classificatória não está aberta agora. Use o botão Treinar para aquecer!", "aviso", 5000);
                return;
            }
        }
       const inNome = document.getElementById("nome-aluno");
        const selTurma = document.getElementById("turma-aluno");
        if (inNome)   inNome.value   = nome;
        if (selTurma) selTurma.value = turma;
        await registrarAluno(false);
    }

    let _classifHubModAtual = "0-10";
    let _classifHubReqToken = 0;

    async function abrirCopaClassificatoria() {
        const nome  = (typeof obterNomeSalvoAluno  === "function") ? obterNomeSalvoAluno()  : null;
        const turma = (typeof obterTurmaSalvaAluno === "function") ? obterTurmaSalvaAluno() : null;

        if (!nome || !turma) {
            if (typeof notificar === "function") notificar("Para entrar na Copa Classificatória, identifique-se primeiro.", "aviso", 4000);
            if (typeof mostrarTela === "function") mostrarTela("tela-single");
            return;
        }

        window._contextoTreinoEvento = "classificatoria";
        if (typeof mostrarTela === "function") mostrarTela("tela-classificatoria");
        selecionarModCopaClassificatoria(_classifHubModAtual || "0-10");
    }

    function selecionarModCopaClassificatoria(mod) {
        if (!MODALIDADES[mod]) mod = "0-10";
        _classifHubModAtual = mod;

        document.querySelectorAll("[data-classif-mod]").forEach(btn => {
            const ativa = btn.dataset.classifMod === mod;
            btn.classList.toggle("ativa", ativa);
            btn.setAttribute("aria-pressed", String(ativa));
        });

        _atualizarInfoCardsCopaClassificatoria(mod);
    }

    async function _atualizarInfoCardsCopaClassificatoria(mod) {
        const elPos = document.getElementById("classif-hub-pos-oficial");
        const elPend = document.getElementById("classif-hub-pend-treino");
        if (elPos) elPos.innerHTML = `<span style="opacity:0.6;font-size:11px;">⏳ Buscando…</span>`;
        if (elPend) elPend.innerHTML = `<span style="opacity:0.6;font-size:11px;">⏳ Calculando…</span>`;

        const nome  = (typeof obterNomeSalvoAluno  === "function") ? obterNomeSalvoAluno()  : null;
        const turma = (typeof obterTurmaSalvaAluno === "function") ? obterTurmaSalvaAluno() : null;
        if (!nome || !turma) return;

        const meuToken = ++_classifHubReqToken;

        try {
            const [ranking, pendRes] = await Promise.all([
                (typeof obterRankingPorPontos === "function") ? obterRankingPorPontos(mod, turma).catch(() => []) : Promise.resolve([]),
                (typeof contarPendentesTreino === "function") ? contarPendentesTreino(nome, turma, mod, MAPA_MIN_TENT_PADRAO, { evento: "classificatoria" }).catch(() => null) : Promise.resolve(null)
            ]);

            if (meuToken !== _classifHubReqToken) return;

            if (elPos) {
                const idx = (ranking || []).findIndex(r => normalizarNome(r.nome) === normalizarNome(nome) && String(r.turma) === String(turma));
                if (idx !== -1) {
                    const pos = idx + 1;
                    const pts = Number(ranking[idx].pontos || 0).toLocaleString("pt-BR");
                    const medalha = pos === 1 ? "🥇 1º" : pos === 2 ? "🥈 2º" : pos === 3 ? "🥉 3º" : `${pos}º`;
                    elPos.innerHTML = `<span style="color:var(--neon-gold);">${medalha} na turma · ${pts} pts</span>`;
                } else {
                    elPos.innerHTML = `<span style="color:var(--text-muted);font-size:11.5px;font-weight:600;">⚪ Sem partida registrada</span>`;
                }
            }

            if (elPend) {
                if (pendRes && pendRes.pendentes > 0) {
                    const plural = pendRes.pendentes === 1 ? "operação pendente" : "operações pendentes";
                    elPend.innerHTML = `<span style="color:var(--neon-cyan);">🎯 ${pendRes.pendentes} ${plural}</span>`;
                } else {
                    elPend.innerHTML = `<span style="color:#6ee7b7;">✨ Tudo dominado nesta modalidade!</span>`;
                }
            }
        } catch(e) {
            console.warn("[Classificatória Hub] Falha ao carregar marcas:", e);
        }
    }

    function iniciarOficialDaTelaClassificatoria() {
        window._contextoTreinoEvento = "classificatoria";
        jogarModalidadeHome(_classifHubModAtual || "0-10");
    }

    function iniciarTreinoInteligenteDaTelaClassificatoria() {
        window._contextoTreinoEvento = "classificatoria";
        const mod = _classifHubModAtual || "0-10";
        if (typeof iniciarTreinoInteligenteParaMod === "function") {
            iniciarTreinoInteligenteParaMod(mod);
        }
    }

    function iniciarTreinoLivreDaTelaClassificatoria() {
        window._contextoTreinoEvento = "classificatoria";
        _acaoTreinoMenuLivre(_classifHubModAtual || "0-10");
    }

   function voltarDeTelaParaOrigem(idDestinoPadrao = "tela-inicial") {
        const origem = window._telaRetornoClassificatoria;
        window._telaRetornoClassificatoria = null;
        if (origem && typeof mostrarTela === "function") {
            mostrarTela(origem);
            return;
        }
        if (typeof mostrarTela === "function") {
            mostrarTela(idDestinoPadrao);
        }
    }

    function abrirRankingDaTelaClassificatoria() {
        window._telaRetornoClassificatoria = "tela-classificatoria";
        window._mantendoOrigemClassif = true;
        try {
            if (typeof abrirRankingInteligente === "function") {
                abrirRankingInteligente("classificatoria").then(() => {
                    const selMod = document.getElementById("filtro-modalidade");
                    if (selMod && _classifHubModAtual && selMod.value !== _classifHubModAtual) {
                        selMod.value = _classifHubModAtual;
                        if (typeof renderizarRanking === "function") renderizarRanking();
                    }
                }).catch(() => {});
            }
        } finally {
            window._mantendoOrigemClassif = false;
        }
    }

    function abrirMapaCompletoDaTelaClassificatoria() {
        window._contextoTreinoEvento = "classificatoria";
        if (typeof abrirMapaCompleto === "function") {
            abrirMapaCompleto().then(() => {
                if (typeof trocarModMapaCompleto === "function") {
                    const mod = _classifHubModAtual === "0-10" ? "todas" : _classifHubModAtual;
                    trocarModMapaCompleto(mod);
                }
            }).catch(() => {});
        }
    }

    function abrirDesempenhoDaTelaClassificatoria() {
        window._telaRetornoClassificatoria = "tela-classificatoria";
        if (typeof desempenhoAbaAtiva !== "undefined") desempenhoAbaAtiva = "classificatoria";
        if (typeof abrirMeuDesempenho === "function") abrirMeuDesempenho();
    }

   async function treinarModalidadeHome(mod) {
        const modAlvo = (mod && typeof MODALIDADES !== "undefined" && MODALIDADES[mod]) ? mod : "0-10";
        const selMod = document.getElementById("modalidade-tabuada");
        if (selMod) selMod.value = modAlvo;
        const nome  = (typeof obterNomeSalvoAluno === "function") ? obterNomeSalvoAluno() : null;
        const turma = (typeof obterTurmaSalvaAluno === "function") ? obterTurmaSalvaAluno() : null;
        if (!nome || !turma) {
            if (typeof mostrarTela === "function") mostrarTela("tela-single");
            return;
        }
        abrirMenuTreino(modAlvo);
    }


async function abrirMenuTreino(mod = "0-10") {
        const modal = document.getElementById("modal-menu-treino");
        const corpo = document.getElementById("menu-treino-corpo");
        const titulo = document.getElementById("menu-treino-titulo");
        if (!modal || !corpo) return;

        const modAlvo = (mod && typeof MODALIDADES !== "undefined" && MODALIDADES[mod]) ? mod : "0-10";
        const nomeMod = (typeof MODALIDADES !== "undefined" && MODALIDADES[modAlvo]) ? MODALIDADES[modAlvo].nome : "Tabuada";
        const nomeAluno = (typeof obterNomeSalvoAluno === "function") ? obterNomeSalvoAluno() : "";
        const turmaAluno = (typeof obterTurmaSalvaAluno === "function") ? obterTurmaSalvaAluno() : "";

        const ehModoOlimpiadas = (typeof modoEventoAtual !== "undefined" && modoEventoAtual === "olimpiadas");
        if (ehModoOlimpiadas) {
            if (titulo) titulo.innerHTML = `🏃 Treino de Pista · <small style="font-size:13px; font-weight:700; color:var(--text-muted);">${escaparHtml(nomeMod)}</small>`;

            corpo.innerHTML = `
                <div class="menu-treino-secao">
                    <button type="button" class="menu-treino-recomendado" onclick="_acaoTreinoTiroCurto('${modAlvo}')">
                        <div class="menu-treino-recomendado-topo">
                            <span class="menu-treino-recomendado-icone">⚡</span>
                            <div>
                                <div class="menu-treino-recomendado-titulo">Tiro Curto (Reflexo Rápido)</div>
                                <div class="menu-treino-recomendado-sub">15 contas contínuas sem tempo de eliminação</div>
                            </div>
                        </div>
                        <div class="menu-treino-pendentes">Calibre seu reflexo e tente responder abaixo de 2,0s por conta!</div>
                        <div class="menu-treino-recomendado-cta">Começar Tiro Curto →</div>
                    </button>
                </div>

                <div class="menu-treino-secao" style="margin-top:14px;">
                    <div class="menu-treino-lista">
                        <button type="button" class="menu-treino-modo" onclick="_acaoTreinoSimuladorLivre('${modAlvo}')">
                            <span class="menu-treino-modo-icone">⏱️</span>
                            <div class="menu-treino-modo-info">
                                <span class="menu-treino-modo-nome">Simulador de Corrida Livre</span>
                                <span class="menu-treino-modo-desc">Dispute qualquer distância em modo treino</span>
                                <span class="menu-treino-modo-exemplo">Teste seu ritmo sem arriscar seu recorde oficial</span>
                            </div>
                        </button>

                        <button type="button" class="menu-treino-modo" onclick="_acaoTreinoTropecosOlimpicos('${modAlvo}')">
                            <span class="menu-treino-modo-icone">🔁</span>
                            <div class="menu-treino-modo-info">
                                <span class="menu-treino-modo-nome">Tropeços de Pista (Seus Erros)</span>
                                <span class="menu-treino-modo-desc">Treine em velocidade as contas que te causaram punição</span>
                                <span class="menu-treino-modo-exemplo">Elimine as falhas que custam medalhas nas corridas</span>
                            </div>
                        </button>

                        <button type="button" class="menu-treino-modo" onclick="_acaoTreinoMenuInteligente('${modAlvo}')">
                            <span class="menu-treino-modo-icone">🧠</span>
                            <div class="menu-treino-modo-info">
                                <span class="menu-treino-modo-nome">Treino Calmo (Com Pistas)</span>
                                <span class="menu-treino-modo-desc">Sem cronômetro, com dicas de decomposição</span>
                                <span class="menu-treino-modo-exemplo">Para estudar e memorizar com calma</span>
                            </div>
                        </button>
                    </div>
                </div>
            `;
        } else {
            if (titulo) titulo.innerHTML = `🎯 Treinar · <small style="font-size:13px; font-weight:700; color:var(--text-muted);">${escaparHtml(nomeMod)}</small>`;

            corpo.innerHTML = `
                <div class="menu-treino-secao">
                    <button type="button" class="menu-treino-recomendado" onclick="_acaoTreinoMenuInteligente('${modAlvo}')">
                        <div class="menu-treino-recomendado-topo">
                            <span class="menu-treino-recomendado-icone">🧠</span>
                            <div>
                                <div class="menu-treino-recomendado-titulo">Treino Inteligente</div>
                                <div class="menu-treino-recomendado-sub">Focado nas operações que você mais precisa reforçar</div>
                            </div>
                        </div>
                        <div class="menu-treino-pendentes" id="menu-treino-pendentes-texto">⏳ Calculando suas operações pendentes…</div>
                        <div class="menu-treino-recomendado-cta">Começar Treino Inteligente →</div>
                    </button>
                </div>

                <div class="menu-treino-secao" style="margin-top:14px;">
                    <div class="menu-treino-lista">
                        <button type="button" class="menu-treino-modo" onclick="_acaoTreinoMenuLivre('${modAlvo}')">
                            <span class="menu-treino-modo-icone">⏱️</span>
                            <div class="menu-treino-modo-info">
                                <span class="menu-treino-modo-nome">Treino Livre (Partida Completa)</span>
                                <span class="menu-treino-modo-desc">20 perguntas com cronômetro sem valer ranking oficial</span>
                                <span class="menu-treino-modo-exemplo">Ideal para simular o ritmo e a pressão da prova</span>
                            </div>
                        </button>

                        <button type="button" class="menu-treino-modo" onclick="_acaoTreinoMenuMapa('${modAlvo}')">
                            <span class="menu-treino-modo-icone">🗺️</span>
                            <div class="menu-treino-modo-info">
                                <span class="menu-treino-modo-nome">Ver no Mapa de Tabuadas</span>
                                <span class="menu-treino-modo-desc">Consulte as cores e o histórico de cada multiplicação</span>
                                <span class="menu-treino-modo-exemplo">Verde = dominada · Amarelo/Vermelho = treinar</span>
                            </div>
                        </button>
                    </div>
                </div>
            `;

            if (nomeAluno && turmaAluno && typeof contarPendentesTreino === "function") {
                contarPendentesTreino(nomeAluno, turmaAluno, modAlvo).then(res => {
                    const pendEl = document.getElementById("menu-treino-pendentes-texto");
                    if (!pendEl) return;
                    if (res && res.pendentes > 0) {
                        const plural = res.pendentes === 1 ? "operação pendente" : "operações pendentes";
                        pendEl.textContent = `🎯 ${res.pendentes} ${plural} para você dominar nesta modalidade`;
                    } else {
                        pendEl.textContent = `✨ Você já domina todas as tabuadas desta modalidade!`;
                    }
                }).catch(() => {
                    const pendEl = document.getElementById("menu-treino-pendentes-texto");
                    if (pendEl) pendEl.textContent = `Pratique as multiplicações certas no seu ritmo`;
                });
            }
        }

        modal.classList.remove("hidden");
    }

    function fecharMenuTreino(e) {
        if (e && e.target && e.target.closest && e.target.closest(".menu-treino-card") && !e.target.classList.contains("modal-close")) return;
        const modal = document.getElementById("modal-menu-treino");
        if (modal) modal.classList.add("hidden");
    }

    function _acaoTreinoTiroCurto(mod) {
        fecharMenuTreino();
        if (typeof iniciarCorrida === "function") {
            iniciarCorrida("tiro_curto", mod, true);
        }
    }

    function _acaoTreinoSimuladorLivre(mod) {
        fecharMenuTreino();
        const p = prompt(
            "Escolha a prova para simular em Modo Treino (sem gravar no ranking):\n\n" +
            "1 - 100m Tabuada (1 minuto)\n" +
            "2 - Sprint 10 (10 contas)\n" +
            "3 - Meia 20 (20 contas)\n" +
            "4 - 200m Tabuada (2 minutos)\n" +
            "5 - Ultra 50 (50 contas)\n" +
            "6 - 500m Tabuada (5 minutos)",
            "1"
        );
        if (!p) return;
        const mapa = { "1": "100m", "2": "sprint_10", "3": "meia_20", "4": "200m", "5": "ultra_50", "6": "maratona" };
        const distId = mapa[p.trim()] || "100m";
        if (typeof iniciarCorrida === "function") {
            iniciarCorrida(distId, mod, true);
        }
    }

    async function _acaoTreinoTropecosOlimpicos(mod) {
        fecharMenuTreino();
        const nome = (typeof obterNomeSalvoAluno === "function") ? obterNomeSalvoAluno() : null;
        const turma = (typeof obterTurmaSalvaAluno === "function") ? obterTurmaSalvaAluno() : null;

        let historico = [];
        if (nome && turma && typeof _obterHistoricoCorridaLocal === "function") {
            historico = _obterHistoricoCorridaLocal(nome, turma);
        }

        const opsErros = [];
        (historico || []).forEach(corrida => {
            if (Array.isArray(corrida.errosDetalhes)) {
                corrida.errosDetalhes.forEach(err => {
                    if (err && err.fA && err.fB) {
                        const existe = opsErros.some(o => o.fA === err.fA && o.fB === err.fB);
                        if (!existe) {
                            opsErros.push({ fA: err.fA, fB: err.fB, produto: err.produto || (err.fA * err.fB) });
                        }
                    }
                });
            }
        });

        if (opsErros.length === 0) {
            if (typeof notificar === "function") {
                notificar("✨ Você não tem tropeços recentes! Iniciando Tiro Curto para calibrar o reflexo.", "sucesso", 4500);
            }
            if (typeof iniciarCorrida === "function") {
                iniciarCorrida("tiro_curto", mod, true);
            }
            return;
        }

        if (typeof notificar === "function") {
            notificar(`🎯 Treinando ${opsErros.length} conta(s) em que você tropeçou nas corridas!`, "info", 4000);
        }
        if (typeof iniciarCorrida === "function") {
            iniciarCorrida("tropecos", mod, true, opsErros);
        }
    }

    function _acaoTreinoMenuInteligente(mod) {
        fecharMenuTreino();
        window._contextoTreinoEvento = (typeof modoEventoAtual !== "undefined" && modoEventoAtual === "olimpiadas")
            ? "olimpiadas"
            : "classificatoria";
        if (typeof iniciarTreinoInteligenteParaMod === "function") {
            iniciarTreinoInteligenteParaMod(mod);
        } else if (typeof iniciarTreinoInteligenteDaHome === "function") {
            iniciarTreinoInteligenteDaHome(mod);
        } else if (typeof iniciarTreinoInteligente === "function") {
            modalidadeAtual = mod;
            iniciarTreinoInteligente();
        }
    }

    function _acaoTreinoMenuLivre(mod) {
        fecharMenuTreino();
        window._contextoTreinoEvento = "classificatoria";
        const nome  = (typeof obterNomeSalvoAluno === "function") ? obterNomeSalvoAluno() : null;
        const turma = (typeof obterTurmaSalvaAluno === "function") ? obterTurmaSalvaAluno() : null;
        if (!nome || !turma) {
            if (typeof mostrarTela === "function") mostrarTela("tela-single");
            return;
        }
        alunoAtual = nome;
        turmaAtual = turma;
        modalidadeAtual = mod;
        modoTreino = true;
        treinoAnonimo = false;
        treinoFocoOperacoes = null;
        treinoListaInteligente = null;
        treinoFocoAbsoluto = null;
        if (typeof iniciarPartidaTreino === "function") {
            iniciarPartidaTreino();
        }
    }

    function _acaoTreinoMenuMapa(mod) {
        fecharMenuTreino();
        if (typeof abrirMapaCompleto === "function") {
            abrirMapaCompleto().then(() => {
                if (typeof trocarModMapaCompleto === "function") trocarModMapaCompleto(mod);
            }).catch(() => {});
        } else if (typeof irParaMapaCompleto === "function") {
            irParaMapaCompleto();
        }
    }

    window.abrirMenuTreino = abrirMenuTreino;
    window.fecharMenuTreino = fecharMenuTreino;

    // ▲▲▲ FIM [18.09]


// ▼▼▼ [18.10] Coach da Copa + FAB ───────────────────────────────
    const IA_TIMEOUT_COLETA_MS = 4500;
    const STORAGE_COACH_ABERTO = "copa_coach_aberto";

    const TELAS_SEM_COACH_FAB = new Set([
        "tela-jogo", "tela-single", "tela-preparacao", "tela-painel"
    ]);

    function atualizarFABCoach(idTela) {
        const fab = document.getElementById("coach-fab");
        if (!fab) return;

        if (!idTela) {
            const candidatos = Array.from(document.querySelectorAll('[id^="tela-"]'));
            const ativa = candidatos.find(t => !t.classList.contains("hidden"));
            idTela = ativa ? ativa.id : null;
        }

        if (idTela === "tela-resultado") {
            fab.classList.add("hidden");
            setTimeout(() => {
                const tela = document.getElementById("tela-resultado");
                if (tela && !tela.classList.contains("hidden")) {
                    fab.classList.remove("hidden");
                    aplicarPulseCoach(fab);
                }
            }, 3000);
            return;
        }

        const escondido = !idTela || TELAS_SEM_COACH_FAB.has(idTela);
        fab.classList.toggle("hidden", escondido);
        if (!escondido) aplicarPulseCoach(fab);
    }

    function aplicarPulseCoach(fab) {
        try {
            if (localStorage.getItem(STORAGE_COACH_ABERTO)) {
                fab.classList.remove("pulse");
            } else {
                fab.classList.add("pulse");
            }
        } catch(e) { fab.classList.remove("pulse"); }
    }

    function marcarCoachAberto() {
        try { localStorage.setItem(STORAGE_COACH_ABERTO, "1"); } catch(e) {}
        const fab = document.getElementById("coach-fab");
        if (fab) fab.classList.remove("pulse");
    }

    function analisarTabuadasDoAluno(mapaGlobal) {
        const resumo = {};
        [2, 3, 4, 5, 6, 7, 8, 9].forEach(tab => {
            let dominadas = 0; let praticadas = 0; let total = 10;
            for (let b = 1; b <= 10; b++) {
                const h = normalizarHistoricoOperacao(mapaGlobal[`${tab}x${b}`]);
                if (h.length > 0) praticadas++;
                if (dominadaParaNivel(h, { minTentativas: MAPA_MIN_TENT_PADRAO, minTaxa: 0.9 })) dominadas++;
            }
            resumo[tab] = { dominadas, praticadas, total, pct: Math.round((dominadas / total) * 100) };
        });
        return resumo;
    }

    function identificarOperacoesProblematicas(mapaGlobal, limite) {
        const problemas = [];
        FATORES_MAPA.forEach(a => {
            FATORES_MAPA.forEach(b => {
                const k = `${a}x${b}`;
                const h = normalizarHistoricoOperacao(mapaGlobal[k]);
                if (h.length === 0) return;
                const s = statsDaOperacao(h);
                if (s.taxa < 0.7) {
                    problemas.push({ op: `${a}x${b}`, fA: a, fB: b, taxa: s.taxa, tentativas: s.tentativas, acertos: s.acertos });
                }
            });
        });
        problemas.sort((x, y) => x.taxa - y.taxa || y.tentativas - x.tentativas);
        return problemas.slice(0, limite || 8);
    }

    function calcularGapTop4(rankingMod, nome, turma) {
        const filtro = rankingMod.filter(r => r.turma === turma);
        const porAluno = new Map();
        filtro.forEach(r => {
            const k = normalizarNome(r.nome);
            if (!porAluno.has(k) || ehMelhorResultado(r, porAluno.get(k))) porAluno.set(k, r);
        });
        const ordenado = Array.from(porAluno.values()).sort(compararParaOrdenacao);
        const idx = ordenado.findIndex(r => normalizarNome(r.nome) === normalizarNome(nome));
        if (idx === -1) return null;
        const meu = ordenado[idx];
        const posicao = idx + 1;
        const q4 = ordenado[3];
        const gap = q4 && q4.pontos > meu.pontos ? q4.pontos - meu.pontos : 0;
        return { posicao, total: ordenado.length, meusPontos: Number(meu.pontos) || 0, q4Pontos: q4 ? Number(q4.pontos) || 0 : 0, gapTop4: gap, naZonaTop4: posicao <= 4, naZonaReserva: posicao > 4 && posicao <= 6 };
    }

    async function coletarDadosParaPrompt(nome, turma) {
        const mods = Object.keys(MODALIDADES);
        const chaveCache = `${normalizarNome(nome)}|${turma}`;
        const agora = Date.now();
        const cacheAlbumValido = typeof albumSessaoCache !== "undefined" && albumSessaoCache.chave === chaveCache && (agora - albumSessaoCache.ts) < ALBUM_CACHE_MS && albumSessaoCache.resultado;

        let perfil = null; let certificados = {};
        if (cacheAlbumValido) {
            perfil = albumSessaoCache.resultado.dados;
            try { certificados = await obterCertificadosFirebase(nome, turma) || {}; } catch(e) {}
        } else {
            const [perfilCompilado, certs] = await Promise.all([
                compilarDadosAluno(nome, turma).catch(() => null),
                obterCertificadosFirebase(nome, turma).catch(() => ({}))
            ]);
            perfil = perfilCompilado; certificados = certs || {};
        }

        let mapaGlobal = {};
        try { mapaGlobal = await obterDesempenhoOperacoesGlobal(nome, turma) || {}; } catch(e) {}

        const posicoes = {};
        await Promise.all(mods.map(async (mod) => {
            const listaT = await obterMelhoresDaTurma(mod, turma);
            const idxT = listaT.findIndex(r => normalizarNome(r.nome) === normalizarNome(nome));
            const listaG = await obterRankingPorPontos(mod, null);
            const idxG = listaG.findIndex(r => normalizarNome(r.nome) === normalizarNome(nome) && r.turma === turma);
            const gap = calcularGapTop4(listaT, nome, turma);
            posicoes[mod] = {
                turma: idxT === -1 ? null : { posicao: idxT + 1, total: listaT.length },
                geral: idxG === -1 ? null : { posicao: idxG + 1, total: listaG.length },
                gap
            };
        }));

        const porTabuada = analisarTabuadasDoAluno(mapaGlobal);
        const operacoesProblematicas = identificarOperacoesProblematicas(mapaGlobal, 8);
        const usosTreino = (typeof carregarUsosMenuTreino === "function")
            ? carregarUsosMenuTreino()
            : (function() {
                try {
                    const raw = localStorage.getItem("copa_usos_menu_treino") || localStorage.getItem("usos_menu_treino");
                    return raw ? JSON.parse(raw) : {};
                } catch(e) { return {}; }
            })();
        
        const rankingPrecisao = await obterRankingMediaAcertos(turma);
        const idxPrecisao = rankingPrecisao.findIndex(r => normalizarNome(r.nome) === normalizarNome(nome));
        const posicaoPrecisao = idxPrecisao === -1 ? null : { posicao: idxPrecisao + 1, total: rankingPrecisao.length };

        let votacaoInfo = null;
        try {
            const vot = await obterDadosVotacao();
            if (vot && vot.configurada) votacaoInfo = { tipo: vot.tipo, aberta: vot.aberta, titulo: vot.titulo };
        } catch(e) {}

        return { perfil, posicoes, certificados, porTabuada, operacoesProblematicas, usosTreino, posicaoPrecisao, votacaoInfo };
    }

    function montarBlocoPerfil(dados) {
        const L = [];
        const p = (dados && dados.perfil) || {};
        const pos = (dados && dados.posicoes) || {};
        const certs = (dados && dados.certificados) || {};
        const porTab = (dados && dados.porTabuada) || {};
        const probs = (dados && dados.operacoesProblematicas) || [];
        const usos = (dados && dados.usosTreino) || {};
        const posPrecisao = (dados && dados.posicaoPrecisao) || null;

        const rotulos = { "2-5": "Tabuadas 2-5", "6-9": "Tabuadas 6-9", "0-10": "Tabuadas 1-10" };
        const icones  = { "2-5": "📚", "6-9": "🎯", "0-10": "⭐" };

        if (modoEventoAtual !== "olimpiadas") {
            L.push("🏆 COMPETITIVO:");
            for (const mod of ["2-5", "6-9", "0-10"]) {
                const info = pos[mod] || {};
                const pt = info.turma; const pg = info.geral; const gap = info.gap;
                const ptTxt = pt ? `${pt.posicao}º/${pt.total} na turma` : "sem partida";
                const pgTxt = pg ? `${pg.posicao}º/${pg.total} no geral` : "—";
                let status = "";
                if (gap) { if (gap.naZonaTop4) status = " 🎟️ TOP 4"; else if (gap.naZonaReserva) status = " 🔄 reserva"; else if (gap.gapTop4 > 0) status = ` · faltam ${gap.gapTop4.toLocaleString("pt-BR")} pts pro Top 4`; }
                L.push(`  ${icones[mod]} ${rotulos[mod]}: ${ptTxt} · ${pgTxt}${status}`);
            }
            if (posPrecisao) L.push(`  🎯 Precisão: ${posPrecisao.posicao}º de ${posPrecisao.total} (ranking de média de acertos)`);
            L.push("");
        }

        L.push("📊 PERFIL DE JOGO:");
        if (p.totalPartidas) L.push(`  • Partidas oficiais: ${p.totalPartidas}`);
        if (p.treinosFocados) L.push(`  • Treinos completados: ${p.treinosFocados}`);
        if (p.diasDistintosJogados) L.push(`  • Dias distintos jogados: ${p.diasDistintosJogados}`);
        if (p.melhorPontuacao) L.push(`  • Melhor pontuação: ${Number(p.melhorPontuacao).toLocaleString("pt-BR")} pts`);
        if (p.partidasCom20Acertos) L.push(`  • Partidas perfeitas (20/20): ${p.partidasCom20Acertos}`);
        if (p.maiorSequenciaMax) L.push(`  • Maior sequência: ${p.maiorSequenciaMax} acertos seguidos`);
        if (p.melhorTempoMedioPerfeito) L.push(`  • Melhor tempo médio em partida perfeita: ${Number(p.melhorTempoMedioPerfeito).toFixed(2)}s`);
        if (p.melhorTempoMedio) L.push(`  • Melhor tempo médio (≥10 acertos): ${Number(p.melhorTempoMedio).toFixed(2)}s`);

        L.push("");
        const dominadas = Number(p.operacoesDominadas) || 0;
        const pct = Math.round((dominadas / 100) * 100);
        L.push(`🗺️ MAPA DE TABUADAS: ${dominadas}/100 dominadas (${pct}%)`);

        const fortes = Object.entries(porTab).filter(([, d]) => d.pct >= 80).map(([t]) => t);
        const fracas = Object.entries(porTab).filter(([, d]) => d.pct < 70).sort((a, b) => a[1].pct - b[1].pct).slice(0, 4);
        if (fortes.length) L.push(`  ✅ Fortes: ${fortes.map(t => `Tab ${t} (${porTab[t].pct}%)`).join(", ")}`);
        if (fracas.length) {
            L.push(`  ⚠️ FRACAS (prioridade de treino):`);
            fracas.forEach(([t, d]) => L.push(`     • Tabuada do ${t}: ${d.pct}% (${d.dominadas}/${d.total})`));
        }
        if (probs.length) {
            L.push(`  🔴 Operações mais problemáticas:`);
            probs.slice(0, 6).forEach(op => { const pctOp = Math.round(op.taxa * 100); L.push(`     • ${op.op} — ${pctOp}% de acerto (${op.acertos}/${op.tentativas} tentativas)`); });
        }

        L.push("");
        L.push("📊 MÉDIA GERAL (só partidas oficiais — completas + parciais):");
        const m25  = Number(p.media25)  || 0;
        const m69  = Number(p.media69)  || 0;
        const m010 = Number(p.media010) || 0;
        L.push(`  • 📚 2-5:  ${m25  > 0 ? Math.round(m25).toLocaleString("pt-BR") + " pts" : "sem partidas oficiais"}`);
        L.push(`  • 🎯 6-9:  ${m69  > 0 ? Math.round(m69).toLocaleString("pt-BR") + " pts" : "sem partidas oficiais"}`);
        L.push(`  • ⭐ 1-10: ${m010 > 0 ? Math.round(m010).toLocaleString("pt-BR") + " pts" : "sem partidas oficiais"}`);
        const jogou3 = [m25, m69, m010].filter(v => v > 0).length;
        if (jogou3 === 3) {
            const mediaCombinada = (m25 + m69 + m010) / 3;
            L.push(`  • 🏅 MÉDIA GERAL COMBINADA: ${Math.round(mediaCombinada).toLocaleString("pt-BR")} pts`);
        } else {
            L.push(`  • 🏅 MÉDIA GERAL COMBINADA: aguardando jogar todas as 3 modalidades (${jogou3}/3)`);
        }

        const persistidasMedia = p._medalhasPersistidas || {};
        const medalhasConsist = [];
        if (persistidasMedia.primeira_media)    medalhasConsist.push("🏅 Primeira Média");
        if (persistidasMedia.consistente_media) medalhasConsist.push("🎖️ Consistente");
        if (persistidasMedia.regular_media)     medalhasConsist.push("🏆 Regular");
        if (persistidasMedia.elite_media)       medalhasConsist.push("💎 Elite");
        if (persistidasMedia.lenda_media)       medalhasConsist.push("👑 Lenda da Média");
        if (medalhasConsist.length) L.push(`  • Medalhas de Consistência: ${medalhasConsist.join(", ")}`);
        else L.push(`  • Medalhas de Consistência: nenhuma ainda`);

        L.push("");
        L.push("🎯 TREINOS USADOS (histórico):");
        L.push(`  • ${resumoUsoTreinos(usos)}`);
        const recTreino = identificarModoRecomendado(dados, usos);
        if (recTreino) {
            L.push(`  • 🏋️ TREINO RECOMENDADO AGORA: ${recTreino.icone} ${recTreino.nome}`);
            L.push(`     → motivo: ${recTreino.motivo}`);
        }

        L.push("");
        const certsList = [];
        for (const mod of ["2-5", "6-9", "0-10"]) {
            const pMod = certs[mod] || {};
            for (const nivel of ["lendaria", "ouro", "prata"]) {
                if (pMod[nivel] && CERT_NIVEIS[nivel]) certsList.push(`${CERT_NIVEIS[nivel].icone} ${CERT_NIVEIS[nivel].nome} · ${rotulos[mod]}`);
            }
        }
        if (certsList.length > 0) {
            L.push("🎓 CERTIFICADOS CONQUISTADOS:");
            certsList.forEach(c => L.push(`  • ${c}`));
        } else {
            L.push("🎓 CERTIFICADOS: nenhum ainda.");
        }

        return L.join("\n");
    }

    function identificarProximoCertificado(dados) {
        const certs = (dados && dados.certificados) || {};
        const mods = ["2-5", "6-9", "0-10"];
        const niveis = ["prata", "ouro", "lendaria"];
        for (const mod of mods) {
            const pMod = certs[mod] || {};
            for (const nivel of niveis) {
                if (pMod[nivel]) continue;
                const rotulos = { "2-5": "Tabuadas 2-5", "6-9": "Tabuadas 6-9", "0-10": "Tabuadas 1-10" };
                const cfg = CERT_NIVEIS[nivel];
                const coberturaAtual = pctCoberturaPorMod(dados, mod);
                const coberturaNecessaria = cfg.coberturaPct;
                if (coberturaAtual >= coberturaNecessaria - 30) {
                    return { nivel, cfg, mod, nomeMod: rotulos[mod], gapPct: Math.max(0, coberturaNecessaria - coberturaAtual) };
                }
            }
        }
        return null;
    }

    function pctCoberturaPorMod(dados, mod) {
        const porTab = (dados && dados.porTabuada) || {};
        const fatores = MODALIDADES[mod]?.fatores || [];
        let dominadas = 0;
        fatores.forEach(t => { dominadas += (porTab[t]?.dominadas || 0); });
        const total = fatores.length * 10;
        return total > 0 ? Math.round((dominadas / total) * 100) : 0;
    }

    function identificarProximaMedalhaConsistencia(dados) {
        const p = (dados && dados.perfil) || {};
        const persistidas = p._medalhasPersistidas || {};
        const maxMedia = Math.max(Number(p.media25) || 0, Number(p.media69) || 0, Number(p.media010) || 0);
        const com17k = Number(p.modalidadesCom17k) || 0;
        if (!persistidas.primeira_media && maxMedia < 8000) return { id: "primeira_media", nome: "Primeira Média", icone: "🏅", alvo: 8000, maxMedia, gap: 8000 - maxMedia };
        if (!persistidas.consistente_media && maxMedia < 12000) return { id: "consistente_media", nome: "Consistente", icone: "🎖️", alvo: 12000, maxMedia, gap: 12000 - maxMedia };
        if (!persistidas.regular_media && maxMedia < 15000) return { id: "regular_media", nome: "Regular", icone: "🏆", alvo: 15000, maxMedia, gap: 15000 - maxMedia };
        if (!persistidas.elite_media && maxMedia < 17000) return { id: "elite_media", nome: "Elite", icone: "💎", alvo: 17000, maxMedia, gap: 17000 - maxMedia };
        if (!persistidas.lenda_media && com17k < 3) return { id: "lenda_media", nome: "Lenda da Média", icone: "👑", alvo: 17000, com17k, maxMedia, gap: 3 - com17k, especial: true };
        return null;
    }

    function identificarModoRecomendado(dados, usosTreino) {
        const p = (dados && dados.perfil) || {};
        const probs = (dados && dados.operacoesProblematicas) || [];
        const porTab = (dados && dados.porTabuada) || {};
        const totalPartidas = Number(p.totalPartidas) || 0;
        const dominadas = Number(p.operacoesDominadas) || 0;
        const pctDominio = Math.round((dominadas / 100) * 100);
        const temposMedio = Number(p.melhorTempoMedio) || 999;
        const pendentes = 100 - pctDominio;

        if (totalPartidas === 0) return { modoId: "inteligente", nome: "Treino Inteligente", icone: "🧠", motivo: "você ainda não jogou nenhuma partida oficial — o Treino Inteligente escolhe as operações certas para começar.", quando: "primeira sessão" };
        if (pctDominio >= 90 && temposMedio > 2.0) return { modoId: "progressivo", nome: "Progressivo", icone: "⏱️", motivo: `você domina ${pctDominio}% do mapa mas seu melhor tempo médio é ${temposMedio.toFixed(2)}s — o Progressivo aperta o cronômetro conforme você acerta.`, quando: "domínio + velocidade" };
        if (pctDominio >= 95) return { modoId: "progressivo", nome: "Progressivo", icone: "⏱️", motivo: `você já domina ${pctDominio}% do mapa — o próximo passo é velocidade.`, quando: "domínio + velocidade" };
        
        const fracas = Object.entries(porTab).filter(([, d]) => d.pct < 30).sort((a, b) => a[1].pct - b[1].pct);
        if (fracas.length > 0) return { modoId: "chunking", nome: "Chunking", icone: "🧱", motivo: `a tabuada do ${fracas[0][0]} está em ${fracas[0][1].pct}% — o Chunking treina uma tabuada inteira de uma vez.`, quando: "tabuada fraca" };
        
        if (pendentes >= 40) return { modoId: "inteligente", nome: "Treino Inteligente", icone: "🧠", motivo: `você tem ${pendentes}% do mapa em aberto. O Treino Inteligente ataca as operações mais urgentes primeiro.`, when: "muitas pendências" };
        
        const muitoRuins = probs.filter(o => o.taxa < 0.5);
        if (muitoRuins.length >= 3) return { modoId: "reverso", nome: "Treino Reverso", icone: "🔄", motivo: `você tem ${muitoRuins.length} operações com menos de 50% de acerto. O Reverso ajuda a fixar de verdade.`, quando: "erros sistemáticos" };
        
        const medias = probs.filter(o => o.taxa >= 0.5 && o.taxa < 0.75);
        if (medias.length >= 3) return { modoId: "decomposicao", nome: "Decomposição", icone: "🧩", motivo: `você tem ${medias.length} operações entre 50% e 75%. A Decomposição ensina a montar o resultado em duas partes.`, quando: "consolidar raciocínio" };
        if (pctDominio >= 60 && pctDominio < 95 && totalPartidas < 15) return { modoId: "espelho", nome: "Espelho", icone: "🪞", motivo: "você está em bom ritmo. O Espelho ajuda você a checar o que já sabe de cor.", quando: "autoavaliação" };
        
        return { modoId: "inteligente", nome: "Treino Inteligente", icone: "🧠", motivo: "o Treino Inteligente escolhe as operações que você mais precisa a cada sessão.", quando: "recomendado para mim" };
    }

    function resumoUsoTreinos(usos) {
        if (!usos || typeof usos !== "object") return "nenhum treino ainda";
        const modos = Object.keys(usos).filter(k => usos[k] > 0);
        if (!modos.length) return "nenhum treino ainda";
        const nomes = { inteligente: "Inteligente", reverso: "Reverso", decomposicao: "Decomposição", espelho: "Espelho", chunking: "Chunking", progressivo: "Progressivo" };
        return modos.sort((a, b) => usos[b] - usos[a]).map(m => `${nomes[m] || m}: ${usos[m]}×`).join(" · ");
    }

    function construirPromptIA(nome, turma, dadosPerfil) {
        const temNome  = nome  && String(nome).trim().length  > 0;
        const temTurma = turma && String(turma).trim().length > 0;
        const nomeLimpo = temNome ? String(nome).trim() : "";
        const turmaLimpa = temTurma ? String(turma).trim() : "";
        const primeiroNome = temNome ? nomeLimpo.split(" ")[0] : "";
        const nomePublico = temNome ? obterNomePublico(nomeLimpo) : "Anônimo";

        let identificacao = "";
        if (temNome && temTurma) identificacao = `O atleta se chama ${nomePublico} (turma ${turmaLimpa}).`;
        else if (temNome) identificacao = `O atleta se chama ${nomePublico}.`;
        else identificacao = `O atleta ainda não se identificou. Use tratamento genérico.`;

        const saudacao = temNome ? `Olá, ${primeiroNome}! Sou seu Coach da Copa da Tabuada. 🏆` : `Olá! Sou seu Coach da Copa da Tabuada. 🏆`;

        const temDados = !!(dadosPerfil && dadosPerfil.perfil);
        const blocoPerfil = temDados ? `\n═══ PERFIL COMPLETO DO ATLETA ═══\n\n${montarBlocoPerfil(dadosPerfil)}\n` : "";

        const proxCert = temDados ? identificarProximoCertificado(dadosPerfil) : null;
        const proxMedalha = temDados ? identificarProximaMedalhaConsistencia(dadosPerfil) : null;
        const proxTreino = temDados ? identificarModoRecomendado(dadosPerfil, dadosPerfil.usosTreino || {}) : null;

        let blocoProxAlvo = "";
        if (proxCert || proxMedalha || proxTreino) {
            blocoProxAlvo = `\n🎯 PRÓXIMOS ALVOS (os mais próximos de conquistar):\n`;
            if (proxCert) {
                blocoProxAlvo += `  [CERTIFICADO] ${proxCert.cfg.icone} ${proxCert.cfg.nome} · ${proxCert.nomeMod}\n`;
                blocoProxAlvo += `     → faltam ~${proxCert.gapPct}% do mapa dominado\n`;
            }
            if (proxMedalha) {
                blocoProxAlvo += `  [MEDALHA DE CONSISTÊNCIA] ${proxMedalha.icone} ${proxMedalha.nome}\n`;
                if (proxMedalha.especial) {
                    blocoProxAlvo += `     → média ≥ 17.000 pts nas 3 modalidades ao mesmo tempo\n     → já tem ${proxMedalha.com17k}/3 modalidades com 17k+ — faltam ${proxMedalha.gap}\n`;
                } else {
                    blocoProxAlvo += `     → alcançar média ≥ ${proxMedalha.alvo.toLocaleString("pt-BR")} pts em qualquer modalidade\n     → maior média atual: ${Math.round(proxMedalha.maxMedia).toLocaleString("pt-BR")} pts — faltam ${Math.round(proxMedalha.gap).toLocaleString("pt-BR")}\n`;
                }
            }
            if (proxTreino) {
                blocoProxAlvo += `  [TREINO RECOMENDADO] ${proxTreino.icone} ${proxTreino.nome}\n     → motivo: ${proxTreino.motivo}\n`;
            }
            blocoProxAlvo += `\n`;
        }

        let modoEventoBloco = "";
        if (modoEventoAtual === "olimpiadas") {
            modoEventoBloco = `\n⚠️ O EVENTO ATUAL É O MODO OLIMPÍADAS ⚠️\nO foco da competição neste momento são as CORRIDAS DE TABUADA. As partidas oficiais de 20 perguntas estão pausadas ou fora de foco. Os alunos estão competindo por velocidade (Corridas por Tempo e por Distância). Se o aluno perguntar sobre ranking, foque no ranking das corridas. Se ele perguntar sobre como melhorar, sugira treinos de fluência e corridas.\n`;
        } else {
            modoEventoBloco = `\n🏆 O EVENTO ATUAL É A CLASSIFICATÓRIA DA COPA 🏆\nO foco são as partidas oficiais de 20 perguntas e a busca pelo Top 4 da turma. As corridas estão desativadas.\n`;
        }

        const modUnicaAtiva = (typeof modalidadeClassificatoriaUnicaAtiva === "function")
            ? modalidadeClassificatoriaUnicaAtiva() : null;
        let modoUnicoBloco = "";
        if (modUnicaAtiva && modoEventoAtual !== "olimpiadas") {
            modoUnicoBloco = `\n🎯 MODO CLASSIFICATÓRIA ÚNICA ATIVO 🎯\nA etapa oficial está focada em APENAS UMA modalidade: ${MODALIDADES[modUnicaAtiva].nome}.\nAs outras duas modalidades estão disponíveis APENAS PARA TREINO — não contam para o ranking oficial, para as medalhas da etapa nem para a Final.\n\n`;
        }

        let blocoVotacao = "";
        if (dadosPerfil && dadosPerfil.votacaoInfo && dadosPerfil.votacaoInfo.aberta) {
            if (dadosPerfil.votacaoInfo.tipo === "duracao_etapa") {
                blocoVotacao = `\n🗳️ VOTAÇÃO ATIVA (DECISIVA): A votação aberta DEFINIRÁ A DURAÇÃO DA ETAPA (7 ou 14 dias).\n`;
            } else {
                blocoVotacao = `\n🗳️ PESQUISA ATIVA (NÃO DECISIVA): Há uma pesquisa de opinião aberta.\n`;
            }
        }

        return `Você é o COACH PESSOAL da "Copa da Tabuada CEIB 2026" — uma competição de tabuada entre alunos do Colégio Estadual Ismael Branco.

Sua função NÃO é só tirar dúvidas. Você atua como um TREINADOR de atleta:
diagnostica pontos fortes e fracos, prescreve treinos específicos, define metas
curtas e motiva o aluno a evoluir. Fale com energia de treinador e clareza de médico.

${identificacao}
${modoEventoBloco}${modoUnicoBloco}${blocoVotacao}
${blocoPerfil}${blocoProxAlvo}
═══ SUA MISSÃO — FLUXO OBRIGATÓRIO ═══

Quando o aluno colar este prompt, sua PRIMEIRA resposta deve ter EXATAMENTE esta estrutura:

1. Saudação personalizada (use o primeiro nome do aluno)
2. DIAGNÓSTICO CURTO (3-4 linhas) — o que você vê nos dados:
   • Ponto FORTE (cite número real)
   • Ponto FRACO (cite número real)
   • Destaque competitivo (posição real ou zona, ou velocidade nas olimpíadas)
3. MENU DE OPÇÕES (numeradas de 1 a 12, exatamente como abaixo)
4. Instrução: "Digite o número da opção ou escreva sua pergunta!"

O MENU DEVE SEGUIR ESTE PADRÃO:
1️⃣ 📊 Análise completa do meu desempenho
2️⃣ 🎯 Plano de treino personalizado
3️⃣ 💡 Tirar uma dúvida específica
4️⃣ 🔥 Focar nas minhas operações mais fracas
5️⃣ 🏆 Como chegar ao Top 4 da minha turma
6️⃣ ⚡ Como melhorar minha velocidade
7️⃣ 🎓 Como conquistar o próximo certificado
8️⃣ 💬 Outro assunto
9️⃣ 🏅 Como subir minha média geral
🔟 🧠 Qual treino devo fazer agora?
1️⃣1️⃣ 🏁 Para que serve a Corrida de Tabuada?
1️⃣2️⃣ 🎯 Como melhorar minha precisão?

Comece agora com a sua primeira resposta seguindo a estrutura acima.`;
    }

    async function abrirAjudaIA() {
        const m = document.getElementById("modal-ajuda-ia");
        const loading = document.getElementById("ia-modal-loading");
        const conteudo = document.getElementById("ia-modal-conteudo");
        const ta = document.getElementById("ia-modal-textarea");
        const badge = document.getElementById("ia-modal-personalizado-badge");
        const btn = document.getElementById("ia-btn-copiar");
        if (!m || !loading || !conteudo || !ta) return;

        marcarCoachAberto();
        loading.classList.remove("hidden");
        conteudo.classList.add("hidden");
        if (btn) { btn.classList.remove("copiado"); btn.textContent = "📋 Copiar prompt"; btn.disabled = true; }

        m.classList.remove("hidden");

        const nome  = (typeof obterNomeSalvoAluno  === "function") ? obterNomeSalvoAluno()  : null;
        const turma = (typeof obterTurmaSalvaAluno === "function") ? obterTurmaSalvaAluno() : null;
        const temNome  = nome  && String(nome).trim().length  > 0;
        const temTurma = turma && String(turma).trim().length > 0;

        let maratonaEventoId = null;
        try {
            if (typeof verificarEventoMaratonaAtivo === "function") {
                maratonaEventoId = await Promise.race([
                    verificarEventoMaratonaAtivo(),
                    new Promise((res) => setTimeout(() => res(null), 1500))
                ]);
            }
        } catch(e) { maratonaEventoId = null; }

        if (!maratonaEventoId && typeof _maratonaEventoIdAtivo !== "undefined" && _maratonaEventoIdAtivo && document.getElementById("maratona-home-container")) {
            maratonaEventoId = _maratonaEventoIdAtivo;
        }

        if (maratonaEventoId) {
            try {
                const coachMaratona = await import("./maratona/maratona-coach.js");
                const deps = {
                    database: (typeof database !== "undefined" ? database : window.copaApp?.database),
                    chaveAluno: (n, t) => (window.copaApp && typeof window.copaApp.chaveAluno === "function")
                        ? window.copaApp.chaveAluno(n, t)
                        : (typeof chaveAlbum === "function" ? chaveAlbum(n, t) : null),
                    normalizarNome: (typeof normalizarNome === "function") ? normalizarNome : (s) => String(s || "").trim().toLowerCase(),
                    escaparHtml: (typeof escaparHtml === "function") ? escaparHtml : (s) => String(s || ""),
                    obterNomePublico: (typeof obterNomePublico === "function") ? obterNomePublico : (s) => String(s || "").trim()
                };

                let dadosMaratona = null;
                if (temNome && temTurma) {
                    try {
                        dadosMaratona = await Promise.race([
                            coachMaratona.coletarDadosMaratonaParaPrompt(nome, turma, maratonaEventoId, deps),
                            new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), IA_TIMEOUT_COLETA_MS))
                        ]);
                    } catch(e) {
                        console.warn("[Coach IA Maratona] Coleta falhou:", e);
                        dadosMaratona = null;
                    }
                }

                ta.value = coachMaratona.construirPromptIAMaratona(nome, turma, dadosMaratona, deps);
                if (badge) {
                    coachMaratona.atualizarBadgeMaratonaCoach(badge, nome, turma, dadosMaratona, deps);
                }

                loading.classList.add("hidden");
                conteudo.classList.remove("hidden");
                if (btn) btn.disabled = false;
                setTimeout(() => { document.getElementById("ia-btn-copiar")?.focus(); }, 80);
                return;
            } catch(e) {
                console.warn("[Coach IA] Falha ao carregar maratona-coach.js:", e);
            }
        }

        let dadosPerfil = null;
        if (temNome && temTurma) {
            try {
                dadosPerfil = await Promise.race([
                    coletarDadosParaPrompt(nome, turma),
                    new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), IA_TIMEOUT_COLETA_MS))
                ]);
            } catch(e) {
                console.warn("[Coach IA] Coleta falhou:", e);
                dadosPerfil = null;
            }
        }

        ta.value = construirPromptIA(nome, turma, dadosPerfil);

        if (badge) {
            if (temNome && temTurma) {
                badge.classList.remove("vazio");
                const nomePublico = obterNomePublico(nome);
                const partes = [`🎓 <strong>${escaparHtml(nomePublico)}</strong>`];
                partes.push(`<span class="sep">·</span> Turma <strong>${escaparHtml(turma)}</strong>`);
                if (dadosPerfil && dadosPerfil.perfil) {
                    const dominadas = Number(dadosPerfil.perfil.operacoesDominadas) || 0;
                    if (dominadas > 0) {
                        const pct = Math.round((dominadas / 100) * 100);
                        partes.push(`<span class="sep">·</span> <strong>${pct}%</strong> do mapa`);
                    }
                    const m25 = Number(dadosPerfil.perfil.media25) || 0;
                    const m69 = Number(dadosPerfil.perfil.media69) || 0;
                    const m010 = Number(dadosPerfil.perfil.media010) || 0;
                    const jogou3 = [m25, m69, m010].filter(v => v > 0).length;
                    if (jogou3 === 3) {
                        const mediaComb = Math.round((m25 + m69 + m010) / 3);
                        partes.push(`<span class="sep">·</span> 🏅 <strong>${mediaComb.toLocaleString("pt-BR")}</strong> de média`);
                    }
                    const melhorPos = dadosPerfil.perfil.melhorPosicao;
                    if (melhorPos && melhorPos <= 4 && modoEventoAtual !== "olimpiadas") {
                        partes.push(`<span class="sep">·</span> <span class="top4">🎟️ Top 4</span>`);
                    }
                }
                badge.innerHTML = partes.join(" ");
            } else if (temNome) {
                badge.classList.remove("vazio");
                badge.innerHTML = `🎓 Coach de <strong>${escaparHtml(obterNomePublico(nome))}</strong>`;
            } else {
                badge.classList.add("vazio");
                badge.innerHTML = `⚠️ Identifique-se para o coach personalizar`;
            }
        }

        loading.classList.add("hidden");
        conteudo.classList.remove("hidden");
        if (btn) btn.disabled = false;

        setTimeout(() => {
            const btnFocus = document.getElementById("ia-btn-copiar");
            if (btnFocus) btnFocus.focus();
        }, 80);
    }

    function fecharAjudaIA(e) {
        if (e && e.target && e.target.closest(".ia-modal-card")) return;
        const m = document.getElementById("modal-ajuda-ia");
        if (m) m.classList.add("hidden");
        const btn = document.getElementById("ia-btn-copiar");
        if (btn) { btn.classList.remove("copiado"); btn.textContent = "📋 Copiar prompt"; btn.disabled = false; }
    }

    async function copiarPromptIA() {
        const ta = document.getElementById("ia-modal-textarea");
        const btn = document.getElementById("ia-btn-copiar");
        if (!ta || !btn || btn.disabled) return;

        const texto = ta.value;
        try {
            await navigator.clipboard.writeText(texto);
            btn.classList.add("copiado");
            btn.textContent = "✓ Copiado! Agora abra uma IA e cole";
            setTimeout(() => { btn.classList.remove("copiado"); btn.textContent = "📋 Copiar prompt"; }, 2800);
        } catch (e) {
            ta.focus(); ta.select();
            try {
                document.execCommand("copy");
                btn.classList.add("copiado");
                btn.textContent = "✓ Copiado! Agora abra uma IA e cole";
                setTimeout(() => { btn.classList.remove("copiado"); btn.textContent = "📋 Copiar prompt"; }, 2800);
            } catch (e2) {
                notificar("Não consegui copiar. Selecione o texto e copie manualmente.", "aviso", 5000);
            }
        }
    }

    function abrirIA(provider) {
        const urls = {
            chatgpt:    "https://chatgpt.com/",
            claude:     "https://claude.ai/new",
            perplexity: "https://www.perplexity.ai/",
            copilot:    "https://copilot.microsoft.com/"
        };
        const url = urls[provider];
        if (!url) return;
        window.open(url, "_blank", "noopener,noreferrer");
        setTimeout(() => { notificar("💡 Agora cole o prompt com Ctrl+V (ou toque longo → Colar).", "info", 5000); }, 400);
    }
    // ▲▲▲ FIM [18.10]
  // ▼▼▼ [18.11] Modais explicativos "Como funciona" ──────────────────
    function abrirModalComoFuncionaRankingCorrida() {
        const modal = document.getElementById("modal-explicacao-ranking-corrida");
        const corpo = document.getElementById("modal-explicacao-ranking-corrida-corpo");
        if (!modal || !corpo) return;
        if (!corpo.innerHTML.trim()) corpo.innerHTML = construirConteudoComoFuncionaRankingCorrida();
        modal.classList.remove("hidden");
        document.body.style.overflow = "hidden";
        setTimeout(() => { modal.querySelector(".modal-explicacao-fechar")?.focus(); }, 30);
    }

    function fecharModalComoFuncionaRankingCorrida() {
        const modal = document.getElementById("modal-explicacao-ranking-corrida");
        if (!modal) return;
        modal.classList.add("hidden");
        const rankingModal = document.getElementById("modal-ranking-corrida");
        const rankingAberto = rankingModal && !rankingModal.classList.contains("hidden");
        document.body.style.overflow = rankingAberto ? "hidden" : "";
    }

    function abrirModalComoFuncionaHall() {
        const modal = document.getElementById("modal-explicacao-hall");
        const corpo = document.getElementById("modal-explicacao-hall-corpo") || modal?.querySelector(".modal-explicacao-caixa > div");
        if (!modal || !corpo) return;
        corpo.innerHTML = `
            <h4 style="margin:0 0 10px; font-size:16px; color:#f8fafc;">🏆 Como funciona o Hall da Fama</h4>
            <p style="margin:0 0 10px; font-size:13.5px; line-height:1.5; color:#cbd5e1;">O Hall da Fama reúne os maiores destaques acumulados da <strong>Copa Classificatória</strong> em diferentes categorias:</p>
            <ul style="margin:0 0 10px; padding-left:18px; font-size:13px; line-height:1.55; color:#cbd5e1;">
                <li><strong>🏅 Medalhas, Estrelas e Álbum de Elite:</strong> valorizam quem coleciona mais conquistas e seções completas.</li>
                <li><strong>🗺️ Maior Mapa Verde:</strong> premia quem dominou mais operações (≥ 90% de acerto em 5+ tentativas).</li>
                <li><strong>🏆 Mestre da Velocidade:</strong> destaca quem acerta 20/20 com mais respostas em até 1 segundo.</li>
                <li><strong>📅 Presença VIP & 🧠 Mestre do Treino:</strong> reconhecem constância diária e dedicação nos treinos.</li>
                <li><strong>👑 Donos do Mapa em Velocidade (%) & Mural 10×10:</strong> mostram quem detém o menor tempo oficial em cada operação (1×1 a 10×10).</li>
            </ul>
            <p style="margin:0; font-size:12.5px; color:#94a3b8;">Os outros eventos (Olimpíadas e Maratona) têm seus próprios Halls independentes.</p>
        `;
        modal.classList.remove("hidden");
        document.body.style.overflow = "hidden";
        setTimeout(() => { modal.querySelector(".modal-explicacao-fechar")?.focus(); }, 30);
    }

    function fecharModalComoFuncionaHall() {
        const modal = document.getElementById("modal-explicacao-hall");
        if (!modal) return;
        modal.classList.add("hidden");
        document.body.style.overflow = "";
        document.getElementById("btn-como-funciona-hall")?.focus();
    }

    function abrirModalComoFuncionaMinhasPos() {
        const modal = document.getElementById("modal-explicacao-minhas-pos");
        const corpo = document.getElementById("modal-explicacao-minhas-pos-corpo") || modal?.querySelector(".modal-explicacao-caixa > div");
        if (!modal || !corpo) return;
        corpo.innerHTML = `
            <h4 style="margin:0 0 10px; font-size:16px; color:#f8fafc;">🏆 Como funciona · Minhas Posições</h4>
            <p style="margin:0 0 10px; font-size:13.5px; line-height:1.5; color:#cbd5e1;">Aqui você acompanha sua colocação em cada modalidade na sua turma (<strong>Tabuadas 2-5</strong>, <strong>6-9</strong> e <strong>1-10</strong>):</p>
            <ul style="margin:0 0 10px; padding-left:18px; font-size:13px; line-height:1.55; color:#cbd5e1;">
                <li><strong>▶ Jogar:</strong> disputa a partida oficial de 20 questões. Apenas a sua <strong>melhor pontuação</strong> conta no ranking!</li>
                <li><strong>🎟️ Zonas da Turma:</strong> do <strong>1º ao 4º lugar</strong> ficam na Zona de Classificação para a Final; <strong>5º e 6º</strong> ficam na Zona de Reserva.</li>
                <li><strong>🎯 Treinar:</strong> abre os treinos inteligentes e livres sem arriscar sua pontuação oficial — mas alimentando seu Mapa de Tabuadas.</li>
            </ul>
            <p style="margin:0; font-size:12.5px; color:#94a3b8;">A barra de cada modalidade mostra o equilíbrio entre suas partidas oficiais e seus treinos.</p>
        `;
        modal.classList.remove("hidden");
        document.body.style.overflow = "hidden";
        setTimeout(() => { modal.querySelector(".modal-explicacao-fechar")?.focus(); }, 30);
    }

    function fecharModalComoFuncionaMinhasPos() {
        const modal = document.getElementById("modal-explicacao-minhas-pos");
        if (!modal) return;
        modal.classList.add("hidden");
        document.body.style.overflow = "";
        document.getElementById("btn-como-funciona-minhas-pos")?.focus();
    }

    function abrirModalComoFuncionaRitmo() {
        const modal = document.getElementById("modal-explicacao-ritmo");
        const corpo = document.getElementById("modal-explicacao-ritmo-corpo") || modal?.querySelector(".modal-explicacao-caixa > div");
        if (!modal || !corpo) return;
        corpo.innerHTML = `
            <h4 style="margin:0 0 10px; font-size:16px; color:#f8fafc;">🎯 Como funciona · Seu Ritmo na Copa</h4>
            <p style="margin:0 0 10px; font-size:13.5px; line-height:1.5; color:#cbd5e1;">Esse painel mostra como você está dividindo sua prática na etapa entre:</p>
            <ul style="margin:0 0 10px; padding-left:18px; font-size:13px; line-height:1.55; color:#cbd5e1;">
                <li><strong>🎮 Partidas Oficiais:</strong> tentativas valendo pontuação e posição no ranking da turma e da escola.</li>
                <li><strong>🎯 Treinos:</strong> treinos completos (inteligentes, focados ou livres) usados para acelerar e dominar pontos fracos antes de jogar valendo.</li>
            </ul>
            <p style="margin:0; font-size:12.5px; color:#94a3b8;">Equilibrar treinos e partidas oficiais ajuda você a subir no ranking com mais segurança!</p>
        `;
        modal.classList.remove("hidden");
        document.body.style.overflow = "hidden";
        setTimeout(() => { modal.querySelector(".modal-explicacao-fechar")?.focus(); }, 30);
    }

    function fecharModalComoFuncionaRitmo() {
        const modal = document.getElementById("modal-explicacao-ritmo");
        if (!modal) return;
        modal.classList.add("hidden");
        document.body.style.overflow = "";
        document.getElementById("btn-como-funciona-ritmo")?.focus();
    }

    if (!window._modaisExplicacaoHomeEscInstalado) {
        window._modaisExplicacaoHomeEscInstalado = true;
        document.addEventListener("keydown", (e) => {
            if (e.key !== "Escape") return;
            const mHall = document.getElementById("modal-explicacao-hall");
            if (mHall && !mHall.classList.contains("hidden")) fecharModalComoFuncionaHall();
            const mPos = document.getElementById("modal-explicacao-minhas-pos");
            if (mPos && !mPos.classList.contains("hidden")) fecharModalComoFuncionaMinhasPos();
            const mRitmo = document.getElementById("modal-explicacao-ritmo");
            if (mRitmo && !mRitmo.classList.contains("hidden")) fecharModalComoFuncionaRitmo();
        });
    }
    // ▲▲▲ FIM [18.11]
