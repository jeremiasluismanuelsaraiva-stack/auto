const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { createWorker } = require('tesseract.js');

const FILE = path.join(__dirname, 'dados/comprovativos_imagem.json');

function carregar() {
  try {
    return JSON.parse(fs.readFileSync(FILE));
  } catch {
    return [];
  }
}

function salvar(lista) {
  fs.writeFileSync(FILE, JSON.stringify(lista, null, 2));
}

function gerarHash(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

async function verificarImagem(buffer) {
  const hash = gerarHash(buffer);
  const base = carregar();
  const duplicado = base.find(c => c.hash === hash);
  if (duplicado) return { status: 'duplicado', id: duplicado.id, texto: duplicado.texto || '' };

  const worker = await createWorker('eng');
  const { data } = await worker.recognize(buffer);
  await worker.terminate();

  const texto = typeof data?.text === 'string' ? data.text.replace(/\s{2,}/g, ' ').trim() : '';
  if (!texto || texto.length < 10) {
    return { status: 'falhou', texto: '' };
  }

  const idMatch = texto.match(/(CH[UOT][A-Z0-9]{6,}|PP\d{6}\.\d{4}\.[A-Z0-9]{5,}|CI[A-Z0-9]{8,})/i);
  const id = idMatch?.[0]?.trim();

  if (!id) return { status: 'sem_id', texto };

  base.push({ id, hash, texto, data: new Date().toISOString() });
  salvar(base);
  return { status: 'novo', id, texto };
}

// 🧠 Parser OCR com resposta rastreável
function parseTextoOCR(textoOCR) {
  const texto = textoOCR.replace(/\s{2,}/g, ' ').trim();

  // 🔑 ID
  const idMatch =
    texto.match(/ID da transacao\s+(PP[0-9.\-a-z]+)/i) ||
    texto.match(/ID da transacao\s+(EM\d{10,}|EM[A-Z0-9.\-]+)/i) ||
    texto.match(/Confirmado\s+([A-Z0-9.\-]{8,})/i);
  const id = idMatch?.[1]?.trim();

  // 💵 Valor
  const valorMatch = texto.match(/Transferiste\s+(\d+[.,]?\d*)MT/i);
  const valor = valorMatch?.[1]?.replace(',', '.');

  // 📦 Número
  const numeroMatch = texto.match(/\b(8[4-9]\d{7})\b/);
  const numero = numeroMatch?.[1];

  // 🏦 Nome
  const nomeMatch = texto.match(/(?:nome[:\s]|-\s)([A-Za-zÀ-ú\s]{3,})/i);
  const nome = nomeMatch?.[1]?.replace(/\s{2,}/g, ' ')?.trim();

  // 🕒 Hora
  const horaMatch = texto.match(/às?\s+(\d{1,2}:\d{2})/i);
  const horaRaw = horaMatch?.[1];
  const hora = horaRaw?.padStart(5, '0') || new Date().toLocaleTimeString('pt-MZ', {
    hour: '2-digit',
    minute: '2-digit'
  });

  const hoje = new Date().toLocaleDateString('pt-MZ');

  // ✅ Validação mínima obrigatória
  const camposObrigatorios = { id, numero, nome };
  const faltando = Object.entries(camposObrigatorios).filter(([_, v]) => !v);
  if (faltando.length > 0) {
    return {
      erro: `❌ OCR incompleto. Campos obrigatórios ausentes: ${faltando.map(f => f[0]).join(', ')}`
    };
  }

  // 🧾 Mensagem rastreável
  return {
    mensagem:
      `🧾 Comprovativo detectado (M-Pesa)\n` +
      `🔑 Chave: ${id}.\n` +
      `🏦 Destino validado: ${nome}\n` +
      (valor ? `💵 Valor: ${valor} MT\n` : '') +
      `🕒 hoje às ${hora}\n` +
      `📦 Número para receber: 258${numero}`
  };
}

module.exports = {
  verificarImagem,
  parseTextoOCR
};

