const fs = require('fs');
const path = require('path');

/**
 * Salva o QR code como imagem e exibe em ASCII no terminal.
 * @param {string} sessionName - Nome da sessão (ex: 'jeremias-bot')
 * @param {boolean} salvarImagem - Se deve salvar o QR como PNG
 * @param {string} base64Qr - QR em base64
 * @param {string} asciiQR - QR em ASCII para terminal
 */
function downloadQRCode(sessionName, salvarImagem, base64Qr, asciiQR) {
  try {
    console.log(`[${sessionName}] 🧾 QR ASCII:\n${asciiQR}`);

    if (salvarImagem) {
      const buffer = Buffer.from(base64Qr.replace(/^data:image\/png;base64,/, ''), 'base64');
      const filePath = path.join(__dirname, '..', `${sessionName}-qr.png`);
      fs.writeFileSync(filePath, buffer);
      console.log(`[${sessionName}] 💾 QR code salvo em: ${filePath}`);
    }
  } catch (err) {
    console.error(`[${sessionName}] ❌ Erro ao salvar/exibir QR code:`, err.message);
  }
}

module.exports = { downloadQRCode };