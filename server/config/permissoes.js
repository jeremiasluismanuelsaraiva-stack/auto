const ADMINS = [
  '258857869798@c.us', // Substitua pelo seu número real
  '258857869798@c.us'   // Exemplo para Moçambique
];

const isAdmin = (id) => ADMINS.includes(id);

module.exports = { isAdmin };