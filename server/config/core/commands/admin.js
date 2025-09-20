const fs = require('fs');
const path = require('path');

const GRUPOS_FILE = path.join(__dirname, '../../grupos.json');

function carregarGrupos() {
  if (!fs.existsSync(GRUPOS_FILE)) fs.writeFileSync(GRUPOS_FILE, '[]');
  return JSON.parse(fs.readFileSync(GRUPOS_FILE, 'utf8'));
}

function salvarGrupos(lista) {
  fs.writeFileSync(GRUPOS_FILE, JSON.stringify(lista, null, 2));
}

module.exports = {
  carregarGrupos,
  salvarGrupos
};