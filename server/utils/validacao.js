function detectarFurtivo(texto) {
  return /(https?:\/\/|wa\.me\/|@all|@everyone)/i.test(texto);
}

function detectarMenções(msg) {
  const context = msg.message?.extendedTextMessage?.contextInfo;
  const mentions = context?.mentionedJid || [];
  return mentions.length >= 5;
}

function detectarPagamento(texto) {
  return (
    /confirmado\s+[A-Z0-9]{8,}/i.test(texto) ||
    /id da transacao\s+[a-z0-9\.\-]+/i.test(texto)
  ) && /transferiste\s+\d+[.,]?\d*\s*mt/i.test(texto);
}

function extrairChave(texto) {
  const match1 = texto.match(/confirmado\s+([A-Z0-9]{8,})/i);
  const match2 = texto.match(/id da transacao\s+([a-z0-9\.\-]+)/i);
  return match1?.[1] || match2?.[1] || null;
}

function extrairValor(texto) {
  const match = texto.match(/transferiste\s+(\d+[.,]?\d*)\s*mt/i);
  return match ? parseFloat(match[1].replace(',', '.')) : null;
}

module.exports = {
  detectarFurtivo,
  detectarMenções,
  detectarPagamento,
  extrairChave,
  extrairValor
};