function limparNumeros(lista) {
  return lista
    .map(n => n.replace(/\D/g, '').trim())
    .filter(n => n.length >= 10);
}

function formatarWhatsApp(numeros) {
  return numeros.map(n => `${n}@s.whatsapp.net`);
}

module.exports = {
  limparNumeros,
  formatarWhatsApp
};