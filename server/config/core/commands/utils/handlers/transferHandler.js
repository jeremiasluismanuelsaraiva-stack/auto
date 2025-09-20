const fs = require('fs');
const path = require('path');
const { logAuditoria } = require('../comandos/admin');

const DB_PATH = path.join(__dirname, '../../db');
const REQUESTS_FILE = path.join(DB_PATH, 'requests.json');

function carregarRequests() {
  if (!fs.existsSync(REQUESTS_FILE)) fs.writeFileSync(REQUESTS_FILE, '[]');
  return JSON.parse(fs.readFileSync(REQUESTS_FILE, 'utf8'));
}

function salvarRequests(lista) {
  fs.writeFileSync(REQUESTS_FILE, JSON.stringify(lista, null, 2));
}

function gerarID() {
  return 'REQ-' + Date.now().toString(36).toUpperCase();
}

async function handleTransfer({ message, socket, remoteJid, sender, pushName }) {
  const body =
    message.message.conversation ||
    message.message.extendedTextMessage?.text ||
    message.message.imageMessage?.caption ||
    '';

  const lista = carregarRequests();
  const hash = body.trim().replace(/\s+/g, '').toLowerCase();
  const duplicado = lista.find(r => r.hash === hash);

  if (duplicado) {
    await socket.sendMessage(remoteJid, {
      text: '⚠️ Comprovativo já foi usado anteriormente.\n🔁 ID duplicado: ' + duplicado.id
    });
    logAuditoria('DUPLICADO: ' + duplicado.id + ' por ' + sender);
    return;
  }

  const id = gerarID();
  const novo = {
    id,
    hash,
    grupo: remoteJid,
    autor: sender,
    nome: pushName,
    status: 'pendente',
    timestamp: Date.now()
  };

  lista.push(novo);
  salvarRequests(lista);
  logAuditoria('NOVO: ' + id + ' registrado por ' + sender);

  await socket.sendMessage(remoteJid, {
    text: '✅ Comprovativo recebido com sucesso.\n🆔 ID: ' + id + '\n⏳ Status: pendente'
  });
}

function confirmarTransferencia(id, executor) {
  const lista = carregarRequests();
  const item = lista.find(r => r.id === id);
  if (!item) return '❌ ID não encontrado: ' + id;
  if (item.status !== 'pendente') return '⚠️ ID já processado: ' + item.status;

  item.status = 'confirmado';
  item.confirmadoPor = executor;
  salvarRequests(lista);
  logAuditoria('CONFIRMADO: ' + id + ' por ' + executor);
  return '✅ Transferência confirmada.\n🆔 ID: ' + id;
}

function cancelarTransferencia(id, executor) {
  const lista = carregarRequests();
  const item = lista.find(r => r.id === id);
  if (!item) return '❌ ID não encontrado: ' + id;
  if (item.status !== 'pendente') return '⚠️ ID já processado: ' + item.status;

  item.status = 'cancelado';
  item.canceladoPor = executor;
  salvarRequests(lista);
  logAuditoria('CANCELADO: ' + id + ' por ' + executor);
  return '🚫 Transferência cancelada.\n🆔 ID: ' + id;
}

function consultarStatus(id) {
  const lista = carregarRequests();
  const item = lista.find(r => r.id === id);
  if (!item) return '❌ ID não encontrado: ' + id;
  return '📄 Status da transferência:\n🆔 ID: ' + item.id + '\n👤 Autor: ' + item.nome + '\n📦 Status: ' + item.status;
}

function listarPendentes() {
  const lista = carregarRequests();
  const pendentes = lista.filter(r => r.status === 'pendente');
  if (pendentes.length === 0) return '📦 Nenhuma transferência pendente.';
  return '📋 Pendentes:\n' + pendentes.map(r => '• ' + r.id + ' - ' + r.nome).join('\n');
}

module.exports = {
  handleTransfer,
  confirmarTransferencia,
  cancelarTransferencia,
  consultarStatus,
  listarPendentes
};

