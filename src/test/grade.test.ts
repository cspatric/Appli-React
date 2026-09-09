/** The résumé scorer: rules, not a model, and these are the rules. */
import { describe, expect, it } from 'vitest';

import {
  REPEAT_LIMIT,
  bandOf,
  bulletsIn,
  grade,
  languageOf,
  score,
  type Check,
} from '../grade';

/** A résumé that should score well: contact, sections, dates, verbs, numbers. */
const GOOD = `
Ana Ribeiro
ana.ribeiro@example.com  ·  +55 11 98888 7777  ·  linkedin.com/in/anaribeiro

Resumo
Engenheira de software com sete anos em plataformas de pagamento.

Experiência
Acme · 2021 - 2024
- Reduzi o tempo de resposta da API em 40% reescrevendo a camada de cache
- Liderei a migração de 12 serviços para Kubernetes sem indisponibilidade
- Automatizei o processo de deploy, cortando 6 horas de trabalho manual por semana
- Construí o pipeline de dados que hoje processa 2M de eventos por dia
- Mentorei 4 pessoas da equipe júnior ao longo de dois anos

Contoso · 2018 - 2021
- Implementei autenticação OAuth para 30 mil usuários
- Otimizei consultas que respondiam em 900ms para 80ms
- Integrei o gateway de pagamento que passou a responder por 60% da receita

Formação
Universidade de São Paulo · 2014 - 2018

Habilidades
Python, Go, Kubernetes, PostgreSQL
`;

/** The other kind: no contact, no numbers, no verbs, padded with filler. */
const POOR = `
Curriculo

Trabalhei em uma empresa de tecnologia por algum tempo onde eu fui responsável por
diversas atividades relacionadas ao desenvolvimento de sistemas e ao suporte dos
usuarios internos da companhia em geral e entre outros assuntos correlatos

Sou uma pessoa proativa com bom relacionamento e trabalho em equipe e tenho
facilidade de aprendizado em novas tecnologias conforme a necessidade do momento

Tenho conhecimento em varias linguagens de programacao e noções de banco de dados
e tambem participei de projetos internos da area onde eu pude aprender bastante
`;

function level(report: { checks: Check[] }, id: string): string {
  const found = report.checks.find((one) => one.id === id);

  expect(found, `no check called ${id}`).toBeTruthy();

  return found!.level;
}

describe('which language it is', () => {
  it('reads Portuguese', () => {
    expect(languageOf(GOOD)).toBe('pt');
  });

  it('reads English', () => {
    expect(languageOf('The engineer built and shipped the service with the team that owned it'))
      .toBe('en');
  });

  it('reads Spanish', () => {
    expect(languageOf('Los proyectos que desarrollé para las empresas con las que trabajé por dos'))
      .toBe('es');
  });

  it('does not decide by accents', () => {
    // A Portuguese CV typed without them is still Portuguese, and an English
    // one naming São Paulo is not.
    expect(languageOf('Reduzi o tempo de resposta em 40% para os times de dados e de pagamentos'))
      .toBe('pt');
  });
});

describe('finding the bullets', () => {
  it('takes the marked lines when there are any', () => {
    const found = bulletsIn('Experience\n- did a thing\n- did another\n- and a third\nFooter');

    expect(found).toEqual(['did a thing', 'did another', 'and a third']);
  });

  it('and falls back to the sentences when the résumé uses no marks', () => {
    // Without this a perfectly good CV laid out without dots scores zero on
    // everything measured per bullet, which is the kind of wrong answer that
    // makes a tool untrustworthy.
    const text = 'Built the service that answered every payment for the whole company\n'
      + 'Reduced the response time of the reporting API by forty per cent\n';

    expect(bulletsIn(text)).toHaveLength(2);
  });

  it('and ignores the short lines a heading leaves behind', () => {
    expect(bulletsIn('Skills\nPython\n2021\n')).toEqual([]);
  });
});

describe('a résumé that is doing it right', () => {
  const report = grade(GOOD, 1);

  it('scores well', () => {
    expect(report.score).toBeGreaterThanOrEqual(80);
    expect(bandOf(report.score)).toBe('strong');
  });

  it('finds the way to contact them', () => {
    expect(level(report, 'contact')).toBe('good');
    expect(level(report, 'links')).toBe('good');
  });

  it('finds the sections and the dates', () => {
    expect(level(report, 'sections')).toBe('good');
    expect(level(report, 'dates')).toBe('good');
  });

  it('sees that the bullets carry numbers', () => {
    expect(level(report, 'numbers')).toBe('good');
  });

  it('and that they open with a verb', () => {
    expect(level(report, 'verbs')).toBe('good');
  });

  it('and finds no filler', () => {
    expect(level(report, 'weak')).toBe('good');
  });
});

describe('a résumé that is not', () => {
  const report = grade(POOR, 1);

  it('scores badly', () => {
    expect(report.score).toBeLessThan(55);
    expect(bandOf(report.score)).toBe('weak');
  });

  it('says there is no way to reply to it', () => {
    expect(level(report, 'contact')).toBe('bad');
  });

  it('says there are no results in it', () => {
    expect(level(report, 'numbers')).toBe('bad');
  });

  it('names the filler', () => {
    const weak = report.checks.find((one) => one.id === 'weak')!;

    expect(weak.level).toBe('bad');
    expect(String(weak.detail.examples)).toContain('responsável por');
  });

  it('and notices it is written in the first person', () => {
    expect(level(report, 'pronouns')).toBe('warn');
  });
});

describe('the individual rules', () => {
  it('counts pages, which the text cannot say', () => {
    expect(level(grade(GOOD, 2), 'pages')).toBe('good');
    expect(level(grade(GOOD, 3), 'pages')).toBe('warn');
    expect(level(grade(GOOD, 6), 'pages')).toBe('bad');
  });

  it('calls a two-line résumé too short', () => {
    expect(level(grade('ana@example.com\nfiz coisas', 1), 'length')).toBe('bad');
  });

  it('warns when one verb opens everything', () => {
    const same = ['Experiência', ...Array.from(
      { length: REPEAT_LIMIT + 2 },
      (_, index) => `- Desenvolvi o sistema numero ${index} para a equipe de dados`,
    )].join('\n');

    expect(level(grade(same, 1), 'repetition')).toBe('warn');
  });

  it('and does not when the verbs vary', () => {
    const varied = [
      'Experiência',
      '- Desenvolvi o serviço de cobranca para a equipe de pagamentos',
      '- Reduzi o tempo de resposta da consulta principal do relatorio',
      '- Migrei o banco de dados para uma versao mais recente do Postgres',
    ].join('\n');

    expect(level(grade(varied, 1), 'repetition')).toBe('good');
  });

  it('accepts a phone number written any of the usual ways', () => {
    for (const phone of ['+55 11 98888-7777', '(11) 98888 7777', '11988887777']) {
      expect(level(grade(`ana@example.com ${phone}\n`, 1), 'contact')).toBe('good');
    }
  });

  it('counts a percentage, an amount and a multiplier as results', () => {
    const text = ['Experiência',
      '- Reduzi o custo da infraestrutura em 30% ao longo de um semestre inteiro',
      '- Economizei R$ 40 mil por ano trocando o fornecedor de mensageria',
      '- Aumentei a taxa de conversao em 3x com o novo fluxo de cadastro'].join('\n');

    expect(level(grade(text, 1), 'numbers')).toBe('good');
  });
});

describe('the number itself', () => {
  it('is a weighted share of what passed', () => {
    expect(score([
      { id: 'a', level: 'good', weight: 1, detail: {} },
      { id: 'b', level: 'bad', weight: 1, detail: {} },
    ])).toBe(50);
  });

  it('counts a warning as half', () => {
    // A résumé with eleven warnings is genuinely better than one with eleven
    // failures, and a pass/fail sum would score them the same.
    expect(score([{ id: 'a', level: 'warn', weight: 1, detail: {} }])).toBe(50);
  });

  it('never divides by nothing', () => {
    expect(score([])).toBe(0);
  });

  it('and every check carries a weight, so none of them is decoration', () => {
    for (const one of grade(GOOD, 1).checks) {
      expect(one.weight).toBeGreaterThan(0);
    }
  });
});

describe('what it does not do', () => {
  it('never throws on whatever came out of a PDF', () => {
    for (const text of ['', '   ', '\n\n\n', '���', 'a'.repeat(50_000)]) {
      expect(() => grade(text, 1)).not.toThrow();
    }
  });

  it('and answers the same thing twice, which a model would not', () => {
    expect(grade(GOOD, 1)).toEqual(grade(GOOD, 1));
  });
});
