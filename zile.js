// Ziua nu începe neapărat la miezul nopții: `ora` spune când se schimbă (vine din plan, implicit 0).
export const ziCurenta = (acum, ora = 0) => new Date(acum.getFullYear(), acum.getMonth(), acum.getDate() - (acum.getHours() < ora ? 1 : 0));
const dinZi = (min, ora) => (min - ora * 60 + 1440) % 1440;

// a câta săptămână de antrenament și ce zi, A sau B; primele două săptămâni doar luni și vineri
export const litera = (sapt, zi) => sapt < 1 ? 'A' : sapt < 3 ? (zi === 0 ? 'A' : 'B') : (sapt % 2 === 1) === (zi !== 2) ? 'A' : 'B';

// masa care urmează sau e în curs (până la o oră după ea); -1 dacă au trecut toate
export function masaUrmatoare(ore, acum, ora = 0) {
  const min = dinZi(acum.getHours() * 60 + acum.getMinutes(), ora);
  return ore.findIndex(o => { const [h, m] = o.split(':').map(Number); return min < dinZi(h * 60 + m, ora) + 60 });
}
