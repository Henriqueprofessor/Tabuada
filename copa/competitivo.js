/**
 * copa/competitivo.js
 * Rankings, Médias, Otimização de Leitura e Motor de Partida/Treino
 * Extraído dos blocos [13] e [14] do index.html
 */

// ▼▼▼ [13.01] Leitura de dados ─────────────────────────────────────
    async function obterRanking() {
        try {
            const s = await database.ref(CAMINHO_RANKING).once("value");
            const o = Object.values(s.val() || {});
            localStorage.setItem(STORAGE_RANKING, JSON.stringify(o));
            localStorage.setItem(STORAGE_LAST_SYNC, String(Date.now()));
            atualizarDisplayUltimaSincronizacao();
            return o;
        } catch(e) { console.warn("Falha ao acessar Firebase (ranking):", e); return JSON.parse(localStorage.getItem(STORAGE_RANKING) || "[]"); }
    }
    async function obterPartidas() {
        try {
            const s = await database.ref(CAMINHO_PARTIDAS).once("value");
            const o = Object.values(s.val() || {});
            o.sort(ordenarPorDataDesc);
            localStorage.setItem(STORAGE_PARTIDAS, JSON.stringify(o));
            return o;
        } catch(e) {
            console.warn("Falha ao acessar Firebase (partidas):", e);
            const l = JSON.parse(localStorage.getItem(STORAGE_PARTIDAS) || "[]");
            l.sort(ordenarPorDataDesc);
            return l;
        }
    }
    async function forcarSincronizacao() {
        if (!navigator.onLine) { notificar("Sem conexão com a internet.", "aviso"); return; }
        try {
            const sr = await database.ref(CAMINHO_RANKING).once("value");
            localStorage.setItem(STORAGE_RANKING, JSON.stringify(Object.values(sr.val() || {})));
            const sp = await database.ref(CAMINHO_PARTIDAS).once("value");
            const p = Object.values(sp.val() || {}); p.sort(ordenarPorDataDesc);
            localStorage.setItem(STORAGE_PARTIDAS, JSON.stringify(p));
            localStorage.setItem(STORAGE_LAST_SYNC, String(Date.now()));
            atualizarDisplayUltimaSincronizacao();
            notificar("Dados sincronizados com sucesso!", "sucesso");
            await renderizarRanking();
        } catch(e) { notificar("Erro na sincronização: " + e.message, "erro", 5000); }
    }
    // ▲▲▲ FIM [13.01]

    // ▼▼▼ [13.02] Persistência de partidas e resultados ────────────────
    // v10.9.0 · Dual-write:
    //   • `partidas` (legacy) → sempre gravado (rollback safety)
    //   • `partidas_por_aluno` (novo) → gravado se otimização ativa
    //   • `resultados` (legacy) → sempre gravado (rollback safety)
    //   • `ranking_resumo` (novo) → gravado se otimização ativa, via
    //     atualizarRankingResumoPosPartida() (idempotente)

    async function salvarPartida(res) {
        const p = { ...res, idPartida: res.idPartida || criarChavePartida(res), tipoRegistro: "partida" };

        // ─── 1) SEMPRE grava no legacy `partidas` ───
        let l = JSON.parse(localStorage.getItem(STORAGE_PARTIDAS) || "[]");
        if (!l.some(x => x.idPartida === p.idPartida || x.data === p.data)) l.unshift(p);
        l = l.slice(0, 2000);
        localStorage.setItem(STORAGE_PARTIDAS, JSON.stringify(l));
        try { await database.ref(`${CAMINHO_PARTIDAS}/${p.idPartida}`).set(p); }
        catch(e) { console.warn("Partida salva apenas localmente", e); }

        // ─── 2) SE otimização ativa, grava também no novo índice ───
        if (await otimizacaoV109Ativa()) {
            try {
                const alunoKey = chaveAlbum(p.nome, p.turma);
                if (alunoKey) {
                    await database.ref(`${CAMINHO_PARTIDAS_POR_ALUNO}/${alunoKey}/${p.idPartida}`).set(p);
                }
            } catch(e) {
                console.warn("[Otimização v10.9.0] Falha ao gravar partidas_por_aluno:", e);
                // não bloqueia — legacy já foi gravado
            }
        }

        // ▼ P36 — Invalida o cache do Álbum (próxima abertura vai recompilar)
        albumSessaoCache = { chave: null, ts: 0, resultado: null };
        return p;
    }

    async function salvarResultado(res) {
        // ⚙️ Partidas PARCIAIS não entram no ranking oficial, mas SÃO
        //    contabilizadas na média (por design pedagógico — cancelar
        //    derruba a média). Mantemos esse comportamento.
        const parcial = !ehPartidaCompleta(res);

        // ─── Caminho legacy ───
        let melhor = null;
        if (!parcial) {
            const chave = criarChaveResultado(res);
            melhor = res;
            try {
                const ant = await database.ref(`${CAMINHO_RANKING}/${chave}`).once("value");
                const av = ant.val();
                if (!av || ehMelhorResultado(res, av)) {
                    await database.ref(`${CAMINHO_RANKING}/${chave}`).set({ ...res, tipoRegistro: "recorde" });
                    melhor = res;
                } else {
                    melhor = av;
                }
            } catch(e) {
                console.warn("Recorde salvo apenas localmente", e);
                const lc = JSON.parse(localStorage.getItem(STORAGE_RANKING) || "[]");
                const ix = lc.findIndex(r => r.modalidade === res.modalidade && r.turma === res.turma && normalizarNome(r.nome) === normalizarNome(res.nome));
                if (ix !== -1 && ehMelhorResultado(lc[ix], res)) melhor = lc[ix];
            }
            let l = JSON.parse(localStorage.getItem(STORAGE_RANKING) || "[]");
            const i = l.findIndex(r => r.modalidade === res.modalidade && r.turma === res.turma && normalizarNome(r.nome) === normalizarNome(res.nome));
            if (i === -1) l.push(melhor);
            else if (ehMelhorResultado(melhor, l[i])) l[i] = melhor;
            localStorage.setItem(STORAGE_RANKING, JSON.stringify(l));
        }

        // ─── Otimização v10.9.0: atualiza ranking_resumo (idempotente) ───
        // Roda SEMPRE (parcial ou completa) para alimentar a média.
        if (await otimizacaoV109Ativa()) {
            try {
                await atualizarRankingResumoPosPartida(res);
            } catch(e) {
                console.warn("[Otimização v10.9.0] Falha ao atualizar ranking_resumo:", e);
                // não bloqueia — legacy já foi gravado
            }
        }

        return parcial ? null : melhor;
    }
    // ▲▲▲ FIM [13.02]

// ▼▼▼ [13.03] Rankings derivados ────────────────────────────────────
    // v10.9.0-fix: Fallback corrigido. Se o resumo estiver vazio, assume
    // lista vazia ([]). Só usa o legado (download pesado) se der erro de rede.

    async function _obterListaBestDoResumo(mod, turma) {
        if (await otimizacaoV109Ativa()) {
            try {
                // 1. Prepara a busca do "best" (melhor partida)
                const refBest = turma
                    ? database.ref(`${CAMINHO_RANKING_RESUMO}/best_turma/${turma}/${mod}`)
                    : database.ref(`${CAMINHO_RANKING_RESUMO}/best/${mod}`);
                
                // 2. Prepara a busca do "media" (que tem o total de partidas)
                // Se houver turma, filtra pelo índice para não baixar a escola inteira
                const refMedia = turma
                    ? database.ref(`${CAMINHO_RANKING_RESUMO}/media/${mod}`).orderByChild("turma").equalTo(turma)
                    : database.ref(`${CAMINHO_RANKING_RESUMO}/media/${mod}`);

                // Executa as duas leituras em paralelo
                const [snapBest, snapMedia] = await Promise.all([
                    refBest.once("value"),
                    refMedia.once("value")
                ]);

                const dadosBest = snapBest.val() || {};
                const dadosMedia = snapMedia.val() || {};
                const lista = [];

                // Cruza os dados: para cada melhor resultado, busca o total de jogos correspondente
                Object.entries(dadosBest).forEach(([alunoKey, best]) => {
                    if (!best || !best.nome) return;
                    
                    const mediaAluno = dadosMedia[alunoKey] || {};
                    // Usa partidasOficiais (que conta completas + parciais)
                    const totalPartidas = Number(mediaAluno.partidasOficiais) || 0;

                    lista.push({
                        ...best,
                        totalPartidas: totalPartidas // Adiciona o campo que estava faltando
                    });
                });

                return lista.sort(compararParaOrdenacao);
            } catch(e) {
                console.warn("[Otimização] Falha ao ler best+media do resumo:", e);
                return null; // Só cai no fallback se der erro na rede
            }
        }
        return null;
    }

    async function obterMelhoresDaTurma(mod, turma) {
        const resumo = await _obterListaBestDoResumo(mod, turma);
        if (resumo !== null) return resumo;
        return obterRankingPorPontos(mod, turma);
    }

    async function obterRankingPorPontos(mod, t = null, incluirTotalPartidas = false) {
        const resumo = await _obterListaBestDoResumo(mod, t);
        if (resumo !== null) return resumo;

        // ─── Fallback legacy (só roda se otimização inativa ou erro) ───
        const [rank, partidas] = await Promise.all([
            obterRanking(),
            incluirTotalPartidas ? obterPartidas() : Promise.resolve(null)
        ]);

        let contagemPorAluno = null;
        if (Array.isArray(partidas)) {
            contagemPorAluno = new Map();
            partidas.forEach(p => {
                if (!p || p.modalidade !== mod) return;
                if (t && p.turma !== t) return;
                const c = `${normalizarNome(p.nome)}|${p.turma}`;
                contagemPorAluno.set(c, (contagemPorAluno.get(c) || 0) + 1);
            });
        }

        let f = rank.filter(r => r.modalidade === mod);
        if (t) f = f.filter(r => r.turma === t);
        const m = new Map();
        f.forEach(r => { const c = `${normalizarNome(r.nome)}|${r.turma}`; if (!m.has(c) || ehMelhorResultado(r, m.get(c))) m.set(c, r); });
        const lista = Array.from(m.values()).map(r => {
            if (!contagemPorAluno) return r;
            const c = `${normalizarNome(r.nome)}|${r.turma}`;
            return { ...r, totalPartidas: contagemPorAluno.get(c) || 1 };
        });
        return lista.sort(compararParaOrdenacao);
    }

    async function obterRankingPorPrecisao(mod, t = null) {
        const resumo = await _obterListaBestDoResumo(mod, t);
        if (resumo !== null) {
            return resumo.sort((a, b) => (b.acertos || 0) - (a.acertos || 0) || (a.tempoMedio || 999) - (b.tempoMedio || 999) || (b.pontos || 0) - (a.pontos || 0) || (b.maiorSequencia || 0) - (a.maiorSequencia || 0));
        }

        // ─── Fallback legacy ───
        const rank = await obterRanking();
        let f = rank.filter(r => r.modalidade === mod);
        if (t) f = f.filter(r => r.turma === t);
        const m = new Map();
        f.forEach(r => { const c = `${normalizarNome(r.nome)}|${r.turma}`; if (!m.has(c) || ehMelhorResultado(r, m.get(c))) m.set(c, r); });
        return Array.from(m.values()).sort((a, b) => (b.acertos || 0) - (a.acertos || 0) || (a.tempoMedio || 999) - (b.tempoMedio || 999) || (b.pontos || 0) - (a.pontos || 0) || (b.maiorSequencia || 0) - (a.maiorSequencia || 0));
    }

    async function obterRankingPorVelocidade(mod, t = null) {
        const resumo = await _obterListaBestDoResumo(mod, t);
        if (resumo !== null) {
            const perfeitas = resumo.filter(r => Number(r.acertos) === 20);
            return perfeitas.sort((a, b) => (a.tempoMedio || 999) - (b.tempoMedio || 999) || (b.acertos || 0) - (a.acertos || 0) || (b.pontos || 0) - (a.pontos || 0) || (b.maiorSequencia || 0) - (a.maiorSequencia || 0));
        }

        // ─── Fallback legacy ───
        const rank = await obterRanking();
        let f = rank.filter(r => r.modalidade === mod && r.acertos === 20);
        if (t) f = f.filter(r => r.turma === t);
        const m = new Map();
        f.forEach(r => { const c = `${normalizarNome(r.nome)}|${r.turma}`; if (!m.has(c) || ehMelhorResultado(r, m.get(c))) m.set(c, r); });
        return Array.from(m.values()).sort((a, b) => (a.tempoMedio || 999) - (b.tempoMedio || 999) || (b.acertos || 0) - (a.acertos || 0) || (b.pontos || 0) - (a.pontos || 0) || (b.maiorSequencia || 0) - (a.maiorSequencia || 0));
    }

    async function obterHistoricoAluno(n, t, mod = null) {
        if (await otimizacaoV109Ativa()) {
            try {
                const alunoKey = chaveAlbum(n, t);
                if (!alunoKey) return [];
                const snap = await database.ref(`${CAMINHO_PARTIDAS_POR_ALUNO}/${alunoKey}`).once("value");
                const dados = snap.val() || {};
                let partidas = Object.values(dados).filter(p =>
                    p && normalizarNome(p.nome) === normalizarNome(n) && p.turma === t
                );
                if (mod) partidas = partidas.filter(p => p.modalidade === mod);
                return partidas.sort(ordenarPorDataDesc); // Retorna [] se vazio
            } catch(e) {
                console.warn("[Otimização] Falha ao ler partidas_por_aluno:", e);
                // Cai no legacy se der erro
            }
        }

        // ─── Fallback legacy ───
        const partidas = await obterPartidas();
        let h = partidas.filter(p => normalizarNome(p.nome) === normalizarNome(n) && p.turma === t && (!mod || p.modalidade === mod));
        if (h.length) return h.sort(ordenarPorDataDesc);
        const rank = await obterRanking();
        return rank.filter(r => normalizarNome(r.nome) === normalizarNome(n) && r.turma === t && (!mod || r.modalidade === mod)).sort(ordenarPorDataDesc);
    }
    // ▲▲▲ FIM [13.03]


    // ▼▼▼ [13.04] Médias Gerais — ranking combinado (3 modalidades) ───
    // v10.13.0 · P-B4 (Pacote 3) — Modo Classificatória Única
    //   Quando a flag está setada, o ranking de Média considera SÓ a modalidade
    //   ativa. O critério "5 partidas em cada uma das 3" vira "5 partidas na ativa".
    //   A estrutura de retorno é preservada (media25/media69/media010/mediaGeral)
    //   para não quebrar renderizadores legados — campos das outras modalidades
    //   ficam zerados.
    async function obterRankingMediaGeralCombinada(turma = null) {
        const modUnica = (typeof modalidadeClassificatoriaUnicaAtiva === "function")
            ? modalidadeClassificatoriaUnicaAtiva()
            : null;

        // ═════════ MODO CLASSIFICATÓRIA ÚNICA ═════════
        if (modUnica) {
            const montarRegistro = (nome, turmaAluno, totalPartidas, mediaGeral) => ({
                nome, turma: turmaAluno,
                totalPartidas,
                qtd25:  modUnica === "2-5"  ? totalPartidas : 0,
                qtd69:  modUnica === "6-9"  ? totalPartidas : 0,
                qtd010: modUnica === "0-10" ? totalPartidas : 0,
                media25:  modUnica === "2-5"  ? mediaGeral : 0,
                media69:  modUnica === "6-9"  ? mediaGeral : 0,
                media010: modUnica === "0-10" ? mediaGeral : 0,
                mediaGeral,
                _modUnica: modUnica
            });

            // Tentativa otimizada (resumo)
            if (await otimizacaoV109Ativa()) {
                try {
                    const ref = database.ref(`${CAMINHO_RANKING_RESUMO}/media/${modUnica}`);
                    const snap = turma
                        ? await ref.orderByChild("turma").equalTo(turma).once("value")
                        : await ref.once("value");
                    const dadosMod = snap.val() || {};
                    const resultado = Object.entries(dadosMod)
                        .map(([alunoKey, dados]) => {
                            if (!dados || !dados.nome) return null;
                            if (turma && dados.turma !== turma) return null;
                            const t = Number(dados.partidasOficiais) || 0;
                            if (t < MEDIA_MIN_PARTIDAS) return null;
                            const s = Number(dados.somaPontos) || 0;
                            const media = t > 0 ? s / t : 0;
                            return montarRegistro(dados.nome, dados.turma, t, media);
                        })
                        .filter(Boolean)
                        .sort((x, y) => y.mediaGeral - x.mediaGeral || y.totalPartidas - x.totalPartidas);
                    if (resultado.length > 0) return resultado;
                } catch(e) {
                    console.warn("[Otimização] Falha ao ler media (modo único):", e);
                }
            }

            // Fallback legacy (modo único)
            const partidas = await obterPartidas();
            const filtro = partidas.filter(p => (!turma || p.turma === turma) && p.modalidade === modUnica);
            const porAluno = new Map();
            filtro.forEach(p => {
                const k = `${normalizarNome(p.nome)}|${p.turma}`;
                if (!porAluno.has(k)) porAluno.set(k, { nome: p.nome, turma: p.turma, soma: 0, partidas: 0 });
                const a = porAluno.get(k);
                a.soma += Number(p.pontos) || 0;
                a.partidas++;
            });
            return Array.from(porAluno.values())
                .filter(a => a.partidas >= MEDIA_MIN_PARTIDAS)
                .map(a => montarRegistro(a.nome, a.turma, a.partidas, a.soma / a.partidas))
                .sort((x, y) => y.mediaGeral - x.mediaGeral || y.totalPartidas - x.totalPartidas);
        }

        // ═════════ MODO NORMAL (código original) ═════════
        if (await otimizacaoV109Ativa()) {
            try {
                const mods = ["2-5", "6-9", "0-10"];
                const snapshots = await Promise.all(mods.map(mod => {
                    const ref = database.ref(`${CAMINHO_RANKING_RESUMO}/media/${mod}`);
                    if (turma) {
                        return ref.orderByChild("turma").equalTo(turma).once("value");
                    }
                    return ref.once("value");
                }));

                const porAluno = new Map();
                for (let i = 0; i < mods.length; i++) {
                    const mod = mods[i];
                    const dadosMod = snapshots[i].val() || {};
                    Object.entries(dadosMod).forEach(([alunoKey, dados]) => {
                        if (!dados || !dados.nome) return;
                        if (turma && dados.turma !== turma) return;
                        const k = alunoKey;
                        if (!porAluno.has(k)) {
                            porAluno.set(k, {
                                nome: dados.nome,
                                turma: dados.turma,
                                porMod: { "2-5": { t: 0, s: 0 }, "6-9": { t: 0, s: 0 }, "0-10": { t: 0, s: 0 } }
                            });
                        }
                        const a = porAluno.get(k);
                        a.porMod[mod].t = Number(dados.partidasOficiais) || 0;
                        a.porMod[mod].s = Number(dados.somaPontos) || 0;
                    });
                }

                const resultado = Array.from(porAluno.values())
                    .filter(a => ["2-5", "6-9", "0-10"].every(m => a.porMod[m].t >= MEDIA_MIN_PARTIDAS))
                    .map(a => {
                        const m25 = a.porMod["2-5"].s / a.porMod["2-5"].t;
                        const m69 = a.porMod["6-9"].s / a.porMod["6-9"].t;
                        const m010 = a.porMod["0-10"].s / a.porMod["0-10"].t;
                        const total = a.porMod["2-5"].t + a.porMod["6-9"].t + a.porMod["0-10"].t;
                        return {
                            nome: a.nome, turma: a.turma,
                            totalPartidas: total,
                            qtd25: a.porMod["2-5"].t,
                            qtd69: a.porMod["6-9"].t,
                            qtd010: a.porMod["0-10"].t,
                            media25: m25, media69: m69, media010: m010,
                            mediaGeral: (m25 + m69 + m010) / 3
                        };
                    })
                    .sort((x, y) => y.mediaGeral - x.mediaGeral || y.totalPartidas - x.totalPartidas);

                if (resultado.length > 0) return resultado;
            } catch(e) {
                console.warn("[Otimização] Falha ao ler media do resumo:", e);
            }
        }

        // ─── Fallback legacy (código original) ───
        const partidas = await obterPartidas();
        const filtro = turma ? partidas.filter(p => p.turma === turma) : partidas;
        const porAluno = new Map();

        filtro.forEach(p => {
            const k = `${normalizarNome(p.nome)}|${p.turma}`;
            if (!porAluno.has(k)) {
                porAluno.set(k, {
                    nome: p.nome,
                    turma: p.turma,
                    porMod: { "2-5": { t: 0, s: 0 }, "6-9": { t: 0, s: 0 }, "0-10": { t: 0, s: 0 } }
                });
            }
            const a = porAluno.get(k);
            if (a.porMod[p.modalidade]) {
                a.porMod[p.modalidade].t++;
                a.porMod[p.modalidade].s += Number(p.pontos) || 0;
            }
        });

        return Array.from(porAluno.values())
            .filter(a => ["2-5","6-9","0-10"].every(m => a.porMod[m].t >= MEDIA_MIN_PARTIDAS))
            .map(a => {
                const m25  = a.porMod["2-5"].s  / a.porMod["2-5"].t;
                const m69  = a.porMod["6-9"].s  / a.porMod["6-9"].t;
                const m010 = a.porMod["0-10"].s / a.porMod["0-10"].t;
                const total = a.porMod["2-5"].t + a.porMod["6-9"].t + a.porMod["0-10"].t;
                return {
                    nome: a.nome, turma: a.turma,
                    totalPartidas: total,
                    qtd25: a.porMod["2-5"].t,
                    qtd69: a.porMod["6-9"].t,
                    qtd010: a.porMod["0-10"].t,
                    media25: m25, media69: m69, media010: m010,
                    mediaGeral: (m25 + m69 + m010) / 3
                };
            })
            .sort((x, y) => y.mediaGeral - x.mediaGeral || y.totalPartidas - x.totalPartidas);
    }
    // ▲▲▲ FIM [13.04]

    // ▼▼▼ [13.05] Médias de turmas + comparativo ────────────────────────
    // v10.9.0 · calcularMediasTop4Turmas usa ranking_resumo/best_turma
    // quando disponível. Se o resumo da turma estiver vazio, cai no
    // legacy (obterRanking() full).
    async function calcularMediasTop4Turmas(mod) {
        if (await otimizacaoV109Ativa()) {
            try {
                const snap = await database.ref(`${CAMINHO_RANKING_RESUMO}/best_turma`).once("value");
                const dadosTurmas = snap.val() || {};
                const turmasValidas = Object.keys(dadosTurmas).filter(turma => {
                    const dadosMod = dadosTurmas[turma] && dadosTurmas[turma][mod];
                    return dadosMod && Object.keys(dadosMod).length > 0;
                });

                if (turmasValidas.length > 0) {
                    const todas = [];
                    for (const turma of turmasValidas) {
                        const dadosMod = dadosTurmas[turma][mod] || {};
                        const lista = Object.values(dadosMod)
                            .filter(r => r && r.nome)
                            .sort(compararParaOrdenacao);
                        if (!lista.length) continue;
                        const top4 = lista.slice(0, 4);
                        const media = top4.reduce((s, a) => s + (Number(a.pontos) || 0), 0) / top4.length;
                        todas.push({
                            turma,
                            media: Math.round(media),
                            totalJogadores: top4.length,
                            totalTurma: lista.length,
                            melhorAluno: top4[0]
                        });
                    }
                    todas.sort((a, b) => b.media - a.media);
                    const ranking = todas.filter(t => t.totalTurma >= MIN_ALUNOS_RANKING_TURMA);

                    // Minha turma
                    const turmaAluno = obterTurmaSalvaAluno();
                    let minhaTurma = null;
                    if (turmaAluno) {
                        const jaNoRanking = ranking.some(t => t.turma === turmaAluno);
                        if (!jaNoRanking) {
                            const info = todas.find(t => t.turma === turmaAluno);
                            if (info) {
                                minhaTurma = {
                                    turma: turmaAluno,
                                    totalJogadores: info.totalTurma,
                                    faltam: Math.max(0, MIN_ALUNOS_RANKING_TURMA - info.totalTurma),
                                    media: info.media,
                                    motivo: "poucos-alunos"
                                };
                            } else {
                                minhaTurma = {
                                    turma: turmaAluno,
                                    totalJogadores: 0,
                                    faltam: MIN_ALUNOS_RANKING_TURMA,
                                    media: null,
                                    motivo: "sem-partida"
                                };
                            }
                        }
                    }
                    return { ranking, minhaTurma, minimo: MIN_ALUNOS_RANKING_TURMA };
                }
            } catch(e) {
                console.warn("[Otimização] Falha ao ler best_turma:", e);
                // cai no fallback
            }
        }

        // ─── Fallback legacy (código original) ───
        const rank = await obterRanking();
        const f = rank.filter(r => r.modalidade === mod);
        const porTurma = new Map();
        f.forEach(r => {
            if (!porTurma.has(r.turma)) porTurma.set(r.turma, new Map());
            const c = normalizarNome(r.nome);
            const m = porTurma.get(r.turma);
            if (!m.has(c) || ehMelhorResultado(r, m.get(c))) m.set(c, r);
        });
        const todas = [];
        porTurma.forEach((m, turma) => {
            const lista = Array.from(m.values()).sort(compararParaOrdenacao);
            const top4 = lista.slice(0, 4);
            if (!top4.length) return;
            const media = top4.reduce((s, a) => s + (a.pontos || 0), 0) / top4.length;
            todas.push({
                turma,
                media: Math.round(media),
                totalJogadores: top4.length,
                totalTurma: lista.length,
                melhorAluno: top4[0]
            });
        });
        todas.sort((a, b) => b.media - a.media);
        const ranking = todas.filter(t => t.totalTurma >= MIN_ALUNOS_RANKING_TURMA);
        const turmaAluno = obterTurmaSalvaAluno();
        let minhaTurma = null;
        if (turmaAluno) {
            const jaNoRanking = ranking.some(t => t.turma === turmaAluno);
            if (!jaNoRanking) {
                const info = todas.find(t => t.turma === turmaAluno);
                if (info) {
                    minhaTurma = {
                        turma: turmaAluno,
                        totalJogadores: info.totalTurma,
                        faltam: Math.max(0, MIN_ALUNOS_RANKING_TURMA - info.totalTurma),
                        media: info.media,
                        motivo: "poucos-alunos"
                    };
                } else {
                    minhaTurma = {
                        turma: turmaAluno,
                        totalJogadores: 0,
                        faltam: MIN_ALUNOS_RANKING_TURMA,
                        media: null,
                        motivo: "sem-partida"
                    };
                }
            }
        }
        return { ranking, minhaTurma, minimo: MIN_ALUNOS_RANKING_TURMA };
    }

    // Helper único para os 4 avisos (Home, Resultado, Ranking, Hall da Fama)
    function renderizarAvisoTurmaFora(minha, mod) {
        if (!minha) return "";
        const nomeMod = (mod && MODALIDADES[mod]) ? ` em <strong>${escaparHtml(MODALIDADES[mod].nome)}</strong>` : "";
        let texto;
        if (minha.motivo === "sem-partida") {
            texto = `Nenhum aluno da <strong>Turma ${escaparHtml(minha.turma)}</strong> jogou${nomeMod} ainda.`;
        } else {
            const n = minha.totalJogadores;
            texto = `A <strong>Turma ${escaparHtml(minha.turma)}</strong> só tem <strong>${n} ${n === 1 ? "aluno" : "alunos"}</strong> com resultado${nomeMod}. Faltam <strong>${minha.faltam}</strong> ${minha.faltam === 1 ? "colega" : "colegas"} para entrar no ranking.`;
        }
        return `<div class="aviso-turma-fora-ranking"><span class="icone">⚠️</span><div>${texto}</div></div>`;
    }

    async function carregarMediasReferencia(n, t, mod) {
        // v10.9.0 · Usa best_turma/{turma}/{mod} (uma leitura) em vez de baixar
        // todos os `resultados` e `partidas`. O valor é o mesmo: melhor média
        // do aluno e média da turma, ambos considerando ≥10 acertos.
        const lista = await obterMelhoresDaTurma(mod, t).catch(() => []);
        const doAluno = lista.find(r => normalizarNome(r.nome) === normalizarNome(n) && r.turma === t);
        const rel = doAluno && Number(doAluno.acertos) >= 10 && Number(doAluno.tempoMedio) > 0
            ? Number(doAluno.tempoMedio)
            : null;
        melhorMediaAluno = rel;
        const validos = lista.filter(r => Number(r.acertos) >= 10 && Number(r.tempoMedio) > 0);
        mediaTurma = validos.length
            ? validos.reduce((s, r) => s + Number(r.tempoMedio), 0) / validos.length
            : null;
        return { melhorMediaAluno, mediaTurma };
    }
    // ▲▲▲ FIM [13.05]

    // ▼▼▼ [13.06] Helpers de ordenação e chaves ────────────────────────
    function ordenarPorDataDesc(a, b) { return new Date(b.data || 0) - new Date(a.data || 0); }

    // ⚙️ [13] — Define se uma partida conta como COMPLETA (20 respostas).
    //   · p.completa === true  → completa
    //   · p.completa === false → parcial
    //   · campo ausente (partidas antigas) → calcula por acertos + erros >= 20
    function ehPartidaCompleta(p) {
        if (!p) return false;
        if (p.completa === true) return true;
        if (p.completa === false) return false;
        const respondidas = (Number(p.acertos) || 0) + (Number(p.erros) || 0);
        return respondidas >= TOTAL_PERGUNTAS;
    }

    function resultadoCombinaFiltro(r, t, m) {
        if (t !== "todas" && r.turma !== t) return false;
        if (m !== "todas" && r.modalidade !== m) return false;
        return true;
    }
    function ehMelhorResultado(a, b) {
        if (!b) return true;
        if (a.pontos !== b.pontos) return a.pontos > b.pontos;
        if (a.acertos !== b.acertos) return a.acertos > b.acertos;
        if ((a.tempoMedio || 999) !== (b.tempoMedio || 999)) return (a.tempoMedio || 999) < (b.tempoMedio || 999);
        if ((a.maiorSequencia || 0) !== (b.maiorSequencia || 0)) return (a.maiorSequencia || 0) > (b.maiorSequencia || 0);
        return false;
    }
    function compararParaOrdenacao(a, b) {
        return (b.pontos || 0) - (a.pontos || 0) || (b.acertos || 0) - (a.acertos || 0) || (a.tempoMedio || 999) - (b.tempoMedio || 999) || (b.maiorSequencia || 0) - (a.maiorSequencia || 0) || new Date(a.data || 0) - new Date(b.data || 0);
    }
    function explicarDesempate(aluno, q4) {
        if (!q4) return { tipo: "sem-corte", mensagem: "Ainda não há quatro participantes nesta modalidade." };
        if (aluno.pontos < q4.pontos) { const d = q4.pontos - aluno.pontos; return { tipo: "pontos", diferenca: d, mensagem: `O 4º lugar está <strong>${d.toLocaleString('pt-BR')} pontos</strong> à sua frente.` }; }
        if (aluno.acertos < q4.acertos) return { tipo: "acertos", mensagem: `Empate em pontos — a vaga está sendo definida pelos <strong>acertos</strong>.` };
        if ((aluno.tempoMedio || 999) > (q4.tempoMedio || 999)) return { tipo: "tempo", mensagem: `Empate em pontos e acertos — decisão pelo <strong>tempo médio</strong>.` };
        if ((aluno.maiorSequencia || 0) < (q4.maiorSequencia || 0)) return { tipo: "sequencia", mensagem: `Empate em pontos, acertos e tempo — decisão pela <strong>maior sequência</strong>.` };
        return { tipo: "empate", mensagem: "Você está muito próximo do 4º lugar. Continue treinando!" };
    }
    function criarChaveResultado(res) { return encodeURIComponent(`${res.modalidade}|${res.turma}|${normalizarNome(res.nome)}`).replace(/[.#$\[\]/]/g,"_"); }
    function criarChavePartida(res) { return `partida_${Date.now()}_${Math.random().toString(36).slice(2,8)}`; }
    function atualizarDisplayUltimaSincronizacao() {
        const ls = localStorage.getItem(STORAGE_LAST_SYNC);
        const el = document.getElementById("ultima-sincronizacao");
        if (el) el.innerText = ls ? `Última atualização: ${formatarDataHora(parseInt(ls))}` : "Última atualização: --";
    }
    function mostrarSkeletonRanking(c) {
        const t = document.getElementById("tabela-ranking-body"); if (!t) return;
        let h = "";
        for (let i = 0; i < 5; i++) h += `<tr><td colspan="${c}"><div class="skeleton-line"></div></td></tr>`;
        t.innerHTML = h;
    }
    // ▲▲▲ FIM [13.06]

    // ▼▼▼ [13.07] Renderização do ranking ─────────────────────────────
    
    // NOVO: Função que decide se mostra o nome completo ou abreviado
    function obterNomeExibicaoRanking(r, tipoRanking, turmaAluno) {
        // Se o professor estiver logado no dispositivo, ele pode ver tudo (para gestão)
        if (typeof professorAutenticado === "function" && professorAutenticado()) {
            return r.nome;
        }
        // Se for o ranking Global, é sempre abreviado
        if (tipoRanking === "global") {
            return obterNomePublico(r.nome);
        }
        // Se for o ranking de Turma, mas a turma visualizada NÃO é a do aluno, abrevia.
        if (tipoRanking === "turma" && r.turma !== turmaAluno) {
            return obterNomePublico(r.nome);
        }
        // Caso contrário (é a própria turma), mostra o nome completo.
        return r.nome;
    }

    async function renderizarBannerPosicaoGlobal(rc, mod) {
        const b = document.getElementById("banner-posicao-global"); if (!b) return;
        const n = obterNomeSalvoAluno(), t = obterTurmaSalvaAluno();
        if (!n || !t) { b.classList.add("hidden"); return; }
        const i = rc.findIndex(r => normalizarNome(r.nome) === normalizarNome(n) && r.turma === t);
        if (i === -1) { b.classList.add("hidden"); return; }
        const p = i + 1, tot = rc.length;
        if (p <= 100) { b.classList.add("hidden"); return; }
        const c = rc[99];
        const d = c && c.pontos > rc[i].pontos ? c.pontos - rc[i].pontos : 0;
        const pa = rc[i - 1];
        const dp = pa && pa.pontos > rc[i].pontos ? pa.pontos - rc[i].pontos : 0;
        let h = `<span class="destaque-posicao">📍 ${p}º lugar entre ${tot} ${tot > 1 ? "participantes" : "participante"}</span>Você está fora do Top 100. `;
        if (d > 0) h += `Faltam <strong>${d.toLocaleString('pt-BR')} pontos</strong> para a 100ª posição.`;
        if (pa && dp > 0) h += `<br>🎯 Próximo objetivo: <strong>${escaparHtml(obterNomePublico(pa.nome))}</strong> (${dp.toLocaleString('pt-BR')} pontos à frente).`;
        b.innerHTML = h; b.classList.remove("hidden");
    }

    async function renderizarMediasTurmas(mod) {
        const c = document.getElementById("medias-turmas-container");
        if (!c) return;
        c.innerHTML = `<div class="desempenho-loading" style="padding:24px;">⏳ Calculando comparativo entre turmas…</div>`;
        c.classList.remove("hidden");

        try {
            const todas = await calcularMetricasComparativo(mod, true);
            const turmaAluno = obterTurmaSalvaAluno();
            const modNome = MODALIDADES[mod]?.nome || mod;

            const noRanking = todas.filter(t => t.totalAlunos >= MIN_ALUNOS_RANKING_TURMA).sort((a, b) => b.mediaPontos - a.mediaPontos);
            const minhaTurmaInfo = turmaAluno ? todas.find(t => t.turma === turmaAluno) : null;
            const minhaNoRanking = minhaTurmaInfo && minhaTurmaInfo.totalAlunos >= MIN_ALUNOS_RANKING_TURMA;

            if (noRanking.length === 0) {
                let extraFallback = "";
                if (minhaTurmaInfo && !minhaNoRanking) extraFallback = renderizarHeroAguardando(minhaTurmaInfo, mod);
                c.innerHTML = `<h4>📊 Comparativo entre turmas</h4>
                    <p class="subtitulo-bloco">Métricas por turma na modalidade <strong>${escaparHtml(modNome)}</strong>. Só entram turmas com <strong>${MIN_ALUNOS_RANKING_TURMA}+</strong> alunos.</p>
                    ${extraFallback}
                    <div class="medias-turmas-vazio">Nenhuma turma atingiu <strong>${MIN_ALUNOS_RANKING_TURMA} alunos</strong> nesta modalidade ainda.</div>
                    ${minhaTurmaInfo && minhaNoRanking ? "" : (minhaTurmaInfo ? renderizarMiniCardsSemPosicao(minhaTurmaInfo) : "")}`;
                return;
            }

            const maxPontos = Math.max(...noRanking.map(t => t.mediaPontos), 1);
            const precisaoOrdenada = [...noRanking].sort((a, b) => b.pctPrecisao - a.pctPrecisao);
            const velocidadeOrdenada = [...noRanking].filter(t => Number.isFinite(t.mediaVelocidade) && t.mediaVelocidade > 0).sort((a, b) => a.mediaVelocidade - b.mediaVelocidade);
            const engajamentoOrdenado = [...noRanking].sort((a, b) => b.mediaPartidas - a.mediaPartidas);
            const total = noRanking.length;
            const plural = total === 1 ? "turma" : "turmas";

            let h = `<h4>📊 Comparativo entre turmas</h4><p class="subtitulo-bloco">Métricas por turma na modalidade <strong>${escaparHtml(modNome)}</strong>. Cada turma é representada pelos <strong>até 4 melhores alunos</strong>. Só entram turmas com <strong>${MIN_ALUNOS_RANKING_TURMA}+</strong> alunos.</p>`;

            if (minhaNoRanking) {
                const idxPontos = noRanking.findIndex(t => t.turma === turmaAluno);
                const idxPrec = precisaoOrdenada.findIndex(t => t.turma === turmaAluno);
                const idxVel  = velocidadeOrdenada.findIndex(t => t.turma === turmaAluno);
                const idxEng  = engajamentoOrdenado.findIndex(t => t.turma === turmaAluno);
                const pos = idxPontos + 1;
                const posTxt = `${pos}ª de ${total} ${plural}`;
                const emojiPos = pos === 1 ? "🥇" : pos === 2 ? "🥈" : pos === 3 ? "🥉" : "";
                const pPrec = idxPrec >= 0 ? `${idxPrec + 1}ª` : "—";
                const pVel  = idxVel  >= 0 ? `${idxVel + 1}ª`  : "—";
                const pEng  = idxEng  >= 0 ? `${idxEng + 1}ª`  : "—";

                h += `<div class="comparativo-hero">
                    <div class="comparativo-hero-titulo"><span class="emoji">🏫</span><span>Sua turma · ${escaparHtml(turmaAluno)}</span></div>
                    <div class="comparativo-hero-posicao">${emojiPos} <strong>${posTxt}</strong> em pontuação</div>
                    <div class="comparativo-hero-submetricas"><span>🎯 Precisão: <strong>${pPrec}</strong></span><span>⚡ Velocidade: <strong>${pVel}</strong></span><span>🎮 Engajamento: <strong>${pEng}</strong></span></div>
                </div>`;
            } else if (minhaTurmaInfo) {
                h += renderizarHeroAguardando(minhaTurmaInfo, mod);
            }

            h += `<div class="comparativo-ranking"><div class="comparativo-ranking-titulo">🏆 Ranking por pontuação</div><div class="comparativo-lista">`;
            noRanking.forEach((t, i) => {
                const ehMinha = turmaAluno && t.turma === turmaAluno;
                const pct = maxPontos > 0 ? Math.max(6, (t.mediaPontos / maxPontos) * 100) : 0;
                const pos = i + 1;
                const emoji = pos === 1 ? "🥇" : pos === 2 ? "🥈" : pos === 3 ? "🥉" : `${pos}º`;
                h += `<div class="comparativo-linha ${ehMinha ? "minha-turma" : ""}">
                    <span class="comparativo-pos">${emoji}</span>
                    <span class="comparativo-nome">Turma ${escaparHtml(t.turma)}${ehMinha ? ' <small style="color:var(--neon-cyan);font-weight:800;">← Sua</small>' : ''}</span>
                    <span class="comparativo-barra"><span class="comparativo-barra-fill" style="width:${pct.toFixed(1)}%"></span></span>
                    <span class="comparativo-valor">${t.mediaPontos.toLocaleString("pt-BR")} pts</span>
                </div>`;
            });
            h += `</div></div>`;

            const dadosMini = minhaNoRanking ? minhaTurmaInfo : null;
            if (dadosMini) {
                const idxPrec = precisaoOrdenada.findIndex(t => t.turma === turmaAluno);
                const idxVel  = velocidadeOrdenada.findIndex(t => t.turma === turmaAluno);
                const idxEng  = engajamentoOrdenado.findIndex(t => t.turma === turmaAluno);
                h += renderizarMiniCards(dadosMini, { idxPrec, idxVel, idxEng, total, totalVel: velocidadeOrdenada.length });
            } else if (minhaTurmaInfo) {
                h += renderizarMiniCardsSemPosicao(minhaTurmaInfo);
            }
            c.innerHTML = h;
            requestAnimationFrame(() => { c.querySelectorAll(".comparativo-barra-fill").forEach(el => { const w = el.style.width; el.style.width = "0%"; requestAnimationFrame(() => { el.style.width = w; }); }); });
        } catch(e) { console.warn("[Comparativo] Falha:", e); c.innerHTML = `<div class="medias-turmas-vazio">Não foi possível calcular o comparativo agora.</div>`; }
    }

    function renderizarHeroAguardando(info, mod) {
        const faltam = Math.max(0, MIN_ALUNOS_RANKING_TURMA - info.totalAlunos);
        const pluralFalta = faltam === 1 ? "colega" : "colegas";
        const pluralAluno = info.totalAlunos === 1 ? "aluno" : "alunos";
        return `<div class="comparativo-hero aguardando">
            <div class="comparativo-hero-titulo"><span class="emoji">🏫</span><span>Sua turma · ${escaparHtml(info.turma)}</span></div>
            <div class="comparativo-hero-posicao">⏳ Ainda não está no ranking de <strong>${escaparHtml(MODALIDADES[mod]?.nome || mod)}</strong></div>
            <div class="comparativo-hero-submetricas"><span>Só <strong>${info.totalAlunos} ${pluralAluno}</strong> com resultado · faltam <strong>${faltam} ${pluralFalta}</strong> para entrar.</span></div>
        </div>`;
    }

    function renderizarMiniCards(info, { idxPrec, idxVel, idxEng, total, totalVel }) {
        const cards = [];
        if (idxPrec >= 0) cards.push(`<div class="comparativo-mini-card"><div class="comparativo-mini-rotulo">🎯 Precisão</div><div class="comparativo-mini-posicao">${idxPrec + 1}ª de ${total}</div><div class="comparativo-mini-valor">${info.pctPrecisao.toFixed(1)}%</div></div>`);
        if (idxVel >= 0) cards.push(`<div class="comparativo-mini-card"><div class="comparativo-mini-rotulo">⚡ Velocidade</div><div class="comparativo-mini-posicao">${idxVel + 1}ª de ${totalVel}</div><div class="comparativo-mini-valor">${info.mediaVelocidade.toFixed(2)}s</div></div>`);
        if (idxEng >= 0) cards.push(`<div class="comparativo-mini-card"><div class="comparativo-mini-rotulo">🎮 Engajamento</div><div class="comparativo-mini-posicao">${idxEng + 1}ª de ${total}</div><div class="comparativo-mini-valor">${info.mediaPartidas.toFixed(1)}</div></div>`);
        return cards.length ? `<div class="comparativo-mini-grid">${cards.join("")}</div>` : "";
    }

    function renderizarMiniCardsSemPosicao(info) {
        const cards = [`<div class="comparativo-mini-card"><div class="comparativo-mini-rotulo">🎯 Precisão</div><div class="comparativo-mini-valor">${info.pctPrecisao.toFixed(1)}%</div></div>`];
        if (Number.isFinite(info.mediaVelocidade) && info.mediaVelocidade > 0) cards.push(`<div class="comparativo-mini-card"><div class="comparativo-mini-rotulo">⚡ Velocidade</div><div class="comparativo-mini-valor">${info.mediaVelocidade.toFixed(2)}s</div></div>`);
        cards.push(`<div class="comparativo-mini-card"><div class="comparativo-mini-rotulo">🎮 Engajamento</div><div class="comparativo-mini-valor">${info.mediaPartidas.toFixed(1)}</div></div>`);
        return `<div class="comparativo-mini-grid">${cards.join("")}</div>`;
    }

    function descreverRankingPontos() { 
        return `<div class="ranking-desc-titulo"><span aria-hidden="true">🏆</span> Como funciona o Ranking de Pontos</div>
            <div class="ranking-desc-subtitulo">📊 O que é</div>
            <p>O ranking principal da Copa. Ele mostra quem fez mais pontos nas <strong>partidas oficiais de 20 perguntas</strong>.</p>
            <div class="ranking-desc-subtitulo">🧮 Como funciona</div>
            <ul><li>Só entra no ranking a sua <strong>melhor partida oficial</strong> na modalidade.</li>
            <li>Quanto mais rápido acertar, mais pontos ganha.</li>
            <li>Os <strong>4 melhores</strong> de cada turma avançam para a Final.</li></ul>
            <div class="ranking-desc-subtitulo">⚖️ Critérios de desempate</div>
            <p>Se dois alunos fizerem a mesma pontuação, ganha quem:</p>
            <ul><li>Tiver <strong>mais acertos</strong>.</li><li>Se empatar nos acertos, tiver o <strong>menor tempo médio</strong>.</li><li>Se empatar no tempo, tiver a <strong>maior sequência</strong>.</li></ul>
            <div class="ranking-desc-dica"><strong>💡 Dica:</strong> treinar ajuda a acertar mais rápido. Mas só as partidas oficiais contam pontos aqui!</div>`; 
    }
    
    function descreverRankingVelocidade(escopo) { 
        return `<div class="ranking-desc-titulo"><span aria-hidden="true">⚡</span> Como funciona o Ranking de Velocidade</div>
            <div class="ranking-desc-subtitulo">📊 O que é</div>
            <p>Este ranking premia a <strong>fluência</strong>: acertar tudo no menor tempo possível.</p>
            <div class="ranking-desc-subtitulo">🧮 Critérios</div>
            <p>Para entrar aqui, você precisa ter pelo menos uma <strong>partida perfeita (20/20)</strong>.</p>
            <ul><li>Apenas as suas partidas perfeitas são consideradas.</li><li>Vence quem tiver o <strong>menor tempo médio</strong> de acertos.</li><li>Empate no tempo médio: ganha quem tiver mais acertos abaixo de 0,8s.</li></ul>
            <div class="ranking-desc-dica"><strong>💡 Dica:</strong> responda rápido, mas não perca a precisão. Uma partida com 19 acertos em 1 segundo não entra neste ranking — só 20/20.</div>`; 
    }

    function descreverRankingMedia(escopo) { 
        return `<div class="ranking-desc-titulo"><span aria-hidden="true">🏅</span> Como funciona o Ranking de Média</div>
            <div class="ranking-desc-subtitulo">📊 O que é</div>
            <p>Diferente do Ranking de Pontos (que pega só sua melhor partida), o Ranking de Média avalia a sua <strong>consistência</strong>. Ele mostra a média de pontos de <strong>todas as suas partidas oficiais</strong>.</p>
            <div class="ranking-desc-subtitulo">🧮 Como funciona</div>
            <ul><li>Soma os pontos de todas as partidas oficiais na modalidade.</li><li>Divide pelo número de partidas.</li><li><strong>Partidas canceladas (✕) contam!</strong> Cancelar uma partida ruim derruba a sua média.</li><li>Para entrar no ranking, você precisa de pelo menos <strong>5 partidas oficiais</strong> em cada modalidade.</li></ul>
            <div class="ranking-desc-dica"><strong>💡 Dica:</strong> o segredo aqui não é uma partida excepcional, mas sim jogar bem sempre. Treinar é ótimo, mas não entra na média — só as partidas oficiais contam.</div>`; 
    }

    function descreverRankingPrecisao() {
        return `<div class="ranking-desc-titulo"><span aria-hidden="true">🎯</span> Como funciona o Ranking de Precisão</div>
            <div class="ranking-desc-subtitulo">📊 O que é</div>
            <p>Este ranking premia o aluno <strong>cuidadoso e consistente</strong>. Ele não se importa com a velocidade, mas sim com a quantidade de acertos que você mantém em média.</p>
            <div class="ranking-desc-subtitulo">🧮 Como funciona</div>
            <ul><li>Fazemos a média de acertos por partida (Ex: se você acertou 18, 17 e 19, sua média é 18).</li><li><strong>Partidas canceladas (✕) contam!</strong> Se você sair no meio, os acertos que teve entram na conta e isso pode derrubar sua média.</li><li><strong>Regra de Ouro:</strong> Para entrar no ranking geral (combinado), você precisa de <strong>10 partidas oficiais em CADA UMA das 3 modalidades</strong>.</li></ul>
            <div class="ranking-desc-dica"><strong>💡 Dica:</strong> Este é o ranking de quem domina a tabuada de verdade. Uma partida com 20 acertos é ótima, mas o título vai para quem mantém a média alta jogo após jogo.</div>`;
    }
    
    function descreverRankingDesafio() { 
        return `<div class="ranking-desc-titulo"><span aria-hidden="true">🏫</span> Como funciona o Desafio entre Turmas</div>
            <div class="ranking-desc-subtitulo">📊 O que é</div>
            <p>É a disputa saudável entre as turmas do colégio. Aqui, o esforço coletivo vale mais do que o individual.</p>
            <div class="ranking-desc-subtitulo">🧮 Como é calculado</div>
            <ul><li>Pegamos os <strong>4 melhores alunos</strong> de cada turma (por pontuação).</li><li>Fazemos a média dos pontos desses 4 alunos.</li><li>A turma com a maior média fica em 1º lugar.</li><li>Só entram no ranking as turmas que têm <strong>pelo menos 4 alunos</strong> com partidas oficiais registradas.</li></ul>
            <div class="ranking-desc-dica"><strong>💡 Dica:</strong> não basta só um aluno ser craque. A turma precisa que os outros colegas também joguem e façam pontos para subir no ranking!</div>`; 
    }

    function descreverRankingCorridas(distanciaId) {
        const cfg = CORRIDA_DISTANCIAS[distanciaId];
        const isDistancia = cfg && cfg.tipo === "distancia";
        
        return `<div class="ranking-desc-titulo"><span aria-hidden="true">🏁</span> Como funciona o Ranking da Corrida</div>
            <div class="ranking-desc-subtitulo">📊 O que é</div>
            <p>É o ranking de <strong>fluência</strong> das Corridas de Tabuada. Aqui a velocidade e a precisão são testadas.</p>
            <div class="ranking-desc-subtitulo">🏃 A modalidade selecionada</div>
            <p>Você está vendo o ranking da corrida <strong>${cfg ? cfg.label : distanciaId}</strong>.</p>
            ${isDistancia ? `<div class="ranking-desc-subtitulo">🧮 Critérios (Por Distância)</div><ul><li>A prova tem um número fixo de perguntas.</li><li>Cada erro soma <strong>+3 segundos</strong> no seu tempo total.</li><li>Vence quem terminar no <strong>menor tempo total</strong>.</li></ul>` : `<div class="ranking-desc-subtitulo">🧮 Critérios (Por Tempo)</div><ul><li>O objetivo é acertar o máximo de contas antes do tempo acabar.</li><li>O jogo encerra se o aluno atingir o limite de erros.</li><li>Vence quem tiver o <strong>maior número de acertos</strong>.</li></ul>`}
            <div class="ranking-desc-subtitulo">🚧 Filtro obrigatório (80%)</div>
            <p>Para entrar neste ranking, você precisa terminar a corrida com <strong>no mínimo 80% de precisão</strong>.</p>`;
    }

    function renderizarDescricaoRanking(escopo, metrica) {
        const btn   = document.getElementById("btn-explicar-ranking");
        const corpo = document.getElementById("modal-explicacao-ranking-corpo");
        const modal = document.getElementById("modal-explicacao-ranking");
        let html = "";
        if (escopo && metrica) {
            if (escopo === "turma" && !obterTurmaSalvaAluno()) html = "";
            else if (metrica === "pontos" && escopo === "turma") html = descreverRankingPontos();
            else if (metrica === "velocidade" && escopo === "turma") html = descreverRankingVelocidade(escopo);
            else if (metrica === "media" && escopo === "turma") html = descreverRankingMedia(escopo);
            else if (metrica === "precisao" && escopo === "turma") html = descreverRankingPrecisao();
            else if (metrica === "velocidade" && escopo === "global") html = descreverRankingVelocidade(escopo);
            else if (metrica === "media" && escopo === "global") html = descreverRankingMedia(escopo);
            else if (metrica === "precisao" && escopo === "global") html = descreverRankingPrecisao();
            else if (metrica === "desafio" && escopo === "global") html = descreverRankingDesafio();
            else if (escopo === "corridas") html = descreverRankingCorridas(metrica);
        }
        if (btn) btn.classList.toggle("hidden", !html);
        if (corpo && html) corpo.innerHTML = html;
        if (modal && !modal.classList.contains("hidden") && !html) fecharModalExplicacaoRanking();
    }

    function abrirModalExplicacaoRanking() {
        const modal = document.getElementById("modal-explicacao-ranking");
        const corpo = document.getElementById("modal-explicacao-ranking-corpo");
        if (!modal || !corpo) return;
        
        if (!corpo.innerHTML.trim()) {
            renderizarDescricaoRanking(tipoRankingAtual, metricaRankingAtual);
        }
        
        if (!corpo.innerHTML.trim()) return;
        
        modal.classList.remove("hidden");
        document.body.style.overflow = "hidden";
        setTimeout(() => { modal.querySelector(".modal-explicacao-fechar")?.focus(); }, 30);
    }

    function fecharModalExplicacaoRanking() {
        const modal = document.getElementById("modal-explicacao-ranking");
        if (!modal) return;
        modal.classList.add("hidden");
        document.body.style.overflow = "";
    }

    if (!window._modalExplicacaoRankingEscInstalado) {
        window._modalExplicacaoRankingEscInstalado = true;
        document.addEventListener("keydown", function (e) {
            if (e.key !== "Escape") return;
            const modal = document.getElementById("modal-explicacao-ranking");
            if (modal && !modal.classList.contains("hidden")) fecharModalExplicacaoRanking();
        });
    }

    async function renderizarRanking() {
        try {
            const th = document.getElementById("tabela-head-ranking");
            const tb = document.getElementById("tabela-ranking-body");
            const ti = document.getElementById("titulo-ranking");
            if (!tb || !ti) return;
            if (!tipoRankingAtual) return;

            if (typeof aplicarModoUnicoNoFiltroModalidade === "function") {
                aplicarModoUnicoNoFiltroModalidade();
            }

            const bannerEl = document.getElementById("banner-posicao-global");
            const mediasCtnEl = document.getElementById("medias-turmas-container");
            const tabelaWrap = document.querySelector("#tela-ranking .tabela-container");

            if (bannerEl) bannerEl.classList.add("hidden");
            if (mediasCtnEl) mediasCtnEl.classList.add("hidden");
            if (tabelaWrap) tabelaWrap.style.display = "";

            mostrarSkeletonRanking(8);
            atualizarHintTurmaAluno();

            let mod = document.getElementById("filtro-modalidade")?.value || "0-10";
            const modUnicaAtiva = (typeof modalidadeClassificatoriaUnicaAtiva === "function")
                ? modalidadeClassificatoriaUnicaAtiva()
                : null;
            if (modUnicaAtiva) mod = modUnicaAtiva;

            const selTurma = document.getElementById("filtro-turma");
            const turmaSelecionada = selTurma?.value || "901";
            const turmaAluno = obterTurmaSalvaAluno();
            const nomeA = obterNomeSalvoAluno();
            const turma = (tipoRankingAtual === "turma") ? turmaSelecionada : null;

            function tagVoce(r) { return (nomeA && normalizarNome(r.nome) === normalizarNome(nomeA) && turmaAluno && r.turma === turmaAluno) ? ` <span class="ranking-voce-tag">← Você</span>` : ""; }
            function ehVoce(r) { return (nomeA && turmaAluno && normalizarNome(r.nome) === normalizarNome(nomeA) && r.turma === turmaAluno); }

            if (tipoRankingAtual === "turma" && !turmaAluno) { ti.innerText = "🏆 Turmas"; th.innerHTML = ""; if (tabelaWrap) tabelaWrap.style.display = "none"; tb.innerHTML = ""; return; }
            if (metricaRankingAtual === "desafio" && tipoRankingAtual === "global") { ti.innerText = `🏫 Desafio entre Turmas — ${MODALIDADES[mod]?.nome || mod}`; th.innerHTML = ""; if (tabelaWrap) tabelaWrap.style.display = "none"; tb.innerHTML = ""; await renderizarMediasTurmas(mod); return; }

            if (tipoRankingAtual === "corridas") {
                const cfgDist = CORRIDA_DISTANCIAS[metricaRankingAtual];
                if (!cfgDist) return;
                
                ti.innerText = `🏁 Corrida ${cfgDist.label} — ${MODALIDADES[mod]?.nome || mod}`;
                th.innerHTML = `<tr><th>Pos.</th><th>Nome</th><th>Turma</th><th>Acertos</th><th>Precisão</th><th>Tempo</th></tr>`;
                
                const lista = await obterRankingCorrida(metricaRankingAtual, mod, 100);
                if (!lista.length) { tb.innerHTML = `<tr><td colspan="6"><div class="ranking-vazio"><span class="emoji-vazio">🏁</span>Ninguém no ranking ainda.<br>Faça uma corrida com 80% de precisão!</div></td></tr>`; return; }
                
                let h = "";
                for (let i = 0; i < lista.length; i++) {
                    const r = lista[i], p = i + 1;
                    const pc = p <= 3 ? `podio-${p}` : "";
                    const med = p === 1 ? "🥇" : p === 2 ? "🥈" : p === 3 ? "🥉" : "";
                    const vc = ehVoce(r);
                    const cv = vc ? " voce-linha" : "";
                    const precPct = Math.round((r.precisao || 0) * 100);
                    
                    const tempoCol = cfgDist.tipo === "distancia" 
                        ? `${(r.tempoTotalMs / 1000).toFixed(2)}s` 
                        : `${(r.tempoMedioMs / 1000).toFixed(2)}s`;
                    
                    const nomeExibicao = obterNomeExibicaoRanking(r, "corridas", turmaAluno);
                    h += `<tr class="${pc}${cv}"><td style="text-align:center">${p}º ${med}</td><td style="text-align:left">${escaparHtml(nomeExibicao)}${tagVoce(r)}</td><td style="text-align:center">${r.turma}</td><td style="text-align:center;font-weight:800;color:var(--neon-gold);">${r.acertos}</td><td style="text-align:center">${precPct}%</td><td style="text-align:center">${tempoCol}</td></tr>`;
                }
                tb.innerHTML = h;
                return;
            }

            let rank = [], tit = "";

            if (metricaRankingAtual === "pontos" && tipoRankingAtual === "turma") {
                rank = await obterRankingPorPontos(mod, turma, true);
                tit = `🏆 Turmas · ${turma} — ${MODALIDADES[mod]?.nome}`;
                th.innerHTML = `<tr><th>Pos.</th><th>Nome</th><th>Turma</th><th>Acertos</th><th>Tempo médio</th><th>Jogos</th><th>Pontos</th><th>Status</th>`;
                if (!rank.length) { ti.innerText = tit; tb.innerHTML = `<tr><td colspan="8"><div class="ranking-vazio"><span class="emoji-vazio">🏆</span>Nenhum resultado ainda.<br>Seja o primeiro!</div></td></tr>`; return; }
                ti.innerText = tit;
                let h = "";
                for (let i = 0; i < rank.length; i++) {
                    const r = rank[i], p = i + 1;
                    const sc = p <= VAGAS_CLASSIFICACAO ? "tag-classificado" : (p <= 6 ? "tag-reserva" : "tag-participante");
                    const st = p <= VAGAS_CLASSIFICACAO ? "Zona de classificação" : (p <= 6 ? "Zona de reserva" : "Participante");
                    const j = r.totalPartidas || 1; 
                    const pc = p <= 4 ? `podio-${p}` : "";
                    const med = p === 1 ? "🥇" : p === 2 ? "🥈" : p === 3 ? "🥉" : p === 4 ? "🎫" : "";
                    const vc = ehVoce(r);
                    const cv = vc ? " voce-linha" : "";
                    
                    const nomeExibicao = obterNomeExibicaoRanking(r, tipoRankingAtual, turmaAluno);
                    h += `<tr class="${pc}${cv}"><td style="text-align:center">${p}º ${med}</td><td style="text-align:left">${escaparHtml(nomeExibicao)}${tagVoce(r)}</td><td style="text-align:center">${r.turma}</td><td style="text-align:center">${r.acertos}/20</td><td style="text-align:center">${(r.tempoMedio||0).toFixed(2)}s</td><td style="text-align:center">${j}</td><td style="text-align:center">${r.pontos}</td><td style="text-align:center"><span class="tag ${sc}">${st}</span></td></tr>`;
                }
                tb.innerHTML = h;
                return;
            }
            else if (metricaRankingAtual === "velocidade" && tipoRankingAtual === "turma") {
                rank = await obterRankingPorVelocidade(mod, turma); tit = `⚡ Velocidade · Turma ${turma} (100%) — ${MODALIDADES[mod]?.nome}`;
                th.innerHTML = `<tr><th>Pos.</th><th>Nome</th><th>Pontos</th><th>Acertos</th><th>Tempo médio</th>`; ti.innerText = tit;
            }
            else if (metricaRankingAtual === "velocidade" && tipoRankingAtual === "global") {
                rank = await obterRankingPorVelocidade(mod, null); tit = `⚡ Velocidade Global (100%) — ${MODALIDADES[mod]?.nome}`;
                th.innerHTML = `<tr><th>Pos.</th><th>Nome</th><th>Turma</th><th>Pontos</th><th>Acertos</th><th>Tempo médio</th>`; ti.innerText = tit;
            }
            else if (metricaRankingAtual === "media") {
                const turmaFiltro = (tipoRankingAtual === "turma") ? turma : null;
                rank = await obterRankingMediaGeralCombinada(turmaFiltro);

                if (modUnicaAtiva) {
                    const nomeMod = MODALIDADES[modUnicaAtiva]?.nome || modUnicaAtiva;
                    tit = (tipoRankingAtual === "turma") ? `🏅 Média · Turma ${turma} · ${nomeMod}` : `🏅 Média Global · ${nomeMod}`;
                    ti.innerText = tit;
                    th.innerHTML = `<tr><th>Pos.</th><th>Nome</th><th>Turma</th><th>Média (${escaparHtml(nomeMod)})</th></tr>`;
                    if (!rank.length) { tb.innerHTML = `<tr><td colspan="4"><div class="ranking-vazio"><span class="emoji-vazio">🏅</span>Nenhum aluno com <strong>${MEDIA_MIN_PARTIDAS} partidas oficiais</strong> em <strong>${escaparHtml(nomeMod)}</strong> ainda.<br>Jogue mais para entrar!</div></td></tr>`; return; }
                    let h = "";
                    for (let i = 0; i < rank.length; i++) {
                        const r = rank[i], p = i + 1;
                        const pc = p <= 3 ? `podio-${p}` : "";
                        const med = p === 1 ? "🥇" : p === 2 ? "🥈" : p === 3 ? "🥉" : "";
                        const vc = ehVoce(r); const cv = vc ? " voce-linha" : "";
                        const nomeExibicao = obterNomeExibicaoRanking(r, tipoRankingAtual, turmaAluno);
                        h += `<tr class="${pc}${cv}"><td style="text-align:center">${p}º ${med}</td><td style="text-align:left">${escaparHtml(nomeExibicao)}${tagVoce(r)}</td><td style="text-align:center">${r.turma}</td><td style="text-align:center;font-weight:800;color:var(--neon-gold);">${Math.round(r.mediaGeral).toLocaleString("pt-BR")}</td></tr>`;
                    }
                    tb.innerHTML = h; return;
                }

                tit = (tipoRankingAtual === "turma") ? `🏅 Média · Turma ${turma}` : `🏅 Média Global — todas as turmas`;
                ti.innerText = tit; th.innerHTML = `<tr><th>Pos.</th><th>Nome</th><th>Turma</th><th>📚 2-5</th><th>🎯 6-9</th><th>⭐ 1-10</th><th>Média Geral</th></tr>`;
                if (!rank.length) { tb.innerHTML = `<tr><td colspan="7"><div class="ranking-vazio"><span class="emoji-vazio">🏅</span>Nenhum aluno com <strong>${MEDIA_MIN_PARTIDAS} partidas oficiais</strong> em <strong>cada uma das 3 modalidades</strong> ainda.<br>Jogue mais para entrar!</div></td></tr>`; return; }
                let h = "";
                for (let i = 0; i < rank.length; i++) {
                    const r = rank[i], p = i + 1;
                    const pc = p <= 3 ? `podio-${p}` : "";
                    const med = p === 1 ? "🥇" : p === 2 ? "🥈" : p === 3 ? "🥉" : "";
                    const vc = ehVoce(r); const cv = vc ? " voce-linha" : "";
                    const nomeExibicao = obterNomeExibicaoRanking(r, tipoRankingAtual, turmaAluno);
                    h += `<tr class="${pc}${cv}"><td style="text-align:center">${p}º ${med}</td><td style="text-align:left">${escaparHtml(nomeExibicao)}${tagVoce(r)}</td><td style="text-align:center">${r.turma}</td><td style="text-align:center">${Math.round(r.media25).toLocaleString("pt-BR")}</td><td style="text-align:center">${Math.round(r.media69).toLocaleString("pt-BR")}</td><td style="text-align:center">${Math.round(r.media010).toLocaleString("pt-BR")}</td><td style="text-align:center;font-weight:800;color:var(--neon-gold);">${Math.round(r.mediaGeral).toLocaleString("pt-BR")}</td></tr>`;
                }
                tb.innerHTML = h; return;
            }
            else if (metricaRankingAtual === "precisao") {
                const turmaFiltro = (tipoRankingAtual === "turma") ? turma : null;
                rank = await obterRankingMediaAcertos(turmaFiltro);

                if (modUnicaAtiva) {
                    const nomeMod = MODALIDADES[modUnicaAtiva]?.nome || modUnicaAtiva;
                    tit = (tipoRankingAtual === "turma") ? `🎯 Precisão · Turma ${turma} · ${nomeMod}` : `🎯 Precisão Global · ${nomeMod}`;
                    ti.innerText = tit;
                    th.innerHTML = `<tr><th>Pos.</th><th>Nome</th><th>Turma</th><th>Partidas</th><th>Média de Acertos</th></tr>`;
                    if (!rank.length) { tb.innerHTML = `<tr><td colspan="5"><div class="ranking-vazio"><span class="emoji-vazio">🎯</span>Nenhum aluno com <strong>10 partidas oficiais</strong> em <strong>${escaparHtml(nomeMod)}</strong> ainda.<br>Jogue mais para entrar!</div></td></tr>`; return; }
                    
                    let h = "";
                    for (let i = 0; i < rank.length; i++) {
                        const r = rank[i], p = i + 1;
                        const pc = p <= 3 ? `podio-${p}` : "";
                        const med = p === 1 ? "🥇" : p === 2 ? "🥈" : p === 3 ? "🥉" : "";
                        const vc = ehVoce(r); const cv = vc ? " voce-linha" : "";
                        const mediaExibida = modUnicaAtiva === "2-5" ? r.media25 : modUnicaAtiva === "6-9" ? r.media69 : r.media010;
                        const qtdExibida = modUnicaAtiva === "2-5" ? r.qtd25 : modUnicaAtiva === "6-9" ? r.qtd69 : r.qtd010;
                        const nomeExibicao = obterNomeExibicaoRanking(r, tipoRankingAtual, turmaAluno);
                        h += `<tr class="${pc}${cv}"><td style="text-align:center">${p}º ${med}</td><td style="text-align:left">${escaparHtml(nomeExibicao)}${tagVoce(r)}</td><td style="text-align:center">${r.turma}</td><td style="text-align:center">${qtdExibida}</td><td style="text-align:center;font-weight:800;color:var(--neon-gold);">${mediaExibida.toFixed(1)}</td></tr>`;
                    }
                    tb.innerHTML = h; return;
                }

                tit = (tipoRankingAtual === "turma") ? `🎯 Precisão · Turma ${turma}` : `🎯 Precisão Global — todas as turmas`;
                ti.innerText = tit;
                th.innerHTML = `<tr><th>Pos.</th><th>Nome</th><th>Turma</th><th>Partidas</th><th>📚 2-5</th><th>🎯 6-9</th><th>⭐ 1-10</th><th>Média Geral</th></tr>`;
                if (!rank.length) { tb.innerHTML = `<tr><td colspan="8"><div class="ranking-vazio"><span class="emoji-vazio">🎯</span>Nenhum aluno com <strong>10 partidas oficiais em CADA modalidade</strong> ainda.<br>Jogue mais para entrar!</div></td></tr>`; return; }
                let h = "";
                for (let i = 0; i < rank.length; i++) {
                    const r = rank[i], p = i + 1;
                    const pc = p <= 3 ? `podio-${p}` : "";
                    const med = p === 1 ? "🥇" : p === 2 ? "🥈" : p === 3 ? "🥉" : "";
                    const vc = ehVoce(r); const cv = vc ? " voce-linha" : "";
                    const nomeExibicao = obterNomeExibicaoRanking(r, tipoRankingAtual, turmaAluno);
                    h += `<tr class="${pc}${cv}"><td style="text-align:center">${p}º ${med}</td><td style="text-align:left">${escaparHtml(nomeExibicao)}${tagVoce(r)}</td><td style="text-align:center">${r.turma}</td><td style="text-align:center">${r.totalPartidas}</td><td style="text-align:center">${r.media25.toFixed(1)}</td><td style="text-align:center">${r.media69.toFixed(1)}</td><td style="text-align:center">${r.media010.toFixed(1)}</td><td style="text-align:center;font-weight:800;color:var(--neon-gold);">${r.mediaGeral.toFixed(1)}</td></tr>`;
                }
                tb.innerHTML = h; return;
            }

            if (!rank.length) { tb.innerHTML = `<tr><td colspan="6"><div class="ranking-vazio"><span class="emoji-vazio">🏆</span>Nenhum resultado ainda.<br>Seja o primeiro!</div></td></tr>`; return; }
            const mostrarTurmaNaLinha = (tipoRankingAtual === "global");
            let h = "";
            for (let i = 0; i < rank.length; i++) {
                const r = rank[i], p = i + 1;
                const vc = ehVoce(r); const cv = vc ? " voce-linha" : "";
                const nomeExibicao = obterNomeExibicaoRanking(r, tipoRankingAtual, turmaAluno);
                h += `<tr class="${cv}"><td style="text-align:center">${p}º</td><td style="text-align:left">${escaparHtml(nomeExibicao)}${tagVoce(r)}</td>`;
                if (mostrarTurmaNaLinha) h += `<td style="text-align:center">${r.turma}</td>`;
                h += `<td style="text-align:center">${r.pontos}</td><td style="text-align:center">${r.acertos}/20</td>`;
                h += `<td style="text-align:center">${(r.tempoMedio||0).toFixed(2)}s</td></tr>`;
            }
            tb.innerHTML = h;
        } finally {
            renderizarDescricaoRanking(tipoRankingAtual, metricaRankingAtual);
        }
    }
    // ▲▲▲ FIM [13.07]

    // ▼▼▼ [13.08] Métricas do comparativo entre turmas ───────────
    async function calcularMetricasComparativo(mod, apenasCompletas) {
        if (await otimizacaoV109Ativa()) {
            try {
                const snap = await database.ref(`${CAMINHO_RANKING_RESUMO}/best_turma`).once("value");
                const dadosTurmas = snap.val() || {};
                const resultado = [];

                Object.keys(dadosTurmas).forEach(turma => {
                    const dadosMod = dadosTurmas[turma] && dadosTurmas[turma][mod];
                    if (!dadosMod) return;
                    
                    const lista = Object.values(dadosMod).filter(r => r && r.nome).sort(compararParaOrdenacao);
                    const top4 = lista.slice(0, 4);
                    if (!top4.length) return;

                    const mediaPontos = top4.reduce((s, a) => s + (Number(a.pontos) || 0), 0) / top4.length;
                    const pctPrecisao = top4.reduce((s, a) => s + (Number(a.acertos) || 0), 0) / top4.length / 20 * 100;
                    
                    const velocidades = top4.map(a => Number(a.tempoMedio)).filter(t => Number.isFinite(t) && t > 0);
                    const mediaVelocidade = velocidades.length ? velocidades.reduce((s, v) => s + v, 0) / velocidades.length : Infinity;
                    const mediaPartidas = 1; 

                    resultado.push({
                        turma, totalAlunos: lista.length, totalJogadores: top4.length,
                        mediaPontos: Math.round(mediaPontos), pctPrecisao, mediaVelocidade, mediaPartidas, melhorAluno: top4[0]
                    });
                });

                if (resultado.length > 0) return resultado;
            } catch(e) {
                console.warn("[Otimização] Falha ao ler best_turma para comparativo:", e);
            }
        }

        const partidas = await obterPartidas();
        const filtradas = (apenasCompletas ? partidas.filter(p => p.modalidade === mod && ehPartidaCompleta(p)) : partidas.filter(p => p.modalidade === mod));
        const porTurma = new Map();
        filtradas.forEach(p => {
            if (!porTurma.has(p.turma)) porTurma.set(p.turma, new Map());
            const c = normalizarNome(p.nome);
            const m = porTurma.get(p.turma);
            if (!m.has(c) || ehMelhorResultado(p, m.get(c))) m.set(c, p);
        });
        const resultado = [];
        porTurma.forEach((mapaAlunos, turma) => {
            const lista = Array.from(mapaAlunos.values()).sort(compararParaOrdenacao);
            const top4 = lista.slice(0, 4);
            if (!top4.length) return;
            const mediaPontos = top4.reduce((s, a) => s + (Number(a.pontos) || 0), 0) / top4.length;
            const pctPrecisao = top4.reduce((s, a) => s + (Number(a.acertos) || 0), 0) / top4.length / 20 * 100;
            const velocidades = top4.map(a => Number(a.tempoMedio)).filter(t => Number.isFinite(t) && t > 0);
            const mediaVelocidade = velocidades.length ? velocidades.reduce((s, v) => s + v, 0) / velocidades.length : Infinity;
            const totalPartidasTurma = filtradas.filter(p => p.turma === turma).length;
            const totalAlunosTurma = mapaAlunos.size;
            const mediaPartidas = totalAlunosTurma > 0 ? totalPartidasTurma / totalAlunosTurma : 0;
            resultado.push({
                turma, totalAlunos: totalAlunosTurma, totalJogadores: top4.length,
                mediaPontos: Math.round(mediaPontos), pctPrecisao, mediaVelocidade, mediaPartidas, melhorAluno: top4[0]
            });
        });
        return resultado;
    }

    // Adicionado: Cálculo do Ranking de Precisão (Média de Acertos)
    async function obterRankingMediaAcertos(turma = null) {
        const stats = {};
        
        // ⚠️ OTIMIZAÇÃO: Se ativa, lê do resumo (rápido e leve) em vez de baixar todas as partidas
        if (await otimizacaoV109Ativa()) {
            try {
                const snapBest = await database.ref(`${CAMINHO_RANKING_RESUMO}/media`).once("value");
                const dadosMedia = snapBest.val() || {};
                const mods = ["2-5", "6-9", "0-10"];
                
                for (const mod of mods) {
                    const alunosMod = dadosMedia[mod] || {};
                    Object.values(alunosMod).forEach(m => {
                        if (!m || !m.nome) return;
                        if (turma && m.turma !== turma) return;
                        
                        const k = `${normalizarNome(m.nome)}|${m.turma}`;
                        if (!stats[k]) {
                            stats[k] = { nome: m.nome, turma: m.turma, mods: { "2-5": { acertos: 0, partidas: 0 }, "6-9": { acertos: 0, partidas: 0 }, "0-10": { acertos: 0, partidas: 0 } }, totalAcertos: 0, totalPartidas: 0 };
                        }
                        
                        const acertos = Number(m.somaAcertos) || 0; // Lê o campo novo
                        const qtd = Number(m.partidasOficiais) || 0;
                        
                        stats[k].mods[mod].acertos += acertos;
                        stats[k].mods[mod].partidas += qtd;
                        stats[k].totalAcertos += acertos;
                        stats[k].totalPartidas += qtd;
                    });
                }
            } catch(e) {
                console.warn("[Ranking Precisão] Falha ao ler resumo, usando fallback:", e);
            }
        }

        // Fallback (se otimização falhar ou estiver inativa)
        if (Object.keys(stats).length === 0) {
            const partidas = await obterPartidas();
            partidas.forEach(p => {
                if (turma && p.turma !== turma) return;
                if (!p.modalidade || !MODALIDADES[p.modalidade]) return;
                
                const k = `${normalizarNome(p.nome)}|${p.turma}`;
                if (!stats[k]) {
                    stats[k] = { nome: p.nome, turma: p.turma, mods: { "2-5": { acertos: 0, partidas: 0 }, "6-9": { acertos: 0, partidas: 0 }, "0-10": { acertos: 0, partidas: 0 } }, totalAcertos: 0, totalPartidas: 0 };
                }
                const acertos = Number(p.acertos) || 0;
                stats[k].mods[p.modalidade].acertos += acertos;
                stats[k].mods[p.modalidade].partidas += 1;
                stats[k].totalAcertos += acertos;
                stats[k].totalPartidas += 1;
            });
        }

        const modUnicaAtiva = (typeof modalidadeClassificatoriaUnicaAtiva === "function") ? modalidadeClassificatoriaUnicaAtiva() : null;
        const lista = [];

        Object.values(stats).forEach(s => {
            let elegivel = false;
            if (modUnicaAtiva) {
                elegivel = s.mods[modUnicaAtiva].partidas >= 10;
            } else {
                elegivel = (s.mods["2-5"].partidas >= 10 && s.mods["6-9"].partidas >= 10 && s.mods["0-10"].partidas >= 10);
            }

            if (elegivel) {
                lista.push({
                    nome: s.nome, turma: s.turma,
                    media25: s.mods["2-5"].partidas > 0 ? s.mods["2-5"].acertos / s.mods["2-5"].partidas : 0,
                    media69: s.mods["6-9"].partidas > 0 ? s.mods["6-9"].acertos / s.mods["6-9"].partidas : 0,
                    media010: s.mods["0-10"].partidas > 0 ? s.mods["0-10"].acertos / s.mods["0-10"].partidas : 0,
                    mediaGeral: s.totalPartidas > 0 ? s.totalAcertos / s.totalPartidas : 0,
                    totalPartidas: s.totalPartidas,
                    qtd25: s.mods["2-5"].partidas,
                    qtd69: s.mods["6-9"].partidas,
                    qtd010: s.mods["0-10"].partidas
                });
            }
        });

        lista.sort((a, b) => {
            if (b.mediaGeral !== a.mediaGeral) return b.mediaGeral - a.mediaGeral;
            return b.totalPartidas - a.totalPartidas;
        });

        return lista;
    }
    // ▲▲▲ FIM [13.08]

    // ▼▼▼ [13.09] Controle de escopo e métrica do ranking ──────────────
    let metricaRankingAtual = "pontos";
    let corridaTipoRankingAtual = "tempo";

    function aplicarModoUnicoNoFiltroModalidade() {
        const sel = document.getElementById("filtro-modalidade");
        if (!sel) return;
        const modUnica = (typeof modalidadeClassificatoriaUnicaAtiva === "function")
            ? modalidadeClassificatoriaUnicaAtiva()
            : null;
        if (modUnica) {
            Array.from(sel.options).forEach(o => {
                const ehAtiva = o.value === modUnica;
                o.hidden = !ehAtiva;
                o.disabled = !ehAtiva;
            });
            sel.value = modUnica;
            sel.disabled = true;
            sel.title = "Modo Classificatória Única ativo — modalidade travada";
        } else {
            Array.from(sel.options).forEach(o => {
                o.hidden = false;
                o.disabled = false;
            });
            sel.disabled = false;
            sel.title = "";
        }
    }

    function mudarEscopoRanking(escopo) {
        if (escopo !== "turma" && escopo !== "global" && escopo !== "corridas") return;
        
        if (modoEventoAtual === "classificatoria" && escopo === "corridas") return;
        if (modoEventoAtual === "olimpiadas" && escopo !== "corridas") return;

        tipoRankingAtual = escopo;

        aplicarModoUnicoNoFiltroModalidade();

        document.getElementById("ranking-conteudo-escopo")?.classList.remove("hidden");
        document.getElementById("aba-minha-turma")?.classList.toggle("ativa", escopo === "turma");
        document.getElementById("aba-global")?.classList.toggle("ativa", escopo === "global");
        document.getElementById("aba-corridas")?.classList.toggle("ativa", escopo === "corridas");
        
        document.getElementById("aba-minha-turma")?.setAttribute("aria-selected", String(escopo === "turma"));
        document.getElementById("aba-global")?.setAttribute("aria-selected", String(escopo === "global"));
        document.getElementById("aba-corridas")?.setAttribute("aria-selected", String(escopo === "corridas"));

        document.getElementById("sub-abas-turma")?.classList.toggle("hidden", escopo !== "turma");
        document.getElementById("sub-abas-global")?.classList.toggle("hidden", escopo !== "global");
        document.getElementById("sub-abas-corrida")?.classList.toggle("hidden", escopo !== "corridas");

        const selTurma = document.getElementById("filtro-turma");
        if (selTurma) selTurma.classList.toggle("hidden", escopo !== "turma");
        if (escopo === "turma") aplicarTurmaSalvaNoFiltro();

        if (escopo === "corridas") {
            mudarTipoCorridaRanking(corridaTipoRankingAtual);
            return;
        }

        const metricasValidas = escopo === "turma"
            ? ["pontos", "velocidade", "media", "precisao"]
            : ["velocidade", "media", "desafio", "precisao"];
            
        if (!metricasValidas.includes(metricaRankingAtual)) {
            metricaRankingAtual = escopo === "turma" ? "pontos" : "desafio";
        }
        _atualizarSubAbaAtiva();
        atualizarHintTurmaAluno();
        renderizarRanking();
    }

    function mudarTipoCorridaRanking(tipo) {
        corridaTipoRankingAtual = tipo;
        const isTempo = tipo === "tempo";
        
        document.getElementById("sub-corrida-tipo-tempo")?.classList.toggle("ativa", isTempo);
        document.getElementById("sub-corrida-tipo-distancia")?.classList.toggle("ativa", !isTempo);
        
        const divTempo = document.getElementById("sub-abas-corrida-tempo");
        if (divTempo) divTempo.style.display = isTempo ? "flex" : "none";
        const divDist = document.getElementById("sub-abas-corrida-distancia");
        if (divDist) divDist.style.display = !isTempo ? "flex" : "none";

        metricaRankingAtual = isTempo ? "100m" : "sprint_10";
        _atualizarSubAbaAtiva();
        renderizarRanking();
    }

    function mudarMetricaRanking(metrica) {
        if (!metrica) return;
        metricaRankingAtual = metrica;
        _atualizarSubAbaAtiva();
        renderizarRanking();
    }

    function _atualizarSubAbaAtiva() {
        ["pontos", "velocidade", "media", "precisao"].forEach(m => {
            document.getElementById(`sub-turma-${m}`)?.classList.toggle("ativa", tipoRankingAtual === "turma" && metricaRankingAtual === m);
        });
        ["velocidade", "media", "desafio", "precisao"].forEach(m => {
            document.getElementById(`sub-global-${m}`)?.classList.toggle("ativa", tipoRankingAtual === "global" && metricaRankingAtual === m);
        });
        ["100m", "200m", "maratona", "sprint_10", "meia_20", "ultra_50"].forEach(m => {
            document.getElementById(`sub-corrida-${m}`)?.classList.toggle("ativa", tipoRankingAtual === "corridas" && metricaRankingAtual === m);
        });
    }

    function aplicarTurmaSalvaNoFiltro() {
        const sel = document.getElementById("filtro-turma");
        if (!sel) return;
        const t = obterTurmaSalvaAluno();
        const opts = Array.from(sel.options).map(o => o.value);
        if (t && opts.includes(t)) sel.value = t;
        else if (!sel.value) sel.value = "901";
    }

    function onMudancaTurmaFiltro() { renderizarRanking(); }
    
    function atualizarBotaoMinhaTurma() { 
        document.getElementById("aba-minha-turma")?.setAttribute("aria-label", "Ver ranking da minha turma"); 
    }
    
    function atualizarHintTurmaAluno() {
        document.getElementById("hint-turma-aluno")?.classList.toggle("hidden", tipoRankingAtual !== "turma" || !!obterTurmaSalvaAluno());
    }

    function resetarRankingParaEstadoLimpo() {
        aplicarModoUnicoNoFiltroModalidade();

        const escopoEl = document.querySelector(".ranking-escopo");
        const btnTurma = document.getElementById("aba-minha-turma");
        const btnGlobal = document.getElementById("aba-global");
        const btnCorridas = document.getElementById("aba-corridas");
        const elTituloRanking = document.getElementById("titulo-tela-ranking");
        const elNotaRanking = document.getElementById("nota-rankings-topo");

        if (modoEventoAtual === "olimpiadas") {
            if (elTituloRanking) elTituloRanking.textContent = "🏁 Ranking das Olimpíadas";
            if (elNotaRanking) elNotaRanking.innerHTML = "🏁 <strong>Corridas</strong> mostra o ranking oficial de velocidade e precisão das Olimpíadas da Tabuada (mínimo <strong>80% de precisão</strong>).";
            if (btnTurma) btnTurma.style.display = "none";
            if (btnGlobal) btnGlobal.style.display = "none";
            if (btnCorridas) btnCorridas.style.display = "flex";
            if (escopoEl) escopoEl.style.gridTemplateColumns = "1fr";
            tipoRankingAtual = "corridas";
            metricaRankingAtual = corridaTipoRankingAtual === "tempo" ? "100m" : "sprint_10";
            mudarEscopoRanking("corridas");
            return;
        }

        if (elTituloRanking) elTituloRanking.textContent = (modoEventoAtual === "livre") ? "Classificação · Modo Livre" : "Classificação";
        if (elNotaRanking) elNotaRanking.innerHTML = "🏆 <strong>Turmas</strong> mostra a disputa pela classificação oficial (4 melhores de cada turma/modalidade).<br>🌍 <strong>Global</strong> compara todos os alunos do colégio e traz também o desafio entre as turmas.<br>🏁 <strong>Corridas</strong> mostra o ranking de velocidade das Corridas de Tabuada.";
        
        if (btnTurma) btnTurma.style.display = "flex";
        if (btnGlobal) btnGlobal.style.display = "flex";
        if (btnCorridas) btnCorridas.style.display = (modoEventoAtual === "livre") ? "flex" : "none";
        if (escopoEl) escopoEl.style.gridTemplateColumns = "";
        tipoRankingAtual = null;
        metricaRankingAtual = "pontos";
        corridaTipoRankingAtual = "tempo";

        ["aba-minha-turma", "aba-global", "aba-corridas"].forEach(id => {
            const el = document.getElementById(id);
            if (el) { el.classList.remove("ativa"); el.setAttribute("aria-selected", "false"); }
        });

        document.getElementById("ranking-conteudo-escopo")?.classList.add("hidden");
        document.getElementById("sub-abas-turma")?.classList.add("hidden");
        document.getElementById("sub-abas-global")?.classList.add("hidden");
        document.getElementById("sub-abas-corrida")?.classList.add("hidden");

        ["filtro-turma", "hint-turma-aluno", "banner-posicao-global", "medias-turmas-container"].forEach(id => {
            document.getElementById(id)?.classList.add("hidden");
        });

        document.getElementById("btn-explicar-ranking")?.classList.add("hidden");
        const modalExp = document.getElementById("modal-explicacao-ranking");
        if (modalExp) { modalExp.classList.add("hidden"); document.body.style.overflow = ""; }
        const corpoExp = document.getElementById("modal-explicacao-ranking-corpo");
        if (corpoExp) corpoExp.innerHTML = "";

        const th = document.getElementById("tabela-head-ranking");
        const tb = document.getElementById("tabela-ranking-body");
        const ti = document.getElementById("titulo-ranking");
        const tabelaWrap = document.querySelector("#tela-ranking .tabela-container");
        if (th) th.innerHTML = "";
        if (tb) tb.innerHTML = "";
        if (ti) ti.innerText = "";
        if (tabelaWrap) tabelaWrap.style.display = "";
    }

    function mudarTipoRanking(tp) {
        if (tp === "turma" || tp === "global" || tp === "corridas") { mudarEscopoRanking(tp); return; }
        if (tp === "velocidade" || tp === "media" || tp === "desafio" || tp === "precisao") { mudarEscopoRanking("global"); mudarMetricaRanking(tp); return; }
        mudarEscopoRanking("turma"); mudarMetricaRanking("pontos");
    }
    // ▲▲▲ FIM [13.09]

// ▼▼▼ [13.10] Perfil de aluno (busca) ─────────────────────────────
let perfilMapaMod = "todas";

async function carregarPerfil() {
    const nomeInput = document.getElementById("perfil-nome")?.value || "";
    const nome = nomeInput.trim();
    const turma = document.getElementById("perfil-turma")?.value || "";
    
    const meuNome = obterNomeSalvoAluno();
    const minhaTurma = obterTurmaSalvaAluno();
    const isProfessor = professorAutenticado();
    
    if (!isProfessor && (normalizarNome(nome) !== normalizarNome(meuNome) || turma !== minhaTurma)) {
        notificar("Por questões de privacidade (LGPD), você só pode visualizar o seu próprio perfil.", "erro", 6000);
        return;
    }

    if (!nome || !turma) { notificar("Digite nome e turma", "aviso"); return; }

    const ehOlimpPerfil = (typeof modoEventoAtual !== "undefined" && modoEventoAtual === "olimpiadas");

    if (ehOlimpPerfil) {
        const opcoesOlimp = { evento: "olimpiadas" };
        const [histCorridas, medalhasOlimp, mapaOlimp] = await Promise.all([
            (typeof obterHistoricoCorridasAluno === "function" ? obterHistoricoCorridasAluno(nome, turma, 200).catch(() => []) : Promise.resolve([])),
            (typeof obterMedalhasOlimpicasFirebase === "function" ? obterMedalhasOlimpicasFirebase(nome, turma).catch(() => ({})) : Promise.resolve({})),
            (typeof obterDesempenhoOperacoesGlobal === "function" ? obterDesempenhoOperacoesGlobal(nome, turma, opcoesOlimp).catch(() => ({})) : Promise.resolve({}))
        ]);

        const temCorridas = Array.isArray(histCorridas) && histCorridas.length > 0;
        const temMapaOlimp = mapaOlimp && Object.keys(mapaOlimp).length > 0;
        const temMedOlimp = medalhasOlimp && Object.keys(medalhasOlimp).length > 0;

        if (!temCorridas && !temMapaOlimp && !temMedOlimp) {
            notificar("Nenhuma atividade olímpica encontrada para este aluno.", "aviso");
            return;
        }

        const elPts = document.getElementById("perfil-melhor-pontos");
        const elMedia = document.getElementById("perfil-media-acertos");
        const elTempo = document.getElementById("perfil-melhor-tempo");
        const elTotalPartidas = document.getElementById("perfil-total-partidas");
        const elSeq = document.getElementById("perfil-melhor-sequencia");
        const elStatus = document.getElementById("perfil-melhor-status");

        if (temCorridas) {
            const elegiveis = histCorridas.filter(c => c.elegivel).length;
            const mediaPrec = histCorridas.reduce((s, c) => s + ((Number(c.precisao) || 0) * 100), 0) / histCorridas.length;
            const melhorRitmoMs = histCorridas.reduce((min, c) => (c.tempoMedioMs > 0 && (min === null || c.tempoMedioMs < min)) ? c.tempoMedioMs : min, null);
            const melhorAcertos = histCorridas.reduce((max, c) => Math.max(max, Number(c.acertos) || 0), 0);

            if (elPts) elPts.innerHTML = `<span class="estatistica-destaque">${elegiveis}</span> elegível(is)`;
            if (elMedia) elMedia.innerHTML = `<span class="estatistica-destaque">${mediaPrec.toFixed(0)}%</span> prec.`;
            if (elTempo) elTempo.innerHTML = `<span class="estatistica-destaque">${melhorRitmoMs ? (melhorRitmoMs / 1000).toFixed(2) : "—"}</span> s/conta`;
            if (elTotalPartidas) elTotalPartidas.innerHTML = `<span class="estatistica-destaque">${histCorridas.length}</span> corridas`;
            if (elSeq) elSeq.innerHTML = `<span class="estatistica-destaque">${melhorAcertos}</span> máx acertos`;
            if (elStatus) elStatus.innerHTML = `<span class="tag tag-classificado">Atleta Olímpico</span>`;
        } else {
            if (elPts) elPts.innerHTML = `<span class="estatistica-destaque">—</span>`;
            if (elMedia) elMedia.innerHTML = `<span class="estatistica-destaque">—</span>`;
            if (elTempo) elTempo.innerHTML = `<span class="estatistica-destaque">—</span>`;
            if (elTotalPartidas) elTotalPartidas.innerHTML = `<span class="estatistica-destaque">0</span> <small style="font-size:11px;color:var(--text-muted);">(treino olímpico ativo)</small>`;
            if (elSeq) elSeq.innerHTML = `<span class="estatistica-destaque">—</span>`;
            if (elStatus) elStatus.innerHTML = `<span class="tag tag-participante">Treino Olímpico</span>`;
        }

        const elConquistas = document.getElementById("perfil-conquistas");
        const listaMedOlimp = (typeof MEDALHAS_OLIMPICAS !== "undefined" && Array.isArray(MEDALHAS_OLIMPICAS)) ? MEDALHAS_OLIMPICAS : [];
        const idsMedOlimp = Object.keys(medalhasOlimp || {}).filter(id => listaMedOlimp.some(m => m.id === id));

        if (elConquistas) {
            if (idsMedOlimp.length > 0) {
                elConquistas.innerHTML = idsMedOlimp.map(id => {
                    const m = listaMedOlimp.find(x => x.id === id);
                    return `<div class="conquista-card desbloqueada" title="${escaparHtml(m.requisito || '')}">${m.icone || '🏅'} ${escaparHtml(m.nome || '')}</div>`;
                }).join("");
            } else {
                elConquistas.innerHTML = `<div style="font-size:13px;color:#64748b;padding:8px 0;">Nenhuma medalha olímpica conquistada ainda. <button onclick="abrirAlbum('olimpiadas')" style="width:auto;background:transparent;color:#0066cc;text-decoration:underline;padding:0;margin:0 0 0 4px;font-size:13px;font-weight:700;box-shadow:none;border:none;cursor:pointer;">Ver Álbum Olímpico →</button></div>`;
            }
        }

        const containerProg = document.getElementById("perfil-conquistas-progresso");
        if (containerProg) {
            const faltantes = listaMedOlimp.filter(m => !idsMedOlimp.includes(m.id));
            if (faltantes.length === 0) {
                containerProg.innerHTML = `<div style="font-size:13px;color:#64748b;padding:8px 0;">Todas as medalhas olímpicas foram conquistadas! 🏆</div>`;
            } else {
                containerProg.innerHTML = faltantes.map(m => `
                    <div class="conquista-card em-progresso" title="${escaparHtml(m.requisito || '')}">
                        <div class="prog-linha">
                            <span class="prog-nome">${m.icone || '🏅'} ${escaparHtml(m.nome || '')}</span>
                            <span class="prog-pct">+${m.recompensaEstrelas || 0}⭐</span>
                        </div>
                        <div style="font-size:11px; color:var(--text-muted); margin-top:4px;">${escaparHtml(m.requisito || '')}</div>
                    </div>
                `).join("");
            }
        }

        alunoAtual = nome;
        turmaAtual = turma;
        treinoFocoOperacoes = null;
        promocoesRecentes = [];
        mapaFonteUltima = {};
        mapaFonteAgregada = mapaOlimp || {};

        perfilMapaMod = "todas";
        renderizarMapaPerfil();

        document.getElementById("perfil-conteudo")?.classList.remove("hidden");
        return;
    }

    const chave = `${normalizarNome(nome)}|${turma}`;
    const agora = Date.now();

    // Busca dados em paralelo (partidas da classificatória + medalhas + mapa global)
    const [partidas, medalhasAluno, mapaGlobal2] = await Promise.all([
        obterHistoricoAluno(nome, turma).catch(() => []),
        (typeof obterMedalsFirebase === "function" ? obterMedalsFirebase(nome, turma).catch(() => ({})) : Promise.resolve({})),
        (typeof obterDesempenhoOperacoesGlobal === "function" ? obterDesempenhoOperacoesGlobal(nome, turma, { evento: "classificatoria" }).catch(() => ({})) : Promise.resolve({}))
    ]);

    const temPartidas = Array.isArray(partidas) && partidas.length > 0;
    const temMapa = mapaGlobal2 && Object.keys(mapaGlobal2).length > 0;
    const temMedalhas = medalhasAluno && Object.keys(medalhasAluno).length > 0;

    // Se não tiver partidas, nem mapa, nem medalhas, aí sim o aluno não possui registros
    if (!temPartidas && !temMapa && !temMedalhas) {
        notificar("Nenhuma atividade encontrada para este aluno.", "aviso");
        return;
    }

    const melhor = temPartidas
        ? partidas.reduce((a, b) => (Number(a.pontos) || 0) > (Number(b.pontos) || 0) ? a : b)
        : { nome, turma, modalidade: "0-10", pontos: 0, acertos: 0, tempoMedio: 0, maiorSequencia: 0 };

    const rankingPromise = temPartidas
        ? obterRankingPorPontos(melhor.modalidade, turma).catch(() => [])
        : Promise.resolve([]);

    let dadosCompilados = null;
    const cacheAlbumQuente = typeof albumSessaoCache !== "undefined"
        && albumSessaoCache.chave === chave
        && (agora - albumSessaoCache.ts) < ALBUM_CACHE_MS
        && albumSessaoCache.resultado;

    if (cacheAlbumQuente) {
        dadosCompilados = albumSessaoCache.resultado.dados || null;
        perfilSyncCache = { chave, ts: agora };
    } else if (typeof sincronizarMedalhas === "function") {
        notificar("🔄 Sincronizando conquistas…", "info", 5000);
        const syncPromise = sincronizarMedalhas(nome, turma);
        try {
            const resultadoSync = await Promise.race([
                syncPromise,
                new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 20000))
            ]);
            dadosCompilados = resultadoSync?.dados || null;
            perfilSyncCache = { chave, ts: agora };
            albumSessaoCache = { chave, ts: agora, resultado: resultadoSync };
        } catch (e) {
            console.info("[Perfil] Sync expirou — mostrando dados parciais:", e?.message || e);
            dadosCompilados = null;
            syncPromise
                .then(resultado => {
                    if (resultado && typeof albumSessaoCache !== "undefined") {
                        albumSessaoCache = { chave, ts: Date.now(), resultado };
                    }
                })
                .catch(() => { });
        }
    }

    const rt = await rankingPromise;

    // Exibição dos dados clássicos
    const elPts = document.getElementById("perfil-melhor-pontos");
    const elMedia = document.getElementById("perfil-media-acertos");
    const elTempo = document.getElementById("perfil-melhor-tempo");
    const elTotalPartidas = document.getElementById("perfil-total-partidas");
    const elSeq = document.getElementById("perfil-melhor-sequencia");
    const elStatus = document.getElementById("perfil-melhor-status");

    if (temPartidas) {
        const ma = partidas.reduce((s, p) => s + (Number(p.acertos) || 0), 0) / partidas.length;
        if (elPts) elPts.innerHTML = `<span class="estatistica-destaque">${melhor.pontos}</span> pts`;
        if (elMedia) elMedia.innerHTML = `<span class="estatistica-destaque">${ma.toFixed(1)}</span> /20`;
        if (elTempo) elTempo.innerHTML = `<span class="estatistica-destaque">${(Number(melhor.tempoMedio) || 0).toFixed(2)}</span> s`;
        if (elTotalPartidas) elTotalPartidas.innerHTML = `<span class="estatistica-destaque">${partidas.length}</span>`;
        if (elSeq) elSeq.innerHTML = `<span class="estatistica-destaque">${melhor.maiorSequencia || 0}</span>`;

        const ip = rt.findIndex(r => normalizarNome(r.nome) === normalizarNome(melhor.nome));
        const pos = ip === -1 ? rt.length + 1 : ip + 1;
        const status = pos <= VAGAS_CLASSIFICACAO ? "Classificado" : (pos <= 6 ? "Reserva" : "Participante");
        if (elStatus) elStatus.innerHTML = `<span class="tag tag-${status === 'Classificado' ? 'classificado' : status === 'Reserva' ? 'reserva' : 'participante'}">${status}</span>`;
    } else {
        if (elPts) elPts.innerHTML = `<span class="estatistica-destaque">—</span>`;
        if (elMedia) elMedia.innerHTML = `<span class="estatistica-destaque">—</span>`;
        if (elTempo) elTempo.innerHTML = `<span class="estatistica-destaque">—</span>`;
        if (elTotalPartidas) elTotalPartidas.innerHTML = `<span class="estatistica-destaque">0</span> <small style="font-size:11px;color:var(--text-muted);">(treino ativo)</small>`;
        if (elSeq) elSeq.innerHTML = `<span class="estatistica-destaque">—</span>`;
        if (elStatus) elStatus.innerHTML = `<span class="tag tag-participante">Treino</span>`;
    }

    // Renderização das Conquistas
    const elConquistas = document.getElementById("perfil-conquistas");
    const idsMedalhas = Object.keys(medalhasAluno || {}).filter(id => typeof MEDALS_POR_ID !== "undefined" && MEDALS_POR_ID[id]);

    if (elConquistas) {
        if (idsMedalhas.length > 0) {
            elConquistas.innerHTML = idsMedalhas.map(id => {
                const m = MEDALS_POR_ID[id];
                const rar = (typeof RARIDADES !== "undefined" && RARIDADES[m.raridade]) ? RARIDADES[m.raridade] : { nome: "" };
                return `<div class="conquista-card desbloqueada" title="${escaparHtml(m.descricao || '')} · ${rar.nome}">${m.icone || '🏅'} ${escaparHtml(m.nome || '')}</div>`;
            }).join("");
        } else {
            elConquistas.innerHTML = `<div style="font-size:13px;color:#64748b;padding:8px 0;">Nenhuma medalha conquistada ainda. <button onclick="abrirAlbum()" style="width:auto;background:transparent;color:#0066cc;text-decoration:underline;padding:0;margin:0 0 0 4px;font-size:13px;font-weight:700;box-shadow:none;border:none;cursor:pointer;">Ver no Álbum →</button></div>`;
        }
    }

    // Progresso das Conquistas
    const containerProg = document.getElementById("perfil-conquistas-progresso");
    if (containerProg) {
        if (!dadosCompilados) {
            containerProg.innerHTML = `<div style="font-size:13px;color:#94a3b8;padding:8px 0;font-style:italic;line-height:1.5;">⏳ O progresso das medalhas está sendo sincronizado em segundo plano.<br>Tente novamente em instantes — na próxima consulta já deve estar pronto.</div>`;
        } else if (typeof MEDALS !== "undefined" && typeof calcularProgressoMedalha === "function") {
            const dados = dadosCompilados;
            const idsConquistados = new Set(idsMedalhas);

            const emProgresso = MEDALS
                .filter(m => !idsConquistados.has(m.id))
                .map(m => {
                    const prog = calcularProgressoMedalha(m, dados);
                    if (!prog || prog.pct <= 0 || prog.pct >= 100) return null;
                    return { medalha: m, prog };
                })
                .filter(Boolean)
                .sort((a, b) => b.prog.pct - a.prog.pct)
                .slice(0, 6);

            if (emProgresso.length === 0) {
                containerProg.innerHTML = `<div style="font-size:13px;color:#64748b;padding:8px 0;">Todas as medalhas foram conquistadas! 🏆</div>`;
            } else {
                containerProg.innerHTML = emProgresso.map(({ medalha, prog }) => {
                    const pct = Math.max(0, Math.min(100, prog.pct));
                    const cls = pct >= 85 ? "perto" : pct >= 60 ? "quase" : "";
                    const rar = (typeof RARIDADES !== "undefined" && RARIDADES[medalha.raridade]) ? RARIDADES[medalha.raridade] : { nome: "" };
                    const titulo = `${medalha.descricao || ''} · ${rar.nome} · ${Math.round(pct)}% completo`;
                    return `<div class="conquista-card em-progresso" title="${escaparHtml(titulo)}">
                        <div class="prog-linha">
                            <span class="prog-nome">${medalha.icone || '🏅'} ${escaparHtml(medalha.nome || '')}</span>
                            <span class="prog-pct">${Math.round(pct)}%</span>
                        </div>
                        <div class="prog-barra">
                            <div class="prog-fill ${cls}" style="width:${pct}%"></div>
                        </div>
                    </div>`;
                }).join("");
            }
        }
    }

    // Configuração e Renderização do Mapa de Tabuadas
    if (melhor.desempenhoTabuadas) desempenhoTabuadas = melhor.desempenhoTabuadas;
    alunoAtual = nome;
    turmaAtual = turma;
    treinoFocoOperacoes = null;
    promocoesRecentes = [];
    mapaFonteUltima = melhor.desempenhoOperacoes || {};
    mapaFonteAgregada = (mapaGlobal2 && Object.keys(mapaGlobal2).length) ? mapaGlobal2 : mapaFonteUltima;

    perfilMapaMod = "todas";
    renderizarMapaPerfil();

    document.getElementById("perfil-conteudo")?.classList.remove("hidden");
}

function renderizarMapaPerfil() {
    const container = document.getElementById("perfil-mapa");
    if (!container) return;

    const abas = [
        { id: "todas", label: "🌐 Todas", titulo: "Todas as tabuadas (1 a 10)" },
        { id: "2-5",   label: "📚 2-5",   titulo: "Só as tabuadas 2, 3, 4 e 5" },
        { id: "6-9",   label: "🎯 6-9",   titulo: "Só as tabuadas 6, 7, 8 e 9" }
    ];

    const tabsHtml = abas.map(a => {
        const ativa = perfilMapaMod === a.id ? "ativa" : "";
        return `<button class="mapa-completo-tab ${ativa}" onclick="trocarModMapaPerfil('${a.id}')" aria-pressed="${perfilMapaMod === a.id}" title="${escaparHtml(a.titulo)}">${a.label}</button>`;
    }).join("");

    modalidadeAtual = perfilMapaMod === "todas" ? "0-10" : perfilMapaMod;

    container.innerHTML = `
        <div class="mapa-completo-tabs" role="tablist" aria-label="Visão do mapa" style="margin-bottom:12px;">${tabsHtml}</div>
        <div>${renderizarMapa()}</div>
    `;
}

function trocarModMapaPerfil(mod) {
    if (mod !== "todas" && mod !== "2-5" && mod !== "6-9") return;
    perfilMapaMod = mod;
    renderizarMapaPerfil();
}

function abrirBuscarAluno() {
    mostrarTela("tela-perfil");
    const nome = obterNomeSalvoAluno();
    const turma = obterTurmaSalvaAluno();
    const atalho = document.getElementById("perfil-atalho-meu");
    if (!atalho) return;
    if (nome && turma) atalho.classList.remove("hidden");
    else atalho.classList.add("hidden");
}

function preencherPerfilComMeusDados() {
    const nome = obterNomeSalvoAluno();
    const turma = obterTurmaSalvaAluno();
    if (!nome || !turma) { notificar("Você ainda não se identificou neste aparelho.", "aviso"); return; }
    const inNome = document.getElementById("perfil-nome");
    const selTurma = document.getElementById("perfil-turma");
    if (inNome) inNome.value = nome;
    if (selTurma) selTurma.value = turma;
    carregarPerfil();
}

function abrirBuscarAlunoComMeusDados() {
    const nome = obterNomeSalvoAluno();
    const turma = obterTurmaSalvaAluno();
    if (!nome || !turma) { notificar("Você ainda não se identificou neste aparelho.", "aviso"); return; }
    mostrarTela("tela-perfil");
    const atalho = document.getElementById("perfil-atalho-meu");
    if (atalho) atalho.classList.add("hidden");
    const inNome = document.getElementById("perfil-nome");
    const selTurma = document.getElementById("perfil-turma");
    if (inNome) inNome.value = nome;
    if (selTurma) selTurma.value = turma;
    carregarPerfil();
}
// ▲▲▲ FIM [13.10]

    // ▼▼▼ [13.11] Otimização v10.9.0 — Gravação desnormalizada + backfill ─── INÍCIO ───
    // Coração da otimização. Aqui ficam:
    //   • atualizarRankingResumoPosPartida() — idempotente, chamada por salvarResultado()
    //   • recalcularResumosCompleto() — backfill manual (botão no Painel)
    //   • setOtimizacaoAtiva() / desativarOtimizacao() — controle da flag

    async function atualizarRankingResumoPosPartida(res) {
        if (!res || !res.nome || !res.turma || !res.modalidade) return;
        const alunoKey = chaveAlbum(res.nome, res.turma);
        if (!alunoKey) return;
        const mod = res.modalidade;
        const turma = res.turma;
        const partidaId = res.idPartida || criarChavePartida(res);
        const completa = ehPartidaCompleta(res);

        try {
            const flagRef = database.ref(`${CAMINHO_RANKING_RESUMO}/partidas_contabilizadas/${mod}/${alunoKey}/${partidaId}`);
            const resultado = await flagRef.transaction(atual => {
                if (atual === true) return;
                return true;
            });
            if (!resultado.committed) return;
        } catch(e) {
            console.warn("[Otimização] Falha na flag de contabilização:", e);
            return;
        }

        if (completa) {
            const best = montarObjetoBestDaPartida(res);
            try {
                await database.ref(`${CAMINHO_RANKING_RESUMO}/best/${mod}/${alunoKey}`).transaction(atual => {
                    if (!atual) return best;
                    if (ehMelhorResultado(best, atual)) return best;
                    return;
                });
            } catch(e) {}
            try {
                await database.ref(`${CAMINHO_RANKING_RESUMO}/best_turma/${turma}/${mod}/${alunoKey}`).transaction(atual => {
                    if (!atual) return best;
                    if (ehMelhorResultado(best, atual)) return best;
                    return;
                });
            } catch(e) {}
        }

        const pontos = Number(res.pontos) || 0;
        const acertos = Number(res.acertos) || 0;
        try {
            await database.ref(`${CAMINHO_RANKING_RESUMO}/media/${mod}/${alunoKey}`).transaction(atual => {
                const base = atual || {
                    nome: res.nome, turma: res.turma,
                    somaPontos: 0, somaAcertos: 0, partidasOficiais: 0, partidasCompletas: 0, ts: Date.now()
                };
                base.somaPontos       = (Number(base.somaPontos) || 0) + pontos;
                base.somaAcertos      = (Number(base.somaAcertos) || 0) + acertos;
                base.partidasOficiais = (Number(base.partidasOficiais) || 0) + 1;
                if (completa) base.partidasCompletas = (Number(base.partidasCompletas) || 0) + 1;
                base.ts = Date.now();
                return base;
            });
        } catch(e) {
            console.warn("[Otimização] Falha ao atualizar media:", e);
        }
    }

    async function setOtimizacaoAtiva(ativo) {
        try {
            await database.ref(CAMINHO_OTIMIZACAO_V109).update({ ativo: !!ativo, atualizadoEm: Date.now() });
            invalidarCacheOtimizacaoV109();
            return true;
        } catch(e) { return false; }
    }

    async function ativarOtimizacaoV109() {
        if (!exigirProfessorAutenticado()) return;
        const ok = confirm("✅ ATIVAR OTIMIZAÇÃO\n\n⚠️ ANTES de ativar, rode 'Recalcular resumos' para backfill dos dados.\n\nAtivar agora?");
        if (!ok) return;
        if (await setOtimizacaoAtiva(true)) {
            notificar("✅ Otimização ATIVADA.", "sucesso", 5000);
            renderizarPainelOtimizacao();
        }
    }

    async function desativarOtimizacaoV109() {
        if (!exigirProfessorAutenticado()) return;
        if (await setOtimizacaoAtiva(false)) {
            notificar("🚫 Otimização desativada.", "info", 5000);
            renderizarPainelOtimizacao();
        }
    }

    async function recalcularResumosCompleto() {
        if (!exigirProfessorAutenticado()) return;
        const ok = confirm("🔄 RECALCULAR RESUMOS\n\nIsso vai baixar TODO o `resultados` e `partidas` e preencher o resumo (incluindo a soma de acertos).\n\nPode demorar 1-3 minutos. Continuar?");
        if (!ok) return;

        const container = document.getElementById("painel-otimizacao-resultado");
        const logar = (msg, tipo) => {
            if (!container) return;
            const div = document.createElement("div");
            div.style.cssText = "padding:6px 10px;border-left:3px solid " + (tipo === "erro" ? "#ef4444" : tipo === "ok" ? "#22c55e" : "#94a3b8") + ";background:rgba(0,0,0,.2);border-radius:6px;margin-top:6px;font-size:12px;color:#e2e8f0;";
            div.textContent = msg;
            container.appendChild(div);
            container.scrollTop = container.scrollHeight;
        };
        if (container) container.innerHTML = "";

        try {
            logar("⏳ Baixando `resultados` e `partidas` do Firebase…", "info");
            const [snapR, snapP] = await Promise.all([
                database.ref(CAMINHO_RANKING).once("value"),
                database.ref(CAMINHO_PARTIDAS).once("value")
            ]);
            const resultados = Object.values(snapR.val() || {});
            const partidas = Object.values(snapP.val() || {});
            logar(`✓ Baixados: ${resultados.length} resultados, ${partidas.length} partidas.`, "ok");

            logar("⏳ Populando partidas_por_aluno…", "info");
            const porAlunoPartidas = {};
            for (const p of partidas) {
                if (!p || !p.nome || !p.turma || !p.idPartida) continue;
                const alunoKey = chaveAlbum(p.nome, p.turma);
                if (!alunoKey) continue;
                if (!porAlunoPartidas[alunoKey]) porAlunoPartidas[alunoKey] = {};
                porAlunoPartidas[alunoKey][p.idPartida] = p;
            }
            let countPPA = 0;
            for (const [alunoKey, mapa] of Object.entries(porAlunoPartidas)) {
                await database.ref(`${CAMINHO_PARTIDAS_POR_ALUNO}/${alunoKey}`).set(mapa);
                countPPA += Object.keys(mapa).length;
            }
            logar(`✓ partidas_por_aluno: ${countPPA} partidas indexadas.`, "ok");

            logar("⏳ Populando ranking_resumo (best + media)…", "info");
            const bestPorMod = { "2-5": {}, "6-9": {}, "0-10": {} };
            for (const r of resultados) {
                if (!r || !r.nome || !r.turma || !r.modalidade || !ehPartidaCompleta(r)) continue;
                const mod = r.modalidade;
                const alunoKey = chaveAlbum(r.nome, r.turma);
                if (!alunoKey) continue;
                const atual = bestPorMod[mod][alunoKey];
                if (!atual || ehMelhorResultado(r, atual)) bestPorMod[mod][alunoKey] = montarObjetoBestDaPartida(r);
            }

            const mediaPorMod = { "2-5": {}, "6-9": {}, "0-10": {} };
            for (const p of partidas) {
                if (!p || !p.nome || !p.turma || !p.modalidade) continue;
                const mod = p.modalidade;
                const alunoKey = chaveAlbum(p.nome, p.turma);
                if (!alunoKey) continue;
                const base = mediaPorMod[mod][alunoKey] || { nome: p.nome, turma: p.turma, somaPontos: 0, somaAcertos: 0, partidasOficiais: 0, partidasCompletas: 0, ts: Date.now() };
                base.somaPontos += Number(p.pontos) || 0;
                base.somaAcertos += Number(p.acertos) || 0;
                base.partidasOficiais += 1;
                if (ehPartidaCompleta(p)) base.partidasCompletas += 1;
                base.ts = Date.now();
                mediaPorMod[mod][alunoKey] = base;
            }

            let countBest = 0, countMedia = 0;
            for (const mod of ["2-5", "6-9", "0-10"]) {
                await database.ref(`${CAMINHO_RANKING_RESUMO}/best/${mod}`).set(bestPorMod[mod]);
                countBest += Object.keys(bestPorMod[mod]).length;
                await database.ref(`${CAMINHO_RANKING_RESUMO}/media/${mod}`).set(mediaPorMod[mod]);
                countMedia += Object.keys(mediaPorMod[mod]).length;
            }
            logar(`✓ best: ${countBest} alunos.`, "ok");
            logar(`✓ media: ${countMedia} alunos.`, "ok");

            logar("⏳ Populando best_turma…", "info");
            const bestPorTurmaMod = {};
            for (const mod of ["2-5", "6-9", "0-10"]) {
                for (const [alunoKey, best] of Object.entries(bestPorMod[mod])) {
                    const turma = best.turma;
                    if (!bestPorTurmaMod[turma]) bestPorTurmaMod[turma] = {};
                    if (!bestPorTurmaMod[turma][mod]) bestPorTurmaMod[turma][mod] = {};
                    bestPorTurmaMod[turma][mod][alunoKey] = best;
                }
            }
            for (const [turma, porMod] of Object.entries(bestPorTurmaMod)) {
                await database.ref(`${CAMINHO_RANKING_RESUMO}/best_turma/${turma}`).set(porMod);
            }
            logar(`✓ best_turma atualizado.`, "ok");

            logar("⏳ Atualizando flags de idempotência…", "info");
            const flags = { "2-5": {}, "6-9": {}, "0-10": {} };
            for (const p of partidas) {
                if (!p || !p.nome || !p.turma || !p.modalidade || !p.idPartida) continue;
                const alunoKey = chaveAlbum(p.nome, p.turma);
                if (!alunoKey) continue;
                if (!flags[p.modalidade]) flags[p.modalidade] = {};
                if (!flags[p.modalidade][alunoKey]) flags[p.modalidade][alunoKey] = {};
                flags[p.modalidade][alunoKey][p.idPartida] = true;
            }
            for (const mod of ["2-5", "6-9", "0-10"]) {
                await database.ref(`${CAMINHO_RANKING_RESUMO}/partidas_contabilizadas/${mod}`).set(flags[mod]);
            }
            logar("✓ partidas_contabilizadas atualizadas.", "ok");

            logar("🎉 Backfill concluído! Você já pode ativar a otimização.", "ok");
            notificar("🎉 Backfill concluído!", "sucesso", 6000);
        } catch(e) {
            logar(`❌ Falha geral: ${e.message}`, "erro");
        }
    }

    async function renderizarPainelOtimizacao() {
        const container = document.getElementById("painel-otimizacao-conteudo");
        if (!container) return;
        container.innerHTML = `<div class="desempenho-loading">⏳ Carregando estado…</div>`;

        try {
            const ativo = await otimizacaoV109Ativa(true);
            const [snapFlag, snapResumo, snapPartidasAluno] = await Promise.all([
                database.ref(CAMINHO_OTIMIZACAO_V109).once("value"),
                database.ref(`${CAMINHO_RANKING_RESUMO}/best`).once("value"),
                database.ref(CAMINHO_PARTIDAS_POR_ALUNO).once("value")
            ]);
            const flag = snapFlag.val() || {};
            const resumo = snapResumo.val() || {};
            const partidasAluno = snapPartidasAluno.val() || {};
            const totalBest = Object.values(resumo).reduce((s, m) => s + Object.keys(m || {}).length, 0);
            const totalAlunosPartidas = Object.keys(partidasAluno).length;
            const totalPartidasIndex = Object.values(partidasAluno).reduce((s, m) => s + Object.keys(m || {}).length, 0);

            const statusBadge = ativo
                ? `<span style="display:inline-block;background:#14532d;color:#86efac;padding:4px 12px;border-radius:20px;font-size:11px;font-weight:900;letter-spacing:.4px;">✅ ATIVA</span>`
                : `<span style="display:inline-block;background:#78350f;color:#fde68a;padding:4px 12px;border-radius:20px;font-size:11px;font-weight:900;letter-spacing:.4px;">⚠️ INATIVA (legacy)</span>`;

            const dataAtualizacao = flag.atualizadoEm ? formatarDataHoraCurta(flag.atualizadoEm) : "—";
            
            let avisoBackfill = "";
            if (ativo && totalBest === 0 && totalPartidasIndex === 0) {
                avisoBackfill = `<div style="margin-top:12px;padding:10px 14px;background:rgba(34,211,238,.12);border-left:4px solid #22d3ee;border-radius:8px;font-size:12.5px;color:#a5f3fc;line-height:1.5;">ℹ️ <strong>Banco zerado.</strong> A otimização está ativa e pronta. O resumo será preenchido automaticamente assim que os alunos começarem a jogar.</div>`;
            } else if (!ativo && totalBest === 0 && totalPartidasIndex > 0) {
                avisoBackfill = `<div style="margin-top:12px;padding:10px 14px;background:rgba(251,191,36,.12);border-left:4px solid #fbbf24;border-radius:8px;font-size:12.5px;color:#fde68a;line-height:1.5;">⚠️ <strong>Atenção:</strong> Existem partidas antigas no sistema. Rode "Recalcular resumos" para preencher o otimizador antes de ativar.</div>`;
            }

            container.innerHTML = `
                <div class="painel-etapa-linha"><span class="painel-etapa-rotulo">Status</span><span class="painel-etapa-valor">${statusBadge}</span></div>
                <div class="painel-etapa-linha"><span class="painel-etapa-rotulo">Última alteração</span><span class="painel-etapa-valor">${dataAtualizacao}</span></div>
                <div class="painel-etapa-linha"><span class="painel-etapa-rotulo">Cobertura atual</span><span class="painel-etapa-valor">${totalBest} regs. em best · ${totalAlunosPartidas} alunos · ${totalPartidasIndex} partidas</span></div>
                ${avisoBackfill}
                <div class="painel-etapa-acoes" style="margin-top:14px;">
                    <button class="botao-secundario" onclick="recalcularResumosCompleto()" style="font-weight:800;">🔄 Recalcular resumos</button>
                    ${ativo ? `<button class="botao-forcar" onclick="desativarOtimizacaoV109()" style="font-weight:800;">🚫 Desativar otimização</button>` : `<button class="botao-verde" onclick="ativarOtimizacaoV109()" style="font-weight:800;">✅ Ativar otimização</button>`}
                </div>
                <div id="painel-otimizacao-resultado" style="max-height:220px;overflow-y:auto;margin-top:10px;padding:4px;background:rgba(10,22,40,.4);border-radius:8px;"></div>
            `;
        } catch(e) {
            container.innerHTML = `<div class="desempenho-empty-msg">Não foi possível carregar.</div>`;
        }
    }
    // ▲▲▲ FIM [13.11]

// ▼▼▼ [14.01] Helpers de dificuldade + foco ────────────────────────
    function calcularDificuldades(partidas, mod) {
        const fatores = MODALIDADES[mod]?.fatores || [];
        const m = {};
        fatores.forEach(f => m[f] = { total: 0, acertos: 0, tempoTotal: 0, peso: 1 });
        partidas.forEach(p => {
            if (p.modalidade !== mod || !p.desempenhoTabuadas) return;
            Object.entries(p.desempenhoTabuadas).forEach(([t, d]) => {
                if (!m[t]) m[t] = { total: 0, acertos: 0, tempoTotal: 0, peso: 1 };
                m[t].total += d.total || 0; m[t].acertos += d.acertos || 0; m[t].tempoTotal += d.tempoTotal || 0;
            });
        });
        Object.keys(m).forEach(t => {
            const d = m[t];
            const pr = d.total ? d.acertos / d.total : 0;
            const tm = d.total && d.tempoTotal ? d.tempoTotal / d.total : 0;
            d.precisao = pr; d.tempoMedio = tm;
            d.peso = 1 + (1 - pr) * 5 + (d.total < 4 ? 1.4 : 0) + (tm > 4 ? 0.8 : tm > 3 ? 0.45 : 0);
            if (!d.total) d.motivo = "ainda apareceu pouco";
            else if (pr < 0.6) d.motivo = "muitos erros recentes";
            else if (pr < 0.8) d.motivo = "precisa consolidar";
            else if (tm > 3) d.motivo = "boa precisão, mas resposta lenta";
            else d.motivo = "em bom ritmo";
        });
        return m;
    }
    async function carregarFocoTreino(n, t, mod) {
        const h = await obterHistoricoAluno(n, t, mod);
        dificuldadesHistoricas = calcularDificuldades(h, mod);
        focoTreinoTabuadas = Object.entries(dificuldadesHistoricas)
            .filter(([tab, d]) => d.total < 4 || d.precisao < 0.85 || d.tempoMedio > 3)
            .sort((a, b) => b[1].peso - a[1].peso).slice(0, 3).map(([tab]) => Number(tab));
        return focoTreinoTabuadas;
    }
    function descreverFocoTreino() {
        if (!focoTreinoTabuadas.length) return "Treino equilibrado: nenhuma tabuada fraca foi detectada.";
        return focoTreinoTabuadas.map(tab => {
            const d = dificuldadesHistoricas[tab] || {};
            const p = d.total ? `${Math.round((d.precisao || 0) * 100)}%` : "sem dados";
            return `Tabuada do ${tab}: ${d.motivo || "reforço"} (${p})`;
        }).join("<br>");
    }
    function gerarPlanoTreinoResultado() {
        const itens = Object.entries(desempenhoTabuadas).map(([tab, d]) => {
            const pr = d.total ? d.acertos / d.total : 0;
            const tm = d.total && d.tempoTotal ? d.tempoTotal / d.total : 10;
            const p = (1 - pr) * 5 + (tm > 4 ? 1 : tm > 3 ? 0.5 : 0) + (d.total < 2 ? 0.5 : 0);
            return { tab: Number(tab), total: d.total, acertos: d.acertos, precisao: pr, tempoMedio: tm, prioridade: p };
        }).filter(i => i.total > 0).sort((a, b) => b.prioridade - a.prioridade).slice(0, 3);
        if (!itens.length) return "";
        const linhas = itens.map(i => {
            const pct = Math.round(i.precisao * 100);
            const motivo = pct < 70 ? "reforçar precisão" : i.tempoMedio > 3 ? "ganhar velocidade" : "manter no aquecimento";
            return `<li>Tabuada do ${i.tab}: ${pct}% de acerto · tempo médio dos acertos ${i.tempoMedio.toFixed(2)}s — ${motivo}</li>`;
        }).join("");
        return `<div class="feedback-ranking"><strong>Plano de treino recomendado</strong><ul style="text-align:left;margin:8px 0 0;">${linhas}</ul></div>`;
    }
    // ▲▲▲ FIM [14.01]

    // ▼▼▼ [14.02] Geração de pergunta ──────────────────────────────────
    function escolherPorPeso(itens, pesoFn) {
        let total = itens.reduce((s, i) => s + Math.max(0.1, pesoFn(i)), 0);
        let alvo = Math.random() * total;
        for (const i of itens) { alvo -= Math.max(0.1, pesoFn(i)); if (alvo <= 0) return i; }
        return itens[itens.length - 1];
    }
    function escolherFatorAdaptativo() {
        const fatores = MODALIDADES[modalidadeAtual].fatores;
        const contagem = {}; fatores.forEach(f => contagem[f] = 0);
        perguntasGeradas.forEach(p => { if (contagem[p.fA] !== undefined) contagem[p.fA]++; });
        let cand = fatores;
        if (modoTreino && focoTreinoTabuadas.length && Math.random() < 0.8) cand = focoTreinoTabuadas;
        const minV = Math.min(...cand.map(f => contagem[f] || 0));
        const menos = cand.filter(f => (contagem[f] || 0) === minV);
        return escolherPorPeso(menos, f => {
            const a = desempenhoTabuadas[f];
            const ea = a && a.total ? 1 - a.acertos / a.total : 0;
            const ta = a && a.total && a.tempoTotal ? a.tempoTotal / a.total : 0;
            const h = dificuldadesHistoricas[f]?.peso || 1;
            return h + ea * 3 + (ta > 4 ? 0.8 : ta > 3 ? 0.4 : 0);
        });
    }

    function gerarPerguntaAdaptativa(mod) {
        // ─── Prioridade 0 (v10.4.1): FOCO ABSOLUTO ───
        // Quando faltam ≤5 operações para dominar, 92% das perguntas são delas.
        // Isso permite fechar a maestria (100%) em 1-2 partidas em vez de depender de sorte.
        if (treinoFocoAbsoluto && treinoFocoAbsoluto.length && modoTreino) {
            if (Math.random() < 0.92) {
                const op = escolherPorPeso(treinoFocoAbsoluto, o => o.peso || 1);
                perguntasGeradas.push({ fA: op.fA, fB: op.fB, chave: `${op.fA}x${op.fB}` });
                return { fA: op.fA, fB: op.fB, resposta: op.fA * op.fB };
            }
        }
        // ─── Prioridade 1: treino focado (operações específicas + variações) ───
        if (treinoFocoOperacoes && treinoFocoOperacoes.length && modoTreino) {
            const op = escolherPorPeso(treinoFocoOperacoes, o => o.peso || 1);
            perguntasGeradas.push({ fA: op.fA, fB: op.fB, chave: `${op.fA}x${op.fB}` });
            return { fA: op.fA, fB: op.fB, resposta: op.fA * op.fB };
        }
        // ─── Prioridade 2: treino inteligente (operações pendentes com peso) ───
        if (treinoListaInteligente && treinoListaInteligente.length && modoTreino) {
            const op = escolherPorPeso(treinoListaInteligente, o => o.peso || 1);
            perguntasGeradas.push({ fA: op.fA, fB: op.fB, chave: `${op.fA}x${op.fB}` });
            return { fA: op.fA, fB: op.fB, resposta: op.fA * op.fB };
        }
        // ─── Fallback: adaptativo normal ───
        let fA, fB, chave, t = 0;
        do { fA = escolherFatorAdaptativo(); fB = Math.floor(Math.random() * 10) + 1; chave = `${fA}x${fB}`; t++; }
        while (perguntasGeradas.slice(-5).some(p => p.chave === chave) && t < 20);
        perguntasGeradas.push({ fA, fB, chave });
        return { fA, fB, resposta: fA * fB };
    }
    // ▲▲▲ FIM [14.02]

    // ▼▼▼ [14.03] Distratores, pontos e dica ──────────────────────────
    function adicionarDistrator(l, v, tipo, p) {
        if (!Number.isFinite(v)) return; v = Math.round(v);
        if (v < 1 || v > 100) return;
        if (!l.some(c => c.valor === v)) l.push({ valor: v, tipo, prioridade: p });
    }
    function gerarDistratoresInteligentes(fA, fB, resposta, total, baseMod = modalidadeAtual) {
        const cands = [];
        const fatores = MODALIDADES[baseMod]?.fatores || [1,2,3,4,5,6,7,8,9,10];
        [fB-1,fB+1,fB-2,fB+2].forEach((n, i) => { if (n >= 1 && n <= 10) adicionarDistrator(cands, fA * n, "fator-vizinho", i < 2 ? 1 : 2); });
        [fA-1,fA+1,fA-2,fA+2].forEach((n, i) => { if (n >= 1 && n <= 10) adicionarDistrator(cands, n * fB, "tabuada-vizinha", i < 2 ? 1 : 2); });
        adicionarDistrator(cands, resposta + fA, "prox", 1);
        adicionarDistrator(cands, resposta - fA, "ant", 1);
        adicionarDistrator(cands, resposta + fB, "inc", 2);
        adicionarDistrator(cands, resposta - fB, "dec", 2);
        adicionarDistrator(cands, fA + fB, "soma", resposta <= 25 ? 1 : 3);
        adicionarDistrator(cands, resposta + (fA + fB), "soma+", 3);
        adicionarDistrator(cands, Math.floor(resposta / 2), "metade", 3);
        adicionarDistrator(cands, resposta * 2, "dobro", 3);
        if (resposta >= 10 && resposta < 100) { const inv = Number(String(resposta).split("").reverse().join("")); adicionarDistrator(cands, inv, "inv", 2); }
        fatores.forEach(t => { for (let n = 1; n <= 10; n++) { const p = t * n; if (Math.abs(p - resposta) <= 18) adicionarDistrator(cands, p, "prod", 2); } });
        if (resposta === 1) [2, 10, 11].forEach(v => adicionarDistrator(cands, v, "um", 1));
        const filtrados = cands.filter(c => c.valor !== resposta);
        const menores = filtrados.filter(c => c.valor < resposta).sort((a, b) => a.prioridade - b.prioridade || Math.abs(a.valor - resposta) - Math.abs(b.valor - resposta));
        const maiores = filtrados.filter(c => c.valor > resposta).sort((a, b) => a.prioridade - b.prioridade || Math.abs(a.valor - resposta) - Math.abs(b.valor - resposta));
        const alvos = [{ menores: 0, maiores: 3 }, { menores: 1, maiores: 2 }, { menores: 2, maiores: 1 }, { menores: 3, maiores: 0 }];
        const alvo = alvos[Math.floor(Math.random() * alvos.length)];
        const valores = [resposta];
        const jaTem = (v) => valores.includes(v);
        const puxar = (lista, qtd) => {
            let n = 0;
            for (const c of lista) { if (n >= qtd || valores.length >= total) break; if (!jaTem(c.valor)) { valores.push(c.valor); n++; } }
        };
        puxar(menores, alvo.menores); puxar(maiores, alvo.maiores);
        if (valores.length < total) puxar(maiores, total - valores.length);
        if (valores.length < total) puxar(menores, total - valores.length);
        while (valores.length < total) {
            const r = sortearItem([-15,-12,-9,-6,-4,-2,2,4,6,9,12,15]);
            const v = Math.max(1, Math.min(100, resposta + r));
            if (v !== resposta && !jaTem(v)) valores.push(v);
        }
        return valores.sort((a, b) => a - b);
    }
    function calcularPontosResposta(t) {
        const base = 300;
        let bv = Math.max(0, Math.round((10 - t) * 60));
        const bs = Math.min(120, (sequenciaAtual + 1) * 10);
        if (t < 0.45) bv = Math.round(bv * 0.25);
        else if (t < 0.75) bv = Math.round(bv * 0.6);
        return base + bv + bs;
    }
    function dicaMultiplicacao(fA, fB) {
        if (fA === 1) return `Todo número vezes 1 é ele mesmo: ${fB}.`;
        if (fB === 1) return `Todo número vezes 1 é ele mesmo: ${fA}.`;
        if (fB === 10) return `${fA} vezes 10 é ${fA} com um zero no final.`;
        if (fA === 10) return `${fB} vezes 10 é ${fB} com um zero no final.`;
        return `${fA} x ${fB} é somar ${fA}, ${fB} vezes.`;
    }
    // ▲▲▲ FIM [14.03]

// ▼▼▼ [14.04] Navegação e registro ─────────────────────────────────
    const TELAS_COM_NAV_GLOBAL = new Set([
        "tela-inicial", "tela-mais", "tela-ranking",
        "tela-desempenho", "tela-album", "tela-hall-fama", "tela-hall-livre",
        "tela-perfil", "tela-meu-progresso"
    ]);
    const MAPA_NAV_ATIVA = {
        "tela-hall-fama":    "hall",
        "tela-hall-livre":   "hall",
        "tela-ranking":      "ranking",
        "tela-desempenho":   "desempenho",
        "tela-album":        "album",
        "tela-mais":         "mais",
        "tela-meu-progresso":"desempenho"
    };

    function atualizarNavGlobal(idTela) {
        const nav = document.getElementById("bottom-nav-global");
        if (!nav) return;
        const visivel = TELAS_COM_NAV_GLOBAL.has(idTela);
        nav.classList.toggle("hidden", !visivel);
        if (!visivel) return;
        const alvo = MAPA_NAV_ATIVA[idTela] || null;
        nav.querySelectorAll(".bottom-nav-btn").forEach(b => {
            b.classList.toggle("ativo", b.dataset.tela === alvo);
        });
    }

   function mostrarTela(id) {
        // ⚠️ A lista completa de TODAS as telas que devem ser escondidas
        const telas = [
            "tela-inicial", "tela-single", "tela-jogo", "tela-resultado", 
            "tela-ranking", "tela-perfil", "tela-desempenho", "tela-painel", 
            "tela-preparacao", "tela-album", "tela-mais", "tela-hall-fama", 
           "tela-meu-progresso", "tela-aprender", "tela-corrida", 
            "tela-maratona", "tela-ranking-maratona", "tela-hall-maratona",
            "tela-hall-olimpiadas", "tela-quadro-medalhas", "tela-hall-livre",
            "tela-classificatoria"
        ];
        
        telas.forEach(t => { document.getElementById(t)?.classList.add("hidden"); });
        document.getElementById(id)?.classList.remove("hidden");

        if (id === "tela-single") {
            const nomeSalvo = obterNomeSalvoAluno();
            const turmaSalva = obterTurmaSalvaAluno();
            const inputNome = document.getElementById("nome-aluno");
            const selectTurma = document.getElementById("turma-aluno");
            if (nomeSalvo && inputNome) inputNome.value = nomeSalvo;
            if (turmaSalva && selectTurma) selectTurma.value = turmaSalva;
            if (typeof ajustarTelaSingleParaEvento === "function") ajustarTelaSingleParaEvento();
        }

        if (id !== "tela-ranking" && id !== "tela-desempenho") {
            window._telaRetornoClassificatoria = null;
        }
        const veioDaClassif = window._telaRetornoClassificatoria === "tela-classificatoria";
        const btnVR = document.getElementById("btn-voltar-ranking");
        if (btnVR) btnVR.textContent = veioDaClassif ? "⬅️ Voltar para Classificatória" : "🏠 Voltar";
        const btnVD = document.getElementById("btn-voltar-desempenho");
        if (btnVD) btnVD.textContent = veioDaClassif ? "⬅️ Voltar para Classificatória" : "🏠 Voltar ao início";

        atualizarNavGlobal(id);

        try { atualizarFABCoach(id); } catch(e) { console.warn("[FAB Coach] Falha:", e); }

        if (id === "tela-inicial") {
            renderizarMetaPessoal();
            atualizarBadgeAluno();
            atualizarTelaInicialComEtapa();
            preencherHomeEsports();
            renderizarMapaHome();
            injetarBotaoMaratonaNaHome(); 
        }
        if (id === "tela-ranking") {
            atualizarDisplayUltimaSincronizacao();
            aplicarTurmaSalvaNoFiltro();
            atualizarBotaoMinhaTurma();
            resetarRankingParaEstadoLimpo();
        }
        if (id === "tela-painel") {
            mudarAbaPainel('gestao');
            renderizarPainelEtapa();
            renderizarPainelVersao();
            renderizarPainelModoEvento();
            renderizarPainelVotacao();
            renderizarPainelConfig();
            renderizarDestaquesPainel();
            carregarMensagensPainel();
            renderizarSugestoesIntervencao();
            renderizarPainelEvento();
            renderizarPainelOtimizacao();
            renderizarPainelMaratona();
        }
        if (id === "tela-mais") {
            atualizarVisibilidadeMenuMais();
        }
        if (id !== "tela-resultado") {
            document.getElementById("btn-treinar-novamente")?.classList.add("hidden");
            document.getElementById("btn-compartilhar")?.classList.add("hidden");
            document.getElementById("btn-jogar-novamente")?.classList.add("hidden");
            document.getElementById("btn-trocar-modalidade")?.classList.add("hidden");
        }
    }

    async function verificarConsentimentoSalvo(nome, turma) {
        try {
            const snap = await database.ref(`vinculos/${chaveVinculo(nome, turma)}/consentimentoLGPD`).once("value");
            return snap.exists() && snap.val().aceito === true;
        } catch(e) {
            console.warn("[LGPD] Falha ao verificar consentimento:", e);
            return false;
        }
    }

  async function registrarAluno(treino) {
        const naTelaCadastro = !document.getElementById("tela-single").classList.contains("hidden");
        
        let nomeBruto, turma, aceite;

        if (naTelaCadastro) {
            nomeBruto = document.getElementById("nome-aluno").value;
            turma = document.getElementById("turma-aluno").value;
            aceite = document.getElementById("aceite-lgpd")?.checked;
            if (!aceite) {
                notificar("Para participar, você precisa aceitar os Termos de Uso e Privacidade.", "aviso", 5000);
                return;
            }
        } else {
            nomeBruto = obterNomeSalvoAluno();
            turma = obterTurmaSalvaAluno();
            if (!nomeBruto || !turma) {
                mostrarTela("tela-single");
                return;
            }
            const temConsentimento = await verificarConsentimentoSalvo(nomeBruto, turma);
            if (!temConsentimento) {
                document.getElementById("modal-consentimento-retroativo").classList.remove("hidden");
                return;
            }
        }

        const v = validarNomeCompleto(nomeBruto);
        if (!v.ok) { notificar(v.motivo, "aviso", 5000); if(naTelaCadastro) document.getElementById("nome-aluno").focus(); return; }
        const nome = v.normalizado;
        if (naTelaCadastro) document.getElementById("nome-aluno").value = nome;
        if (!turma) { notificar("Selecione a turma.", "aviso"); return; }

        if (naTelaCadastro) {
            const r = await verificarVinculo(nome, turma);
            if (!r.permitido) {
                notificar(r.mensagem, "aviso", 8000);
                const querAjuda = confirm(`${r.mensagem}\n\nQuer mandar uma mensagem para o professor agora?`);
                if (querAjuda) { msgEstado.bloqueadoInfo = r; abrirFalarComProfessor(); }
                return;
            }

            alunoAtual = nome;
            turmaAtual = turma;
            salvarTurmaENomeAluno(turma, nome);
            iniciarListenerMsgAluno();

            try {
                const snapC = await database.ref(`vinculos/${chaveVinculo(nome, turma)}/consentimentoLGPD`).once("value");
                if (!snapC.exists()) {
                    await database.ref(`vinculos/${chaveVinculo(nome, turma)}/consentimentoLGPD`).set({
                        aceito: true, data: Date.now(), versao: "1.0"
                    });
                }
            } catch(e) { console.warn("Falha ao salvar consentimento:", e); }

            if (r.status === "novo") notificar(`Cadastro salvo! Este celular foi vinculado ao nome "${nome}".`, "sucesso", 5500);
            else if (r.status === "revinculado") notificar(`Que bom ter você de volta! Este aparelho foi liberado automaticamente.`, "info", 6500);
            else notificar(`Cadastro confirmado! Bom jogo, ${nome.split(" ")[0]}!`, "sucesso", 4000);

            if (window._redirecionarParaMaratona) {
                window._redirecionarParaMaratona = false;
                if (typeof atualizarTelaInicialComEtapa === "function") {
                    atualizarTelaInicialComEtapa().catch(() => {});
                }
                if (typeof abrirMaratona === "function") {
                    await abrirMaratona();
                    return;
                }
            }

            if (typeof atualizarTelaInicialComEtapa === "function") {
                try { await atualizarTelaInicialComEtapa(); } catch (e) {}
            } else if (typeof preencherHomeEsports === "function") {
                try { await preencherHomeEsports(); } catch (e) {}
            }

            mostrarTela("tela-inicial");
            return;
        }

        const selectMod = document.getElementById("modalidade-tabuada");
        const modalidadeSelecionada = selectMod ? selectMod.value : "0-10";

        if (!treino) {
            const fase = await resolverFaseAtual();
            if (!etapaPermiteClassificatoria(fase.tipo)) {
                notificar("A Etapa Classificatória não está disponível no momento. Use o Modo Treino Livre.", "aviso", 6000);
                return;
            }
            if (typeof modalidadePermitidaParaOficial === "function" && !modalidadePermitidaParaOficial(modalidadeSelecionada)) {
                const modUnica = (typeof modalidadeClassificatoriaUnicaAtiva === "function")
                    ? modalidadeClassificatoriaUnicaAtiva() : null;
                const nomeMod = modUnica && MODALIDADES[modUnica] ? MODALIDADES[modUnica].nome : "outra modalidade";
                notificar(`🎯 A etapa oficial está focada em ${nomeMod}. Selecione essa modalidade para jogar, ou use o Modo Treino para praticar aqui.`, "aviso", 7000);
                return;
            }
        }

        alunoAtual = nome; turmaAtual = turma;
        modalidadeAtual = modalidadeSelecionada;
        modoTreino = treino;
        treinoAnonimo = false;
        salvarTurmaENomeAluno(turma, nome);
        treinoFocoOperacoes = null;
        treinoListaInteligente = null;
        treinoFocoAbsoluto = null;
        iniciarListenerMsgAluno();

        if (!modoTreino) {
            const r = await verificarVinculo(nome, turma);
            if (!r.permitido) {
                notificar(r.mensagem, "aviso", 8000);
                const querAjuda = confirm(`${r.mensagem}\n\nQuer mandar uma mensagem para o professor agora?`);
                if (querAjuda) { msgEstado.bloqueadoInfo = r; abrirFalarComProfessor(); }
                return;
            }
            
            try {
                const snapC = await database.ref(`vinculos/${chaveVinculo(nome, turma)}/consentimentoLGPD`).once("value");
                if (!snapC.exists()) {
                    await database.ref(`vinculos/${chaveVinculo(nome, turma)}/consentimentoLGPD`).set({
                        aceito: true, data: Date.now(), versao: "1.0"
                    });
                }
            } catch(e) { console.warn("Falha ao salvar consentimento:", e); }

            if (r.status === "novo") notificar(`Dispositivo vinculado ao nome "${nome}". A partir de agora, use sempre este celular.`, "sucesso", 6000);
            else if (r.status === "revinculado") notificar(`Que bom ter você de volta! Como ficou mais de 2 dias sem acessar o app, liberamos este aparelho automaticamente.`, "info", 8000);
            
            const medias = await carregarMediasReferencia(nome, turma, modalidadeAtual);
            await carregarFocoTreino(nome, turma, modalidadeAtual);
            melhorMediaAluno = medias.melhorMediaAluno;
            mediaTurma = medias.mediaTurma;
            const div = document.getElementById("preparacao-conteudo");
            let msg = "";
            if (melhorMediaAluno) {
                if (mediaTurma && melhorMediaAluno < mediaTurma) msg = "🚀 Você já é mais rápido que a média da turma!";
                else if (mediaTurma && melhorMediaAluno > mediaTurma) msg = "💪 Você está abaixo da média — com treino vai superar!";
                else msg = "🏆 Chance de bater seu próprio recorde!";
            } else msg = "🎯 Primeira partida! Vamos criar sua melhor média!";
            
            div.innerHTML = `<div class="preparacao-grid"><div class="prep-card"><span class="prep-rotulo">👤 Participante</span><span class="prep-valor">${escaparHtml(nome)}</span></div><div class="prep-card"><span class="prep-rotulo">🏫 Turma</span><span class="prep-valor">${turma}</span></div><div class="prep-card"><span class="prep-rotulo">📚 Modalidade</span><span class="prep-valor">${MODALIDADES[modalidadeAtual].nome}</span></div><div class="prep-card"><span class="prep-rotulo">⏱️ Formato</span><span class="prep-valor">20 questões · 10s cada</span></div></div><div class="prep-bloco"><h4>📋 Como funciona?</h4><ul><li><strong>20 perguntas</strong> de multiplicação.</li><li>Até <strong>10 segundos</strong> por questão.</li><li>Respostas rápidas valem <strong>mais pontos</strong>.</li><li>Apenas o seu <strong>melhor resultado</strong> entra na classificação.</li></ul></div><div class="prep-bloco"><h4>📊 Suas referências</h4><div class="prep-referencias-linha"><div><span class="prep-rotulo">Seu melhor tempo médio dos acertos</span><span class="prep-valor-pequeno">${melhorMediaAluno ? melhorMediaAluno.toFixed(2)+"s" : "---"}</span></div><div><span class="prep-rotulo">Tempo médio dos acertos da turma</span><span class="prep-valor-pequeno">${mediaTurma ? mediaTurma.toFixed(2)+"s" : "---"}</span></div></div></div>${focoTreinoTabuadas.length ? `<div class="prep-foco"><strong>🎯 Foco recomendado</strong><br>${descreverFocoTreino()}</div>` : ""}<div class="prep-motivacao" style="margin-top:14px;">${msg}</div><div style="background:#fff8e1;border:1px solid #ffe082;border-left:4px solid #ffc107;border-radius:10px;padding:12px 16px;text-align:left;font-size:13px;line-height:1.6;color:#6d4c41;margin-top:14px;">⚠️ <strong>Lembrete:</strong> o nome cadastrado é <strong>${escaparHtml(nome)}</strong>. Se você se classificar e o nome não conferir com a chamada oficial, poderá haver <strong>desclassificação</strong>. Qualquer correção, procure o professor <em>antes</em> do fim da etapa.</div>`;
            mostrarTela("tela-preparacao");
            window._pendingGame = { nome, turma, modalidade: modalidadeAtual, treino: false };
        } else {
            await carregarFocoTreino(nome, turma, modalidadeAtual);
            await iniciarTreinoInteligente();
        }
    }

    function _mostrarLoadingTreinoInteligente() {
        mostrarTela("tela-aprender");
        const ctn = document.getElementById("aprender-conteudo");
        if (!ctn) return;
        ctn.innerHTML = `
            <div style="padding:60px 24px;text-align:center;color:var(--text-muted);">
                <div style="font-size:34px;line-height:1;margin-bottom:14px;opacity:.85;" aria-hidden="true">⏳</div>
                <div style="font-size:15px;font-weight:800;color:var(--text-primary);margin-bottom:6px;">A preparar o treino…</div>
                <div style="font-size:13px;line-height:1.5;">Escolhendo as operações certas para você.</div>
            </div>
        `;
    }

    async function iniciarTreinoInteligente() {
        _mostrarLoadingTreinoInteligente();

        let lista = [];
        try {
            lista = await montarListaTreinoInteligente(alunoAtual, turmaAtual, modalidadeAtual);
        } catch(e) {
            console.warn("[Treino Inteligente] Falha ao montar lista:", e);
            mostrarTela("tela-inicial");
            notificar("Não foi possível preparar o treino agora. Tente novamente.", "erro", 5000);
            return;
        }

        const pendentes = lista.filter(i => i.peso > 1);

        treinoFocoOperacoes = null;
        treinoListaInteligente = null;
        treinoFocoAbsoluto = null;

        if (pendentes.length === 0) {
            notificar("🎉 Você já domina tudo nesta modalidade! Jogue uma partida oficial para manter o ritmo.", "info", 5000);
        } else if (pendentes.length <= 5) {
            treinoFocoAbsoluto = pendentes;
            notificar(`🎯 FOCO ABSOLUTO: ${pendentes.length} ${pendentes.length === 1 ? "operação" : "operações"} para dominar!`, "info", 5000);
        } else {
            treinoListaInteligente = pendentes;
            notificar(`🎯 Treino inteligente: ${pendentes.length} operações para reforçar!`, "info", 4000);
        }
        modoTreino = true;
        iniciarPartidaTreino();
    }

    async function iniciarFocoAbsolutoDaHome(mod) {
        const nome = obterNomeSalvoAluno();
        const turma = obterTurmaSalvaAluno();
        if (!nome || !turma) { notificar("Você precisa se identificar.", "aviso"); return; }
        let modalidade = mod;
        if (!modalidade || !MODALIDADES[modalidade]) {
            modalidade = localStorage.getItem("copa_foco_mod") || obterModalidadeMetaAtual() || "0-10";
        }
        alunoAtual = nome;
        turmaAtual = turma;
        modalidadeAtual = modalidade;
        treinoAnonimo = false;
        await carregarFocoTreino(nome, turma, modalidade);
        await iniciarTreinoInteligente();
    }

    function iniciarTreinoAnonimo() {
        treinoAnonimo = true;
        modoTreino = true;
        alunoAtual = "Visitante";
        turmaAtual = "—";
        modalidadeAtual = "0-10";
        treinoFocoOperacoes = null;
        treinoListaInteligente = null;
        treinoFocoAbsoluto = null;
        focoTreinoTabuadas = [];
        dificuldadesHistoricas = {};
        reiniciarVariaveisJogo();
        document.getElementById("cabecalho-turma").innerText = "🎯 TREINO LIVRE — VISITANTE";
        mostrarTela("tela-jogo");
        proximaPergunta();
    }
    // ▲▲▲ FIM [14.04]

    // ▼▼▼ [14.05] Início de partida ────────────────────────────────────
    function iniciarPartidaTreino() {
        modoTreino = true;
        reiniciarVariaveisJogo();
        let t = `🎯 TREINO — TURMA ${turmaAtual}`;
        if (treinoFocoAbsoluto && treinoFocoAbsoluto.length) t = `🎯 FOCO ABSOLUTO — ${treinoFocoAbsoluto.length} ${treinoFocoAbsoluto.length === 1 ? "operação" : "operações"}`;
        else if (treinoFocoOperacoes && treinoFocoOperacoes.length === 1) t = `🎯 TREINO FOCADO — ${treinoFocoOperacoes[0].fA}×${treinoFocoOperacoes[0].fB}`;
        else if (treinoFocoOperacoes && treinoFocoOperacoes.length > 1) t = `🎯 TREINO FOCADO — ${treinoFocoOperacoes.length} operações`;
        else if (treinoListaInteligente && treinoListaInteligente.length) t = `🎯 TREINO INTELIGENTE — ${treinoListaInteligente.length} operações pendentes`;
        document.getElementById("cabecalho-turma").innerText = t;
        mostrarTela("tela-jogo");
        atualizarVisibilidadeBotaoCancelar();
        proximaPergunta();
    }

    function iniciarPartidaClassificatoria() {
        if (!window._pendingGame) return;
        const { nome, turma, modalidade } = window._pendingGame;

        // ⚠️ v10.13.0 · P-B4 (Pacote 2) — Defesa em profundidade
        if (typeof modalidadePermitidaParaOficial === "function" && !modalidadePermitidaParaOficial(modalidade)) {
            const modUnica = (typeof modalidadeClassificatoriaUnicaAtiva === "function")
                ? modalidadeClassificatoriaUnicaAtiva() : null;
            const nomeMod = modUnica && MODALIDADES[modUnica] ? MODALIDADES[modUnica].nome : "outra modalidade";
            notificar(`🎯 A etapa oficial está focada em ${nomeMod}. Esta modalidade está disponível apenas para treino.`, "aviso", 6500);
            window._pendingGame = null;
            mostrarTela("tela-inicial");
            return;
        }

        alunoAtual = nome; turmaAtual = turma; modalidadeAtual = modalidade; modoTreino = false;
        treinoAnonimo = false;
        treinoFocoOperacoes = null;
        treinoListaInteligente = null;
        treinoFocoAbsoluto = null;
        salvarTurmaENomeAluno(turma, nome);
        reiniciarVariaveisJogo();
        document.getElementById("cabecalho-turma").innerText = `🏆 CLASSIFICATÓRIA — TURMA ${turmaAtual}`;
        mostrarTela("tela-jogo");
        atualizarVisibilidadeBotaoCancelar();

        // ▼ Experiência F1 — carrega recordes p/ projeção em tempo real
        // (Bloco 8 de 12). Só roda em partida oficial.
        // try/catch: se Bloco 12 ainda não estiver carregado ou der
        // erro, a partida segue normalmente.
        try {
            if (typeof carregarRecordesParaProjecao === "function") {
                carregarRecordesParaProjecao();
            }
        } catch(e) {
            console.warn("[F1] Falha ao carregar recordes para projeção:", e);
        }
        // ▲

        proximaPergunta();
    }
let historicoContasPartida = [];

    function reiniciarVariaveisJogo() {
        const _ov = document.getElementById("feedback-erro-treino");
        if (_ov) _ov.classList.add("hidden");
        aguardandoFeedbackErro = false;
        perguntaAtual = 0; pontosAcumulados = 0; acertos = 0; erros = 0; sequenciaAtual = 0; maiorSequencia = 0;
        temposCorretas = []; temposRespostas = []; desempenhoTabuadas = {};
        desempenhoOperacoes = {};
        historicoContasPartida = [];
        perguntasGeradas = []; tabuadaAtualPergunta = null;
        acertouPrimeira = false; temposRapidos = 0;
        chutesRapidos = 0;
        tentativasCancelar = 0; // ⚠️ Zera o contador anti-exploit a cada nova partida
        jogoAtivo = true; finalizando = false;
        // ▼ Experiência F1 — reset do estado da projeção (Bloco 8 de 12)
        // recordeLiderProjecao / recordePessoalProjecao são recarregados
        // por carregarRecordesParaProjecao() (Bloco 12) só em partida oficial.
        jaTocouFanfarraLider = false;
        projecaoAtual = 0;
        estadoProjecao = "cinza";
        // ▲
        if (timerInterval) clearInterval(timerInterval);
        if (timerTimeout) clearTimeout(timerTimeout);
        const b = document.getElementById("barra-progresso-perguntas"); if (b) b.innerHTML = "";
        const p = document.getElementById("cabecalho-pontos"); if (p) p.innerText = "0 pts";
    }
    // ▲▲▲ FIM [14.05]

    // ▼▼▼ [14.06] Loop de perguntas ────────────────────────────────────
    function gerarOpcoes() {
        const u = perguntasGeradas[perguntasGeradas.length - 1];
        const ops = gerarDistratoresInteligentes(u?.fA || tabuadaAtualPergunta || 1, u?.fB || 1, respostaCorreta, 4, modalidadeAtual);
        document.querySelectorAll(".btn-opcao").forEach((btn, i) => { if (i < ops.length) btn.innerText = ops[i]; btn.disabled = false; });
    }
    function proximaPergunta() {
        if (finalizando) return;
        perguntaAtual++;
        if (perguntaAtual > TOTAL_PERGUNTAS) { finalizarCircuito(); return; }
        perguntaAberta = true;
        alternarBotoes(false);
        atualizarStatus();
        const p = gerarPerguntaAdaptativa(modalidadeAtual);
        tabuadaAtualPergunta = p.fA;
        respostaCorreta = p.resposta;
        document.getElementById("pergunta").innerText = `${p.fA} x ${p.fB} = ?`;
        gerarOpcoes();
        iniciarCronometro();
    }
    function iniciarCronometro() {
        tempoInicio = performance.now();
        const pr = document.getElementById("progresso");
        if (pr) { pr.style.width = "100%"; }
        let t = 10000;
        clearInterval(timerInterval); clearTimeout(timerTimeout);
        timerInterval = setInterval(() => {
            if (finalizando) return;
            t -= 100;
            const pct = Math.max(t / 10000 * 100, 0);
            // Apenas diminui a barra. A cor agora é controlada pela projeção.
            if (pr) pr.style.width = pct + "%";
        }, 100);
        timerTimeout = setTimeout(() => { if (perguntaAberta) processarResposta(0, false, 10); }, 10000);
    }
    function exibirComboVisual(s) {
        const el = document.getElementById("rodape-sequencia"); if (!el) return;
        let m = "";
        if (s === 5) m = "🔥 Combo 5!";
        else if (s === 10) m = "⚡ Combo 10!";
        else if (s === 15) m = "💥 Combo 15!";
        else if (s === 20) m = "🏆 Combo PERFEITO!";
        else return;
        el.style.backgroundColor = "#ffc107"; el.style.color = "#000";
        el.style.borderRadius = "6px"; el.style.padding = "4px 8px";
        setTimeout(() => { el.style.backgroundColor = ""; el.style.color = ""; el.style.padding = ""; }, 500);
        mostrarToast(m);
        somCombo(s);
    }
  function verificarResposta(btn) {
        if (!perguntaAberta || finalizando) return;
        clearInterval(timerInterval); clearTimeout(timerTimeout);
        const tg = (performance.now() - tempoInicio) / 1000;
        const respDada = parseInt(btn.innerText, 10);
        const acertou = respDada === respostaCorreta && tg <= 10;
        const pontos = (!modoTreino && acertou) ? calcularPontosResposta(tg) : 0;
        processarResposta(pontos, acertou, tg, Number.isFinite(respDada) ? respDada : null);
    }
    function processarResposta(pontos, acertou, tempo, respostaDada = null) {
        if (finalizando) return;
        perguntaAberta = false;
        alternarBotoes(true);
        temposRespostas.push({ acertou, tempo });
        if (perguntaAtual === 1 && acertou) acertouPrimeira = true;
        
        // ⚠️ HALL DA FAMA: Conta acertos rápidos (até 1s)
        if (acertou && tempo <= 1.0) temposRapidos++;
        
        // ⚠️ REI DO CHUTE: Conta acertos rápidos (< 0,5s)
        if (acertou && tempo < 0.5) chutesRapidos++;

        if (acertou) somAcerto(); else somErro();
        if (!modoTreino && !acertou) {
            const d = document.getElementById("pergunta");
            if (d) { d.classList.add("erro-visual"); setTimeout(() => d.classList.remove("erro-visual"), 300); }
        } else if (!modoTreino && pontos > 0) mostrarToast(`+${pontos} pontos! 🎉`);
        const pAntes = pontosAcumulados;
        pontosAcumulados += pontos;

        const tab = tabuadaAtualPergunta;
        if (tab !== null && !isNaN(tab)) {
            if (!desempenhoTabuadas[tab]) desempenhoTabuadas[tab] = { acertos: 0, total: 0, tempoTotal: 0 };
            desempenhoTabuadas[tab].total++;
            desempenhoTabuadas[tab].tempoTotal += tempo || 10;
            if (acertou) desempenhoTabuadas[tab].acertos++;
        }

        const u = perguntasGeradas[perguntasGeradas.length - 1];
        if (u) {
            const k = `${u.fA}x${u.fB}`;
            if (!desempenhoOperacoes[k]) desempenhoOperacoes[k] = { respostas: [] };
            desempenhoOperacoes[k].respostas.push({ acertou, tempo: tempo || 0 });
            const produtoVal = Number(u.produto ?? u.resposta ?? respostaCorreta ?? (u.fA * u.fB));
            historicoContasPartida.push({
                fA: u.fA,
                fB: u.fB,
                produto: produtoVal,
                respostaDada: respostaDada !== null ? respostaDada : "⏱️",
                acertou: !!acertou,
                tempoMs: Math.max(1, Math.round((Number(tempo) || 0) * 1000))
            });
        }
        if (acertou) {
            acertos++; sequenciaAtual++; maiorSequencia = Math.max(maiorSequencia, sequenciaAtual);
            if (tempo) temposCorretas.push(tempo);
            if ([5, 10, 15, 20].includes(sequenciaAtual)) exibirComboVisual(sequenciaAtual);
        } else { erros++; sequenciaAtual = 0; }
        atualizarStatus(pAntes);

        if (modoTreino && !acertou) {
            const u2 = perguntasGeradas[perguntasGeradas.length - 1] || {};
            const fA = u2.fA || tabuadaAtualPergunta || 1;
            const fB = u2.fB || 1;
            mostrarFeedbackErroTreino(fA, fB, respostaCorreta);
            return;
        }

        setTimeout(() => { if (!finalizando) proximaPergunta(); }, 250);
    }
    // ▲▲▲ FIM [14.06]

    // ▼▼▼ [14.07] Feedback rico de erro no treino ──────────────────────
    function mostrarFeedbackErroTreino(fA, fB, resposta) {
        const overlay = document.getElementById("feedback-erro-treino");
        const corpo = document.getElementById("feedback-erro-corpo");
        if (!overlay || !corpo) return;
        const dica = gerarDicaDecomposicao(fA, fB);
        corpo.innerHTML = `
            <div class="feedback-erro-titulo">❌ Você errou!</div>
            <div class="feedback-erro-conta">${fA} × ${fB} = ?</div>
            <div class="feedback-erro-resposta">Resposta correta: <strong>${resposta}</strong></div>
            <div class="feedback-erro-dica-titulo">💡 Veja como calcular</div>
            <div class="feedback-erro-dica">${dica}</div>
        `;
        overlay.classList.remove("hidden");
        aguardandoFeedbackErro = true;
        setTimeout(() => document.getElementById("feedback-erro-btn")?.focus(), 100);
    }

    function fecharFeedbackErro() {
        const overlay = document.getElementById("feedback-erro-treino");
        if (overlay) overlay.classList.add("hidden");
        aguardandoFeedbackErro = false;
        if (!finalizando) proximaPergunta();
    }
    // ▲▲▲ FIM [14.07]

    // ▼▼▼ [14.08] Status + encerramento manual ─────────────────────────
    function atualizarStatus(pAntes) {
        const c = document.getElementById("cabecalho-turma");
        if (c) {
            if (treinoAnonimo) c.innerText = "🎯 TREINO LIVRE — VISITANTE";
            else if (treinoFocoOperacoes && treinoFocoOperacoes.length === 1) c.innerText = `🎯 TREINO FOCADO — ${treinoFocoOperacoes[0].fA}×${treinoFocoOperacoes[0].fB}`;
            else if (treinoFocoOperacoes && treinoFocoOperacoes.length > 1) c.innerText = `🎯 TREINO FOCADO — ${treinoFocoOperacoes.length} operações`;
            else if (treinoListaInteligente && treinoListaInteligente.length) c.innerText = `🎯 TREINO INTELIGENTE — ${treinoListaInteligente.length} operações`;
            else if (modoTreino) c.innerText = `🎯 TREINO — TURMA ${turmaAtual}`;
            else c.innerText = `🏆 CLASSIFICATÓRIA — TURMA ${turmaAtual}`;
        }
        const p = document.getElementById("cabecalho-pontos");
        if (p) {
            if (typeof pAntes === "number" && pAntes !== pontosAcumulados) animarNumero(p, pAntes, pontosAcumulados, 400);
            else if (!p.classList.contains("contando")) p.innerText = `${pontosAcumulados.toLocaleString('pt-BR')} pts`;
        }
        const i = document.getElementById("info-pergunta-destaque");
        if (i) i.innerText = `Pergunta ${Math.min(perguntaAtual, TOTAL_PERGUNTAS)} de ${TOTAL_PERGUNTAS}`;
        const a = document.getElementById("rodape-acertos");
        if (a) a.innerText = `✅ Acertos: ${acertos}`;
        const s = document.getElementById("rodape-sequencia");
        if (s) s.innerHTML = `🔥 Sequência: <span class="seq-destaque">${sequenciaAtual}</span>`;
        atualizarBarraProgressoPerguntas();
        // ▼ Experiência F1 — barra de projeção (Bloco 9 de 12)
        try { atualizarBarraProjecao(); }
        catch (e) { console.warn("F1 barra:", e); }
        // ▲
    }
    function atualizarBarraProgressoPerguntas() {
        const b = document.getElementById("barra-progresso-perguntas"); if (!b) return;
        if (b.children.length !== TOTAL_PERGUNTAS) {
            b.innerHTML = "";
            for (let i = 0; i < TOTAL_PERGUNTAS; i++) { const x = document.createElement("div"); x.className = "bloco-pergunta"; b.appendChild(x); }
        }
        for (let i = 0; i < TOTAL_PERGUNTAS; i++) {
            const x = b.children[i];
            x.className = "bloco-pergunta";
            if (i < temposRespostas.length) x.classList.add(temposRespostas[i].acertou ? "respondida" : "errada");
            else if (i === temposRespostas.length && perguntaAberta) x.classList.add("atual");
        }
    }
    function alternarBotoes(d) { document.querySelectorAll(".btn-opcao").forEach(b => b.disabled = d); }

    // ⚙️ [13] — NOVO: decide se o botão "✕ Encerrar tentativa" pode aparecer.
    async function podeCancelarPartidaAtual() {
        if (treinoAnonimo) return true;
        if (modoTreino) return true;
        try {
            const partidas = await obterHistoricoAluno(alunoAtual, turmaAtual, modalidadeAtual);
            return (partidas || []).some(ehPartidaCompleta);
        } catch(e) {
            console.warn("Falha ao verificar permissão de cancelamento:", e);
            return false;
        }
    }

    async function atualizarVisibilidadeBotaoCancelar() {
        const btn = document.getElementById("btn-encerrar-tentativa");
        if (!btn) return;
        const pode = await podeCancelarPartidaAtual();
        btn.classList.toggle("hidden", !pode);
    }

    // ⚠️ ANTI-EXPLOIT: Ação na surdina após 5 tentativas
    function forcarFinalizacao() {
        if (!jogoAtivo) return;

        tentativasCancelar++;

        // Se já tentou 5 vezes, a 6ª é a punição (encerra direto sem perguntar)
        if (tentativasCancelar > 5) {
            clearInterval(timerInterval); 
            clearTimeout(timerTimeout); 
            notificar("Sua tentativa foi encerrada.", "aviso", 3000);
            finalizarCircuito();
            return;
        }

        if (confirm(
            "Encerrar agora?\n\n" +
            "✅ Completando as 20 perguntas, a partida vale para medalhas, Hall da Fama e Álbum.\n\n" +
            "⚠️ Encerrando antes, ela conta só no seu histórico, mapa e média."
        )) {
            clearInterval(timerInterval); clearTimeout(timerTimeout); finalizarCircuito();
        }
    }
    // ▲▲▲ FIM [14.08]

    // ▼▼▼ [14.09] Finalização + Splash de Posição ──────────────────────
    
    // --- Funções do Splash ---
    function mostrarSplashPosicao() {
        const modal = document.getElementById("modal-revelacao-posicao");
        if (!modal) return;
        const card = modal.querySelector('.posicao-card');
        
        modal.classList.remove("hidden");
        modal.style.display = "flex";
        void modal.offsetWidth;
        modal.style.opacity = "1";
        if (card) card.style.transform = "translateY(0) scale(1)";
        
        const loader = document.getElementById("posicao-loader");
        const titulo = document.getElementById("posicao-titulo");
        const conteudo = document.getElementById("posicao-conteudo");
        const btn = document.getElementById("btn-ver-resultado");
        
        if (loader) loader.style.display = "block";
        if (titulo) {
            titulo.textContent = "Calculando sua posição...";
            titulo.style.color = "#fff";
        }
        if (conteudo) conteudo.style.display = "none";
        if (btn) btn.style.display = "none";
    }

    function atualizarSplashPosicao(posicao) {
        const loader = document.getElementById("posicao-loader");
        const titulo = document.getElementById("posicao-titulo");
        const conteudo = document.getElementById("posicao-conteudo");
        const numero = document.getElementById("posicao-numero");
        const btn = document.getElementById("btn-ver-resultado");

        if (loader) loader.style.display = "none";
        if (titulo) {
            titulo.textContent = "Sua posição na turma!";
            titulo.style.color = "var(--neon-gold)";
        }
        
        if (conteudo) conteudo.style.display = "block";
        if (numero) {
            numero.textContent = `${posicao}º`;
            if (posicao <= 4) {
                numero.style.color = "#6ee7b7";
                if (typeof dispararConfetes === 'function') dispararConfetes();
                try { somNovoRecorde(); } catch(e) {}
            } else if (posicao <= 6) {
                numero.style.color = "var(--neon-cyan)";
                try { somAcerto(); } catch(e) {}
            } else {
                numero.style.color = "#cbd5e1";
                try { somConclusao(); } catch(e) {}
            }
        }

        if (btn) btn.style.display = "block";
    }

    function fecharRevelacaoPosicao() {
        const modal = document.getElementById("modal-revelacao-posicao");
        if (!modal) return;
        modal.style.opacity = "0";
        const card = modal.querySelector('.posicao-card');
        if (card) card.style.transform = "translateY(20px) scale(0.95)";
        setTimeout(() => { 
            modal.classList.add("hidden"); 
            modal.style.display = "none";
            
            // ▼ Experiência F1 — fanfarra do líder (Bloco 10)
            // Só dispara depois que o splash de posição fechou, para o
            // usuário VER o card roxo ao ouvir a fanfarra.
            setTimeout(() => {
                if (jaTocouFanfarraLider) return;
                const cardLider = document.querySelector(".card-lider");
                if (cardLider && !cardLider.classList.contains("hidden")) {
                    jaTocouFanfarraLider = true;
                    try { somVitoriaLider(); } catch(e) { console.warn("F1 fanfarra:", e); }
                    try { dispararConfetesLider(); } catch(e) { console.warn("F1 confetes:", e); }
                }
            }, 100);
            // ▲
        }, 300);
    }

    // --- Finalização da Partida ---
    async function finalizarCircuito() {
        if (finalizando) return;
        finalizando = true; jogoAtivo = false;
        
        // F1 (Bloco 10) — reset defensivo: Bloco 8 reseta no início da partida;
        // este guard garante comportamento per-partida mesmo se Bloco 8
        // ainda não foi aplicado.
        if (!modoTreino && !treinoAnonimo) jaTocouFanfarraLider = false;
        
       _homeMapaCache = null;
        document.getElementById("classif-recordes-ops-banner")?.remove();
        const _elRitmo = document.getElementById("classif-ritmo-card-container"); if (_elRitmo) _elRitmo.innerHTML = "";
        const _elTop5  = document.getElementById("classif-top5-turma-container"); if (_elTop5) _elTop5.innerHTML = "";
        const _elRev   = document.getElementById("classif-revisao-container"); if (_elRev) _elRev.innerHTML = "";
        const _elEmoji = document.getElementById("classif-resultado-emoji"); if (_elEmoji) _elEmoji.textContent = "🏆";

        const _ov = document.getElementById("feedback-erro-treino");
        if (_ov) _ov.classList.add("hidden");
        aguardandoFeedbackErro = false;
        clearInterval(timerInterval); clearTimeout(timerTimeout);
        const tempoMedio = temposCorretas.length ? temposCorretas.reduce((a, b) => a + b, 0) / temposCorretas.length : 10;

        if (treinoAnonimo) {
            if (_elEmoji) _elEmoji.textContent = "🎯";
            document.getElementById("resultado-titulo").innerHTML = "Treino Livre concluído!";
            document.getElementById("feedback-pontos").innerHTML = `Você acertou <strong>${acertos}/20</strong> · Média dos acertos: <strong>${tempoMedio.toFixed(2)}s</strong>.`;
            document.getElementById("cards-comparacao-resultado").innerHTML = "";
            document.getElementById("card-classificacao-container").innerHTML = "";
            document.getElementById("resumo-turma").innerText = "—";
            document.getElementById("resumo-modalidade").innerHTML = MODALIDADES[modalidadeAtual]?.nome || modalidadeAtual;
            document.getElementById("resumo-acertos").innerText = `${acertos}/20`;
            document.getElementById("resumo-erros").innerText = erros;
            document.getElementById("resumo-tempo").innerText = `${tempoMedio.toFixed(2)}s`;
            document.getElementById("resumo-sequencia").innerText = maiorSequencia;
            document.getElementById("resumo-melhor-media").innerText = "--";
            document.getElementById("resumo-media-turma").innerText = "--";
            document.getElementById("resumo-status").innerHTML = `<span class="tag tag-participante">Treino Livre</span>`;
            document.getElementById("feedback-ranking-container").innerHTML = `<div class="feedback-ranking"><strong>💡 Treino Livre</strong><br>Nenhuma informação foi salva. Quando quiser competir, faça seu cadastro ou jogue na sua conta!</div>`;
            document.getElementById("mapa-tabuadas-container").innerHTML = "";
            document.getElementById("ranking-turmas-resultado-container").innerHTML = "";
            document.getElementById("btn-treinar-novamente")?.classList.add("hidden");
            document.getElementById("btn-compartilhar")?.classList.add("hidden");
            if (typeof _renderizarDiagnosticoClassificatoria === "function") {
                _renderizarDiagnosticoClassificatoria({
                    nome: "Visitante",
                    turma: "—",
                    modalidade: modalidadeAtual,
                    pontos: 0,
                    acertos,
                    erros,
                    tempoMedio,
                    isTreino: true,
                    historicoContas: Array.isArray(historicoContasPartida) ? historicoContasPartida.slice() : []
                }, null);
            }
            somConclusao();
            treinoAnonimo = false; modoTreino = false; treinoListaInteligente = null; treinoFocoAbsoluto = null;
            mostrarTela("tela-resultado");
            return;
        }

        const respondidas = acertos + erros;
        const partidaCompleta = respondidas >= TOTAL_PERGUNTAS;

        const resultado = {
            nome: alunoAtual, turma: turmaAtual, modalidade: modalidadeAtual,
            pontos: pontosAcumulados, acertos, erros, tempoMedio, maiorSequencia,
            desempenhoTabuadas, desempenhoOperacoes,
            data: new Date().toISOString(), idPartida: criarChavePartida({ nome: alunoAtual }),
            temposRapidos, chutesRapidos, acertouPrimeira,
            completa: partidaCompleta,
            treinoFocado: treinoFocoOperacoes ? treinoFocoOperacoes.map(o => ({ fA: o.fA, fB: o.fB })) : null,
            treinoInteligente: treinoListaInteligente ? treinoListaInteligente.length : 0
        };

if (modoTreino) {
            const ehOlimp = (typeof ehEscopoMapaOlimpiadas === "function") && ehEscopoMapaOlimpiadas();
            const opcoesMapa = { evento: ehOlimp ? "olimpiadas" : "classificatoria" };

            if (ehOlimp && typeof exibirResultadoTreinoCalmoOlimpico === "function") {
                const histContas = Array.isArray(historicoContasPartida) ? historicoContasPartida.slice() : [];
                const totalResp = acertos + erros;
                const somaTempoMs = histContas.reduce((s, c) => s + (c.tempoMs || 0), 0);
                const corretasContas = histContas.filter(c => c.acertou);
                const somaCorretasMs = corretasContas.reduce((s, c) => s + (c.tempoMs || 0), 0);
                const tempoMedioAcertosMs = corretasContas.length > 0
                    ? Math.round(somaCorretasMs / corretasContas.length)
                    : (acertos > 0 && Number(tempoMedio) > 0 ? Math.round(Number(tempoMedio) * 1000) : 0);
                const errosDetalhes = histContas
                    .filter(c => !c.acertou)
                    .map(c => ({ fA: c.fA, fB: c.fB, produto: c.produto, respostaDada: c.respostaDada }));
                const labelSub = treinoFocoAbsoluto && treinoFocoAbsoluto.length
                    ? `Foco absoluto (${treinoFocoAbsoluto.length})`
                    : (treinoFocoOperacoes && treinoFocoOperacoes.length
                        ? `Treino focado (${treinoFocoOperacoes.length})`
                        : "Treino Calmo (Com Pistas)");

                exibirResultadoTreinoCalmoOlimpico({
                    nome: alunoAtual,
                    turma: turmaAtual,
                    modalidade: modalidadeAtual,
                    acertos,
                    erros,
                    totalRespondidas: totalResp,
                    tempoMedioMs: tempoMedioAcertosMs,
                    tempoTotalMs: somaTempoMs,
                    historicoContas: histContas,
                    errosDetalhes,
                    subtituloTipo: labelSub,
                    data: new Date().toISOString()
                });

                (async () => {
                    try {
                        await incrementarMapaAluno(alunoAtual, turmaAtual, modalidadeAtual, resultado.desempenhoOperacoes, opcoesMapa);
                        mapaFonteUltima = resultado.desempenhoOperacoes;
                        mapaFonteAgregada = await obterDesempenhoOperacoesGlobal(alunoAtual, turmaAtual, opcoesMapa);
                        if (!Object.keys(mapaFonteAgregada).length) mapaFonteAgregada = mapaFonteUltima;
                        promocoesRecentes = await verificarPromocoes(alunoAtual, turmaAtual, modalidadeAtual, mapaFonteAgregada, opcoesMapa);
                        if (promocoesRecentes.length > 0 && typeof _exibirPromocoesNoResultadoOlimpico === "function") {
                            _exibirPromocoesNoResultadoOlimpico(promocoesRecentes);
                            dispararConfetes();
                            setTimeout(() => { promocoesRecentes = []; }, 6000);
                        }
                    } catch(e) { console.warn("Falha no processamento do treino olímpico:", e); }
                })();

                treinoFocoOperacoes = null; treinoListaInteligente = null; treinoFocoAbsoluto = null;
                return;
            }


let t = "Treino concluído!";
            if (treinoFocoAbsoluto && treinoFocoAbsoluto.length) t = `Foco absoluto — ${treinoFocoAbsoluto.length} ${treinoFocoAbsoluto.length === 1 ? "operação" : "operações"}`;
            else if (treinoFocoOperacoes && treinoFocoOperacoes.length === 1) t = `Treino focado — ${treinoFocoOperacoes[0].fA}×${treinoFocoOperacoes[0].fB}`;
            else if (treinoFocoOperacoes && treinoFocoOperacoes.length > 1) t = `Treino focado — ${treinoFocoOperacoes.length} operações`;
            else if (treinoListaInteligente && treinoListaInteligente.length) t = `Treino inteligente — ${treinoListaInteligente.length} operações`;
            
            const elEmojiTreino = document.getElementById("classif-resultado-emoji");
            if (elEmojiTreino) elEmojiTreino.textContent = (acertos === 20) ? "🏆" : (acertos >= 16 ? "⚡" : "🎯");
            document.getElementById("resultado-titulo").innerHTML = t;
            document.getElementById("feedback-pontos").innerHTML = `${escaparHtml(alunoAtual)}, treino salvo no seu Mapa de Tabuadas!`;
            document.getElementById("cards-comparacao-resultado").innerHTML = "";
            document.getElementById("card-classificacao-container").innerHTML = "";
            document.getElementById("ranking-turmas-resultado-container").innerHTML = "";
            document.getElementById("mapa-tabuadas-container").innerHTML = "";
            document.getElementById("resumo-acertos").innerText = `${acertos}/20`;
            document.getElementById("resumo-erros").innerText = erros;
            document.getElementById("resumo-tempo").innerText = `${tempoMedio.toFixed(2)}s`;
            document.getElementById("resumo-sequencia").innerText = maiorSequencia;
            document.getElementById("resumo-turma").innerText = turmaAtual;
            document.getElementById("resumo-modalidade").innerHTML = MODALIDADES[modalidadeAtual].nome;
            document.getElementById("resumo-melhor-media").innerText = "--";
            document.getElementById("resumo-media-turma").innerText = "--";
            document.getElementById("resumo-status").innerHTML = treinoFocoAbsoluto ? "Foco Absoluto" : (treinoFocoOperacoes ? "Treino Focado" : (treinoListaInteligente ? "Treino Inteligente" : "Modo Treino"));

            if (typeof _renderizarCardRitmoClassificatoria === "function") {
                _renderizarCardRitmoClassificatoria(tempoMedio, acertos, erros, true);
            }
            if (typeof _renderizarDiagnosticoClassificatoria === "function") {
                _renderizarDiagnosticoClassificatoria({
                    nome: alunoAtual,
                    turma: turmaAtual,
                    modalidade: modalidadeAtual,
                    pontos: 0,
                    acertos,
                    erros,
                    tempoMedio,
                    isTreino: true,
                    historicoContas: Array.isArray(historicoContasPartida) ? historicoContasPartida.slice() : []
                }, null);
            }

            mostrarTela("tela-resultado");
            somConclusao();

            (async () => {
                try {
                    await incrementarMapaAluno(alunoAtual, turmaAtual, modalidadeAtual, resultado.desempenhoOperacoes, opcoesMapa);
                    const treinoCompleto = (acertos + erros) === TOTAL_PERGUNTAS;
                    if (treinoCompleto) {
                        const chaveTreino = chaveAlbum(alunoAtual, turmaAtual);
                        await database.ref(`${CAMINHO_TREINOS_FOCADOS}/${chaveTreino}`).transaction(n => (n || 0) + 1).catch(()=>{});
                        await database.ref(`${CAMINHO_TREINOS_POR_MOD}/${chaveTreino}/${modalidadeAtual}`).transaction(n => (n || 0) + 1).catch(()=>{});
                        if (typeof albumSessaoCache !== "undefined") { albumSessaoCache = { chave: null, ts: 0, resultado: null }; }
                    }

                    mapaFonteUltima = resultado.desempenhoOperacoes;
                    mapaFonteAgregada = await obterDesempenhoOperacoesGlobal(alunoAtual, turmaAtual, opcoesMapa);
                    if (!Object.keys(mapaFonteAgregada).length) mapaFonteAgregada = mapaFonteUltima;
                    promocoesRecentes = await verificarPromocoes(alunoAtual, turmaAtual, modalidadeAtual, mapaFonteAgregada, opcoesMapa);
                    document.getElementById("mapa-tabuadas-container").innerHTML = "";
                    if (promocoesRecentes.length > 0) { mostrarBannerPromocao(promocoesRecentes); dispararConfetes(); setTimeout(() => { promocoesRecentes = []; }, 6000); }
                    document.getElementById("feedback-ranking-container").innerHTML = gerarPlanoTreinoResultado();
                    
                    verificarCertificadosPosPartida(alunoAtual, turmaAtual, modalidadeAtual);
                    const novas = await verificarAlbumPosPartida(alunoAtual, turmaAtual, true);
                    if (novas && novas.length > 0) iniciarFluxoRevelacao(novas);
                } catch(e) { console.warn("Falha no processamento do treino:", e); }
            })();
            
            treinoFocoOperacoes = null; treinoListaInteligente = null; treinoFocoAbsoluto = null;
            return;
        }

        let foraDoPrazo = false;
        const ehArenaLivreFinalizacao = (typeof modoEventoAtual !== "undefined" && modoEventoAtual === "livre");
        if (!ehArenaLivreFinalizacao) {
            try {
                const etapaAtual = await obterDadosEtapa(true);
                if (etapaAtual.fimPrevistoEm && Date.now() > etapaAtual.fimPrevistoEm) foraDoPrazo = true;
            } catch(e) { console.warn("Falha ao validar prazo da etapa:", e); }
        }

        // Chama a tela de splash
        mostrarSplashPosicao();

        let posicaoFinal = null;

        try {
            await salvarPartida(resultado);

            if (foraDoPrazo) {
                await incrementarMapaAluno(resultado.nome, resultado.turma, resultado.modalidade, resultado.desempenhoOperacoes);
                notificar("⏱️ O prazo da etapa encerrou durante sua partida. O resultado ficou no histórico, mas não conta para a classificação oficial.", "aviso", 9000);
                await preencherResultadoForaDoPrazo(resultado);
                fecharRevelacaoPosicao();
                mostrarTela("tela-resultado");
                somConclusao();
                verificarAlbumPosPartida(alunoAtual, turmaAtual, true).then(novas => {
                    if (novas && novas.length > 0) iniciarFluxoRevelacao(novas);
                });
                return;
            }

            let posicaoAntes = null;
            try {
                const ra = await obterRankingPorPontos(resultado.modalidade, resultado.turma);
                const i = ra.findIndex(x => normalizarNome(x.nome) === normalizarNome(resultado.nome) && x.turma === resultado.turma);
                posicaoAntes = i === -1 ? null : i + 1;
            } catch(e) {}

            const melhor = await salvarResultado(resultado);

            if (melhor === null) {
                await incrementarMapaAluno(resultado.nome, resultado.turma, resultado.modalidade, resultado.desempenhoOperacoes);
                await preencherResultadoParcial(resultado);
                fecharRevelacaoPosicao();
                mostrarTela("tela-resultado");
                somConclusao();
                verificarAlbumPosPartida(alunoAtual, turmaAtual, true).then(novas => {
                    if (novas && novas.length > 0) iniciarFluxoRevelacao(novas);
                });
                return;
            }

            await incrementarMapaAluno(resultado.nome, resultado.turma, resultado.modalidade, resultado.desempenhoOperacoes);
            const novo = melhor.data === resultado.data;
            if (novo && posicaoAntes !== null) somNovoRecorde(); else somConclusao();
            
            posicaoFinal = await preencherResultado(melhor, resultado, posicaoAntes);

            const precisaoOficial = respondidas > 0 ? (acertos / respondidas) : 0;
            if (partidaCompleta && precisaoOficial >= 0.80 && typeof _processarRecordesOperacoesClassificatoria === "function") {
                _processarRecordesOperacoesClassificatoria({
                    nome: resultado.nome,
                    turma: resultado.turma,
                    modalidade: resultado.modalidade,
                    data: resultado.data,
                    historicoContas: Array.isArray(historicoContasPartida) ? historicoContasPartida.slice() : []
                }).catch(err => { console.warn("[Classificatória] Falha recordes por operação:", err); });
            }
            
            // Atualiza a tela de splash com a posição
            atualizarSplashPosicao(posicaoFinal || "—");

            // ▼ Experiência F1 — Splash de bandeirada (Bloco 10)
            // Envolve a transição para a tela de resultado: mostra a
            // bandeira quadriculada + "CRUZANDO A LINHA" por 1 segundo
            // (200ms em prefers-reduced-motion). O splash de posição
            // fica por baixo (z 9000 vs 9999) e volta a aparecer
            // quando a bandeirada desaparece.
            try {
                mostrarSplashBandeirada();
                const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                // ⚠️ Duração: 1 segundo (200ms em prefers-reduced-motion)
                await new Promise(r => setTimeout(r, reduzido ? 200 : 1000));
                esconderSplashBandeirada();
            } catch(e) {
                console.warn("F1 splash bandeirada:", e);
            }
            // ▲

            mostrarTela("tela-resultado");
            
            verificarAlbumPosPartida(alunoAtual, turmaAtual, true).then(novas => {
                if (novas && novas.length > 0) iniciarFluxoRevelacao(novas);
            });

        } catch(e) {
            notificar("Erro ao salvar. Tentando fallback local.", "aviso", 5000);
            try {
                await salvarPartida(resultado);
                const melhor = await salvarResultado(resultado);
                await incrementarMapaAluno(resultado.nome, resultado.turma, resultado.modalidade, resultado.desempenhoOperacoes);
                if (melhor === null) await preencherResultadoParcial(resultado);
                else await preencherResultado(melhor, resultado, null);
            } catch(e2) {
                await preencherResultado(resultado, resultado, null);
            }
            fecharRevelacaoPosicao();
            mostrarTela("tela-resultado");
            somConclusao();
            verificarAlbumPosPartida(alunoAtual, turmaAtual, true).then(novas => {
                if (novas && novas.length > 0) iniciarFluxoRevelacao(novas);
            });
        }
    }

    async function _processarRecordesOperacoesClassificatoria(dados) {
        if (!dados || !dados.nome || !dados.turma || !Array.isArray(dados.historicoContas) || !dados.historicoContas.length) return [];
        if (typeof database === "undefined" || !database) return [];

        const melhores = {};
        dados.historicoContas.forEach(c => {
            if (!c || !c.acertou || !c.fA || !c.fB) return;
            const tempoMs = Math.round(Number(c.tempoMs) || 0);
            if (tempoMs < 300) return;
            const fA = Number(c.fA);
            const fB = Number(c.fB);
            if (fA < 1 || fA > 10 || fB < 1 || fB > 10) return;
            const opKey = `${fA}x${fB}`;
            if (!melhores[opKey] || tempoMs < melhores[opKey].tempoMs) {
                melhores[opKey] = {
                    op: opKey,
                    fA,
                    fB,
                    tempoMs,
                    nome: dados.nome,
                    turma: dados.turma,
                    modalidade: dados.modalidade || "0-10",
                    data: dados.data || new Date().toISOString()
                };
            }
        });

        const chaves = Object.keys(melhores);
        if (!chaves.length) return [];

        const caminho = (typeof CAMINHO_CLASSIFICATORIA_RECORDES_OPS !== "undefined")
            ? CAMINHO_CLASSIFICATORIA_RECORDES_OPS
            : "copaV2/recordes_operacoes";
        const refBase = database.ref(caminho);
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

        if (!batidos.length) return [];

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
                        normalizarNome(atual.nome) === normalizarNome(cand.nome) &&
                        String(atual.turma || "") === String(cand.turma || "");
                    conquistados.push({
                        ...cand,
                        anteriorNome: atual?.nome || null,
                        anteriorTempoMs: atual?.tempoMs || null,
                        mesmoDono: !!mesmoDono
                    });
                }
            } catch(e) {
                console.warn(`[Classificatória] Falha na transação de ${opKey}:`, e);
            }
        }));

        if (conquistados.length > 0) {
            if (typeof hallFamaCache !== "undefined") hallFamaCache = null;
            _exibirBannerRecordesOperacoesClassificatoria(conquistados, mapaAtual, dados.nome, dados.turma);
        }

        return conquistados;
    }

    function _exibirBannerRecordesOperacoesClassificatoria(conquistados, mapaAtual, nomeAluno, turmaAluno) {
        if (!Array.isArray(conquistados) || !conquistados.length) return;
        const anchor = document.getElementById("card-classificacao-container") || document.getElementById("cards-comparacao-resultado");
        if (!anchor || !anchor.parentNode) return;

        document.getElementById("classif-recordes-ops-banner")?.remove();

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
            let detalheAnt = "primeiro recorde da Copa!";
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
            ? `<div style="font-size:11.5px; color:#fde68a; margin-top:4px;">…e mais ${conquistados.length - 5} recorde(s) batido(s) nesta partida!</div>`
            : "";

        const banner = document.createElement("div");
        banner.id = "classif-recordes-ops-banner";
        banner.style.cssText = "margin:12px 0; padding:14px; border-radius:12px; border:1px solid rgba(251,191,36,0.55); background:linear-gradient(135deg, rgba(245,158,11,0.16), rgba(168,85,247,0.14)); text-align:left;";
        banner.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                <span style="font-size:13.5px; font-weight:900; color:#fde047;">👑 ${conquistados.length === 1 ? "Novo Recorde no Mapa de Velocidade da Copa!" : `${conquistados.length} Novos Recordes no Mapa de Velocidade da Copa!`}</span>
                <span style="font-size:11.5px; font-weight:900; color:#e9d5ff; background:rgba(168,85,247,0.28); border:1px solid rgba(168,85,247,0.5); padding:3px 9px; border-radius:999px;">Você domina ${totalMeuDominio}% (${totalMeuDominio}/100)</span>
            </div>
            ${itensHtml}
            ${extraTxt}
        `;

        anchor.insertAdjacentElement("afterend", banner);
    }
    // ▲▲▲ FIM [14.09]

    // ▼▼▼ [14.10] Preenchimento do resultado ────────────────────────────
    // v10.14.0 · Experiência F1 — Bloco 11 de 12.
    // v10.14.1 · Refinamento cosmético — gerarCardsComparacao() agora
    // diferencia COMO o aluno chegou a cada card, em vez de usar
    // sempre a mesma frase fixa:
    //   🟣 .card-lider: bateu o alvo  → "SUPERAÇÃO!"
    //                   alvo === 0   → "TOPO MANTIDO!" / "PRIMEIRO DA TURMA!"
    //   🟢 .card-recorde-pessoal: pessoal===0 → "ESTREIA REGISTRADA"
    //                            pessoal > 0  → "NOVO RECORDE PESSOAL"
    //   🟠 .card-recorde-mantido → caso contrário
    // Os valores recordeProximoAlvoProjecao / recordePessoalProjecao são
    // carregados no início da partida (Blocos 8 e 12) e representam o
    // ESTADO PRÉ-PARTIDA (antes desta tentativa).
    function gerarCardsComparacao(melhor, tent) {
        const pontos  = Number(tent.pontos) || 0;
        const alvo    = Number(recordeProximoAlvoProjecao) || 0;
        const pessoal = Number(recordePessoalProjecao) || 0;

        // Card roxo: aluno bateu o alvo (quem estava à frente) OU era o líder e manteve o topo.
        const bateuAlvo = (alvo > 0 && pontos >= alvo) || (alvo === 0 && pontos > 0);

        if (bateuAlvo) {
            let label;
            if (alvo === 0) {
                if (pessoal === 0) {
                    label = "PRIMEIRO DA TURMA! · Placar aberto";
                } else {
                    label = "TOPO MANTIDO! · Você segue no 1º lugar";
                }
            } else {
                label = `SUPERAÇÃO! · Você bateu a marca de ${alvo.toLocaleString("pt-BR")} pts`;
            }
            return `<div class="cards-comparacao">
                <div class="card-podio card-lider">
                    <div class="card-icon">🟣</div>
                    <div class="card-valor">${pontos.toLocaleString("pt-BR")} pts</div>
                    <div class="card-label">${label}</div>
                </div>
            </div>`;
        }

        // Card verde: bateu o recorde pessoal, mas não alcançou o alvo.
        if (pontos > pessoal) {
            const labelPessoal = (pessoal === 0)
                ? "ESTREIA REGISTRADA · Seu primeiro resultado"
                : `NOVO RECORDE PESSOAL · ${pontos.toLocaleString("pt-BR")} pts`;

            return `<div class="cards-comparacao">
                <div class="card-podio card-recorde-pessoal">
                    <div class="card-icon">🟢</div>
                    <div class="card-valor">${pontos.toLocaleString("pt-BR")} pts</div>
                    <div class="card-label">${labelPessoal}</div>
                </div>
            </div>`;
        }

        // Card laranja: não bateu nem líder nem recorde pessoal.
        return `<div class="cards-comparacao">
            <div class="card-podio card-recorde-mantido">
                <div class="card-icon">🟠</div>
                <div class="card-valor">${pontos.toLocaleString("pt-BR")} pts</div>
                <div class="card-label">RECORDE MANTIDO · Seu recorde: ${pessoal.toLocaleString("pt-BR")} pts</div>
            </div>
        </div>`;
    }

    async function renderizarCardClassificacao(r) {
        if (!r || !r.nome || !r.turma) return "";
        const mods = Object.keys(MODALIDADES);

        // ⚠️ v10.13.0 · P-B4 (Pacote 3) — Modo Classificatória Única
        const modUnicaAtiva = (typeof modalidadeClassificatoriaUnicaAtiva === "function")
            ? modalidadeClassificatoriaUnicaAtiva()
            : null;
        const modsVisiveis = modUnicaAtiva ? [modUnicaAtiva] : mods;

        const ranks = await Promise.all(
            modsVisiveis.map(m => obterRankingPorPontos(m, r.turma).catch(() => []))
        );
        const rotulosCurtos = { "2-5": "Tabuadas 2-5", "6-9": "Tabuadas 6-9", "0-10": "Tabuadas 1-10" };
        let htmlLinhas = "";
        let estaNoTop4Alguma = false;
        for (let i = 0; i < modsVisiveis.length; i++) {
            const mod = modsVisiveis[i];
            const rankingMod = ranks[i] || [];
            const idxMod = rankingMod.findIndex(x => normalizarNome(x.nome) === normalizarNome(r.nome) && x.turma === r.turma);
            const posicao = idxMod === -1 ? null : idxMod + 1;
            const meuResult = posicao !== null ? rankingMod[idxMod] : null;
            const pontos = meuResult ? (Number(meuResult.pontos) || 0) : 0;
            let classe, icone, status;
            if (!posicao) { classe = "sem-dados"; icone = "⚪"; status = "Sem partida ainda"; }
            else if (posicao <= VAGAS_CLASSIFICACAO) { classe = "zona-top4"; icone = "🎟️"; status = "Zona de classificação"; estaNoTop4Alguma = true; }
            else if (posicao <= 6) { classe = "zona-reserva"; icone = "🔄"; status = "Zona de reserva"; }
            else { classe = "zona-disputa"; icone = "🎯"; status = "Em disputa"; }
            const posTxt = posicao ? `${posicao}º <small style="opacity:.7;font-weight:700;">de ${rankingMod.length}</small>` : "—";
            const ptsTxt = posicao ? `${pontos.toLocaleString('pt-BR')} pts` : "sem partida";
            htmlLinhas += `<div class="minhas-posicoes-linha ${classe}">
                <div class="minhas-posicoes-mod-nome">${icone} ${escaparHtml(rotulosCurtos[mod] || MODALIDADES[mod].nome)}</div>
                <div class="minhas-posicoes-mod-pos">${posTxt}</div>
                <div class="minhas-posicoes-mod-status">${status}</div>
                <div class="minhas-posicoes-mod-pts">${ptsTxt}</div>
            </div>`;
        }
        if (estaNoTop4Alguma) {
            const ck = `ceib_confetti_${normalizarNome(r.nome)}_${r.turma}`;
            if (!localStorage.getItem(ck)) { setTimeout(() => dispararConfetes(), 300); localStorage.setItem(ck, "1"); }
        }
        const avisoNome = `<div class="aviso-nome-classificado">🚨 <strong>Confira seu nome:</strong> "${escaparHtml(r.nome)}". Ele precisa estar completo e <strong>idêntico à chamada oficial</strong>. Nome abreviado ou fora do padrão pode causar <strong>desclassificação</strong>. Se houver erro, fale com o professor antes do fim da etapa.</div>`;

        // ⚠️ v10.13.0 · P-B4 (Pacote 3) — Aviso quando a flag está setada
        const avisoModUnica = modUnicaAtiva
            ? `<div style="font-size:11.5px; color:#a5f3fc; background:rgba(14,165,233,.08); border-left:3px solid var(--neon-cyan); border-radius:8px; padding:8px 12px; margin-top:10px; line-height:1.5;">
                🎯 Modo Classificatória Única ativo — a etapa oficial está focada em <strong>${escaparHtml(MODALIDADES[modUnicaAtiva].nome)}</strong>.
            </div>`
            : "";

        return `<div class="minhas-posicoes-card">
            <div class="minhas-posicoes-titulo">🏆 Minhas posições — <span class="tag-turma">Turma ${escaparHtml(r.turma)}</span></div>
            <div class="minhas-posicoes-lista">${htmlLinhas}</div>
            ${avisoModUnica}
            ${avisoNome}
            <div style="font-size:11.5px;color:var(--text-muted);margin-top:10px;text-align:center;line-height:1.5;">⚠️ Classificação provisória · Top ${VAGAS_CLASSIFICACAO} de cada modalidade avança para a Final.</div>
        </div>`;
    }

    async function renderizarRankingTurmasResultado(turmaAtual, modalidade) {
        const container = document.getElementById("ranking-turmas-resultado-container");
        if (!container) return;
        container.innerHTML = "";
        if (!turmaAtual) return;

        // ⚠️ v10.13.0 · P-B4 (Pacote 3) — Modo Classificatória Única:
        // Se a partida foi numa modalidade que não é a ativa (porque o professor
        // trocou a flag durante o jogo), esconde o comparativo de turmas.
        // Não faz sentido mostrar ranking de uma modalidade que não é mais oficial.
        const modUnicaAtiva = (typeof modalidadeClassificatoriaUnicaAtiva === "function")
            ? modalidadeClassificatoriaUnicaAtiva()
            : null;
        if (modUnicaAtiva && modalidade !== modUnicaAtiva) {
            return;
        }
        const modExibir = modUnicaAtiva || modalidade || "0-10";

        try {
            const r = await calcularMediasTop4Turmas(modExibir);
            const medias = r.ranking;
            const minha = r.minhaTurma;
            const minimo = r.minimo;

            if (!medias.length && !minha) return;

            let htmlLinhas = "";
            if (medias.length > 0) {
                const top3 = medias.slice(0, 3);
                const idxMinha = medias.findIndex(t => t.turma === turmaAtual);
                const minhaEstaNoTop3 = top3.some(t => t.turma === turmaAtual);

                top3.forEach((t, i) => {
                    const ehMinha = t.turma === turmaAtual;
                    htmlLinhas += `<div class="ranking-turmas-linha ${ehMinha ? "minha-turma" : ""}">
                        <span class="ranking-turmas-pos">${i + 1}</span>
                        <span class="ranking-turmas-nome">Turma ${escaparHtml(t.turma)}${ehMinha ? " ← Sua" : ""}</span>
                        <span class="ranking-turmas-pontos">${t.media.toLocaleString("pt-BR")}</span>
                    </div>`;
                });

                if (!minhaEstaNoTop3 && idxMinha !== -1) {
                    const t = medias[idxMinha];
                    htmlLinhas += `<div class="ranking-turmas-linha divisor-turma">· · ·</div>`;
                    htmlLinhas += `<div class="ranking-turmas-linha minha-turma">
                        <span class="ranking-turmas-pos">${idxMinha + 1}</span>
                        <span class="ranking-turmas-nome">Turma ${escaparHtml(t.turma)} ← Sua</span>
                        <span class="ranking-turmas-pontos">${t.media.toLocaleString("pt-BR")}</span>
                    </div>`;
                }
            }

            const listaHtml = medias.length > 0
                ? `<div class="ranking-turmas-lista">${htmlLinhas}</div>`
                : `<div class="ranking-turmas-vazio">Nenhuma turma com <strong>${minimo} alunos</strong> nesta modalidade ainda.</div>`;

            const avisoHtml = minha ? renderizarAvisoTurmaFora(minha, modExibir) : "";

            container.innerHTML = `<div class="ranking-turmas-resultado">
                <div class="ranking-turmas-resultado-titulo">🏫 Ranking das Turmas</div>
                ${listaHtml}
                ${avisoHtml}
                <div class="ranking-turmas-nota" style="margin-top:10px;">📊 Classificação por média dos <strong>4 melhores alunos</strong> de cada turma. Turmas com menos de <strong>${minimo} alunos</strong> ficam fora.</div>
            </div>`;
        } catch(e) {
            console.warn("Falha ao renderizar ranking das turmas no resultado:", e);
        }
    }

    async function gerarFeedbackRanking(melhor, pT, pA, rt) {
        let f = "";
        if (pA === null || pA === undefined) f = `<div class="feedback-ranking"><strong>🎉 VOCÊ ENTROU NA CLASSIFICAÇÃO!</strong><br><br>📊 Turma ${melhor.turma}: <strong>${pT}º lugar</strong>.<br><br>Continue assim! 💪</div>`;
        else if (pT < pA) f = `<div class="feedback-ranking"><strong>✅ Você SUBIU para <strong>${pT}º</strong> na turma (era ${pA}º)! 🚀</strong></div>`;
        else if (pT > pA) f = `<div class="feedback-ranking"><strong>📉 Você está em <strong>${pT}º</strong> na turma (era ${pA}º).</strong></div>`;
        else f = `<div class="feedback-ranking"><strong>📊 Você manteve o <strong>${pT}º</strong> lugar! 🎯</strong></div>`;

        // ---- Híbrido: Pontos + Tempo ----
        let gapPontosMsg = "";
        let gapTempoMsg = "";
        const pontosAtuais = Number(melhor.pontos) || 0;
        const meuTempo = Number(melhor.tempoMedio) || 0;

        if (pT > 1 && rt && rt.length > 0) {
            const alvo = rt[pT - 2]; // Pessoa imediatamente à frente no ranking
            if (alvo) {
                const pontosAlvo = Number(alvo.pontos) || 0;
                const tempoAlvo = Number(alvo.tempoMedio) || 0;
                const nomeAlvo = alvo.nome.split(' ')[0]; // Pega apenas o primeiro nome
                
                const diffPontos = pontosAlvo - pontosAtuais;
                const diffTempo = meuTempo - tempoAlvo;

                // --- Lógica de Pontos ---
                if (diffPontos > 0) {
                    gapPontosMsg = `🎯 Faltam <strong>${diffPontos.toLocaleString('pt-BR')} pts</strong> para alcançar ${escaparHtml(nomeAlvo)} (${pT - 1}º lugar).`;
                } else if (diffPontos === 0) {
                    const acertosAlvo = Number(alvo.acertos) || 0;
                    const meusAcertos = Number(melhor.acertos) || 0;

                    if (meusAcertos < acertosAlvo) {
                        gapPontosMsg = `⚔️ <strong>Empate em pontos!</strong> ${escaparHtml(nomeAlvo)} tem ${acertosAlvo} acertos (você tem ${meusAcertos}).`;
                    } else if (meusAcertos === acertosAlvo) {
                        gapPontosMsg = `⚔️ <strong>Empate em pontos e acertos!</strong> O desempate é pelo tempo.`;
                    }
                }

                // --- Lógica de Tempo ---
                if (diffTempo > 0) {
                    gapTempoMsg = `⏱️ Faltam <strong>${diffTempo.toFixed(2)}s</strong> para igualar o tempo de ${escaparHtml(nomeAlvo)} (${tempoAlvo.toFixed(2)}s).`;
                } else if (diffTempo <= 0 && diffPontos > 0) {
                    gapTempoMsg = `⚡ Seu tempo (${meuTempo.toFixed(2)}s) já é mais rápido que o dele (${tempoAlvo.toFixed(2)}s)!`;
                }
            }
        } else if (pT === 1) {
            // Caso 3: O aluno é o 1º lugar. A meta é o próprio recorde.
            const recordeAnteriorPts = typeof recordePessoalProjecao !== 'undefined' ? Number(recordePessoalProjecao) : 0;
            const recordeAnteriorTempo = typeof melhorMediaAluno !== 'undefined' && melhorMediaAluno ? Number(melhorMediaAluno) : 0;
            
            if (recordeAnteriorPts > 0 && pontosAtuais <= recordeAnteriorPts) {
                const diffP = recordeAnteriorPts - pontosAtuais + 1;
                gapPontosMsg = `👑 <strong>Você é o líder!</strong> Faltam <strong>${diffP.toLocaleString('pt-BR')} pts</strong> para bater seu recorde de ${recordeAnteriorPts.toLocaleString('pt-BR')} pts.`;
            } else {
                gapPontosMsg = `👑 <strong>Você é o líder da turma!</strong> Desafie a si mesmo na próxima.`;
            }

            if (recordeAnteriorTempo > 0 && meuTempo > 0) {
                const diffT = meuTempo - recordeAnteriorTempo;
                if (diffT > 0) {
                    gapTempoMsg = `⏱️ Faltam <strong>${diffT.toFixed(2)}s</strong> para bater seu próprio recorde de velocidade (${recordeAnteriorTempo.toFixed(2)}s).`;
                } else {
                    gapTempoMsg = `⚡ Seu tempo médio de ${meuTempo.toFixed(2)}s está voando!`;
                }
            }
        }

        // Se houver metas a serem exibidas, injeta os badges no final
        if (gapPontosMsg || gapTempoMsg) {
            const pontosStyle = "display:inline-block; margin-top:10px; margin-right:4px; margin-left:4px; font-size:13px; font-weight:700; color:#a5f3fc; background:rgba(14,165,233,0.15); padding:8px 14px; border-radius:10px; border:1px dashed rgba(14,165,233,0.4); text-align:center;";
            const tempoStyle = "display:inline-block; margin-top:10px; margin-right:4px; margin-left:4px; font-size:13px; font-weight:700; color:#fde68a; background:rgba(251,191,36,0.15); padding:8px 14px; border-radius:10px; border:1px dashed rgba(251,191,36,0.4); text-align:center;";
            
            let badgesHtml = `<div style="display:flex; flex-wrap:wrap; justify-content:center; gap:6px;">`;
            if (gapPontosMsg) badgesHtml += `<span style="${pontosStyle}">${gapPontosMsg}</span>`;
            if (gapTempoMsg) badgesHtml += `<span style="${tempoStyle}">${gapTempoMsg}</span>`;
            badgesHtml += `</div>`;

            f = f.replace('</div>', `${badgesHtml}</div>`);
        }

        document.getElementById("feedback-ranking-container").innerHTML = f;
    }

    let _classifRevisaoState = {
        dados: null,
        rankingTurma: null,
        abaAtiva: "resumo",
        ordemTecnica: "ordem",
        analise: null
    };

    function _obterMarcoRitmoClassificatoria(tempoSeg) {
        if (!tempoSeg || tempoSeg <= 0) return null;
        const ritmoStr = Number(tempoSeg).toFixed(2);
        const ritmoNum = Number(ritmoStr);
        if (ritmoNum < 1.20) {
            return {
                id: "elite", emoji: "🚀", titulo: "Ritmo de Campeão / Elite", ritmoStr, diffMeta: "0.00",
                corBorda: "#a855f7", corFundo: "rgba(168,85,247,0.14)", corTexto: "#e9d5ff",
                subtexto: `Reflexo absurdo (${ritmoStr}s/conta)! Pontuação máxima em velocidade para liderar a turma.`
            };
        }
        if (ritmoNum <= 1.49) {
            return {
                id: "ouro", emoji: "⚡", titulo: "Ritmo de Ouro", ritmoStr, diffMeta: "0.00",
                corBorda: "#fbbf24", corFundo: "rgba(251,191,36,0.12)", corTexto: "#fde047",
                subtexto: `Reflexo extraordinário (${ritmoStr}s/conta)! Próximo desafio: baixar de 1,20s para o Ritmo de Elite 🚀.`
            };
        }
        if (ritmoNum <= 2.00) {
            return {
                id: "pronto", emoji: "🥇", titulo: "Ritmo Competitivo", ritmoStr, diffMeta: "0.00",
                corBorda: "#10b981", corFundo: "rgba(16,185,129,0.12)", corTexto: "#6ee7b7",
                subtexto: `Ritmo sólido (${ritmoStr}s/conta)! Próximo desafio: baixar de 1,50s para ganhar ainda mais pontos ⚡.`
            };
        }
        const diff = (ritmoNum - 2.00).toFixed(2);
        return {
            id: "quase", emoji: "🥈", titulo: "Quase Lá", ritmoStr, diffMeta: diff,
            corBorda: "#f59e0b", corFundo: "rgba(245,158,11,0.10)", corTexto: "#fcd34d",
            subtexto: `Seu ritmo médio foi ${ritmoStr}s (faltam +${diff}s para baixar dos 2,00s). Treine os gargalos abaixo!`
        };
    }

    function _renderizarCardRitmoClassificatoria(tempoMedioSeg, acertosNum, errosNum, ehTreino) {
        const ctn = document.getElementById("classif-ritmo-card-container");
        if (!ctn) return;
        const total = (Number(acertosNum) || 0) + (Number(errosNum) || 0);
        const precisaoPct = total > 0 ? Math.round((acertosNum / total) * 100) : 0;
        const precisaoOk = total > 0 && (acertosNum / total) >= 0.80;
        const marco = _obterMarcoRitmoClassificatoria(acertosNum > 0 ? tempoMedioSeg : 0);

        if (!marco) { ctn.innerHTML = ""; return; }

        if (!precisaoOk) {
            ctn.innerHTML = `
                <div style="background:rgba(239,68,68,0.10); border:1px solid rgba(239,68,68,0.45); border-radius:12px; padding:12px 14px; display:flex; align-items:center; gap:12px; text-align:left;">
                    <span style="font-size:24px;">🎯</span>
                    <div>
                        <div style="font-size:13.5px; font-weight:900; color:#fca5a5;">Atenção à Precisão (${precisaoPct}%) · Ritmo: ${marco.ritmoStr}s/conta</div>
                        <div style="font-size:12px; color:#cbd5e1; margin-top:2px;">Para conquistar recordes no Mural de Velocidade e maximizar seus pontos, mire em pelo menos <strong>80% de acerto</strong> (16/20)!</div>
                    </div>
                </div>`;
            return;
        }

        ctn.innerHTML = `
            <div style="background:${marco.corFundo}; border:1px solid ${marco.corBorda}; border-radius:12px; padding:12px 14px; display:flex; align-items:center; gap:12px; text-align:left;">
                <span style="font-size:24px;">${marco.emoji}</span>
                <div>
                    <div style="font-size:13.5px; font-weight:900; color:${marco.corTexto};">${marco.titulo} (${marco.ritmoStr}s/conta) · ${precisaoPct}% de precisão</div>
                    <div style="font-size:12px; color:#cbd5e1; margin-top:2px;">${marco.subtexto}</div>
                </div>
            </div>`;
    }

    function _renderizarTop5TurmaClassificatoria(rt, melhor, tent) {
        const ctn = document.getElementById("classif-top5-turma-container");
        if (!ctn) return;
        if (!Array.isArray(rt) || rt.length === 0) { ctn.innerHTML = ""; return; }

        const modNome = MODALIDADES[tent.modalidade]?.nome || tent.modalidade;
        const meuNomeNorm = normalizarNome(tent.nome || "");
        const minhaTurma = String(tent.turma || "");
        const top5 = rt.slice(0, 5);
        const minhaIdx = rt.findIndex(r => normalizarNome(r.nome) === meuNomeNorm && String(r.turma) === minhaTurma);

        const gerarLinha = (r, posIdx) => {
            const pos = posIdx + 1;
            const ehVoce = normalizarNome(r.nome) === meuNomeNorm && String(r.turma) === minhaTurma;
            const posTxt = pos === 1 ? "🥇" : pos === 2 ? "🥈" : pos === 3 ? "🥉" : `${pos}º`;
            const ptsStr = Number(r.pontos || 0).toLocaleString("pt-BR");
            const tmStr = Number(r.tempoMedio) > 0 ? `${Number(r.tempoMedio).toFixed(2)}s` : "—";
            return `
                <div class="corrida-rank-linha ${ehVoce ? "voce" : ""}">
                    <span class="corrida-rank-pos">${posTxt}</span>
                    <span class="corrida-rank-nome">${escaparHtml(obterNomePublico(r.nome))}<small>${r.acertos || 0}/20 acertos${ehVoce ? " · você" : ""}</small></span>
                    <span class="corrida-rank-metric"><strong>${ptsStr}</strong> pts</span>
                    <span class="corrida-rank-metric">${tmStr}</span>
                </div>`;
        };

        let linhasHtml = top5.map((r, i) => gerarLinha(r, i)).join("");
        if (minhaIdx >= 5) {
            linhasHtml += `<div style="text-align:center; font-size:11px; color:#94a3b8; padding:2px 0;">· · ·</div>` + gerarLinha(rt[minhaIdx], minhaIdx);
        }

        ctn.innerHTML = `
            <div class="corrida-rank-card">
                <div class="corrida-rank-titulo">
                    <span>🏆 Top ${Math.min(5, rt.length)} da Turma ${escaparHtml(minhaTurma)} · ${escaparHtml(modNome)}</span>
                    <small>${rt.length} ${rt.length === 1 ? "atleta" : "atletas"}</small>
                </div>
                ${linhasHtml}
            </div>`;
    }

    function _compararPartidaAnteriorClassificatoria(dados, mediaReacaoMs) {
        if (!dados || dados.isTreino || !dados.modalidade) return null;
        const chave = `copa_classif_ult_${dados.modalidade}`;
        let anterior = null;
        try { const raw = localStorage.getItem(chave); if (raw) anterior = JSON.parse(raw); } catch(e) {}

        try {
            localStorage.setItem(chave, JSON.stringify({
                pontos: Number(dados.pontos) || 0,
                acertos: Number(dados.acertos) || 0,
                tempoMedioMs: Math.round(mediaReacaoMs),
                data: new Date().toISOString()
            }));
        } catch(e) {}

        if (!anterior || !anterior.tempoMedioMs) return null;

        const diffPts = (Number(dados.pontos) || 0) - (Number(anterior.pontos) || 0);
        const prevTm = (Number(anterior.tempoMedioMs) / 1000).toFixed(2);
        const atualTm = (mediaReacaoMs / 1000).toFixed(2);

        if (diffPts > 0) {
            return `📈 <strong>Evolução na Copa:</strong> <strong>+${diffPts.toLocaleString("pt-BR")} pts</strong> em relação à sua partida anterior (${Number(anterior.pontos).toLocaleString("pt-BR")} → ${Number(dados.pontos).toLocaleString("pt-BR")} · ritmo ${prevTm}s → ${atualTm}s)!`;
        }
        if (diffPts === 0) {
            return `🎯 <strong>Consistência:</strong> repetiu os <strong>${Number(dados.pontos).toLocaleString("pt-BR")} pts</strong> da partida anterior (ritmo ${prevTm}s → ${atualTm}s).`;
        }
        return `📊 <strong>Oscilação na Copa:</strong> ${diffPts.toLocaleString("pt-BR")} pts em relação à partida anterior (${Number(anterior.pontos).toLocaleString("pt-BR")} → ${Number(dados.pontos).toLocaleString("pt-BR")} · ritmo ${prevTm}s → ${atualTm}s).`;
    }

    function _calcularAnaliseTecnicaClassificatoria(dados, rankingTurma) {
        const hist = Array.isArray(dados?.historicoContas) ? dados.historicoContas : [];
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
            const diffLabel = naMediaExata ? "na média" : (ehAcimaMedia ? `+${diffAbsStr}s` : `-${diffAbsStr}s`);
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
                diffLabel,
                ehGargalo: ehAcimaMedia || !c.acertou
            };
        });

        const qtdAcima = itens.filter(i => i.ehAcimaMedia).length;
        const qtdAbaixo = total - qtdAcima;
        const pctAcima = Math.round((qtdAcima / total) * 100);
        const pctAbaixo = 100 - pctAcima;

        let fadiga = null;
        if (total >= 6) {
            const terco = Math.floor(total / 3);
            const b1 = itens.slice(0, terco);
            const b2 = itens.slice(terco, terco * 2);
            const b3 = itens.slice(terco * 2);
            const mediaL = arr => arr.reduce((s, i) => s + i.tempoMs, 0) / arr.length;
            const m1 = mediaL(b1), m2 = mediaL(b2), m3 = mediaL(b3);
            const varPct = m1 > 0 ? Math.round(((m3 - m1) / m1) * 100) : 0;
            let leitura = "⚖️ <strong>Ritmo constante</strong> do início ao fim!";
            if (varPct <= -8) leitura = `🔥 <strong>Aquecimento turbo:</strong> você terminou <strong>${Math.abs(varPct)}% mais rápido</strong> do que começou!`;
            else if (varPct >= 10) leitura = `😮‍💨 <strong>Queda de fôlego no final:</strong> as últimas contas ficaram <strong>${varPct}% mais lentas</strong> que o início.`;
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

        const ordenadosDesc = itens.slice().sort((a, b) => b.tempoMs - a.tempoMs);
        const maisRapida = itens.slice().sort((a, b) => a.tempoMs - b.tempoMs)[0];
        const maisLenta = ordenadosDesc[0];
        const amplitudeStr = ((maisLenta.tempoMs - maisRapida.tempoMs) / 1000).toFixed(2);

        const topGargalos = ordenadosDesc.filter(i => i.ehAcimaMedia).slice(0, 3);
        let simuladorTexto = null;
        let projecaoTurmaTxt = null;
        if (topGargalos.length > 0) {
            const economiaTotalMs = topGargalos.reduce((acc, i) => acc + (i.tempoMs - mediaReacaoMs), 0);
            if (economiaTotalMs >= 150) {
                const economiaCorretasMs = topGargalos.filter(i => i.acertou).reduce((acc, i) => acc + (i.tempoMs - mediaReacaoMs), 0);
                const ritmoNovoMs = corretasHist.length > 0
                    ? Math.max(1, mediaReacaoMs - (economiaCorretasMs / corretasHist.length))
                    : Math.max(1, mediaReacaoMs - (economiaTotalMs / total));

                let ganhoPts = 0;
                if (!dados.isTreino && typeof calcularPontosResposta === "function") {
                    const ptsMedia = calcularPontosResposta(mediaReacaoMs / 1000);
                    topGargalos.forEach(g => {
                        if (g.acertou) {
                            const ptsG = calcularPontosResposta(g.tempoMs / 1000);
                            ganhoPts += Math.max(0, ptsMedia - ptsG);
                        }
                    });
                }

                const ptsTxt = ganhoPts > 0 ? ` (rendendo cerca de <strong>+${ganhoPts.toLocaleString("pt-BR")} pts</strong>)` : "";
                simuladorTexto = `💡 <strong>Corte de gargalos:</strong> se você baixar apenas suas ${topGargalos.length} contas mais lentas até sua média (${mediaReacaoStr}s), ganha <strong>${(economiaTotalMs / 1000).toFixed(2)}s</strong> e seu ritmo dos acertos cai de <strong>${mediaReacaoStr}s</strong> para <strong>${(ritmoNovoMs / 1000).toFixed(2)}s/conta</strong>${ptsTxt}!`;

                if (!dados.isTreino && ganhoPts > 0 && Array.isArray(rankingTurma)) {
                    const ptsProj = (Number(dados.pontos) || 0) + ganhoPts;
                    const meuNorm = normalizarNome(dados.nome || "");
                    const minhaT = String(dados.turma || "");
                    const outros = rankingTurma.filter(r => !(normalizarNome(r.nome) === meuNorm && String(r.turma) === minhaT));
                    const aFrente = outros.filter(r => (Number(r.pontos) || 0) >= ptsProj);
                    const posProj = aFrente.length + 1;
                    const ultrapassados = outros.filter(r => {
                        const rp = Number(r.pontos) || 0;
                        return rp < ptsProj && rp >= (Number(dados.pontos) || 0);
                    });

                    if (posProj === 1) {
                        if (outros.length === 0) {
                            projecaoTurmaTxt = `👑 Com ~<strong>${ptsProj.toLocaleString("pt-BR")} pts</strong>, você seguiria em <strong>1º lugar 🥇</strong> na turma!`;
                        } else {
                            projecaoTurmaTxt = `🥇 <strong>Projeção na turma:</strong> com ~<strong>${ptsProj.toLocaleString("pt-BR")} pts</strong>, você assumiria o <strong>1º lugar 🥇</strong> superando <strong>${escaparHtml(outros[0].nome)}</strong>!`;
                        }
                    } else if (ultrapassados.length > 0) {
                        const prox = aFrente[aFrente.length - 1];
                        projecaoTurmaTxt = `🎯 <strong>Projeção na turma:</strong> com ~<strong>${ptsProj.toLocaleString("pt-BR")} pts</strong>, você iria para <strong>${posProj}º lugar</strong>, ultrapassando <strong>${escaparHtml(ultrapassados[0].nome)}</strong>${ultrapassados.length > 1 ? ` e mais ${ultrapassados.length - 1}` : ""} (atrás de ${escaparHtml(prox.nome)})!`;
                    } else {
                        const prox = aFrente[aFrente.length - 1];
                        const faltam = Math.max(1, (Number(prox.pontos) || 0) - ptsProj);
                        projecaoTurmaTxt = `👀 <strong>Na mira da turma:</strong> com ~<strong>${ptsProj.toLocaleString("pt-BR")} pts</strong>, ficaria em <strong>${posProj}º lugar</strong> a <strong>${faltam.toLocaleString("pt-BR")} pts</strong> de <strong>${escaparHtml(prox.nome)}</strong>!`;
                    }
                }
            }
        }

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

        const comparacaoAnterior = _compararPartidaAnteriorClassificatoria(dados, mediaReacaoMs);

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
            projecaoTurmaTxt,
            maisRapidaStr: maisRapida.tempoStr,
            maisLentaStr: maisLenta.tempoStr,
            amplitudeStr,
            gargalosDeck,
            comparacaoAnterior
        };
    }

    function _renderizarResumoClassificatoriaHtml(analise) {
        if (!analise) return "";
        const errosItens = analise.itens.filter(i => !i.acertou);
        let errosHtml = "";
        if (errosItens.length === 0) {
            errosHtml = `
                <div class="corrida-revisao-titulo">🔁 Revisão de erros</div>
                <div class="corrida-revisao-vazio">✨ Nenhum erro nesta partida!</div>`;
        } else {
            const itens = errosItens.slice(0, 12).map(e => `
                <div class="corrida-revisao-item">
                    <span class="corrida-revisao-op">${e.fA} × ${e.fB}</span>
                    <span class="corrida-revisao-sua">${e.respostaDada}</span>
                    <span class="corrida-revisao-certa">${e.produto}</span>
                </div>`).join("");
            errosHtml = `
                <div class="corrida-revisao-titulo">🔁 Revisão de erros <small style="font-weight:700;color:var(--text-muted);text-transform:none;font-size:10.5px;letter-spacing:0;">sua resposta · resposta certa</small></div>
                <div class="corrida-revisao-lista">${itens}</div>`;
        }

        const validas = analise.itens.filter(i => i.acertou);
        const topRapidas = validas.slice().sort((a, b) => a.tempoMs - b.tempoMs).slice(0, 3);
        let rapidasHtml = "";
        if (topRapidas.length > 0) {
            const itensRapidas = topRapidas.map(c => {
                const iconeVel = c.tempoMs < 1200 ? "🚀" : "⚡";
                return `
                    <div class="corrida-revisao-item" style="border-left: 3px solid #10b981;">
                        <span class="corrida-revisao-op">${c.fA} × ${c.fB} = ${c.produto}</span>
                        <span class="corrida-revisao-sua" style="color:#6ee7b7; font-weight:800;">${iconeVel} ${c.tempoStr}s</span>
                        <span class="corrida-revisao-certa" style="color:#6ee7b7; font-size:11px;">✅ Ganhou pontos</span>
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

        const topLentas = analise.itens.slice().sort((a, b) => b.tempoMs - a.tempoMs).slice(0, 3);
        const itensLentas = topLentas.map(c => {
            const lenta = Number(c.tempoStr) > 2.00;
            return `
                <div class="corrida-revisao-item" style="border-left: 3px solid ${lenta ? '#ef4444' : '#fbbf24'};">
                    <span class="corrida-revisao-op">${c.fA} × ${c.fB} = ${c.produto}</span>
                    <span class="corrida-revisao-sua" style="color:${lenta ? '#fca5a5' : '#fde047'}; font-weight:800;">⏱️ ${c.tempoStr}s</span>
                    <span class="corrida-revisao-certa" style="color:${c.acertou ? '#6ee7b7' : '#ef4444'}; font-size:11px;">${c.acertou ? '✅ Acertou' : '❌ Errou'}</span>
                </div>`;
        }).join("");
        const lentasHtml = `
            <div style="margin-top:16px;">
                <div class="corrida-revisao-titulo" style="color:var(--neon-gold);">
                    <span>⏳ Onde você perdeu tempo (As 3 contas mais demoradas)</span>
                    <small style="font-weight:700;color:var(--text-muted);text-transform:none;font-size:10.5px;">foco para a próxima tentativa</small>
                </div>
                <div class="corrida-revisao-lista">${itensLentas}</div>
            </div>`;

        return errosHtml + rapidasHtml + lentasHtml;
    }

    function _renderizarAbaTecnicaClassificatoriaHtml(dados, analise, ordemTecnica) {
        if (!analise) return "";
        const listaOrdenada = ordemTecnica === "lentas"
            ? analise.itens.slice().sort((a, b) => b.tempoMs - a.tempoMs)
            : analise.itens;

        const linhasHtml = listaOrdenada.map(item => {
            const iconeVel = item.tempoMs < 1200 ? "🚀" : (item.ehAcimaMedia ? "🐢" : "⚡");
            const corBorda = !item.acertou ? "#ef4444" : (item.ehAcimaMedia ? "#f59e0b" : "#10b981");
            const corTempo = !item.acertou ? "#fca5a5" : (item.ehAcimaMedia ? "#fcd34d" : "#6ee7b7");
            const badgeBg = !item.acertou ? "rgba(239,68,68,0.16)" : (item.ehAcimaMedia ? "rgba(245,158,11,0.15)" : "rgba(16,185,129,0.15)");
            const badgeTxt = !item.acertou ? "❌ Errou" : (item.ehAcimaMedia ? "Acima da média" : "Abaixo da média");
            const erroTag = !item.acertou ? `<span style="font-size:11px; color:#fca5a5; margin-left:6px; font-weight:700;">(deu ${item.respostaDada})</span>` : "";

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
                </div>`;
        }).join("");

        const fadigaHtml = analise.fadiga ? `
            <div style="margin-top:8px; padding-top:8px; border-top:1px solid rgba(148,163,184,0.16); font-size:12px; color:#cbd5e1; line-height:1.45;">
                <div>${analise.fadiga.leitura}</div>
                <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:6px; font-size:11.5px; color:#94a3b8;">
                    <span style="background:rgba(30,41,59,0.85); padding:3px 8px; border-radius:6px;">Início (${analise.fadiga.r1}): <strong style="color:#e2e8f0;">${analise.fadiga.m1Str}s</strong></span>
                    <span style="background:rgba(30,41,59,0.85); padding:3px 8px; border-radius:6px;">Meio (${analise.fadiga.r2}): <strong style="color:#e2e8f0;">${analise.fadiga.m2Str}s</strong></span>
                    <span style="background:rgba(30,41,59,0.85); padding:3px 8px; border-radius:6px;">Fim (${analise.fadiga.r3}): <strong style="color:#e2e8f0;">${analise.fadiga.m3Str}s</strong></span>
                </div>
            </div>` : "";

        const compHtml = analise.comparacaoAnterior ? `<div style="margin-bottom:8px; font-size:12px; color:#e2e8f0; line-height:1.45;">${analise.comparacaoAnterior}</div>` : "";
        const simHtml = (analise.simuladorTexto || analise.projecaoTurmaTxt) ? `
            <div style="margin-top:8px; padding-top:8px; border-top:1px solid rgba(148,163,184,0.16); font-size:12px; color:#fde68a; line-height:1.45;">
                ${analise.simuladorTexto ? `<div>${analise.simuladorTexto}</div>` : ""}
                ${analise.projecaoTurmaTxt ? `<div style="margin-top:6px; color:#7dd3fc;">${analise.projecaoTurmaTxt}</div>` : ""}
            </div>` : "";

        const podeTreinarFoco = dados.nome && dados.nome !== "Visitante" && dados.turma && dados.turma !== "—";
        const btnGargalosHtml = (podeTreinarFoco && analise.gargalosDeck.length > 0) ? `
            <button type="button" onclick="treinarGargalosClassificatoria()" style="width:100%; margin-top:12px; padding:11px 14px; border-radius:10px; border:1px solid rgba(251,191,36,0.55); background:linear-gradient(135deg, rgba(245,158,11,0.22), rgba(234,88,12,0.22)); color:#fde047; font-size:13px; font-weight:900; cursor:pointer;">
                🔁 Treinar agora as ${analise.gargalosDeck.length} conta(s) acima da média / com erro
            </button>` : "";

        const labelOrdemBtn = ordemTecnica === "lentas"
            ? `🐢 Ordenado: Mais demoradas · Ver #1 → #${analise.total}`
            : `🔢 Ordenado: #1 → #${analise.total} · Ver mais demoradas`;

        return `
            <div style="background:rgba(15,23,42,0.55); border:1px solid rgba(56,189,248,0.28); border-radius:10px; padding:12px; margin-bottom:12px;">
                <div style="display:flex; justify-content:space-between; align-items:baseline; flex-wrap:wrap; gap:6px; margin-bottom:10px;">
                    <span style="font-size:13px; font-weight:900; color:#7dd3fc;">📊 Média dos acertos (${analise.qtdCorretas}/${analise.total}): ${analise.mediaReacaoStr}s</span>
                    <small style="font-size:11px; color:#94a3b8;">Classificatória · reação pura</small>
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
                <div style="height:10px; border-radius:999px; overflow:hidden; display:flex; background:#1e293b; border:1px solid rgba(148,163,184,0.2);">
                    <div style="width:${analise.pctAbaixo}%; background:#10b981; transition:width .3s;"></div>
                    <div style="width:${analise.pctAcima}%; background:#f59e0b; transition:width .3s;"></div>
                </div>
            </div>

            <div style="background:rgba(15,23,42,0.55); border:1px solid rgba(148,163,184,0.22); border-radius:10px; padding:12px; margin-bottom:12px;">
                <div style="font-size:12.5px; font-weight:900; color:#f8fafc; margin-bottom:8px;">🎙️ Parecer do Técnico</div>
                ${compHtml}
                <div style="font-size:12px; color:#cbd5e1;">
                    📏 Amplitude da partida: mais rápida <strong style="color:#6ee7b7;">${analise.maisRapidaStr}s</strong> · mais lenta <strong style="color:#fcd34d;">${analise.maisLentaStr}s</strong> <small style="color:#94a3b8;">(variação de ${analise.amplitudeStr}s)</small>
                </div>
                ${fadigaHtml}
                ${simHtml}
                ${btnGargalosHtml}
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                <span style="font-size:12px; font-weight:900; color:#e2e8f0; text-transform:uppercase; letter-spacing:0.04em;">📋 Todas as ${analise.total} perguntas</span>
                <button type="button" onclick="alternarOrdemAnaliseClassificatoria()" style="padding:5px 10px; border-radius:8px; border:1px solid rgba(148,163,184,0.3); background:rgba(30,41,59,0.85); color:#cbd5e1; font-size:11.5px; font-weight:700; cursor:pointer;">
                    ${labelOrdemBtn}
                </button>
            </div>
            <div style="display:flex; flex-direction:column; gap:6px;">${linhasHtml}</div>`;
    }

    function _renderizarContainerRevisaoClassificatoria() {
        const ctn = document.getElementById("classif-revisao-container");
        const { dados, abaAtiva, ordemTecnica, analise } = _classifRevisaoState;
        if (!ctn || !dados || !analise) { if (ctn) ctn.innerHTML = ""; return; }

        const isResumo = abaAtiva !== "tecnica";
        const labelResumo = dados.isTreino ? "📋 Resumo do Treino" : "📋 Resumo da Partida";
        const estiloAtivo = "background:linear-gradient(135deg, rgba(56,189,248,0.22), rgba(16,185,129,0.22)); border:1px solid #38bdf8; color:#f8fafc;";
        const estiloInativo = "background:rgba(15,23,42,0.55); border:1px solid rgba(148,163,184,0.25); color:#94a3b8;";

        const tabsHtml = `
            <div role="tablist" aria-label="Abas do diagnóstico da partida" style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px;">
                <button type="button" role="tab" aria-selected="${isResumo}" onclick="mudarAbaRevisaoClassificatoria('resumo')" style="flex:1; min-width:135px; padding:9px 12px; border-radius:9px; font-size:12.5px; font-weight:900; cursor:pointer; ${isResumo ? estiloAtivo : estiloInativo}">
                    ${labelResumo}
                </button>
                <button type="button" role="tab" aria-selected="${!isResumo}" onclick="mudarAbaRevisaoClassificatoria('tecnica')" style="flex:1; min-width:135px; padding:9px 12px; border-radius:9px; font-size:12.5px; font-weight:900; cursor:pointer; ${!isResumo ? estiloAtivo : estiloInativo}">
                    📊 Análise Técnica (${analise.total})
                </button>
            </div>`;

        const conteudoHtml = isResumo
            ? _renderizarResumoClassificatoriaHtml(analise)
            : _renderizarAbaTecnicaClassificatoriaHtml(dados, analise, ordemTecnica);

        ctn.innerHTML = tabsHtml + conteudoHtml;
    }

    function mudarAbaRevisaoClassificatoria(aba) {
        _classifRevisaoState.abaAtiva = (aba === "tecnica") ? "tecnica" : "resumo";
        _renderizarContainerRevisaoClassificatoria();
    }

    function alternarOrdemAnaliseClassificatoria() {
        _classifRevisaoState.ordemTecnica = _classifRevisaoState.ordemTecnica === "lentas" ? "ordem" : "lentas";
        _renderizarContainerRevisaoClassificatoria();
    }

    function treinarGargalosClassificatoria() {
        const { dados, analise } = _classifRevisaoState;
        if (!dados || !analise || !analise.gargalosDeck || !analise.gargalosDeck.length) return;
        alunoAtual = dados.nome;
        turmaAtual = dados.turma;
        modalidadeAtual = dados.modalidade || "0-10";
        modoTreino = true;
        treinoAnonimo = false;
        treinoListaInteligente = null;
        treinoFocoAbsoluto = null;
        treinoFocoOperacoes = analise.gargalosDeck.map(o => ({ fA: o.fA, fB: o.fB }));
        window._contextoTreinoEvento = "classificatoria";
        if (typeof notificar === "function") {
            notificar(`🔁 Treinando ${treinoFocoOperacoes.length} conta(s) gargalo desta partida!`, "info", 4000);
        }
        iniciarPartidaTreino();
    }

    function _renderizarDiagnosticoClassificatoria(dados, rankingTurma) {
        const analise = _calcularAnaliseTecnicaClassificatoria(dados, rankingTurma);
        _classifRevisaoState = {
            dados,
            rankingTurma: Array.isArray(rankingTurma) ? rankingTurma : null,
            abaAtiva: "resumo",
            ordemTecnica: "ordem",
            analise
        };
        _renderizarContainerRevisaoClassificatoria();
    }

    async function preencherResultado(melhor, tent, posAntes) {
        ultimoMelhorOficial = melhor; ultimaTentativa = tent;
        document.getElementById("card-classificacao-container").innerHTML = await renderizarCardClassificacao(melhor);
        document.getElementById("cards-comparacao-resultado").innerHTML = gerarCardsComparacao(melhor, tent);
        const rt = await obterRankingPorPontos(melhor.modalidade, melhor.turma);
        const ia = rt.findIndex(x => normalizarNome(x.nome) === normalizarNome(melhor.nome) && x.turma === melhor.turma);
        const pT = ia === -1 ? rt.length + 1 : ia + 1;
        const status = pT <= VAGAS_CLASSIFICACAO ? "Classificado" : (pT <= 6 ? "Reserva" : "Participante");

        const elEmoji = document.getElementById("classif-resultado-emoji");
        const elTitulo = document.getElementById("resultado-titulo");
        if (elEmoji) elEmoji.textContent = (tent.acertos === 20 || pT === 1) ? "🏆" : (tent.acertos >= 16 ? "🌟" : "💪");
        if (elTitulo) elTitulo.textContent = (tent.acertos === 20) ? "Partida perfeita!" : (tent.acertos >= 16 ? "Excelente partida!" : "Partida concluída!");

        let fb = `${escaparHtml(tent.nome)} · ${pT}º lugar na Turma ${escaparHtml(tent.turma)}!`;
        if (ehMelhorResultado(tent, melhor) && tent.pontos === melhor.pontos && tent.data === melhor.data) fb += `<br><small style="color:#6ee7b7;font-weight:bold;">✨ Novo recorde pessoal!</small>`;
        else if (melhor.pontos > tent.pontos) fb += `<br><small style="color:#94a3b8;">Não superou seu recorde — o melhor continua valendo.</small>`;
        document.getElementById("feedback-pontos").innerHTML = fb;

        document.getElementById("resumo-turma").innerText = tent.turma;
        document.getElementById("resumo-modalidade").innerHTML = MODALIDADES[tent.modalidade]?.nome || tent.modalidade;
        document.getElementById("resumo-acertos").innerText = `${tent.acertos}/20`;
        document.getElementById("resumo-erros").innerText = tent.erros;
        document.getElementById("resumo-tempo").innerText = `${tent.tempoMedio.toFixed(2)}s`;
        document.getElementById("resumo-sequencia").innerText = tent.maiorSequencia;
        document.getElementById("resumo-status").innerHTML = `<span class="tag ${status === 'Classificado' ? 'tag-classificado' : status === 'Reserva' ? 'tag-reserva' : 'tag-participante'}">${status}</span>`;

        const medias = await carregarMediasReferencia(tent.nome, tent.turma, tent.modalidade);
        document.getElementById("resumo-melhor-media").innerText = medias.melhorMediaAluno ? `${medias.melhorMediaAluno.toFixed(2)} s` : "---";
        document.getElementById("resumo-media-turma").innerText = medias.mediaTurma ? `${medias.mediaTurma.toFixed(2)} s` : "---";

        _renderizarCardRitmoClassificatoria(tent.tempoMedio, tent.acertos, tent.erros, false);
        _renderizarTop5TurmaClassificatoria(rt, melhor, tent);
        _renderizarDiagnosticoClassificatoria({
            nome: tent.nome,
            turma: tent.turma,
            modalidade: tent.modalidade,
            pontos: tent.pontos,
            acertos: tent.acertos,
            erros: tent.erros,
            tempoMedio: tent.tempoMedio,
            isTreino: false,
            historicoContas: Array.isArray(historicoContasPartida) ? historicoContasPartida.slice() : []
        }, rt);

        if (tent.desempenhoTabuadas) desempenhoTabuadas = tent.desempenhoTabuadas;
        mapaFonteUltima = tent.desempenhoOperacoes || {};
        mapaFonteAgregada = await obterDesempenhoOperacoesGlobal(tent.nome, tent.turma);
        if (Object.keys(mapaFonteAgregada).length === 0) mapaFonteAgregada = mapaFonteUltima;
        promocoesRecentes = await verificarPromocoes(tent.nome, tent.turma, tent.modalidade, mapaFonteAgregada);
        document.getElementById("mapa-tabuadas-container").innerHTML = "";
        if (promocoesRecentes.length > 0) { mostrarBannerPromocao(promocoesRecentes); dispararConfetes(); setTimeout(() => { promocoesRecentes = []; }, 6000); }

        const btnT = document.getElementById("btn-treinar-novamente");
        if (btnT) { if (pT > VAGAS_CLASSIFICACAO) btnT.classList.remove("hidden"); else btnT.classList.add("hidden"); }
        const btnS = document.getElementById("btn-compartilhar"); if (btnS) btnS.classList.remove("hidden");
        const btnJN = document.getElementById("btn-jogar-novamente");
        if (btnJN) btnJN.classList.remove("hidden");
        const btnTM = document.getElementById("btn-trocar-modalidade");
        if (btnTM) btnTM.classList.remove("hidden");
        
        // ⚠️ CHAMADA ATUALIZADA PARA PASSAR O 'rt'
        await gerarFeedbackRanking(melhor, pT, posAntes, rt);
        
        try { await renderizarRankingTurmasResultado(tent.turma, tent.modalidade); } catch(e) { console.warn(e); }
        verificarMaestriaAbsoluta(tent.nome, tent.turma);
        verificarCertificadosPosPartida(tent.nome, tent.turma, tent.modalidade);
        await renderizarCardVotacao();

        return pT; // <--- ESSENCIAL PARA A TELA DE REVELAÇÃO DE POSIÇÃO
    }

    async function preencherResultadoForaDoPrazo(tent) {
        const elEmoji = document.getElementById("classif-resultado-emoji");
        if (elEmoji) elEmoji.textContent = "⏱️";
        document.getElementById("resultado-titulo").innerHTML = "Partida fora do prazo";
        document.getElementById("feedback-pontos").innerHTML = `<strong>${escaparHtml(tent.nome)}</strong>, sua partida terminou após o encerramento da etapa.`;
        document.getElementById("cards-comparacao-resultado").innerHTML = "";
        document.getElementById("card-classificacao-container").innerHTML = `
            <div class="card-classificacao fora-zona">
                <h3>⏱️ Fora do prazo</h3>
                <div class="posicao-destaque" style="font-size:34px;">🏁</div>
                <p class="mensagem-corte">O prazo da etapa encerrou enquanto você jogava. Este resultado <strong>não conta</strong> para a classificação oficial, mas ficou registrado no seu histórico.</p>
                <p class="mensagem-rodape">💡 Continue treinando! O <strong>Modo Treino</strong> está sempre disponível.</p>
            </div>`;
        document.getElementById("resumo-turma").innerText = tent.turma;
        document.getElementById("resumo-modalidade").innerHTML = MODALIDADES[tent.modalidade]?.nome || tent.modalidade;
        document.getElementById("resumo-acertos").innerText = `${tent.acertos}/20`;
        document.getElementById("resumo-erros").innerText = tent.erros;
        document.getElementById("resumo-tempo").innerText = `${tent.tempoMedio.toFixed(2)}s`;
        document.getElementById("resumo-sequencia").innerText = tent.maiorSequencia;
        document.getElementById("resumo-melhor-media").innerText = "--";
        document.getElementById("resumo-media-turma").innerText = "--";
        document.getElementById("resumo-status").innerHTML = `<span class="tag tag-participante">Fora do prazo</span>`;
        document.getElementById("feedback-ranking-container").innerHTML = `<div class="feedback-ranking"><strong>⏱️ Partida fora do prazo</strong><br>Não contou para a classificação oficial. Ficou no seu histórico para acompanhamento.</div>`;
        document.getElementById("mapa-tabuadas-container").innerHTML = "";
        document.getElementById("ranking-turmas-resultado-container").innerHTML = "";
        document.getElementById("classif-ritmo-card-container").innerHTML = "";
        document.getElementById("classif-top5-turma-container").innerHTML = "";
        _renderizarDiagnosticoClassificatoria({
            nome: tent.nome, turma: tent.turma, modalidade: tent.modalidade,
            pontos: tent.pontos, acertos: tent.acertos, erros: tent.erros, tempoMedio: tent.tempoMedio,
            isTreino: true, historicoContas: Array.isArray(historicoContasPartida) ? historicoContasPartida.slice() : []
        }, null);
        document.getElementById("btn-treinar-novamente")?.classList.add("hidden");
        document.getElementById("btn-compartilhar")?.classList.add("hidden");
        document.getElementById("btn-jogar-novamente")?.classList.add("hidden");
        document.getElementById("btn-trocar-modalidade")?.classList.remove("hidden");
        try { verificarMaestriaAbsoluta(tent.nome, tent.turma); } catch(e) {}
        try { verificarCertificadosPosPartida(tent.nome, tent.turma, tent.modalidade); } catch(e) {}
    }

    async function preencherResultadoParcial(tent) {
        ultimoMelhorOficial = null;
        ultimaTentativa = tent;

        const elEmoji = document.getElementById("classif-resultado-emoji");
        if (elEmoji) elEmoji.textContent = "✕";
        document.getElementById("resultado-titulo").innerHTML = "Tentativa parcial";
        document.getElementById("feedback-pontos").innerHTML =
            `<strong>${escaparHtml(tent.nome)}</strong>, você encerrou antes das 20 perguntas.`;

        document.getElementById("cards-comparacao-resultado").innerHTML = "";
        document.getElementById("card-classificacao-container").innerHTML = `
            <div class="card-classificacao fora-zona">
                <h3>✕ Tentativa parcial</h3>
                <div class="posicao-destaque" style="font-size:34px;">📋</div>
                <p class="mensagem-corte">
                    Esta tentativa <strong>conta para o seu histórico, mapa e média</strong>, mas
                    <strong>não vale para medalhas, Hall da Fama nem Álbum</strong> — só partidas
                    completas (com as 20 perguntas) contam para esses.
                </p>
                <p class="mensagem-rodape">💡 Da próxima vez, tente completar as 20 perguntas para valer em tudo!</p>
            </div>`;

        document.getElementById("resumo-turma").innerText = tent.turma;
        document.getElementById("resumo-modalidade").innerHTML = MODALIDADES[tent.modalidade]?.nome || tent.modalidade;
        document.getElementById("resumo-acertos").innerText = `${tent.acertos}/20`;
        document.getElementById("resumo-erros").innerText = tent.erros;
        document.getElementById("resumo-tempo").innerText = `${tent.tempoMedio.toFixed(2)}s`;
        document.getElementById("resumo-sequencia").innerText = tent.maiorSequencia;
        document.getElementById("resumo-melhor-media").innerText = "--";
        document.getElementById("resumo-media-turma").innerText = "--";
        document.getElementById("resumo-status").innerHTML = `<span class="tag tag-participante">Parcial</span>`;

        document.getElementById("feedback-ranking-container").innerHTML =
            `<div class="feedback-ranking">
                <strong>✕ Tentativa parcial</strong><br>
                Sua tentativa foi registrada no histórico e no mapa. Mas só <strong>partidas completas (20/20)</strong> valem para medalhas, Hall da Fama e Álbum.
            </div>`;

        document.getElementById("ranking-turmas-resultado-container").innerHTML = "";
        document.getElementById("classif-ritmo-card-container").innerHTML = "";
        document.getElementById("classif-top5-turma-container").innerHTML = "";
        _renderizarDiagnosticoClassificatoria({
            nome: tent.nome, turma: tent.turma, modalidade: tent.modalidade,
            pontos: tent.pontos, acertos: tent.acertos, erros: tent.erros, tempoMedio: tent.tempoMedio,
            isTreino: true, historicoContas: Array.isArray(historicoContasPartida) ? historicoContasPartida.slice() : []
        }, null);
        document.getElementById("btn-treinar-novamente")?.classList.add("hidden");
        document.getElementById("btn-compartilhar")?.classList.add("hidden");
        document.getElementById("btn-jogar-novamente")?.classList.remove("hidden");
        document.getElementById("btn-trocar-modalidade")?.classList.remove("hidden");

        if (tent.desempenhoTabuadas) desempenhoTabuadas = tent.desempenhoTabuadas;
        mapaFonteUltima = tent.desempenhoOperacoes || {};
        mapaFonteAgregada = await obterDesempenhoOperacoesGlobal(tent.nome, tent.turma);
        if (Object.keys(mapaFonteAgregada).length === 0) mapaFonteAgregada = mapaFonteUltima;
        promocoesRecentes = await verificarPromocoes(tent.nome, tent.turma, tent.modalidade, mapaFonteAgregada);
        document.getElementById("mapa-tabuadas-container").innerHTML = "";
        if (promocoesRecentes.length > 0) {
            mostrarBannerPromocao(promocoesRecentes);
            dispararConfetes();
            setTimeout(() => { promocoesRecentes = []; }, 6000);
        }

        try { verificarCertificadosPosPartida(tent.nome, tent.turma, tent.modalidade); } catch(e) {}
    }
    // ▲▲▲ FIM [14.10]

    // ▼▼▼ [14.11] Alerta de proximidade pós-partida ─────────
    // Encontra o certificado NÃO conquistado mais próximo de ser vencido
    // na modalidade recém-jogada. Retorna null se nenhum está a ≤15 operações.
    function calcularProximoCertificado(mapaMod, mod) {
        if (!mapaMod || !mod) return null;

        const niveis = ["prata", "ouro", "lendaria"]; // ordem crescente de prestígio
        const candidatos = [];

        niveis.forEach(nivel => {
            const cfg = CERT_NIVEIS[nivel];
            if (!cfg) return;
            const prog = calcularProgressoCertificado(mapaMod, mod, nivel);
            if (prog.conquistado) return;

            const gap = Math.max(0, prog.exigido - prog.dominadas);
            const semVelocidade = prog.exigidoVelocidade && !prog.velocidadeOk && prog.dominadas > 0;

            candidatos.push({ nivel, cfg, prog, gap, semVelocidade });
        });

        if (!candidatos.length) return null;

        // Prioriza menor gap; empate → nível mais baixo (prata antes de ouro)
        const ordem = { prata: 0, ouro: 1, lendaria: 2 };
        candidatos.sort((a, b) => {
            if (a.gap !== b.gap) return a.gap - b.gap;
            return ordem[a.nivel] - ordem[b.nivel];
        });

        const melhor = candidatos[0];
        // Fora da janela de "proximidade" — não mostra nada
        if (melhor.gap > 15 && !melhor.semVelocidade) return null;
        return melhor;
    }

    // Renderiza o card na tela de resultado.
    // Deve ser chamada após a partida (oficial ou treino), com o container já no DOM.
    async function renderizarAlertaProximidade(nome, turma, mod) {
        const container = document.getElementById("alerta-proximidade-container");
        if (!container) return;
        container.innerHTML = "";

        if (!nome || !turma || !mod) return;

        let mapaMod = null;
        try {
            mapaMod = await obterMapaFirebase(nome, turma, mod);
            if (!mapaMod || !Object.keys(mapaMod).length) {
                mapaMod = obterMapaLocal(nome, turma, mod) || {};
            }
        } catch(e) {
            console.warn("Alerta proximidade: falha ao ler mapa:", e);
            return;
        }

        const alvo = calcularProximoCertificado(mapaMod, mod);
        if (!alvo) return;

        const { nivel, cfg, prog, gap, semVelocidade } = alvo;
        const dominadas = prog.dominadas || 0;

        // Decide o modo:
        // - "proximo" (dourado): gap entre 0 e 5, ou falta só velocidade
        // - "secundario" (ciano): gap entre 6 e 15
        let variante = "proximo";
        let titulo = "";
        let mensagem = "";
        let icone = "";

        if (semVelocidade && gap === 0) {
            const lentas = Math.max(0, dominadas - (prog.dominadasRapidas || 0));
            variante = "proximo";
            icone = "⚡";
            titulo = `Você está a um passo do <strong>${cfg.icone} ${escaparHtml(cfg.nome)}</strong>!`;
            mensagem = `Você já dominou todas as operações exigidas, mas <strong>${lentas} ${lentas === 1 ? "operação está lenta" : "operações estão lentas"}</strong>. Acelere nas próximas partidas para conquistar o certificado.`;
        } else if (gap === 0) {
            variante = "proximo";
            icone = "🎯";
            titulo = `Você está a um passo do <strong>${cfg.icone} ${escaparHtml(cfg.nome)}</strong>!`;
            mensagem = `Continue jogando — você está muito perto de conquistar este certificado.`;
        } else if (gap <= 5) {
            const plural = gap === 1 ? "operação" : "operações";
            variante = "proximo";
            icone = "🎯";
            titulo = `Você está a <strong>${gap} ${plural}</strong> do <strong>${cfg.icone} ${escaparHtml(cfg.nome)}</strong>!`;
            mensagem = `Domine ${gap === 1 ? "mais essa operação" : `mais essas ${gap} operações`} na <strong>${escaparHtml(MODALIDADES[mod]?.nome || mod)}</strong> e o certificado é seu.`;
        } else {
            variante = "secundario";
            icone = "📈";
            titulo = `Próximo objetivo: <strong>${cfg.icone} ${escaparHtml(cfg.nome)}</strong>`;
            mensagem = `Faltam <strong>${gap} operações</strong> para você desbloquear este certificado na <strong>${escaparHtml(MODALIDADES[mod]?.nome || mod)}</strong>. Continua firme!`;
        }

        const pct = prog.exigido > 0 ? Math.min(100, Math.round((dominadas / prog.exigido) * 100)) : 0;

        container.innerHTML = `
            <div class="alerta-proximidade ${variante === "secundario" ? "secundario" : ""}" role="status" aria-live="polite">
                <div class="alerta-prox-topo">
                    <span class="alerta-prox-icone" aria-hidden="true">${icone}</span>
                    <div class="alerta-prox-titulo">${titulo}</div>
                </div>
                <p class="alerta-prox-mensagem">${mensagem}</p>
                <div class="alerta-prox-barra">
                    <div class="alerta-prox-fill" data-width="${pct}%" style="width:0%"></div>
                </div>
                <div class="alerta-prox-barra-info">
                    <span>${dominadas} de ${prog.exigido} operações</span>
                    <span class="pct">${pct}%</span>
                </div>
            </div>
        `;

        requestAnimationFrame(() => {
            const fill = container.querySelector(".alerta-prox-fill");
            if (fill) requestAnimationFrame(() => { fill.style.width = fill.dataset.width || "0%"; });
        });

        // Chime suave — só no alerta dourado, respeitando o botão de som
        if (variante === "proximo") {
            try {
                tocarNota(1047, 0.12, "sine", 0.08);
                tocarNota(1319, 0.20, "sine", 0.10, 0.10);
            } catch(e) {}
        }
    }
    // ▲▲▲ FIM [14.11]

    // ▼▼▼ [14.12] Certificados pós-partida + promoções + treino da tela ─
    // v10.13.0 · P-B4 (Pacote 2) — Modo Classificatória Única
    //   jogarNovamente() verifica a modalidade antes de reabrir a partida.
    async function verificarCertificadosPosPartida(nome, turma, mod) {
        try {
            const r = await verificarCertificadosNovos(nome, turma, mod);
            if (r.novos && r.novos.length) {
                // Ordena: mais alto primeiro
                const ordem = { lendaria: 0, ouro: 1, prata: 2 };
                const ordenados = [...r.novos].sort((a, b) => ordem[a.nivel] - ordem[b.nivel]);
                ordenados.forEach(c => enfileirarPopupCertificado(c));
            }
            // P11 — Alerta de proximidade.
            // Só exibe quando NÃO houve conquista (senão o popup dourado já basta).
            try {
                if (!r.novos || r.novos.length === 0) {
                    await renderizarAlertaProximidade(nome, turma, mod);
                } else {
                    const ctn = document.getElementById("alerta-proximidade-container");
                    if (ctn) ctn.innerHTML = "";
                }
            } catch(e) { console.warn("Falha ao renderizar alerta de proximidade:", e); }
            return r;
        } catch(e) { console.warn("Falha ao verificar certificados pós-partida:", e); return { novos: [] }; }
    }
    function mostrarBannerPromocao(promocoes) {
        const container = document.getElementById("mapa-tabuadas-container");
        if (!container || !promocoes.length) return;
        const div = document.createElement("div");
        div.className = "banner-promocao";
        const ops = promocoes.map(op => `<span class="ops-destaque">${op}</span>`).join(" ");
        div.innerHTML = `🎉 <strong>Você dominou ${promocoes.length} nova${promocoes.length === 1 ? "" : "s"} operação${promocoes.length === 1 ? "" : "ões"}!</strong><br>${ops}`;
        container.insertBefore(div, container.firstChild);
        setTimeout(() => { div.style.opacity = "0"; setTimeout(() => div.remove(), 600); }, 6000);
    }
    async function iniciarTreinoDaTelaResultado() {
        if (!alunoAtual || !turmaAtual || !modalidadeAtual) { notificar("Dados não disponíveis.", "aviso"); return; }
        await carregarFocoTreino(alunoAtual, turmaAtual, modalidadeAtual);
        await iniciarTreinoInteligente();
    }

    async function jogarNovamente() {
        if (!ultimaTentativa) {
            notificar("Dados da partida não disponíveis.", "aviso");
            return;
        }
        const ehArenaLivre = (typeof modoEventoAtual !== "undefined" && modoEventoAtual === "livre");
        if (!ehArenaLivre) {
            const fase = await resolverFaseAtual();
            if (!etapaPermiteClassificatoria(fase.tipo)) {
                notificar("A Etapa Classificatória não está mais disponível no momento.", "aviso", 6000);
                return;
            }
        }

        // ⚠️ v10.13.0 · P-B4 (Pacote 2) — Verificar Modo Classificatória Única
        if (typeof modalidadePermitidaParaOficial === "function" && !modalidadePermitidaParaOficial(ultimaTentativa.modalidade)) {
            const modUnica = (typeof modalidadeClassificatoriaUnicaAtiva === "function")
                ? modalidadeClassificatoriaUnicaAtiva() : null;
            const nomeMod = modUnica && MODALIDADES[modUnica] ? MODALIDADES[modUnica].nome : "outra modalidade";
            notificar(`🎯 A etapa oficial agora está focada em ${nomeMod}. Esta modalidade está disponível apenas para treino.`, "aviso", 6500);
            return;
        }

        window._pendingGame = {
            nome: ultimaTentativa.nome,
            turma: ultimaTentativa.turma,
            modalidade: ultimaTentativa.modalidade,
            treino: false
        };
        iniciarPartidaClassificatoria();
    }

    function voltarEscolherModalidade() {
        const nome = obterNomeSalvoAluno();
        const turma = obterTurmaSalvaAluno();
        if (nome) document.getElementById("nome-aluno").value = nome;
        if (turma) document.getElementById("turma-aluno").value = turma;
        if (ultimaTentativa?.modalidade) {
            document.getElementById("modalidade-tabuada").value = ultimaTentativa.modalidade;
        }
        mostrarTela("tela-single");
    }
    async function compartilharResultado() {
        if (!ultimoMelhorOficial) { notificar("Nenhum resultado.", "aviso"); return; }
        let pos = null, tot = 0, badge = "";
        try {
            const rt = await obterRankingPorPontos(ultimoMelhorOficial.modalidade, ultimoMelhorOficial.turma);
            tot = rt.length;
            const i = rt.findIndex(r => normalizarNome(r.nome) === normalizarNome(ultimoMelhorOficial.nome) && r.turma === ultimoMelhorOficial.turma);
            if (i !== -1) { pos = i + 1; if (pos <= VAGAS_CLASSIFICACAO) badge = "🎟️ Zona de classificação"; else if (pos <= 6) badge = "🔄 Zona de reserva"; }
        } catch(e) {}
        let t = `🏆 Copa da Tabuada CEIB 2026\n👤 ${alunoAtual} · Turma ${turmaAtual}\n`;
        if (pos !== null && tot > 0) { t += `\n🏅 ${pos}º lugar entre ${tot} ${tot > 1 ? "alunos" : "aluno"}\n`; if (badge) t += `${badge}\n`; }
        t += `\n📊 ${ultimoMelhorOficial.pontos.toLocaleString('pt-BR')} pontos\n`;
        t += `✅ ${ultimoMelhorOficial.acertos}/20 acertos\n`;
        t += `⏱️ Tempo médio dos acertos: ${ultimoMelhorOficial.tempoMedio.toFixed(2)}s\n`;
        t += `🎯 ${MODALIDADES[ultimoMelhorOficial.modalidade]?.nome || ultimoMelhorOficial.modalidade}\n`;
        t += `\n⚠️ Classificação provisória`;
        if (navigator.share) { try { await navigator.share({ title: 'Copa da Tabuada CEIB 2026', text: t, url: window.location.href }); } catch(e) {} }
        else { try { await navigator.clipboard.writeText(t + '\n' + window.location.href); notificar("Copiado!", "sucesso"); } catch(e) { notificar("Não foi possível compartilhar.", "aviso"); } }
    }
    // ▲▲▲ FIM [14.12]

