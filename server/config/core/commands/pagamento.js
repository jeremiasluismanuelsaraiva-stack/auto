const fs = require('fs');
const path = require('path');

const FILE_PATH = path.join(__dirname, '../dados/pagamentos.json');

function carregarPagamentos() {
  if (!fs.existsSync(FILE_PATH)) return [];
  return JSON.parse(fs.readFileSync(FILE_PATH));
}

function salvarPagamentos(lista) {
  fs.writeFileSync(FILE_PATH, JSON.stringify(lista, null, 2));
}

function extrairChave(texto) {
  const match = texto.match(/chave\s*[:=]?\s*([A-Z0-9]{8,})/i);
  return match ? match[1] : null;
}

function registrarPagamento({ chave, valor, grupo, remetente }) {
  const lista = carregarPagamentos();
  const existe = lista.find(p => p.chave === chave);

  if (existe) {
    return `⛔ Chave já utilizada: ${chave}`;
  }

  lista.push({ chave, valor, grupo, remetente, timestamp: new Date().toISOString() });
  salvarPagamentos(lista);
  return `✅ Pagamento registrado: ${chave} | ${valor} MT`;
}

module.exports = {
  carregarPagamentos,
  registrarPagamento,
  extrairChave
};