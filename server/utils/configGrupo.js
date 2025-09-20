const fs = require('fs');
const path = require('path');

const FILE_CONFIG = path.join(__dirname, '../config/config.json');

// 🔧 Carrega config de um grupo
function carregarConfigGrupo(grupoId) {
  const config = fs.existsSync(FILE_CONFIG)
    ? JSON.parse(fs.readFileSync(FILE_CONFIG))
    : {};
  return config[grupoId] || {};
}

// 💾 Atualiza config de um grupo
function atualizarConfigGrupo(grupoId, precoPorGB, minimoMT) {
  const config = fs.existsSync(FILE_CONFIG)
    ? JSON.parse(fs.readFileSync(FILE_CONFIG))
    : {};

  config[grupoId] = {
    precoPorGB: parseFloat(precoPorGB),
    minimoMT: parseFloat(minimoMT)
  };

  fs.writeFileSync(FILE_CONFIG, JSON.stringify(config, null, 2));
}

// 📭 Verifica se config existe
function temConfig(grupoId) {
  const config = carregarConfigGrupo(grupoId);
  return config.precoPorGB && config.minimoMT;
}

module.exports = {
  carregarConfigGrupo,
  atualizarConfigGrupo,
  temConfig
};