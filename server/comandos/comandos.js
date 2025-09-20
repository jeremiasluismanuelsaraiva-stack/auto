const fs = require('fs');
const path = require('path');
const { handleTransfer, confirmarTransferencia, cancelarTransferencia, consultarStatus, listarPendentes } = require('../handlers/transferHandler');
const { carregarGrupos, salvarGrupos } = require('./admin');
const { carregarAntilink, salvarAntilink } = require('./antilink');
const { carregarConcorrentes, adicionarConcorrentes, removerConcorrentes, analisarCodigo } = require('./concorrencia');

// 👑 Dono Supremo
const DONO_SUPREMO = '258857869798';

function isDonoSupremo(sender) {
  const numero = sender.split('@')[0];
  return numero === DONO_SUPREMO;
}

function executarComando({ command, args, body, sender, from, pushName, sock, msg }) {
  const reply = (text) => sock.sendMessage(from, { text });

  const autorizado = carregarGrupos().includes(from);
  const podeOperacional = autorizado;
  const podeCritico = isDonoSupremo(sender);

  // 🔍 Detectar comprovativo
  if (body && body.includes('comprovativo')) {
    return handleTransfer({ message: msg, socket: sock, remoteJid: from, sender, pushName });
  }

  // 📘 .ajuda
  if (command === '.ajuda') {
    return reply(`📚 *Comandos disponíveis:*\n
• .ajuda — mostra esta lista
• .bemvindo — envia saudação ao grupo
• .antilink on/off — ativa ou desativa proteção contra links
• .me — mostra seu ID
• .add gatilho resposta — cria comando personalizado
• .criptconcorrencia base64 — analisa código
• .confirmar ID — confirma comprovativo
• .canc ID — cancela comprovativo
• .status ID — consulta status
• .listarpendentes — lista comprovativos pendentes
• .permitir IDgrupo — autoriza grupo
• .revogar IDgrupo — remove grupo autorizado
• .lista — mostra grupos autorizados
• .dono — mostra o Dono Supremo`);
  }

  // 👋 .bemvindo
  if (command === '.bemvindo') {
    if (!podeCritico) return reply('⛔ Apenas o Dono Supremo pode usar este comando.');
    return reply(`👋 Olá, seja bem-vindo ao grupo!\n📌 Regras:\n• Sem spam\n• Sem links\n• Respeito acima de tudo\n🛡️ Protegido por sistemas antifraude.`);
  }

  // 🔗 .antilink
  if (command === '.antilink') {
    const status = args[0]?.toLowerCase();
    const mapa = carregarAntilink();
    mapa[from] = status === 'on';
    salvarAntilink(mapa);
    return reply(`🔗 Antilink ${status === 'on' ? 'ativado' : 'desativado'} neste grupo.`);
  }

  // 🧾 Transferência
  if (command === '.confirmar') {
    if (!podeCritico) return reply('⛔ Apenas o Dono Supremo pode usar este comando.');
    return reply(confirmarTransferencia(args[0], sender));
  }

  if (command === '.canc') {
    if (!podeCritico) return reply('⛔ Apenas o Dono Supremo pode usar este comando.');
    return reply(cancelarTransferencia(args[0], sender));
  }

  if (command === '.status') {
    return reply(consultarStatus(args[0]));
  }

  if (command === '.listarpendentes') {
    return reply(listarPendentes());
  }

  // 👑 Administração
  if (command === '.permitir') {
    if (!podeCritico) return reply('⛔ Apenas o Dono Supremo pode usar este comando.');
    const alvo = args[0];
    if (!alvo) return reply('⚠️ Informe o ID do grupo.');
    const grupos = carregarGrupos();
    if (!grupos.includes(alvo)) {
      grupos.push(alvo);
      salvarGrupos(grupos);
      return reply(`✅ Grupo autorizado: ${alvo}`);
    } else {
      return reply(`ℹ️ Grupo já está autorizado.`);
    }
  }

  if (command === '.revogar') {
    if (!podeCritico) return reply('⛔ Apenas o Dono Supremo pode usar este comando.');
    const alvo = args[0];
    const grupos = carregarGrupos().filter(g => g !== alvo);
    salvarGrupos(grupos);
    return reply(`🧹 Grupo removido da lista autorizada: ${alvo}`);
  }

  if (command === '.lista') {
    const grupos = carregarGrupos();
    if (grupos.length === 0) return reply('📦 Nenhum grupo autorizado.');
    return reply(`📋 Grupos autorizados:\n${grupos.map((g, i) => `• ${i + 1}. ${g}`).join('\n')}`);
  }

  if (command === '.dono') {
    return reply(`👑 Dono Supremo: ${DONO_SUPREMO}`);
  }

  // 🧩 Concorrência
  if (command === '.criptconcorrencia') {
    const base64 = args.join(' ').trim();
    const bloqueados = carregarConcorrentes();
    const resultado = analisarCodigo(base64, bloqueados);
    return reply(`📊 Análise concluída:\n🔢 Total: ${resultado.total}\n🚫 Detectados: ${resultado.encontrados}\n🧩 IDs: ${resultado.detectados.join(', ') || 'Nenhum'}`);
  }

  // 🆔 .me
  if (command === '.me') {
    return reply(`🆔 Seu ID: ${sender}`);
  }

  // ➕ .add gatilho resposta (placeholder)
  if (command === '.add') {
    return reply('⚠️ Sistema de comandos personalizados ainda não implementado.');
  }

  // 🔍 .scan (placeholder)
  if (command === '.scan') {
    return reply('🔍 Varredura iniciada... (em desenvolvimento)');
  }

  return null;
}

module.exports = { executarComando };