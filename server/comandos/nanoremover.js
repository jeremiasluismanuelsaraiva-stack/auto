const { carregarGatilhos, salvarGatilhos } = require('../gatilhos');
const { isAdmin } = require('../utils/admin');

module.exports = async (sock, msg, args) => {
  const { from, sender, body } = msg;

  if (!body || typeof body !== 'string') {
    return sock.sendMessage(from, {
      text: '⚠️ Este comando só funciona com mensagens de texto.',
      quoted: msg
    });
  }

  const partes = body.replace('.nanoremover', '').trim().split(',');
  const gatilho = partes[0]?.replace(/[().]/g, '').trim().toLowerCase();

  if (!gatilho) {
    return sock.sendMessage(from, {
      text: '❌ Formato inválido. Use:\n.nanoremover (.gatilho)',
      quoted: msg
    });
  }

  const autorizado = await isAdmin(from, sender, sock);
  if (!autorizado) {
    return sock.sendMessage(from, {
      text: '🚫 Apenas administradores podem remover nanorespostas.',
      quoted: msg
    });
  }

  const base = carregarGatilhos();
  if (!base[from] || !base[from][gatilho]) {
    return sock.sendMessage(from, {
      text: `⚠️ Nenhum gatilho "${gatilho}" encontrado neste grupo.`,
      quoted: msg
    });
  }

  delete base[from][gatilho];
  salvarGatilhos(base);

  return sock.sendMessage(from, {
    text: `✅ Gatilho removido com sucesso:\n🧠 ${gatilho}`,
    quoted: msg
  });
};