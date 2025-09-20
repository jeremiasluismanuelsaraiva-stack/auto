function limparNumeros(lista) {
  return lista
    .map(n => n.replace(/\D/g, '').trim())
    .filter(n => n.length >= 10);
}

function formatarWhatsApp(numeros) {
  return numeros.map(n => `${n}@s.whatsapp.net`);
}

function limparTextoLivre(texto) {
  return texto
    .split(/[\s,;]+/)
    .map(n => n.replace(/\D/g, '').trim())
    .filter(n => n.length >= 10);
}

function detectarPagamento(texto) {
  const padroesMpesa = [
    /recebeste\s+MZN\s+\d+/i,
    /enviaste\s+MZN\s+\d+/i,
    /transferência concluída/i,
    /pagamento efetuado/i,
    /saldo disponível/i
  ];

  const padroesEmola = [
    /recebeste\s+MT\s+\d+/i,
    /enviaste\s+MT\s+\d+/i,
    /pagamento confirmado/i,
    /transação realizada/i
  ];

  return [...padroesMpesa, ...padroesEmola].some((regex) => regex.test(texto));
}

module.exports = {
  limparNumeros,
  formatarWhatsApp,
  limparTextoLivre,
  detectarPagamento
};