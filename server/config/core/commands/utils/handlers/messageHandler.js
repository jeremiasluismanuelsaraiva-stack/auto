function handleMessage(sock, msg) {
  const from = msg.key.remoteJid;
  const body = msg.message?.conversation || msg.message?.extendedTextMessage?.text;

  if (!body) return;

  if (body.toLowerCase() === '!ping') {
    sock.sendMessage(from, { text: '🏓 Pong!' });
  }

  if (body.toLowerCase() === '!hora') {
    const hora = new Date().toLocaleTimeString();
    sock.sendMessage(from, { text: `🕒 Agora são ${hora}` });
  }

  // Adicione mais comandos aqui
}

module.exports = { handleMessage };