const fs = require('fs');

function logAuditoria(jid, acao) {
  const linha = `[${new Date().toISOString()}] ${acao} → ${jid}\n`;
  fs.appendFileSync('./auditoria.log', linha);
}

module.exports = { logAuditoria };