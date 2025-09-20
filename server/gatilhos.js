const fs = require('fs');
const path = require('path');

const FILE_GATILHOS = path.join(__dirname, '..', 'dados', 'gatilhos.json');

// 🔐 Garante que o arquivo exista
if (!fs.existsSync(FILE_GATILHOS)) fs.writeFileSync(FILE_GATILHOS, '{}');

// 📥 Carregar todos os gatilhos
function carregarGatilhos() {
  try {
    const data = fs.readFileSync(FILE_GATILHOS);
    return JSON.parse(data);
  } catch {
    return {};
  }
}

// 💾 Salvar todos os gatilhos
function salvarGatilhos(obj) {
  if (typeof obj !== 'object') return;
  fs.writeFileSync(FILE_GATILHOS, JSON.stringify(obj, null, 2));
}

// 📝 Registrar novo gatilho
function registrarGatilho(nome, resposta) {
  const gatilhos = carregarGatilhos();
  gatilhos[nome.toLowerCase()] = resposta;
  salvarGatilhos(gatilhos);
}

// 🚀 Executar gatilho se existir
function executarGatilho(texto) {
  const gatilhos = carregarGatilhos();
  const chave = texto.trim().toLowerCase();
  return gatilhos[chave] || null;
}

module.exports = {
  registrarGatilho,
  executarGatilho,
  carregarGatilhos,
  salvarGatilhos
};