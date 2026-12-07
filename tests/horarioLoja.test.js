import { describe, it, expect } from 'vitest';
import {
  avisoLojaFechada,
  diaDaSemanaFortaleza,
  estaFechadaHoje,
} from '@/utils/horarioLoja';

describe('horarioLoja', () => {
  it('considera domingo e segunda como dias fechados em Fortaleza', () => {
    // 2026-12-06 é domingo, 2026-12-07 é segunda
    const domingo = new Date('2026-12-06T15:00:00Z'); // 12h Fortaleza
    const segunda = new Date('2026-12-07T15:00:00Z'); // 12h Fortaleza

    expect(diaDaSemanaFortaleza(domingo)).toBe('Sun');
    expect(estaFechadaHoje(domingo)).toBe(true);
    expect(avisoLojaFechada(domingo)?.detalhe).toContain('Domingo');

    expect(diaDaSemanaFortaleza(segunda)).toBe('Mon');
    expect(estaFechadaHoje(segunda)).toBe(true);
    expect(avisoLojaFechada(segunda)?.detalhe).toContain('Segunda');
  });

  it('considera terça a sábado como dias abertos e sem aviso', () => {
    const diasAbertos = [
      '2026-12-08T15:00:00Z', // terça
      '2026-12-09T15:00:00Z', // quarta
      '2026-12-10T15:00:00Z', // quinta
      '2026-12-11T15:00:00Z', // sexta
      '2026-12-12T15:00:00Z', // sábado
    ];

    for (const iso of diasAbertos) {
      const data = new Date(iso);
      expect(estaFechadaHoje(data)).toBe(false);
      expect(avisoLojaFechada(data)).toBeNull();
    }
  });

  it('respeita a virada de dia no fuso de Fortaleza (UTC-3)', () => {
    // Terça 01:00 UTC ainda é segunda 22:00 em Fortaleza -> fechada
    const segundaNoiteFortaleza = new Date('2026-12-08T01:00:00Z');
    expect(estaFechadaHoje(segundaNoiteFortaleza)).toBe(true);

    // Terça 03:30 UTC já é terça 00:30 em Fortaleza -> aberta
    const tercaMadrugadaFortaleza = new Date('2026-12-08T03:30:00Z');
    expect(estaFechadaHoje(tercaMadrugadaFortaleza)).toBe(false);
  });
});
