import { alertaNoTick } from '../services/alerts';

describe('alertaNoTick — quando tocar', () => {
  it('dispara "meia-hora" a cada 1800s, uma única vez por marco', () => {
    const fired = new Set<number>();
    expect(alertaNoTick({ tempoDecorridoSeg: 1799, tempoRestanteSeg: 5000 }, fired)).toBeNull();
    const a = alertaNoTick({ tempoDecorridoSeg: 1800, tempoRestanteSeg: 5000 }, fired);
    expect(a).toEqual({ tipo: 'meia-hora', marco: 1800 });
    fired.add(a!.marco);
    expect(alertaNoTick({ tempoDecorridoSeg: 1800, tempoRestanteSeg: 5000 }, fired)).toBeNull();
    expect(alertaNoTick({ tempoDecorridoSeg: 3600, tempoRestanteSeg: 5000 }, fired))
      .toEqual({ tipo: 'meia-hora', marco: 3600 });
  });

  it('dispara "dez-minutos" quando restam exatamente 600s, uma vez', () => {
    const fired = new Set<number>();
    expect(alertaNoTick({ tempoDecorridoSeg: 123, tempoRestanteSeg: 601 }, fired)).toBeNull();
    const a = alertaNoTick({ tempoDecorridoSeg: 123, tempoRestanteSeg: 600 }, fired);
    expect(a).toEqual({ tipo: 'dez-minutos', marco: -600 });
    fired.add(a!.marco);
    expect(alertaNoTick({ tempoDecorridoSeg: 124, tempoRestanteSeg: 600 }, fired)).toBeNull();
  });

  it('não dispara meia-hora no instante 0', () => {
    expect(alertaNoTick({ tempoDecorridoSeg: 0, tempoRestanteSeg: 999 }, new Set())).toBeNull();
  });
});
