const fs = require('fs');
const path = require('path');

const FILE_BENEFICIARIOS = path.join(__dirname, '..', 'dados', 'beneficiarios.json');

// 🔐 Garante que o arquivo exista
if (!fs.existsSync(FILE_BENEFICIARIOS)) {
  fs.writeFileSync(FILE_BENEFICIARIOS, '{}');
}

// 📥 Carregar beneficiários permitidos por grupo
function carregarBeneficiariosPermitidos(grupoId) {
  try {
    const dados = JSON.parse(fs.readFileSync(FILE_BENEFICIARIOS));
    return Array.isArray(dados[grupoId]) ? dados[grupoId] : [];
  } catch {
    return [];
  }
}

// 💾 Salvar beneficiários por grupo
function salvarBeneficiariosPermitidos(grupoId, lista) {
  const dados = JSON.parse(fs.readFileSync(FILE_BENEFICIARIOS));
  dados[grupoId] = lista;
  fs.writeFileSync(FILE_BENEFICIARIOS, JSON.stringify(dados, null, 2));
}

// ➕ Adicionar beneficiário permitido com deduplicação
function adicionarBeneficiarioPermitido(grupoId, numero, nome) {
  const lista = carregarBeneficiariosPermitidos(grupoId);
  const nomeNormalizado = nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

  const existe = lista.some(b =>
    b.numero === numero &&
    b.nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim() === nomeNormalizado
  );

  if (!existe) {
    lista.push({ numero, nome });
    salvarBeneficiariosPermitidos(grupoId, lista);
    console.log(`✅ Beneficiário autorizado: ${numero} — ${nome}`);
  }
}

// ✅ Validar destino universal com normalização antifraude
function validarDestinoUniversal(grupoId, numero, nome) {
  const lista = carregarBeneficiariosPermitidos(grupoId);
  const nomeNormalizado = nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

  const autorizado = lista.find(b =>
    b.numero === numero &&
    b.nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim() === nomeNormalizado
  );

  return autorizado ? { status: 'valido' } : { status: 'bloqueado' };
}

module.exports = {
  carregarBeneficiariosPermitidos,
  adicionarBeneficiarioPermitido,
  validarDestinoUniversal
};