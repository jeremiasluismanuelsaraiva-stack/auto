module.exports = {
  allowGroups: ['123456789@g.us', '987654321@g.us'], // IDs dos grupos autorizados
  qrValidationEnabled: true,
  linkProtection: true,
  antifurtivoEnabled: true,
  customResponses: {
    antifurtivo: '⚠️ Furtividade detectada!',
    antilink: '🚫 Links não são permitidos aqui!',
  }
};