const fs = require('fs');
const path = require('path');

const FILE_PATH = path.join(__dirname, '../dados/pagamentos.json');

// 🔄 Carrega pagamentos registrados
function carregarPagamentos() {
  if (!fs.existsSync(FILE_PATH)) return [];
  try {
    return JSON.parse(fs.readFileSync(FILE_PATH));
  } catch {
    return [];
  }
}

// 💾 Salva lista atualizada
function salvarPagamentos(lista) {
  fs.writeFileSync(FILE_PATH, JSON.stringify(lista, null, 2));
}

// 🧾 Registra pagamento e retorna resposta formatada
function registrarPagamento({ chave, valor, grupo, remetente, destino }) {
  const lista = carregarPagamentos();
  const existe = lista.find(p => p.chave === chave);

  if (existe) {
    return `⛔ Chave já utilizada: ${chave}`;
  }

  const timestamp = new Date().toISOString();
  lista.push({ chave, valor, grupo, remetente, destino, timestamp });
  salvarPagamentos(lista);

  // 🕒 Formatar horário local (Maputo)
  const horaLocal = new Date().toLocaleTimeString('pt-PT', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Maputo'
  });

  return `🧾 Comprovativo detectado (E-Mola)\n` +
         `🔑 Chave: ${chave}\n` +
         `🏦 Destino validado: ${destino}\n` +
         `💵 Valor: ${valor.toFixed(2)} MT\n` +
         `🕒 hoje às ${horaLocal}`;
}

module.exports = {
  registrarPagamento
};

