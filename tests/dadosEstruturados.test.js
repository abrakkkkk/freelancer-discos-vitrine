import { describe, it, expect } from 'vitest';
import { dadosDoDisco, dadosDoSite, JsonLd, serializarJsonLd } from '@/utils/dadosEstruturados';

describe('Dados Estruturados (JSON-LD) e segurança contra XSS', () => {
  it('escapa </script>, >, & e separadores de linha unicode para impedir XSS', () => {
    const payload = {
      name: '</script><script>alert(1)</script> & teste\u2028\u2029',
    };
    const json = serializarJsonLd(payload);

    expect(json).not.toContain('</script>');
    expect(json).not.toContain('<');
    expect(json).not.toContain('>');
    expect(json).not.toContain('&');
    expect(json).toContain('\\u003c/script\\u003e');
    expect(json).toContain('\\u0026');
    expect(json).toContain('\\u2028');
    expect(json).toContain('\\u2029');
    expect(JSON.parse(json)).toEqual(payload);

    const [el] = JsonLd({ dados: payload });
    expect(el.props.dangerouslySetInnerHTML.__html).toBe(json);
  });

  it('remove potentialAction (SearchAction) de dadosDoSite', () => {
    const site = dadosDoSite();
    const website = site['@graph'].find((item) => item['@type'] === 'WebSite');
    expect(website).toBeDefined();
    expect(website.potentialAction).toBeUndefined();
  });

  it('define itemCondition correto no Offer de dadosDoDisco', () => {
    const [usado] = dadosDoDisco(
      { id: 1, artista: 'Mutantes', titulo: 'Mutantes', preco: 120, loja: 'Loja 1', caixa: '5' },
      'discos'
    );
    expect(usado.offers.itemCondition).toBe('https://schema.org/UsedCondition');

    const [lacrado] = dadosDoDisco(
      { id: 2, artista: 'Tim Maia', titulo: 'Racional', preco: 250, loja: 'Loja 1', caixa: '50', observacao: 'Lacrado importado' },
      'discos'
    );
    expect(lacrado.offers.itemCondition).toBe('https://schema.org/NewCondition');

    const [lacradoComAvaria] = dadosDoDisco(
      {
        id: 3,
        artista: 'Tim Maia',
        titulo: 'Racional',
        preco: 200,
        loja: 'Loja 1',
        caixa: '50',
        observacao: 'Lacrado',
        condicoes: ['capa_avariada'],
      },
      'discos'
    );
    expect(lacradoComAvaria.offers.itemCondition).toBe('https://schema.org/UsedCondition');
  });
});
