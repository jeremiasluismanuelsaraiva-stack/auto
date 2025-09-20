// start.js — Setup antifalha para bots WhatsApp
const fs = require('fs');
const path = require('path');

// Nome do módulo principal — altere conforme necessário
const entryFile = 'bot.js'; // ou 'server.js', 'app.js', etc.
const fullPath = path.resolve(__dirname, entryFile);

// 🔍 Validação de existência
if (!fs.existsSync(fullPath)) {
  console.error(`[ERRO] Arquivo de entrada não encontrado: ${fullPath}`);
  console.error(`[DICA] Verifique se o nome está correto ou se o arquivo foi movido.`);
  process.exit(1);
}

// 🧠 Log operacional
console.log(`[INFO] Iniciando bot via ${entryFile}`);
console.log(`[LOG] Caminho absoluto: ${fullPath}`);
console.log(`[VALIDAÇÃO] Arquivo encontrado. Executando...`);

// 🚀 Execução segura
try {
  require(fullPath);
} catch (err) {
  console.error(`[FALHA] Erro ao executar ${entryFile}`);
  console.error(err);
  process.exit(1);
}