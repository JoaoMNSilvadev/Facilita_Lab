export function mapearErroParaCampo(mensagem) {
  const m = mensagem.toLowerCase();
  if (m.includes('e-mail') || m.includes('email')) return 'email';
  if (m.includes('cpf')) return 'cpf';
  if (m.includes('cro')) return 'cro';
  if (m.includes('senha')) return 'senha';
  if (m.includes('nome')) return 'nome';
  if (m.includes('telefone')) return 'telefone';
  if (m.includes('perfil')) return 'perfil';
  return null;
}