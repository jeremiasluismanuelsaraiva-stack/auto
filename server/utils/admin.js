async function isAdmin(groupId, senderId, sock) {
  try {
    const metadata = await sock.groupMetadata(groupId);
    const admins = metadata.participants
      .filter(p => p.admin)
      .map(p => p.id);
    return admins.includes(senderId);
  } catch {
    return false;
  }
}

module.exports = { isAdmin };