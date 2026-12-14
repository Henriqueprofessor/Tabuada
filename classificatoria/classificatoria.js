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

    // ▼▼▼ [CL.02] Constantes e Configurações da Classificatória ───────
    const TOTAL_PERGUNTAS = 20;
    const VAGAS_CLASSIFICACAO = 4;
    const MIN_ALUNOS_RANKING_TURMA = 4;
    const PESO_ORIGINAL_VARIACAO = 2.0;
    const PESO_COMUTADA_VARIACAO = 1.5;
    const PESO_DISTANTE_VARIACAO = 1.0;
    const FATORES_MAPA = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const TOTAL_OPERACOES_MAPA = 100;
    const VOTACAO_DURACAO_MS = 4 * 24 * 60 * 60 * 1000;
    const VOTACAO_MIN_PARTIDAS = 10;
    const VOTACAO_MIN_VERDES = 20;
    const CONFIG_DEFAULT = { percentualMapa: 30, minPartidas: 10 };
    const MEDIA_MIN_PARTIDAS = 5;
    const MEDIA_META_TODAS = 17000;

    const STORAGE_PATENTE_VISTA = "copa_patente_vista";
    const STORAGE_CERT_VISTO = "copa_cert_visto_";
    const STORAGE_ALBUM_VISTAS = "copa_album_vistas_count";
    const STORAGE_ALBUM_FILTROS = "copa_album_filtros";
    const STORAGE_META_PREFIXO = "copa_meta_";
    const STORAGE_ALBUM_ONBOARDING = "copa_album_onboarding_visto";
    const STORAGE_FOCO_MOD = "copa_foco_mod";
    const STORAGE_COACH_ABERTO = "copa_coach_aberto";
    const STORAGE_ALERTA_FOCO_DIA = "copa_alerta_foco_dispensado_dia";

    const PREFIXO_LOCAL_MAPA = "copaV2_mapa_";
    const PREFIXO_LOCAL_CORES = "copaV2_cores_";

    const CAMINHO_VOTACAO = "votacao";
    const CAMINHO_CONFIG = "config";
    const CAMINHO_MAPA_TABUADAS = "copaV2/mapaTabuadas";
    const CAMINHO_ULTIMAS_CORES = "copaV2/ultimasCores";
    const CAMINHO_MEDALS = "copa_medals";
    const CAMINHO_MEDALS_VISTAS = "copa_medals_vistas";
    const CAMINHO_ESTRELAS = "copa_estrelas";
    const CAMINHO_SECOES_COMPLETAS = "copa_secoes_completas";
    const CAMINHO_POSICAO_BASELINE = "copa_posicao_baseline";
    const CAMINHO_SNAPSHOT_DIARIO = "copa_snapshot_diario";
    const CAMINHO_ETAPA = "copa_etapa";
    const CAMINHO_CERTIFICADOS = "copa_certificados";
    const CAMINHO_TREINOS_FOCADOS = "copa_treinos_focados";
    const CAMINHO_TREINOS_POR_MOD = "copa_treinos_por_modalidade";
    const CAMINHO_EVENTO = "copa_evento";
    const CAMINHO_RANKING_RESUMO = "ranking_resumo";
    const CAMINHO_PARTIDAS_POR_ALUNO = "partidas_por_aluno";
    const CAMINHO_HALL_RESUMO = "copa_hall_resumo";

    const MODALIDADES = {
        "2-5": { nome: "Tabuadas do 2 ao 5", fatores: [2, 3, 4, 5] },
        "6-9": { nome: "Tabuadas do 6 ao 9", fatores: [6, 7, 8, 9] },
        "0-10": { nome: "Completa - Tabuadas do 1 ao 10", fatores: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }
    };

    const RARIDADES = {
        comum:    { nome: "Comum",    emoji: "⚪", cor: "#94a3b8" },
        incomum:  { nome: "Incomum",  emoji: "🟢", cor: "#22c55e" },
        raro:     { nome: "Raro",     emoji: "🔵", cor: "#0ea5e9" },
        epico:    { nome: "Épico",    emoji: "🟣", cor: "#a855f7" },
        lendario: { nome: "Lendário", emoji: "🟡", cor: "#f59e0b" }
    };

    const SECOES = [
        { id: "primeiros_passos", nome: "Primeiros Passos", icone: "📚", descricao: "Suas primeiras conquistas na Copa.", recompensaCompleta: { estrelas: 5, badge: "🌱 Iniciado" } },
        { id: "velocidade", nome: "Velocidade", icone: "⚡", descricao: "Mostre que você é rápido!", recompensaCompleta: { estrelas: 8, badge: "💨 Relâmpago" } },
        { id: "precisao", nome: "Precisão", icone: "🎯", descricao: "Acerte todas e prove seu domínio.", recompensaCompleta: { estrelas: 5, badge: "🎯 Olho de Águia" } },
        { id: "dedicacao", nome: "Dedicação", icone: "💪", descricao: "Constância é a chave.", recompensaCompleta: { estrelas: 5, badge: "🔥 Constante" } },
        { id: "explorador", nome: "Explorador", icone: "🧭", descricao: "Explore todas as funcionalidades.", recompensaCompleta: { estrelas: 5, badge: "🧭 Explorador" } },
        { id: "maestria_mapa", nome: "Maestria do Mapa", icone: "🗺️", descricao: "Domine cada canto do mapa de tabuadas.", recompensaCompleta: { estrelas: 15, badge: "🗺️ Cartógrafo-Mor" } },
        { id: "corrida_mestre", nome: "Corrida ao Mestre", icone: "🏁", descricao: "A escada da maestria: cada degrau exige mais velocidade.", recompensaCompleta: { estrelas: 20, badge: "🏁 Linha de Chegada" } },
        { id: "rumo_final", nome: "Rumo à Final", icone: "🏁", descricao: "Metas rumo à classificação.", recompensaCompleta: { estrelas: 10, badge: "🏆 Classificado" } },
        { id: "consistencia", nome: "Consistência", icone: "🏅", descricao: "Sua média de pontos em cada modalidade ao longo do tempo.", recompensaCompleta: { estrelas: 10, badge: "🏅 Triatleta" } }
    ];

    const PATENTES = [
        { id: "reserva",  nome: "Reserva",  icone: "🥾", minEstrelas: 0,   frase: "Você entrou no time!" },
        { id: "titular",  nome: "Titular",  icone: "⚽", minEstrelas: 15,  frase: "Está em campo!" },
        { id: "destaque", nome: "Destaque", icone: "⭐", minEstrelas: 35,  frase: "Se destacou no jogo!" },
        { id: "craque",   nome: "Craque",   icone: "🌟", minEstrelas: 60,  frase: "Virou craque do time!" },
        { id: "idolo",    nome: "Ídolo",    icone: "👑", minEstrelas: 85,  frase: "A torcida canta seu nome!" },
        { id: "imortal",  nome: "Imortal",  icone: "🏆", minEstrelas: 105, frase: "Entrou pra história da Copa!" }
    ];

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

    const MEDALS = [
        { id: "primeira_vitoria", nome: "Primeira Vitória", icone: "🆕", secao: "primeiros_passos", raridade: "comum", recompensaEstrelas: 1, ordem: 1, requisito: "Jogar 1 partida completa (oficial ou treino).", descricao: "Você deu o primeiro passo!", dica: "É só jogar uma vez — sem pressão.", condicao: d => d.totalPartidas >= 1 },
        { id: "iniciante", nome: "Iniciante", icone: "⭐", secao: "primeiros_passos", raridade: "comum", recompensaEstrelas: 1, ordem: 2, requisito: "Alcançar 500 pontos em uma única partida.", descricao: "Primeiros pontos no placar!", dica: "Acerte as primeiras questões e some pontos.", condicao: d => d.melhorPontuacao >= 500 },
        { id: "dedicado", nome: "Dedicado", icone: "📚", secao: "primeiros_passos", raridade: "comum", recompensaEstrelas: 1, ordem: 3, requisito: "Jogar 5 partidas completas.", descricao: "A prática leva à perfeição.", dica: "Vá acumulando partidas ao longo dos dias.", condicao: d => d.totalPartidas >= 5 },
        { id: "tartaruga_ninja", nome: "Tartaruga Ninja", icone: "🐢", secao: "primeiros_passos", raridade: "comum", recompensaEstrelas: 1, ordem: 4, requisito: "Completar uma partida com menos de 5 acertos.", descricao: "Toda jornada tem começo.", dica: "Toda jornada tem começo. Continue tentando!", condicao: d => d.temPartidaComBaixoAcerto },
        { id: "sorte_principiante", nome: "Sorte de Principiante", icone: "🍀", secao: "primeiros_passos", raridade: "comum", recompensaEstrelas: 1, ordem: 5, requisito: "Acerte a 1ª pergunta de uma partida.", descricao: "Bom começo!", dica: "A primeira é sempre a mais importante!", condicao: d => d.acertouPrimeiraAlguma },
        { id: "volta_amanha", nome: "Volta Amanhã", icone: "🌅", secao: "primeiros_passos", raridade: "incomum", recompensaEstrelas: 2, ordem: 6, requisito: "Jogar em 2 dias diferentes.", descricao: "Constância é o segredo.", dica: "Jogue hoje e volte amanhã para ganhar.", condicao: d => d.diasDistintosJogados >= 2 },
        { id: "raio", nome: "Raio", icone: "⚡", secao: "velocidade", raridade: "incomum", recompensaEstrelas: 2, ordem: 1, requisito: "Ter tempo médio abaixo de 2,0s em uma partida.", descricao: "Você é veloz!", dica: "Responda rápido e mantenha o ritmo.", condicao: d => d.melhorTempoMedio !== null && d.melhorTempoMedio < 2.0 },
        { id: "ventania", nome: "Ventania", icone: "💨", secao: "velocidade", raridade: "raro", recompensaEstrelas: 3, ordem: 2, requisito: "Ter tempo médio abaixo de 1,5s em uma partida.", descricao: "Rápido como o vento!", dica: "Você precisa ser mais rápido que a média.", condicao: d => d.melhorTempoMedio !== null && d.melhorTempoMedio < 1.5 && d._medalhasPersistidas["raio"] },
        { id: "sem_hesitar", nome: "Sem Hesitar", icone: "🎯", secao: "velocidade", raridade: "epico", recompensaEstrelas: 5, ordem: 3, requisito: "Tempo médio < 1,0s com 5 acertos seguidos.", descricao: "Você não hesita!", dica: "Sequência rápida e perfeita.", condicao: d => d.melhorTempoMedio !== null && d.melhorTempoMedio < 1.0 && d.maiorSequenciaMax >= 5 && d._medalhasPersistidas["ventania"] },
        { id: "velocidade_relampago", nome: "Velocidade Relâmpago", icone: "🚀", secao: "velocidade", raridade: "raro", recompensaEstrelas: 3, ordem: 4, requisito: "Acerte 20/20 com tempo médio abaixo de 1,2s.", descricao: "Perfeição e velocidade juntas.", dica: "Perfeição e velocidade juntas — o desafio máximo.", condicao: d => d.partidasCom20Acertos >= 1 && d.melhorTempoMedioPerfeito !== null && d.melhorTempoMedioPerfeito < 1.2 },
        { id: "rei_chute", nome: "Rei do Chute", icone: "🎲", secao: "velocidade", raridade: "incomum", recompensaEstrelas: 2, ordem: 5, requisito: "Acerte 3+ questões em até 0,5s com precisão menor que 80% na partida.", descricao: "Chutou rápido e acertou algumas!", dica: "Responda rápido e não se preocupe em acertar tudo — o foco é a velocidade no chute.", condicao: d => d.temReiChute === true },
        { id: "rei_pontuacao", nome: "Rei da Pontuação", icone: "💎", secao: "velocidade", raridade: "epico", recompensaEstrelas: 8, ordem: 6, requisito: "Atingir 17.000+ pontos em 2 partidas diferentes.", descricao: "Você reina na pontuação!", dica: "Some o máximo de pontos — rapidez e precisão juntas.", condicao: d => d.partidasCom17k >= 2 },
        { id: "boa_sequencia", nome: "Boa Sequência", icone: "📈", secao: "precisao", raridade: "comum", recompensaEstrelas: 1, ordem: 1, requisito: "Acerte 10 questões consecutivas.", descricao: "Sequência sólida!", dica: "Concentre-se e não erre!", condicao: d => d.maiorSequenciaMax >= 10 },
        { id: "dominio_total", nome: "Domínio Total", icone: "📚", secao: "precisao", raridade: "incomum", recompensaEstrelas: 2, ordem: 2, requisito: "Acerte 20/20 em uma partida.", descricao: "Partida perfeita!", dica: "Acerte tudo, sem errar nenhuma.", condicao: d => d.partidasCom20Acertos >= 1 },
        { id: "em_chamas", nome: "Em Chamas", icone: "🔥", secao: "precisao", raridade: "incomum", recompensaEstrelas: 2, ordem: 3, requisito: "Acerte 15 questões consecutivas.", descricao: "Você está em chamas!", dica: "Mantenha a sequência acesa!", condicao: d => d.maiorSequenciaMax >= 15 && d._medalhasPersistidas["boa_sequencia"] },
        { id: "sequencia_perfeita", nome: "Sequência Perfeita", icone: "⚡", secao: "precisao", raridade: "epico", recompensaEstrelas: 5, ordem: 4, requisito: "Acerte 20 questões seguidas em uma partida perfeita.", descricao: "Impecável!", dica: "Só quem acerta tudo sem errar chega aqui.", condicao: d => d.maiorSequenciaMax >= 20 && d._medalhasPersistidas["em_chamas"] },
        { id: "segunda_chance", nome: "Segunda Chance", icone: "🎯", secao: "dedicacao", raridade: "comum", recompensaEstrelas: 1, ordem: 1, requisito: "Melhore seu recorde na 2ª tentativa da mesma modalidade.", descricao: "Sempre dá pra melhorar!", dica: "Tente de novo — sempre dá pra melhorar!", condicao: d => d.melhorouNaSegundaTentativa },
        { id: "veterano", nome: "Veterano", icone: "🎓", secao: "dedicacao", raridade: "incomum", recompensaEstrelas: 2, ordem: 2, requisito: "Jogar 10 partidas completas.", descricao: "Você já é veterano!", dica: "A prática leva à perfeição.", condicao: d => d.totalPartidas >= 10 },
        { id: "coruja", nome: "Coruja da Tabuada", icone: "🕰️", secao: "dedicacao", raridade: "incomum", recompensaEstrelas: 2, ordem: 3, requisito: "Jogar entre 22h e 6h.", descricao: "Você estuda quando todos dormem.", dica: "Alguns estudam quando todos dormem.", condicao: d => d.temJogoNoturno },
        { id: "lenda_tabuada", nome: "Lenda da Tabuada", icone: "👑", secao: "dedicacao", raridade: "raro", recompensaEstrelas: 3, ordem: 4, requisito: "Jogar 20 partidas completas.", descricao: "Você virou uma lenda!", dica: "Você já vai virar lenda da tabuada.", condicao: d => d.totalPartidas >= 20 },
        { id: "semana_copa", nome: "Semana na Copa", icone: "📅", secao: "dedicacao", raridade: "raro", recompensaEstrelas: 3, ordem: 5, requisito: "Jogar em 5 dias diferentes.", descricao: "Constância de campeão.", dica: "Volte todos os dias — constância é o segredo.", condicao: d => d.diasDistintosJogados >= 5 },
        { id: "volta_por_cima", nome: "Volta por Cima", icone: "🌱", secao: "dedicacao", raridade: "raro", recompensaEstrelas: 3, ordem: 6, requisito: "Após partida com ≤5 acertos, faça ≥15 na próxima.", descricao: "Errar é humano, voltar por cima é campeão.", dica: "Errar é humano. Voltar por cima é campeão.", condicao: d => d.temVoltaPorCima },
        { id: "colecionador", nome: "Colecionador", icone: "🏅", secao: "explorador", raridade: "comum", recompensaEstrelas: 1, ordem: 1, requisito: "Desbloquear 10 medalhas no álbum.", descricao: "Colecionador nato!", dica: "Colecione medalhas e chegue às 10.", condicao: d => d.conquistasCount >= 10 },
        { id: "maratonista", nome: "Maratonista", icone: "🏃", secao: "explorador", raridade: "comum", recompensaEstrelas: 1, ordem: 2, requisito: "Jogar 3 partidas no mesmo dia.", descricao: "Maratona concluída!", dica: "Sente e jogue 3 partidas no mesmo dia.", condicao: d => d.maxPartidasEmUmDia >= 3 },
        { id: "cartografo", nome: "Cartógrafo", icone: "🗺️", secao: "explorador", raridade: "incomum", recompensaEstrelas: 2, ordem: 3, requisito: "Praticar 30 operações diferentes do mapa.", descricao: "Explorador do mapa!", dica: "Explore o mapa e pratique novas operações.", condicao: d => d.operacoesExploradas >= 30 },
        { id: "poliglota", nome: "Poliglota", icone: "🌐", secao: "explorador", raridade: "incomum", recompensaEstrelas: 2, ordem: 4, requisito: "Jogar nas 3 modalidades (2-5, 6-9 e 1-10).", descricao: "Você é versátil!", dica: "Jogue ao menos 1 partida em cada modalidade.", condicao: d => d.modalidadesJogadas >= 3 },
        { id: "treinador_elite", nome: "Treinador de Elite", icone: "💪", secao: "explorador", raridade: "raro", recompensaEstrelas: 3, ordem: 5, requisito: "Completar 5 treinos focados.", descricao: "Treinador dedicado.", dica: "Use o treino focado 5 vezes.", condicao: d => d.treinosFocados >= 5 },
        { id: "base_solida", nome: "Base Sólida", icone: "🧱", secao: "maestria_mapa", raridade: "incomum", recompensaEstrelas: 8, ordem: 1, requisito: "Dominar 100% das tabuadas de 2 a 5 (40 operações ≥90%).", descricao: "Base sólida garantida!", dica: "Jogue o modo 2-5 até todas as células ficarem verdes.", condicao: d => d.baseSolida === true },
        { id: "mestre_desafios", nome: "Mestre dos Desafios", icone: "⚔️", secao: "maestria_mapa", raridade: "raro", recompensaEstrelas: 10, ordem: 2, requisito: "Dominar 100% das tabuadas de 6 a 9 (40 operações ≥90%).", descricao: "Mestre dos desafios!", dica: "Jogue o modo 6-9 até todas as células ficarem verdes.", condicao: d => d.mestreDesafios === true },
        { id: "mestre_mapa", nome: "Mestre do Mapa", icone: "🗺️", secao: "maestria_mapa", raridade: "lendario", recompensaEstrelas: 15, ordem: 3, requisito: "Dominar 100% do mapa (100 operações ≥90%).", descricao: "Maestria total!", dica: "Domine todas as 100 operações com ≥90% de acerto.", condicao: d => d.mapaCompleto === true },
        { id: "guarda_precisao", nome: "Guardião da Precisão", icone: "🔬", secao: "maestria_mapa", raridade: "epico", recompensaEstrelas: 10, ordem: 4, requisito: "100% do mapa com precisão ≥95% em cada operação.", descricao: "Precisão sobre-humana.", dica: "Não basta dominar — é preciso dominar com folga.", condicao: d => d.guardaPrecisao === true },
        { id: "lenda_mapa", nome: "Lenda do Mapa", icone: "👑", secao: "maestria_mapa", raridade: "lendario", recompensaEstrelas: 20, ordem: 5, requisito: "Manter 100% do mapa por 3 dias diferentes.", descricao: "Lenda viva!", dica: "Depois de dominar tudo, continue jogando por 3 dias para provar constância.", condicao: d => d.lendaMapa === true },
        { id: "marcha_ligeira", nome: "Marcha Ligeira", icone: "🚶", secao: "corrida_mestre", raridade: "incomum", recompensaEstrelas: 3, ordem: 1, requisito: "Fazer 19/20 em tempo médio ≤ 2,0s.", descricao: "O primeiro passo da velocidade.", dica: "Acerte quase tudo em ritmo ligeiro.", condicao: d => d.melhorTempoMedio19Ou20 !== null && d.melhorTempoMedio19Ou20 <= 2.0 },
        { id: "corredor", nome: "Corredor", icone: "🏃", secao: "corrida_mestre", raridade: "incomum", recompensaEstrelas: 4, ordem: 2, requisito: "Fazer 19/20 em tempo médio ≤ 1,8s.", descricao: "Em ritmo de corrida!", dica: "Você está correndo com a tabuada.", condicao: d => d.melhorTempoMedio19Ou20 !== null && d.melhorTempoMedio19Ou20 <= 1.8 && d._medalhasPersistidas["marcha_ligeira"] },
        { id: "velocista", nome: "Velocista", icone: "⚡", secao: "corrida_mestre", raridade: "raro", recompensaEstrelas: 5, ordem: 3, requisito: "Fazer 19/20 em tempo médio ≤ 1,6s.", descricao: "Velocidade de atleta!", dica: "Velocidade de atleta — continue assim!", condicao: d => d.melhorTempoMedio19Ou20 !== null && d.melhorTempoMedio19Ou20 <= 1.6 && d._medalhasPersistidas["corredor"] },
        { id: "trovao", nome: "Trovão", icone: "🌩️", secao: "corrida_mestre", raridade: "raro", recompensaEstrelas: 6, ordem: 4, requisito: "Fazer 20/20 em tempo médio ≤ 1,4s.", descricao: "Rápido como um trovão!", dica: "Precisão total + velocidade. Você está no topo.", condicao: d => d.melhorTempoMedioPerfeito !== null && d.melhorTempoMedioPerfeito <= 1.4 && d._medalhasPersistidas["velocista"] },
        { id: "furacao", nome: "Furacão", icone: "🌀", secao: "corrida_mestre", raridade: "epico", recompensaEstrelas: 8, ordem: 5, requisito: "Fazer 20/20 em tempo médio ≤ 1,2s.", descricao: "Imparável!", dica: "Ninguém te segura — você é um furacão!", condicao: d => d.melhorTempoMedioPerfeito !== null && d.melhorTempoMedioPerfeito <= 1.2 && d._medalhasPersistidas["trovao"] },
        { id: "meteoro", nome: "Meteoro", icone: "☄️", secao: "corrida_mestre", raridade: "epico", recompensaEstrelas: 10, ordem: 6, requisito: "Fazer 20/20 em tempo médio ≤ 1,1s.", descricao: "Quase no topo absoluto!", dica: "Você está a um passo do topo absoluto.", condicao: d => d.melhorTempoMedioPerfeito !== null && d.melhorTempoMedioPerfeito <= 1.1 && d._medalhasPersistidas["furacao"] },
        { id: "mestre_tabuada", nome: "Mestre da Tabuada", icone: "🏆", secao: "corrida_mestre", raridade: "lendario", recompensaEstrelas: 15, ordem: 7, requisito: "Fazer 20/20 em tempo médio ≤ 1,0s.", descricao: "O auge absoluto!", dica: "Precisão perfeita em velocidade sobre-humana. Você é o Mestre.", condicao: d => d.melhorTempoMedioPerfeito !== null && d.melhorTempoMedioPerfeito <= 1.0 && d._medalhasPersistidas["meteoro"] },
        { id: "na_disputa", nome: "Na Disputa", icone: "🎯", secao: "rumo_final", raridade: "incomum", recompensaEstrelas: 2, ordem: 1, requisito: "Entrar no Top 6 da turma em qualquer modalidade.", descricao: "Você está na disputa!", dica: "Suba no ranking da sua turma.", condicao: d => d.melhorPosicao !== null && d.melhorPosicao <= 6 },
        { id: "subiu_ranking", nome: "Subiu no Ranking", icone: "📊", secao: "rumo_final", raridade: "incomum", recompensaEstrelas: 2, ordem: 2, requisito: "Subir 3+ posições desde sua primeira partida.", descricao: "Subindo na tabela!", dica: "Continue treinando para subir no ranking.", condicao: d => d.subiuRanking },
        { id: "vaga_garantida", nome: "Vaga Garantida", icone: "🎟️", secao: "rumo_final", raridade: "raro", recompensaEstrelas: 3, ordem: 3, requisito: "Entrar no Top 4 da sua turma em qualquer modalidade.", descricao: "Vaga garantida!", dica: "Fique entre os 4 melhores da sua turma.", condicao: d => d.melhorPosicao !== null && d.melhorPosicao <= 4 },
        { id: "consistente", nome: "Consistente", icone: "🛡️", secao: "rumo_final", raridade: "epico", recompensaEstrelas: 5, ordem: 4, requisito: "Ficar no Top 4 por 3 dias diferentes.", descricao: "Consistência é tudo!", dica: "Mantenha sua posição por vários dias.", condicao: d => d.diasNoTop4 >= 3 },
        { id: "classificado_triplo", nome: "Classificado Triplo", icone: "🏆", secao: "rumo_final", raridade: "epico", recompensaEstrelas: 5, ordem: 5, requisito: "Ficar no Top 4 em 2 ou mais modalidades.", descricao: "Polivalente!", dica: "Domine múltiplas modalidades.", condicao: d => d.modalidadesTop4 >= 2 },
        { id: "primeira_media", nome: "Primeira Média", icone: "🏅", secao: "consistencia", raridade: "comum", recompensaEstrelas: 2, ordem: 1, requisito: "Ter média ≥ 8.000 pts em qualquer modalidade (mín. 2 partidas).", descricao: "Sua média começou a brilhar.", dica: "Jogue mais partidas oficiais e mantenha um bom ritmo.", condicao: d => d.mediaMaxima >= 8000 && d.partidasNaModComMaiorMedia >= 2 },
        { id: "consistente_media", nome: "Consistente", icone: "🎖️", secao: "consistencia", raridade: "incomum", recompensaEstrelas: 4, ordem: 2, requisito: "Ter média ≥ 12.000 pts em qualquer modalidade (mín. 3 partidas).", descricao: "Você está cada vez mais regular.", dica: "Mantenha o ritmo — a média reflete o conjunto das partidas.", condicao: d => d.mediaMaxima >= 12000 && d.partidasNaModComMaiorMedia >= 3 },
        { id: "regular_media", nome: "Regular", icone: "🏆", secao: "consistencia", raridade: "raro", recompensaEstrelas: 8, ordem: 3, requisito: "Ter média ≥ 15.000 pts em qualquer modalidade (mín. 4 partidas).", descricao: "Poucos chegam aqui com consistência.", dica: "Acerte rápido e sem erros, partida após partida.", condicao: d => d.mediaMaxima >= 15000 && d.partidasNaModComMaiorMedia >= 4 },
        { id: "elite_media", nome: "Elite", icone: "💎", secao: "consistencia", raridade: "epico", recompensaEstrelas: 15, ordem: 4, requisito: "Ter média ≥ 17.000 pts em qualquer modalidade (mín. 5 partidas).", descricao: "Você é a elite da Copa.", dica: "Sustente 17.000 de média em qualquer modalidade.", condicao: d => d.mediaMaxima >= 17000 && d.partidasNaModComMaiorMedia >= 5 },
        { id: "lenda_media", nome: "Lenda da Média", icone: "👑", secao: "consistencia", raridade: "lendario", recompensaEstrelas: 25, ordem: 5, requisito: "Ter média ≥ 17.000 pts nas 3 modalidades ao mesmo tempo (mín. 5 partidas em cada).", descricao: "Um feito raríssimo: mestre absoluto em todas as modalidades.", dica: "Só é possível com consistência total nas três frentes — mantenha 17.000 nas 3 simultaneamente.", condicao: d => d.todasMedias17k === true && d.qtd25 >= 5 && d.qtd69 >= 5 && d.qtd010 >= 5 }
    ];
    const MEDALS_POR_ID = Object.fromEntries(MEDALS.map(m => [m.id, m]));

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

    const MAPA_JANELA_AVALIACAO = 10;
    const MAPA_JANELA_MAX       = 15;
    const MAPA_MIN_TENT_PADRAO  = 5;
    const LIMIAR_DOMINIO = 0.90;
    const LIMIAR_QUASE   = 0.80;
    const LIMIAR_DESENV  = 0.60;

    const CERT_NIVEIS = {
        prata: { id: "prata", nome: "Mestre da Tabuada", icone: "🥈", coberturaPct: 85, minTentativas: 5, minTaxa: 0.80, maxTempoMediano: null, medalhaId: "cert_prata", estrelas: 20, raridade: "raro", cor: "prata", descricao: "Você demonstrou domínio consistente da maior parte da tabuada." },
        ouro: { id: "ouro", nome: "Lenda da Tabuada", icone: "🥇", coberturaPct: 95, minTentativas: 8, minTaxa: 0.90, maxTempoMediano: { "2-5": 2.0, "6-9": 2.5, "0-10": 3.0 }, medalhaId: "cert_ouro", estrelas: 40, raridade: "epico", cor: "ouro", descricao: "Você atingiu velocidade e precisão de campeão." },
        lendaria: { id: "lendaria", nome: "Maestria Total", icone: "💎", coberturaPct: 100, minTentativas: 10, minTaxa: 0.90, maxTempoMediano: { "2-5": 2.0, "6-9": 2.5, "0-10": 3.0 }, medalhaId: "cert_lendaria", estrelas: 60, raridade: "lendario", cor: "lendaria", descricao: "Domínio absoluto e comprovado de todas as tabuadas." }
    };
    const CERT_ORDEM = ["lendaria", "ouro", "prata"];
    // ▲▲▲ FIM [CL.02]

    // ▼▼▼ [CL.03] Estado Global da Classificatória ─────────────────────
    let alunoAtual="", turmaAtual="", modalidadeAtual="2-5", perguntaAtual=0, pontosAcumulados=0, acertos=0, erros=0, sequenciaAtual=0, maiorSequencia=0;
    let temposCorretas=[], respostaCorreta, tempoInicio, timerInterval, timerTimeout, perguntaAberta=false, jogoAtivo=false, finalizando=false, modoTreino=false;
    let treinoAnonimo = false;
    let desempenhoTabuadas={}, tipoRankingAtual="turma", temposRespostas=[], acertouPrimeira=false, temposRapidos=0;
    let chutesRapidos = 0;
    let desempenhoOperacoes = {};
    let mapaFonteUltima = {};
    let mapaFonteAgregada = {};
    let modoVisualizacaoMapa = "agregado";
    let treinoFocoOperacoes = null;
    let treinoListaInteligente = null;
    let treinoFocoAbsoluto = null;
    let aguardandoFeedbackErro = false;
    let promocoesRecentes = [];
    let pilhaDetalhes = [];
    let perguntasGeradas=[], tabuadaAtualPergunta=null, focoTreinoTabuadas=[], dificuldadesHistoricas={};
    let melhorMediaAluno = null, mediaTurma = null;
    let ultimoMelhorOficial = null, ultimaTentativa = null;
    let votacaoTimerInterval = null;
    let countdownTimerInterval = null;
    let countdownFinalInterval = null;
    let etapaEstadoCache = null;
    let tentativasCancelar = 0;

    let recordeProximoAlvoProjecao = 0;
    let recordePessoalProjecao = 0;
    let nomeProximoAlvoProjecao = "";
    let jaTocouFanfarraLider = false;
    let projecaoAtual = 0;
    let estadoProjecao = "cinza";

    let desempenhoPartidasCache = [];
    let desempenhoPartidasFiltradas = [];
    let desempenhoPartidasGrafico = [];
    let desempenhoModalidadeAtual = "todas";
    let comparativoTurmaCache = null;

    let albumEstado = { nome: null, turma: null, persistidas: {}, dados: null, estrelas: 0, pronta: false };
    let albumSessaoCache = { chave: null, ts: 0, resultado: null };
    const ALBUM_CACHE_MS = 2 * 60 * 1000;

    const FILTROS_DEFAULT = { status: "todas", raridade: "todas", secao: "todas", ordem: "padrao" };
    let albumFiltros = { ...FILTROS_DEFAULT };

    let hallFamaCache = null;
    let hallFamaUltimaAtualizacao = 0;
    const HALL_FAMA_CACHE_MS = 5 * 60 * 1000;
    let perfilSyncCache = { chave: null, ts: 0 };
    const PERFIL_SYNC_CACHE_MS = 2 * 60 * 1000;

    let modalMapaMod = "todas";
    let modalMapaFonteAgregada = {};
    let modalMapaFonteUltima = {};
    let modalMapaBackup = null;
    let _homeMapaCache = null;
    let perfilMapaMod = "todas";
    let metricaRankingAtual = "pontos";
    let corridaTipoRankingAtual = "tempo";
    let _homeModalidadesToken = 0;
    let filaCertificadosPopups = [];

    // Helper para obter o Firebase Database através da ponte
    function getDB() {
        return window.copaApp ? window.copaApp.database : (typeof database !== "undefined" ? database : null);
    }
    function chaveAlbum(nome, turma) {
        return window.copaApp ? window.copaApp.chaveAluno(nome, turma) : `${String(nome).trim().toLowerCase()}|${turma}`;
    }
    function chaveAlunoCopa(nome, turma) { return chaveAlbum(nome, turma); }
    function normalizarNome(n) {
        return window.copaApp ? window.copaApp.normalizarNome(n) : String(n||"").trim().toLowerCase().replace(/\s+/g, " ");
    }
    function escaparHtml(t) {
        return window.copaApp ? window.copaApp.escaparHtml(t) : String(t||"");
    }
    function notificar(m, t, d) {
        if (window.copaApp) window.copaApp.notificar(m, t, d);
    }
    function somAcerto() { if (window.copaApp) window.copaApp.somAcerto(); }
    function somErro() { if (window.copaApp) window.copaApp.somErro(); }
    function somConclusao() { if (window.copaApp) window.copaApp.somConclusao(); }
    function somNovoRecorde() { if (window.copaApp) window.copaApp.somNovoRecorde(); }
    function somSecaoCompleta() { if (window.copaApp) window.copaApp.somSecaoCompleta(); }
    function dispararConfetes() { if (window.copaApp) return window.copaApp.dispararConfetes(); return Promise.resolve(); }
    function formatarDataCurta(ts) { return window.copaApp ? window.copaApp.formatarDataCurta(ts) : "--"; }
    function formatarDataHoraCurta(ts) { return window.copaApp ? window.copaApp.formatarDataHoraCurta(ts) : "--"; }
    function obterNomeSalvoAluno() { return window.copaApp ? window.copaApp.obterNomeAluno() : localStorage.getItem("nomeAlunoAtual"); }
    function obterTurmaSalvaAluno() { return window.copaApp ? window.copaApp.obterTurmaAluno() : localStorage.getItem("turmaAlunoAtual"); }
    function chaveLocalMapa(n, t, mod) { return `${PREFIXO_LOCAL_MAPA}${chaveAlunoCopa(n, t)}_${mod}`; }
    function chaveLocalCores(n, t, mod) { return `${PREFIXO_LOCAL_CORES}${chaveAlunoCopa(n, t)}_${mod}`; }
    function chaveDataDia(ts) { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }
    // ▲▲▲ FIM [CL.03]

    // ▼▼▼ [CL.04] Ciclo da Etapa Classificatória e Countdowns ───────────
    const ETAPA_FASES = {
        sem_agendamento: "sem_agendamento",
        pre_evento: "pre_evento",
        etapa_aberta: "etapa_aberta",
        etapa_votacao: "etapa_votacao",
        etapa_definida: "etapa_definida",
        congelada: "congelada",
        encerrada: "encerrada"
    };

    async function obterDadosEtapa(forcar = false) {
        if (!forcar && etapaEstadoCache && (Date.now() - etapaEstadoCache._ts) < 30000) return etapaEstadoCache;
        try {
            const db = getDB();
            if (!db) return { _ts: Date.now() };
            const snap = await db.ref(CAMINHO_ETAPA).once("value");
            const d = snap.val() || {};
            const cache = { ...d, _ts: Date.now() };
            etapaEstadoCache = cache;
            return cache;
        } catch(e) {
            console.warn("Falha ao ler etapa:", e);
            return { _ts: Date.now() };
        }
    }

    async function salvarDadosEtapa(patch) {
        try {
            const db = getDB();
            if (!db) return;
            await db.ref(CAMINHO_ETAPA).update(patch);
            etapaEstadoCache = null;
        } catch(e) { console.warn("Falha ao salvar etapa:", e); throw e; }
    }

    function calcularFaseEtapa(d) {
        if (!d || !d.inicioEm) return ETAPA_FASES.sem_agendamento;
        if (d.status === "encerrada") return ETAPA_FASES.encerrada;
        if (d.status === "congelada") return ETAPA_FASES.congelada;
        const agora = Date.now();
        if (agora < d.inicioEm) return ETAPA_FASES.pre_evento;
        if (d.votacaoFechadaEm) {
            if (d.fimPrevistoEm && agora > d.fimPrevistoEm) return ETAPA_FASES.encerrada;
            return ETAPA_FASES.etapa_definida;
        }
        if (d.votacaoAberta === true) return ETAPA_FASES.etapa_votacao;
        return ETAPA_FASES.etapa_aberta;
    }

    function calcularFimPrevisto(inicioEm, duracao) {
        if (!inicioEm) return null;
        const d = new Date(inicioEm + duracao * 24 * 60 * 60 * 1000);
        d.setHours(23, 59, 59, 999);
        return d.getTime();
    }

    function etapaPermiteClassificatoria(fase) {
        return fase === ETAPA_FASES.etapa_aberta || fase === ETAPA_FASES.etapa_votacao || fase === ETAPA_FASES.etapa_definida;
    }

    function formatarContagemDeTempo(ms) {
        if (ms <= 0) return { dias: "00", horas: "00", min: "00", seg: "00" };
        const s = Math.floor(ms / 1000);
        const dias = Math.floor(s / 86400);
        const horas = Math.floor((s % 86400) / 3600);
        const min = Math.floor((s % 3600) / 60);
        const seg = s % 60;
        const pad = (n) => String(n).padStart(2, "0");
        return { dias: pad(dias), horas: pad(horas), min: pad(min), seg: pad(seg) };
    }

    function atualizarCountdownVisual(inicioEm) {
        const elD = document.getElementById("cd-dias");
        const elH = document.getElementById("cd-horas");
        const elM = document.getElementById("cd-min");
        const elS = document.getElementById("cd-seg");
        if (!elD || !elH || !elM || !elS) return;
        const restante = Math.max(0, inicioEm - Date.now());
        const t = formatarContagemDeTempo(restante);
        elD.textContent = t.dias; elH.textContent = t.horas; elM.textContent = t.min; elS.textContent = t.seg;
    }

    function pararCountdown() {
        if (countdownTimerInterval) { clearInterval(countdownTimerInterval); countdownTimerInterval = null; }
        if (countdownFinalInterval) { clearInterval(countdownFinalInterval); countdownFinalInterval = null; }
    }

    function iniciarCountdown(inicioEm) {
        pararCountdown();
        atualizarCountdownVisual(inicioEm);
        countdownTimerInterval = setInterval(() => {
            atualizarCountdownVisual(inicioEm);
            if (Date.now() >= inicioEm) {
                pararCountdown();
                etapaEstadoCache = null;
                verificarEIniciarEtapaSeNecessario()
                    .catch(e => console.warn("Erro ao iniciar etapa:", e))
                    .finally(async () => {
                        await atualizarTelaInicialComEtapa();
                        await renderizarCardVotacao();
                    });
            }
        }, 1000);
    }

    function iniciarCountdownFinal(fimEm) {
        const container = document.getElementById("countdown-final-container");
        if (!container) return;
        if (countdownFinalInterval) clearInterval(countdownFinalInterval);
        const atualizarTimer = () => {
            const agora = Date.now();
            const restante = fimEm - agora;
            if (restante <= 0 || restante > 24 * 60 * 60 * 1000) {
                container.classList.add("hidden");
                container.innerHTML = "";
                if (restante <= 0 && countdownFinalInterval) {
                    clearInterval(countdownFinalInterval);
                    countdownFinalInterval = null;
                }
                return;
            }
            const t = formatarContagemDeTempo(restante);
            container.classList.remove("hidden");
            container.innerHTML = `
                <div class="countdown-final-alerta">
                    <div class="countdown-final-texto"><span style="font-size:16px;">⏳</span> ÚLTIMAS HORAS! O evento encerra em:</div>
                    <div class="countdown-final-timer">${t.horas}:${t.min}:${t.seg}</div>
                </div>
            `;
        };
        atualizarTimer();
        countdownFinalInterval = setInterval(atualizarTimer, 1000);
    }

    async function resolverFaseAtual() {
        const dados = await obterDadosEtapa();
        return { tipo: calcularFaseEtapa(dados), dados };
    }
    // ▲▲▲ FIM [CL.04]

    // ▼▼▼ [CL.05] Motor do Mapa 10x10 e Certificados ───────────────────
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

    function obterOperacoesDaModalidade(mod) {
        const fatores = MODALIDADES[mod]?.fatores || [];
        const ops = [];
        fatores.forEach(a => { for (let b = 1; b <= 10; b++) ops.push(`${a}x${b}`); });
        return ops;
    }

    async function obterMapaFirebase(nome, turma, mod) {
        try {
            const db = getDB();
            if (!db) return obterMapaLocal(nome, turma, mod);
            const chave = chaveAlunoCopa(nome, turma);
            const snap = await db.ref(`${CAMINHO_MAPA_TABUADAS}/${chave}/${mod}`).once("value");
            const dados = snap.val();
            if (dados) {
                localStorage.setItem(chaveLocalMapa(nome, turma, mod), JSON.stringify(dados));
                return dados;
            }
            localStorage.removeItem(chaveLocalMapa(nome, turma, mod));
            return null;
        } catch(e) {
            return obterMapaLocal(nome, turma, mod);
        }
    }

    function obterMapaLocal(nome, turma, mod) {
        try { const raw = localStorage.getItem(chaveLocalMapa(nome, turma, mod)); return raw ? JSON.parse(raw) : null; }
        catch(e) { return null; }
    }

    async function salvarMapaFirebase(nome, turma, mod, dados) {
        localStorage.setItem(chaveLocalMapa(nome, turma, mod), JSON.stringify(dados));
        try {
            const db = getDB();
            if (!db) return;
            const chave = chaveAlunoCopa(nome, turma);
            await db.ref(`${CAMINHO_MAPA_TABUADAS}/${chave}/${mod}`).set(dados);
            _homeMapaCache = null;
        } catch(e) {}
    }

    async function incrementarMapaAluno(nome, turma, mod, deltas) {
        if (!deltas || Object.keys(deltas).length === 0) return;
        let atual = await obterMapaFirebase(nome, turma, mod) || obterMapaLocal(nome, turma, mod) || {};
        const agora = Date.now();
        Object.entries(deltas).forEach(([k, d]) => {
            if (!atual[k]) atual[k] = { historico: [] };
            let hist = normalizarHistoricoOperacao(atual[k]);
            if (Array.isArray(d.respostas)) {
                d.respostas.forEach(r => {
                    hist.push({ acertou: !!r.acertou, tempo: Number(r.tempo) || 0, data: agora });
                });
            } else if (d.tentativas || d.acertos || d.erros) {
                const tot = (d.acertos || 0) + (d.erros || 0);
                const ac  = d.acertos || 0;
                for (let i = 0; i < tot; i++) hist.push({ acertou: i < ac, tempo: 0, data: agora });
            }
            if (hist.length > MAPA_JANELA_MAX) hist = hist.slice(-MAPA_JANELA_MAX);
            atual[k] = { historico: hist };
        });
        await salvarMapaFirebase(nome, turma, mod, atual);
        _homeMapaCache = null;
        return atual;
    }

    async function obterDesempenhoOperacoesGlobal(nome, turma) {
        const mods = Object.keys(MODALIDADES);
        const resultados = await Promise.all(
            mods.map(m => obterMapaFirebase(nome, turma, m).catch(() => null))
        );
        const combinado = {};
        mods.forEach((m, i) => {
            let dados = resultados[i];
            if (!dados) return;
            Object.entries(dados).forEach(([k, d]) => {
                const h = normalizarHistoricoOperacao(d);
                if (!combinado[k]) combinado[k] = { historico: [] };
                combinado[k].historico = combinado[k].historico.concat(h);
                if (combinado[k].historico.length > MAPA_JANELA_MAX)
                    combinado[k].historico = combinado[k].historico.slice(-MAPA_JANELA_MAX);
            });
        });
        return combinado;
    }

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
        return { nivel, mod, cfg, conquistado, dominadas, dominadasRapidas, exigido, totalOps, coberturaPct, exigidoVelocidade, velocidadeOk, algumLento };
    }

    function resumoCertificadosModalidade(fonte, mod) {
        const out = {};
        for (const nivel of CERT_ORDEM) out[nivel] = calcularProgressoCertificado(fonte, mod, nivel);
        return out;
    }
    // ▲▲▲ FIM [CL.05]
// ▼▼▼ [CL.06] Persistência de Certificados & Popups ──────────────
    async function obterCertificadosFirebase(nome, turma) {
        try {
            const db = getDB();
            if (!db) return {};
            const snap = await db.ref(`${CAMINHO_CERTIFICADOS}/${chaveAlbum(nome, turma)}`).once("value");
            return snap.val() || {};
        } catch(e) { return {}; }
    }

    async function salvarCertificadoFirebase(nome, turma, mod, nivel, dados) {
        try {
            const db = getDB();
            if (!db) return;
            await db.ref(`${CAMINHO_CERTIFICADOS}/${chaveAlbum(nome, turma)}/${mod}/${nivel}`).set(dados);
        } catch(e) {}
    }

    function chaveCertLocal(nome, turma, mod, nivel) { return `copa_cert_${chaveAlbum(nome, turma)}_${mod}_${nivel}`; }
    function salvarCertificadoLocal(nome, turma, mod, nivel, dados) {
        try { localStorage.setItem(chaveCertLocal(nome, turma, mod, nivel), JSON.stringify(dados)); } catch(e) {}
    }

    async function verificarCertificadosNovos(nome, turma, mod) {
        if (!nome || !turma || !mod) return { novos: [], maisAlto: null };
        const mapaMod = await obterMapaFirebase(nome, turma, mod) || obterMapaLocal(nome, turma, mod) || {};
        const persistidos = await obterCertificadosFirebase(nome, turma);
        const persistidosMod = persistidos[mod] || {};
        const novos = [];

        for (const nivel of CERT_ORDEM) {
            if (persistidosMod[nivel]) continue;
            const prog = calcularProgressoCertificado(mapaMod, mod, nivel);
            if (!prog.conquistado) continue;
            const dados = { conquistadoEm: new Date().toISOString(), dominadasNoMomento: prog.dominadas, coberturaNoMomento: Math.round(prog.coberturaPct), modalidade: mod };
            await salvarCertificadoFirebase(nome, turma, mod, nivel, dados);
            salvarCertificadoLocal(nome, turma, mod, nivel, dados);
            novos.push({ mod, nivel, prog, dados });
        }
        const maisAlto = novos.length ? novos[0] : null;
        return { novos, maisAlto, persistidos };
    }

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
            <div class="cert-modal-stat"><span class="rot">Modalidade</span><span class="val" style="font-size:13px;letter-spacing:0;">${escaparHtml(nomeMod)}</span></div>
            <div class="cert-modal-stat"><span class="rot">Operações dominadas</span><span class="val">${cert.prog.dominadas}/${cert.prog.totalOps}</span></div>
            <div class="cert-modal-stat"><span class="rot">Cobertura</span><span class="val">${Math.round(cert.prog.coberturaPct)}%</span></div>
            <div class="cert-modal-stat"><span class="rot">⭐ Bônus</span><span class="val">+${cfg.estrelas}</span></div>
        `;
        modal.classList.remove("hidden");
        try { if (window.copaApp) window.copaApp.tocarNota(523, 0.18, "sine", 0.13); } catch(e) {}
        setTimeout(() => { dispararConfetes(); }, 200);
    }

    function enfileirarPopupCertificado(cert) {
        filaCertificadosPopups.push(cert);
        if (filaCertificadosPopups.length === 1) mostrarProximoPopupCertificado();
    }
    function mostrarProximoPopupCertificado() {
        if (!filaCertificadosPopups.length) return;
        mostrarPopupNovoCertificado(filaCertificadosPopups[0]);
    }
    function fecharModalNovoCertificadoFila(e) {
        if (e && e.target && e.target.closest(".cert-novo-modal")) return;
        document.getElementById("modal-novo-certificado")?.classList.add("hidden");
        filaCertificadosPopups.shift();
        if (filaCertificadosPopups.length) setTimeout(mostrarProximoPopupCertificado, 400);
    }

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
        let accent = nivel === "prata" ? "#475569" : nivel === "lendaria" ? "#831843" : "#b45309";
        let corBorda = nivel === "prata" ? "#475569" : nivel === "lendaria" ? "#be185d" : "#b45309";
        let corTexto = nivel === "prata" ? "#0f172a" : nivel === "lendaria" ? "#831843" : "#422006";
        let corFundo = nivel === "prata" ? "linear-gradient(160deg, #f8fafc 0%, #e2e8f0 55%, #cbd5e1 100%)" : nivel === "lendaria" ? "linear-gradient(135deg, #fce7f3 0%, #fbcfe8 30%, #fde68a 70%, #fbbf24 100%)" : "linear-gradient(160deg, #fef9e7 0%, #fdf2d0 55%, #fbecb8 100%)";
        container.style.background = corFundo; container.style.borderColor = corBorda; container.style.color = corTexto;
        const medalhasArr = nivel === "prata" ? ["🥈","🥈","🥈"] : nivel === "ouro" ? ["🥇","🥇","🥇"] : ["💎","✨","💎"];
        const subtituloNivel = nivel === "lendaria" ? "Maestria Total em Tabuadas" : nivel === "ouro" ? "Lenda da Tabuada" : "Mestre da Tabuada";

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
        somConclusao();
    }

    function fecharCertificado(e) {
        if (e && e.target && e.target.closest(".cert-modal-card")) return;
        document.getElementById("modal-certificado")?.classList.add("hidden");
    }

    function imprimirCertificado() {
        const modal = document.getElementById("modal-certificado");
        if (!modal || modal.classList.contains("hidden")) return;
        window.print();
    }
    // ▲▲▲ FIM [CL.06]

    // ▼▼▼ [CL.07] Álbum de Conquistas, Patentes e Voo da Medalha ──────
    async function obterMedalsFirebase(nome, turma) {
        try {
            const db = getDB();
            if (!db) return {};
            const snap = await db.ref(`${CAMINHO_MEDALS}/${chaveAlbum(nome, turma)}`).once("value");
            return snap.val() || {};
        } catch(e) { return {}; }
    }
    async function salvarMedalsFirebase(nome, turma, medals) {
        try {
            const db = getDB();
            if (!db) return;
            await db.ref(`${CAMINHO_MEDALS}/${chaveAlbum(nome, turma)}`).set(medals);
        } catch(e) {}
    }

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
        setTimeout(() => { somNovoRecorde(); dispararConfetes(); }, 220);
    }
    function fecharBannerPatente() {
        const c = document.getElementById("album-patente-banner-container");
        if (c) c.innerHTML = "";
        if (albumEstado) albumEstado.novaPatente = null;
    }

    async function sincronizarMedalhas(nome, turma, isNewGame = false) {
        const dados = await compilarDadosAluno(nome, turma);
        const persistidas = dados._medalhasPersistidas || {};
        const agora = new Date().toISOString();
        const novas = [];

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

    async function verificarSecoesCompletas(nome, turma, persistidas) {
        const db = getDB();
        let reg = {};
        if (db) {
            try { const snap = await db.ref(`${CAMINHO_SECOES_COMPLETAS}/${chaveAlbum(nome, turma)}`).once("value"); reg = snap.val() || {}; } catch(e) {}
        }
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
        if (db) {
            try { await db.ref(`${CAMINHO_SECOES_COMPLETAS}/${chaveAlbum(nome, turma)}`).set(reg); } catch(e) {}
        }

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
        } catch(e) {}

        if (db) {
            try { await db.ref(`${CAMINHO_ESTRELAS}/${chaveAlbum(nome, turma)}`).set(estrelas); } catch(e) {}
        }
        return { novasSecoes, estrelas, reg, primeiroAcesso };
    }

    function dispararVooMedalhaP4(medalhaVoo, indice, total) {
        return new Promise((resolve) => {
            const contador = total > 1 ? ` (${indice}/${total})` : "";
            const titulo = document.createElement("div");
            titulo.className = "p4-titulo-nova-medalha";
            titulo.innerHTML = `<div class="kicker">🎉 Nova medalha${contador}!</div><div class="nome">${escaparHtml(medalhaVoo.nome)}</div>`;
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
                        executarVooP4(el).then(resolve);
                    }, 900);
                }, 750);
            });
        });
    }

    function executarVooP4(el) {
        return new Promise((resolve) => {
            const rect = el.getBoundingClientRect();
            const startX = rect.left + rect.width / 2;
            const startY = rect.top + rect.height / 2;
            const btnAlbum = document.querySelector('#bottom-nav-global .bottom-nav-btn[data-tela="album"]');
            if (!btnAlbum) { el.remove(); return resolve(); }
            const destRect = btnAlbum.getBoundingClientRect();
            const endX = destRect.left + destRect.width / 2;
            const endY = destRect.top + destRect.height / 2;
            const dx = endX - startX, dy = endY - startY, duracao = 900;

            el.style.transition = `transform ${duracao}ms cubic-bezier(.5,.05,.35,1), opacity ${duracao}ms cubic-bezier(.5,.05,.35,1)`;
            el.style.transform = `translate(${dx}px, ${dy}px) scale(0.14) rotate(280deg)`;
            el.style.opacity = "0";

            setTimeout(() => {
                el.remove();
                btnAlbum.style.transition = "transform 0.3s ease";
                btnAlbum.style.transform = "scale(1.2)";
                setTimeout(() => { btnAlbum.style.transform = ""; }, 400);
                setTimeout(() => { somNovoRecorde(); dispararConfetes(); resolve(); }, 350);
            }, duracao);
        });
    }

    function iniciarFluxoRevelacao(idsNovas) {
        return new Promise(async (resolve) => {
            const medalhas = idsNovas.map(id => MEDALS_POR_ID[id]).filter(Boolean);
            if (medalhas.length === 0) return resolve();
            const modal = document.getElementById("modal-revelacao-medalha");
            const btn = document.getElementById("btn-revelar-medalha");
            if (!modal || !btn) return resolve();
            modal.classList.remove("hidden", "fade-out");
            btn.onclick = async () => {
                btn.disabled = true; btn.style.display = 'none';
                modal.classList.add("fade-out");
                await new Promise(r => setTimeout(r, 100));
                for (let i = 0; i < medalhas.length; i++) {
                    await dispararVooMedalhaP4(medalhas[i], i + 1, medalhas.length);
                    if (i < medalhas.length - 1) await new Promise(r => setTimeout(r, 300));
                }
                modal.classList.add("hidden");
                btn.style.display = 'block'; btn.disabled = false;
                resolve();
            };
        });
    }
    // ▲▲▲ FIM [CL.07]

    // ▼▼▼ [CL.08] Rankings da Classificatória ──────────────────────────
    function compararParaOrdenacao(a, b) {
        return (b.pontos || 0) - (a.pontos || 0) || (b.acertos || 0) - (a.acertos || 0) || (a.tempoMedio || 999) - (b.tempoMedio || 999) || (b.maiorSequencia || 0) - (a.maiorSequencia || 0);
    }

    async function obterMelhoresDaTurma(mod, turma) {
        const db = getDB();
        if (!db) return [];
        try {
            const snap = await db.ref(`${CAMINHO_RANKING_RESUMO}/best_turma/${turma}/${mod}`).once("value");
            const dados = snap.val() || {};
            const lista = Object.values(dados).filter(r => r && r.nome).sort(compararParaOrdenacao);
            return lista;
        } catch(e) {
            const snapRank = await db.ref(CAMINHO_RANKING).once("value");
            const lista = Object.values(snapRank.val() || {}).filter(r => r.modalidade === mod && r.turma === turma);
            return lista.sort(compararParaOrdenacao);
        }
    }

    async function obterRankingPorPontos(mod, t = null) {
        const db = getDB();
        if (!db) return [];
        try {
            const ref = t ? db.ref(`${CAMINHO_RANKING_RESUMO}/best_turma/${t}/${mod}`) : db.ref(`${CAMINHO_RANKING_RESUMO}/best/${mod}`);
            const snap = await ref.once("value");
            const dados = snap.val() || {};
            return Object.values(dados).filter(r => r && r.nome).sort(compararParaOrdenacao);
        } catch(e) { return []; }
    }

    async function obterRankingPorVelocidade(mod, t = null) {
        const lista = await obterRankingPorPontos(mod, t);
        return lista.filter(r => Number(r.acertos) === 20).sort((a, b) => (a.tempoMedio || 999) - (b.tempoMedio || 999));
    }

    async function obterRankingMediaGeralCombinada(turma = null) {
        const db = getDB();
        if (!db) return [];
        try {
            const snap = await db.ref(`${CAMINHO_HALL_RESUMO}`).once("value");
            const dados = snap.val() || {};
            let lista = Object.values(dados).filter(al => {
                if (!al || !al.nome) return false;
                if (turma && al.turma !== turma) return false;
                return (Number(al.totalPartidas) || 0) >= MEDIA_MIN_PARTIDAS;
            });
            return lista.sort((a, b) => (b.mediaGeral || 0) - (a.mediaGeral || 0));
        } catch(e) { return []; }
    }

    async function obterRankingMediaAcertos(turma = null) {
        const db = getDB();
        if (!db) return [];
        try {
            const snap = await db.ref(`${CAMINHO_HALL_RESUMO}`).once("value");
            const dados = snap.val() || {};
            let lista = Object.values(dados).filter(al => {
                if (!al || !al.nome) return false;
                if (turma && al.turma !== turma) return false;
                return (Number(al.totalPartidas) || 0) >= 10;
            }).map(al => ({
                nome: al.nome, turma: al.turma,
                totalPartidas: al.totalPartidas,
                mediaGeral: al.totalPartidas > 0 ? (al.totalAcertos / al.totalPartidas) : 0,
                media25: al.media25 || 0, media69: al.media69 || 0, media010: al.media010 || 0
            }));
            return lista.sort((a, b) => b.mediaGeral - a.mediaGeral);
        } catch(e) { return []; }
    }
    // ▲▲▲ FIM [CL.08]

    // ▼▼▼ [CL.09] Motor de Jogo, Treinos e Resultado ───────────────────
    function gerarDistratoresInteligentes(fA, fB, resposta, total, baseMod = modalidadeAtual) {
        const cands = [];
        [fB-1, fB+1, fB-2, fB+2].forEach(n => { if (n >= 1 && n <= 10) cands.push(fA * n); });
        [fA-1, fA+1, fA-2, fA+2].forEach(n => { if (n >= 1 && n <= 10) cands.push(n * fB); });
        cands.push(resposta + fA, resposta - fA, resposta + fB, resposta - fB);
        const filtrados = Array.from(new Set(cands.filter(v => v > 0 && v !== resposta)));
        while (filtrados.length < total - 1) {
            const aleat = Math.max(1, resposta + (Math.floor(Math.random() * 11) - 5));
            if (aleat !== resposta && !filtrados.includes(aleat)) filtrados.push(aleat);
        }
        const opcoes = [resposta, ...filtrados.slice(0, total - 1)];
        return opcoes.sort(() => Math.random() - 0.5);
    }

    function calcularPontosResposta(t) {
        const base = 300;
        let bv = Math.max(0, Math.round((10 - t) * 60));
        const bs = Math.min(120, (sequenciaAtual + 1) * 10);
        return base + bv + bs;
    }

    function verificarResposta(btn) {
        if (!perguntaAberta || finalizando) return;
        clearInterval(timerInterval); clearTimeout(timerTimeout);
        const tg = (performance.now() - tempoInicio) / 1000;
        const acertou = parseInt(btn.innerText) === respostaCorreta && tg <= 10;
        const pontos = (!modoTreino && acertou) ? calcularPontosResposta(tg) : 0;
        processarResposta(pontos, acertou, tg);
    }

    function processarResposta(pontos, acertou, tempo) {
        if (finalizando) return;
        perguntaAberta = false;
        temposRespostas.push({ acertou, tempo });
        if (perguntaAtual === 1 && acertou) acertouPrimeira = true;
        if (acertou && tempo <= 1.0) temposRapidos++;
        if (acertou && tempo < 0.5) chutesRapidos++;
        if (acertou) somAcerto(); else somErro();
        pontosAcumulados += pontos;

        const u = perguntasGeradas[perguntasGeradas.length - 1];
        if (u) {
            const k = `${u.fA}x${u.fB}`;
            if (!desempenhoOperacoes[k]) desempenhoOperacoes[k] = { respostas: [] };
            desempenhoOperacoes[k].respostas.push({ acertou, tempo: tempo || 0 });
        }

        if (acertou) {
            acertos++; sequenciaAtual++; maiorSequencia = Math.max(maiorSequencia, sequenciaAtual);
            if (tempo) temposCorretas.push(tempo);
        } else { erros++; sequenciaAtual = 0; }

        atualizarStatus();
        setTimeout(() => { if (!finalizando) proximaPergunta(); }, 250);
    }

    function proximaPergunta() {
        if (finalizando) return;
        perguntaAtual++;
        if (perguntaAtual > TOTAL_PERGUNTAS) { finalizarCircuito(); return; }
        perguntaAberta = true;
        atualizarStatus();
        const fA = Math.floor(Math.random() * 9) + 2;
        const fB = Math.floor(Math.random() * 9) + 2;
        respostaCorreta = fA * fB;
        perguntasGeradas.push({ fA, fB, resposta: respostaCorreta });
        document.getElementById("pergunta").innerText = `${fA} x ${fB} = ?`;
        const ops = gerarDistratoresInteligentes(fA, fB, respostaCorreta, 4);
        document.querySelectorAll(".btn-opcao").forEach((btn, i) => { if (i < ops.length) btn.innerText = ops[i]; btn.disabled = false; });
        iniciarCronometro();
    }

    function iniciarCronometro() {
        tempoInicio = performance.now();
        const pr = document.getElementById("progresso");
        if (pr) pr.style.width = "100%";
        let t = 10000;
        clearInterval(timerInterval); clearTimeout(timerTimeout);
        timerInterval = setInterval(() => {
            if (finalizando) return;
            t -= 100;
            const pct = Math.max(t / 10000 * 100, 0);
            if (pr) pr.style.width = pct + "%";
        }, 100);
        timerTimeout = setTimeout(() => { if (perguntaAberta) processarResposta(0, false, 10); }, 10000);
    }

    function atualizarStatus() {
        const p = document.getElementById("cabecalho-pontos");
        if (p) p.innerText = `${pontosAcumulados.toLocaleString('pt-BR')} pts`;
        const i = document.getElementById("info-pergunta-destaque");
        if (i) i.innerText = `Pergunta ${Math.min(perguntaAtual, TOTAL_PERGUNTAS)} de ${TOTAL_PERGUNTAS}`;
        const a = document.getElementById("rodape-acertos");
        if (a) a.innerText = `✅ Acertos: ${acertos}`;
        const s = document.getElementById("rodape-sequencia");
        if (s) s.innerHTML = `🔥 Sequência: <span class="seq-destaque">${sequenciaAtual}</span>`;
    }

    async function finalizarCircuito() {
        if (finalizando) return;
        finalizando = true; jogoAtivo = false;
        clearInterval(timerInterval); clearTimeout(timerTimeout);
        const tempoMedio = temposCorretas.length ? temposCorretas.reduce((a, b) => a + b, 0) / temposCorretas.length : 10;
        const resultado = {
            nome: alunoAtual, turma: turmaAtual, modalidade: modalidadeAtual,
            pontos: pontosAcumulados, acertos, erros, tempoMedio, maiorSequencia,
            desempenhoOperacoes, data: new Date().toISOString(),
            completa: (acertos + erros) >= TOTAL_PERGUNTAS
        };
        somConclusao();
        document.getElementById("resultado-titulo").innerText = modoTreino ? "🎯 Treino Concluído" : "🏆 Partida Finalizada";
        document.getElementById("feedback-pontos").innerHTML = `Pontuação: <strong>${pontosAcumulados.toLocaleString('pt-BR')} pts</strong><br>Acertos: <strong>${acertos}/20</strong> · Tempo Médio: <strong>${tempoMedio.toFixed(2)}s</strong>`;
        document.getElementById("resumo-turma").innerText = turmaAtual;
        document.getElementById("resumo-modalidade").innerText = MODALIDADES[modalidadeAtual]?.nome || modalidadeAtual;
        document.getElementById("resumo-acertos").innerText = `${acertos}/20`;
        document.getElementById("resumo-erros").innerText = erros;
        document.getElementById("resumo-tempo").innerText = `${tempoMedio.toFixed(2)}s`;
        document.getElementById("resumo-sequencia").innerText = maiorSequencia;
        document.getElementById("resumo-status").innerHTML = modoTreino ? `<span class="tag tag-participante">Treino</span>` : `<span class="tag tag-classificado">Oficial</span>`;
        mostrarTela("tela-resultado");
        if (!modoTreino) {
            const db = getDB();
            if (db) {
                const idPartida = `partida_${Date.now()}`;
                await db.ref(`${CAMINHO_PARTIDAS}/${idPartida}`).set(resultado);
                const chaveAl = chaveAlbum(alunoAtual, turmaAtual);
                await db.ref(`${CAMINHO_RANKING_RESUMO}/best/${modalidadeAtual}/${chaveAl}`).transaction(atual => {
                    if (!atual || (Number(resultado.pontos) > Number(atual.pontos))) return resultado;
                    return;
                });
            }
        }
    }
    // ▲▲▲ FIM [CL.09]

    // ▼▼▼ [CL.10] Meta Pessoal, Home Cards, Hall da Fama e Coach IA ──
    async function compilarDadosAluno(nome, turma) {
        const db = getDB();
        let todasPartidas = [];
        if (db) {
            try {
                const snap = await db.ref(CAMINHO_PARTIDAS).once("value");
                todasPartidas = Object.values(snap.val() || {}).filter(p => normalizarNome(p.nome) === normalizarNome(nome) && p.turma === turma);
            } catch(e) {}
        }
        const partidas = todasPartidas.filter(p => (p.acertos + p.erros) >= TOTAL_PERGUNTAS);
        const totalPartidas = partidas.length;
        const melhorPontuacao = partidas.length ? Math.max(...partidas.map(p => Number(p.pontos) || 0)) : 0;
        const totalAcertos = todasPartidas.reduce((s, p) => s + (Number(p.acertos) || 0), 0);
        const partidasCom20Acertos = partidas.filter(p => Number(p.acertos) === 20).length;
        const maiorSequenciaMax = partidas.length ? Math.max(...partidas.map(p => Number(p.maiorSequencia) || 0)) : 0;
        const mapaGlobal = await obterDesempenhoOperacoesGlobal(nome, turma);
        let dominadas = 0;
        FATORES_MAPA.forEach(a => FATORES_MAPA.forEach(b => {
            const h = normalizarHistoricoOperacao(mapaGlobal[`${a}x${b}`]);
            if (estadoDaOperacao(h) === "verde") dominadas++;
        }));
        return {
            totalPartidas, melhorPontuacao, totalAcertos, partidasCom20Acertos,
            maiorSequenciaMax, operacoesDominadas: dominadas,
            _medalhasPersistidas: await obterMedalsFirebase(nome, turma)
        };
    }

    async function salvarResumoHall(nome, turma, dados, persistidas, secoesCompletas, estrelas) {
        const db = getDB();
        if (!db) return;
        try {
            const chave = chaveAlbum(nome, turma);
            const resumo = {
                nome, turma,
                qtdMedalhas: Object.keys(persistidas).length,
                qtdEstrelas: estrelas,
                dominadas: dados.operacoesDominadas,
                totalAcertos: dados.totalAcertos,
                totalPartidas: dados.totalPartidas,
                atualizadoEm: Date.now()
            };
            await db.ref(`${CAMINHO_HALL_RESUMO}/${chave}`).set(resumo);
        } catch(e) {}
    }
    // ▲▲▲ FIM [CL.10]

    // ▼▼▼ [CL.11] Sub-painéis do Professor da Classificatória ──────────
    async function renderizarPainelEtapa() {
        const container = document.getElementById("painel-etapa-conteudo");
        if (!container) return;
        const d = await obterDadosEtapa(true);
        const fase = calcularFaseEtapa(d);
        container.innerHTML = `<div class="painel-etapa-linha"><span class="painel-etapa-rotulo">Fase da Etapa</span><span class="painel-etapa-valor">${fase}</span></div>`;
    }
    async function renderizarPainelVotacao() {
        const c = document.getElementById("painel-votacao-conteudo");
        if (c) c.innerHTML = `<div>Sistema de votação pronto.</div>`;
    }
    async function renderizarPainelConfig() {
        const p1 = document.getElementById("config-percentual-mapa");
        const p2 = document.getElementById("config-min-partidas");
        if (p1 && p2) { p1.value = 30; p2.value = 10; }
    }
    async function renderizarDestaquesPainel() {
        const c = document.getElementById("destaques-painel-conteudo");
        if (c) c.innerHTML = `<div class="destaques-prof-vazio">Selecione uma turma para carregar destaques.</div>`;
    }
    async function renderizarHeatmapTurma() {
        const c = document.getElementById("heatmap-conteudo");
        if (c) c.innerHTML = `<div class="heatmap-vazio">Heatmap pronto para consulta.</div>`;
    }
    async function renderizarSugestoesIntervencao() {
        const c = document.getElementById("sugestoes-painel-conteudo");
        if (c) c.innerHTML = `<div class="sugestoes-vazio">Selecione a turma para ver sugestões.</div>`;
    }
    async function renderizarRankingMapaPercentual() {
        const c = document.getElementById("ranking-mapa-conteudo");
        if (c) c.innerHTML = `<div class="heatmap-vazio">Ranking pronto.</div>`;
    }
    async function renderizarPainelEvento() {
        const c = document.getElementById("painel-evento-conteudo");
        if (c) c.innerHTML = `<div class="painel-evento-vazio">Gerenciador de evento pronto.</div>`;
    }
    // ▲▲▲ FIM [CL.11]

    // ▼▼▼ [CL.12] Exportação Global e Ponte window.copaApp ─────────────
    window.abrirHallDaFama = () => { mostrarTela("tela-hall-fama"); };
    window.abrirAlbum = () => { mostrarTela("tela-album"); };
    window.abrirDetalhesEtapa = () => { document.getElementById("modal-detalhes-etapa")?.classList.remove("hidden"); };
    window.abrirBuscarAluno = () => { mostrarTela("tela-perfil"); };
    window.abrirMeuDesempenho = () => { mostrarTela("tela-desempenho"); };
    window.abrirVotacao = () => { document.getElementById("modal-votacao")?.classList.remove("hidden"); };
    window.abrirAjudaIA = () => { document.getElementById("modal-ajuda-ia")?.classList.remove("hidden"); };
    window.abrirMeuProgresso = () => { mostrarTela("tela-meu-progresso"); };
    window.verificarResposta = verificarResposta;
    window.forcarFinalizacao = () => { finalizarCircuito(); };
    window.jogarNovamente = () => { iniciarPartidaClassificatoria(); };
    window.voltarEscolherModalidade = () => { mostrarTela("tela-single"); };
    window.iniciarTreinoDaTelaResultado = () => { iniciarPartidaTreino(); };
    window.fecharModalOperacao = () => { document.getElementById("modal-operacao")?.classList.add("hidden"); };
    window.fecharCertificado = fecharCertificado;
    window.imprimirCertificado = imprimirCertificado;
    window.fecharModalNovoCertificadoFila = fecharModalNovoCertificadoFila;
    window.fecharGuiaTreino = () => { document.getElementById("modal-guia-treino")?.classList.add("hidden"); };
    window.fecharFeedbackErro = () => { document.getElementById("feedback-erro-treino")?.classList.add("hidden"); };
    window.fecharMapaCompleto = () => { document.getElementById("modal-mapa-completo")?.classList.add("hidden"); };
    window.fecharModalHallMestres = () => { document.getElementById("modal-hall-mestres")?.classList.add("hidden"); };
    window.fecharModalHallCategoria = () => { document.getElementById("modal-hall-categoria")?.classList.add("hidden"); };
    window.fecharAjudaIA = () => { document.getElementById("modal-ajuda-ia")?.classList.add("hidden"); };
    window.fecharMenuTreino = () => { document.getElementById("modal-menu-treino")?.classList.add("hidden"); };
    window.fecharModalComoFuncionaAlbum = () => { document.getElementById("modal-explicacao-album")?.classList.add("hidden"); };
    window.fecharModalComoFuncionaHall = () => { document.getElementById("modal-explicacao-hall")?.classList.add("hidden"); };
    window.fecharModalComoFuncionaMinhasPos = () => { document.getElementById("modal-explicacao-minhas-pos")?.classList.add("hidden"); };
    window.fecharModalComoFuncionaProgresso = () => { document.getElementById("modal-explicacao-progresso")?.classList.add("hidden"); };
    window.fecharModalComoFuncionaDesempenho = () => { document.getElementById("modal-explicacao-desempenho")?.classList.add("hidden"); };
    window.fecharModalComoFuncionaMapa = () => { document.getElementById("modal-explicacao-mapa")?.classList.add("hidden"); };
    window.fecharModalComoFuncionaRitmo = () => { document.getElementById("modal-explicacao-ritmo")?.classList.add("hidden"); };
    window.fecharModalComoFuncionaMapaHome = () => { document.getElementById("modal-explicacao-mapa-home")?.classList.add("hidden"); };
    window.fecharRevelacaoPosicao = () => { document.getElementById("modal-revelacao-posicao")?.classList.add("hidden"); };
    window.fecharModalVotacao = () => { document.getElementById("modal-votacao")?.classList.add("hidden"); };
    window.fecharDetalhesEtapa = () => { document.getElementById("modal-detalhes-etapa")?.classList.add("hidden"); };
    window.fecharDetalheMedalha = () => { document.getElementById("modal-medalha-detalhe")?.classList.add("hidden"); };
    window.fecharOnboardingAlbum = () => { document.getElementById("modal-album-onboarding")?.classList.add("hidden"); };
    window.fecharModalSecaoCompleta = () => { document.getElementById("modal-secao-completa")?.classList.add("hidden"); };
    window.iniciarTreinoAnonimo = () => { treinoAnonimo = true; modoTreino = true; iniciarPartidaTreino(); };
    window.iniciarPartidaTreino = () => { modoTreino = true; iniciarPartidaClassificatoria(); };
    window.iniciarPartidaClassificatoria = () => {
        finalizando = false; jogoAtivo = true; perguntaAtual = 0; pontosAcumulados = 0; acertos = 0; erros = 0;
        temposCorretas = []; temposRespostas = [];
        mostrarTela("tela-jogo");
        proximaPergunta();
    };

    window.classificatoriaModulo = {
        renderizarPainelEtapa,
        renderizarPainelVotacao,
        renderizarPainelConfig,
        renderizarDestaquesPainel,
        renderizarHeatmapTurma,
        renderizarSugestoesIntervencao,
        renderizarRankingMapaPercentual,
        renderizarPainelEvento
    };
    // ▲▲▲ FIM [CL.12]

// ▼▼▼ [CL.14] Exportar para o window (funciona com type="module")
window.atualizarTelaInicialComEtapa = atualizarTelaInicialComEtapa;
window.preencherHomeEsports = preencherHomeEsports;
window.renderizarMapaHome = renderizarMapaHome;
window.renderizarMetaPessoal = renderizarMetaPessoal;
window.iniciarTreinoInteligenteDaHome = iniciarTreinoInteligenteDaHome;
window.jogarModalidadeHome = jogarModalidadeHome;
window.treinarModalidadeHome = treinarModalidadeHome;
window.abrirCorrida = abrirCorrida;
window.abrirAlbum = abrirAlbum;
window.fecharModalSecaoCompleta = fecharModalSecaoCompleta;
window.fecharDetalheMedalha = fecharDetalheMedalha;
window.fecharOnboardingAlbum = fecharOnboardingAlbum;
window.abrirDetalheOperacao = abrirDetalheOperacao;
window.voltarDetalhe = voltarDetalhe;
window.trocarModMapaPerfil = trocarModMapaPerfil;
window.mudarTabuadaHeatmap = mudarTabuadaHeatmap;
window.abrirHeatmapOperacao = abrirHeatmapOperacao;
window.abrirPerfilAlunoHeatmap = abrirPerfilAlunoHeatmap;
window.alternarMostrarSemDados = alternarMostrarSemDados;

})();
