const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'dados', 'logs.json');

function carregarLogs() {
  try {
    return JSON.parse(fs.readFileSync(FILE));
  } catch {
    return [];
  }
}

function registrarLog(log) {
  const logs = carregarLogs();
  logs.push({
    ...log,
    data: new Date().toLocaleString('pt-PT')
  });
  fs.writeFileSync(FILE, JSON.stringify(logs, null, 2));
}

module.exports = {
  carregarLogs,
  registrarLog
};