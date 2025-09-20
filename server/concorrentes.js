const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, 'dados', 'concorrentes.json');

// 📥 Carrega concorrentes por grupo
function carregarConcorrentes() {
  if (!fs.existsSync(FILE)) fs.writeFileSync(FILE, '{}');
  try {
    const data = JSON.parse(fs.readFileSync(FILE));
    return typeof data === 'object' ? data : {};
  } catch {
    return {};
  }
}

// 💾 Salva concorrentes por grupo
function salvarConcorrentes(data) {
  fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
}

// ➕ Adiciona concorrente ao grupo
function adicionarConcorrente(grupoId, numero) {
  const todos = carregarConcorrentes();
  const limpo = String(numero).replace(/[^0-9]/g, '');
  if (!/^258\d{9}$/.test(limpo)) return `❌ Número inválido: ${numero}`;

  todos[grupoId] = todos[grupoId] || [];
  if (todos[grupoId].includes(limpo)) return `⚠ Já está na base: ${limpo}`;

  todos[grupoId].push(limpo);
  salvarConcorrentes(todos);
  return `✅ Concorrente adicionado ao grupo ${grupoId}: ${limpo}`;
}

// 🗑 Remove concorrente específico do grupo
function removerConcorrente(grupoId, numero) {
  const todos = carregarConcorrentes();
  const limpo = String(numero).replace(/[^0-9]/g, '');
  const lista = todos[grupoId] || [];

  const nova = lista.filter(n => n !== limpo);
  todos[grupoId] = nova;
  salvarConcorrentes(todos);
  return `🗑 Concorrente removido do grupo ${grupoId}: ${limpo}`;
}

// 🧹 Remove todos concorrentes do grupo
function limparConcorrentesGrupo(grupoId) {
  const todos = carregarConcorrentes();
  const totalAntes = todos[grupoId]?.length || 0;
  delete todos[grupoId];
  salvarConcorrentes(todos);
  return `🧹 Concorrentes removidos do grupo ${grupoId}: ${totalAntes}`;
}

module.exports = {
  carregarConcorrentes,
  salvarConcorrentes,
  adicionarConcorrente,
  removerConcorrente,
  limparConcorrentesGrupo
};