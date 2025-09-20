const { registrarGatilho } = require('../gatilhos');
const { isAdmin } = require('../utils/admin');

module.exports = async (sock, msg, args) => {
  const { from, sender, body } = msg;

  // 🛡️ Blindagem contra mensagens sem texto
  if (!body || typeof body !== 'string') {
    return sock.sendMessage(from, {
      text: '⚠️ Este comando só funciona com mensagens de texto.',
      quoted: msg
    });
  }

  const partes = body.replace('.nanoadd', '').trim().split(',');
  if (partes.length < 2) {
    return sock.sendMessage(from, {
      text: '❌ Formato inválido. Use:\n.nanoadd (.gatilho), {resposta}',
      quoted: msg
    });
  }

  const gatilho = partes[0].replace(/[().]/g, '').trim().toLowerCase();
  const resposta = partes.slice(1).join(',').trim();

  if (!gatilho || !resposta) {
    return sock.sendMessage(from, {
      text: '⚠ Gatilho ou resposta ausente. Verifique o formato.',
      quoted: msg
    });
  }

  const autorizado = await isAdmin(from, sender, sock);
  if (!autorizado) {
    return sock.sendMessage(from, {
      text: '🚫 Apenas administradores podem adicionar nanorespostas.',
      quoted: msg
    });
  }

  const resultado = registrarGatilho(from, gatilho, resposta);
  return sock.sendMessage(from, {
    text: resultado,
    quoted: msg
  });
};