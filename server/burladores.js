const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '../dados/burladores.json');

function carregarBurladores() {
  try {
    return JSON.parse(fs.readFileSync(FILE));
  } catch {
    return {};
  }
}

function salvarBurladores(lista) {
  fs.writeFileSync(FILE, JSON.stringify(lista, null, 2));
}

module.exports = { carregarBurladores, salvarBurladores };