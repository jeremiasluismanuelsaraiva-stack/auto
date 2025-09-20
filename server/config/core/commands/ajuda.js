function gerarAjuda() {
  return `📖 *Comandos disponíveis:*

• .ping → Teste rápido
• .dono → Exibe o ID do Dono Supremo
• .ajuda → Lista de comandos
• .permitir [ID] → Autoriza grupo (Dono Supremo)
• .revogar [ID] → Remove grupo autorizado
• .lista → Lista grupos autorizados
• .auditoria → Últimos registros de tentativas
• .antilink on/off → Ativa ou desativa bloqueio de links
• .statusantilink → Verifica se o antilink está ativo
• .criptconcorencia(base64) → Verifica números na lista de concorrência
• .adicionarconcorrentes 2588...,2588... → Adiciona vários números à lista`;
}

module.exports = {
  gerarAjuda
}; 