const fs = require('fs');
const path = require('path');

function verificarSessao(sessionName) {
  const tokenPath = path.join(__dirname, '..', 'tokens', sessionName);
  const qrPath = path.join(__dirname, '..', `${sessionName}-qr.png`);

  const existeSessao = fs.existsSync(tokenPath);
  const existeQR = fs.existsSync(qrPath);

  console.log(`🔍 Diagnóstico da sessão: ${sessionName}`);
  console.log(`📦 Pasta de sessão: ${existeSessao ? '✅ Existe' : '❌ Não encontrada'}`);
  console.log(`🖼️ QR code salvo: ${existeQR ? '✅ Existe' : '❌ Não gerado'}`);

  if (!existeSessao && !existeQR) {
    console.log(`⚠️ Sessão não autenticada. O bot está aguardando escaneamento do QR.`);
  } else if (existeQR && !existeSessao) {
    console.log(`📲 QR gerado, mas ainda não escaneado.`);
  } else if (existeSessao) {
    console.log(`✅ Sessão ativa. O bot deve estar escutando mensagens.`);
  }
}

module.exports = { verificarSessao };