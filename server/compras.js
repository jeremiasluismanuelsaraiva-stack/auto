import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FILE_COMPRAS = path.join(__dirname, '..', 'dados', 'compras.json');
const FILE_COMPROVANTES = path.join(__dirname, '..', 'dados', 'comprovativos.json');

// 🔐 Garante que a pasta e os arquivos existam
const pastaDados = path.dirname(FILE_COMPRAS);
if (!fs.existsSync(pastaDados)) fs.mkdirSync(pastaDados, { recursive: true });
if (!fs.existsSync(FILE_COMPRAS)) fs.writeFileSync(FILE_COMPRAS, '[]');
if (!fs.existsSync(FILE_COMPROVANTES)) fs.writeFileSync(FILE_COMPROVANTES, '[]');

// 📥 Carregar lista de compras
export function carregarCompras() {
  try {
    return JSON.parse(fs.readFileSync(FILE_COMPRAS));
  } catch {
    return [];
  }
}

// 📥 Carregar lista de comprovativos
export function carregarComprovantes() {
  try {
    return JSON.parse(fs.readFileSync(FILE_COMPROVANTES));
  } catch {
    return [];
  }
}

// 💾 Salvar lista de compras
export function salvarCompras(lista) {
  if (!Array.isArray(lista)) {
    throw new Error('❌ Tentativa de salvar compras inválida — não é uma lista.');
  }
  fs.writeFileSync(FILE_COMPRAS, JSON.stringify(lista, null, 2));
}

// 📝 Registrar nova compra
export function registrarCompra(grupoId, userId, pacote) {
  if (!pacote || typeof pacote !== 'string') {
    throw new Error(`❌ Pacote inválido ou ausente para ${userId} em ${grupoId}`);
  }

  const quantidade = parseFloat(pacote.replace(/[^0-9.]/g, ''));
  if (isNaN(quantidade) || quantidade <= 0) {
    throw new Error(`❌ Quantidade inválida extraída de "${pacote}"`);
  }

  const hoje = new Date().toISOString().split('T')[0];
  const compras = carregarCompras();
  const usuario = String(userId).replace(/[^0-9]/g, '');

  compras.push({ grupo: grupoId, usuario, quantidade, data: hoje });
  salvarCompras(compras);
}

// 📊 Estatísticas por usuário
export function estatisticasCompra(grupoId, userId) {
  const compras = carregarCompras().filter(c => c.grupo === grupoId);
  const porUsuario = {};

  for (const c of compras) {
    const id = String(c.usuario || '').replace(/[^0-9]/g, '');
    porUsuario[id] = (porUsuario[id] || 0) + c.quantidade;
  }

  const ranking = Object.entries(porUsuario)
    .sort((a, b) => b[1] - a[1])
    .map(([usuario, total]) => ({ usuario, total }));

  const idFinal = String(userId).replace(/[^0-9]/g, '');
  const posicao = ranking.findIndex(r => r.usuario === idFinal) + 1;
  const totalUsuario = porUsuario[idFinal] || 0;
  const maior = ranking[0]?.total || 0;

  return {
    posicao_comprador: posicao,
    total_acumulado: totalUsuario.toFixed(2),
    maior_comprador: maior.toFixed(2)
  };
}

// 📆 Atividade do usuário
export function atividadeUsuario(grupoId, userId) {
  const hoje = new Date().toISOString().split('T')[0];
  const id = String(userId).replace(/[^0-9]/g, '');
  const compras = carregarCompras().filter(c => c.grupo === grupoId && c.usuario === id);

  const comprouHoje = compras.some(c => c.data === hoje);
  const datas = compras.map(c => c.data).filter(d => d !== hoje);

  let diasSemCompra = 0;
  if (datas.length) {
    const ultimaData = new Date(datas[datas.length - 1]);
    const hojeDate = new Date(hoje);
    const diff = Math.floor((hojeDate - ultimaData) / (1000 * 60 * 60 * 24));
    diasSemCompra = diff;
  }

  return {
    primeiraCompraHoje: !comprouHoje,
    diasSemCompra
  };
}

// 📈 Resumo de hoje
export function resumoHoje(grupoId) {
  const hoje = new Date().toISOString().split('T')[0];
  const compras = carregarCompras().filter(c => c.grupo === grupoId && c.data === hoje);

  const totalVendas = compras.length;
  const totalMB = compras.reduce((acc, c) => acc + c.quantidade, 0);
  const totalMT = totalMB * 1;

  return {
    totalVendas,
    totalMB: totalMB.toFixed(2),
    totalMT: totalMT.toFixed(2)
  };
}

// 📊 Resumo por período
export function resumoPorPeriodo(grupoId, dias) {
  const lista = carregarCompras().filter(c => c.grupo === grupoId);
  const hoje = new Date();
  const limite = new Date(hoje.getTime() - dias * 24 * 60 * 60 * 1000);

  let totalMB = 0;
  let quantidade = 0;

  for (const c of lista) {
    const data = new Date(c.data);
    if (data >= limite) {
      totalMB += c.quantidade;
      quantidade++;
    }
  }

  const totalMT = totalMB * 1;

  return {
    mpesa: totalMT.toFixed(2),
    emola: '0.00',
    total: totalMT.toFixed(2),
    quantidade
  };
}

// 🏆 Ranking de compradores
export function rankingCompradores(grupoId, limite = 10) {
  const compras = carregarCompras().filter(c => c.grupo === grupoId);
  const porUsuario = {};

  for (const c of compras) {
    const numero = String(c.usuario || '').replace(/[^0-9]/g, '');
    porUsuario[numero] = (porUsuario[numero] || 0) + c.quantidade;
  }

  return Object.entries(porUsuario)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limite)
    .map(([usuario, total]) => ({
      usuario,
      total: total.toFixed(2)
    }));
}

// 📜 Últimas compras
export function ultimasCompras(grupoId, limite = 10000) {
  return carregarCompras()
    .filter(c => c.grupo === grupoId)
    .sort((a, b) => new Date(b.data) - new Date(a.data))
    .slice(0, limite)
    .map(c => ({
      usuario: String(c.usuario || '').replace(/[^0-9]/g, ''),
      quantidade: c.quantidade,
      data: c.data
    }));
}

// 📤 Exportar todas as compras do grupo
export function exportarComprasPorGrupo(grupoId) {
  return carregarCompras().filter(c => c.grupo === grupoId);
}

// 🚫 Verifica se o usuário tem compras no grupo
export function temComprasNoGrupo(compras, grupoId, participanteId) {
  const id = String(participanteId).replace(/[^0-9]/g, '');
  return compras.some(c => c.grupo === grupoId && c.usuario === id);
}

// 📊 Total de compras por grupo
export function totalComprasGrupo(grupoId) {
  const compras = carregarCompras().filter(c => c.grupo === grupoId);
  return compras.reduce((acc, c) => acc + c.quantidade, 0).toFixed(2);
}