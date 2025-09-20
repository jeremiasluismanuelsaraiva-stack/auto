{const venom = require('venom-bot');
const qrHandler = require('./qrHandler');
const start = require('./start');
const sessions = require('../config/sessions');

sessions.forEach((session) => {
  venom.create(
    session,
    (base64Qr, asciiQR, attempts, urlCode) => {
      qrHandler.downloadQRCode(session, true, base64Qr, asciiQR);
    },
    undefined,
    { logQR: false }
  )
  .then((client) => {
    start(client);
  })
  .catch((error) => console.log(`Erro ao iniciar sessão ${session}:`, error));
});
}