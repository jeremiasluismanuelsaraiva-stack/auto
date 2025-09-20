const fs = require('fs');
const path = require('path');

const ANTILINK_FILE = path.join(__dirname, '../../antilink.json');

// 🔧 Normaliza ID do grupo
function normalizarGrupo(id) {
  return String(id).trim().toLowerCase();
}

// 🔄 Carrega config persistente
function carregarAntilink() {
  if (!fs.existsSync(ANTILINK_FILE)) {
    const inicial = { ativo: true, gruposDesativados: [] };
    fs.writeFileSync(ANTILINK_FILE, JSON.stringify(inicial, null, 2));
  }
  return JSON.parse(fs.readFileSync(ANTILINK_FILE, 'utf8'));
}

// 💾 Salva config
function salvarAntilink(config) {
  fs.writeFileSync(ANTILINK_FILE, JSON.stringify(config, null, 2));
}

// 🔍 Detecta links no texto
function linkDetectado(texto) {
  if (!texto) return false;
  const regex = /(https?:\/\/|www\.|t\.me\/|wa\.me\/|chat\.whatsapp\.com\/)/i;
  return regex.test(texto);
}

// 🚫 Aplica antilink
async function aplicarAntilink({ sock, from, sender, pushName, body }) {
  const config = carregarAntilink();
  const grupoId = normalizarGrupo(from);

  if (!config.ativo) return;
  if (config.gruposDesativados.includes(grupoId)) return;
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

// ✅ Ativa globalmente
function ativarGlobal() {
  const config = carregarAntilink();
  config.ativo = true;
  salvarAntilink(config);
}

// 🚫 Desativa globalmente
function desativarGlobal() {
  const config = carregarAntilink();
  config.ativo = false;
  salvarAntilink(config);
}

// 🚫 Desativa para grupo específico
function desativarGrupo(grupoId) {
  const config = carregarAntilink();
  const id = normalizarGrupo(grupoId);
  if (!config.gruposDesativados.includes(id)) {
    config.gruposDesativados.push(id);
    salvarAntilink(config);
  }
}

// ✅ Reativa para grupo específico
function ativarGrupo(grupoId) {
  const config = carregarAntilink();
  const id = normalizarGrupo(grupoId);
  config.gruposDesativados = config.gruposDesativados.filter(g => g !== id);
  salvarAntilink(config);
}

// 📊 Verifica status do grupo
function statusAntilink(grupoId) {
  const config = carregarAntilink();
  const id = normalizarGrupo(grupoId);
  return config.ativo && !config.gruposDesativados.includes(id);
}

module.exports = {
  aplicarAntilink,
  ativarGlobal,
  desativarGlobal,
  ativarGrupo,
  desativarGrupo,
  carregarAntilink,
  salvarAntilink,
  statusAntilink
};

