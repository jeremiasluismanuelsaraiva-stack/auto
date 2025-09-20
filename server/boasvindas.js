import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FILE_BOASVINDAS = path.join(__dirname, 'dados', 'boasvindas.json');

// 📥 Carrega modelo de boas-vindas por grupo
export function carregarBoasVindas() {
  try {
    return JSON.parse(fs.readFileSync(FILE_BOASVINDAS));
  } catch {
    return {};
  }
}

// 💾 Salva modelo personalizado
export function salvarBoasVindas(obj) {
  fs.writeFileSync(FILE_BOASVINDAS, JSON.stringify(obj, null, 2));
}

// 👋 Gera mensagem personalizada
export function mensagemBoasVindas(grupoId, numero) {
  const base = carregarBoasVindas();
  const modelo = base[grupoId] || "👋 Bem-vindo, @{{numero}}! Este grupo é monitorado por Jeremias.";
  return modelo.replace(/{{numero}}/g, numero);
}