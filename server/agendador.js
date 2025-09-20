const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, 'agendamentos.json');

//
// 📥 Carrega agendamentos salvos
//
function carregarAgendamentos() {
  if (!fs.existsSync(FILE)) return {};
  try {
    return JSON.parse(fs.readFileSync(FILE));
  } catch {
    return {};
  }
}

//
// 📝 Agenda abertura e fechamento para grupo
//
function agendarGrupo(grupoId, abrir, fechar) {
  const base = carregarAgendamentos();
  base[grupoId] = { abrir, fechar };
  fs.writeFileSync(FILE, JSON.stringify(base, null, 2));
  return `📅 Agendamento salvo:\n🔓 Abrir: ${abrir}\n🔒 Fechar: ${fechar}`;
}

module.exports = {
  carregarAgendamentos,
  agendarGrupo
};