export function mapearErroParaCampoPedido(mensagem) {
  const m = mensagem.toLowerCase();
  if (m.includes('arquivo') || m.includes('stl')) return 'arquivo';
  if (/\bcor\b/.test(m) || m.includes('shade')) return 'cor';
  if (m.includes('tipoprotese') || m.includes('tipo de prótese') || m.includes('tipo de protese')) return 'tipoProtese';
  if (m.includes('material')) return 'material';
  if (m.includes('prazoentrega') || m.includes('prazo de entrega') || m.includes('prazo')) return 'prazoEntrega';
  if (m.includes('observacao') || m.includes('observações')) return 'observacoes';
  if (m.includes('dentistaid') || m.includes('dentista')) return 'dentistaId';
  if (m.includes('prioridade')) return 'prioridade';
  return null;
}