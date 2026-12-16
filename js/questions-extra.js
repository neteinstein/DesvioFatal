// Mais perguntas: Matemática (para quem tem até 6 anos) gerada aqui, e Filosofia (10.º–12.º ano)
// feita a partir de tabelas. As respostas erradas vêm da mesma tabela. Tudo é gerado sempre da
// mesma maneira (semente fixa): online, todos os dispositivos têm exatamente as mesmas perguntas.
// Formato de saída: [disciplina, ano, pergunta, resposta certa, errada, errada, errada]

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(1215);
const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

// ------------------------------------------------------------- matemática
// Três números perto do certo, diferentes entre si e sem negativos
function near(n, spread = 3) {
  const out = new Set();
  for (let guard = 0; out.size < 3 && guard < 200; guard++) {
    const v = n + (1 + Math.floor(rand() * spread)) * (rand() < 0.5 ? -1 : 1);
    if (v >= 0 && v !== n) out.add(v);
  }
  for (let v = n + 1; out.size < 3; v++) out.add(v);
  return [...out].map(String);
}

const MATH = [];
const m = (level, q, n, wrong = near(n)) => MATH.push([level, q, String(n), ...wrong]);

// Nível 1: contas até 10, contar, maior e menor
for (let a = 1; a <= 9; a++) for (let b = 1; a + b <= 10; b++) m(1, `Quanto é ${a} + ${b}?`, a + b);
for (let a = 2; a <= 10; a++) for (let b = 1; b < a; b++) m(1, `Quanto é ${a} − ${b}?`, a - b);
for (let n = 1; n <= 19; n++) m(1, `Que número vem a seguir ao ${n}?`, n + 1, near(n + 1, 2));
for (let n = 2; n <= 20; n++) m(1, `Que número vem antes do ${n}?`, n - 1, near(n - 1, 2));
for (let k = 0; k < 30; k++) {
  const nums = shuffle(Array.from({ length: 20 }, (_, i) => i + 1)).slice(0, 4);
  const big = Math.max(...nums), small = Math.min(...nums);
  if (k % 2) MATH.push([1, 'Qual é o número maior?', String(big), ...nums.filter((x) => x !== big).map(String)]);
  else MATH.push([1, 'Qual é o número menor?', String(small), ...nums.filter((x) => x !== small).map(String)]);
}
// Nível 2: contas até 20, dezenas, três parcelas, dobro
for (let a = 2; a <= 18; a++) for (let b = 2; b <= 18; b++) if (a + b >= 11 && a + b <= 20) m(2, `Quanto é ${a} + ${b}?`, a + b);
for (let a = 11; a <= 20; a++) for (let b = 2; b < a; b++) m(2, `Quanto é ${a} − ${b}?`, a - b);
for (let a = 10; a <= 90; a += 10) for (let b = 10; a + b <= 100; b += 10) m(2, `Quanto é ${a} + ${b}?`, a + b, near((a + b) / 10, 2).map((x) => String(x * 10)));
for (let a = 20; a <= 100; a += 10) for (let b = 10; b < a; b += 10) m(2, `Quanto é ${a} − ${b}?`, a - b, near((a - b) / 10, 2).map((x) => String(x * 10)));
for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) if ((a * 36 + b * 6 + c) % 3 === 0) m(2, `Quanto é ${a} + ${b} + ${c}?`, a + b + c);
for (let n = 1; n <= 10; n++) m(2, `Quanto é o dobro de ${n}?`, 2 * n);
for (let n = 1; n <= 30; n++) m(2, `Quanto é ${n} + 10?`, n + 10);
for (let n = 11; n <= 40; n++) m(2, `Quanto é ${n} − 10?`, n - 10);
// Nível 3: tabuada, divisões, metades
for (let a = 2; a <= 10; a++) for (let b = 2; b <= 10; b++) m(3, `Quanto é ${a} × ${b}?`, a * b, near(a * b, 4));
for (let a = 2; a <= 10; a++) for (let b = 2; b <= 10; b++) m(3, `Quanto é ${a * b} ÷ ${a}?`, b);
for (let n = 2; n <= 40; n += 2) m(3, `Quanto é metade de ${n}?`, n / 2);
for (let n = 1; n <= 10; n++) m(3, `Quanto é o triplo de ${n}?`, 3 * n);

// --------------------------------------------------------------- filosofia
// Filósofos: nome | pergunta sobre uma ideia que é só sua | obra ('' quando não há) | ano
const PHILOSOPHERS = `
Sócrates|Quem disse «Só sei que nada sei»?||10
Platão|Quem defendeu a teoria das Ideias (ou Formas), um mundo inteligível de modelos perfeitos?|A República|10
Aristóteles|Quem defendeu que a virtude é o meio-termo entre dois extremos (um por excesso e outro por defeito)?|Ética a Nicómaco|10
Epicuro|Quem defendeu que o bem supremo é o prazer, entendido como ausência de dor e de perturbação?|Carta a Meneceu|12
Santo Agostinho|Quem defendeu que o mal não é uma substância, mas a privação (ausência) do bem?|Confissões|12
São Tomás de Aquino|Quem propôs as «cinco vias» para provar a existência de Deus?|Suma Teológica|11
Santo Anselmo|Quem formulou o argumento ontológico: Deus é «aquilo maior do que o qual nada pode ser pensado»?|Proslógio|11
Maquiavel|Quem defendeu que o governante deve saber usar a força e a astúcia para conservar o poder?|O Príncipe|12
Descartes|Quem disse «Penso, logo existo»?|Meditações sobre a Filosofia Primeira|11
Hobbes|Quem defendeu que, sem Estado, a vida humana seria «solitária, pobre, sórdida, brutal e curta»?|Leviatã|12
Locke|Quem defendeu que a mente, à nascença, é como uma «tábua rasa»?|Ensaio sobre o Entendimento Humano|11
Espinosa|Quem defendeu que Deus e a Natureza são uma só e a mesma substância?|Ética Demonstrada à Maneira dos Geómetras|12
Leibniz|Quem defendeu que vivemos no melhor dos mundos possíveis?|Monadologia|12
Hume|Quem levantou o problema da indução: nada garante racionalmente que o futuro será como o passado?|Tratado da Natureza Humana|11
Rousseau|Quem defendeu que o ser humano nasce bom e é a sociedade que o corrompe?|O Contrato Social|12
Kant|Quem defendeu que devemos agir apenas segundo uma máxima que possamos querer que se torne lei universal?|Fundamentação da Metafísica dos Costumes|10
Bentham|Quem propôs um «cálculo» dos prazeres e das dores para decidir o que é certo fazer?|Introdução aos Princípios da Moral e da Legislação|12
Stuart Mill|Quem defendeu que os prazeres intelectuais são de qualidade superior aos prazeres do corpo?|Utilitarismo|10
Hegel|Quem defendeu que a história é o desenvolvimento do Espírito, que avança por contradições (dialética)?|Fenomenologia do Espírito|12
Marx|Quem defendeu que a história de todas as sociedades é a história da luta de classes?|O Capital|12
Kierkegaard|Quem falou do «salto de fé» e da angústia do indivíduo perante a escolha?|Temor e Tremor|12
Nietzsche|Quem escreveu «Deus está morto»?|Assim Falava Zaratustra|12
Sartre|Quem defendeu que, no ser humano, «a existência precede a essência»?|O Ser e o Nada|12
Simone de Beauvoir|Quem escreveu «Não se nasce mulher: torna-se mulher»?|O Segundo Sexo|12
Popper|Quem defendeu que uma teoria só é científica se puder ser refutada pela experiência (falsificabilidade)?|A Lógica da Descoberta Científica|11
Kuhn|Quem defendeu que a ciência avança por revoluções em que um paradigma é substituído por outro?|A Estrutura das Revoluções Científicas|11
Rawls|Quem propôs escolher os princípios da justiça sob um «véu de ignorância»?|Uma Teoria da Justiça|10
Nozick|Quem defendeu um Estado mínimo e o direito de cada um aos bens que adquiriu de forma justa?|Anarquia, Estado e Utopia|10
Peter Singer|Quem defendeu que os interesses de todos os seres capazes de sofrer, incluindo os animais, merecem igual consideração?|Libertação Animal|10
Hannah Arendt|Quem falou da «banalidade do mal» a propósito do julgamento de um oficial nazi?|Eichmann em Jerusalém|12
Wittgenstein|Quem escreveu «Acerca daquilo de que não se pode falar, tem de se ficar em silêncio»?|Tractatus Logico-Philosophicus|12
Bertrand Russell|Quem defendeu que o valor da filosofia está, em grande parte, na própria incerteza das suas perguntas?|Os Problemas da Filosofia|10
Pascal|Quem propôs a «aposta»: é mais sensato apostar que Deus existe do que que não existe?|Pensamentos|11
Heraclito|Quem disse que «ninguém se banha duas vezes no mesmo rio»?||10
Parménides|Quem defendeu que o ser é, o não-ser não é, e que a mudança é uma ilusão?||12
Tales de Mileto|Quem defendeu que a água é o princípio (arché) de todas as coisas?||10
Pitágoras|Quem defendeu que o número é o princípio de todas as coisas?||10
Demócrito|Quem defendeu que tudo é feito de átomos e de vazio?||10
Protágoras|Quem disse que «o homem é a medida de todas as coisas»?||10
Séneca|Que filósofo estoico romano escreveu cartas sobre aceitar com serenidade o que não depende de nós?|Cartas a Lucílio|12
Thomas Nagel|Quem perguntou «Como é ser um morcego?» para mostrar que a experiência subjetiva é difícil de explicar só pela física?|Que Quer Dizer Tudo Isto?|10
Francis Bacon|Quem disse que «saber é poder» e defendeu um método indutivo para a ciência?|Novum Organum|11
Edmund Gettier|Quem apresentou casos de crenças verdadeiras e justificadas que, mesmo assim, não são conhecimento?|Será a Crença Verdadeira Justificada Conhecimento?|11
Montesquieu|Quem defendeu a separação dos poderes legislativo, executivo e judicial?|O Espírito das Leis|12
Voltaire|Quem troçou do otimismo de Leibniz no conto filosófico «Cândido»?|Tratado sobre a Tolerância|12
William Paley|Quem comparou o universo a um relógio para defender que tem um criador inteligente (argumento do desígnio)?|Teologia Natural|11
Tomás More|Quem imaginou uma ilha com uma sociedade ideal, dando nome a um género literário?|Utopia|12
`.trim().split('\n').map((l) => l.split('|'));

// Conceitos: termo | definição | ano | termos que não podem aparecer como opção errada (também estariam certos)
const CONCEPTS = `
filosofia|Etimologicamente, «amor à sabedoria»|10|
argumento|Conjunto de proposições em que uma, a conclusão, se pretende justificar com as outras, as premissas|10|
premissa|Proposição apresentada como razão para aceitar a conclusão de um argumento|10|
conclusão|Proposição que se pretende justificar num argumento|10|
proposição|Pensamento expresso por uma frase declarativa, que pode ser verdadeiro ou falso|10|
argumento válido|Argumento em que é impossível as premissas serem verdadeiras e a conclusão falsa|10|argumento sólido
argumento sólido|Argumento válido com premissas verdadeiras|10|argumento válido
argumento dedutivo|Argumento cuja validade depende apenas da sua forma lógica|10|
argumento indutivo|Argumento em que as premissas tornam a conclusão provável, mas não a garantem|10|argumento por analogia;argumento de autoridade
argumento por analogia|Argumento que conclui que duas coisas semelhantes em certos aspetos também o são noutro|10|argumento indutivo
argumento de autoridade|Argumento que apoia a conclusão na opinião de um especialista no assunto|10|argumento indutivo
lógica|Ramo da filosofia que estuda a validade dos argumentos|10|
ética|Ramo da filosofia que estuda o bem e o mal e como devemos agir|10|
epistemologia|Ramo da filosofia que estuda o conhecimento: o que é e se é possível|11|
metafísica|Ramo da filosofia que estuda a natureza última da realidade|11|
estética|Ramo da filosofia que estuda a arte e o belo|11|
filosofia política|Ramo da filosofia que estuda a justificação do Estado e a justiça|10|
livre-arbítrio|Capacidade de escolher livremente entre várias ações possíveis|10|
determinismo radical|Tudo tem uma causa anterior, por isso o livre-arbítrio não existe|10|
libertismo|Algumas ações humanas são livres porque não são determinadas por causas anteriores|10|
determinismo moderado|As ações humanas são causadas e, ainda assim, podem ser livres|10|
ação|Aquilo que um agente faz de forma consciente e intencional|10|
juízo de facto|Juízo que descreve como as coisas são|10|
juízo de valor|Juízo que avalia algo como bom, mau, belo, justo ou injusto|10|
subjetivismo moral|Um juízo moral é verdadeiro se a pessoa que o faz o aprovar|10|
relativismo moral cultural|Um juízo moral é verdadeiro se a sociedade de quem o faz o aprovar|10|
objetivismo moral|Há juízos morais verdadeiros independentemente do que pensam as pessoas ou as sociedades|10|
ética deontológica|O valor moral de uma ação depende do dever e da intenção, não das consequências|10|
consequencialismo|O valor moral de uma ação depende apenas das suas consequências|10|utilitarismo
utilitarismo|Devemos agir de modo a produzir a maior felicidade possível para o maior número|10|consequencialismo
imperativo categórico|Ordem moral que vale incondicionalmente, sem depender dos nossos desejos ou fins|10|
imperativo hipotético|Ordem que só vale se quisermos atingir um certo fim|10|
boa vontade|Para Kant, a vontade de agir por dever, a única coisa boa sem restrições|10|
autonomia da vontade|A vontade dá a si mesma a lei moral, através da razão|10|
heteronomia da vontade|A vontade é determinada por algo exterior à razão, como os desejos ou a autoridade|10|
véu de ignorância|Situação imaginária em que ninguém sabe que lugar terá na sociedade|10|
princípio da diferença|As desigualdades só são justas se beneficiarem os mais desfavorecidos|10|
especismo|Discriminar seres apenas por causa da espécie a que pertencem|10|
falsificabilidade|Possibilidade de uma teoria ser refutada pela observação|11|
paradigma|Conjunto de teorias, métodos e exemplos partilhados por uma comunidade científica|11|
ciência normal|Período em que os cientistas resolvem problemas dentro de um paradigma aceite|11|
revolução científica|Substituição de um paradigma por outro|11|
incomensurabilidade|Paradigmas diferentes não podem ser comparados com uma medida comum|11|
conhecimento a priori|Conhecimento que não depende da experiência|11|relações de ideias
conhecimento a posteriori|Conhecimento que depende da experiência|11|questões de facto
relações de ideias|Para Hume, conhecimento cuja negação é contraditória, como o da matemática|11|conhecimento a priori
questões de facto|Para Hume, conhecimento sobre o mundo cuja negação não é contraditória|11|conhecimento a posteriori
racionalismo|A razão é a principal fonte do conhecimento|11|ideias inatas
empirismo|Todo o conhecimento tem origem na experiência|11|
ceticismo|Não é possível ter conhecimento, ou não temos justificação para crer que o temos|11|
dúvida metódica|Duvidar de tudo o que possa ser posto em dúvida, para encontrar uma certeza indubitável|11|
fundacionismo|O conhecimento assenta em crenças básicas que não precisam de outras para serem justificadas|11|
génio maligno|Hipótese de um ser poderoso e enganador que nos faria errar em tudo|11|
ideias inatas|Ideias que nascem com a mente e não vêm da experiência|11|racionalismo
impressões|Para Hume, as perceções vivas e fortes que nos chegam pelos sentidos e pelos sentimentos|11|
conexão causal|Para Hume, relação que só conhecemos pelo hábito de ver um acontecimento seguir-se a outro|11|
definição tradicional de conhecimento|Crença verdadeira justificada|11|
conjunção|Proposição «P e Q», verdadeira só quando P e Q são ambas verdadeiras|11|
disjunção inclusiva|Proposição «P ou Q», verdadeira quando pelo menos uma delas é verdadeira|11|
condicional|Proposição «se P, então Q», falsa só quando P é verdadeira e Q é falsa|11|
bicondicional|Proposição «P se e só se Q», verdadeira quando P e Q têm o mesmo valor de verdade|11|
negação|Operação que troca o valor de verdade de uma proposição|11|
tautologia|Forma proposicional que é verdadeira em todas as linhas da tabela de verdade|11|
contradição|Forma proposicional que é falsa em todas as linhas da tabela de verdade|11|
retórica|Arte de persuadir através do discurso|11|
ethos|Persuadir pelo caráter e pela credibilidade do orador|11|
pathos|Persuadir despertando emoções no auditório|11|
logos|Persuadir pelos argumentos e pelas razões apresentadas|11|
manipulação|Persuadir escondendo as verdadeiras intenções ou explorando as fraquezas do auditório|11|
teoria da arte como imitação|Uma obra é arte se imitar ou representar a realidade|11|
teoria expressivista da arte|Uma obra é arte se exprimir sentimentos do artista e os transmitir ao público|11|
teoria formalista da arte|Uma obra é arte se tiver forma significante, que provoca uma emoção estética|11|
teoria institucional da arte|Uma obra é arte se o mundo da arte lhe atribuir esse estatuto|11|
argumento cosmológico|Tudo tem uma causa; para não haver uma cadeia infinita, tem de haver uma primeira causa, Deus|11|
argumento teleológico|A ordem e a finalidade do universo mostram que tem um criador inteligente|11|
argumento ontológico|Do conceito de um ser sumamente perfeito conclui-se que esse ser existe|11|
problema do mal|O mal no mundo parece incompatível com um Deus omnipotente, omnisciente e sumamente bom|11|
teodiceia|Tentativa de conciliar a existência de Deus com a existência do mal|11|
fideísmo|A crença em Deus deve assentar na fé e não precisa de razões|11|
agnosticismo|Não é possível saber se Deus existe ou não|11|
ateísmo|Deus não existe|11|
teísmo|Existe um Deus pessoal, criador do universo|11|
dualismo de substância|A mente e o corpo são duas substâncias diferentes|12|
fisicalismo|Tudo o que existe é físico, incluindo a mente|12|
existencialismo|Corrente que põe no centro a existência concreta do indivíduo, a sua liberdade e responsabilidade|12|
estoicismo|Escola que ensina a viver de acordo com a razão e a aceitar com serenidade o que não depende de nós|12|
`.trim().split('\n').map((l) => l.split('|'));

// Falácias: nome | descrição (todas do 11.º ano)
const FALLACIES = `
ad hominem|Atacar a pessoa em vez de responder ao seu argumento
falso dilema|Apresentar só duas opções quando há outras possíveis
apelo à ignorância|Concluir que algo é verdadeiro só porque ninguém provou que é falso
petição de princípio|Pressupor nas premissas aquilo que se quer provar na conclusão
derrapagem (bola de neve)|Afirmar sem razão que um primeiro passo levará a uma cadeia de consequências cada vez piores
boneco de palha|Deturpar a posição do adversário para a refutar mais facilmente
apelo à autoridade falacioso|Invocar como autoridade alguém que não é especialista no assunto
apelo ao povo (ad populum)|Defender que algo é verdade porque muitas pessoas acreditam nisso
falsa relação causal|Concluir que A causou B só porque B aconteceu depois de A
generalização precipitada|Tirar uma conclusão geral a partir de poucos casos ou de casos pouco representativos
falsa analogia|Comparar coisas que não são semelhantes no aspeto que importa para a conclusão
apelo à piedade|Pedir que se aceite uma conclusão por pena de alguém
apelo à força|Levar alguém a aceitar uma conclusão por ameaça
afirmação da consequente|«Se P, então Q. Q. Logo, P.»
negação da antecedente|«Se P, então Q. Não P. Logo, não Q.»
tu quoque|Rejeitar uma crítica porque quem a faz também comete o erro criticado
apelo à tradição|Defender que algo está certo porque sempre se fez assim
pergunta complexa|Fazer uma pergunta que pressupõe algo não provado, como «Já deixaste de copiar nos testes?»
equívoco|Usar a mesma palavra com dois sentidos diferentes no mesmo argumento
falácia da composição|Concluir que o todo tem uma propriedade porque as suas partes a têm
falácia da divisão|Concluir que as partes têm uma propriedade porque o todo a tem
`.trim().split('\n').map((l) => l.split('|'));

// Formas de argumento válidas: nome | esquema (11.º ano)
const FORMS = `
modus ponens|«Se P, então Q. P. Logo, Q.»
modus tollens|«Se P, então Q. Não Q. Logo, não P.»
silogismo hipotético|«Se P, então Q. Se Q, então R. Logo, se P, então R.»
silogismo disjuntivo|«P ou Q. Não P. Logo, Q.»
contraposição|De «se P, então Q» conclui-se «se não Q, então não P»
leis de De Morgan|«Não (P e Q)» equivale a «não P ou não Q»
dupla negação|«Não não P» equivale a «P»
`.trim().split('\n').map((l) => l.split('|'));

// Perguntas escritas uma a uma
const PHILO_FIXED = [
  [11, 'Quando é falsa uma condicional «se P, então Q»?', 'Quando P é verdadeira e Q é falsa', 'Quando P é falsa e Q é verdadeira', 'Quando P e Q são ambas falsas', 'Nunca é falsa'],
  [11, 'Quando é verdadeira uma conjunção «P e Q»?', 'Só quando P e Q são ambas verdadeiras', 'Quando pelo menos uma é verdadeira', 'Quando P e Q têm valores diferentes', 'Sempre'],
  [11, 'Quando é falsa uma disjunção inclusiva «P ou Q»?', 'Só quando P e Q são ambas falsas', 'Quando P e Q são ambas verdadeiras', 'Quando só P é verdadeira', 'Nunca é falsa'],
  [11, 'Quantas linhas tem a tabela de verdade de uma fórmula com 3 variáveis proposicionais?', '8', '6', '9', '3'],
  [11, 'Quantas linhas tem a tabela de verdade de uma fórmula com 2 variáveis proposicionais?', '4', '2', '3', '8'],
  [11, 'Qual é a negação de «Todos os gatos são pretos»?', 'Alguns gatos não são pretos', 'Nenhum gato é preto', 'Todos os gatos não são pretos', 'Alguns gatos são pretos'],
  [11, 'Qual é a negação de «Nenhum peixe voa»?', 'Algum peixe voa', 'Todos os peixes voam', 'Nenhum peixe nada', 'Algum peixe não voa'],
  [11, 'Num argumento válido, as premissas são verdadeiras. O que se pode dizer da conclusão?', 'É verdadeira', 'É falsa', 'Pode ser verdadeira ou falsa', 'É provável'],
  [10, 'Um argumento pode ser válido e ter a conclusão falsa?', 'Sim, se alguma premissa for falsa', 'Não, nunca', 'Sim, se todas as premissas forem verdadeiras', 'Só se for indutivo'],
  [10, 'Que nome se dá a uma frase que exprime uma proposição?', 'Frase declarativa', 'Frase interrogativa', 'Frase exclamativa', 'Frase imperativa'],
  [10, 'Segundo Kant, uma ação tem valor moral quando é feita…', 'Por dever', 'Por interesse', 'Por inclinação', 'Por medo do castigo'],
  [10, 'Segundo Kant, devemos tratar a humanidade, em nós e nos outros, sempre como…', 'Um fim e nunca apenas como um meio', 'Um meio para a felicidade', 'Um instrumento do Estado', 'Uma coisa com preço'],
  [10, 'Para Stuart Mill, qual é o critério para avaliar uma ação?', 'A felicidade que produz para todos os afetados', 'A intenção de quem age', 'A lei do país', 'A vontade de Deus'],
  [10, 'Qual é o primeiro princípio da justiça de Rawls?', 'Cada pessoa tem direito às liberdades básicas mais amplas, iguais para todos', 'As desigualdades beneficiam os mais desfavorecidos', 'O Estado deve ser mínimo', 'A maior felicidade para o maior número'],
  [11, 'Qual é a primeira certeza a que Descartes chega pela dúvida metódica?', 'A existência do próprio sujeito que pensa (o cogito)', 'A existência do mundo físico', 'A existência de outras pessoas', 'A verdade da matemática'],
  [11, 'Para Descartes, o que garante que as ideias claras e distintas são verdadeiras?', 'Deus, que não é enganador', 'Os sentidos', 'O hábito', 'A opinião da maioria'],
  [11, 'Para Hume, de onde vem a nossa ideia de causa e efeito?', 'Do hábito, depois de ver muitas vezes um acontecimento seguir-se a outro', 'De uma ideia inata', 'De uma demonstração matemática', 'De uma revelação divina'],
  [11, 'Segundo Popper, o que deve fazer um cientista com as suas teorias?', 'Tentar refutá-las com testes exigentes', 'Procurar só casos que as confirmem', 'Protegê-las de todas as críticas', 'Aceitá-las sem as testar'],
  [11, 'Segundo Kuhn, o que acontece quando as anomalias se acumulam num paradigma?', 'Uma crise, que pode levar a uma revolução científica', 'O paradigma fica mais forte', 'A ciência para', 'Os cientistas voltam ao paradigma anterior'],
  [11, 'Que tipo de argumento é: «O Sol nasceu todos os dias até hoje; logo, amanhã vai nascer»?', 'Indutivo (previsão)', 'Dedutivo', 'Por analogia', 'De autoridade'],
  [12, 'Que filósofo é o principal autor do existencialismo ateu?', 'Sartre', 'Kierkegaard', 'Santo Agostinho', 'Descartes'],
  [10, 'Qual destas perguntas é filosófica?', 'O que é a justiça?', 'Qual é a capital de França?', 'Quanto é 7 × 8?', 'A que temperatura ferve a água?'],
  [10, 'O que é um contraexemplo?', 'Um caso que mostra que uma afirmação geral é falsa', 'Um exemplo que confirma uma teoria', 'Uma premissa escondida', 'Um argumento circular'],
  [10, 'Em que século viveu Sócrates?', 'V a.C.', 'I d.C.', 'XVII', 'X a.C.'],
];

const PHILO = [];
// Três opções erradas tiradas de `pool`, diferentes da certa e das que também estariam certas
function wrongs(pool, right, avoid = []) {
  const out = [];
  for (const o of shuffle(pool)) {
    if (o === right || avoid.includes(o) || out.includes(o)) continue;
    out.push(o);
    if (out.length === 3) break;
  }
  return out;
}

const names = PHILOSOPHERS.map((r) => r[0]);
const withWork = PHILOSOPHERS.filter((r) => r[2]);
for (const [name, q, work, grade] of PHILOSOPHERS) {
  PHILO.push([+grade, q, name, ...wrongs(names, name)]);
  if (!work) continue;
  PHILO.push([+grade, `Quem escreveu «${work}»?`, name, ...wrongs(withWork.map((r) => r[0]), name)]);
  PHILO.push([+grade, `Que obra escreveu ${name}?`, work, ...wrongs(withWork.map((r) => r[2]), work)]);
}
const terms = CONCEPTS.map((r) => r[0]), defs = CONCEPTS.map((r) => r[1]);
const defOf = Object.fromEntries(CONCEPTS.map((r) => [r[0], r[1]]));
// As opções erradas vêm dos conceitos vizinhos na tabela (do mesmo tema), para não ser fácil demais
const near8 = (list, k) => list.slice(Math.max(0, k - 8), k + 9);
CONCEPTS.forEach(([term, def, grade, avoid], k) => {
  const no = avoid ? avoid.split(';') : [];
  PHILO.push([+grade, `Que conceito corresponde a esta definição: «${def}»?`, term, ...wrongs(near8(terms, k), term, no)]);
  PHILO.push([+grade, `O que é ${term === 'filosofia' ? 'a filosofia' : `«${term}»`}?`, def, ...wrongs(near8(defs, k), def, no.map((t) => defOf[t]))]);
});
for (const [table, kind] of [[FALLACIES, 'falácia'], [FORMS, 'forma de argumento válida']]) {
  const ns = table.map((r) => r[0]), ds = table.map((r) => r[1]);
  for (const [n, d] of table) {
    PHILO.push([11, `Que ${kind} é esta: ${d}?`.replace(/»\?$/, '»?'), n, ...wrongs(ns, n)]);
    PHILO.push([11, `Em que consiste ${kind === 'falácia' ? 'a falácia' : ''} «${n}»?`.replace('  ', ' '), d, ...wrongs(ds, d)]);
  }
}
PHILO.push(...PHILO_FIXED);

export const GENERATED = [
  ...MATH.map((r) => ['matematica', ...r]),
  ...PHILO.map((r) => ['filosofia', ...r]),
];
