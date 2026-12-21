/**
 * maratona/maratona-coach.js
 * Coach IA exclusivo do evento Maratona com Barreiras
 * Atualizado para suportar modalidades 2-5, 6-9 e 2-9
 */

const MARATONA_MEDALHAS_INFO = {
    m_estreia:           { nome: "Estreia",           req: "Entrar na pista pela 1ª vez" },
    m_primeira_barreira: { nome: "Primeira Barreira", req: "Completar o Bloco 1" },
    m_maratonista:       { nome: "Maratonista",       req: "Completar os 4 blocos" },
    m_velocista_b1:      { nome: "Velocista B1",      req: "Bloco 1 em ≤ 15s (ritmo equiv.)" },
    m_velocista_b2:      { nome: "Velocista B2",      req: "Bloco 2 em ≤ 20s (ritmo equiv.)" },
    m_velocista_b3:      { nome: "Velocista B3",      req: "Bloco 3 em ≤ 25s (ritmo equiv.)" },
    m_velocista_b4:      { nome: "Velocista B4",      req: "Bloco 4 em ≤ 30s (ritmo equiv.)" },
    m_sem_tropeco:       { nome: "Sem Tropeço",       req: "Completar sem nenhum erro" },
    m_impecavel:         { nome: "Impecável",         req: "Completar 3 maratonas sem erros" },
    m_volta_amanha:      { nome: "Volta Amanhã",      req: "Jogar em 2 dias diferentes" },
    m_maratonista_nato:  { nome: "Maratonista Nato",  req: "Completar 5 maratonas" },
    m_sobrevivente:      { nome: "Sobrevivente",      req: "Entrar na pista 10 vezes" },
    m_recorde_pessoal:   { nome: "Superação",         req: "Bater seu recorde total" },
    m_cacador_podio:     { nome: "Caçador de Pódios", req: "Ficar no Top 3 Geral" }
};

const _COACH_ORDEM_MODS = ["2-5", "6-9", "2-9"];
const _COACH_MODS_CFG = {
    "2-5": {
        id: "2-5",
        nome: "Tabuadas de 2 a 5",
        nomeCurto: "2 a 5",
        perguntasPorBloco: 10,
        totalPerguntas: 40,
        blocos: [
            { id: "b1", rotulo: "Tabuada do 2", fatores: [2] },
            { id: "b2", rotulo: "Tabuada do 3", fatores: [3] },
            { id: "b3", rotulo: "Tabuada do 4", fatores: [4] },
            { id: "b4", rotulo: "Tabuada do 5", fatores: [5] }
        ]
    },
    "6-9": {
        id: "6-9",
        nome: "Tabuadas de 6 a 9",
        nomeCurto: "6 a 9",
        perguntasPorBloco: 10,
        totalPerguntas: 40,
        blocos: [
            { id: "b1", rotulo: "Tabuada do 6", fatores: [6] },
            { id: "b2", rotulo: "Tabuada do 7", fatores: [7] },
            { id: "b3", rotulo: "Tabuada do 8", fatores: [8] },
            { id: "b4", rotulo: "Tabuada do 9", fatores: [9] }
        ]
    },
    "2-9": {
        id: "2-9",
        nome: "Tabuadas de 2 a 9",
        nomeCurto: "2 a 9",
        perguntasPorBloco: 20,
        totalPerguntas: 80,
        blocos: [
            { id: "b1", rotulo: "Tabuadas do 2 e 3", fatores: [2, 3] },
            { id: "b2", rotulo: "Tabuadas do 4 e 5", fatores: [4, 5] },
            { id: "b3", rotulo: "Tabuadas do 6 e 7", fatores: [6, 7] },
            { id: "b4", rotulo: "Tabuadas do 8 e 9", fatores: [8, 9] }
        ]
    }
};

function _normMod(mod) {
    return (typeof mod === "string" && _COACH_MODS_CFG[mod]) ? mod : "2-5";
}

function _baseMod(eventoId, mod) {
    const m = _normMod(mod);
    return m === "2-5"
        ? `copa_maratona/eventos/${eventoId}`
        : `copa_maratona/eventos/${eventoId}/porModalidade/${m}`;
}

function _norm(s, deps) {
    if (deps && typeof deps.normalizarNome === "function") return deps.normalizarNome(s || "");
    return String(s || "").trim().toLowerCase();
}

function _esc(s, deps) {
    if (deps && typeof deps.escaparHtml === "function") return deps.escaparHtml(s);
    return String(s == null ? "" : s)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function _nomePublico(s, deps) {
    if (deps && typeof deps.obterNomePublico === "function") return deps.obterNomePublico(s);
    return String(s || "").trim();
}

export async function coletarDadosMaratonaParaPrompt(nome, turma, eventoId, deps = {}) {
    const db = deps.database || window.copaApp?.database;
    if (!db || !eventoId) return null;

    const chaveAluno = (typeof deps.chaveAluno === "function")
        ? deps.chaveAluno(nome, turma)
        : (window.copaApp && typeof window.copaApp.chaveAluno === "function" ? window.copaApp.chaveAluno(nome, turma) : null);

    const basePath = `copa_maratona/eventos/${eventoId}`;
    const [snapMeta, snapHist, snapMapa, snapMedalhas] = await Promise.all([
        db.ref(`${basePath}/meta`).once("value").catch(() => null),
        chaveAluno ? db.ref(`${basePath}/historico/${chaveAluno}`).once("value").catch(() => null) : Promise.resolve(null),
        chaveAluno ? db.ref(`${basePath}/mapas/${chaveAluno}`).once("value").catch(() => null) : Promise.resolve(null),
        chaveAluno ? db.ref(`${basePath}/medalhas/${chaveAluno}`).once("value").catch(() => null) : Promise.resolve(null)
    ]);

    const meta = (snapMeta && snapMeta.val()) || {};
    const histObj = (snapHist && snapHist.val()) || {};
    const mapaObj = (snapMapa && snapMapa.val()) || {};
    const medalhasObj = (snapMedalhas && snapMedalhas.val()) || {};

    const permitidas = (Array.isArray(meta.modalidades) && meta.modalidades.length > 0)
        ? _COACH_ORDEM_MODS.filter(m => meta.modalidades.includes(m))
        : ["2-5"];
    const modsPermitidas = permitidas.length ? permitidas : ["2-5"];

    const partidasTodas = Object.values(histObj).filter(Boolean).sort((a, b) => new Date(b.data || 0) - new Date(a.data || 0));

    let modFoco = (deps.modalidade && _COACH_MODS_CFG[deps.modalidade]) ? deps.modalidade : null;
    if (!modFoco && partidasTodas.length > 0) {
        const modUltima = _normMod(partidasTodas[0].modalidade);
        if (modsPermitidas.includes(modUltima)) modFoco = modUltima;
    }
    if (!modFoco) modFoco = modsPermitidas[0];

    const cfgFoco = _COACH_MODS_CFG[modFoco];
    const baseModPath = _baseMod(eventoId, modFoco);

    const [snapTempos, snapMarcos] = await Promise.all([
        db.ref(`${baseModPath}/tempos`).once("value").catch(() => null),
        db.ref(`${baseModPath}/marcos`).once("value").catch(() => null)
    ]);

    const temposObj = (snapTempos && snapTempos.val()) || {};
    const marcosObj = (snapMarcos && snapMarcos.val()) || {};

    const normAluno = _norm(nome, deps);
    const strTurma = String(turma || "");

    const completos = Object.values(temposObj)
        .filter(t => t && t.status === "completo" && t.tempoTotal != null)
        .sort((a, b) => a.tempoTotal - b.tempoTotal);

    const idxGeral = completos.findIndex(t => _norm(t.nome, deps) === normAluno && String(t.turma || "") === strTurma);
    const listaTurma = completos.filter(t => String(t.turma || "") === strTurma);
    const idxTurma = listaTurma.findIndex(t => _norm(t.nome, deps) === normAluno);

    const meuTempoObj = chaveAluno ? temposObj[chaveAluno] : null;
    const meuTempoTotal = (meuTempoObj && meuTempoObj.status === "completo") ? Number(meuTempoObj.tempoTotal) : null;
    const liderGeral = completos[0] || null;
    const top3Geral = completos[2] || null;

    const barreiras = {};
    let somaFantasma = 0;
    let fantasmaCompleto = true;
    cfgFoco.blocos.forEach((bCfg) => {
        const b = bCfg.id;
        const listaB = Object.values(marcosObj[b] || {})
            .filter(m => m && m.tempo != null && Number(m.tempo) > 0)
            .sort((x, y) => x.tempo - y.tempo);
        const melhorB = listaB[0] || null;
        if (melhorB) somaFantasma += Number(melhorB.tempo);
        else fantasmaCompleto = false;

        const idxMeuB = listaB.findIndex(m => _norm(m.nome, deps) === normAluno && String(m.turma || "") === strTurma);
        const meuRecB = (chaveAluno && marcosObj[b] && marcosObj[b][chaveAluno]) ? Number(marcosObj[b][chaveAluno].tempo) : null;

        barreiras[b] = {
            fator: bCfg.rotulo,
            meuTempo: meuRecB,
            posicao: idxMeuB === -1 ? null : idxMeuB + 1,
            total: listaB.length,
            melhorTempo: melhorB ? Number(melhorB.tempo) : null,
            melhorAluno: melhorB ? `${String(melhorB.nome || "").split(" ")[0]} (${melhorB.turma || ""})` : null
        };
    });

    const partidasHist = partidasTodas.filter(p => _normMod(p.modalidade) === modFoco);
    let partidasCompletas = 0;
    let partidasDnf = 0;
    let partidasPerfeitas = 0;
    let maxSequencia = 0;
    const contagemErros = {};

    partidasHist.forEach(p => {
        if (p.status === "completo") {
            partidasCompletas++;
            if (!p.errosTropecos || p.errosTropecos.length === 0) partidasPerfeitas++;
        } else {
            partidasDnf++;
        }
        if ((Number(p.maxSequencia) || 0) > maxSequencia) maxSequencia = Number(p.maxSequencia) || 0;
        if (Array.isArray(p.errosTropecos)) {
            p.errosTropecos.forEach(err => {
                const k = `${err.fA}x${err.fB}`;
                contagemErros[k] = (contagemErros[k] || 0) + 1;
            });
        }
    });

    const tropecosFrequentes = Object.entries(contagemErros)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([op, qtd]) => ({ op, qtd }));

    const porBlocoMapa = {};
    const opsProblematicas = [];
    let totalDominadas = 0;
    let totalPraticadas = 0;

    cfgFoco.blocos.forEach((bCfg, idx) => {
        let dom = 0;
        let prat = 0;
        const totalOpsBloco = bCfg.fatores.length * 10;
        bCfg.fatores.forEach(fA => {
            for (let fB = 1; fB <= 10; fB++) {
                const opKey = `${fA}x${fB}`;
                const histOp = (mapaObj[opKey] && Array.isArray(mapaObj[opKey].historico))
                    ? mapaObj[opKey].historico.slice(-10)
                    : [];
                const tent = histOp.length;
                if (tent > 0) {
                    prat++;
                    totalPraticadas++;
                    const acertos = histOp.filter(r => r && r.acertou).length;
                    const taxa = acertos / tent;
                    if (tent >= 5 && taxa >= 0.90) {
                        dom++;
                        totalDominadas++;
                    } else if (taxa < 0.80) {
                        opsProblematicas.push({ op: opKey, bloco: `B${idx + 1}`, taxa, tentativas: tent, acertos });
                    }
                }
            }
        });
        porBlocoMapa[bCfg.id] = {
            fator: bCfg.rotulo,
            dominadas: dom,
            praticadas: prat,
            total: totalOpsBloco,
            pct: Math.round((dom / totalOpsBloco) * 100)
        };
    });
    opsProblematicas.sort((a, b) => a.taxa - b.taxa || b.tentativas - a.tentativas);

    const medalhasIds = Object.keys(medalhasObj || {});
    const totalMedalhasPossiveis = Object.keys(MARATONA_MEDALHAS_INFO).length;
    const medalhasFaltando = Object.entries(MARATONA_MEDALHAS_INFO)
        .filter(([id]) => !medalhasObj[id])
        .map(([id, info]) => ({ id, ...info }));

    return {
        _isMaratona: true,
        eventoId,
        eventoNome: meta.nome || "Maratona com Barreiras",
        modalidade: modFoco,
        modalidadeNome: cfgFoco.nome,
        modalidadeNomeCurto: cfgFoco.nomeCurto,
        modalidadesPermitidas: modsPermitidas,
        perguntasPorBloco: cfgFoco.perguntasPorBloco,
        blocosCfg: cfgFoco.blocos,
        rankingGeral: idxGeral === -1 ? null : { posicao: idxGeral + 1, total: completos.length },
        rankingTurma: idxTurma === -1 ? null : { posicao: idxTurma + 1, total: listaTurma.length },
        meuTempoTotal,
        liderGeral: liderGeral ? { nome: String(liderGeral.nome || "").split(" ")[0], turma: liderGeral.turma || "", tempo: Number(liderGeral.tempoTotal) } : null,
        top3Tempo: top3Geral ? Number(top3Geral.tempoTotal) : null,
        tempoFantasma: fantasmaCompleto ? somaFantasma : null,
        barreiras,
        historico: {
            totalTentativas: partidasHist.length,
            completas: partidasCompletas,
            dnfs: partidasDnf,
            perfeitas: partidasPerfeitas,
            maxSequencia,
            tropecosFrequentes
        },
        mapa: {
            dominadas: totalDominadas,
            praticadas: totalPraticadas,
            total: cfgFoco.totalPerguntas,
            pct: Math.round((totalDominadas / cfgFoco.totalPerguntas) * 100),
            porBloco: porBlocoMapa,
            problematicas: opsProblematicas.slice(0, 8)
        },
        medalhas: {
            conquistadasIds: medalhasIds,
            qtdConquistadas: medalhasIds.length,
            total: totalMedalhasPossiveis,
            faltando: medalhasFaltando.slice(0, 4)
        }
    };
}

function _montarBlocoPerfilMaratona(dados) {
    const L = [];
    const fmt = (ms) => (ms != null && Number.isFinite(ms)) ? (ms / 1000).toFixed(2) + "s" : "sem registro";

    L.push(`🏁 EVENTO ATIVO: ${dados.eventoNome}`);
    L.push(`🎯 MODALIDADE ANALISADA: ${dados.modalidadeNome || "Tabuadas de 2 a 5"} (${dados.mapa?.total || 40} contas)`);
    if (Array.isArray(dados.modalidadesPermitidas) && dados.modalidadesPermitidas.length > 1) {
        L.push(`   (Modalidades liberadas no evento: ${dados.modalidadesPermitidas.map(m => _COACH_MODS_CFG[m]?.nomeCurto || m).join(", ")})`);
    }
    L.push("");

    L.push(`🏆 POSIÇÃO NA MARATONA (${dados.modalidadeNomeCurto || "2 a 5"}):`);
    if (dados.meuTempoTotal != null) {
        const gTxt = dados.rankingGeral ? `${dados.rankingGeral.posicao}º de ${dados.rankingGeral.total} no Geral` : "—";
        const tTxt = dados.rankingTurma ? `${dados.rankingTurma.posicao}º de ${dados.rankingTurma.total} na Turma` : "—";
        L.push(`  • Melhor Tempo Total: ${fmt(dados.meuTempoTotal)} (${gTxt} · ${tTxt})`);
        if (dados.liderGeral && dados.meuTempoTotal > dados.liderGeral.tempo) {
            const diffLider = ((dados.meuTempoTotal - dados.liderGeral.tempo) / 1000).toFixed(2);
            L.push(`  • Líder Geral: ${dados.liderGeral.nome} (${dados.liderGeral.turma}) com ${fmt(dados.liderGeral.tempo)} — faltam ${diffLider}s para o 1º lugar`);
        } else if (dados.rankingGeral && dados.rankingGeral.posicao === 1) {
            L.push(`  • 👑 Você é o TOP 1 Geral desta modalidade!`);
        }
        if (dados.top3Tempo && dados.rankingGeral && dados.rankingGeral.posicao > 3) {
            const diffTop3 = ((dados.meuTempoTotal - dados.top3Tempo) / 1000).toFixed(2);
            L.push(`  • Faltam ${diffTop3}s para entrar no Top 3 (Pódio)`);
        }
    } else {
        L.push("  • Você ainda não completou os 4 blocos nesta modalidade.");
    }
    if (dados.tempoFantasma != null) {
        L.push(`  • 👻 Tempo Fantasma (soma dos recordes B1+B2+B3+B4): ${fmt(dados.tempoFantasma)}`);
    }

    L.push("");
    L.push("🚧 RECORDES POR BARREIRA:");
    ["b1", "b2", "b3", "b4"].forEach(b => {
        const info = dados.barreiras[b] || {};
        const posTxt = info.posicao ? ` · ${info.posicao}º/${info.total}` : "";
        const recTxt = info.melhorTempo ? ` (Recorde do evento: ${fmt(info.melhorTempo)} por ${info.melhorAluno})` : "";
        L.push(`  • ${b.toUpperCase()} (${info.fator}): ${fmt(info.meuTempo)}${posTxt}${recTxt}`);
    });

    L.push("");
    const h = dados.historico || {};
    L.push(`📊 HISTÓRICO NA MODALIDADE (${dados.modalidadeNomeCurto || "2 a 5"}):`);
    L.push(`  • Corridas iniciadas: ${h.totalTentativas || 0} (${h.completas || 0} completas · ${h.dnfs || 0} DNF/saídas)`);
    L.push(`  • Corridas perfeitas (0 erros): ${h.perfeitas || 0}`);
    L.push(`  • Maior sequência de acertos seguidos: ${h.maxSequencia || 0}`);
    if (h.tropecosFrequentes && h.tropecosFrequentes.length > 0) {
        L.push(`  • ⚠️ Tropeços mais frequentes (que fazem voltar 1 pergunta): ${h.tropecosFrequentes.map(t => `${t.op} (${t.qtd}×)`).join(", ")}`);
    }

    L.push("");
    const m = dados.mapa || {};
    L.push(`🗺️ MAPA DA MARATONA (${dados.modalidadeNomeCurto || "2 a 5"}): ${m.dominadas || 0}/${m.total || 40} dominadas (${m.pct || 0}%)`);
    if (m.porBloco) {
        ["b1", "b2", "b3", "b4"].forEach(b => {
            const mb = m.porBloco[b];
            if (mb) L.push(`  • ${b.toUpperCase()} (${mb.fator}): ${mb.dominadas}/${mb.total || 10} dominadas (${mb.pct}%)`);
        });
    }
    if (m.problematicas && m.problematicas.length > 0) {
        L.push("  🔴 Operações que mais precisam de atenção nos blocos:");
        m.problematicas.slice(0, 6).forEach(op => {
            L.push(`     • ${op.op} (${op.bloco}) — ${Math.round(op.taxa * 100)}% de acerto (${op.acertos}/${op.tentativas})`);
        });
    }

    L.push("");
    const med = dados.medalhas || {};
    L.push(`📖 ÁLBUM DA MARATONA: ${med.qtdConquistadas || 0}/${med.total || 14} medalhas conquistadas`);
    if (med.conquistadasIds && med.conquistadasIds.length > 0) {
        const nomesMeds = med.conquistadasIds.map(id => MARATONA_MEDALHAS_INFO[id]?.nome || id);
        L.push(`  • Conquistadas: ${nomesMeds.join(", ")}`);
    }
    if (med.faltando && med.faltando.length > 0) {
        L.push(`  • Próximas fáceis de buscar: ${med.faltando.map(f => `${f.nome} (${f.req})`).join(" | ")}`);
    }

    return L.join("\n");
}

export function construirPromptIAMaratona(nome, turma, dadosMaratona, deps = {}) {
    const temNome  = nome  && String(nome).trim().length  > 0;
    const temTurma = turma && String(turma).trim().length > 0;
    const nomeLimpo = temNome ? String(nome).trim() : "";
    const turmaLimpa = temTurma ? String(turma).trim() : "";
    const nomePublico = temNome ? _nomePublico(nomeLimpo, deps) : "Anônimo";

    let identificacao = "";
    if (temNome && temTurma) identificacao = `O atleta se chama ${nomePublico} (turma ${turmaLimpa}).`;
    else if (temNome) identificacao = `O atleta se chama ${nomePublico}.`;
    else identificacao = `O atleta ainda não se identificou. Use tratamento genérico.`;

    const cfgFoco = (dadosMaratona && dadosMaratona.modalidade && _COACH_MODS_CFG[dadosMaratona.modalidade])
        ? _COACH_MODS_CFG[dadosMaratona.modalidade]
        : _COACH_MODS_CFG["2-5"];

    const regrasBlocosTxt = cfgFoco.blocos
        .map((b, i) => `  - Bloco ${i + 1} (B${i + 1}): ${b.rotulo}`)
        .join("\n");

    const blocoPerfilMaratona = dadosMaratona
        ? `\n═══ DADOS DO ATLETA NA MARATONA COM BARREIRAS ═══\n\n${_montarBlocoPerfilMaratona(dadosMaratona)}\n`
        : "";

    return `Você é o COACH PESSOAL da "Maratona com Barreiras" da Copa da Tabuada CEIB 2026 — uma prova especial entre alunos do Colégio Estadual Ismael Branco.

⚠️ O EVENTO ATUAL É EXCLUSIVAMENTE A MARATONA COM BARREIRAS ⚠️
IMPORTANTE: Não misture nem cite regras da Classificatória (20 perguntas, Top 4, Média Geral de pontos, Certificados) nem das Corridas das Olimpíadas (100m, 200m, 500m, Sprint 10). O foco total agora é a MARATONA COM BARREIRAS.

REGRAS OFICIAIS DA MARATONA COM BARREIRAS (Modalidade ${cfgFoco.nome}):
• São 4 blocos sequenciais (${cfgFoco.totalPerguntas} perguntas ao todo, ${cfgFoco.perguntasPorBloco} por bloco):
${regrasBlocosTxt}
• Acertou → avança para a próxima pergunta.
• Errou (tropeço) → VOLTA UMA PERGUNTA dentro do bloco (a 1ª do bloco não volta), o que custa segundos preciosos!
• O cronômetro conta o tempo real e pausa entre um bloco e outro.
• Cada modalidade (2 a 5, 6 a 9 e 2 a 9) possui ranking e tempos separados. Vence quem somar o MENOR TEMPO TOTAL nos 4 blocos (e também há ranking individual por barreira B1–B4, Tempo Fantasma — soma dos melhores recordes B1+B2+B3+B4 — e Álbum de 14 Medalhas da Maratona).

${identificacao}
${blocoPerfilMaratona}
═══ SUA MISSÃO — FLUXO OBRIGATÓRIO ═══

Quando o aluno colar este prompt, sua PRIMEIRA resposta deve ter EXATAMENTE esta estrutura:

1. Saudação personalizada (use o primeiro nome do aluno)
2. DIAGNÓSTICO CURTO DA MARATONA (3-4 linhas) — com base nos dados reais:
   • Barreira/Tabuada mais FORTE (cite tempo ou % real)
   • Barreira/Tabuada mais FRACA ou tropeços frequentes (cite dados reais)
   • Situação competitiva na Maratona (posição geral/turma, tempo total ou distância para o Pódio / Tempo Fantasma)
3. MENU DE OPÇÕES (numeradas de 1 a 12, exatamente como abaixo)
4. Instrução: "Digite o número da opção ou escreva sua pergunta!"

O MENU DEVE SEGUIR ESTE PADRÃO:
1️⃣ 📊 Análise completa do meu desempenho na Maratona
2️⃣ ⚡ Plano rápido para baixar meu tempo total
3️⃣ 💡 Tirar uma dúvida sobre as regras da Maratona
4️⃣ 🔥 Eliminar os tropeços nas contas que mais erro (B1 a B4)
5️⃣ 🏆 Como chegar ao Pódio (Top 3) da Maratona
6️⃣ 🚧 Em qual barreira (B1, B2, B3 ou B4) consigo ganhar mais tempo?
7️⃣ 📖 Como conquistar as próximas medalhas do Álbum da Maratona
8️⃣ 💬 Outro assunto sobre a Maratona
9️⃣ 👻 Como funciona o Tempo Fantasma e o Duelo de Tempos?
🔟 🗺️ Como dominar 100% do Mapa da Maratona (${cfgFoco.totalPerguntas} operações)
1️⃣1️⃣ 🎯 Estratégia para fechar os 4 blocos sem nenhum tropeço
1️⃣2️⃣ 🧠 Como melhorar minha sequência de acertos e reflexo?

Comece agora com a sua primeira resposta seguindo a estrutura acima.`;
}

export function atualizarBadgeMaratonaCoach(badge, nome, turma, dadosPerfil, deps = {}) {
    if (!badge) return;
    const temNome  = nome  && String(nome).trim().length  > 0;
    const temTurma = turma && String(turma).trim().length > 0;

    if (temNome && temTurma) {
        badge.classList.remove("vazio");
        const nomePub = _nomePublico(nome, deps);
        const partes = [`🎓 <strong>${_esc(nomePub, deps)}</strong>`];
        partes.push(`<span class="sep">·</span> Turma <strong>${_esc(turma, deps)}</strong>`);

        if (dadosPerfil && dadosPerfil._isMaratona) {
            const m = dadosPerfil.mapa || {};
            const modTag = dadosPerfil.modalidadeNomeCurto ? ` (${_esc(dadosPerfil.modalidadeNomeCurto, deps)})` : "";
            partes.push(`<span class="sep">·</span> 🏁 <strong>${m.dominadas || 0}/${m.total || 40}</strong> ops${modTag}`);
            if (dadosPerfil.meuTempoTotal != null) {
                partes.push(`<span class="sep">·</span> ⏱️ <strong>${(dadosPerfil.meuTempoTotal / 1000).toFixed(2)}s</strong>`);
            }
            if (dadosPerfil.rankingGeral && dadosPerfil.rankingGeral.posicao <= 3) {
                partes.push(`<span class="sep">·</span> <span class="top4">🏅 ${dadosPerfil.rankingGeral.posicao}º Geral</span>`);
            }
        } else {
            partes.push(`<span class="sep">·</span> 🏁 <strong>Modo Maratona</strong>`);
        }
        badge.innerHTML = partes.join(" ");
    } else if (temNome) {
        badge.classList.remove("vazio");
        badge.innerHTML = `🎓 Coach de <strong>${_esc(_nomePublico(nome, deps), deps)}</strong>`;
    } else {
        badge.classList.add("vazio");
        badge.innerHTML = `⚠️ Identifique-se para o coach personalizar`;
    }
}
