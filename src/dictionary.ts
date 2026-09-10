/**
 * The three tables, and the one function that fills them.
 *
 * Split out of `i18n.tsx` to break a cycle, and the cycle is worth naming: the
 * provider has to guarantee the words are loaded, so it imports `strings.ts`
 * for its side effect — and `strings.ts` needs somewhere to put them. If that
 * somewhere lived in `i18n.tsx`, `strings.ts` would run while `i18n.tsx` was
 * still initialising and would write into a `const` that did not exist yet.
 *
 * A module holding nothing but the tables is imported by both and initialised
 * before either. It also means a test can load the words without loading React.
 */

export type Locale = 'pt' | 'en' | 'es';

export const LOCALES: { code: Locale; label: string }[] = [
  { code: 'pt', label: 'Português' },
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
];

/** Where the chosen language is remembered, per browser. */
export const KEY = 'locale';

type Table = Record<string, string>;

const pt: Table = {
  'app.name': 'Appli',
  'nav.sections': 'Seções',
  'nav.openMenu': 'Abrir menu',
  'nav.closeMenu': 'Fechar menu',
  'nav.collapse': 'Encolher menu',
  'nav.expand': 'Expandir menu',
  'nav.profile': 'Sobre mim',
  'nav.roadmap': 'Roadmap',
  'nav.generate': 'Gerar currículo',
  'nav.plans': 'Planos e créditos',
  'nav.account': 'Minha conta',
  'nav.refer': 'Indicar amigo',

  'page.profile.title': 'Sobre mim',
  'page.profile.blurb': 'O que existe no perfil. Nada fora disto pode entrar num currículo.',
  'page.roadmap.title': 'Roadmap',
  'page.roadmap.blurb': 'O que já foi aprendido e o que vem depois. Um plano não entra num currículo.',
  'page.generate.title': 'Gerar currículo',
  'page.generate.blurb': 'Cole o link da vaga. Eu abro a página, leio o anúncio e monto o PDF.',
  'page.plans.title': 'Planos e créditos',
  'page.plans.blurb': 'Um crédito por currículo. O que falhar não é cobrado.',
  'page.account.title': 'Minha conta',
  'page.account.blurb': 'Quem está usando esta instância, e como sair dela de vez.',
  'page.refer.title': 'Indicar amigo',
  'page.refer.blurb': 'Mande seu link. Cada amigo que assinar um plano rende créditos para você.',

  'common.save': 'Salvar',
  'common.saving': 'Salvando…',
  'common.saved': 'Salvo.',
  'common.discard': 'Descartar',
  'common.unsaved': 'Alterações não salvas.',
  'common.saveFailed': 'Não consegui salvar.',
  'common.edit': 'Editar',
  'common.editThing': 'Editar {thing}',
  'common.close': 'Fechar',
  'common.retry': 'Tentar de novo',
  'common.signOut': 'Sair',
  'common.loading': 'Carregando…',
  'common.optional': '(opcional)',
  'common.up': 'Subir {thing}',
  'common.down': 'Descer {thing}',
  'common.remove': 'Remover {thing}',
  'common.record': 'registro',
  'common.records': 'registros',
  'common.credit': 'crédito',
  'common.credits': 'créditos',
  'common.creditsBuyMore': '{count} créditos. Comprar mais.',
  'common.buyCredits': 'Comprar créditos',
  'common.language': 'Idioma',
  'common.notSet': 'não informado',
  'common.dismiss': 'Dispensar',
  'common.theme': 'Tema',
  'menu.open': 'Preferências e conta',
  'menu.help': 'Ajuda',
  'common.theme.light': 'Tema claro',
  'common.theme.dark': 'Tema escuro',
  'common.theme.system': 'Tema do sistema',
  'common.theme.next': 'Trocar o tema (agora: {current})',
  'common.noLatex':
    'Não há LaTeX no servidor. O conteúdo é escolhido e o .tex guardado, mas o PDF não sai.',
};

const en: Table = {
  'app.name': 'Appli',
  'nav.sections': 'Sections',
  'nav.openMenu': 'Open menu',
  'nav.closeMenu': 'Close menu',
  'nav.collapse': 'Collapse menu',
  'nav.expand': 'Expand menu',
  'nav.profile': 'About me',
  'nav.roadmap': 'Roadmap',
  'nav.generate': 'Generate',
  'nav.plans': 'Plans and credits',
  'nav.account': 'My account',
  'nav.refer': 'Invite a friend',

  'page.profile.title': 'About me',
  'page.profile.blurb': 'What the profile holds. Nothing outside it can enter a résumé.',
  'page.roadmap.title': 'Roadmap',
  'page.roadmap.blurb': 'What is learned and what comes next. A plan never enters a résumé.',
  'page.generate.title': 'Generate a résumé',
  'page.generate.blurb': 'Paste the link to the vacancy. I open the page, read the advert and build the PDF.',
  'page.plans.title': 'Plans and credits',
  'page.plans.blurb': 'One credit per résumé. Nothing is charged for a failure.',
  'page.account.title': 'My account',
  'page.account.blurb': 'Who is using this instance, and how to leave it for good.',
  'page.refer.title': 'Invite a friend',
  'page.refer.blurb': 'Send your link. Every friend who buys a plan earns you credits.',

  'common.save': 'Save',
  'common.saving': 'Saving…',
  'common.saved': 'Saved.',
  'common.discard': 'Discard',
  'common.unsaved': 'Unsaved changes.',
  'common.saveFailed': 'I could not save that.',
  'common.edit': 'Edit',
  'common.editThing': 'Edit {thing}',
  'common.close': 'Close',
  'common.retry': 'Try again',
  'common.signOut': 'Sign out',
  'common.loading': 'Loading…',
  'common.optional': '(optional)',
  'common.up': 'Move {thing} up',
  'common.down': 'Move {thing} down',
  'common.remove': 'Remove {thing}',
  'common.record': 'record',
  'common.records': 'records',
  'common.credit': 'credit',
  'common.credits': 'credits',
  'common.creditsBuyMore': '{count} credits. Buy more.',
  'common.buyCredits': 'Buy credits',
  'common.language': 'Language',
  'common.notSet': 'not set',
  'common.dismiss': 'Dismiss',
  'common.theme': 'Theme',
  'menu.open': 'Preferences and account',
  'menu.help': 'Help',
  'common.theme.light': 'Light theme',
  'common.theme.dark': 'Dark theme',
  'common.theme.system': 'System theme',
  'common.theme.next': 'Change the theme (now: {current})',
  'common.noLatex':
    'There is no LaTeX on the server. The content is chosen and the .tex kept, but no PDF comes out.',
};

const es: Table = {
  'app.name': 'Appli',
  'nav.sections': 'Secciones',
  'nav.openMenu': 'Abrir menú',
  'nav.closeMenu': 'Cerrar menú',
  'nav.collapse': 'Encoger menú',
  'nav.expand': 'Expandir menú',
  'nav.profile': 'Sobre mí',
  'nav.roadmap': 'Roadmap',
  'nav.generate': 'Generar currículum',
  'nav.plans': 'Planes y créditos',
  'nav.account': 'Mi cuenta',
  'nav.refer': 'Invitar a un amigo',

  'page.profile.title': 'Sobre mí',
  'page.profile.blurb': 'Lo que hay en el perfil. Nada fuera de esto puede entrar en un currículum.',
  'page.roadmap.title': 'Roadmap',
  'page.roadmap.blurb': 'Lo aprendido y lo que viene después. Un plan no entra en un currículum.',
  'page.generate.title': 'Generar currículum',
  'page.generate.blurb': 'Pega el enlace de la vacante. Abro la página, leo el anuncio y armo el PDF.',
  'page.plans.title': 'Planes y créditos',
  'page.plans.blurb': 'Un crédito por currículum. Lo que falla no se cobra.',
  'page.account.title': 'Mi cuenta',
  'page.account.blurb': 'Quién usa esta instancia, y cómo salir de ella para siempre.',
  'page.refer.title': 'Invitar a un amigo',
  'page.refer.blurb': 'Manda tu enlace. Cada amigo que compre un plan te da créditos.',

  'common.save': 'Guardar',
  'common.saving': 'Guardando…',
  'common.saved': 'Guardado.',
  'common.discard': 'Descartar',
  'common.unsaved': 'Cambios sin guardar.',
  'common.saveFailed': 'No pude guardar.',
  'common.edit': 'Editar',
  'common.editThing': 'Editar {thing}',
  'common.close': 'Cerrar',
  'common.retry': 'Intentar de nuevo',
  'common.signOut': 'Salir',
  'common.loading': 'Cargando…',
  'common.optional': '(opcional)',
  'common.up': 'Subir {thing}',
  'common.down': 'Bajar {thing}',
  'common.remove': 'Quitar {thing}',
  'common.record': 'registro',
  'common.records': 'registros',
  'common.credit': 'crédito',
  'common.credits': 'créditos',
  'common.creditsBuyMore': '{count} créditos. Comprar más.',
  'common.buyCredits': 'Comprar créditos',
  'common.language': 'Idioma',
  'common.notSet': 'no indicado',
  'common.dismiss': 'Descartar',
  'common.theme': 'Tema',
  'menu.open': 'Preferencias y cuenta',
  'menu.help': 'Ayuda',
  'common.theme.light': 'Tema claro',
  'common.theme.dark': 'Tema oscuro',
  'common.theme.system': 'Tema del sistema',
  'common.theme.next': 'Cambiar el tema (ahora: {current})',
  'common.noLatex':
    'No hay LaTeX en el servidor. El contenido se elige y el .tex se guarda, pero el PDF no sale.',
};

export const TABLES: Record<Locale, Table> = { pt, en, es };

/** Adds a group of keys to all three tables. Called by `strings.ts`. */
export function extend(entries: { pt: Table; en: Table; es: Table }): void {
  Object.assign(pt, entries.pt);
  Object.assign(en, entries.en);
  Object.assign(es, entries.es);
}

