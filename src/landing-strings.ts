/**
 * The words on the front page and in the résumé grader.
 *
 * A file of their own rather than another two hundred lines in `strings.ts`,
 * and the split is the same one that put `strings.ts` beside `i18n.tsx`: these
 * change for a different reason than the rest. Everything in `strings.ts` is
 * read by somebody who already signed up, and changes when a feature does.
 * Everything here is read by somebody deciding whether to, and changes when the
 * pitch does — which is far more often, and by different people.
 *
 * Portuguese first, as everywhere: it is the language these were written in,
 * the one the other two are checked against, and the fallback for a missing
 * key.
 */
import { extend } from './dictionary';

extend({
  pt: {
    // --- The bar and the two doors ----------------------------------------
    'landing.nav': 'Seções da página',
    'landing.nav.how': 'Como funciona',
    'landing.nav.grader': 'Avaliar meu currículo',
    'landing.nav.plans': 'Preços',
    'landing.signIn': 'Entrar',
    'landing.register': 'Criar conta',

    // --- 1. What this is ---------------------------------------------------
    'landing.eyebrow': 'Um currículo por vaga, não um currículo para todas',
    'landing.title': 'O currículo certo para a vaga que você quer',
    'landing.lead':
      'Você cadastra sua trajetória uma vez. A cada vaga, cole o anúncio e receba um '
      + 'currículo escrito para ela, com o que importa em cima e o resto fora.',
    'landing.cta.start': 'Começar agora',
    'landing.cta.grade': 'Avaliar meu currículo atual',
    'landing.art.match': '9/10 para a vaga',

    // --- 2. How it works ---------------------------------------------------
    'landing.how.title': 'Três passos, e o segundo é o único que você repete',
    'landing.how.sub':
      'O trabalho de reescrever o currículo para cada vaga é justamente o que faz '
      + 'todo mundo mandar o mesmo para todas.',
    'landing.how.profile': 'Conte sua história uma vez',
    'landing.how.profile.detail':
      'Experiências, formação, projetos e habilidades. É a única digitação longa '
      + 'que existe aqui, e ela não se repete.',
    'landing.how.posting': 'Cole o anúncio da vaga',
    'landing.how.posting.detail':
      'Ou só o link. A página é aberta e lida aqui, e o que for lido é conferido '
      + 'antes de virar currículo.',
    'landing.how.resume': 'Receba o PDF pronto',
    'landing.how.resume.detail':
      'Escolhido, ordenado e escrito para aquela vaga, em português, inglês ou '
      + 'espanhol, com o motivo de cada escolha ao lado.',

    // --- 3. The grader -----------------------------------------------------
    'landing.grader.title': 'Antes de criar conta: quanto vale o currículo que você usa hoje?',
    'landing.grader.sub':
      'Solte o PDF e receba uma nota com o que está faltando. Sem cadastro, sem '
      + 'inteligência artificial e sem enviar o arquivo para lugar nenhum.',

    // --- The screening machine ----------------------------------------------
    'landing.nav.ats': 'ATS',
    'landing.ats.badge': 'Feito para passar na triagem automática (ATS)',
    'landing.ats.eyebrow': 'Quem lê primeiro não é gente',
    'landing.ats.title': 'Passa no ATS porque foi feito para isso',
    'landing.ats.sub':
      'Antes de qualquer pessoa, quem lê o seu currículo é um programa. Ele não '
      + 'enxerga design, enxerga texto. Coluna dupla, ícone e foto chegam do outro '
      + 'lado embaralhados, ou não chegam.',
    'landing.ats.text': 'Texto de verdade, não imagem. ',
    'landing.ats.text.detail': 'Se dá para copiar do PDF, dá para indexar.',
    'landing.ats.headings': 'Títulos que o robô conhece. ',
    'landing.ats.headings.detail':
      '"Experiência", "Formação", "Habilidades". É o que a triagem procura.',
    'landing.ats.plain': 'Uma coluna, sem tabela e sem foto. ',
    'landing.ats.plain.detail': 'É o que embaralha a leitura. Nada disso entra.',
    'landing.ats.keywords': 'As palavras do anúncio, quando são suas. ',
    'landing.ats.keywords.detail':
      'O currículo nasce daquele anúncio, então os termos aparecem. Só os que o seu '
      + 'perfil sustenta.',
    'landing.ats.reads': 'O que o ATS lê',
    'landing.ats.cannot': 'O que ele perde',

    // --- 4. Why -------------------------------------------------------------
    'landing.why.title': 'Por que este e não um gerador qualquer',
    'landing.why.sub': 'Quatro decisões que você percebe no primeiro currículo.',
    'landing.why.truth': 'Não inventa nada',
    'landing.why.truth.detail':
      'O modelo escolhe o que entra do que você escreveu, e nunca acrescenta. Cada '
      + 'currículo é conferido contra o seu perfil antes de sair, e o que não bater '
      + 'aparece marcado para você.',
    'landing.why.fit': 'Mede o quanto você serve',
    'landing.why.fit.detail':
      'Uma nota de 0 a 10 para a vaga, o que pesa a seu favor e a lista do que ela '
      + 'pede e você ainda não tem, com o motivo de valer a pena aprender.',
    'landing.why.speed': 'Leva um minuto',
    'landing.why.speed.detail':
      'Colar o anúncio, escolher o modelo, gerar. O PDF sai pronto para enviar, '
      + 'sem abrir editor nenhum.',
    'landing.why.languages': 'Três idiomas, o mesmo currículo',
    'landing.why.languages.detail':
      'Português, inglês e espanhol. A mesma trajetória, escrita de novo em cada '
      + 'um, e não traduzida palavra por palavra.',

    // --- Abroad -------------------------------------------------------------
    'landing.nav.abroad': 'Vagas lá fora',
    'landing.abroad.title': 'Lá fora essas vagas pagam em dólar e contratam remoto',
    'landing.abroad.sub':
      'Empresas dos Estados Unidos e da Europa contratam gente daqui todo dia. A '
      + 'diferença entre ficar de fora e ser chamado quase nunca é a sua experiência: '
      + 'é o currículo que você mandou.',
    'landing.abroad.backend': 'Backend Engineer',
    'landing.abroad.data': 'Data Engineer',
    'landing.abroad.design': 'Product Designer',
    'landing.abroad.success': 'Customer Success Manager',
    'landing.abroad.where.us': 'Estados Unidos, remoto',
    'landing.abroad.where.eu': 'Europa, remoto',
    'landing.abroad.where.remote': 'Remoto, qualquer lugar',
    'landing.abroad.range': '{from} a {to}',
    'landing.abroad.per.year': 'por ano',
    'landing.abroad.trigger':
      'Para vagas como essas, você só precisa ter o currículo certo.',
    'landing.abroad.note':
      'Faixas típicas anunciadas para vagas remotas nessas funções, para dar ideia '
      + 'de ordem de grandeza. Não são vagas abertas aqui: o Appli escreve o '
      + 'currículo, você escolhe onde manda.',

    // --- Voices -------------------------------------------------------------
    'landing.voices.title': 'O que muda quando o currículo é feito para a vaga',
    'landing.voices.sub':
      'Exemplos ilustrativos, escritos por nós para mostrar o tipo de diferença que '
      + 'isso faz. Não são depoimentos de clientes reais.',
    'landing.voices.keywords':
      'Mandei o mesmo currículo para trinta vagas e não me chamaram. Refiz um para '
      + 'cada uma, com as palavras que o anúncio usava, e na segunda semana já tinha '
      + 'duas entrevistas marcadas.',
    'landing.voices.keywords.who': 'Camila',
    'landing.voices.keywords.role': 'Analista de dados',
    'landing.voices.perjob':
      'Nunca tinha pensado nisso: a mesma experiência conta uma história diferente '
      + 'dependendo da vaga. Passei a destacar o que cada uma pedia e parei de ser '
      + 'filtrado logo na primeira etapa.',
    'landing.voices.perjob.who': 'Rafael',
    'landing.voices.perjob.role': 'Desenvolvedor back-end',
    'landing.voices.abroad':
      'Aplicava para fora e nunca recebia resposta. O problema não era a experiência, '
      + 'era o currículo em duas colunas que o sistema de triagem não lia.',
    'landing.voices.abroad.who': 'Juliana',
    'landing.voices.abroad.role': 'Product designer',

    // --- 5. Plans -----------------------------------------------------------
    'landing.plans.title': 'Você compra créditos, não uma assinatura',
    'landing.plans.sub':
      'Nada a cancelar depois: cada plano é uma compra só, e o anual é a mesma '
      + 'compra parcelada em doze. Não há cobrança para manter a conta aberta, e '
      + 'créditos não expiram.',
    'landing.plans.choose': 'Começar com este',

    // --- 6. Questions -------------------------------------------------------
    'landing.faq.title': 'Perguntas que aparecem antes de pagar',
    'landing.faq.everything': 'A IA faz todo o meu currículo?',
    'landing.faq.everything.answer':
      'Faz. A partir do seu perfil e do anúncio, ela escolhe o que entra, escreve, '
      + 'ordena e devolve o PDF pronto para enviar. Você não abre editor nenhum.',
    'landing.faq.once': 'Preciso cadastrar meu currículo mais de uma vez?',
    'landing.faq.once.answer':
      'Não. Você conta a sua trajetória uma vez e ela vale para todas as vagas. '
      + 'Depois é só colar o anúncio e gerar.',
    'landing.faq.edit': 'Consigo editar meu currículo?',
    'landing.faq.edit.answer':
      'Sim. Seu perfil fica salvo e você muda o que quiser quando quiser, e a '
      + 'mudança já vale para o próximo currículo. Se quiser outro resultado para a '
      + 'mesma vaga, é só gerar de novo escolhendo outro modelo.',
    'landing.faq.invent': 'A IA pode inventar experiência que eu não tenho?',
    'landing.faq.invent.answer':
      'Não, e isso é conferido em vez de prometido. O modelo recebe o seu perfil e '
      + 'escolhe o que entra; o texto que sai é comparado com o que você escreveu, e '
      + 'qualquer coisa sem origem no perfil aparece marcada acima do currículo.',
    'landing.faq.ats': 'O PDF passa nos sistemas de triagem?',
    'landing.faq.ats.answer':
      'Sim. O PDF é gerado a partir de um modelo LaTeX com texto de verdade, sem '
      + 'imagens, tabelas ou colunas, que é o que costuma quebrar a leitura '
      + 'automática. Dá para copiar o texto direto do arquivo.',
    'landing.faq.refund': 'E se o currículo sair errado?',
    'landing.faq.refund.answer':
      'Se a geração falhar, o crédito volta para a sua conta automaticamente. Você '
      + 'não precisa pedir. E gerar de novo com o mesmo anúncio custa um crédito, '
      + 'então dá para tentar outro modelo sem começar do zero.',

    // --- The last ask -------------------------------------------------------
    'landing.final.maths':
      'Mais vagas, mais entrevistas. Mais entrevistas, mais chances de ser '
      + 'contratado. Quem aplica com o currículo certo chega primeiro.',
    'landing.final.title': 'A próxima vaga merece um currículo escrito para ela',

    // --- Footer -------------------------------------------------------------
    'landing.footer.tagline': 'Um currículo por vaga, escrito para ela.',
    'landing.footer.nav': 'Seções da página',
    'landing.footer.legal': 'Appli · Feito para quem está procurando.',

    // --- The grader ---------------------------------------------------------
    'grade.reading': 'Lendo o seu currículo…',
    'grade.reading.note': 'Abrindo o PDF e contando o que está lá. Leva um instante.',
    'grade.invite':
      'Ou pule a avaliação: cadastre sua trajetória e gere um currículo escrito para '
      + 'a vaga que você quer.',
    'grade.choose': 'Escolher PDF',
    'grade.again': 'Avaliar outro',
    'grade.drop': 'ou arraste o arquivo até aqui',
    'grade.private': 'O arquivo é lido no seu navegador e não sai dele.',
    'grade.failed.type': 'Só consigo ler PDF. Exporte o seu currículo como PDF e tente de novo.',
    'grade.failed.size': 'Esse arquivo é grande demais para ser um currículo. O limite é 10 MB.',
    'grade.failed.scanned':
      'Esse PDF é uma imagem da página, e não texto. Provavelmente veio de um '
      + 'escâner ou de uma foto. Exporte direto do editor e eu consigo ler.',
    'grade.failed.locked':
      'Esse PDF está protegido por senha. Remova a proteção e tente de novo.',
    'grade.failed.broken':
      'Não consegui ler esse PDF. Exporte-o de novo pelo editor, ou tente por outro '
      + 'navegador se o seu for antigo.',
    'grade.band.strong': 'Bom currículo',
    'grade.band.fair': 'Dá para melhorar',
    'grade.band.weak': 'Precisa de trabalho',
    'grade.counted': '{words} palavras · {pages} página(s)',
    'grade.next':
      'Isto olha a forma. O que nenhuma regra vê é se o conteúdo responde à vaga. '
      + 'Melhore seu currículo agora: cadastre sua trajetória uma vez e receba um '
      + 'escrito para a vaga que você quer.',
    'grade.next.action': 'Melhorar meu currículo',

    'grade.check.length': 'Tamanho',
    'grade.check.length.good': '{words} palavras. É o tamanho que se lê inteiro.',
    'grade.check.length.warn':
      '{words} palavras. Fora da faixa que costuma funcionar (350 a 900): curto '
      + 'demais parece vazio, longo demais não é lido até o fim.',
    'grade.check.length.bad':
      'Só {words} palavras. Está curto demais para contar uma trajetória.',
    'grade.check.pages': 'Páginas',
    'grade.check.pages.good': '{pages} página(s). É o que se espera.',
    'grade.check.pages.warn': '{pages} páginas. A terceira raramente é lida.',
    'grade.check.pages.bad': '{pages} páginas. Isto é um histórico, não um currículo.',
    'grade.check.contact': 'Como te encontrar',
    'grade.check.contact.good': 'E-mail e telefone estão lá.',
    'grade.check.contact.warn': 'Falta um dos dois: e-mail ou telefone.',
    'grade.check.contact.bad':
      'Não achei e-mail nem telefone. Sem isso, quem gostou não tem como responder.',
    'grade.check.links': 'Links',
    'grade.check.links.good': 'Tem LinkedIn, GitHub ou site.',
    'grade.check.links.warn':
      'Nenhum link. Um LinkedIn ou um GitHub é onde quem se interessou vai olhar depois.',
    'grade.check.sections': 'Seções',
    'grade.check.sections.good': 'Encontrei {found} seções nomeadas.',
    'grade.check.sections.warn':
      'Só {found} seção nomeada. Títulos como "Experiência", "Formação" e '
      + '"Habilidades" são o que faz alguém achar o que procura em dez segundos.',
    'grade.check.sections.bad':
      'Nenhuma seção nomeada. O currículo está como um texto corrido.',
    'grade.check.dates': 'Datas',
    'grade.check.dates.good': 'As datas estão lá ({found} encontradas).',
    'grade.check.dates.bad':
      'Quase não há datas. Sem elas não dá para saber há quanto tempo você faz o que faz.',
    'grade.check.numbers': 'Resultados com número',
    'grade.check.numbers.good': '{percent}% das linhas trazem um número. É o que separa feito de atribuído.',
    'grade.check.numbers.warn':
      'Só {percent}% das linhas trazem um número. "Reduzi em 40%" vale muito mais que "reduzi".',
    'grade.check.numbers.bad':
      'Quase nenhuma linha tem número. O currículo diz o que era o cargo, não o que você fez nele.',
    'grade.check.verbs': 'Verbos de ação',
    'grade.check.verbs.good': '{percent}% das linhas começam com um verbo de ação.',
    'grade.check.verbs.warn':
      'Só {percent}% das linhas começam com um verbo. Comece por "Desenvolvi", "Reduzi", "Liderei".',
    'grade.check.verbs.bad':
      'Quase nenhuma linha começa com um verbo de ação. É o que faz a leitura andar.',
    'grade.check.repetition': 'Variedade',
    'grade.check.repetition.good': 'Os verbos variam.',
    'grade.check.repetition.warn':
      '"{word}" abre {times} linhas. Repetido, o currículo lê como um formulário preenchido.',
    'grade.check.weak': 'Frases de encher',
    'grade.check.weak.good': 'Nenhuma frase feita.',
    'grade.check.weak.warn': 'Achei {found}: {examples}. Troque pelo que você fez.',
    'grade.check.weak.bad':
      'Achei {found} frases feitas ({examples}). Cada uma ocupa uma linha sem dizer nada.',
    'grade.check.pronouns': 'Primeira pessoa',
    'grade.check.pronouns.good': 'Sem "eu" e "meu", como se espera.',
    'grade.check.pronouns.warn':
      '{found} usos de "eu"/"meu". Currículo se escreve sem eles: o assunto já é você.',
    'grade.check.bullets': 'Tamanho das linhas',
    'grade.check.bullets.good': '{count} linhas, {average} palavras em média.',
    'grade.check.bullets.warn':
      '{average} palavras por linha em média. Entre 8 e 25 é o que se lê sem esforço.',
  },

  en: {
    'landing.nav': 'Sections of this page',
    'landing.nav.how': 'How it works',
    'landing.nav.grader': 'Score my résumé',
    'landing.nav.plans': 'Pricing',
    'landing.signIn': 'Sign in',
    'landing.register': 'Create account',

    'landing.eyebrow': 'One résumé per job, not one résumé for all of them',
    'landing.title': 'The right résumé for the job you actually want',
    'landing.lead':
      'Write down your history once. For each job, paste the posting and get a résumé '
      + 'written for it: what matters at the top and the rest left out.',
    'landing.cta.start': 'Get started',
    'landing.cta.grade': 'Score my current résumé',
    'landing.art.match': '9/10 for this job',

    'landing.how.title': 'Three steps, and only the second one repeats',
    'landing.how.sub':
      'Rewriting a résumé for every job is exactly the work that makes everybody send '
      + 'the same one to all of them.',
    'landing.how.profile': 'Tell your story once',
    'landing.how.profile.detail':
      'Experience, education, projects and skills. It is the only long typing here, '
      + 'and it does not happen twice.',
    'landing.how.posting': 'Paste the job posting',
    'landing.how.posting.detail':
      'Or just the link. The page is opened and read here, and what comes back is '
      + 'checked before it becomes a résumé.',
    'landing.how.resume': 'Get the PDF',
    'landing.how.resume.detail':
      'Chosen, ordered and written for that posting, in Portuguese, English or '
      + 'Spanish, with the reason for each choice beside it.',

    'landing.grader.title': 'Before signing up: how good is the résumé you use today?',
    'landing.grader.sub':
      'Drop the PDF and get a score with what is missing. No account, no AI, and the '
      + 'file goes nowhere.',

    'landing.nav.ats': 'ATS',
    'landing.ats.badge': 'Built to get through automated screening (ATS)',
    'landing.ats.eyebrow': 'The first reader is not a person',
    'landing.ats.title': 'It gets through the ATS because it was built to',
    'landing.ats.sub':
      'Before anybody reads your résumé, a screening program does. It does not see '
      + 'design, it sees text. Two columns, icons and a photograph arrive on the '
      + 'other side scrambled, or never arrive.',
    'landing.ats.text': 'Real text, not a picture. ',
    'landing.ats.text.detail': 'If it can be copied out of the PDF, it can be indexed.',
    'landing.ats.headings': 'Headings the machine knows. ',
    'landing.ats.headings.detail':
      '"Experience", "Education", "Skills". That is what screening looks for.',
    'landing.ats.plain': 'One column, no tables, no photograph. ',
    'landing.ats.plain.detail':
      'That is what scrambles the reading order. None of it goes in.',
    'landing.ats.keywords': 'The posting\u2019s own words, where they are yours. ',
    'landing.ats.keywords.detail':
      'The résumé is written from that advert, so its terms are there. Only the ones '
      + 'your profile supports.',
    'landing.ats.reads': 'What the ATS reads',
    'landing.ats.cannot': 'What it loses',

    'landing.why.title': 'Why this one and not any generator',
    'landing.why.sub': 'Four decisions you notice on the first résumé.',
    'landing.why.truth': 'It invents nothing',
    'landing.why.truth.detail':
      'The model picks what goes in from what you wrote, and it never adds. Every résumé '
      + 'is checked against your profile before it is handed over, and anything that '
      + 'does not match is flagged for you.',
    'landing.why.fit': 'It says how well you fit',
    'landing.why.fit.detail':
      'A score out of ten for the posting, what counts in your favour, and the list of '
      + 'what it asks for that you do not have yet, with why each one is worth learning.',
    'landing.why.speed': 'It takes a minute',
    'landing.why.speed.detail':
      'Paste, pick a layout, generate. The PDF comes out ready to send, without '
      + 'opening an editor.',
    'landing.why.languages': 'Three languages, one history',
    'landing.why.languages.detail':
      'Portuguese, English and Spanish. The same career, written again in each, and not '
      + 'translated word by word.',

    'landing.nav.abroad': 'Roles abroad',
    'landing.abroad.title': 'Abroad these roles pay in dollars and hire remotely',
    'landing.abroad.sub':
      'Companies in the United States and Europe hire from here every day. What '
      + 'separates being passed over from being called is almost never your '
      + 'experience: it is the résumé you sent.',
    'landing.abroad.backend': 'Backend Engineer',
    'landing.abroad.data': 'Data Engineer',
    'landing.abroad.design': 'Product Designer',
    'landing.abroad.success': 'Customer Success Manager',
    'landing.abroad.where.us': 'United States, remote',
    'landing.abroad.where.eu': 'Europe, remote',
    'landing.abroad.where.remote': 'Remote, anywhere',
    'landing.abroad.range': '{from} to {to}',
    'landing.abroad.per.year': 'per year',
    'landing.abroad.trigger': 'For roles like these, you only need the right résumé.',
    'landing.abroad.note':
      'Typical advertised bands for remote roles of this kind, to give a sense of '
      + 'scale. They are not open positions here: Appli writes the résumé, you '
      + 'choose where to send it.',

    'landing.voices.title': 'What changes when the résumé is written for the job',
    'landing.voices.sub':
      'Illustrative examples, written by us to show the kind of difference it makes. '
      + 'They are not testimonials from real customers.',
    'landing.voices.keywords':
      'I sent the same résumé to thirty jobs and heard nothing. I redid one for each, '
      + 'using the words the posting used, and by the second week I had two interviews '
      + 'booked.',
    'landing.voices.keywords.who': 'Camila',
    'landing.voices.keywords.role': 'Data analyst',
    'landing.voices.perjob':
      'It had never occurred to me: the same experience tells a different story '
      + 'depending on the job. I started leading with what each one asked for and '
      + 'stopped being filtered out at the first step.',
    'landing.voices.perjob.who': 'Rafael',
    'landing.voices.perjob.role': 'Back-end developer',
    'landing.voices.abroad':
      'I applied abroad for months and never heard back. The problem was not the '
      + 'experience, it was a two column résumé the screening system could not read.',
    'landing.voices.abroad.who': 'Juliana',
    'landing.voices.abroad.role': 'Product designer',

    'landing.plans.title': 'You buy credits, not a subscription',
    'landing.plans.sub':
      'Nothing to cancel afterwards: every plan is a single purchase, and the '
      + 'annual one is that same purchase split across twelve card instalments. '
      + 'Nothing is charged to keep the account open, and credits do not expire.',
    'landing.plans.choose': 'Start with this',

    'landing.faq.title': 'The questions that come up before paying',
    'landing.faq.everything': 'Does the AI write my whole résumé?',
    'landing.faq.everything.answer':
      'It does. From your profile and the posting it picks what goes in, writes it, '
      + 'orders it and hands back a PDF ready to send. You never open an editor.',
    'landing.faq.once': 'Do I have to enter my résumé more than once?',
    'landing.faq.once.answer':
      'No. You tell your history once and it serves every job. After that you paste '
      + 'the posting and generate.',
    'landing.faq.edit': 'Can I edit my résumé?',
    'landing.faq.edit.answer':
      'Yes. Your profile is saved and you can change anything at any time, and the '
      + 'change applies to the next résumé. For a different take on the same posting, '
      + 'generate again with another layout.',
    'landing.faq.invent': 'Can the AI invent experience I do not have?',
    'landing.faq.invent.answer':
      'No, and that is checked rather than promised. The model is given your profile '
      + 'and chooses what goes in; the text that comes out is compared against what you '
      + 'wrote, and anything with no source in the profile is flagged above the résumé.',
    'landing.faq.ats': 'Does the PDF get through screening systems?',
    'landing.faq.ats.answer':
      'Yes. The PDF comes out of a LaTeX template as real text, with no images, tables '
      + 'or columns, which is what usually breaks automatic reading. You can copy the '
      + 'text straight out of the file.',
    'landing.faq.refund': 'What if the résumé comes out wrong?',
    'landing.faq.refund.answer':
      'If the generation fails the credit returns to your account on its own. You do '
      + 'not have to ask. And generating again from the same posting costs one credit, '
      + 'so trying another layout does not mean starting over.',

    'landing.final.maths':
      'More applications, more interviews. More interviews, more chances of being '
      + 'hired. The one applying with the right résumé gets there first.',
    'landing.final.title': 'The next job deserves a résumé written for it',

    'landing.footer.tagline': 'One résumé per job, written for it.',
    'landing.footer.nav': 'Sections of this page',
    'landing.footer.legal': 'Appli · Made for whoever is looking.',

    'grade.reading': 'Reading your résumé…',
    'grade.reading.note': 'Opening the PDF and counting what is in it. It takes a moment.',
    'grade.invite':
      'Or skip the score: write your history down and generate a résumé written for '
      + 'the job you actually want.',
    'grade.choose': 'Choose a PDF',
    'grade.again': 'Score another',
    'grade.drop': 'or drag the file here',
    'grade.private': 'The file is read in your browser and never leaves it.',
    'grade.failed.type': 'I can only read PDF. Export your résumé as a PDF and try again.',
    'grade.failed.size': 'That file is too big to be a résumé. The limit is 10 MB.',
    'grade.failed.scanned':
      'That PDF is a picture of a page rather than text. Probably from a scanner or a '
      + 'photo. Export it straight from the editor and I can read it.',
    'grade.failed.locked': 'That PDF is password protected. Remove the password and try again.',
    'grade.failed.broken':
      'I could not read that PDF. Export it again from your editor, or try another '
      + 'browser if yours is an old one.',
    'grade.band.strong': 'Strong résumé',
    'grade.band.fair': 'Room to improve',
    'grade.band.weak': 'Needs work',
    'grade.counted': '{words} words · {pages} page(s)',
    'grade.next':
      'This looks at the shape of it. What no rule can see is whether the content '
      + 'answers the job. Improve your résumé now: write your history down once and '
      + 'get one written for the job you want.',
    'grade.next.action': 'Improve my résumé',

    'grade.check.length': 'Length',
    'grade.check.length.good': '{words} words. That is a length people read to the end.',
    'grade.check.length.warn':
      '{words} words. Outside the range that tends to work (350 to 900): too short '
      + 'reads as empty, too long is not finished.',
    'grade.check.length.bad': 'Only {words} words. That is too short to tell a career.',
    'grade.check.pages': 'Pages',
    'grade.check.pages.good': '{pages} page(s). That is what is expected.',
    'grade.check.pages.warn': '{pages} pages. The third one is rarely read.',
    'grade.check.pages.bad': '{pages} pages. That is a record, not a résumé.',
    'grade.check.contact': 'How to reach you',
    'grade.check.contact.good': 'Email and phone are both there.',
    'grade.check.contact.warn': 'One of the two is missing: email or phone.',
    'grade.check.contact.bad':
      'I found no email and no phone. Whoever liked it has no way to reply.',
    'grade.check.links': 'Links',
    'grade.check.links.good': 'There is a LinkedIn, GitHub or site.',
    'grade.check.links.warn':
      'No links. A LinkedIn or a GitHub is where somebody interested looks next.',
    'grade.check.sections': 'Sections',
    'grade.check.sections.good': 'I found {found} named sections.',
    'grade.check.sections.warn':
      'Only {found} named section. Headings like "Experience", "Education" and "Skills" '
      + 'are what let somebody find what they are looking for in ten seconds.',
    'grade.check.sections.bad': 'No named sections. The résumé reads as one block of text.',
    'grade.check.dates': 'Dates',
    'grade.check.dates.good': 'The dates are there ({found} found).',
    'grade.check.dates.bad':
      'Almost no dates. Without them there is no way to tell how long you have been doing this.',
    'grade.check.numbers': 'Results with a number',
    'grade.check.numbers.good':
      '{percent}% of the lines carry a number. That is what separates done from assigned.',
    'grade.check.numbers.warn':
      'Only {percent}% of the lines carry a number. "Cut it by 40%" is worth far more than "cut it".',
    'grade.check.numbers.bad':
      'Almost no line has a number in it. The résumé says what the job was, not what you did in it.',
    'grade.check.verbs': 'Action verbs',
    'grade.check.verbs.good': '{percent}% of the lines open with an action verb.',
    'grade.check.verbs.warn':
      'Only {percent}% of the lines open with a verb. Start with "Built", "Reduced", "Led".',
    'grade.check.verbs.bad':
      'Almost no line opens with an action verb. It is what keeps the reading moving.',
    'grade.check.repetition': 'Variety',
    'grade.check.repetition.good': 'The verbs vary.',
    'grade.check.repetition.warn':
      '"{word}" opens {times} lines. Repeated, the résumé reads as a filled-in form.',
    'grade.check.weak': 'Filler phrases',
    'grade.check.weak.good': 'No stock phrases.',
    'grade.check.weak.warn': 'I found {found}: {examples}. Replace them with what you did.',
    'grade.check.weak.bad':
      'I found {found} stock phrases ({examples}). Each one takes a line and says nothing.',
    'grade.check.pronouns': 'First person',
    'grade.check.pronouns.good': 'No "I" or "my", as expected.',
    'grade.check.pronouns.warn':
      '{found} uses of "I"/"my". A résumé is written without them: it is already about you.',
    'grade.check.bullets': 'Line length',
    'grade.check.bullets.good': '{count} lines, {average} words on average.',
    'grade.check.bullets.warn':
      '{average} words per line on average. Between 8 and 25 is what reads without effort.',
  },

  es: {
    'landing.nav': 'Secciones de la página',
    'landing.nav.how': 'Cómo funciona',
    'landing.nav.grader': 'Evaluar mi currículum',
    'landing.nav.plans': 'Precios',
    'landing.signIn': 'Entrar',
    'landing.register': 'Crear cuenta',

    'landing.eyebrow': 'Un currículum por vacante, no uno para todas',
    'landing.title': 'El currículum correcto para la vacante que quieres',
    'landing.lead':
      'Escribes tu trayectoria una vez. En cada vacante, pega el anuncio y recibe un '
      + 'currículum escrito para ella: lo que importa arriba y el resto fuera.',
    'landing.cta.start': 'Empezar ahora',
    'landing.cta.grade': 'Evaluar mi currículum actual',
    'landing.art.match': '9/10 para la vacante',

    'landing.how.title': 'Tres pasos, y solo el segundo se repite',
    'landing.how.sub':
      'Reescribir el currículum para cada vacante es justo el trabajo que hace que '
      + 'todo el mundo mande el mismo a todas.',
    'landing.how.profile': 'Cuenta tu historia una vez',
    'landing.how.profile.detail':
      'Experiencia, formación, proyectos y habilidades. Es lo único largo que se '
      + 'escribe aquí, y no se repite.',
    'landing.how.posting': 'Pega el anuncio',
    'landing.how.posting.detail':
      'O solo el enlace. La página se abre y se lee aquí, y lo que llega se '
      + 'comprueba antes de convertirse en currículum.',
    'landing.how.resume': 'Recibe el PDF',
    'landing.how.resume.detail':
      'Elegido, ordenado y escrito para esa vacante, en portugués, inglés o '
      + 'español, con el motivo de cada elección al lado.',

    'landing.grader.title': 'Antes de crear cuenta: ¿cuánto vale el currículum que usas hoy?',
    'landing.grader.sub':
      'Suelta el PDF y recibe una nota con lo que falta. Sin registro, sin '
      + 'inteligencia artificial y sin enviar el archivo a ningún sitio.',

    'landing.nav.ats': 'ATS',
    'landing.ats.badge': 'Hecho para pasar el filtro automático (ATS)',
    'landing.ats.eyebrow': 'Quien lee primero no es una persona',
    'landing.ats.title': 'Pasa el ATS porque se hizo para eso',
    'landing.ats.sub':
      'Antes que cualquier persona, a tu currículum lo lee un programa. No ve '
      + 'diseño, ve texto. Dos columnas, iconos y foto llegan al otro lado '
      + 'desordenados, o no llegan.',
    'landing.ats.text': 'Texto de verdad, no imagen. ',
    'landing.ats.text.detail': 'Si se puede copiar del PDF, se puede indexar.',
    'landing.ats.headings': 'Encabezados que la máquina conoce. ',
    'landing.ats.headings.detail':
      '"Experiencia", "Formación", "Habilidades". Es lo que busca el filtro.',
    'landing.ats.plain': 'Una columna, sin tablas y sin foto. ',
    'landing.ats.plain.detail': 'Es lo que desordena la lectura. Nada de eso entra.',
    'landing.ats.keywords': 'Las palabras del anuncio, cuando son tuyas. ',
    'landing.ats.keywords.detail':
      'El currículum se escribe a partir de ese anuncio, así que sus términos '
      + 'aparecen. Solo los que tu perfil sostiene.',
    'landing.ats.reads': 'Lo que lee el ATS',
    'landing.ats.cannot': 'Lo que pierde',

    'landing.why.title': 'Por qué este y no cualquier generador',
    'landing.why.sub': 'Cuatro decisiones que se notan en el primer currículum.',
    'landing.why.truth': 'No inventa nada',
    'landing.why.truth.detail':
      'El modelo elige lo que entra de lo que tú escribiste, y nunca añade. Cada '
      + 'currículum se comprueba contra tu perfil antes de salir, y lo que no cuadre '
      + 'aparece señalado.',
    'landing.why.fit': 'Mide cuánto encajas',
    'landing.why.fit.detail':
      'Una nota de 0 a 10 para la vacante, lo que juega a tu favor y la lista de lo '
      + 'que pide y aún no tienes, con el motivo de que valga la pena aprenderlo.',
    'landing.why.speed': 'Tarda un minuto',
    'landing.why.speed.detail':
      'Pegar, elegir el modelo, generar. El PDF sale listo para enviar, sin abrir '
      + 'ningún editor.',
    'landing.why.languages': 'Tres idiomas, la misma trayectoria',
    'landing.why.languages.detail':
      'Portugués, inglés y español. La misma carrera, escrita de nuevo en cada uno '
      + 'y no traducida palabra por palabra.',

    'landing.nav.abroad': 'Vacantes fuera',
    'landing.abroad.title': 'Fuera, estas vacantes pagan en dólares y contratan en remoto',
    'landing.abroad.sub':
      'Empresas de Estados Unidos y de Europa contratan desde aquí todos los días. Lo '
      + 'que separa quedarse fuera de que te llamen casi nunca es tu experiencia: es '
      + 'el currículum que enviaste.',
    'landing.abroad.backend': 'Backend Engineer',
    'landing.abroad.data': 'Data Engineer',
    'landing.abroad.design': 'Product Designer',
    'landing.abroad.success': 'Customer Success Manager',
    'landing.abroad.where.us': 'Estados Unidos, remoto',
    'landing.abroad.where.eu': 'Europa, remoto',
    'landing.abroad.where.remote': 'Remoto, desde donde sea',
    'landing.abroad.range': '{from} a {to}',
    'landing.abroad.per.year': 'al año',
    'landing.abroad.trigger': 'Para vacantes así, solo necesitas el currículum correcto.',
    'landing.abroad.note':
      'Rangos típicos anunciados para vacantes remotas de este tipo, para dar una '
      + 'idea de orden de magnitud. No son vacantes abiertas aquí: Appli escribe el '
      + 'currículum, tú eliges dónde lo mandas.',

    'landing.voices.title': 'Lo que cambia cuando el currículum se escribe para la vacante',
    'landing.voices.sub':
      'Ejemplos ilustrativos, escritos por nosotros para mostrar el tipo de diferencia '
      + 'que hace. No son testimonios de clientes reales.',
    'landing.voices.keywords':
      'Mandé el mismo currículum a treinta vacantes y no me llamaron. Rehice uno para '
      + 'cada una, con las palabras que usaba el anuncio, y en la segunda semana ya '
      + 'tenía dos entrevistas.',
    'landing.voices.keywords.who': 'Camila',
    'landing.voices.keywords.role': 'Analista de datos',
    'landing.voices.perjob':
      'Nunca lo había pensado: la misma experiencia cuenta una historia distinta según '
      + 'la vacante. Empecé a destacar lo que pedía cada una y dejé de caer en el '
      + 'primer filtro.',
    'landing.voices.perjob.who': 'Rafael',
    'landing.voices.perjob.role': 'Desarrollador back-end',
    'landing.voices.abroad':
      'Apliqué fuera durante meses y nunca recibí respuesta. El problema no era la '
      + 'experiencia, era un currículum a dos columnas que el filtro no podía leer.',
    'landing.voices.abroad.who': 'Juliana',
    'landing.voices.abroad.role': 'Product designer',

    'landing.plans.title': 'Compras créditos, no una suscripción',
    'landing.plans.sub':
      'Nada que cancelar después: cada plan es una sola compra, y el anual es esa '
      + 'misma compra en doce cuotas. No se cobra por mantener la cuenta abierta y '
      + 'los créditos no caducan.',
    'landing.plans.choose': 'Empezar con este',

    'landing.faq.title': 'Las preguntas que aparecen antes de pagar',
    'landing.faq.everything': '¿La IA hace todo mi currículum?',
    'landing.faq.everything.answer':
      'Sí. A partir de tu perfil y del anuncio elige lo que entra, lo escribe, lo '
      + 'ordena y devuelve el PDF listo para enviar. No abres ningún editor.',
    'landing.faq.once': '¿Tengo que cargar mi currículum más de una vez?',
    'landing.faq.once.answer':
      'No. Cuentas tu trayectoria una vez y sirve para todas las vacantes. Después '
      + 'solo pegas el anuncio y generas.',
    'landing.faq.edit': '¿Puedo editar mi currículum?',
    'landing.faq.edit.answer':
      'Sí. Tu perfil queda guardado y cambias lo que quieras cuando quieras, y el '
      + 'cambio ya vale para el siguiente currículum. Si quieres otro resultado para '
      + 'la misma vacante, genera de nuevo con otro modelo.',
    'landing.faq.invent': '¿La IA puede inventar experiencia que no tengo?',
    'landing.faq.invent.answer':
      'No, y eso se comprueba en vez de prometerse. El modelo recibe tu perfil y '
      + 'elige lo que entra; el texto que sale se compara con lo que escribiste, y '
      + 'cualquier cosa sin origen en el perfil aparece señalada sobre el currículum.',
    'landing.faq.ats': '¿El PDF pasa los sistemas de selección?',
    'landing.faq.ats.answer':
      'Sí. El PDF sale de una plantilla LaTeX como texto real, sin imágenes, tablas '
      + 'ni columnas, que es lo que suele romper la lectura automática. El texto se '
      + 'puede copiar directamente del archivo.',
    'landing.faq.refund': '¿Y si el currículum sale mal?',
    'landing.faq.refund.answer':
      'Si la generación falla, el crédito vuelve a tu cuenta solo. No hace falta '
      + 'pedirlo. Y generar de nuevo con el mismo anuncio cuesta un crédito, así que '
      + 'probar otro modelo no es empezar de cero.',

    'landing.final.maths':
      'Más vacantes, más entrevistas. Más entrevistas, más posibilidades de que te '
      + 'contraten. Quien se postula con el currículum correcto llega primero.',
    'landing.final.title': 'La próxima vacante merece un currículum escrito para ella',

    'landing.footer.tagline': 'Un currículum por vacante, escrito para ella.',
    'landing.footer.nav': 'Secciones de la página',
    'landing.footer.legal': 'Appli · Hecho para quien está buscando.',

    'grade.reading': 'Leyendo tu currículum…',
    'grade.reading.note': 'Abriendo el PDF y contando lo que hay. Tarda un instante.',
    'grade.invite':
      'O sáltate la nota: escribe tu trayectoria y genera un currículum escrito para '
      + 'la vacante que quieres.',
    'grade.choose': 'Elegir PDF',
    'grade.again': 'Evaluar otro',
    'grade.drop': 'o arrastra el archivo aquí',
    'grade.private': 'El archivo se lee en tu navegador y no sale de él.',
    'grade.failed.type': 'Solo puedo leer PDF. Exporta tu currículum como PDF e inténtalo de nuevo.',
    'grade.failed.size': 'Ese archivo es demasiado grande para ser un currículum. El límite es 10 MB.',
    'grade.failed.scanned':
      'Ese PDF es una imagen de la página, y no texto. Probablemente de un escáner o '
      + 'de una foto. Expórtalo desde el editor y podré leerlo.',
    'grade.failed.locked':
      'Ese PDF está protegido con contraseña. Quita la protección e inténtalo de nuevo.',
    'grade.failed.broken':
      'No pude leer ese PDF. Expórtalo de nuevo desde tu editor, o prueba con otro '
      + 'navegador si el tuyo es antiguo.',
    'grade.band.strong': 'Buen currículum',
    'grade.band.fair': 'Se puede mejorar',
    'grade.band.weak': 'Necesita trabajo',
    'grade.counted': '{words} palabras · {pages} página(s)',
    'grade.next':
      'Esto mira la forma. Lo que ninguna regla ve es si el contenido responde a la '
      + 'vacante. Mejora tu currículum ahora: escribe tu trayectoria una vez y recibe '
      + 'uno escrito para la vacante que quieres.',
    'grade.next.action': 'Mejorar mi currículum',

    'grade.check.length': 'Extensión',
    'grade.check.length.good': '{words} palabras. Es una extensión que se lee entera.',
    'grade.check.length.warn':
      '{words} palabras. Fuera del rango que suele funcionar (350 a 900): corto se '
      + 'lee vacío, largo no se termina.',
    'grade.check.length.bad': 'Solo {words} palabras. Es poco para contar una trayectoria.',
    'grade.check.pages': 'Páginas',
    'grade.check.pages.good': '{pages} página(s). Es lo que se espera.',
    'grade.check.pages.warn': '{pages} páginas. La tercera casi nunca se lee.',
    'grade.check.pages.bad': '{pages} páginas. Eso es un historial, no un currículum.',
    'grade.check.contact': 'Cómo encontrarte',
    'grade.check.contact.good': 'El correo y el teléfono están.',
    'grade.check.contact.warn': 'Falta uno de los dos: correo o teléfono.',
    'grade.check.contact.bad':
      'No encontré correo ni teléfono. Quien se interese no tiene cómo responder.',
    'grade.check.links': 'Enlaces',
    'grade.check.links.good': 'Hay LinkedIn, GitHub o web.',
    'grade.check.links.warn':
      'Ningún enlace. Un LinkedIn o un GitHub es donde mira después quien se interesó.',
    'grade.check.sections': 'Secciones',
    'grade.check.sections.good': 'Encontré {found} secciones con título.',
    'grade.check.sections.warn':
      'Solo {found} sección con título. Encabezados como "Experiencia", "Formación" y '
      + '"Habilidades" son lo que permite encontrar algo en diez segundos.',
    'grade.check.sections.bad': 'Ninguna sección con título. El currículum es un texto seguido.',
    'grade.check.dates': 'Fechas',
    'grade.check.dates.good': 'Las fechas están ({found} encontradas).',
    'grade.check.dates.bad':
      'Casi no hay fechas. Sin ellas no se sabe cuánto tiempo llevas haciendo esto.',
    'grade.check.numbers': 'Resultados con número',
    'grade.check.numbers.good':
      '{percent}% de las líneas traen un número. Es lo que separa hecho de asignado.',
    'grade.check.numbers.warn':
      'Solo {percent}% de las líneas traen un número. "Reduje un 40%" vale mucho más que "reduje".',
    'grade.check.numbers.bad':
      'Casi ninguna línea tiene número. El currículum dice cuál era el puesto, no qué hiciste en él.',
    'grade.check.verbs': 'Verbos de acción',
    'grade.check.verbs.good': '{percent}% de las líneas empiezan con un verbo de acción.',
    'grade.check.verbs.warn':
      'Solo {percent}% de las líneas empiezan con un verbo. Empieza por "Desarrollé", "Reduje", "Lideré".',
    'grade.check.verbs.bad':
      'Casi ninguna línea empieza con un verbo de acción. Es lo que hace avanzar la lectura.',
    'grade.check.repetition': 'Variedad',
    'grade.check.repetition.good': 'Los verbos varían.',
    'grade.check.repetition.warn':
      '"{word}" abre {times} líneas. Repetido, el currículum se lee como un formulario.',
    'grade.check.weak': 'Frases de relleno',
    'grade.check.weak.good': 'Ninguna frase hecha.',
    'grade.check.weak.warn': 'Encontré {found}: {examples}. Cámbialas por lo que hiciste.',
    'grade.check.weak.bad':
      'Encontré {found} frases hechas ({examples}). Cada una ocupa una línea sin decir nada.',
    'grade.check.pronouns': 'Primera persona',
    'grade.check.pronouns.good': 'Sin "yo" ni "mi", como se espera.',
    'grade.check.pronouns.warn':
      '{found} usos de "yo"/"mi". Un currículum se escribe sin ellos: ya trata de ti.',
    'grade.check.bullets': 'Longitud de las líneas',
    'grade.check.bullets.good': '{count} líneas, {average} palabras de media.',
    'grade.check.bullets.warn':
      '{average} palabras por línea de media. Entre 8 y 25 es lo que se lee sin esfuerzo.',
  },
});
