const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require("@whiskeysockets/baileys");
const pino = require("pino");
const path = require("path");
const qrcodeTerminal = require("qrcode-terminal");
const fs = require("fs");
const { isAdmin } = require("./utils/admin");
const FILE_CONFIG = path.join(__dirname, "../config/config.json");
const { carregarConcorrentes, salvarConcorrentes } = require("./concorrentes");
const { carregarBurladores, salvarBurladores } = require("./burladores");
const { carregarBoasVindas } = require("./boasvindas");
const { carregarCompras } = require("./compras");
// ===== Banco de dados =====
const clientesPath = "./clientes.json";
let clientes = {};
if (fs.existsSync(clientesPath)) {
  try { clientes = JSON.parse(fs.readFileSync(clientesPath)); } 
  catch { clientes = {}; }
}

// ===== Tabela de pacotes =====
const tabelaMegas = [
  { mb: 1024, mt: 18 },     // 1GB
  { mb: 2048, mt: 36 },     // 2GB
  { mb: 3072, mt: 54 },     // 3GB
  { mb: 4096, mt: 72 },     // 4GB
  { mb: 5120, mt: 90 },     // 5GB
  { mb: 6144, mt: 108 },    // 6GB
  { mb: 7168, mt: 126 },    // 7GB
  { mb: 8192, mt: 144 },    // 8GB
  { mb: 9216, mt: 162 },    // 9GB
  { mb: 10240, mt: 180 }    // 10GB
];


// ===== Métodos de pagamento permitidos =====
const metodosPermitidos = {
  mpesa: {
    numeros: ["857869798"],
    nomes: ["FATIMA DJESTAR", "FATIMA"]
  },
  emola: {
    numeros: ["868350271"],
    nomes: ["FATIMA DJESTAR", "FATIMA"]
  }
};

// ===== Contador e limite =====
const limiteTransferencias = 10;
let enviosEmAndamento = {};

let totalEnviosBot = Object.values(clientes)
  .reduce((total, c) => {
    const grupos = Object.values(c || {});
    return total + grupos.reduce((s, cg) => s + (cg.historico?.filter(h => h.tipo === "saida").length || 0), 0);
  }, 0);

// ===== Funções auxiliares =====
function salvarClientes() {
  fs.writeFileSync(clientesPath, JSON.stringify(clientes, null, 2));
}

function garantirCliente(numeroCliente, grupoId) {
  if (!clientes[numeroCliente]) clientes[numeroCliente] = {};
  if (!clientes[numeroCliente][grupoId]) {
    clientes[numeroCliente][grupoId] = {
      saldo: 0,
      chavesUsadas: [],
      historico: [],
      transferenciasHoje: 0,
      totalCompras: 0
    };
  } else {
    const c = clientes[numeroCliente][grupoId];
    c.saldo = c.saldo || 0;
    c.chavesUsadas = Array.isArray(c.chavesUsadas) ? c.chavesUsadas : [];
    c.historico = Array.isArray(c.historico) ? c.historico : [];
    c.transferenciasHoje = c.transferenciasHoje || 0;
    c.totalCompras = c.totalCompras || 0;
  }
  return clientes[numeroCliente][grupoId];
}

function normalizarValor(str) {
  if (!str) return 0;
  str = str.replace(/\s/g, "");
  if (str.includes(",")) str = str.replace(/\./g, "").replace(",", ".");
  const valor = parseFloat(str);
  return isNaN(valor) ? 0 : valor;
}

function extrairComprovativo(msg) {
  let chave = null, valor = null;

  const chaveMovitel = msg.match(/ID da transa[cç][aã]o\s+([A-Z0-9.\-]+)/i);
  const valorMovitel = msg.match(/Transferiste\s+([\d.,]+)\s*MT/i);

  const chaveEmola = msg.match(/Conteudo:\s*(\d+)/i);
  const valorEmola = msg.match(/Transferiste\s+([\d.,]+)\s*MT/i);

  const chaveMPesa = msg.match(/Confirmado\s+([A-Z0-9]{8,20})/i);
  const valorMPesa = msg.match(/Recebeste\s+([\d.,]+)\s*MT/i);

  if (chaveMovitel) chave = chaveMovitel[1].toUpperCase();
  else if (chaveEmola) chave = "EMOLA-" + chaveEmola[1];
  else if (chaveMPesa) chave = chaveMPesa[1].toUpperCase();

  if (valorMovitel) valor = normalizarValor(valorMovitel[1]);
  else if (valorEmola) valor = normalizarValor(valorEmola[1]);
  else if (valorMPesa) valor = normalizarValor(valorMPesa[1]);

  return { chave, valor };
}

const { exec } = require("child_process");

function enviarMegas(numeroDestino, mb) {
  const caminhoQuantidade = `"${process.cwd()}\\quantidade.txt"`;
  const caminhoNumero = `"${process.cwd()}\\numero.txt"`;

  // Grava os arquivos localmente
  fs.writeFileSync("quantidade.txt", String(mb));
  fs.writeFileSync("numero.txt", String(numeroDestino));

  // Envia quantidade.txt
  exec(`adb push ${caminhoQuantidade} /sdcard/MacroDroid/quantidade.txt`, (err1) => {
    if (err1) return console.error("❌ Erro ao enviar quantidade.txt:", err1.message);
    console.log("✅ quantidade.txt enviado via USB");

    // Envia numero.txt
    exec(`adb push ${caminhoNumero} /sdcard/MacroDroid/numero.txt`, (err2) => {
      if (err2) return console.error("❌ Erro ao enviar numero.txt:", err2.message);
      console.log("✅ numero.txt enviado via USB");

      // Dispara o macro
      exec(`adb shell am broadcast -a com.wilsonmegas.START`, (err3) => {
        if (err3) return console.error("❌ Erro ao chamar MacroDroid:", err3.message);
        console.log("✅ MacroDroid disparado com sucesso");
      });
    });
  });
}
async function enviarResumoParaAdministrador(sock, adminNumero) {
  const jidAdmin = `${adminNumero}@s.whatsapp.net`;

  let totalEnvios = 0;
  let totalValor = 0;
  let totalMB = 0;

  for (const numero in clientes) {
    for (const grupo in clientes[numero]) {
      const dados = clientes[numero][grupo];
      const envios = dados.historico?.filter(h => h.tipo === "saida") || [];
      totalEnvios += envios.length;
      totalValor += envios.reduce((s, h) => s + (h.valor || 0), 0);
      totalMB += envios.reduce((s, h) => s + (h.mb || 0), 0);
    }
  }

  const totalGB = (totalMB / 1024).toFixed(2);
  const mensagem = `📊 *Resumo das vendas do bot*\n\n✅ Envios realizados: ${totalEnvios}\n💰 Valor total arrecadado: ${totalValor}MT\n📦 Megas enviados: ${totalGB}GB`;

  await sock.sendMessage(jidAdmin, { text: mensagem });
}
function resetContadorBotDiario(sock, adminNumero) {
  const agora = new Date();
  const proximaMeiaNoite = new Date(
    agora.getFullYear(),
    agora.getMonth(),
    agora.getDate() + 1,
    0, 0, 0
  );
  const msAteMeiaNoite = proximaMeiaNoite - agora;

  setTimeout(async () => {
    totalEnviosBot = 0;
    for (const numero in clientes) {
      for (const grupo in clientes[numero]) {
        clientes[numero][grupo].transferenciasHoje = 0;
      }
    }
    salvarClientes();
    console.log("🔄 Contador global e transferências diárias resetados!");

    // ✅ Envia resumo para o administrador
    await enviarResumoParaAdministrador(sock, adminNumero);

    // ✅ Reinicia o ciclo para o próximo dia
    resetContadorBotDiario(sock, adminNumero);
  }, msAteMeiaNoite);
}
function iniciarMensagensAutomaticas(sock) {
  setInterval(async () => {
    const agora = new Date();
    const hora = agora.getHours();
    const minuto = agora.getMinutes();

    const deveEnviar = (hora === 0 && minuto === 0) || (hora === 23 && minuto === 30);
    if (!deveEnviar) return;

    const gruposParticipando = await sock.groupFetchAllParticipating();
    const grupos = Object.keys(gruposParticipando); // pega os IDs dos grupos

    const mensagem = `📣 📅 *Hoje o modo é automático! meu dono dormiu agora comigo, manda o valor e siga as instruções abaixo e vas receber os megas em 30 segundos*

🔐 A partir de agora, só aceito envios automáticos.

1️⃣ Primeiro envie o *comprovativo* em texto (nome + valor + referência).

2️⃣ Depois envie o *número do beneficiário* numa outra mensagem.

⚠️ Imagens não são aceites. Apenas texto puro.`;

    for (const grupoId of grupos) {
      await sock.sendMessage(grupoId, { text: mensagem });
    }
  }, 60000);
}

function validarMetodoPagamento(msg) {
  let numeroDetectado = "";
  let nomeDetectado = "";

  const numeroMatch = msg.match(/\b(84|85|86)\d{7}\b/);
  if (numeroMatch) numeroDetectado = numeroMatch[0];

  const nomeMatch = msg.match(/--\s*([A-ZÁÉÍÓÚÃÕÇa-záéíóúãõç\s]+)/i);
  if (nomeMatch) nomeDetectado = nomeMatch[1].trim();

  for (const metodo in metodosPermitidos) {
    const { numeros, nomes } = metodosPermitidos[metodo];
    const numeroValido = numeros.includes(numeroDetectado);
    const nomeValido = nomes.some(n => nomeDetectado.toUpperCase().includes(n.toUpperCase()));

    if (numeroValido || nomeValido) {
      return {
        valido: true,
        metodo,
        numeroDetectado,
        nomeDetectado
      };
    }
  }

  return {
    valido: false,
    numeroDetectado,
    nomeDetectado
  };
}
// ===== Bot WhatsApp =====
async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState("auth");
  const sock = makeWASocket({ logger: pino({ level: "silent" }), auth: state });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (qr) qrcodeTerminal.generate(qr, { small: true });
    if (connection === "close") {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      if (shouldReconnect) startBot();
    } else if (connection === "open") console.log("✅ Bot conectado!");
  });

  resetContadorBotDiario(sock, "857869798"); // ✅ envia resumo e reinicia contador às 00h00
iniciarMensagensAutomaticas(sock); // ✅ agora está definida corretamente


  sock.ev.on("creds.update", saveCreds);



sock.ev.on("group-participants.update", async (update) => {
  const { id: grupoId, participants, action } = update;

  // ✅ Entrada de novos membros
  if (action === "add") {
    const concorrentes = carregarConcorrentes();
    const burladores = carregarBurladores();

    for (const jid of participants) {
      const numero = jid.replace(/[^0-9]/g, "");

      // 🔒 Remoção automática de concorrentes
      if (concorrentes.includes(numero)) {
        try {
          await sock.groupParticipantsUpdate(grupoId, [jid], "remove");
          await sock.sendMessage(grupoId, {
            text: `🚫 @${numero} está na lista de concorrentes e foi removido automaticamente.`,
            mentions: [jid],
          });
          console.log(`🚫 Concorrente removido ao entrar: ${numero}`);
        } catch (err) {
          console.error(`❌ Falha ao remover concorrente ${numero}:`, err.message);
          await sock.sendMessage(grupoId, {
            text: `⚠️ @${numero} está na lista de concorrentes, mas não pôde ser removido.`,
            mentions: [jid],
          });
        }
        continue;
      }

      // 🔒 Remoção automática de burladores
      if (burladores[numero]) {
        try {
          await sock.groupParticipantsUpdate(grupoId, [jid], "remove");
          await sock.sendMessage(grupoId, {
            text: `🚨 @${numero} está na lista de burladores e foi removido automaticamente.\n📝 Motivo: ${burladores[numero]}`,
            mentions: [jid],
          });
          console.log(`🚨 Burlador removido ao entrar: ${numero}`);
        } catch (err) {
          console.error(`❌ Falha ao remover burlador ${numero}:`, err.message);
          await sock.sendMessage(grupoId, {
            text: `⚠️ @${numero} está na lista de burladores, mas não pôde ser removido.`,
            mentions: [jid],
          });
        }
        continue;
      }

      // 👋 Boas-vindas personalizada
      let fotoPerfil;
      try {
        fotoPerfil = await sock.profilePictureUrl(jid, "image");
      } catch {
        fotoPerfil = null;
      }

      const saudacoes = carregarBoasVindas();
      const saudacaoGrupo = saudacoes[grupoId];
      const nome = clientes[numero]?.nome || "👤 novo membro";

      const textoBoasVindas = saudacaoGrupo
        ? saudacaoGrupo.replace(/@user/gi, `@${numero}`)
        : `🎉 Bem-vindo @${numero} ao grupo!

🔐 Este grupo é monitorado por sistema de *vendas automáticas*.
📦 Para começar, envie o *valor* e o *comprovativo*.
⚙️ Depois, mande o comando *.diário* com *1GB ou mais*.

👤 Nome detectado: *${nome}*
────────────────────────`;

      if (fotoPerfil) {
        await sock.sendMessage(grupoId, {
          image: { url: fotoPerfil },
          caption: textoBoasVindas,
          mentions: [jid],
        });
      } else {
        await sock.sendMessage(grupoId, {
          text: textoBoasVindas,
          mentions: [jid],
        });
      }

      await delay(500);
    }
  }

  // ✅ Saída de membros (proteção contra remoção indevida — sem mensagem)
  if (action === "remove") {
    const compras = carregarCompras();
    const bloqueados = [];

    for (const participante of participants) {
      const id = String(participante).replace(/[^0-9]/g, "");
      if (compras.some((c) => c.grupo === grupoId && c.usuario === id)) {
        bloqueados.push(participante);
      }
    }

    if (bloqueados.length > 0) {
      for (const bloqueado of bloqueados) {
        console.log(`❌ Remoção bloqueada: ${bloqueado}`);
      }
      return;
    }

    console.log(`✅ Participantes removidos: ${participants.join(", ")}`);
  }
});

sock.ev.on("messages.upsert", async ({ messages }) => {
  let m = messages[0];
  if (!m.message || m.key.fromMe) return;

  const from = m.key.remoteJid;
  const sender = m.key.participant || from;
  const numeroCliente = sender.split("@")[0];
  const nomeCliente = m.pushName || numeroCliente;
  const grupoId = from;

  const reply = (text, quoted = null, options = {}) =>
    sock.sendMessage(from, { text, ...options }, { quoted: quoted || m });

  let body = m.message.conversation || m.message.extendedTextMessage?.text || "";
  const cliente = garantirCliente(numeroCliente, grupoId);

  const texto = body.trim();
  const args = texto.split(/\s+/);
  const command = args[0]?.toLowerCase();

  const linhas = texto.split(/\r?\n/);
  let respondeu = false;

  // 🚫 Bloqueia envio de mídia e orienta o cliente
  const tipoM = Object.keys(m.message || {});
  const temMidia = tipoM.some(t =>
    ["imageMessage", "videoMessage", "documentMessage", "audioMessage"].includes(t)
  );

  if (temMidia) {
    await sock.sendMessage(from, { delete: m.key });

    await reply(
      `⚠️ *Comprovativos em imagem não são aceites.*\n` +
      `📄 Por favor, envie o comprovativo em *formato de texto* (nome + valor + referência).\n` +
      `📞 Depois disso, envie o número do beneficiário.`
    );

    respondeu = true;
    return;
  }

  for (let linha of linhas) {
    if (respondeu) break;
    linha = linha.trim();
    if (!linha) continue;
const ADMIN_PRINCIPAL = "258857869798";
const config = fs.existsSync(FILE_CONFIG) ? JSON.parse(fs.readFileSync(FILE_CONFIG)) : {};
const concorrenciaAtiva = config[from]?.concorrenciaAtiva ?? false;

for (let linha of linhas) {
  if (respondeu) break;
  linha = linha.trim();
  if (!linha) continue;

  const comandoAtual = linha.split(/\s+/)[0]?.toLowerCase();

  // 🔐 Bloqueio de comandos de concorrência
  const comandosConcorrencia = [
    '.criptconcorencia',
    '.verconcorrentes',
    '.detectar',
    '.addburlador'
  ];

  if (comandosConcorrencia.includes(comandoAtual) && !concorrenciaAtiva) {
    await reply(
      `🚫 Este comando está bloqueado.\n` +
      `❌ Modo concorrência está desativado.\n` +
      `🛠 Usa: .concorrencia on`
    );
    respondeu = true;
    break;
  }

  // ✅ Ativa/desativa modo concorrência
  if (comandoAtual === '.concorrencia') {
    const modo = args[1]?.toLowerCase();
    if (!['on', 'off'].includes(modo)) {
      await reply('⚙️ Usa: .concorrencia on | .concorrencia off');
      respondeu = true;
      break;
    }

    config[from] = config[from] || {};
    config[from].concorrenciaAtiva = modo === 'on';
    fs.writeFileSync(FILE_CONFIG, JSON.stringify(config, null, 2));

    await reply(
      modo === 'on'
        ? '✅ Modo concorrência ativado.\n🔍 Agora comandos de detecção estão liberados.'
        : '❌ Modo concorrência desativado.\n🚫 Comandos de detecção e criptografia foram bloqueados.'
    );

    respondeu = true;
    break;
  }

  // ✅ .permitirgrupo (admin)
  if (comandoAtual === '.permitirgrupo' && sender === ADMIN_PRINCIPAL) {
    config[from] = config[from] || {};
    config[from].grupoAutorizado = true;
    fs.writeFileSync(FILE_CONFIG, JSON.stringify(config, null, 2));
    await reply('✅ Grupo autorizado com sucesso.');
    respondeu = true;
    break;
  }

  // ✅ .saldo
  if (linha === ".saldo") {
    await reply(`💰 Seu saldo atual: ${cliente.saldo}MT`);
    respondeu = true;
    break;
  }

  // ✅ .resetsaldo <valor> (admin respondendo alguém)
  if (linha.startsWith(".resetsaldo")) {
    const partes = linha.split(" ");
    const valorRemover = parseFloat(partes[1]);

    if (isNaN(valorRemover)) {
      await reply("❌ Uso incorreto. Exemplo: .resetsaldo 50");
      respondeu = true;
      break;
    }

    const metadata = await sock.groupMetadata(grupoId);
    const isAdmin = metadata?.participants?.some(p =>
      p.id.includes(numeroCliente) && p.admin
    );

    if (!isAdmin) {
      await reply("🚫 Apenas administradores podem usar este comando.");
      respondeu = true;
      break;
    }

    const context = m.message?.extendedTextMessage?.contextInfo;
    const participante = context?.participant || m.key?.participant;
    const numeroAlvo = participante?.replace(/[^0-9]/g, "").slice(-9);

    if (!numeroAlvo) {
      await reply("❌ Não consegui identificar o número da pessoa respondida.");
      respondeu = true;
      break;
    }

    const clienteAlvo = garantirCliente(numeroAlvo, grupoId);

    if (clienteAlvo.saldo < valorRemover) {
      await reply(`⚠️ Saldo atual (${clienteAlvo.saldo}MT) é menor que ${valorRemover}MT.`);
      respondeu = true;
      break;
    }

    clienteAlvo.saldo -= valorRemover;
    clienteAlvo.historico.push({
      tipo: "ajuste",
      acao: "remocao",
      valor: -valorRemover,
      motivo: `comando manual por ${numeroCliente}`,
      data: new Date().toISOString()
    });

    salvarClientes();

    await reply(
      `✅ Removido ${valorRemover}MT do saldo de 258${numeroAlvo}\n` +
      `💰 Novo saldo: ${clienteAlvo.saldo}MT`
    );

    respondeu = true;
    break;
  }

  // ✅ Garante cliente por grupo
const cliente = garantirCliente(numeroCliente, grupoId);
// ✅ Processa comprovativo automático
if (/confirmado|id da transac|transferiste|recebeste|Conteudo/i.test(linha)) {
  const { chave, valor } = extrairComprovativo(linha);
  if (!chave || !valor) continue;

  const validacao = validarMetodoPagamento(linha);
  if (!validacao.valido) {
    await reply(`🚫 Pagamento recusado.\nNúmero ou nome não autorizado.\n🔍 Detectado:\n📱 ${validacao.numeroDetectado || "?"}\n👤 ${validacao.nomeDetectado || "?"}`);
    respondeu = true;
    break;
  }

  if (cliente.chavesUsadas.includes(chave)) {
    await reply("⚠️ Comprovativo já processado.");
  } else {
    cliente.chavesUsadas.push(chave);
    cliente.saldo += Number(valor);
    cliente.ultimoComprovativo = Number(valor);
    cliente.historico.push({ tipo: "entrada", valor: Number(valor), chave, data: new Date().toISOString() });

    await reply(`✅ *${valor}MT* adicionados à sua conta\n💳 Novo saldo: *${cliente.saldo}MT*.\n📦 Método detectado: ${validacao.metodo.toUpperCase()}`);
  }

  respondeu = true;
  break;
}

// ✅ Envio automático por número (1GB por envio)
if (/^\d{8,9}$/.test(linha)) {
  if (enviosEmAndamento[numeroCliente]) {
    await reply("⏳ Já estou processando um envio para você.\n📤 Aguarde 30 segundos antes de tentar novamente.");
    respondeu = true;
    break;
  }

  const saldoParaEnvio = cliente.ultimoComprovativo || 0;
  const pacote1GB = tabelaMegas.find(p => p.mb === 1024);

  if (!pacote1GB || saldoParaEnvio < pacote1GB.mt) {
    await reply(`⚠️ O valor do último comprovativo (${saldoParaEnvio}MT) é insuficiente para 1GB.`);
    respondeu = true;
    break;
  }

  enviosEmAndamento[numeroCliente] = true;

  let saldoRestante = saldoParaEnvio;
  let totalMB = 0;
  let enviosFeitos = 0;
  const jidComprador = `${numeroCliente}@s.whatsapp.net`;

  while (saldoRestante >= pacote1GB.mt) {
    saldoRestante -= pacote1GB.mt;
    cliente.saldo -= pacote1GB.mt;
    cliente.transferenciasHoje += 1;
    cliente.totalCompras += pacote1GB.mb;
    cliente.historico.push({
      tipo: "saida",
      valor: pacote1GB.mt,
      numeroDestino: linha,
      mb: pacote1GB.mb,
      data: new Date().toISOString()
    });

    enviarMegas(linha, pacote1GB.mb);
    totalEnviosBot += 1;
    totalMB += pacote1GB.mb;
    enviosFeitos += 1;
    await new Promise(r => setTimeout(r, 3000));
  }

  cliente.ultimoComprovativo = 0;
  salvarClientes();

  const totalGB = (totalMB / 1024).toFixed(2);
  const mensagemResumo = `✅ Envio nº ${totalEnviosBot} confirmado!
📤 Foram enviados ${enviosFeitos}x 1GB para ${linha} ✅

🙏 Obrigado @${numeroCliente}!
📆 Envios hoje: ${cliente.transferenciasHoje}
📈 Total acumulado: ${totalGB}GB
💰 Novo saldo: ${cliente.saldo}MT`;

  await sock.sendMessage(from, { text: mensagemResumo, mentions: [jidComprador] });

  const agora = new Date();
  const hora = agora.toLocaleTimeString('pt-PT', { hour12: false });
  const data = agora.toLocaleDateString('pt-PT');
  const notificacao = `ℹ️ Notificação automática

📞 Número: ${linha}
💾 Quantidade: ${totalMB}MB (${enviosFeitos}x 1GB)
⏰ Horário e Data: ${hora} - ${data}
────────────────────────`;

  await sock.sendMessage(from, { text: notificacao });

  setTimeout(() => {
    delete enviosEmAndamento[numeroCliente];
  }, 30000);

  respondeu = true;
  break;
}
}
}
// ✅ Comando !saldo
if (!respondeu && body.startsWith("!saldo")) {
  const clienteGlobal = clientes[numeroCliente] || {};
  const saldoTotal = Object.values(clienteGlobal).reduce((total, cg) => total + (cg.saldo || 0), 0);
  await reply(`🤖💰 Seu saldo total: *${saldoTotal}MT*`);
}

// ✅ Comando !enviar <valor> <número> (admin)
else if (body.startsWith("!enviar")) {
  const chatMeta = await sock.groupMetadata(from).catch(() => null);
  const admIds = chatMeta?.participants?.filter(p => p.admin)?.map(p => p.id) || [];
  if (!admIds.includes(sender)) {
    await sock.sendMessage(from, { text: "❌ Apenas administradores podem usar este comando." });
    return;
  }

  const partes = body.split(" ");
  if (partes.length < 3) {
    await sock.sendMessage(from, { text: "Uso correto: !enviar quantidade número" });
    return;
  }

  const quantidade = parseInt(partes[1]);
  const numeroDestino = partes[2];

  if (isNaN(quantidade) || !/^\d{8,9}$/.test(numeroDestino)) {
    await sock.sendMessage(from, { text: "❌ Valor ou número inválido." });
    return;
  }

  const pacote = tabelaMegas.filter(p => p.mt <= quantidade).sort((a, b) => b.mt - a.mt)[0];
  if (!pacote) {
    await sock.sendMessage(from, { text: `❌ Nenhum pacote disponível para ${quantidade}MT.` });
    return;
  }

  cliente.saldo -= pacote.mt;
  cliente.transferenciasHoje += 1;
  cliente.totalCompras += pacote.mb;
  cliente.historico.push({
    tipo: "saida",
    valor: pacote.mt,
    numeroDestino,
    mb: pacote.mb,
    data: new Date().toISOString()
  });
  salvarClientes();

  enviarMegas(numeroDestino, pacote.mb);
  totalEnviosBot += 1;

  const totalMBEnviado = cliente.historico.filter(h => h.tipo === "saida").reduce((s, h) => s + (h.mb || 0), 0);
  const totalGB = (totalMBEnviado / 1024).toFixed(2);

  const dataAgora = new Date();
  const hora = dataAgora.toLocaleTimeString("pt-MZ");
  const data = dataAgora.toLocaleDateString("pt-MZ");

  const msgResumo = `✅ Megas enviados manualmente: ${pacote.mb}MB para ${numeroDestino}
💰 Novo saldo: ${cliente.saldo}MT
📈 Total acumulado: ${totalGB}GB`;

  await sock.sendMessage(from, { text: msgResumo });

  const msgNotificacao = `ℹ️ Notificação automática

📞 Número: ${numeroDestino}
💾 Quantidade: ${pacote.mb}MB
⏰ Horário e Data: ${hora} - ${data}
────────────────────────`;

  await sock.sendMessage(from, { text: msgNotificacao });
}

// ✅ Comando .diário <pacote> <número>
if (body.toLowerCase().startsWith(".diário")) {
  const partes = body.trim().split(" ");
  if (partes.length < 3) {
    await sock.sendMessage(from, { text: "❌ Usa: .diário <pacote> <número>. Ex: .diário 1gb 848888888" });
    return;
  }

  const pacoteTexto = partes[1].toLowerCase();
  const numeroDestino = partes[2].trim();

  if (!/^\d{8,9}$/.test(numeroDestino)) {
    await sock.sendMessage(from, { text: "❌ Número inválido. Usa formato 84xxxxxxx ou 85xxxxxxx." });
    return;
  }

  const mapaPacotes = {
    "1gb": 1024, "2gb": 2048, "3gb": 3072,
    "4gb": 4096, "5gb": 5120, "10gb": 10240
  };

  const mbSolicitado = mapaPacotes[pacoteTexto];
  if (!mbSolicitado) {
    await sock.sendMessage(from, { text: "❌ Pacote inválido. Usa: 1gb, 2gb, 3gb, 4gb, 5gb, 10gb." });
    return;
  }

    const pacote = tabelaMegas.find(p => p.mb === mbSolicitado);
  if (!pacote) {
    await sock.sendMessage(from, {
      text: `❌ Pacote de ${mbSolicitado}MB não está disponível na tabela.`
    });
    return;
  }

  if (cliente.saldo < pacote.mt) {
    await sock.sendMessage(from, {
      text: `🚫 Saldo insuficiente para o pacote de ${pacoteTexto}.\n💰 Precisas de ${pacote.mt}MT, mas tens apenas ${cliente.saldo}MT.`
    });
    return;
  }

  cliente.saldo -= pacote.mt;
  cliente.transferenciasHoje += 1;
  cliente.totalCompras += pacote.mb;
  cliente.historico.push({
    tipo: "saida",
    valor: pacote.mt,
    numeroDestino,
    mb: pacote.mb,
    data: new Date().toISOString()
  });
  salvarClientes();

  enviarMegas(numeroDestino, pacote.mb);
  totalEnviosBot += 1;

  const totalMBEnviado = cliente.historico
    .filter(h => h.tipo === "saida")
    .reduce((s, h) => s + (h.mb || 0), 0);
  const totalGB = (totalMBEnviado / 1024).toFixed(2);

  const maiorCompra = Math.max(...Object.values(clientes)
    .map(c => c[grupoId])
    .filter(cg => cg)
    .map(cg => (cg.historico?.filter(h => h.tipo === "saida").reduce((s, h) => s + (h.mb || 0), 0) / 1024) || 0)
  ) || 0;

  const resumo = `✅ Envio nº ${totalEnviosBot} confirmado!
📤 ${pacote.mb}MB enviados para ${numeroDestino}

📆 Envios hoje: ${cliente.transferenciasHoje}
📈 Total acumulado: ${totalGB}GB
🥇 Maior comprador no grupo: ${maiorCompra.toFixed(2)}GB
💰 Novo saldo: ${cliente.saldo}MT`;

  await sock.sendMessage(from, { text: resumo });

  const agora = new Date();
  const hora = agora.toLocaleTimeString("pt-MZ");
  const data = agora.toLocaleDateString("pt-MZ");
  const notificacao = `ℹ️ Notificação automática

📞 Número: ${numeroDestino}
📦 Pacote: ${pacote.mb}MB
💰 Valor: ${pacote.mt}MT
⏰ Horário: ${hora} - ${data}
────────────────────────`;

  await sock.sendMessage(from, { text: notificacao });
}

  if (command === '.criptconcorencia') {
  const base64 = texto.replace('.criptconcorencia', '')
    .replace(/[()\n\r\s]/g, '')
    .replace(/[^A-Za-z0-9+/=]/g, '')
    .trim();

  if (!base64) return reply('❌ Nenhum conteúdo detectado.');

  let listaDecodificada = [];
  try {
    const textoDecodificado = Buffer.from(base64, 'base64').toString('utf-8');
    listaDecodificada = textoDecodificado
      .split(',')
      .map(n => n.trim().replace(/[^0-9]/g, ''))
      .filter(n => /^258\d{9}$/.test(n));
  } catch {
    return reply('⚠ Erro ao decodificar a lista. Verifique o formato.');
  }

  if (!listaDecodificada.length) {
    return reply('⚠ Nenhum número válido encontrado após decodificação.');
  }

  const atuais = carregarConcorrentes();
  const novos = listaDecodificada.filter(n => !atuais.includes(n));
  const combinados = [...new Set([...atuais, ...novos])];
  salvarConcorrentes(combinados);

  let presentesNoGrupo = [];
  try {
    const metadata = await sock.groupMetadata(from);
    const membros = metadata.participants.map(p => p.id.split('@')[0]);
    presentesNoGrupo = listaDecodificada.filter(n => membros.includes(n));
  } catch {}

  await sock.sendMessage(from, { delete: m.key });

  let textoFinal = `🔐 Concorrência criptografada processada
📥 Processados: ${listaDecodificada.length}
✅ Adicionados: ${novos.length}
📦 Já estavam na base: ${listaDecodificada.length - novos.length}
👥 Presentes no grupo: ${presentesNoGrupo.length}
🧩 Total na base: ${combinados.length}`;

  if (presentesNoGrupo.length) {
    textoFinal += `\n\n🚨 Concorrentes ativos no grupo:\n` +
      presentesNoGrupo.map(n => `• ${n}`).join('\n');
  }

  return reply(textoFinal);
}// ✅ .addburlador <numero> <motivo>
if (command === '.addburlador') {
  const numeroAutor = sender.split('@')[0];
  if (numeroAutor !== donoBot) {
    return reply('🚫 Apenas o dono do bot pode usar este comando.');
  }

  const numero = args[1]?.replace(/[^0-9]/g, '');
  const motivo = texto.split(numero)[1]?.trim();

  if (!numero || numero.length < 9 || !motivo) {
    return reply('⚠️ Uso incorreto.\nExemplo: .addburlador 258849191008 Motivo completo...');
  }

  const burladores = carregarBurladores();
  burladores[numero] = motivo;
  salvarBurladores(burladores);

  return reply(`✅ Burlador adicionado:\n@${numero}\n📝 Motivo:\n${motivo}`);
}

// ✅ .verconcorrentes — lista todos os concorrentes registrados
if (command === '.verconcorrentes') {
  const lista = carregarConcorrentes();
  if (!lista.length) return reply('📭 Nenhum concorrente registrado.');
  const texto = lista.map((n, i) => `${i + 1}. ${n}`).join('\n');
  return reply(`📦 Concorrentes registrados:\n${texto}`);
}

// ✅ .limparcompras — apaga histórico de compras do grupo atual
if (command === '.limparcompras') {
  const todas = carregarCompras();
  const antes = todas.length;
  const filtradas = todas.filter(c => c.grupo !== from);
  salvarCompras(filtradas);
  const removidas = antes - filtradas.length;

  return reply(
    `🧹 Compras removidas com sucesso!\n` +
    `📦 Total apagado neste grupo: ${removidas} registro${removidas === 1 ? '' : 's'}.\n` +
    `✅ Agora o grupo está com histórico zerado.`
  );
}

// ✅ .detectar — analisa concorrência e atividade no grupo
if (command === '.detectar') {
  const config = fs.existsSync(FILE_CONFIG) ? JSON.parse(fs.readFileSync(FILE_CONFIG)) : {};
  const concorrenciaAtiva = config[from]?.concorrenciaAtiva;
  if (!concorrenciaAtiva) {
    return reply(`🚫 Modo concorrência está desativado.\n❌ Detecção bloqueada.\n🛠 Usa: .concorrencia on`);
  }

  const concorrentes = carregarConcorrentes();
  const compras = carregarCompras().filter(c => c.grupo === from);
  const usuariosAtivos = [...new Set(compras.map(c => c.usuario))];

  let membrosGrupo = [];
  try {
    const metadata = await sock.groupMetadata(from);
    membrosGrupo = metadata.participants.map(p => p.id.split('@')[0]);
  } catch {
    return reply(`⚠ Erro ao obter os membros do grupo.`);
  }

  const concorrentesNoGrupo = concorrentes.filter(n => membrosGrupo.includes(n));
  const ativosNoGrupo = usuariosAtivos.filter(n => membrosGrupo.includes(n));
  const faltantes = ativosNoGrupo.filter(u => !concorrentesNoGrupo.includes(u));
  const infiltrados = concorrentesNoGrupo.filter(c => !ativosNoGrupo.includes(c));

  let texto = `🕵️ Detecção de atividade:\n\n`;
  if (faltantes.length) {
    texto += `🚫 Clientes ativos não registrados como concorrentes:\n` + faltantes.map((id, i) => `${i + 1}. @${id}`).join('\n') + '\n\n';
  } else {
    texto += `✅ Todos os clientes ativos estão registrados.\n\n`;
  }
  if (infiltrados.length) {
    texto += `⚠ Concorrentes sem atividade registrada:\n` + infiltrados.map((id, i) => `${i + 1}. @${id}`).join('\n') + '\n\n';
  } else {
    texto += `✅ Todos os concorrentes têm atividade registrada.\n\n`;
  }
  texto += `📦 Concorrentes no grupo: ${concorrentesNoGrupo.length}\n👥 Clientes ativos no grupo: ${ativosNoGrupo.length}`;

  return sock.sendMessage(from, {
    text: texto,
    mentions: [...faltantes, ...infiltrados].map(id => `${id}@s.whatsapp.net`),
    quoted: m
  });
}



  if (command === '.abrirgrupo') {
  const minutos = parseInt(body.match(/\d+/)?.[0]);

  try {
    await sock.groupSettingUpdate(from, 'not_announcement');
    await sock.sendMessage(from, {
      text: minutos
        ? `🔓 Grupo aberto por ${minutos} minuto(s).\n⏱️ Será fechado automaticamente.`
        : `🔓 Grupo aberto indefinidamente.`
    });

    if (minutos && minutos >= 1 && minutos <= 1440) {
      setTimeout(async () => {
        try {
          await sock.groupSettingUpdate(from, 'announcement');
          await sock.sendMessage(from, {
            text: `🔒 Tempo expirado. Grupo fechado automaticamente.`
          });
        } catch {
          await sock.sendMessage(from, {
            text: `⚠ Erro ao tentar fechar o grupo.`
          });
        }
      }, minutos * 60 * 1000);
    }
  } catch {
    await sock.sendMessage(from, {
      text: `⚠ Erro ao tentar abrir o grupo.`
    });
  }
}if (command === '.fechargrupo') {
  const minutos = parseInt(body.match(/\d+/)?.[0]);

  if (minutos && minutos >= 1 && minutos <= 1440) {
    await sock.sendMessage(from, {
      text: `⏱️ Grupo será fechado automaticamente em ${minutos} minuto(s).`
    });

    setTimeout(async () => {
      try {
        await sock.groupSettingUpdate(from, 'announcement');
        await sock.sendMessage(from, {
          text: `🔒 Tempo expirado. Grupo fechado automaticamente.`
        });
      } catch {
        await sock.sendMessage(from, {
          text: `⚠ Erro ao tentar fechar o grupo.`
        });
      }
    }, minutos * 60 * 1000);
  } else {
    try {
      await sock.groupSettingUpdate(from, 'announcement');
      await sock.sendMessage(from, {
        text: `🔒 Grupo fechado indefinidamente.`
      });
    } catch {
      await sock.sendMessage(from, {
        text: `⚠ Erro ao tentar fechar o grupo.`
      });
    }
  }
}
  const isGroup = from.endsWith('@g.us');
if (command === '.vercomprasgrupo') {
  const todas = carregarCompras().filter(c => c.grupo === from);
  const hoje = new Date();
  const dataFormatada = hoje.toLocaleDateString('pt-PT', {
    day: '2-digit', month: '2-digit', year: 'numeric'
  });
  const horaFormatada = hoje.toLocaleTimeString('pt-PT', {
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });

  const comprasHoje = todas.filter(c => {
    if (!c.data) return false;
    const dataCompra = new Date(c.data).toLocaleDateString('pt-PT');
    return dataCompra === dataFormatada;
  });

  const totalHojeGB = comprasHoje.reduce((acc, c) => acc + (c.quantidade / 1024), 0).toFixed(2);
  const clientesHoje = [...new Set(comprasHoje.map(c => c.usuario))];

  const rankingHoje = {};
  comprasHoje.forEach(c => {
    rankingHoje[c.usuario] = (rankingHoje[c.usuario] || 0) + (c.quantidade / 1024);
  });

  const maisCompradorHoje = Object.entries(rankingHoje)
    .sort((a, b) => b[1] - a[1])[0];

  const contagemHoras = {};
  comprasHoje.forEach(c => {
    const hora = new Date(c.data).getHours();
    contagemHoras[hora] = (contagemHoras[hora] || 0) + 1;
  });

  const topHoras = Object.entries(contagemHoras)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  const horasMortas = [];
  for (let h = 6; h <= 23; h++) {
    if (!contagemHoras[h]) horasMortas.push(h);
  }

  const texto =
    `🤖 *Relatório de Compras do Grupo*\n` +
    `📅 *Data:* ${dataFormatada} ${horaFormatada}\n\n` +
    `⏰ *Top 3 horas com mais compras:*\n` +
    (topHoras.length
      ? topHoras.map(h => `• ${h[0]}h → ${h[1]} compras`).join('\n')
      : '• Nenhuma compra registrada hoje') + '\n\n' +
    `💤 *Top 3 horas mais mortas (06h–23h):*\n` +
    (horasMortas.length
      ? horasMortas.slice(0, 3).map(h => `• ${h}h → 0 compras`).join('\n')
      : '• Todas as horas tiveram atividade') + '\n\n' +
    `📦 *Total vendido hoje:* ${totalHojeGB} GB\n` +
    `👥 *Clientes ativos:* ${clientesHoje.length}\n` +
    `🥇 *Maior comprador:* ` +
    (maisCompradorHoje
      ? `258${maisCompradorHoje[0]} → ${maisCompradorHoje[1].toFixed(2)} GB`
      : 'Ninguém comprou hoje.');

  return reply(texto);
}
  // ✅ .ban — remove participante por número, marcação ou resposta
  if (command === '.ban') {
    if (!isGroup) return reply('🚫 Só funciona em grupos.');
    const isAdminGrupo = await isAdmin(sender, from, sock);
    if (!isAdminGrupo) return reply('🚫 Apenas administradores podem banir participantes.');

    const contextInfo = m.message?.extendedTextMessage?.contextInfo;
    const citado = contextInfo?.participant;
    const mencionados = contextInfo?.mentionedJid || [];
    const textoLimpo = body.replace('.ban', '').trim();

    let numero = textoLimpo.replace(/[^0-9]/g, '');
    if (!numero && citado) {
      numero = citado.replace(/[^0-9]/g, '');
    } else if (!numero && mencionados.length) {
      numero = mencionados[0].replace(/[^0-9]/g, '');
    }

    if (!/^258\d{9}$/.test(numero)) {
      return reply('❌ Usa: .ban 25884xxxxxxx, responde à mensagem ou marca o número.');
    }

    const jid = `${numero}@s.whatsapp.net`;

    try {
      await sock.groupParticipantsUpdate(from, [jid], 'remove');
      return reply(`🚫 Participante banido: @${numero}`, null, { mentions: [jid] });
    } catch {
      return reply(`⚠ Falha ao remover @${numero}`, null, { mentions: [jid] });
    }
  }
if (command === '.todos') {
  if (!isGroup || !(await isAdmin(from, sender, sock))) {
    return reply('🚫 Apenas administradores podem usar .todos.');
  }

  const textoOriginal = body.slice(7).trim();
  if (!textoOriginal) return reply('❌ Usa: .todos <mensagem>');

  const metadata = await sock.groupMetadata(from);
  const membros = metadata.participants.map(p => p.id).filter(id => id !== sock.user.id);

  await sock.sendMessage(from, { delete: m.key }); // ✅ corrigido aqui
  await sock.sendMessage(from, {
    text: `📣 ${textoOriginal}`,
    mentions: membros
  });
}

  });
}

startBot();
