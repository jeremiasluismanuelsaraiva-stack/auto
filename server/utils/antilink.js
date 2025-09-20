const fs = require('fs');
const path = require('path');
const FILE_ANTILINK = path.join(__dirname, 'dados', 'antilink.json');

function antilinkAtivo(grupoId) {
  if (!fs.existsSync(FILE_ANTILINK)) return false;
  const base = JSON.parse(fs.readFileSync(FILE_ANTILINK));
  return base[grupoId] === true;
}

function definirAntilink(grupoId, status) {
  const base = fs.existsSync(FILE_ANTILINK)
    ? JSON.parse(fs.readFileSync(FILE_ANTILINK))
    : {};
  base[grupoId] = status === true;
  fs.writeFileSync(FILE_ANTILINK, JSON.stringify(base, null, 2));
  return `🔒 Antilink ${status ? 'ativado' : 'desativado'} para ${grupoId}`;
}

module.exports = { antilinkAtivo, definirAntilink };