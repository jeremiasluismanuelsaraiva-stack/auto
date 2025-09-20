const fs = require('fs');
const path = require('path');

function registrarLog(nomeArquivo, linha) {
  const caminho = path.join(__dirname, '..', nomeArquivo);
  fs.appendFileSync(caminho, `[${new Date().toISOString()}] ${linha}\n`);
}

function garantirArquivo(caminho, conteudoInicial = '') {
  if (!fs.existsSync(caminho)) {
    fs.writeFileSync(caminho, conteudoInicial);
  }
}

module.exports = {
  registrarLog,
  garantirArquivo
};