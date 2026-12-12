// Perguntas de História por ano de escolaridade (1.º ao 12.º ano).
// Formato: [ano, pergunta, resposta certa, errada, errada, errada]
const RAW = [
  // 1.º ano
  [1, 'Qual é a capital de Portugal?', 'Lisboa', 'Porto', 'Coimbra', 'Faro'],
  [1, 'Quais são as cores da bandeira de Portugal?', 'Verde e vermelho', 'Azul e branco', 'Amarelo e preto', 'Verde e amarelo'],
  [1, 'O que é o passado?', 'Aquilo que já aconteceu', 'Aquilo que vai acontecer', 'Aquilo que está a acontecer agora', 'Um sonho'],
  [1, 'Quem é normalmente mais velho?', 'O avô', 'O pai', 'O filho', 'O neto'],
  [1, 'Qual é a ordem certa?', 'Ontem, hoje, amanhã', 'Amanhã, ontem, hoje', 'Hoje, amanhã, ontem', 'Ontem, amanhã, hoje'],
  [1, 'Em que dia se festeja o Natal?', '25 de dezembro', '1 de janeiro', '25 de abril', '10 de junho'],
  [1, 'Antes de haver carros, como viajavam as pessoas?', 'A pé ou a cavalo', 'De avião', 'De trotinete elétrica', 'De metro'],
  [1, 'Qual destes objetos é o mais antigo?', 'Candeeiro a petróleo', 'Telemóvel', 'Computador', 'Televisão a cores'],
  [1, 'Como se chama o hino nacional de Portugal?', 'A Portuguesa', 'Grândola, Vila Morena', 'Os Lusíadas', 'O Fado'],
  [1, 'Quem foi o primeiro rei de Portugal?', 'D. Afonso Henriques', 'D. Dinis', 'D. Sebastião', 'D. Carlos'],

  // 2.º ano
  [2, 'Em que dia se comemora o Dia de Portugal, de Camões e das Comunidades?', '10 de junho', '5 de outubro', '1 de dezembro', '25 de abril'],
  [2, 'Quem escreveu Os Lusíadas?', 'Luís de Camões', 'Fernando Pessoa', 'Gil Vicente', 'Eça de Queirós'],
  [2, 'Que cidade é conhecida como o "berço da nação"?', 'Guimarães', 'Lisboa', 'Faro', 'Évora'],
  [2, 'Que flor é o símbolo do 25 de Abril?', 'O cravo', 'A rosa', 'O malmequer', 'A túlipa'],
  [2, 'Quantos anos tem uma década?', '10', '100', '12', '1000'],
  [2, 'Quantos anos tem um século?', '100', '10', '50', '1000'],
  [2, 'O que aparece no centro da bandeira portuguesa?', 'A esfera armilar e o escudo', 'Uma estrela', 'Uma águia', 'Uma coroa de flores'],
  [2, 'Antes da eletricidade, como se iluminavam as casas à noite?', 'Com velas e candeeiros de azeite', 'Com lâmpadas LED', 'Com lanternas a pilhas', 'Com ecrãs de televisão'],
  [2, 'Quem foi Vasco da Gama?', 'Um navegador que chegou à Índia por mar', 'Um rei de Portugal', 'Um pintor famoso', 'Um poeta'],
  [2, 'O que se comemora a 25 de Abril?', 'A Revolução dos Cravos, que trouxe a liberdade', 'A chegada ao Brasil', 'O nascimento do primeiro rei', 'O Natal'],

  // 3.º ano
  [3, 'Em que ano Vasco da Gama chegou à Índia?', '1498', '1143', '1640', '1974'],
  [3, 'Quem chegou ao Brasil em 1500?', 'Pedro Álvares Cabral', 'Vasco da Gama', 'Bartolomeu Dias', 'Fernão de Magalhães'],
  [3, 'Em que data foi implantada a República em Portugal?', '5 de outubro de 1910', '25 de abril de 1974', '1 de dezembro de 1640', '10 de junho de 1580'],
  [3, 'O que se comemora a 1 de dezembro?', 'A Restauração da Independência, em 1640', 'A implantação da República', 'A chegada à Índia', 'O Dia de Camões'],
  [3, 'Quem dobrou o Cabo da Boa Esperança em 1488?', 'Bartolomeu Dias', 'Pedro Álvares Cabral', 'Gil Eanes', 'Fernão de Magalhães'],
  [3, 'Que cabo dobrou Gil Eanes em 1434?', 'Cabo Bojador', 'Cabo da Boa Esperança', 'Cabo da Roca', 'Cabo de São Vicente'],
  [3, 'Que barco usavam os portugueses nos Descobrimentos?', 'A caravela', 'O submarino', 'O porta-aviões', 'O ferry'],
  [3, 'Quem incentivou as viagens dos Descobrimentos no século XV?', 'O Infante D. Henrique', 'D. Afonso Henriques', 'O Marquês de Pombal', 'D. Carlos'],
  [3, 'Que povo construiu muitas estradas e pontes na Península Ibérica há cerca de 2000 anos?', 'Os Romanos', 'Os Vikings', 'Os Astecas', 'Os Chineses'],
  [3, 'Quem foi o último rei de Portugal?', 'D. Manuel II', 'D. Carlos I', 'D. Sebastião', 'D. João VI'],

  // 4.º ano
  [4, 'Em que ano o Tratado de Zamora reconheceu D. Afonso Henriques como rei?', '1143', '1385', '1640', '1910'],
  [4, 'Que batalha de 1385 garantiu a independência de Portugal face a Castela?', 'Batalha de Aljubarrota', 'Batalha de São Mamede', 'Batalha de Alcácer Quibir', 'Batalha do Buçaco'],
  [4, 'Quem comandou as tropas portuguesas na Batalha de Aljubarrota?', 'D. Nuno Álvares Pereira', 'Vasco da Gama', 'D. Afonso Henriques', 'O Marquês de Pombal'],
  [4, 'Que rei desapareceu na Batalha de Alcácer Quibir, em 1578?', 'D. Sebastião', 'D. Manuel I', 'D. Dinis', 'D. João I'],
  [4, 'Que rei fundou a primeira universidade portuguesa, em 1290?', 'D. Dinis', 'D. Afonso Henriques', 'D. João I', 'D. Carlos'],
  [4, 'Qual foi a primeira dinastia de Portugal?', 'Afonsina', 'De Avis', 'Filipina', 'De Bragança'],
  [4, 'Durante quantos anos Portugal foi governado por reis espanhóis (1580–1640)?', '60 anos', '10 anos', '200 anos', '5 anos'],
  [4, 'Que desastre destruiu grande parte de Lisboa em 1755?', 'Um terramoto', 'Uma erupção vulcânica', 'Uma invasão de piratas', 'Uma seca'],
  [4, 'Quem dirigiu a reconstrução de Lisboa depois do terramoto de 1755?', 'O Marquês de Pombal', 'D. Nuno Álvares Pereira', 'Luís de Camões', 'O Infante D. Henrique'],
  [4, 'Em que ano Portugal entrou na Comunidade Económica Europeia (hoje União Europeia)?', '1986', '1974', '1910', '2002'],

  // 5.º ano
  [5, 'Como se chamavam os primeiros grupos humanos que viviam da caça, da pesca e da recoleção?', 'Recoletores nómadas', 'Agricultores sedentários', 'Comerciantes', 'Navegadores'],
  [5, 'O que mudou quando os seres humanos começaram a praticar a agricultura?', 'Tornaram-se sedentários', 'Deixaram de fazer ferramentas', 'Passaram a viver só em cavernas', 'Inventaram a imprensa'],
  [5, 'Onde ficam as famosas gravuras rupestres paleolíticas ao ar livre, em Portugal?', 'No Vale do Côa', 'Na Serra da Estrela', 'Na Ria Formosa', 'Na Ilha da Madeira'],
  [5, 'Como se chamavam os povos que viviam em povoados fortificados no alto dos montes, no noroeste da Península?', 'Castrejos', 'Romanos', 'Muçulmanos', 'Vikings'],
  [5, 'Que povo invadiu a Península Ibérica em 711?', 'Os muçulmanos', 'Os romanos', 'Os gregos', 'Os fenícios'],
  [5, 'Que chefe lusitano resistiu aos romanos no século II a.C.?', 'Viriato', 'Júlio César', 'Afonso Henriques', 'Carlos Magno'],
  [5, 'De que língua deriva a maior parte das palavras portuguesas?', 'Do latim', 'Do árabe', 'Do grego', 'Do inglês'],
  [5, 'Qual destas palavras portuguesas tem origem árabe?', 'Azeite', 'Escola', 'Livro', 'Mesa'],
  [5, 'Quem era o pai de D. Afonso Henriques?', 'O Conde D. Henrique', 'D. Dinis', 'D. João I', 'D. Sancho I'],
  [5, 'Como se chamava o território governado pelo Conde D. Henrique?', 'Condado Portucalense', 'Reino do Algarve', 'Al-Andalus', 'Lusitânia'],
  [5, 'Que batalha de 1128 deu a D. Afonso Henriques o governo do Condado Portucalense?', 'Batalha de São Mamede', 'Batalha de Ourique', 'Batalha de Aljubarrota', 'Batalha do Salado'],

  // 6.º ano
  [6, 'Que riqueza vinda do Brasil permitiu a D. João V construir o Convento de Mafra?', 'O ouro', 'O petróleo', 'O carvão', 'O algodão'],
  [6, 'Em que ano as tropas de Napoleão invadiram Portugal pela primeira vez?', '1807', '1755', '1820', '1910'],
  [6, 'Para onde partiu a família real portuguesa durante as invasões francesas?', 'Para o Brasil', 'Para Inglaterra', 'Para os Açores', 'Para Angola'],
  [6, 'Que revolução de 1820 trouxe o liberalismo a Portugal?', 'A Revolução Liberal do Porto', 'A Revolução dos Cravos', 'A Revolução Francesa', 'A Implantação da República'],
  [6, 'Em que ano o Brasil se tornou independente de Portugal?', '1822', '1500', '1640', '1975'],
  [6, 'Quem governou Portugal como ditador durante a maior parte do Estado Novo?', 'António de Oliveira Salazar', 'Mário Soares', 'Afonso Costa', 'O Marquês de Pombal'],
  [6, 'Como se chamava a polícia política do Estado Novo?', 'PIDE', 'GNR', 'PSP', 'ASAE'],
  [6, 'Que movimento de militares fez a revolução de 25 de Abril de 1974?', 'Movimento das Forças Armadas (MFA)', 'Legião Portuguesa', 'Mocidade Portuguesa', 'Carbonária'],
  [6, 'Que canção, passada na rádio, foi uma das senhas da revolução do 25 de Abril?', 'Grândola, Vila Morena', 'A Portuguesa', 'Barco Negro', 'Canção do Mar'],
  [6, 'Em que ano se realizaram as primeiras eleições livres com sufrágio universal em Portugal (Assembleia Constituinte)?', '1975', '1910', '1933', '1986'],
  [6, 'Em que ano foi aprovada a atual Constituição da República Portuguesa?', '1976', '1974', '1911', '1933'],

  // 7.º ano
  [7, 'Junto de que rio se desenvolveu a civilização egípcia?', 'Nilo', 'Tigre', 'Danúbio', 'Tejo'],
  [7, 'Como se chama a escrita dos antigos egípcios?', 'Hieroglífica', 'Cuneiforme', 'Alfabeto latino', 'Rúnica'],
  [7, 'Que civilização criou a escrita cuneiforme?', 'A mesopotâmica (Sumérios)', 'A egípcia', 'A grega', 'A romana'],
  [7, 'Em que cidade grega nasceu a democracia?', 'Atenas', 'Esparta', 'Tebas', 'Corinto'],
  [7, 'Quem tinha direitos de cidadão na Atenas antiga?', 'Os homens livres, filhos de pai e mãe atenienses', 'Todos os habitantes, incluindo escravos', 'Apenas as mulheres', 'Os estrangeiros (metecos)'],
  [7, 'Em honra de que deus se realizavam os Jogos Olímpicos na Antiguidade?', 'Zeus', 'Poseidon', 'Hades', 'Ares'],
  [7, 'Como se chamava a assembleia de todos os cidadãos de Atenas?', 'Eclésia', 'Senado', 'Fórum', 'Cortes'],
  [7, 'Como se chama a colina de Atenas onde fica o Pártenon?', 'Acrópole', 'Ágora', 'Coliseu', 'Capitólio'],
  [7, 'Segundo a lenda, quem fundou Roma?', 'Rómulo e Remo', 'Júlio César e Augusto', 'Péricles', 'Ulisses e Aquiles'],
  [7, 'Quem foi o primeiro imperador romano?', 'Augusto (Octávio)', 'Júlio César', 'Nero', 'Constantino'],
  [7, 'Que imperador romano permitiu a liberdade de culto aos cristãos com o Édito de Milão, em 313?', 'Constantino', 'Nero', 'Augusto', 'Calígula'],
  [7, 'Em que ano caiu o Império Romano do Ocidente?', '476', '1453', '711', '1143'],

  // 8.º ano
  [8, 'Quem desenvolveu a imprensa de caracteres móveis na Europa, por volta de 1450?', 'Gutenberg', 'Leonardo da Vinci', 'Galileu', 'Lutero'],
  [8, 'Quem pintou a Mona Lisa (Gioconda)?', 'Leonardo da Vinci', 'Miguel Ângelo', 'Rafael', 'Botticelli'],
  [8, 'Quem pintou o teto da Capela Sistina?', 'Miguel Ângelo', 'Leonardo da Vinci', 'Ticiano', 'Giotto'],
  [8, 'Que monge alemão iniciou a Reforma Protestante em 1517?', 'Martinho Lutero', 'João Calvino', 'Erasmo de Roterdão', 'Henrique VIII'],
  [8, 'Que tratado de 1494 dividiu o mundo a descobrir entre Portugal e Castela?', 'Tratado de Tordesilhas', 'Tratado de Windsor', 'Tratado de Zamora', 'Tratado de Alcanizes'],
  [8, 'Quem defendeu, num livro de 1543, que a Terra gira à volta do Sol?', 'Copérnico', 'Ptolomeu', 'Aristóteles', 'Newton'],
  [8, 'Como se chama o sistema político em que o rei concentra todos os poderes?', 'Absolutismo', 'Democracia', 'República', 'Liberalismo'],
  [8, 'Que rei de França ficou conhecido como "Rei-Sol"?', 'Luís XIV', 'Luís XVI', 'Napoleão', 'Carlos Magno'],
  [8, 'Em que ano começou a Revolução Francesa, com a tomada da Bastilha?', '1789', '1776', '1820', '1848'],
  [8, 'Que movimento do século XVIII defendia a razão, a liberdade e a tolerância?', 'Iluminismo', 'Renascimento', 'Romantismo', 'Barroco'],
  [8, 'Que filósofo defendeu a separação dos poderes legislativo, executivo e judicial?', 'Montesquieu', 'Voltaire', 'Rousseau', 'Descartes'],
  [8, 'Em que ano foi proclamada a independência dos Estados Unidos?', '1776', '1789', '1492', '1865'],
  [8, 'Que navegador português comandou, ao serviço de Espanha, a primeira viagem de circum-navegação (1519–1522)?', 'Fernão de Magalhães', 'Vasco da Gama', 'Pedro Álvares Cabral', 'Bartolomeu Dias'],

  // 9.º ano
  [9, 'Em que país começou a Revolução Industrial?', 'Grã-Bretanha', 'França', 'Portugal', 'Japão'],
  [9, 'Que máquina, aperfeiçoada por James Watt, foi essencial para a Revolução Industrial?', 'A máquina a vapor', 'O telefone', 'A lâmpada', 'O automóvel'],
  [9, 'Em que ano começou a Primeira Guerra Mundial?', '1914', '1939', '1918', '1905'],
  [9, 'Que acontecimento desencadeou a Primeira Guerra Mundial?', 'O assassinato do arquiduque Francisco Fernando em Sarajevo', 'A invasão da Polónia', 'O ataque a Pearl Harbor', 'A queda do Muro de Berlim'],
  [9, 'Em que país uma revolução levou os bolcheviques ao poder em 1917?', 'Rússia', 'Alemanha', 'China', 'Itália'],
  [9, 'Que acontecimento de 1929 provocou uma grave crise económica mundial?', 'O crash da Bolsa de Nova Iorque', 'A Revolução Russa', 'O fim da Segunda Guerra Mundial', 'A criação da ONU'],
  [9, 'Quem liderou a Itália fascista?', 'Mussolini', 'Hitler', 'Franco', 'Estaline'],
  [9, 'Que acontecimento marcou o início da Segunda Guerra Mundial, em 1939?', 'A invasão da Polónia pela Alemanha', 'O ataque a Pearl Harbor', 'O desembarque na Normandia', 'A bomba de Hiroxima'],
  [9, 'Em que ano terminou a Segunda Guerra Mundial?', '1945', '1939', '1918', '1950'],
  [9, 'Que muro, símbolo da Guerra Fria, caiu em 1989?', 'O Muro de Berlim', 'A Muralha da China', 'A Muralha de Adriano', 'O Muro das Lamentações'],
  [9, 'Que organização foi criada em 1945 para manter a paz mundial?', 'ONU', 'NATO', 'União Europeia', 'Sociedade das Nações'],
  [9, 'Em que ano começou a Guerra Colonial portuguesa, em Angola?', '1961', '1974', '1945', '1910'],
  [9, 'Que regime foi instituído em Portugal pela Constituição de 1933?', 'Estado Novo', 'Primeira República', 'Monarquia Constitucional', 'Democracia parlamentar'],

  // 10.º ano
  [10, 'Que estratego deu nome ao "século de ouro" de Atenas (século V a.C.)?', 'Péricles', 'Sólon', 'Clístenes', 'Alexandre Magno'],
  [10, 'Que reformador ateniense é considerado o fundador da democracia, com as reformas de 508/507 a.C.?', 'Clístenes', 'Péricles', 'Drácon', 'Temístocles'],
  [10, 'O que era o ostracismo na Atenas antiga?', 'O exílio de um cidadão, decidido por votação, durante 10 anos', 'Uma condenação à morte', 'Um imposto pago pelos metecos', 'Uma festa religiosa'],
  [10, 'Qual foi a primeira lei escrita de Roma, do século V a.C.?', 'A Lei das Doze Tábuas', 'O Código de Hamurabi', 'O Código Napoleónico', 'O Corpus Juris Civilis'],
  [10, 'Como se chama a difusão da língua e da cultura romanas nos territórios conquistados?', 'Romanização', 'Helenização', 'Feudalização', 'Mercantilismo'],
  [10, 'Como se chamava o laço de fidelidade entre um senhor e o seu vassalo, na Idade Média?', 'Contrato feudo-vassálico', 'Escravatura', 'Cidadania', 'Mercantilismo'],
  [10, 'Na sociedade medieval dividida em "os que oram, os que combatem e os que trabalham", quem orava?', 'O clero', 'A nobreza', 'O povo', 'A burguesia'],
  [10, 'O que eram os forais?', 'Cartas que definiam os direitos e deveres dos habitantes de um concelho', 'Moedas de ouro', 'Castelos de fronteira', 'Impostos sobre o sal'],
  [10, 'Em que ano D. Afonso Henriques conquistou Lisboa, com a ajuda de cruzados?', '1147', '1143', '1249', '1385'],
  [10, 'Que rei concluiu a conquista do Algarve, em 1249?', 'D. Afonso III', 'D. Dinis', 'D. Sancho II', 'D. Afonso Henriques'],
  [10, 'Que tratado de 1297 fixou as fronteiras entre Portugal e Castela?', 'Tratado de Alcanizes', 'Tratado de Tordesilhas', 'Tratado de Zamora', 'Tratado de Windsor'],
  [10, 'Que epidemia matou grande parte da população europeia em meados do século XIV?', 'A Peste Negra', 'A gripe espanhola', 'A varíola', 'A cólera'],

  // 11.º ano
  [11, 'Que concílio (1545–1563) organizou a Contrarreforma católica?', 'Concílio de Trento', 'Concílio de Niceia', 'Concílio Vaticano II', 'Concílio de Latrão'],
  [11, 'Que tribunal religioso foi instituído em Portugal em 1536?', 'A Inquisição (Santo Ofício)', 'A Real Mesa Censória', 'O Tribunal da Relação', 'As Cortes'],
  [11, 'Que doutrina económica defendia acumular metais preciosos e exportar mais do que importar?', 'Mercantilismo', 'Liberalismo económico', 'Socialismo', 'Fisiocracia'],
  [11, 'Que ministro de D. José I expulsou os Jesuítas de Portugal, em 1759?', 'O Marquês de Pombal', 'Mouzinho da Silveira', 'Fontes Pereira de Melo', 'Costa Cabral'],
  [11, 'Que filósofo escreveu "O Contrato Social" (1762)?', 'Rousseau', 'Locke', 'Hobbes', 'Voltaire'],
  [11, 'Em que ano foi aprovada a primeira Constituição portuguesa?', '1822', '1826', '1911', '1976'],
  [11, 'Que irmãos se enfrentaram na guerra civil portuguesa de 1832–1834?', 'D. Pedro e D. Miguel', 'D. Carlos e D. Manuel', 'D. João e D. Fernando', 'D. Afonso e D. Sancho'],
  [11, 'Como ficou conhecida a política de obras públicas (estradas, caminho de ferro) da segunda metade do século XIX em Portugal?', 'Fontismo', 'Pombalismo', 'Sidonismo', 'Salazarismo'],
  [11, 'Em que ano foi inaugurada a primeira linha de caminho de ferro em Portugal, entre Lisboa e o Carregado?', '1856', '1755', '1910', '1820'],
  [11, 'Que documento de 1789 proclamou que os homens nascem livres e iguais em direitos?', 'A Declaração dos Direitos do Homem e do Cidadão', 'A Magna Carta', 'O Bill of Rights', 'A Carta Constitucional'],
  [11, 'Que projeto colonial português foi travado pelo Ultimato britânico de 1890?', 'O Mapa Cor-de-Rosa', 'O Tratado de Tordesilhas', 'O Plano Marshall', 'A Carreira da Índia'],
  [11, 'Em que ano foram assassinados o rei D. Carlos e o príncipe herdeiro (Regicídio)?', '1908', '1910', '1890', '1926'],

  // 12.º ano
  [12, 'Que golpe militar pôs fim à Primeira República portuguesa?', 'O 28 de Maio de 1926', 'O 25 de Abril de 1974', 'O 5 de Outubro de 1910', 'O 25 de Novembro de 1975'],
  [12, 'Que general, candidato da oposição às presidenciais de 1958, ficou conhecido como "General sem Medo"?', 'Humberto Delgado', 'Óscar Carmona', 'António de Spínola', 'Costa Gomes'],
  [12, 'Quem substituiu Salazar na presidência do Conselho de Ministros, em 1968?', 'Marcelo Caetano', 'Américo Tomás', 'Mário Soares', 'António de Spínola'],
  [12, 'Que plano norte-americano ajudou a reconstruir a Europa Ocidental depois da Segunda Guerra Mundial?', 'Plano Marshall', 'Plano Schuman', 'New Deal', 'Plano Quinquenal'],
  [12, 'Que aliança militar foi criada em 1949, com Portugal entre os membros fundadores?', 'NATO (OTAN)', 'Pacto de Varsóvia', 'ONU', 'EFTA'],
  [12, 'Como se chamava a aliança militar do bloco soviético, criada em 1955?', 'Pacto de Varsóvia', 'NATO', 'COMECON', 'Kominform'],
  [12, 'Que crise de 1962 pôs os EUA e a URSS à beira de uma guerra nuclear?', 'A crise dos mísseis de Cuba', 'O bloqueio de Berlim', 'A Guerra da Coreia', 'A crise do Suez'],
  [12, 'Que antiga colónia portuguesa se tornou independente a 11 de novembro de 1975?', 'Angola', 'Moçambique', 'Cabo Verde', 'Guiné-Bissau'],
  [12, 'Em que ano começaram a circular as notas e moedas de euro em Portugal?', '2002', '1999', '1986', '2008'],
  [12, 'Que tratado de 1992 criou a União Europeia?', 'Tratado de Maastricht', 'Tratado de Roma', 'Tratado de Lisboa', 'Tratado de Nice'],
  [12, 'Que tratado de 1957 criou a Comunidade Económica Europeia?', 'Tratado de Roma', 'Tratado de Maastricht', 'Tratado de Lisboa', 'Tratado de Versalhes'],
  [12, 'Quem foi o primeiro Presidente da República eleito por sufrágio universal depois do 25 de Abril, em 1976?', 'Ramalho Eanes', 'Mário Soares', 'António de Spínola', 'Costa Gomes'],
];

export const QUESTIONS = RAW.map(([grade, q, ...opts], id) => ({ id, grade, q, answer: opts[0], options: opts }));

// Ano de escolaridade a partir da idade (6 anos → 1.º ano … 17 ou mais → 12.º ano)
export function gradeForAge(age) {
  return Math.max(1, Math.min(12, Math.round(age) - 5));
}

// Escolhe uma pergunta do ano do jogador; se já não houver, procura nos anos vizinhos
export function pickQuestion(grade, used, rand = Math.random) {
  for (let delta = 0; delta < 12; delta++) {
    for (const g of delta === 0 ? [grade] : [grade - delta, grade + delta]) {
      const pool = QUESTIONS.filter((q) => q.grade === g && !used.has(q.id));
      if (pool.length) {
        const q = pool[Math.floor(rand() * pool.length)];
        used.add(q.id);
        const options = [...q.options];
        for (let i = options.length - 1; i > 0; i--) {
          const j = Math.floor(rand() * (i + 1));
          [options[i], options[j]] = [options[j], options[i]];
        }
        return { ...q, options };
      }
    }
  }
  used.clear();
  return pickQuestion(grade, used, rand);
}
