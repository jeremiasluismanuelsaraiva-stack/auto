async function isAdminDoGrupo(sock, jid, senderId) {
  const metadata = await sock.groupMetadata(jid).catch(() => null);
  const participante = metadata?.participants?.find(p => p.id === senderId);
  return participante?.admin !== null && participante?.admin !== undefined;
}

module.exports = { isAdminDoGrupo };