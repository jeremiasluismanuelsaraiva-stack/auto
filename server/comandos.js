// server/comandos.js
const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, 'dados', 'comandos.json');

function carregarComandosGrupo() {
  try {
    return JSON.parse(fs.readFileSync(FILE));
  } catch {
    return {};
  }
}

function salvarComandosGrupo(data) {
  fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
}

module.exports = {
  carregarComandosGrupo,
  salvarComandosGrupo
};