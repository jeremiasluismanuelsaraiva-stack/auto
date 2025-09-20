import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FILE_DESTINOS = path.join(__dirname, 'dados', 'destinos.json');

//
// 🔒 Normalizador antifraude para nomes
//
export function normalizarNome(nome) {
  return nome?.toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/gi, '')
    .trim();
}

//
// ✅ Registra número e nome por grupo e operadora
//
export function registrarDestino(grupoId, operadora, numero, nome) {
  if (!numero || !nome || !operadora || !grupoId) {
    return `⚠ Dados inválidos. Número, nome ou operadora ausente.`;
  }

  let base = {};
  try {
    if (fs.existsSync(FILE_DESTINOS)) {
      const raw = fs.readFileSync(FILE_DESTINOS, 'utf-8').trim();
      base = raw ? JSON.parse(raw) : {};
    }
  } catch (err) {
    console.error('❌ Erro ao carregar destinos:', err);
    base = {};
  }

  if (!base[grupoId]) base[grupoId] = {};
  if (!base[grupoId][operadora]) base[grupoId][operadora] = {};

  base[grupoId][operadora][numero] = normalizarNome(nome);

  try {
    fs.writeFileSync(FILE_DESTINOS, JSON.stringify(base, null, 2));
  } catch (err) {
    console.error('❌ Erro ao salvar destinos:', err);
    return `⚠ Falha ao registrar destino.`;
  }

  return `✅ Destino registrado:\n📦 ${operadora.toUpperCase()}\n📞 ${numero}\n🏦 ${nome}`;
}

//
// ✅ Valida número e nome contra os destinos autorizados do grupo
//
export function validarDestinoUniversal(grupoId, numero, nomeDetectado) {
  try {
    let base = {};
    if (fs.existsSync(FILE_DESTINOS)) {
      const raw = fs.readFileSync(FILE_DESTINOS, 'utf-8').trim();
      base = raw ? JSON.parse(raw) : {};
    }

    const grupoDestinos = base[grupoId];
    if (!grupoDestinos) return { status: 'nao_registrado' };

    const todos = {
      ...(grupoDestinos.mpesa || {}),
      ...(grupoDestinos.emola || {}),
      ...(grupoDestinos.momo || {}),
      ...(grupoDestinos.imagem || {})
    };

    const nomeEsperado = todos[numero];
    if (!nomeEsperado) return { status: 'nao_registrado' };

    const nomeDetectadoNorm = normalizarNome(nomeDetectado);
    const nomeEsperadoNorm = normalizarNome(nomeEsperado);

    if (nomeDetectadoNorm !== nomeEsperadoNorm) {
      return {
        status: 'divergente',
        numero,
        nomeDetectado,
        nomeEsperado
      };
    }

    return { status: 'valido' };
  } catch (err) {
    console.error('❌ Erro na validação de destino:', err);
    return { status: 'erro' };
  }
}

//
// 🔍 Verifica se número está autorizado para o grupo e operadora
//
export function destinoAutorizado(grupoId, operadora, numero) {
  try {
    if (!fs.existsSync(FILE_DESTINOS)) return false;
    const raw = fs.readFileSync(FILE_DESTINOS, 'utf-8').trim();
    const base = raw ? JSON.parse(raw) : {};

    const grupo = base[grupoId];
    if (!grupo || !grupo[operadora]) return false;

    return Object.prototype.hasOwnProperty.call(grupo[operadora], numero);
  } catch (err) {
    console.error('❌ Erro ao verificar destino autorizado:', err);
    return false;
  }
}

