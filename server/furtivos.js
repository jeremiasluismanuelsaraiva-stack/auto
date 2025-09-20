const fs = require('fs');
const path = require('path');

const listaFurtivosPath = path.join(__dirname, 'dados', 'furtivos.json');

//
// 📥 Carrega lista de furtivos
//
function carregarFurtivos() {
  return fs.existsSync(listaFurtivosPath)
    ? JSON.parse(fs.readFileSync(listaFurtivosPath))
    : [];
}

//
// 🔍 Verifica se o número está na lista
//
function isFurtivo(jid) {
  const lista = carregarFurtivos();
  return lista.includes(jid);
}

//
// 📝 Registra novo furtivo
//
function registrarFurtivo(jid) {
  const lista = carregarFurtivos();
  if (!lista.includes(jid)) {
    lista.push(jid);
    fs.writeFileSync(listaFurtivosPath, JSON.stringify(lista, null, 2));
  }
}

module.exports = {
  carregarFurtivos,
  isFurtivo,
  registrarFurtivo
};