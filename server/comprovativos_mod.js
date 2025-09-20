const fs = require('fs');
const path = require('path');

const FILE_COMPROVANTES = path.join(__dirname, 'dados', 'comprovativos.json');

// 📥 Carregar lista de comprovativos com validação antifraude
function carregarComprovantes() {
  try {
    const raw = fs.readFileSync(FILE_COMPROVANTES);
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

// 📝 Registrar novo comprovativo (com destino opcional)
function registrarComprovante(chave, valor, grupo, remetente, operadora = 'desconhecida', destino = '') {
  const base = carregarComprovantes();
  if (!Array.isArray(base)) return false;
  if (base.some(c => c.chave === chave && c.grupo === grupo)) return false;

  const origem = operadora?.toLowerCase() === 'm-pesa' ? 'mpesa'
               : operadora?.toLowerCase() === 'e-mola' ? 'emola'
               : 'desconhecida';

  base.push({
    chave,
    valor: parseFloat(valor) || 0,
    grupo,
    remetente,
    origem,
    destino,
    timestamp: new Date().toISOString()
  });

  fs.writeFileSync(FILE_COMPROVANTES, JSON.stringify(base, null, 2));
  return true;
}

// 🔍 Verificar se comprovativo já existe
function comprovanteExiste(id, grupo) {
  const base = carregarComprovantes();
  return Array.isArray(base) && base.some(c => c.chave === id && c.grupo === grupo);
}

// 📊 Resumo por período (últimos N dias)
function resumoPorPeriodo(grupoId, dias) {
  const base = carregarComprovantes();
  if (!Array.isArray(base)) return {
    mpesa: '0.00',
    emola: '0.00',
    total: '0.00',
    quantidade: 0
  };

  const hoje = new Date();

  const filtrados = base.filter(c => {
    if (c.grupo !== grupoId || !c.timestamp) return false;
    const data = new Date(c.timestamp);
    const diff = (hoje - data) / (1000 * 60 * 60 * 24);
    return diff <= dias;
  });

  const mpesa = filtrados
    .filter(c => (c.origem || '').toLowerCase() === 'mpesa' || c.chave?.startsWith('CH'))
    .reduce((acc, c) => acc + (parseFloat(c.valor) || 0), 0);

  const emola = filtrados
    .filter(c => (c.origem || '').toLowerCase() === 'emola' || c.chave?.startsWith('PP'))
    .reduce((acc, c) => acc + (parseFloat(c.valor) || 0), 0);

  return {
    mpesa: mpesa.toFixed(2),
    emola: emola.toFixed(2),
    total: (mpesa + emola).toFixed(2),
    quantidade: filtrados.length
  };
}

module.exports = {
  carregarComprovantes,
  registrarComprovante,
  comprovanteExiste,
  resumoPorPeriodo
};

