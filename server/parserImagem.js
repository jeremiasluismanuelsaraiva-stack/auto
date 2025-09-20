const { carregarComprovantes, registrarComprovante } = require('./comprovativos_mod');
const { validarDestinoUniversal } = require('./beneficiarios');

function parseLegendaImagem(legenda, grupoId, sender) {
  const idMatch =
    legenda.match(/ID da transacao\s+(PP[0-9.\-a-z]+)/i) ||
    legenda.match(/ID da transacao\s+(EM\d{10,}|EM[A-Z0-9.\-]+)/i) ||
    legenda.match(/Confirmado\s+([A-Z0-9.\-]+)/i);
  const id = idMatch?.[1];

  let operadora = 'imagem';
  if (id?.startsWith('EM') || id?.startsWith('PP')) operadora = 'E-Mola';
  else if (/Confirmado\s+/.test(legenda) || id?.startsWith('CHU') || id?.startsWith('MP')) operadora = 'M-Pesa';

  const valorMatch = legenda.match(/Transferiste\s+(\d+[.,]?\d*)MT/i);
  const valor = valorMatch?.[1]?.replace(',', '.');

  const numerosValidos = [...legenda.matchAll(/\b(8[4-9]\d{7})\b/g)].map(m => `258${m[1]}`);
  const numeroDestino = numerosValidos.length >= 2 ? numerosValidos[1] : numerosValidos[0] || null;

  const nomeMatch =
    legenda.match(/nome[:\s]+([A-Za-zÀ-ú\s\-]{3,})/i) ||
    legenda.match(/-\s*([A-Za-zÀ-ú\s\-]{3,})/);
  const nomeDestino = nomeMatch?.[1]?.replace(/\s{2,}/g, ' ')?.trim();

  const horaMatch = legenda.match(/às?\s+(\d{1,2}:\d{2}(?::\d{2})?)/i);
  const horaRaw = horaMatch?.[1];
  const hora = horaRaw?.split(':').slice(0, 2).join(':');

  const dataMatch = legenda.match(/de\s+(\d{2}\/\d{2}\/\d{4})|em\s+(\d{2}\/\d{2}\/\d{4})/i);
  const data = dataMatch?.[1] || dataMatch?.[2] || new Date().toLocaleDateString('pt-MZ');

  const campos = { id, valor, numeroDestino, nomeDestino, hora };
  const faltando = Object.entries(campos).filter(([_, v]) => !v);
  if (faltando.length > 2) {
    return { erro: `Comprovativo inválido. Campos ausentes: ${faltando.map(f => f[0]).join(', ')}` };
  }

  if (!/^2588[4-9]\d{7}$/.test(numeroDestino)) {
    return { erro: `Número inválido ou fora da faixa permitida: ${numeroDestino || 'N/D'}` };
  }

  const lista = carregarComprovantes();
  const duplicado = lista.some(c => c.chave === id && c.grupo === grupoId);
  if (duplicado) {
    return { erro: `❌ Comprovativo já foi usado anteriormente neste grupo! Chave: ${id}` };
  }

  const resultadoValidacao = validarDestinoUniversal(grupoId, numeroDestino, nomeDestino);
  if (resultadoValidacao.status !== 'valido') {
    return {
      erro:
        `❌ Destino não autorizado ou divergente.\n` +
        `📦 Número: ${numeroDestino || 'N/D'}\n` +
        `🏦 Nome: ${nomeDestino || 'N/D'}`
    };
  }

  registrarComprovante(id, valor, grupoId, sender, operadora, numeroDestino);

  const hoje = new Date().toLocaleDateString('pt-MZ');
  const horaFormatada = hora || new Date().toLocaleTimeString('pt-MZ', {
    hour: '2-digit',
    minute: '2-digit'
  });
  const dataFormatada = data === hoje ? 'hoje' : data;

  const mensagem =
    `🧾 Comprovativo detectado (${operadora})\n` +
    `🔑 Chave: ${id}.\n` +
    `🏦 Destino validado: ${nomeDestino}\n` +
    `💵 Valor: ${valor} MT\n` +
    `🕒 ${dataFormatada} às ${horaFormatada}\n` +
    `📦 Número para receber: ${numeroDestino}`;

  return { mensagem };
}

module.exports = { parseLegendaImagem };

