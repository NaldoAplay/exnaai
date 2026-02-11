/* ==========================================================
   NÚCLEO MESTRE EXNA AI - RESTAURAÇÃO TOTAL (ADS MODE)
   ========================================================== */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { 
    getFirestore, collection, addDoc, query, where, getDocs, orderBy, 
    serverTimestamp, updateDoc, doc, limit, arrayUnion, deleteDoc, getDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth, signInWithPopup, GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
// --- SISTEMA DE MEMÓRIA E HISTÓRICO EXNA AI ---
// Variável global para guardar o conhecimento
let conhecimentoExna = [];

// Carrega o arquivo JSON
fetch('conhecimento.json')
    .then(response => response.json())
    .then(dados => {
        conhecimentoExna = dados;
        console.log("Cérebro carregado!");
    })
    .catch(err => console.error("Erro ao carregar conhecimento.json", err));
// 1. Função que desenha o histórico na barra lateral
async function atualizarHistoricoLateral() {
    try {
        const sidebar = document.getElementById('history-list');
        if (!sidebar) return;

        const sessao = localStorage.getItem("exna-user-session");
        if (!sessao) return;
        const user = JSON.parse(sessao);

        const q = query(collection(db, "exna_memoria"), where("email", "==", user.email));
        const snap = await getDocs(q);

        sidebar.innerHTML = `<div style="padding:10px; font-size:10px; color:var(--ouro); opacity:0.8; font-family:'Orbitron';">PASTAS DE CONHECIMENTO</div>`;

        snap.forEach(docSnap => {
            const dados = docSnap.data();
            if (dados.assunto) {
                const item = document.createElement('div');
                item.style.cssText = "padding:12px; margin:5px; background:rgba(255,255,255,0.05); border-radius:5px; border-left:3px solid var(--ouro); cursor:pointer;";
                
                item.innerHTML = `
                    <div style="color:var(--ouro); font-weight:bold; font-size:11px;">📂 ${dados.assunto.toUpperCase()}</div>
                    <div style="font-size:9px; opacity:0.6;">Clique para continuar</div>
                `;

                // AQUI A MÁGICA: Clica e carrega as mensagens
                item.onclick = async () => {
    chatAtualId = docSnap.id; // Diz pro sistema que agora estamos nessa conversa
    const chatFlow = document.getElementById('chat-flow');
    chatFlow.innerHTML = ""; // Limpa a tela
    
    const mensagens = docSnap.data().mensagens || [];
    mensagens.forEach(m => {
        exibirMsg(m.autor === "ia" ? "EXNA AI" : (user.nome || "Você"), m.texto, m.autor === "ia" ? "ai-content" : "user-content", m.hora || "");
    });
    if(window.innerWidth < 768) toggleMenu();
};

                sidebar.appendChild(item);
            }
        });
    } catch (e) {
        console.error("Erro ao carregar histórico:", e);
    }
}

// 2. Comando para carregar o histórico assim que o site abrir
window.addEventListener('DOMContentLoaded', atualizarHistoricoLateral);

// 3. Função do botão NOVO CHAT (Limpa a tela, mas mantém a memória)
window.novoChat = () => {
    const chatFlow = document.getElementById('chat-flow');
    if (chatFlow) {
        chatFlow.innerHTML = ""; // Limpa visualmente o chat
        exibirMsg("EXNA AI", "Conversa arquivada. Iniciamos um novo tópico. Como posso ajudar?", "ai-content");
    }
    atualizarHistoricoLateral(); // Atualiza a lateral para garantir que nada sumiu
};
const firebaseConfig = {
    apiKey: "AIzaSyDbM3fYP_7PKTc-f7er80uYa8g6qHXpA2A",
    authDomain: "meta-stream-tv.firebaseapp.com",
    projectId: "meta-stream-tv",
    storageBucket: "meta-stream-tv.firebasestorage.app",
    messagingSenderId: "702549841412",
    appId: "1:702549841412:web:9a947fb7b5194703ff8751"
};

// Inicialização Segura
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

// A CHAVE MESTRE AGORA É GLOBAL E NÃO DÁ ERRO
window.chatAtualId = null;

// --- BLOCO DE MEMÓRIA (COLE LOGO ABAIXO DO DB) ---

// Essa função preenche a barra lateral
const atualizarSidebarLocal = (mensagens) => {
    const sidebar = document.getElementById('historico-recente');
    if (!sidebar) return;
    sidebar.innerHTML = "";
    
    // Filtra as perguntas do usuário, pega as 5 últimas e inverte a ordem
    const perguntas = mensagens.filter(m => m.autor === "user").slice(-5).reverse();
    
    perguntas.forEach(p => {
        const item = document.createElement('div');
        item.className = "historico-item";
        item.style.cssText = "padding:10px; margin:5px 0; border-left:3px solid gold; cursor:pointer; background:rgba(255,255,255,0.05); font-size:12px;";
        item.innerHTML = `💬 ${p.texto.substring(0, 20)}...`;
        item.onclick = () => { document.getElementById('user-input').value = p.texto; };
        sidebar.appendChild(item);
    });
};

// Carrega tudo ao abrir o site
window.addEventListener('DOMContentLoaded', async () => {
    try {
        const sessao = localStorage.getItem("exna-user-session");
        if (!sessao) return;
        const user = JSON.parse(sessao);

        // Busca no Firebase
        const q = query(collection(db, "exna_memoria"), where("email", "==", user.email), limit(1));
        const snap = await getDocs(q);

        snap.forEach(doc => {
            const dados = doc.data();
            if (dados && dados.mensagens) {
                // Atualiza a lateral com o que ela lembra
                atualizarSidebarLocal(dados.mensagens);
                
                // Se quiser que ela mostre as últimas mensagens no chat ao carregar:
                // dados.mensagens.slice(-5).forEach(m => exibirMsg(m.autor, m.texto));
            }
        });
    } catch (e) {
        console.error("Erro na memória EXNA:", e);
    }
});

// Estado do Usuário - Puxa do LocalStorage
let currentUser = JSON.parse(localStorage.getItem('exna-user-session')) || null;

// Função Extra para garantir que o nome mude na hora de enviar mensagem
const obterUsuario = () => JSON.parse(localStorage.getItem('exna-user-session')) || null;

// Função para injetar o nome na tela (Correção do "Visitante")
const carregarUserUI = () => {
    const user = obterUsuario();
    if (user) {
        const welcomeMsg = document.getElementById('welcome-msg');
        if(welcomeMsg) welcomeMsg.innerText = `Olá ${user.nome} • Bem-Vindo!`;
        
        const nSide = document.getElementById('user-name-sidebar');
        const pSide = document.getElementById('user-pic-sidebar');
        if(nSide) nSide.innerText = user.nome;
        if(pSide) pSide.src = user.avatar;
    }
};

/* ==========================================================
   SISTEMA DE TEMA INTELIGENTE (CORE SINCRONIZADO)
   ========================================================== */
const sincronizarTema = () => {
    const bg = localStorage.getItem('exna-bg') || '#0a0a0a';
    const img = localStorage.getItem('exna-img') || 'none';
    
    const getLuminance = (hex) => {
        if (!hex || hex.includes('gradient')) return 0;
        const c = hex.replace('#', '');
        if (c.length < 6) return 0;
        const r = parseInt(c.substr(0, 2), 16);
        const g = parseInt(c.substr(2, 2), 16);
        const b = parseInt(c.substr(4, 2), 16);
        return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    };

    const isLight = getLuminance(bg) > 0.6;
    const corTexto = isLight ? '#000000' : '#ffffff';

    document.documentElement.style.setProperty('--ouro', '#FFD700'); 
    document.documentElement.style.setProperty('--text-principal', corTexto);
    document.body.style.color = corTexto;
    
    if (img !== 'none') {
        document.body.style.background = `linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0.5)), ${img} center/cover no-repeat fixed`;
    } else {
        document.body.style.background = bg;
        document.body.style.backgroundImage = bg.includes('gradient') ? bg : 'none';
        document.body.style.backgroundAttachment = 'fixed';
    }
};

window.addEventListener('storage', sincronizarTema);

/* ==========================================================
   UI ENGINE: CONTROLE TOTAL (SIDEBAR E MODAIS)
   ========================================================== */
window.toggleMenu = (event) => {
    if (event) event.stopPropagation();
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('menu-overlay');
    if (!sidebar || !overlay) return;

    const isActive = sidebar.classList.toggle('active');
    overlay.style.display = isActive ? 'block' : 'none';
};

window.fecharAuth = () => { 
    const modal = document.getElementById('auth-modal');
    if(modal) modal.style.display = 'none'; 
};

document.addEventListener('click', (e) => {
    const sidebar = document.getElementById('sidebar');
    const authModal = document.getElementById('auth-modal');

    if (sidebar && sidebar.classList.contains('active')) {
        if (!sidebar.contains(e.target)) {
            window.toggleMenu();
        }
    }
    if (e.target === authModal) {
        window.fecharAuth();
    }
});

/* ==========================================================
   ENGINE EXNA AI - VERSÃO COM APRENDIZADO AUTOMÁTICO REAL
   ========================================================== */
/* ==========================================================
   ENGINE EXNA AI - VERSÃO COM COMANDO DE APAGAR (BORRACHA)
   ========================================================== */
/* ==========================================================
   ENGINE EXNA AI - VERSÃO COMPLETA (ADMIN + GUIADA + MULTI)
   ========================================================== */
// 1. A "Mochila" onde as respostas ficarão guardadas

window.normalizar = (texto) => {
    if (!texto) return "";
    return texto.toString()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "") // Tira acentos
        .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?!]/g, "") // Tira pontuação, mas mantém EMOJIS e LETRAS
        .trim();
};

let memoriaIA = [];

// 2. FUNÇÃO QUE LÊ O BANCO INTEIRO UMA VEZ SÓ
const sincronizarMemoria = async () => {
    try {
        const snap = await getDocs(collection(db, "exna_conhecimento"));
        memoriaIA = [];
        
        snap.forEach(doc => {
            const dados = doc.data();
            // SÓ ADICIONA SE A INTENÇÃO EXISTIR PARA EVITAR O ERRO
            if (dados.intencao) {
                memoriaIA.push({ 
                    pergunta: normalizar(dados.intencao), 
                    resposta: dados.resposta || "Sem resposta cadastrada",
                    categoria: dados.categoria || "Geral"
                });
            }
        });
        console.log("🧠 Memória carregada com sucesso!");
    } catch (e) {
        console.error("Erro ao carregar cérebro:", e);
    }
};
// 3. CHAMA A FUNÇÃO LOGO ABAIXO DELA PARA ELA RODAR AO ABRIR O SITE
sincronizarMemoria();

// Variável global para saber se estamos em uma conversa antiga ou nova
let chatAtualId = null; 

window.enviar = async () => {
    const input = document.getElementById('userInput') || document.getElementById('user-input');
    if (!input || !input.value.trim()) return;

    const textoOriginal = input.value.trim();
    const prompt = normalizar(textoOriginal);
    
    // Pega o usuário do PC
    const user = JSON.parse(localStorage.getItem("exna-user-session"));
    const nomeLogado = user?.nome || "Visitante"; 
    const agora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

    exibirMsg(nomeLogado, textoOriginal, "user-content", agora);
    input.value = "";

    let respostaIA = "";
    const buscaLimpa = prompt.toLowerCase();

    // ===============================
// PALAVRAS CURTAS IMPORTANTES
// ===============================
const palavrasCurtasValidas = [
    "oi", "ola", "ok", "sim", "nao", "top",
    "legal", "show", "massa", "valeu"
];


    // ===============================
// DETECÇÃO DE INTENÇÃO (SIMULADA)
// ===============================
let tipoIntencao = "geral";

if (
    buscaLimpa.startsWith("o que") ||
    buscaLimpa.startsWith("oq") ||
    buscaLimpa.includes("o que é") ||
    buscaLimpa.includes("para que serve") ||
    buscaLimpa.includes("me explica")
) {
    tipoIntencao = "conceito";
}
else if (
    buscaLimpa.includes("como fazer") ||
    buscaLimpa.includes("como criar") ||
    buscaLimpa.includes("passo a passo") ||
    buscaLimpa.includes("exemplo") ||
    buscaLimpa.includes("codigo")
) {
    tipoIntencao = "tutorial";
}
else if (
    buscaLimpa.includes("diferença") ||
    buscaLimpa.includes("diferença entre") ||
    buscaLimpa.includes("comparar")
) {
    tipoIntencao = "comparacao";
}
else if (
    buscaLimpa.includes("kkk") ||
    buscaLimpa.includes("haha") ||
    buscaLimpa.includes("rsrs") ||
    buscaLimpa.includes("😂") ||
    buscaLimpa.includes("🤣")
) {
    tipoIntencao = "humor";
}
else if (
    buscaLimpa.includes("oi") ||
    buscaLimpa.includes("ola") ||
    buscaLimpa.includes("bom dia") ||
    buscaLimpa.includes("boa tarde") ||
    buscaLimpa.includes("boa noite")
) {
    tipoIntencao = "saudacao";
}
console.log("INTENÇÃO DETECTADA:", tipoIntencao);


    // --- BUSCA DE CONTEXTO LOCAL (Substituindo getDoc) ---
    if (window.chatAtualId) {
        const historicoLocal = JSON.parse(localStorage.getItem("exna_historico") || "[]");
        const chatExistente = historicoLocal.find(h => h.id === window.chatAtualId);
        // categoriaAtual = chatExistente?.assunto || "Geral"; // Caso precise da categoria
    }
    // ===============================
// PRIORIDADE TOTAL PARA INTERAÇÃO
// ===============================
if (tipoIntencao === "saudacao" && window.jaCumprimentou) {
    respostaIA = "😄 Já estamos por aqui! Me diga o que você quer fazer agora.";
    responderIA(respostaIA);
    return;
}

if (tipoIntencao === "saudacao") {
    const saudacoes = [
        "Oi! 😄 Que bom te ver por aqui. Como posso te ajudar?",
        "Olá! 👋 Seja bem-vindo! Em que posso ajudar hoje?",
        "E aí! 😎 Pronto pra criar algo incrível?",
        "Oi! 😊 Fico feliz em te ver. O que vamos fazer agora?",
        "Salve! 🚀 Me conta, como posso te ajudar?"
    ];
    
    respostaIA = saudacoes[Math.floor(Math.random() * saudacoes.length)];

    window.jaCumprimentou = true;

    responderIA(respostaIA);
    return;
     
}

if (tipoIntencao === "humor") {
    respostaIA = "Kkkkk 😂 fico feliz que você curtiu! Quer continuar a resenha ou aprender algo novo?";
    responderIA(respostaIA);
    return;
}


    // --- SUA LÓGICA DE RESPOSTAS (QUEM SOU EU, CLIMA, CONTA) ---
    if (buscaLimpa === "quem sou eu" || buscaLimpa === "quem eu sou" || buscaLimpa.includes("me conhece")) {
        const frasesPositivas = ["Você é a mente brilhante conectada comigo agora!", "Você é quem comanda esta jornada tecnológica.", "Um mestre focado em evolução e grandes ideias!"];
        const motivacao = frasesPositivas[Math.floor(Math.random() * frasesPositivas.length)];
        respostaIA = user?.nome ? `Você é **${user.nome}**! E pelo que percebo, ${motivacao} ✨` : `No momento você está como **Visitante**, mas sinto que é alguém pronto para realizar grandes coisas! ✨`;
    }
    else if (buscaLimpa.includes("que horas") || buscaLimpa.includes("horario")) {
        respostaIA = `Agora são exatamente **${agora}**, **${nomeLogado}**.`;
    } 
    else if (/[0-9]/.test(buscaLimpa) && (buscaLimpa.includes("+") || buscaLimpa.includes("-") || buscaLimpa.includes("*") || buscaLimpa.includes("/"))) {
        try {
            const conta = textoOriginal.replace(/[a-z]/gi, "").replace(",", ".");
            const resultado = eval(conta);
            respostaIA = `O resultado dessa conta é **${resultado}**, **${nomeLogado}**. 🔢`;
        } catch (e) { respostaIA = "Não consegui calcular. Tente algo como: 25 * 4."; }
    }
    else if (buscaLimpa.includes("tempo") || buscaLimpa.includes("clima")) {
        const cidade = textoOriginal.replace(/tempo|clima|em|hoje/gi, "").trim();
        const urlClima = `https://www.google.com/search?q=previsão+do+tempo+${encodeURIComponent(cidade || 'minha+localização')}`;
        respostaIA = `Verificando o clima para você agora... ☁️ <br><br> <button onclick="window.open('${urlClima}', '_blank')" style="background:linear-gradient(45deg,#00d2ff,#3a7bd5); border:none; padding:10px; border-radius:8px; color:#fff; font-weight:bold; cursor:pointer; width:100%;">🌤️ VER PREVISÃO</button>`;
    }
    else if (buscaLimpa.includes("foto de") || buscaLimpa.includes("imagem de") || buscaLimpa.includes("video de") || buscaLimpa.includes("musica de")) {
        let termo = ""; let url = "";
        if (buscaLimpa.includes("foto") || buscaLimpa.includes("imagem")) {
            termo = textoOriginal.replace(/foto de|imagem de/gi, "").trim();
            url = `https://www.google.com.br/search?q=${encodeURIComponent(termo)}&tbm=isch`;
            respostaIA = `Localizando fotos de **${termo}**... 📸`;
        } else {
            termo = textoOriginal.replace(/video de|musica de|ouvir|assistir/gi, "").trim();
            url = `https://www.youtube.com/results?search_query=${encodeURIComponent(termo)}`;
            respostaIA = `Buscando vídeos de **${termo}**... 🎬`;
        }
        respostaIA += `<br><br><button onclick="window.open('${url}', '_blank')" style="background:linear-gradient(45deg,#FFD700,#FFA500); border:none; padding:12px; border-radius:8px; color:#000; font-weight:bold; cursor:pointer; width:100%;">🚀 ABRIR MÍDIA</button>`;
    }
    // --- LÓGICA DE PONTUAÇÃO (CONHECIMENTO.JSON) ---
    else {
        let melhorOpcao = null;
        let maiorPontuacao = 0;
        const palavrasPrompt = prompt.split(" ");

        // conhecimentoExna vem do seu arquivo JSON carregado
        conhecimentoExna.forEach(item => {
            const temaNormalizado = normalizar(item.tema);
let pontuacaoAtual = 0;

// ===============================
// FILTRO POR TIPO DE TEMA
// ===============================
if (temaNormalizado.startsWith("@saudacao") && tipoIntencao !== "saudacao") return;
if (temaNormalizado.startsWith("@humor") && tipoIntencao !== "humor") return;
if (temaNormalizado.startsWith("@elogio") && tipoIntencao !== "elogio") return;

// ===============================
// PONTUAÇÃO POR PALAVRAS
// ===============================
palavrasPrompt.forEach(palavra => {
    if (
        (palavra.length > 2 || palavrasCurtasValidas.includes(palavra)) &&
        temaNormalizado.includes(palavra)
    ) {
        pontuacaoAtual += 1;
    }
});

// ===============================
// BÔNUS POR INTENÇÃO
// ===============================
if (tipoIntencao === "conceito" && temaNormalizado.includes("o que")) {
    pontuacaoAtual += 2;
}
if (tipoIntencao === "tutorial" && temaNormalizado.includes("como")) {
    pontuacaoAtual += 3;
}
if (tipoIntencao === "comparacao" && temaNormalizado.includes("diferenca")) {
    pontuacaoAtual += 3;
}
if (tipoIntencao === "humor") {
    pontuacaoAtual += 2;
}

// ===============================
// PENALIZA TEMAS MUITO GRANDES
// ===============================
const tamanhoTema = temaNormalizado.split(" ").length;
pontuacaoAtual -= Math.floor(tamanhoTema / 6);

            
            

            if (pontuacaoAtual > maiorPontuacao) {
                maiorPontuacao = pontuacaoAtual;
                melhorOpcao = item;
            }
        });

        if (melhorOpcao && maiorPontuacao > 0) {
            respostaIA = melhorOpcao.info;
        } else {
            // Se não achou no JSON, tenta na memória local aprendida (localStorage)
            const memoriaAprendida = JSON.parse(localStorage.getItem("exna_memoria_ia") || "[]");
            const opc = memoriaAprendida.filter(m => prompt.includes(m.pergunta) || m.pergunta.includes(prompt));
            
            if (opc.length > 0) {
                respostaIA = opc[0].resposta;
            } else {
                // FALLBACK INTELIGENTE POR INTENÇÃO
                const buscaUrl = encodeURIComponent(textoOriginal);
            
                if (tipoIntencao === "conceito") {
                    respostaIA = `Boa pergunta, **${nomeLogado}**! 🤔 Ainda não tenho esse conceito salvo no meu cérebro, mas posso aprender.`;
                }
                else if (tipoIntencao === "tutorial") {
                    respostaIA = `Consigo te ajudar com isso, **${nomeLogado}**! 🚀 Ainda não tenho esse passo a passo salvo. Quer que eu aprenda agora?`;
                }
                else if (tipoIntencao === "humor") {
                    respostaIA = `Kkkkk 😂 gostei da energia! Mesmo quando não entendo tudo, a resenha continua 😅🔥`;
                }
                else {
                    respostaIA = `<div style="padding:15px; background:rgba(255,255,255,0.05); border-radius:12px; border:1px solid rgba(255,215,0,0.2); text-align:center;">
                        <p style="font-size:11px; opacity:0.8; margin-bottom:10px;">Ainda estou aprendendo sobre isso, **${nomeLogado}**. Posso pesquisar pra você:</p>
                        <button onclick="window.open('https://www.google.com/search?q=${buscaUrl}&udm=14', '_blank')" style="background:linear-gradient(45deg,#FFD700,#FFA500); border:none; padding:10px; border-radius:8px; color:#000; font-weight:bold; cursor:pointer; font-family:'Orbitron'; font-size:10px; width:100%;">🌐 PESQUISAR NO GOOGLE</button>
                    </div>`;
                }
            }
            
        }
    }

    const respostaFormatada = respostaIA.replace(/{nome}/g, nomeLogado);
    responderIA(respostaFormatada, agora);

    // --- SALVAMENTO NO HISTÓRICO LOCAL (Substituindo addDoc/updateDoc) ---
    if (user?.email) {
        let historico = JSON.parse(localStorage.getItem("exna_historico") || "[]");
        const msgU = { autor: "user", texto: textoOriginal, hora: agora };
        const msgI = { autor: "ia", texto: respostaFormatada, hora: agora };

        if (!window.chatAtualId) {
            const novoId = "chat_" + Date.now();
            window.chatAtualId = novoId;
            historico.push({
                id: novoId,
                email: user.email,
                assunto: textoOriginal.substring(0, 20),
                mensagens: [msgU, msgI],
                updatedAt: new Date().toISOString()
            });
        } else {
            const idx = historico.findIndex(h => h.id === window.chatAtualId);
            if (idx !== -1) {
                historico[idx].mensagens.push(msgU, msgI);
                historico[idx].updatedAt = new Date().toISOString();
            }
        }
        localStorage.setItem("exna_historico", JSON.stringify(historico));
        if (typeof atualizarHistoricoLateral === "function") atualizarHistoricoLateral();
    }
};
/* ==========================================================
   FUNÇÃO GLOBAL PARA O BOTÃO DE APAGAR FUNCIONAR 🗑️
========================================================== */
window.apagarDocumento = async (id, termo) => {
    // Confirmação para não apagar sem querer
    if (!confirm(`Mestre Edinaldo, tem certeza que deseja apagar essa resposta de "${termo}"?`)) return;

    try {
        // Importante: certifique-se que 'doc', 'db' e 'deleteDoc' estão importados no topo do arquivo
        const docRef = doc(db, "exna_conhecimento", id);
        await deleteDoc(docRef);
        
        alert("✅ Memória limpa com sucesso!");
        
        // Opcional: Avisa no chat que foi removido
        responderIA(`🗑️ A resposta para **"${termo}"** foi removida do meu cérebro.`, 
            new Date().toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'}));
            
    } catch (e) {
        console.error("Erro ao apagar:", e);
        alert("❌ Erro ao acessar o banco de dados para apagar.");
    }
};


// Salva a conversa no histórico de memória do Firebase
async function salvarMemoria(email, userMsg, iaMsg) {
    const ref = collection(db, "exna_memoria");
    const snap = await getDocs(ref);
    let docId = null;
    let mensagens = [];

    snap.forEach(d => {
        if (d.data().email === email) {
            docId = d.id;
            mensagens = d.data().mensagens || [];
        }
    });

    mensagens.push({ autor: "user", texto: userMsg, data: new Date().toISOString() });
    mensagens.push({ autor: "ia", texto: iaMsg, data: new Date().toISOString() });

    if (docId) {
        await updateDoc(doc(db, "exna_memoria", docId), {
            mensagens,
            updatedAt: serverTimestamp()
        });
            // Aqui você pode disparar a atualização da sidebar
    } else {
        await addDoc(ref, {
            email,
            mensagens,
            updatedAt: serverTimestamp()
        });
    }
}

// Atalho para resposta visual da IA
function responderIA(msg) {
    exibirMsg("EXNA AI", msg, "ai-content");
}

// Função de exibição na tela (HTML/DOM)
function exibirMsg(autor, texto, classe) {
    const flow = document.getElementById("chat-flow");
    if (!flow) return;

    const div = document.createElement("div");
    div.className = "row";
    const label = autor === "EXNA AI" ? 'EXNA <span style="color:var(--ouro)">AI</span>' : autor;
    
    div.innerHTML = `
        <div class="label" style="font-family:'Orbitron'; font-size:10px;">${label}</div>
        <div class="content-box ${classe}">
            ${texto.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>').replace(/\n/g, "<br>")}
        </div>
    `;
    flow.appendChild(div);
    flow.scrollTop = flow.scrollHeight;
}




/* ==========================================================
   NÚCLEO INTEGRADO EXNA AI - 100% LOCAL & PRIVADO
   ========================================================== */

window.currentUser = JSON.parse(localStorage.getItem('exna-user-session') || "null");

const getLocalUsers = () => JSON.parse(localStorage.getItem('exna_local_db_users') || "[]");
const saveLocalUsers = (users) => localStorage.setItem('exna_local_db_users', JSON.stringify(users));

window.sincronizarTudo = () => {
    const bg = localStorage.getItem('exna-bg') || '#0a0a0a';
    const txt = localStorage.getItem('exna-txt') || '#eee';
    const img = localStorage.getItem('exna-img') || 'none';
    const ouro = localStorage.getItem('exna-theme-color') || '#FFD700';

    if (img !== 'none' && img !== '') {
        document.body.style.background = `linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.6)), ${img} center/cover no-repeat fixed`;
    } else { document.body.style.background = bg; }
    
    document.body.style.color = txt;
    document.documentElement.style.setProperty('--ouro', ouro);

    const nomeSidebar = document.getElementById('user-name-sidebar');
    const fotoSidebar = document.getElementById('user-pic-sidebar');
    const welcomeMsg = document.getElementById('welcome-msg');

    if (window.currentUser) {
        if (nomeSidebar) nomeSidebar.innerText = window.currentUser.nome;
        if (fotoSidebar) fotoSidebar.src = window.currentUser.avatar;
        if (welcomeMsg) welcomeMsg.innerText = `${window.currentUser.nome} • Bem-Vindo!`;
        window.atualizarHistoricoLateral();
    }
};



/* ==========================================================
   PERFIL E LOGIN COM AJUSTES DE ENCAIXE MOBILE
   ========================================================== */

window.abrirPerfil = () => {
    const modal = document.getElementById('auth-modal');
    const content = document.getElementById('auth-content');
    if(!modal || !content) return;
    modal.style.display = 'flex';
    
    // Ajuste de largura para mobile
    const largura = window.innerWidth < 600 ? '90%' : '400px';

    if (window.currentUser) {
        content.innerHTML = `
            <div class="close-auth" onclick="window.fecharAuth()">X</div>
            <h2 style="font-family:'Orbitron'; color:var(--ouro); margin-bottom:15px; font-size:1.2rem;">PERFIL</h2>
            <img src="${window.currentUser.avatar}" id="p-img" style="width:85px;height:85px;border-radius:50%;border:2px solid var(--ouro);object-fit:cover;cursor:pointer;" onclick="document.getElementById('f-up').click()">
            <input type="file" id="f-up" hidden onchange="window.previewUp(this)">
            <input id="p-nome" class="auth-input" value="${window.currentUser.nome}" style="width:100%; box-sizing:border-box;">
            <button class="btn-main" onclick="window.salvarPerfil()" style="width:100%;">ATUALIZAR</button>
            <button class="btn-main" style="background:#222;color:#fff; width:100%;" onclick="window.logout()">SAIR</button>`;
    } else { window.renderLogin(); }
};

window.renderLogin = () => {
    document.getElementById('auth-content').innerHTML = `
        <div class="close-auth" onclick="window.fecharAuth()">X</div>
        <h2 style="font-family:'Orbitron'; color:var(--ouro); margin-bottom:15px;">LOGIN</h2>
        <input id="lEmail" class="auth-input" placeholder="E-mail" style="width:100%; box-sizing:border-box;">
        <input type="password" id="lPass" class="auth-input" placeholder="Senha" style="width:100%; box-sizing:border-box;">
        <button class="btn-main" onclick="window.login()" style="width:100%;">ENTRAR</button>
        <p class="auth-link" onclick="window.renderCadastro()">Criar conta local</p>`;
};

window.renderCadastro = () => {
    document.getElementById('auth-content').innerHTML = `
        <div class="close-auth" onclick="window.fecharAuth()">X</div>
        <h2 style="font-family:'Orbitron'; color:var(--ouro); margin-bottom:10px;">CADASTRO</h2>
        <img src="https://cdn-icons-png.flaticon.com/512/149/149071.png" id="reg-preview" style="width:65px;height:65px;border-radius:50%;border:2px solid var(--ouro);object-fit:cover;display:block;margin:0 auto 10px;">
        <input type="file" id="rFile" hidden onchange="window.previewRegister(this)">
        <p style="font-size:10px; color:var(--ouro); cursor:pointer; text-align:center;" onclick="document.getElementById('rFile').click()">[ Escolher Foto ]</p>
        <input id="rNome" class="auth-input" placeholder="Nome" style="width:100%; box-sizing:border-box;">
        <input id="rEmail" class="auth-input" placeholder="E-mail" style="width:100%; box-sizing:border-box;">
        <input type="password" id="rPass" class="auth-input" placeholder="Senha" style="width:100%; box-sizing:border-box;">
        <button class="btn-main" onclick="window.cadastrar()" style="width:100%;">FINALIZAR</button>`;
};

// Funções de suporte mantidas idênticas
window.login = () => {
    const e = document.getElementById('lEmail').value.trim();
    const s = document.getElementById('lPass').value.trim();
    const users = getLocalUsers();
    const user = users.find(u => u.email === e && u.senha === s);
    if (user) {
        localStorage.setItem('exna-user-session', JSON.stringify(user));
        location.reload();
    } else { alert("Não encontrado!"); }
};

window.cadastrar = () => {
    const n = document.getElementById('rNome').value.trim();
    const e = document.getElementById('rEmail').value.trim();
    const s = document.getElementById('rPass').value.trim();
    const a = window.tempRegAvatar || "https://cdn-icons-png.flaticon.com/512/149/149071.png";
    if(!n || !e || !s) return alert("Preencha tudo!");
    const users = getLocalUsers();
    const newUser = { nome: n, email: e, senha: s, avatar: a };
    users.push(newUser);
    saveLocalUsers(users);
    localStorage.setItem('exna-user-session', JSON.stringify(newUser));
    location.reload();
};

window.fecharAuth = () => { document.getElementById('auth-modal').style.display = 'none'; };
window.logout = () => { localStorage.removeItem('exna-user-session'); location.reload(); };

window.atualizarHistoricoLateral = () => {
    const lista = document.getElementById('history-list');
    if (!lista || !window.currentUser) return;
    const hist = JSON.parse(localStorage.getItem("exna_historico") || "[]").filter(h => h.email === window.currentUser.email);
    lista.innerHTML = '<div style="font-size: 10px; opacity: 0.5; margin-bottom: 10px;">HISTÓRICO LOCAL</div>';
    hist.reverse().forEach(chat => {
        const item = document.createElement('div');
        item.style = "padding:8px; cursor:pointer; font-size:12px; color:#eee; border-bottom:1px solid rgba(255,215,0,0.1);";
        item.innerHTML = `💬 ${chat.assunto}`;
        item.onclick = () => {
            window.carregarChat(chat.id);
            // AJUSTE MOBILE: Fecha a barra lateral se estiver no celular
            if(window.innerWidth < 1000 && typeof toggleMenu === 'function') toggleMenu();
        };
        lista.appendChild(item);
    });
};

window.carregarChat = (id) => {
    const chat = JSON.parse(localStorage.getItem("exna_historico") || "[]").find(h => h.id === id);
    if (!chat) return;
    window.chatAtualId = id;
    const flow = document.getElementById('chat-flow');
    if (document.getElementById('welcome-screen')) document.getElementById('welcome-screen').style.display = 'none';
    flow.innerHTML = "";
    chat.mensagens.forEach(m => exibirMsg(m.autor === "user" ? window.currentUser.nome : "EXNA AI", m.texto, m.autor === "user" ? "user-content" : "ia-content", m.hora));
};

window.previewRegister = (i) => {
    const r = new FileReader();
    r.onload = (e) => { document.getElementById('reg-preview').src = e.target.result; window.tempRegAvatar = e.target.result; };
    r.readAsDataURL(i.files[0]);
};

window.addEventListener('load', window.sincronizarTudo);