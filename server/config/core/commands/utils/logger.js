const fs = require('fs');
const path = require('path');

const auditPath = path.join(__dirname, '..', 'audit.log');

const logComando = (session, remetente, comando) => {
  const linha = `[${new Date().toISOString()}] [${session}] Comando: ${comando} | Remetente: ${remetente}\n`;
  fs.appendFileSync(auditPath, linha);
};

const logErro = (session, erro) => {
  const linha = `[${new Date().toISOString()}] [${session}] ERRO: ${erro?.message || erro}\n`;
  fs.appendFileSync(auditPath, linha);
};

const logAuditoria = (session, acao, grupo, autor) => {
  const linha = `[${new Date().toISOString()}] [${session}] ${acao} no grupo ${grupo} por ${autor}\n`;
  fs.appendFileSync(auditPath, linha);
};

module.exports = { logComando, logErro, logAuditoria };