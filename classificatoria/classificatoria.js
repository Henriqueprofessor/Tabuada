// ═══════════════════════════════════════════════════════════════════════
// classificatoria/classificatoria.js · Copa da Tabuada CEIB 2026
// Módulo autônomo da Etapa Classificatória (HTML + Lógica completa).
// Comunica-se com o Core (index.html) via window.copaApp.
// ═══════════════════════════════════════════════════════════════════════

(function () {
    "use strict";

    // ▼▼▼ [CL.01] Injeção de Templates HTML (Home, Telas, Painel e Modais)
    function montarDOMClassificatoria() {
        // 1) Slots superiores da Home (Alertas, Countdown 24h, Pré-evento)
        const homeTopHost = document.getElementById("classificatoria-home-top-host");
        if (homeTopHost && !homeTopHost.dataset.montado) {
            homeTopHost.dataset.montado = "1";
            homeTopHost.innerHTML = `
                <div id="alerta-foco-absoluto-container"></div>
                <div id="countdown-final-container" class="hidden"></div>
                <section id="hero-pre-evento" class="hero-pre-evento hidden" aria-labelledby="titulo-pre-evento">
                    <div class="hero-pre-evento-kicker">🚀 A COPA VAI COMEÇAR</div>
                    <h2 id="titulo-pre-evento">Prepare-se! A Copa começa em:</h2>
                    <p>A etapa classificatória ainda não iniciou. Aproveite o <strong>Modo Treino Livre</strong> para aquecer — suas partidas de treino <strong>não contam</strong> para a classificação.</p>
                    <div class="countdown-grid" aria-label="Contagem regressiva para o início da Copa">
                        <div class="countdown-bloco"><span class="countdown-num" id="cd-dias">00</span><span class="countdown-label">dias</span></div>
                        <div class="countdown-bloco"><span class="countdown-num" id="cd-horas">00</span><span class="countdown-label">horas</span></div>
                        <div class="countdown-bloco"><span class="countdown-num" id="cd-min">00</span><span class="countdown-label">min</span></div>
                        <div class="countdown-bloco"><span class="countdown-num" id="cd-seg">00</span><span class="countdown-label">seg</span></div>
                    </div>
                </section>
            `;
        }

        // 2) Telas exclusivas da Classificatória
        const telasHost = document.getElementById("classificatoria-host");
        if (telasHost && !telasHost.dataset.montado) {
            telasHost.dataset.montado = "1";
            telasHost.innerHTML = `
                <!-- Hall da Fama -->
                <div id="tela-hall-fama" class="card hidden">
                    <h2 class="card-titulo-com-ajuda">
                        <span>🏆 Hall da Fama</span>
                        <button type="button" id="btn-como-funciona-hall" class="btn-como-funciona-inline" onclick="abrirModalComoFuncionaHall()" aria-haspopup="dialog" aria-controls="modal-explicacao-hall" aria-label="Como funciona o Hall da Fama" title="Como funciona?">?</button>
                    </h2>
                    <p class="subtitulo" style="text-align:left;">Os maiores destaques da Copa em cada categoria. Só entram alunos com pelo menos <strong>1 partida registrada</strong>.</p>
                    <div id="hall-fama-conteudo" class="hall-fama-grid">
                        <div class="desempenho-loading">⏳ Carregando os destaques da Copa...</div>
                    </div>
                    <button onclick="mostrarTela('tela-mais')" class="botao-secundario" style="margin-top:14px;">⬅️ Voltar</button>
                    <button onclick="mostrarTela('tela-inicial')" class="botao-verde" style="margin-top:10px;">🏠 Início</button>
                </div>

                <!-- Preparação -->
                <div id="tela-preparacao" class="card hidden">
                    <h2>🏁 Preparação para a Classificatória</h2>
                    <div id="preparacao-conteudo" style="margin: 20px 0;"></div>
                    <p class="nota-calculadora">🧮 <strong>Calculadora permitida!</strong> Nesta fase, você pode usar calculadora para conferir suas respostas. O foco é a <strong>velocidade de raciocínio</strong>, não a aritmética manual.</p>
                    <button id="btn-comecar-partida" class="botao-verde">🎮 Começar Partida</button>
                    <button onclick="mostrarTela('tela-single')" class="botao-secundario" style="margin-top:10px;">⬅️ Voltar e alterar dados</button>
                </div>

                <!-- Jogo (20 perguntas) -->
                <div id="tela-jogo" class="card hidden">
                    <div class="jogo-cabecalho">
                        <span class="jogo-titulo-turma" id="cabecalho-turma">CLASSIFICATÓRIA — TURMA ---</span>
                        <span class="jogo-pontos-destaque" id="cabecalho-pontos">0 pts</span>
                    </div>
                    <div class="pergunta-info-destaque" id="info-pergunta-destaque">Pergunta 1 de 20</div>
                    <div class="barra-progresso-perguntas" id="barra-progresso-perguntas"></div>
                    <div id="barra-tempo"><div id="progresso"></div></div>
                    <div class="f1-barra-wrap" id="f1-barra-wrap" aria-live="polite" aria-label="Projeção F1">
                        <div class="f1-barra-track"><div class="f1-barra-fill f1-cinza" id="f1-barra-fill" style="width:0%"></div></div>
                        <span class="f1-barra-txt" id="f1-barra-txt">Projeção: — pts</span>
                    </div>
                    <div id="pergunta">X x Y = ?</div>
                    <div class="lista-opcoes">
                        <button class="btn-opcao" onclick="verificarResposta(this)"></button>
                        <button class="btn-opcao" onclick="verificarResposta(this)"></button>
                        <button class="btn-opcao" onclick="verificarResposta(this)"></button>
                        <button class="btn-opcao" onclick="verificarResposta(this)"></button>
                    </div>
                    <div id="dica-resposta" class="hidden"></div>
                    <div class="rodape-jogo">
                        <div class="rodape-info">
                            <span id="rodape-acertos">✅ Acertos: 0</span>
                            <span id="rodape-sequencia">🔥 Sequência: <span class="seq-destaque">0</span></span>
                        </div>
                        <button id="btn-encerrar-tentativa" class="btn-encerrar-discreto hidden" onclick="forcarFinalizacao()" title="Encerrar tentativa atual">✕ Encerrar tentativa</button>
                    </div>
                </div>

                <!-- Resultado -->
                <div id="tela-resultado" class="card hidden">
                    <h2 id="resultado-titulo">Resultado</h2>
                    <p id="feedback-pontos"></p>
                    <div id="cards-comparacao-resultado"></div>
                    <div id="alerta-proximidade-container"></div>
                    <div id="card-classificacao-container"></div>
                    <div class="resumo-resultado">
                        <div><strong>Turma:</strong> <span id="resumo-turma"></span></div>
                        <div><strong>Modalidade:</strong> <span id="resumo-modalidade"></span></div>
                        <div><strong>Acertos desta tentativa:</strong> <span id="resumo-acertos"></span></div>
                        <div><strong>Erros:</strong> <span id="resumo-erros"></span></div>
                        <div><strong>Tempo médio dos acertos:</strong> <span id="resumo-tempo"></span></div>
                        <div><strong>Seu melhor tempo médio dos acertos:</strong> <span id="resumo-melhor-media">-- s</span></div>
                        <div><strong>Tempo médio dos acertos da turma:</strong> <span id="resumo-media-turma">-- s</span></div>
                        <div><strong>Maior sequência:</strong> <span id="resumo-sequencia"></span></div>
                        <div><strong>Status:</strong> <span id="resumo-status"></span></div>
                    </div>
                    <div id="feedback-ranking-container" class="feedback-ranking"></div>
                    <div id="ranking-turmas-resultado-container"></div>
                    <div id="mapa-tabuadas-container"></div>
                    <div id="acoes-resultado-container" class="acoes-resultado duas-colunas">
                        <button id="btn-jogar-novamente" class="botao-verde hidden" onclick="jogarNovamente()">🎮 Jogar novamente</button>
                        <button id="btn-trocar-modalidade" class="botao-desempenho hidden" onclick="voltarEscolherModalidade()">🔄 Trocar modalidade</button>
                        <button id="btn-treinar-novamente" class="botao-treino hidden" onclick="iniciarTreinoDaTelaResultado()">🎯 Treinar focos</button>
                        <button id="btn-compartilhar" class="btn-share hidden" onclick="compartilharResultado()">📤 Compartilhar</button>
                    </div>
                    <button onclick="mostrarTela('tela-inicial')" class="botao-verde" style="margin-top:10px;">🏠 Início</button>
                </div>

                <!-- Perfil / Mapa de Tabuadas & Conquistas -->
                <div id="tela-perfil" class="card hidden">
                    <h2>🗺️ Mapa de Tabuadas &amp; Conquistas</h2>
                    <p class="subtitulo" style="text-align:left;">Digite o nome e a turma para ver o perfil completo do aluno: estatísticas, medalhas conquistadas, progresso e mapa de tabuadas.</p>
                    <div id="perfil-busca-form">
                        <label for="perfil-nome">Nome do aluno</label>
                        <div class="autocomplete-wrap">
                            <input type="text" id="perfil-nome" placeholder="Nome completo do aluno" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="perfil-autocomplete">
                            <div id="perfil-autocomplete" class="autocomplete-lista hidden" role="listbox" aria-label="Sugestões de nomes de alunos"></div>
                        </div>
                        <label for="perfil-turma">Turma</label>
                        <select id="perfil-turma">
                            <option value="">Selecione a turma</option>
                            <option value="901">901</option><option value="1001">1001</option><option value="1002">1002</option>
                            <option value="1003">1003</option><option value="1004">1004</option><option value="2001">2001</option>
                            <option value="2002">2002</option><option value="2003">2003</option><option value="3001">3001</option><option value="3002">3002</option>
                        </select>
                        <button onclick="carregarPerfil()" class="botao-verde">🔍 Ver perfil</button>
                    </div>
                    <div id="perfil-atalho-meu" class="perfil-atalho-meu hidden">
                        <button class="botao-atalho-perfil" onclick="preencherPerfilComMeusDados()">👤 Ver meus dados</button>
                    </div>
                    <div id="perfil-conteudo" class="hidden">
                        <h3 class="desempenho-secao-titulo" style="margin-top:18px;">📊 Estatísticas</h3>
                        <div class="resumo-resultado">
                            <div><strong>🏆 Melhor pontuação:</strong> <span id="perfil-melhor-pontos">—</span></div>
                            <div><strong>🎯 Média de acertos:</strong> <span id="perfil-media-acertos">—</span></div>
                            <div><strong>⚡ Melhor tempo médio:</strong> <span id="perfil-melhor-tempo">—</span></div>
                            <div><strong>🎮 Total de partidas:</strong> <span id="perfil-total-partidas">—</span></div>
                            <div><strong>🔥 Melhor sequência:</strong> <span id="perfil-melhor-sequencia">—</span></div>
                            <div><strong>📋 Status na turma:</strong> <span id="perfil-melhor-status">—</span></div>
                        </div>
                        <div class="perfil-conquistas-secao" style="margin-top:24px;">
                            <h3 class="secao-titulo">🏅 Medalhas conquistadas</h3>
                            <div id="perfil-conquistas" class="conquistas-grid"></div>
                        </div>
                        <div class="perfil-conquistas-secao">
                            <h3 class="secao-titulo">📈 Em progresso</h3>
                            <div id="perfil-conquistas-progresso" class="conquistas-grid"></div>
                        </div>
                        <h3 class="desempenho-secao-titulo" style="margin-top:24px;">🗺️ Mapa de Tabuadas</h3>
                        <div id="perfil-mapa"></div>
                    </div>
                    <button onclick="mostrarTela('tela-inicial')" class="botao-verde" style="margin-top:14px;">🏠 Início</button>
                    <button onclick="mostrarTela('tela-mais')" class="botao-secundario" style="margin-top:10px;">⬅️ Voltar</button>
                </div>

                <!-- Desempenho -->
                <div id="tela-desempenho" class="card hidden">
                    <h2 class="card-titulo-com-ajuda">
                        <span>📊 Desempenho</span>
                        <button type="button" id="btn-como-funciona-desempenho" class="btn-como-funciona-inline" onclick="abrirModalComoFuncionaDesempenho()" aria-haspopup="dialog" aria-controls="modal-explicacao-desempenho" aria-label="Como funciona o Desempenho" title="Como funciona?">?</button>
                    </h2>
                    <div id="desempenho-identificacao">
                        <p class="subtitulo" style="text-align:left;" id="desempenho-identificacao-texto">Digite o nome do aluno para ver a trajetória:</p>
                        <div class="autocomplete-wrap">
                            <input type="text" id="desempenho-nome" placeholder="Nome do aluno" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="desempenho-autocomplete">
                            <div id="desempenho-autocomplete" class="autocomplete-lista hidden" role="listbox" aria-label="Sugestões de nomes de alunos"></div>
                        </div>
                        <select id="desempenho-turma">
                            <option value="">Selecione a turma</option>
                            <option value="901">901</option><option value="1001">1001</option><option value="1002">1002</option>
                            <option value="1003">1003</option><option value="1004">1004</option><option value="2001">2001</option>
                            <option value="2002">2002</option><option value="2003">2003</option><option value="3001">3001</option><option value="3002">3002</option>
                        </select>
                        <button onclick="carregarMeuDesempenho()" class="botao-verde">🔍 Ver desempenho</button>
                    </div>
                    <div id="desempenho-conteudo" class="hidden">
                        <div class="desempenho-cabecalho">
                            <div class="desempenho-cabecalho-esq">
                                <span class="desempenho-aluno-nome" id="desempenho-nome-curr">—</span>
                                <span class="desempenho-aluno-turma">Turma <span id="desempenho-turma-curr">—</span></span>
                            </div>
                            <span class="desempenho-cabecalho-emoji">🎓</span>
                        </div>
                        <div id="desempenho-cert-container"></div>
                        <h3 class="desempenho-secao-titulo" style="margin-top:16px;">🎓 Meus Certificados</h3>
                        <div id="desempenho-certificados-container" class="certificados-container">
                            <div class="desempenho-loading">⏳ Carregando certificados…</div>
                        </div>
                        <button onclick="abrirMeuProgresso()" class="botao-desempenho" style="margin:0 0 20px;">📈 Ver progresso detalhado dos certificados →</button>
                        <div id="desempenho-destaque" class="desempenho-destaque-wrap">
                            <div class="desempenho-destaque-titulo"><span class="em">🏅</span> Seu destaque</div>
                            <div class="desempenho-loading">⏳ Calculando seu destaque…</div>
                        </div>
                        <div class="desempenho-filtros">
                            <button class="desempenho-filtro-btn ativa" data-mod="todas" onclick="mudarModalidadeDesempenho('todas')">📚 Todas</button>
                            <button class="desempenho-filtro-btn" data-mod="2-5" onclick="mudarModalidadeDesempenho('2-5')">Tabuadas 2-5</button>
                            <button class="desempenho-filtro-btn" data-mod="6-9" onclick="mudarModalidadeDesempenho('6-9')">Tabuadas 6-9</button>
                            <button class="desempenho-filtro-btn" data-mod="0-10" onclick="mudarModalidadeDesempenho('0-10')">Tabuadas 1-10</button>
                        </div>
                        <h3 class="desempenho-secao-titulo">📈 Estatísticas</h3>
                        <div id="desempenho-stats" class="desempenho-stats-grid"></div>
                        <h3 class="desempenho-secao-titulo" style="margin-top:24px;">📈 Evolução</h3>
                        <div class="desempenho-chart-wrap">
                            <div id="desempenho-chart"></div>
                            <div id="desempenho-tooltip" class="desempenho-tooltip"></div>
                            <div class="desempenho-chart-legenda">
                                <span class="legenda-item"><span class="legenda-cor azul"></span> Pontuação</span>
                                <span class="legenda-item"><span class="legenda-cor tracejada"></span> Média</span>
                                <span class="legenda-item"><span class="legenda-cor dourada"></span> Recorde pessoal</span>
                            </div>
                        </div>
                        <h3 class="desempenho-secao-titulo" style="margin-top:24px;">🏫 Posição na turma</h3>
                        <div id="desempenho-turma-container" class="desempenho-turma-wrap"><div class="desempenho-loading">⏳ Calculando posição na turma…</div></div>
                        <h3 class="desempenho-secao-titulo" style="margin-top:24px;">🏁 Evolução no ranking</h3>
                        <div id="desempenho-evolucao" class="desempenho-evolucao-wrap"><div class="desempenho-loading">⏳ Calculando trajetória…</div></div>
                        <h3 class="desempenho-secao-titulo" style="margin-top:24px;">📋 Histórico completo</h3>
                        <div id="desempenho-historico" class="desempenho-historico-wrap"><div class="desempenho-loading">⏳ Carregando histórico…</div></div>
                        <p class="desempenho-nota-rodape">💡 Estas estatísticas consideram todas as partidas oficiais. A modalidade "Todas" soma o desempenho em 2-5, 6-9 e 1-10.</p>
                    </div>
                    <div id="desempenho-maratona-historico-container" class="hidden" style="margin-top:24px;"></div>
                    <div id="desempenho-vazio" class="hidden">
                        <div class="desempenho-empty-state">
                            <span class="desempenho-empty-icone">🎯</span>
                            <h3>Este aluno ainda não jogou nenhuma partida</h3>
                            <p>As estatísticas aparecem aqui conforme ele joga.</p>
                            <button onclick="mostrarTela('tela-inicial')" class="botao-verde">🏠 Voltar ao início</button>
                        </div>
                    </div>
                    <button onclick="abrirBuscarAlunoComMeusDados()" class="botao-link-cruzado">🗺️ Ver mapa de tabuadas e conquistas →</button>
                    <button onclick="mostrarTela('tela-inicial')" class="botao-verde" style="margin-top:10px;">🏠 Voltar ao início</button>
                </div>

                <!-- Álbum -->
                <div id="tela-album" class="card hidden">
                    <div id="album-capa-view" class="album-view">
                        <div class="album-capa" id="album-capa-card">
                            <span class="album-capa-medalha">🏆</span>
                            <span class="album-capa-linha"></span>
                            <h1 class="album-capa-titulo">ÁLBUM DE CONQUISTAS</h1>
                            <p class="album-capa-sub">Copa Tabuada CEIB 2026</p>
                            <div class="album-capa-info" id="album-capa-info">
                                <span class="rot">👤 Aluno</span><span class="val" id="album-capa-nome">—</span>
                                <span class="rot">🏫 Turma</span><span class="val" id="album-capa-turma">—</span>
                            </div>
                            <div class="album-capa-prog">
                                <div class="rotulo"><span>🏅 Medalhas coladas</span><span class="num" id="album-capa-prog-num">0 / 0</span></div>
                                <div class="trilha"><div class="fill" id="album-capa-prog-fill" style="width:0%"></div></div>
                            </div>
                            <button class="album-capa-botao" id="album-btn-abrir" onclick="abrirAlbumConteudo()">Abrir Álbum →</button>
                            <div class="album-capa-rodape">
                                <span id="album-capa-estrelas">⭐ 0 estrelas</span>
                                <button class="voltar-inicio" onclick="mostrarTela('tela-inicial')">🏠 Início</button>
                            </div>
                        </div>
                    </div>
                    <div id="album-conteudo-view" class="album-view hidden">
                        <div class="album-bar-voltar">
                            <button class="album-btn-voltar-capa" onclick="abrirAlbumCapa()">← Voltar à capa</button>
                            <button class="album-btn-voltar-capa" onclick="mostrarTela('tela-inicial')">🏠 Início</button>
                        </div>
                        <div id="album-header"></div>
                        <div id="album-patente-banner-container"></div>
                        <div id="album-certificados-container"></div>
                        <div id="album-filtros"></div>
                        <div id="album-conteudo"></div>
                        <div style="margin-top: 28px; padding-top: 16px; border-top: 1px dashed var(--border-neon); text-align: center;">
                            <button class="album-btn-voltar-capa" style="width: 100%; justify-content: center; padding: 16px; font-size: 15px; background: rgba(34, 211, 238, 0.1); color: var(--neon-cyan); border-color: var(--neon-cyan);" onclick="mostrarTela('tela-inicial')">🏠 Voltar para o Início</button>
                        </div>
                    </div>
                </div>

                <!-- Meu Progresso -->
                <div id="tela-meu-progresso" class="card hidden">
                    <h2 class="card-titulo-com-ajuda esquerda">
                        <span>📈 Meu Progresso</span>
                        <button type="button" id="btn-como-funciona-progresso" class="btn-como-funciona-inline" onclick="abrirModalComoFuncionaProgresso()" aria-haspopup="dialog" aria-controls="modal-explicacao-progresso" aria-label="Como funciona o Meu Progresso" title="Como funciona?">?</button>
                    </h2>
                    <div id="meu-progresso-conteudo">
                        <div class="desempenho-loading" style="padding:40px 20px;text-align:center;color:var(--text-muted);">⏳ Carregando seu progresso…</div>
                    </div>
                    <button onclick="mostrarTela('tela-desempenho')" class="botao-secundario" style="margin-top:10px;">⬅️ Voltar ao desempenho</button>
                    <button onclick="mostrarTela('tela-inicial')" class="botao-verde" style="margin-top:10px;">🏠 Início</button>
                </div>

                <!-- Aprender -->
                <div id="tela-aprender" class="card hidden" style="background:transparent;box-shadow:none;padding:0;">
                    <div class="aprender-tela" id="aprender-conteudo"></div>
                </div>
            `;
        }

        // 3) Sub-painéis da Classificatória no Painel do Professor
        const pGestao = document.getElementById("painel-classificatoria-gestao-host");
        if (pGestao && !pGestao.dataset.montado) {
            pGestao.dataset.montado = "1";
            pGestao.innerHTML = `
                <div class="senha-container">
                    <h4 style="margin-top:0;">📅 Ciclo da Etapa Classificatória</h4>
                    <div id="painel-etapa-conteudo"><div class="desempenho-loading">⏳ Carregando…</div></div>
                </div>
                <div class="senha-container">
                    <h4 style="margin-top:0;">📊 Evento com início e fim</h4>
                    <p style="font-size:11.5px;color:#6c757d;margin:0 0 10px 0;line-height:1.5;">Inicie um evento para acompanhar <strong>partidas oficiais, treinos, acessos, acertos, erros e alunos participando por dia</strong>. Os contadores começam <strong>do zero</strong> quando você clicar em "Iniciar evento". Você pode encerrar quando quiser e exportar tudo em CSV.</p>
                    <div id="painel-evento-conteudo"><div class="desempenho-loading">⏳ Carregando dados do evento…</div></div>
                </div>
                <div class="senha-container">
                    <h4 style="margin-top:0;">🗳️ Votação da Etapa</h4>
                    <div id="painel-votacao-conteudo" style="font-size:13px;line-height:1.6;text-align:left;"></div>
                </div>
            `;
        }

        const pAnalise = document.getElementById("painel-classificatoria-analise-host");
        if (pAnalise && !pAnalise.dataset.montado) {
            pAnalise.dataset.montado = "1";
            pAnalise.innerHTML = `
                <div class="senha-container">
                    <h4 style="margin-top:0;">📈 Alunos em destaque</h4>
                    <p style="font-size:11.5px;color:#6c757d;margin:0 0 10px 0;line-height:1.5;">Insight pedagógico — quem evoluiu mais, quem tem melhor precisão e quem mais jogou desde o início da etapa. Considera alunos com <strong>mínimo de 3 partidas</strong>.</p>
                    <label for="destaque-filtro-turma" style="display:block;font-weight:600;font-size:12.5px;margin-bottom:4px;">Turma</label>
                    <select id="destaque-filtro-turma" onchange="renderizarDestaquesPainel()">
                        <option value="todas">🌍 Todas as turmas</option>
                        <option value="901">901</option><option value="1001">1001</option><option value="1002">1002</option>
                        <option value="1003">1003</option><option value="1004">1004</option><option value="2001">2001</option>
                        <option value="2002">2002</option><option value="2003">2003</option><option value="3001">3001</option><option value="3002">3002</option>
                    </select>
                    <div id="destaques-painel-conteudo" style="margin-top:12px;"><div class="desempenho-loading">⏳ Carregando destaques…</div></div>
                </div>
                <div class="senha-container">
                    <h4 style="margin-top:0;">🗺️ Ranking de Domínio do Mapa</h4>
                    <p style="font-size:11.5px;color:#6c757d;margin:0 0 10px 0;line-height:1.5;">Mostra o percentual do mapa completo (operações verdes) de cada aluno, ordenado do maior para o menor.</p>
                    <label for="ranking-mapa-filtro-turma" style="display:block;font-weight:600;font-size:12.5px;margin-bottom:4px;">Turma</label>
                    <select id="ranking-mapa-filtro-turma" onchange="renderizarRankingMapaPercentual()">
                        <option value="">Selecione uma turma</option>
                        <option value="901">901</option><option value="1001">1001</option><option value="1002">1002</option>
                        <option value="1003">1003</option><option value="1004">1004</option><option value="2001">2001</option>
                        <option value="2002">2002</option><option value="2003">2003</option><option value="3001">3001</option><option value="3002">3002</option>
                    </select>
                    <div id="ranking-mapa-conteudo" style="margin-top:12px;">
                        <div class="heatmap-vazio">🎯 Selecione uma turma acima para ver o ranking.</div>
                    </div>
                </div>
                <div class="senha-container">
                    <h4 style="margin-top:0;">🗺️ Mapa da Turma</h4>
                    <p style="font-size:11.5px;color:#6c757d;margin:0 0 10px 0;line-height:1.5;">Raio-X visual de quem domina o quê. Cada célula é uma operação (ex: 7×8). Clique numa célula do panorama para pular para a tabuada correspondente. Clique no nome do aluno para abrir o perfil completo dele.</p>
                    <label for="heatmap-filtro-turma" style="display:block;font-weight:600;font-size:12.5px;margin-bottom:4px;">Turma</label>
                    <select id="heatmap-filtro-turma" onchange="renderizarHeatmapTurma()">
                        <option value="">Selecione uma turma</option>
                        <option value="901">901</option><option value="1001">1001</option><option value="1002">1002</option>
                        <option value="1003">1003</option><option value="1004">1004</option><option value="2001">2001</option>
                        <option value="2002">2002</option><option value="2003">2003</option><option value="3001">3001</option><option value="3002">3002</option>
                    </select>
                    <div class="heatmap-filtros-linha" style="margin-top:10px;">
                        <label class="heatmap-filtro-label" for="heatmap-mostrar-sem-dados">
                            <input type="checkbox" id="heatmap-mostrar-sem-dados" onchange="alternarMostrarSemDados()"> Mostrar alunos sem dados
                        </label>
                    </div>
                    <div id="heatmap-conteudo" style="margin-top:10px;">
                        <div class="heatmap-vazio">🎯 Selecione uma turma acima para ver o mapa da turma.</div>
                    </div>
                </div>
                <div class="senha-container">
                    <h4 style="margin-top:0;">💡 Sugestões de Intervenção</h4>
                    <p style="font-size:11.5px;color:#6c757d;margin:0 0 10px 0;line-height:1.5;">Análise automática do mapa da turma. Baseado nos dados do bloco <strong>Mapa da Turma</strong> acima — selecione uma turma lá primeiro.</p>
                    <div id="sugestoes-painel-conteudo">
                        <div class="sugestoes-vazio">🎯 Selecione uma turma no bloco <strong>Mapa da Turma</strong> acima para ver as sugestões.</div>
                    </div>
                </div>
                <div class="senha-container" style="text-align:center;">
                    <h4 style="margin-top:0;">📎 Exportar Dados</h4>
                    <button onclick="exportarCSV()" class="botao-secundario" style="width:100%;">📎 Exportar CSV Geral (Ranking e Partidas)</button>
                </div>
            `;
        }

        const pSisConfig = document.getElementById("painel-classificatoria-sistema-config-host");
        if (pSisConfig && !pSisConfig.dataset.montado) {
            pSisConfig.dataset.montado = "1";
            pSisConfig.innerHTML = `
                <div class="senha-container">
                    <h4 style="margin-top:0;">⚙️ Critérios de Participação na Votação</h4>
                    <div id="painel-config-conteudo" style="font-size:13px;line-height:1.6;text-align:left;">
                        <label for="config-percentual-mapa" style="display:block;font-weight:600;margin-bottom:4px;">Percentual do mapa de tabuada para ser elegível (%)</label>
                        <input type="number" id="config-percentual-mapa" min="1" max="100" step="1" value="30">
                        <label for="config-min-partidas" style="display:block;font-weight:600;margin:8px 0 4px;">Quantidade mínima de partidas</label>
                        <input type="number" id="config-min-partidas" min="1" max="1000" step="1" value="10">
                        <button onclick="salvarConfiguracaoPainel()" class="botao-verde" style="margin:10px 0 0;">💾 Salvar configurações</button>
                        <p style="font-size:11px;color:#6c757d;margin:8px 0 0;line-height:1.5;">Definem quem pode votar na duração da etapa. Padrão: 30% do mapa e 10 partidas.</p>
                    </div>
                </div>
            `;
        }

        const pReset = document.getElementById("painel-classificatoria-reset-host");
        if (pReset && !pReset.dataset.montado) {
            pReset.dataset.montado = "1";
            pReset.innerHTML = `
                <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px;">
                    <button onclick="abrirResetTurma()" class="botao-forcar" style="flex:1; margin:0;">🗑️ Resetar Ranking por Turma</button>
                </div>
                <div id="painel-reset" class="hidden" style="margin-top:16px; padding:16px; background:#2a1215; border:1px solid #7f1d1d; border-radius:8px;">
                    <h4 style="color:#fca5a5; margin-top:0;">⚠️ Resetar Ranking</h4>
                    <select id="reset-turma">
                        <option value="todas">🏫 TODAS AS TURMAS</option><option value="901">901</option><option value="1001">1001</option><option value="1002">1002</option>
                        <option value="1003">1003</option><option value="1004">1004</option><option value="2001">2001</option>
                        <option value="2002">2002</option><option value="2003">2003</option><option value="3001">3001</option><option value="3002">3002</option>
                    </select>
                    <select id="reset-modalidade">
                        <option value="2-5">Tabuadas 2-5</option><option value="6-9">Tabuadas 6-9</option><option value="0-10">Completa 1-10</option><option value="todas">📚 TODAS</option>
                    </select>
                    <label style="display:flex;align-items:center;gap:8px;margin:12px 0 4px;font-weight:600;font-size:13px;cursor:pointer;"><input type="checkbox" id="reset-limpar-vinculos" style="width:auto;margin:0;cursor:pointer;"> 🔓 Limpar também os vínculos de dispositivo</label>
                    <p style="font-size:11px;color:#fca5a5;margin:0 0 10px;line-height:1.4;">⚠️ Só marque ao final dos testes. Isso libera os nomes para serem usados em outros dispositivos.<br>O reset também apaga as <strong>medalhas, estrelas, seções completas e mensagens</strong> do aluno.</p>
                    <button onclick="confirmarReset()" class="botao-forcar" style="width:100%;">⚠️ CONFIRMAR RESET</button>
                </div>
            `;
        }

        // 4) Modais exclusivos da Classificatória
        const modaisHost = document.getElementById("classificatoria-modais-host");
        if (modaisHost && !modaisHost.dataset.montado) {
            modaisHost.dataset.montado = "1";
            modaisHost.innerHTML = `
                <div id="f1-splash-bandeirada" class="hidden" role="dialog" aria-modal="true" aria-label="Cruzando a linha de chegada">
                    <div class="f1-splash-conteudo">
                        <div class="f1-splash-bandeira" aria-hidden="true"></div>
                        <div class="f1-splash-emoji" aria-hidden="true">🏁</div>
                        <div class="f1-splash-titulo">CRUZANDO A LINHA</div>
                        <div class="f1-splash-status" id="f1-splash-status" aria-live="polite"></div>
                    </div>
                </div>

                <div id="modal-operacao" class="modal-overlay hidden" onclick="fecharModalOperacao(event)">
                    <div class="modal-card" onclick="event.stopPropagation()">
                        <div class="modal-header"><h3>📊 Detalhes da operação</h3><button class="modal-close" onclick="fecharModalOperacao()" aria-label="Fechar">✕</button></div>
                        <div id="modal-corpo" class="modal-corpo"></div>
                        <div class="modal-acoes" id="modal-acoes-container">
                            <button id="modal-btn-treinar" class="botao-treino">🎯 Treinar esta operação</button>
                            <button class="botao-secundario" onclick="fecharModalOperacao()">🔙 Fechar</button>
                        </div>
                    </div>
                </div>

                <div id="modal-secao-completa" class="modal-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="album-modal-secao-titulo" onclick="fecharModalSecaoCompleta(event)">
                    <div class="modal-card album-modal-secao" onclick="event.stopPropagation()">
                        <div class="album-modal-secao-coroa" aria-hidden="true">🏆</div>
                        <h2 class="album-modal-secao-titulo" id="album-modal-secao-titulo">🎉 SEÇÃO COMPLETA!</h2>
                        <div id="album-modal-secao-lista"></div>
                        <button class="album-modal-secao-botao" onclick="fecharModalSecaoCompleta()" aria-label="Fechar e continuar no álbum">Continuar →</button>
                    </div>
                </div>

                <div id="modal-medalha-detalhe" class="modal-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="medalha-modal-nome" onclick="fecharDetalheMedalha(event)">
                    <div class="modal-card album-medalha-modal" id="medalha-modal-card" onclick="event.stopPropagation()">
                        <button class="album-medalha-modal-close" onclick="fecharDetalheMedalha()" aria-label="Fechar">✕</button>
                        <div class="album-medalha-modal-icone" id="medalha-modal-icone" aria-hidden="true">🏅</div>
                        <h2 class="album-medalha-modal-nome" id="medalha-modal-nome">—</h2>
                        <div class="album-medalha-modal-sub" id="medalha-modal-secao">—</div>
                        <div class="album-medalha-modal-tags" id="medalha-modal-tags"></div>
                        <div class="album-medalha-modal-status" id="medalha-modal-status">—</div>
                        <div class="album-medalha-modal-secao">
                            <div class="album-medalha-modal-secao-rotulo">🎯 Como conseguir</div>
                            <p class="album-medalha-modal-requisito" id="medalha-modal-requisito">—</p>
                        </div>
                        <div class="album-medalha-modal-secao" id="medalha-modal-prog-secao">
                            <div class="album-medalha-modal-secao-rotulo">📊 Seu progresso</div>
                            <div class="album-medalha-modal-prog-info"><span id="medalha-modal-prog-txt">—</span><span class="num" id="medalha-modal-prog-num">—</span></div>
                            <div class="album-medalha-modal-prog-barra"><div class="album-medalha-modal-prog-fill" id="medalha-modal-prog-fill" style="width:0%"></div></div>
                        </div>
                        <div class="album-medalha-modal-dica" id="medalha-modal-dica"></div>
                        <button class="album-medalha-modal-botao" onclick="fecharDetalheMedalha()">Entendi! 👍</button>
                    </div>
                </div>

                <div id="modal-album-onboarding" class="modal-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="album-onb-titulo" onclick="fecharOnboardingAlbum(event)">
                    <div class="modal-card album-onboarding-modal" onclick="event.stopPropagation()">
                        <div class="album-onboarding-hero" aria-hidden="true">🏅</div>
                        <h2 class="album-onboarding-titulo" id="album-onb-titulo">Bem-vindo ao seu Álbum!</h2>
                        <p class="album-onboarding-sub">Colecione medalhas jogando a Copa</p>
                        <div class="album-onboarding-passos">
                            <div class="album-onboarding-passo"><span class="album-onboarding-passo-icone">🎮</span><div><div class="album-onboarding-passo-titulo">Jogue e conquiste medalhas</div><p class="album-onboarding-passo-desc">Cada feito na Copa libera uma <strong>medalha</strong> que fica colada no seu álbum.</p></div></div>
                            <div class="album-onboarding-passo"><span class="album-onboarding-passo-icone">⭐</span><div><div class="album-onboarding-passo-titulo">Medalhas valem estrelas</div><p class="album-onboarding-passo-desc">Quanto mais rara a medalha, mais <strong>estrelas</strong> ela vale. Completar uma seção dá bônus extra.</p></div></div>
                            <div class="album-onboarding-passo"><span class="album-onboarding-passo-icone">⚽</span><div><div class="album-onboarding-passo-titulo">Estrelas definem sua patente</div><p class="album-onboarding-passo-desc">Juntando estrelas você sobe de patente: <strong>Reserva → Titular → ... → Imortal</strong>.</p></div></div>
                            <div class="album-onboarding-passo"><span class="album-onboarding-passo-icone">🎯</span><div><div class="album-onboarding-passo-titulo">Veja como conseguir cada uma</div><p class="album-onboarding-passo-desc">Toque em qualquer medalha para ver o <strong>requisito exato</strong> e o seu progresso.</p></div></div>
                        </div>
                        <button class="album-onboarding-botao" onclick="fecharOnboardingAlbum()">Vamos lá! 🚀</button>
                    </div>
                </div>

                <div id="modal-certificado" class="modal-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="cert-titulo" onclick="fecharCertificado(event)">
                    <div class="modal-card cert-modal-card" onclick="event.stopPropagation()">
                        <div class="modal-header cert-modal-header no-print">
                            <h3 id="cert-titulo">🎓 Certificado de Maestria</h3>
                            <button class="modal-close" onclick="fecharCertificado()" aria-label="Fechar">✕</button>
                        </div>
                        <div id="certificado-conteudo" class="certificado-print-area"></div>
                        <div class="cert-acoes no-print">
                            <button class="botao-verde" onclick="imprimirCertificado()">🖨️ Imprimir / Salvar PDF</button>
                            <button class="botao-secundario" onclick="fecharCertificado()">Fechar</button>
                        </div>
                    </div>
                </div>

                <div id="modal-detalhes-etapa" class="modal-overlay hidden" role="dialog" aria-modal="true" onclick="fecharDetalhesEtapa(event)">
                    <div class="modal-card info-modal-card" onclick="event.stopPropagation()">
                        <div class="modal-header"><h3>📅 Detalhes da Etapa</h3><button class="modal-close" onclick="fecharDetalhesEtapa()" aria-label="Fechar">✕</button></div>
                        <div id="detalhes-etapa-conteudo" class="info-lista-wrap"></div>
                    </div>
                </div>

                <div id="modal-votacao" class="modal-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="votacao-titulo" onclick="fecharModalVotacao(event)">
                    <div class="modal-card votacao-modal-card" onclick="event.stopPropagation()">
                        <button class="votacao-modal-close" onclick="fecharModalVotacao()" aria-label="Fechar">✕</button>
                        <div id="card-votacao" class="card-votacao">
                            <div class="votacao-kicker">🗳️ CONSULTA AOS ALUNOS</div>
                            <h3 id="votacao-titulo">Quanto tempo deve durar a etapa classificatória?</h3>
                            <p class="votacao-descricao">A duração da etapa será <strong>decidida pelos alunos</strong> que atingiram o critério de participação. Você escolhe entre <strong>7 dias</strong> (encerrando ao final da primeira semana) ou <strong>14 dias</strong> (estendendo por mais uma semana). A votação fecha automaticamente e a maioria define o prazo oficial.</p>
                            <p class="votacao-descricao" style="background:rgba(255,255,255,.12);border-radius:10px;padding:10px 14px;border:1px solid rgba(255,255,255,.22);font-size:12.5px;">📌 <strong>Todas as partidas realizadas desde o início da etapa continuarão válidas</strong>, independentemente do resultado da votação.</p>
                            <div id="votacao-timer-container"></div>
                            <div id="votacao-corpo"></div>
                        </div>
                    </div>
                </div>

                <div id="modal-novo-certificado" class="modal-overlay hidden" role="dialog" aria-modal="true" onclick="fecharModalNovoCertificado(event)">
                    <div id="modal-novo-certificado-card" class="modal-card cert-novo-modal" onclick="event.stopPropagation()">
                        <span class="cert-modal-icone" id="cert-novo-icone">🥈</span>
                        <div class="cert-modal-titulo">🎉 NOVA CONQUISTA!</div>
                        <div class="cert-modal-nome" id="cert-novo-nome">Mestre da Tabuada</div>
                        <p class="cert-modal-desc" id="cert-novo-desc">Você demonstrou domínio consistente da maior parte da tabuada.</p>
                        <div class="cert-modal-stats" id="cert-novo-stats"></div>
                        <button class="cert-modal-botao" onclick="fecharModalNovoCertificadoFila()">Continuar 🚀</button>
                    </div>
                </div>

                <div id="modal-guia-treino" class="modal-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="guia-treino-titulo" onclick="fecharGuiaTreino(event)">
                    <div class="modal-card guia-treino-modal" onclick="event.stopPropagation()">
                        <div class="guia-treino-header">
                            <button class="guia-treino-close" onclick="fecharGuiaTreino()" aria-label="Fechar">✕</button>
                            <div class="guia-treino-kicker">📚 GUIA COMPLETO</div>
                            <h2 class="guia-treino-titulo" id="guia-treino-titulo">Como funciona o treino</h2>
                            <p class="guia-treino-sub">Existem 4 tipos de treino. Todos ajudam você a evoluir — só não contam para o ranking oficial.</p>
                        </div>
                        <div class="guia-treino-corpo">
                            <div class="guia-treino-intro"><strong>Treinar é a forma mais rápida</strong> de subir de nível no mapa de tabuadas e conquistar certificados. Você pode treinar quantas vezes quiser, sem pressão de ranking.</div>
                            <div class="guia-treino-secao-titulo">Os 4 tipos de treino</div>
                            <div class="guia-treino-card visitante"><div class="guia-treino-card-icone">🌐</div><div><div class="guia-treino-card-titulo">Treino Livre <small>Visitante</small></div><p class="guia-treino-card-desc">Jogue sem se identificar. <strong>Nada é salvo.</strong> Bom para aquecer antes da Copa começar ou para experimentar.</p></div></div>
                            <div class="guia-treino-card identificado"><div class="guia-treino-card-icone">🎯</div><div><div class="guia-treino-card-titulo">Treino Identificado <small>Recomendado</small></div><p class="guia-treino-card-desc">Jogue com seu nome e turma. <strong>Alimenta o mapa</strong> e <strong>desbloqueia certificados</strong>. Não entra no ranking oficial.</p></div></div>
                            <div class="guia-treino-card inteligente"><div class="guia-treino-card-icone">🧠</div><div><div class="guia-treino-card-titulo">Treino Inteligente <small>Automático</small></div><p class="guia-treino-card-desc">O sistema <strong>sorteia</strong> as operações que você mais precisa, por ordem de prioridade:</p><div class="guia-treino-pesos"><div class="guia-treino-pesos-linha top"><span class="lbl">⚪ Cinzas (nunca praticadas)</span><span class="peso">peso 10</span></div><div class="guia-treino-pesos-linha top"><span class="lbl">🔴 Vermelhas (&lt;60% acerto)</span><span class="peso">peso 8</span></div><div class="guia-treino-pesos-linha"><span class="lbl">🟡 Amarelas (60–79%)</span><span class="peso">peso 6</span></div><div class="guia-treino-pesos-linha"><span class="lbl">🔵 Azuis (80–89%)</span><span class="peso">peso 4</span></div><div class="guia-treino-pesos-linha"><span class="lbl">🔷 Parciais (bom, mas &lt;5 tentativas)</span><span class="peso">peso 3</span></div><div class="guia-treino-pesos-linha"><span class="lbl">🟢 Verdes (dominadas)</span><span class="peso">peso 1</span></div></div></div></div>
                            <div class="guia-treino-card variações"><div class="guia-treino-card-icone">🔀</div><div><div class="guia-treino-card-titulo">Treino com Variações <small>Foco total</small></div><p class="guia-treino-card-desc">Treina <strong>7×8</strong> junto com <strong>8×7</strong> e outras formas do mesmo produto. Ajuda a memorizar o <strong>resultado</strong>, não a resposta mecânica.</p></div></div>
                            <div class="guia-treino-secao-titulo">O que cada treino salva</div>
                            <table class="guia-treino-tabela"><thead><tr><th>Tipo de treino</th><th class="centro">Mapa</th><th class="centro">Certif.</th><th class="centro">Ranking</th></tr></thead><tbody><tr><td>🌐 Visitante</td><td class="centro"><span class="nao">✕</span></td><td class="centro"><span class="nao">✕</span></td><td class="centro"><span class="nao">✕</span></td></tr><tr><td>🎯 Identificado</td><td class="centro"><span class="sim">✓</span></td><td class="centro"><span class="sim">✓</span></td><td class="centro"><span class="nao">✕</span></td></tr><tr><td>🧠 Inteligente</td><td class="centro"><span class="sim">✓</span></td><td class="centro"><span class="sim">✓</span></td><td class="centro"><span class="nao">✕</span></td></tr><tr><td>🔀 Com variações</td><td class="centro"><span class="sim">✓</span></td><td class="centro"><span class="sim">✓</span></td><td class="centro"><span class="nao">✕</span></td></tr></tbody></table>
                            <button class="guia-treino-cta" onclick="fecharGuiaTreino(); iniciarTreinoInteligenteDaHome();">🎯 Começar a treinar agora</button>
                        </div>
                    </div>
                </div>

                <div id="feedback-erro-treino" class="feedback-erro-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="feedback-erro-corpo">
                    <div class="feedback-erro-card"><div id="feedback-erro-corpo"></div><button id="feedback-erro-btn" class="feedback-erro-btn" onclick="fecharFeedbackErro()">Entendi, próxima →</button></div>
                </div>

                <div id="modal-mapa-completo" class="modal-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="modal-mapa-completo-titulo" onclick="fecharMapaCompleto(event)">
                    <div class="modal-card mapa-completo-modal-card" onclick="event.stopPropagation()">
                        <div class="modal-header">
                            <div class="modal-titulo-com-ajuda">
                                <h3 id="modal-mapa-completo-titulo">🗺️ Seu Mapa de Tabuadas</h3>
                                <button type="button" id="btn-como-funciona-mapa" class="btn-como-funciona-inline" onclick="abrirModalComoFuncionaMapa()" aria-haspopup="dialog" aria-controls="modal-explicacao-mapa" aria-label="Como funciona o mapa" title="Como funciona?">?</button>
                            </div>
                            <button class="modal-close" onclick="fecharMapaCompleto()" aria-label="Fechar">✕</button>
                        </div>
                        <div id="modal-mapa-completo-conteudo" class="mapa-completo-conteudo"><div class="desempenho-loading">⏳ Carregando seu mapa…</div></div>
                    </div>
                </div>

                <div id="modal-hall-mestres" class="modal-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="hall-mestres-titulo" onclick="fecharModalHallMestres(event)">
                    <div class="modal-card hall-mestres-modal-card" onclick="event.stopPropagation()">
                        <div class="modal-header"><h3 id="hall-mestres-titulo">🏆 Ranking Completo do Mapa</h3><button class="modal-close" onclick="fecharModalHallMestres()" aria-label="Fechar">✕</button></div>
                        <div id="hall-mestres-conteudo"><div class="desempenho-loading">⏳ Carregando ranking…</div></div>
                        <div class="hall-mestres-acoes"><button class="btn-csv" onclick="exportarCSVHallMestres()">📎 Exportar CSV</button><button class="botao-secundario" onclick="fecharModalHallMestres()">🔙 Fechar</button></div>
                    </div>
                </div>

                <div id="modal-hall-categoria" class="modal-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="hall-categoria-titulo" onclick="fecharModalHallCategoria(event)">
                    <div class="modal-card hall-categoria-modal-card" onclick="event.stopPropagation()">
                        <div class="modal-header"><h3 id="hall-categoria-titulo">🏆 Ranking</h3><button class="modal-close" onclick="fecharModalHallCategoria()" aria-label="Fechar">✕</button></div>
                        <div id="hall-categoria-conteudo"><div class="desempenho-loading">⏳ Carregando ranking…</div></div>
                        <div class="hall-categoria-acoes"><button class="btn-csv" onclick="exportarCSVHallCategoria()">📎 Exportar CSV</button><button class="botao-secundario" onclick="fecharModalHallCategoria()">🔙 Fechar</button></div>
                    </div>
                </div>

                <div id="modal-ajuda-ia" class="modal-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="ia-modal-titulo" onclick="fecharAjudaIA(event)">
                    <div class="modal-card ia-modal-card" onclick="event.stopPropagation()">
                        <div class="modal-header"><h3 id="ia-modal-titulo">🤖 Seu Coach da Copa</h3><button class="modal-close" onclick="fecharAjudaIA()" aria-label="Fechar">✕</button></div>
                        <div id="ia-modal-loading" class="ia-modal-loading"><div class="ia-modal-loading-spinner" aria-hidden="true"></div><div class="ia-modal-loading-txt">🤖 Preparando seu coach pessoal…</div><div class="ia-modal-loading-sub">Analisando seu desempenho, seu mapa de tabuadas e sua posição no ranking.</div></div>
                        <div id="ia-modal-conteudo" class="ia-modal-conteudo hidden">
                            <div class="ia-modal-intro"><strong>🤖 Seu coach pessoal vai:</strong><ol><li>Fazer um <strong>diagnóstico</strong> do seu desempenho.</li><li>Oferecer um <strong>menu de ações</strong> (plano de treino, foco, ranking, certificado…).</li><li><strong>Prescrever treinos específicos</strong> e te motivar.</li></ol></div>
                            <div id="ia-modal-personalizado-badge" class="ia-modal-personalizado">🎓 <strong id="ia-modal-nome-badge">—</strong></div>
                            <div class="ia-modal-preview-rotulo">Preview do que será enviado</div>
                            <textarea id="ia-modal-textarea" class="ia-modal-textarea" aria-label="Prompt completo para o coach" readonly spellcheck="false"></textarea>
                            <div class="ia-modal-lock"><span class="icone">🔒</span><span>Texto fixo — não precisa editar. É só copiar e colar.</span></div>
                            <button id="ia-btn-copiar" class="ia-btn-copiar" onclick="copiarPromptIA()">📋 Copiar prompt</button>
                            <div class="ia-modal-divisor">Abrir numa IA</div>
                            <div class="ia-modal-grid">
                                <button class="ia-modal-btn" onclick="abrirIA('chatgpt')">🤖 ChatGPT</button>
                                <button class="ia-modal-btn" onclick="abrirIA('claude')">⚡ Claude</button>
                                <button class="ia-modal-btn" onclick="abrirIA('perplexity')">🔍 Perplexity</button>
                                <button class="ia-modal-btn" onclick="abrirIA('copilot')">🧠 Copilot</button>
                            </div>
                            <p class="ia-modal-privacidade">🔒 <strong>O app não envia nada para as IAs.</strong><br>Você copia e cola manualmente — nenhum dado seu sai daqui.</p>
                        </div>
                    </div>
                </div>
                <button id="coach-fab" class="coach-fab hidden" onclick="abrirAjudaIA()" aria-label="Abrir meu Coach da Copa" title="Seu Coach da Copa"><span aria-hidden="true">🤖</span></button>

                <div id="modal-menu-treino" class="modal-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="menu-treino-titulo" onclick="fecharMenuTreino(event)">
                    <div class="modal-card menu-treino-card" onclick="event.stopPropagation()">
                        <div class="modal-header"><h3 id="menu-treino-titulo">🎯 Treinar</h3><button class="modal-close" onclick="fecharMenuTreino()" aria-label="Fechar">✕</button></div>
                        <div id="menu-treino-corpo" class="menu-treino-corpo"></div>
                    </div>
                </div>

                <div id="modal-explicacao-album" class="modal-explicacao-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="modal-explicacao-album-corpo" onclick="if (event.target === this) fecharModalComoFuncionaAlbum();">
                    <div class="modal-explicacao-caixa"><button type="button" class="modal-explicacao-fechar" onclick="fecharModalComoFuncionaAlbum()" aria-label="Fechar explicação">✕</button><div id="modal-explicacao-album-corpo" class="album-descricao"></div></div>
                </div>
                <div id="modal-explicacao-hall" class="modal-explicacao-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="modal-explicacao-hall-corpo" onclick="if (event.target === this) fecharModalComoFuncionaHall();">
                    <div class="modal-explicacao-caixa"><button type="button" class="modal-explicacao-fechar" onclick="fecharModalComoFuncionaHall()" aria-label="Fechar explicação">✕</button><div id="modal-explicacao-hall-corpo" class="hall-descricao"></div></div>
                </div>
                <div id="modal-explicacao-minhas-pos" class="modal-explicacao-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="modal-explicacao-minhas-pos-corpo" onclick="if (event.target === this) fecharModalComoFuncionaMinhasPos();">
                    <div class="modal-explicacao-caixa"><button type="button" class="modal-explicacao-fechar" onclick="fecharModalComoFuncionaMinhasPos()" aria-label="Fechar explicação">✕</button><div id="modal-explicacao-minhas-pos-corpo" class="home-descricao"></div></div>
                </div>
                <div id="modal-explicacao-progresso" class="modal-explicacao-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="modal-explicacao-progresso-corpo" onclick="if (event.target === this) fecharModalComoFuncionaProgresso();">
                    <div class="modal-explicacao-caixa"><button type="button" class="modal-explicacao-fechar" onclick="fecharModalComoFuncionaProgresso()" aria-label="Fechar explicação">✕</button><div id="modal-explicacao-progresso-corpo" class="progresso-descricao"></div></div>
                </div>
                <div id="modal-explicacao-desempenho" class="modal-explicacao-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="modal-explicacao-desempenho-corpo" onclick="if (event.target === this) fecharModalComoFuncionaDesempenho();">
                    <div class="modal-explicacao-caixa"><button type="button" class="modal-explicacao-fechar" onclick="fecharModalComoFuncionaDesempenho()" aria-label="Fechar explicação">✕</button><div id="modal-explicacao-desempenho-corpo" class="desempenho-descricao"></div></div>
                </div>
                <div id="modal-explicacao-mapa" class="modal-explicacao-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="modal-explicacao-mapa-corpo" onclick="if (event.target === this) fecharModalComoFuncionaMapa();">
                    <div class="modal-explicacao-caixa"><button type="button" class="modal-explicacao-fechar" onclick="fecharModalComoFuncionaMapa()" aria-label="Fechar explicação">✕</button><div id="modal-explicacao-mapa-corpo" class="mapa-descricao"></div></div>
                </div>
                <div id="modal-explicacao-ritmo" class="modal-explicacao-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="modal-explicacao-ritmo-corpo" onclick="if (event.target === this) fecharModalComoFuncionaRitmo();">
                    <div class="modal-explicacao-caixa"><button type="button" class="modal-explicacao-fechar" onclick="fecharModalComoFuncionaRitmo()" aria-label="Fechar explicação">✕</button><div id="modal-explicacao-ritmo-corpo" class="home-descricao"></div></div>
                </div>
                <div id="modal-explicacao-mapa-home" class="modal-explicacao-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="modal-explicacao-mapa-home-corpo" onclick="if (event.target === this) fecharModalComoFuncionaMapaHome();">
                    <div class="modal-explicacao-caixa"><button type="button" class="modal-explicacao-fechar" onclick="fecharModalComoFuncionaMapaHome()" aria-label="Fechar explicação">✕</button><div id="modal-explicacao-mapa-home-corpo" class="home-descricao"></div></div>
                </div>

                <div id="modal-revelacao-posicao" class="hidden" style="position: fixed; inset: 0; background: rgba(10, 22, 40, 0.95); backdrop-filter: blur(10px); align-items: center; justify-content: center; z-index: 9000; opacity: 0; transition: opacity 0.3s ease;">
                    <div class="posicao-card" style="text-align: center; padding: 40px 20px; max-width: 400px; width: 90%; background: linear-gradient(135deg, rgba(19, 42, 71, 0.95) 0%, rgba(15, 35, 64, 0.95) 100%); border: 2px solid var(--border-neon); border-radius: 20px; box-shadow: 0 20px 60px rgba(0,0,0,0.6), inset 0 0 40px rgba(34,211,238,0.1); transform: translateY(20px) scale(0.95); transition: transform 0.4s cubic-bezier(.34,1.56,.64,1);">
                        <div id="posicao-loader" style="font-size: 48px; margin-bottom: 20px; animation: pulse-bloco 1.5s infinite;">⏳</div>
                        <h2 id="posicao-titulo" style="color: #fff; font-size: 20px; margin-bottom: 10px; font-weight: 800;">Calculando sua posição...</h2>
                        <div id="posicao-conteudo" style="display: none;">
                            <div style="font-size: 14px; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 2px; margin-bottom: 10px;">Sua posição na turma</div>
                            <div id="posicao-numero" style="font-size: 90px; font-weight: 900; color: var(--neon-gold); line-height: 1; text-shadow: 0 0 30px rgba(251,191,36,0.5);">1º</div>
                        </div>
                        <button id="btn-ver-resultado" class="botao-verde" style="display: none; margin-top: 30px; width: 100%; padding: 15px; font-size: 16px; border-radius: 12px;" onclick="fecharRevelacaoPosicao()">Ver meu resultado →</button>
                    </div>
                </div>

                <div id="modal-revelacao-medalha" class="revelacao-medalha-overlay hidden" role="dialog" aria-modal="true">
                    <div class="revelacao-medalha-conteudo">
                        <div class="revelacao-medalha-titulo">Você teve um ótimo desempenho!</div>
                        <p class="revelacao-medalha-sub">Suas conquistas nesta partida foram registradas. Clique abaixo para revelar.</p>
                        <button id="btn-revelar-medalha" class="revelacao-btn-revelar">🎁 Toque para revelar</button>
                    </div>
                </div>
            `;
        }
    }

    // Executa imediatamente (com <script defer>, o DOM já foi parseado antes do DOMContentLoaded!)
    montarDOMClassificatoria();
    // ▲▲▲ FIM [CL.01]

    // ▼▼▼ [CL.02] Lógica da Classificatória (será preenchida na Etapa 3) ───
    // (Aguardando Etapa 3)
    // ▲▲▲ FIM [CL.02]
})();
