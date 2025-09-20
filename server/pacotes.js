const fs = require('fs');
const path = require('path');
const FILE_PACOTES = path.join(__dirname, 'pacotes.json');

// 📥 Carrega pacotes salvos por grupo
function carregarPacotes() {
  if (!fs.existsSync(FILE_PACOTES)) return {};
  return JSON.parse(fs.readFileSync(FILE_PACOTES));
}

// 💾 Registra ou atualiza pacote com preço
function registrarPacote(grupo, nome, preco) {
  const base = carregarPacotes();
  base[grupo] = base[grupo] || {};
  base[grupo][nome] = parseFloat(preco);
  fs.writeFileSync(FILE_PACOTES, JSON.stringify(base, null, 2));
  return `✅ Pacote ${nome} definido a ${preco}MT`;
}

// 🔧 Normaliza nome para antifraude e deduplicação
function normalizarNome(nome) {
  return nome?.toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/gi, '')
    .trim();
}

module.exports = {
  carregarPacotes,
  registrarPacote,
  normalizarNome
};