const fs = require('fs');
const path = require('path');

const downloadQRCode = (sessionName, save, base64Qr, asciiQR) => {
  console.log(`[${sessionName}] 🧾 QR ASCII:\n${asciiQR}`);
  if (save) {
    const filePath = path.join(__dirname, `${sessionName}-qr.png`);
    const base64Data = base64Qr.replace(/^data:image\/png;base64,/, '');
    fs.writeFileSync(filePath, base64Data, 'base64');
    console.log(`[${sessionName}] 💾 QR code salvo em ${filePath}`);
  }
};

module.exports = { downloadQRCode };