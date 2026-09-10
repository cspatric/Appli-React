/**
 * Scoring a résumé without asking a model anything.
 *
 * This is the landing page's one interactive thing: drop a PDF, get a number
 * and a list of what to fix. It runs entirely in the browser — the file is
 * never uploaded, never reaches this server, and never reaches a model.
 *
 * **Why no AI, when the rest of the product is AI.** Three reasons, and the
 * third is the one that decided it.
 *
 * A model call costs money on a page anybody can open, which makes a free tool
 * on a public URL a way for a stranger to spend the deployment's budget.
 *
 * It would be slow. This answers in the time it takes to parse the PDF, which
 * is the difference between a toy somebody plays with and a form somebody
 * abandons.
 *
 * And it does not need one. Everything checked here is a *rule*, and rules are
 * exactly what a model is the wrong instrument for: whether there is an email
 * address, whether the bullets start with verbs, whether any of them carry a
 * number, whether "responsible for" appears nine times. A model asked those
 * questions would give a different answer to the same file on a second run,
 * which is not a property you want in something that shows people a score.
 *
 * **What it deliberately does not do.** It does not judge whether the writing
 * is any good, whether the experience fits a job, or whether any of it is true.
 * Those are the questions the product itself answers, with a model and with
 * the posting in hand. This is a spell-check for structure — useful, honest
 * about its limits, and the reason to sign up rather than a substitute for it.
 *
 * **Three languages.** The word lists are per language and the language is
 * detected from the text, because a Portuguese résumé scored against English
 * action verbs reads as having none, and telling somebody their perfectly good
 * CV has no verbs in it is worse than saying nothing.
 */

export type GradeLanguage = 'pt' | 'en' | 'es';

/** How a single check came out. */
export type Level = 'good' | 'warn' | 'bad';

export interface Check {
  /** Dictionary key suffix: `grade.check.<id>` names it, `.good`/`.warn`/`.bad` say why. */
  id: string;
  level: Level;
  /** How much this check moves the score, relative to the others. */
  weight: number;
  /** Numbers the message interpolates, so a suggestion can be specific. */
  detail: Record<string, string | number>;
}

export interface Report {
  /** 0 to 100. See `score`. */
  score: number;
  words: number;
  pages: number;
  language: GradeLanguage;
  checks: Check[];
}

// --- The word lists ----------------------------------------------------------
//
// Short on purpose. A longer list of action verbs would catch more, and would
// also start catching words that are verbs in one sentence and nouns in
// another -- "lead", "design", "project". These are the ones that open a
// résumé bullet and almost nothing else.

const VERBS: Record<GradeLanguage, string[]> = {
  pt: [
    'desenvolvi', 'criei', 'liderei', 'implementei', 'construí', 'projetei', 'reduzi',
    'aumentei', 'otimizei', 'automatizei', 'migrei', 'integrei', 'entreguei', 'coordenei',
    'gerenciei', 'conduzi', 'estruturei', 'refatorei', 'lancei', 'lancei', 'defini',
    'melhorei', 'escalei', 'negociei', 'treinei', 'mentorei', 'apoiei', 'resolvi',
    'analisei', 'planejei', 'executei', 'padronizei', 'documentei', 'testei',
  ],
  en: [
    'developed', 'created', 'led', 'implemented', 'built', 'designed', 'reduced',
    'increased', 'optimised', 'optimized', 'automated', 'migrated', 'integrated',
    'delivered', 'coordinated', 'managed', 'drove', 'structured', 'refactored',
    'launched', 'defined', 'improved', 'scaled', 'negotiated', 'trained', 'mentored',
    'resolved', 'analysed', 'analyzed', 'planned', 'executed', 'standardised',
    'standardized', 'documented', 'tested', 'shipped', 'owned', 'rebuilt',
  ],
  es: [
    'desarrollé', 'creé', 'lideré', 'implementé', 'construí', 'diseñé', 'reduje',
    'aumenté', 'optimicé', 'automaticé', 'migré', 'integré', 'entregué', 'coordiné',
    'gestioné', 'dirigí', 'estructuré', 'refactoricé', 'lancé', 'definí', 'mejoré',
    'escalé', 'negocié', 'capacité', 'mentoricé', 'resolví', 'analicé', 'planifiqué',
    'ejecuté', 'estandaricé', 'documenté', 'probé',
  ],
};

//: Phrases that fill a line without saying anything. Every one of them can be
//: replaced by what was actually done.
const WEAK: Record<GradeLanguage, string[]> = {
  pt: [
    'responsável por', 'responsavel por', 'atuei com', 'auxiliei em', 'participei de',
    'trabalho em equipe', 'proativo', 'proatividade', 'dinâmico', 'dinamico',
    'bom relacionamento', 'facilidade de aprendizado', 'entre outros', 'dentre outros',
    'diversas atividades', 'conhecimento em', 'noções de', 'nocoes de',
  ],
  en: [
    'responsible for', 'duties included', 'worked on', 'helped with', 'assisted with',
    'participated in', 'team player', 'hard worker', 'go-getter', 'detail oriented',
    'detail-oriented', 'results driven', 'results-driven', 'think outside the box',
    'various tasks', 'and more', 'familiar with', 'exposure to',
  ],
  es: [
    'responsable de', 'encargado de', 'trabajé en', 'ayudé con', 'participé en',
    'trabajo en equipo', 'proactivo', 'dinámico', 'dinamico', 'orientado a resultados',
    'diversas tareas', 'entre otros', 'conocimientos en', 'nociones de',
  ],
};

//: The headings a résumé is expected to have. Matched as whole words at the
//: start of a line, so "experience" inside a sentence is not a heading.
const HEADINGS: Record<GradeLanguage, string[]> = {
  pt: [
    'experiência', 'experiencia', 'formação', 'formacao', 'educação', 'educacao',
    'habilidades', 'competências', 'competencias', 'projetos', 'certificações',
    'certificacoes', 'cursos', 'idiomas', 'resumo', 'perfil', 'objetivo',
  ],
  en: [
    'experience', 'education', 'skills', 'projects', 'certifications', 'certificates',
    'courses', 'languages', 'summary', 'profile', 'objective', 'employment',
  ],
  es: [
    'experiencia', 'formación', 'formacion', 'educación', 'educacion', 'habilidades',
    'competencias', 'proyectos', 'certificaciones', 'cursos', 'idiomas', 'resumen',
    'perfil', 'objetivo',
  ],
};

//: First person, which a résumé conventionally does without. Whole words only:
//: `I` is a letter that appears inside plenty of others.
const PRONOUNS: Record<GradeLanguage, string[]> = {
  pt: ['eu', 'meu', 'minha', 'meus', 'minhas'],
  en: ['i', 'me', 'my', 'mine'],
  es: ['yo', 'mi', 'mis', 'mío', 'mia'],
};

//: Common words used only to guess which language this is. Chosen because they
//: are frequent in every register and are not cognates across the three.
const MARKERS: Record<GradeLanguage, string[]> = {
  pt: ['de', 'para', 'com', 'não', 'como', 'dos', 'das', 'em', 'uma', 'você'],
  en: ['the', 'and', 'with', 'for', 'from', 'that', 'this', 'were', 'have', 'been'],
  es: ['de', 'para', 'con', 'los', 'las', 'una', 'que', 'como', 'del', 'por'],
};

// --- What counts as what -----------------------------------------------------

/**
 * An email address, loosely: enough to know one is there, not to validate it.
 *
 * Every part is length-bounded, and that is not pedantry about RFC limits. An
 * unbounded `[\w.+-]+` before the `@` backtracks from every position in the
 * text on input that has no `@` in it at all, which is quadratic — and a PDF
 * that came out as fifty thousand characters of one word took long enough to
 * look like the tab had frozen. Bounded, each start position costs at most
 * sixty-four steps and the whole scan is linear.
 */
const EMAIL = /[\w.+-]{1,64}@[\w-]{1,63}\.[\w.-]{2,63}/;

//: Nine or more digits with the usual separators between them. Deliberately
//: loose: this is asking "is there a phone number", not parsing one. Bounded at
//: the top for the same reason as the address above.
const PHONE = /(?:\+?\d[\s().-]?){9,20}/;

const LINK = /(?:https?:\/\/|www\.|linkedin\.com|github\.com|gitlab\.com|behance\.net)/i;

//: A year on its own, or a range. Four digits starting with 19 or 20.
const YEAR = /\b(?:19|20)\d{2}\b/g;

//: A number worth counting as a result: a percentage, an amount of money, a
//: multiplier, or a figure with more than one digit. A lone "1" in "1 year" is
//: not what this is looking for.
const QUANTITY = /(\d+\s*%|[$€£R]\s?\$?\s?\d|\b\d+[.,]?\d*\s*[kmKM]\b|\b\d{2,}\b|\b\d+x\b)/;

//: What a bullet looks like once a PDF has been flattened to text.
const BULLET_MARK = /^[\s]*[-•▪◦*·—–]\s*/;

// --- The thresholds ----------------------------------------------------------
//
// Named, because a number in a condition is a number nobody can argue with.

export const SHORT_RESUME = 250;
export const IDEAL_MINIMUM = 350;
export const IDEAL_MAXIMUM = 900;
export const LONG_RESUME = 1200;

/** Below this share of bullets carrying a number, the résumé is all duties. */
export const QUANTIFIED_GOOD = 0.4;
export const QUANTIFIED_WARN = 0.15;

export const VERB_GOOD = 0.5;
export const VERB_WARN = 0.25;

/** A bullet longer than this is a paragraph nobody reads. */
export const BULLET_WORDS_MAX = 32;
export const BULLET_WORDS_MIN = 4;

/** How often one verb may open a bullet before it reads as a template. */
export const REPEAT_LIMIT = 4;

/** The most text worth reading. A résumé is a tenth of this. */
export const MAX_CHARACTERS = 120_000;

function words(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}\p{N}'’-]+/gu) ?? [];
}

/**
 * Which of the three languages this is written in.
 *
 * Counts marker words rather than characters. Accents would be quicker and are
 * wrong twice over: a Portuguese CV typed without them is not English, and an
 * English one naming "São Paulo" is not Portuguese.
 */
export function languageOf(text: string): GradeLanguage {
  const found = words(text);
  const counted = new Map<string, number>();

  for (const word of found) counted.set(word, (counted.get(word) ?? 0) + 1);

  let best: GradeLanguage = 'en';
  let bestScore = -1;

  for (const language of ['pt', 'en', 'es'] as GradeLanguage[]) {
    const score = MARKERS[language].reduce((total, marker) => total + (counted.get(marker) ?? 0), 0);

    if (score > bestScore) {
      best = language;
      bestScore = score;
    }
  }

  return best;
}

/**
 * The lines that look like bullets.
 *
 * A PDF has no list markup, so this is a guess and it is made twice: lines
 * beginning with a bullet character, and — when a résumé uses none — every line
 * long enough to be a sentence. Without the fallback, a perfectly good CV laid
 * out without dots would score zero on everything measured per bullet, which is
 * the kind of wrong answer that makes a tool untrustworthy.
 */
export function bulletsIn(text: string): string[] {
  const lines = text.split('\n').map((line) => line.trim()).filter(Boolean);
  const marked = lines.filter((line) => BULLET_MARK.test(line));

  if (marked.length >= 3) return marked.map((line) => line.replace(BULLET_MARK, ''));

  return lines.filter((line) => words(line).length >= 6);
}

function ratio(part: number, whole: number): number {
  return whole === 0 ? 0 : part / whole;
}

function check(id: string, level: Level, weight: number, detail: Record<string, string | number> = {}): Check {
  return { id, level, weight, detail };
}

/**
 * Read a résumé and say what is wrong with it.
 *
 * `pages` comes from the PDF rather than being guessed from the word count,
 * because it is the one thing the text cannot tell you and the one people get
 * wrong most often.
 */
export function grade(raw: string, pages = 1): Report {
  // Whatever came out of the PDF, cut to a size worth reading. Nothing past
  // this changes the verdict -- a résumé is a tenth of it — and a file that
  // arrives as one unbroken megabyte should not be able to hold the tab.
  const text = raw.slice(0, MAX_CHARACTERS);
  const language = languageOf(text);
  const lower = text.toLowerCase();
  const all = words(text);
  const bullets = bulletsIn(text);
  const checks: Check[] = [];

  // --- How much of it there is ---
  const count = all.length;

  checks.push(
    count < SHORT_RESUME
      ? check('length', 'bad', 3, { words: count })
      : count < IDEAL_MINIMUM || count > LONG_RESUME
        ? check('length', 'warn', 3, { words: count })
        : check('length', 'good', 3, { words: count }),
  );

  checks.push(
    pages <= 2
      ? check('pages', 'good', 2, { pages })
      : pages === 3
        ? check('pages', 'warn', 2, { pages })
        : check('pages', 'bad', 2, { pages }),
  );

  // --- Whether anybody can reply to it ---
  const hasEmail = EMAIL.test(text);
  const hasPhone = PHONE.test(text);

  checks.push(
    hasEmail && hasPhone
      ? check('contact', 'good', 3)
      : hasEmail || hasPhone
        ? check('contact', 'warn', 3)
        : check('contact', 'bad', 3),
  );

  checks.push(LINK.test(text) ? check('links', 'good', 2) : check('links', 'warn', 2));

  // --- Whether it is laid out like a résumé ---
  const headings = HEADINGS[language].filter((heading) =>
    new RegExp(`(^|\\n)\\s*${heading}\\b`, 'i').test(lower),
  );

  checks.push(
    headings.length >= 3
      ? check('sections', 'good', 3, { found: headings.length })
      : headings.length >= 1
        ? check('sections', 'warn', 3, { found: headings.length })
        : check('sections', 'bad', 3, { found: 0 }),
  );

  const years = lower.match(YEAR) ?? [];

  checks.push(
    years.length >= 2
      ? check('dates', 'good', 2, { found: years.length })
      : check('dates', 'bad', 2, { found: years.length }),
  );

  // --- Whether it says what was done, or only what the job was ---
  const quantified = bullets.filter((bullet) => QUANTITY.test(bullet)).length;
  const quantifiedShare = ratio(quantified, bullets.length);

  checks.push(
    quantifiedShare >= QUANTIFIED_GOOD
      ? check('numbers', 'good', 4, { percent: Math.round(quantifiedShare * 100) })
      : quantifiedShare >= QUANTIFIED_WARN
        ? check('numbers', 'warn', 4, { percent: Math.round(quantifiedShare * 100) })
        : check('numbers', 'bad', 4, { percent: Math.round(quantifiedShare * 100) }),
  );

  const verbs = VERBS[language];
  const opened = bullets.filter((bullet) => {
    const first = words(bullet)[0] ?? '';

    return verbs.includes(first);
  });
  const verbShare = ratio(opened.length, bullets.length);

  checks.push(
    verbShare >= VERB_GOOD
      ? check('verbs', 'good', 4, { percent: Math.round(verbShare * 100) })
      : verbShare >= VERB_WARN
        ? check('verbs', 'warn', 4, { percent: Math.round(verbShare * 100) })
        : check('verbs', 'bad', 4, { percent: Math.round(verbShare * 100) }),
  );

  // --- Whether the same verb opens everything ---
  const opening = new Map<string, number>();

  for (const bullet of opened) {
    const first = words(bullet)[0] ?? '';
    opening.set(first, (opening.get(first) ?? 0) + 1);
  }

  const [repeated, repeats] = [...opening.entries()]
    .sort(([, a], [, b]) => b - a)[0] ?? ['', 0];

  checks.push(
    repeats > REPEAT_LIMIT
      ? check('repetition', 'warn', 2, { word: repeated, times: repeats })
      : check('repetition', 'good', 2, { word: repeated, times: repeats }),
  );

  // --- Whether it is padded ---
  const weak = WEAK[language].filter((phrase) => lower.includes(phrase));

  checks.push(
    weak.length === 0
      ? check('weak', 'good', 3, { found: 0 })
      : weak.length <= 2
        ? check('weak', 'warn', 3, { found: weak.length, examples: weak.slice(0, 2).join(', ') })
        : check('weak', 'bad', 3, { found: weak.length, examples: weak.slice(0, 3).join(', ') }),
  );

  const pronouns = PRONOUNS[language];
  const firstPerson = all.filter((word) => pronouns.includes(word)).length;

  checks.push(
    firstPerson === 0
      ? check('pronouns', 'good', 1, { found: 0 })
      : check('pronouns', 'warn', 1, { found: firstPerson }),
  );

  // --- Whether the bullets are readable ---
  const lengths = bullets.map((bullet) => words(bullet).length);
  const average = lengths.length
    ? Math.round(lengths.reduce((total, one) => total + one, 0) / lengths.length)
    : 0;

  checks.push(
    average >= BULLET_WORDS_MIN && average <= BULLET_WORDS_MAX
      ? check('bullets', 'good', 2, { average, count: bullets.length })
      : check('bullets', 'warn', 2, { average, count: bullets.length }),
  );

  return { score: score(checks), words: count, pages, language, checks };
}

/**
 * The checks, as one number out of a hundred.
 *
 * A warning is worth half rather than nothing. A résumé with eleven warnings
 * and no failures is genuinely better than one with eleven failures, and a
 * pass/fail sum would score them the same — which is how a score stops meaning
 * anything and starts being decoration.
 */
export function score(checks: Check[]): number {
  const total = checks.reduce((sum, one) => sum + one.weight, 0);
  const earned = checks.reduce(
    (sum, one) => sum + one.weight * (one.level === 'good' ? 1 : one.level === 'warn' ? 0.5 : 0),
    0,
  );

  return total === 0 ? 0 : Math.round((earned / total) * 100);
}

/** Which band a score falls in, for the word beside the number. */
export function bandOf(value: number): 'strong' | 'fair' | 'weak' {
  if (value >= 80) return 'strong';
  if (value >= 55) return 'fair';

  return 'weak';
}
