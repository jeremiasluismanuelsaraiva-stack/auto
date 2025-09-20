const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, 'dados/concorrentes.json');

function carregarConcorrentes() {
  try { return JSON.parse(fs.readFileSync(FILE)); } catch { return []; }
}
function salvarConcorrentes(lista) {
  fs.writeFileSync(FILE, JSON.stringify(lista, null, 2));
}
function adicionarConcorrente(id) {
  const lista = carregarConcorrentes();
  if (!lista.includes(id)) {
    lista.push(id);
    salvarConcorrentes(lista);
    return `✅ Concorrente adicionado: ${id}`;
  } else {
    return `⚠ Já está na base: ${id}`;
  }
}

module.exports = { carregarConcorrentes, salvarConcorrentes, adicionarConcorrente };