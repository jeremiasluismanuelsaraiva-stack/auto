const fs = require('fs');
const path = require('path');

const ANTILINK_FILE = path.join(__dirname, '../../antilink.json');

function carregarAntilink() {
  if (!fs.existsSync(ANTILINK_FILE)) fs.writeFileSync(ANTILINK_FILE, '{}');
  return JSON.parse(fs.readFileSync(ANTILINK_FILE, 'utf8'));
}

function salvarAntilink(mapa) {
  fs.writeFileSync(ANTILINK_FILE, JSON.stringify(mapa, null, 2));
}

function linkDetectado(texto) {
  if (!texto) return false;
  const regex = /(https?:\/\/|www\.|t\.me\/|wa\.me\/|chat\.whatsapp\.com\/)/i;
  return regex.test(texto);
}

async function aplicarAntilink({ sock, from, sender, pushName, body }) {
  const mapa = carregarAntilink();
  if (!mapa[from]) return;
  if (!linkDetectado(body)) return;

  await sock.sendMessage(from, {
    text: `🚫 Link detectado!\n👤 Usuário: ${pushName}\n🧹 Removendo...`
  });

  try {
    await sock.groupParticipantsUpdate(from, [sender], 'remove');
  } catch (err) {
    await sock.sendMessage(from, {
      text: `⚠️ Não foi possível remover o usuário. Verifique se o bot é administrador.`
    });
  }
}

module.exports = {
  carregarAntilink,
  salvarAntilink,
  aplicarAntilink
};