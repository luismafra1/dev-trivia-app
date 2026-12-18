export default function embaralhar<T>(lista: T[]): T[] {
  return lista
    .map((valor) => ({ valor, ordem: Math.random() }))
    .sort((a, b) => a.ordem - b.ordem)
    .map(({ valor }) => valor);
}
