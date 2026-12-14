// Perguntas por ano de escolaridade (1.º ao 12.º ano): História, Ciências e Filosofia (10.º–12.º).
// Formato: [ano, pergunta, resposta certa, errada, errada, errada]
const HISTORIA = [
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

  // — mais perguntas —
  [1, 'Em que país vivemos?', 'Portugal', 'Espanha', 'França', 'Brasil'],
  [1, 'Que animal aparece no símbolo do Galo de Barcelos?', 'Um galo', 'Uma águia', 'Um touro', 'Um peixe'],
  [2, 'Que rei mandou construir muitos castelos e é chamado "o Lavrador"?', 'D. Dinis', 'D. Sebastião', 'D. Pedro I', 'D. João II'],
  [2, 'Em que cidade nasceu, segundo a tradição, Portugal como reino independente?', 'Guimarães', 'Faro', 'Viseu', 'Aveiro'],
  [3, 'Que navegador português comandou a primeira expedição que chegou por mar à Índia?', 'Vasco da Gama', 'Pedro Álvares Cabral', 'Bartolomeu Dias', 'Gil Eanes'],
  [3, 'Como se chama o mosteiro em Lisboa ligado aos Descobrimentos e a Vasco da Gama?', 'Mosteiro dos Jerónimos', 'Mosteiro da Batalha', 'Convento de Mafra', 'Sé de Braga'],
  [4, 'Em que século foram os Descobrimentos portugueses?', 'Séculos XV e XVI', 'Século X', 'Século XIX', 'Século XX'],
  [4, 'Que rei é conhecido como "o Venturoso"?', 'D. Manuel I', 'D. João I', 'D. Dinis', 'D. Pedro II'],
  [5, 'Que civilização construiu as pirâmides do Egito?', 'Os egípcios', 'Os romanos', 'Os gregos', 'Os persas'],
  [5, 'Como se chama o sistema de escrita dos antigos egípcios?', 'Hieróglifos', 'Cuneiforme', 'Alfabeto latino', 'Runas'],
  [6, 'Que cidade grega foi famosa por inventar a democracia?', 'Atenas', 'Esparta', 'Tebas', 'Corinto'],
  [6, 'Quem foi o primeiro imperador de Roma?', 'Augusto', 'Júlio César', 'Nero', 'Constantino'],
  [7, 'Em que ano caiu o Império Romano do Ocidente?', '476', '1453', '800', '1066'],
  [7, 'Que instituição dominava a vida medieval com castelos e camponeses ligados à terra?', 'O feudalismo', 'O capitalismo', 'O comunismo', 'A democracia'],
  [8, 'Que invenção de Gutenberg, no século XV, difundiu o conhecimento na Europa?', 'A imprensa de tipos móveis', 'A pólvora', 'A bússola', 'O telescópio'],
  [8, 'Que movimento cultural dos séculos XIV–XVI valorizou o Humanismo e a Antiguidade clássica?', 'O Renascimento', 'O Iluminismo', 'O Romantismo', 'O Barroco'],
  [9, 'Em que ano começou a Revolução Francesa?', '1789', '1848', '1914', '1815'],
  [9, 'Que guerra opôs os Aliados e as Potências Centrais entre 1914 e 1918?', 'A Primeira Guerra Mundial', 'A Guerra dos Cem Anos', 'A Guerra Fria', 'A Segunda Guerra Mundial'],
  [10, 'Que regime governou Portugal entre 1933 e 1974?', 'O Estado Novo', 'A Primeira República', 'A Monarquia Constitucional', 'A Regeneração'],
  [10, 'Que tratado pôs fim à Primeira Guerra Mundial, em 1919?', 'Tratado de Versalhes', 'Tratado de Tordesilhas', 'Tratado de Utreque', 'Tratado de Viena'],
  [11, 'Que acontecimento de 1989 simbolizou o fim da divisão da Europa na Guerra Fria?', 'A queda do Muro de Berlim', 'A Revolução de Outubro', 'O desembarque na Normandia', 'A crise dos mísseis de Cuba'],
  [11, 'Quem foi o líder da União Soviética que lançou a Perestroika e a Glasnost?', 'Mikhail Gorbachev', 'Estaline', 'Lenine', 'Brejnev'],
  [12, 'Em que ano ocorreu o Pacto Molotov–Ribbentrop entre a Alemanha nazi e a URSS?', '1939', '1914', '1945', '1929'],
  [12, 'Que plano norte-americano ajudou a reconstruir a Europa Ocidental após 1945?', 'O Plano Marshall', 'O Plano Schlieffen', 'A Doutrina Monroe', 'O New Deal'],
];

const CIENCIAS = [
  [1, 'Quantas patas tem uma aranha?', '8', '6', '4', '10'],
  [1, 'Qual destes animais põe ovos?', 'A galinha', 'A vaca', 'O cão', 'O gato'],
  [1, 'Qual destes é um fruto?', 'A maçã', 'A cenoura', 'A alface', 'A batata'],
  [1, 'Que órgão usamos para ouvir?', 'Os ouvidos', 'Os olhos', 'O nariz', 'A língua'],
  [1, 'Em que estação do ano caem as folhas de muitas árvores?', 'Outono', 'Verão', 'Primavera', 'Inverno'],
  [1, 'De onde vem o mel?', 'Das abelhas', 'Das vacas', 'Das galinhas', 'Das árvores'],
  [2, 'Que astro nos dá luz e calor durante o dia?', 'O Sol', 'A Lua', 'Marte', 'Uma estrela cadente'],
  [2, 'O que acontece à água quando congela?', 'Transforma-se em gelo', 'Transforma-se em vapor', 'Desaparece', 'Fica quente'],
  [2, 'Como se chama um animal que só come plantas?', 'Herbívoro', 'Carnívoro', 'Omnívoro', 'Insetívoro'],
  [2, 'Quantos dentes de leite tem uma criança?', '20', '32', '10', '28'],
  [2, 'Que parte da planta fica normalmente debaixo da terra?', 'A raiz', 'A flor', 'A folha', 'O fruto'],
  [2, 'De que precisam as plantas para fazer o seu alimento?', 'De luz, água e ar', 'Só de escuridão', 'De leite', 'De areia'],
  [3, 'Qual é o maior planeta do Sistema Solar?', 'Júpiter', 'Terra', 'Marte', 'Vénus'],
  [3, 'Quanto tempo demora a Terra a dar uma volta completa ao Sol?', 'Cerca de um ano', 'Um dia', 'Um mês', 'Uma semana'],
  [3, 'A que temperatura ferve a água, ao nível do mar?', '100 °C', '0 °C', '50 °C', '200 °C'],
  [3, 'Que órgão bombeia o sangue pelo corpo?', 'O coração', 'Os pulmões', 'O estômago', 'O cérebro'],
  [3, 'Qual destes materiais é atraído por um íman?', 'Ferro', 'Madeira', 'Plástico', 'Vidro'],
  [3, 'Que gás o nosso corpo produz e deita fora quando expiramos?', 'Dióxido de carbono', 'Hélio', 'Hidrogénio', 'Ozono'],
  [4, 'Qual é o planeta mais próximo do Sol?', 'Mercúrio', 'Vénus', 'Terra', 'Marte'],
  [4, 'O que provoca o dia e a noite?', 'A rotação da Terra sobre si mesma', 'A volta da Terra à volta do Sol', 'As nuvens', 'A Lua a tapar o Sol'],
  [4, 'Como se chamam os animais que têm coluna vertebral?', 'Vertebrados', 'Invertebrados', 'Insetos', 'Moluscos'],
  [4, 'Qual destas é uma fonte de energia renovável?', 'O vento', 'O petróleo', 'O carvão', 'O gás natural'],
  [4, 'Em que estado físico está o vapor de água?', 'Gasoso', 'Sólido', 'Líquido', 'Nenhum'],
  [4, 'Que osso protege o cérebro?', 'O crânio', 'O fémur', 'As costelas', 'A tíbia'],
  [5, 'Que gás as plantas libertam durante a fotossíntese?', 'Oxigénio', 'Dióxido de carbono', 'Azoto', 'Hélio'],
  [5, 'Qual é o gás mais abundante no ar?', 'Azoto (nitrogénio)', 'Oxigénio', 'Dióxido de carbono', 'Árgon'],
  [5, 'Como se chama a camada sólida mais externa da Terra?', 'Crosta', 'Manto', 'Núcleo externo', 'Núcleo interno'],
  [5, 'Que tipo de rocha é o granito?', 'Magmática', 'Sedimentar', 'Metamórfica', 'Orgânica'],
  [5, 'Com que alimentam os mamíferos as suas crias?', 'Com leite', 'Com sementes', 'Com insetos', 'Com néctar'],
  [5, 'Como se chama a transformação de uma lagarta em borboleta?', 'Metamorfose', 'Fotossíntese', 'Germinação', 'Evaporação'],
  [6, 'Onde começa a digestão?', 'Na boca', 'No estômago', 'No intestino delgado', 'No fígado'],
  [6, 'Em que órgãos se fazem as trocas de oxigénio e dióxido de carbono com o sangue?', 'Nos pulmões', 'No coração', 'No estômago', 'Nos rins'],
  [6, 'Que células do sangue transportam o oxigénio?', 'Glóbulos vermelhos', 'Glóbulos brancos', 'Plaquetas', 'Neurónios'],
  [6, 'Que medicamento combate infeções causadas por bactérias?', 'Antibiótico', 'Analgésico', 'Anti-histamínico', 'Laxante'],
  [6, 'Como se chama o transporte do pólen de uma flor para outra?', 'Polinização', 'Germinação', 'Fotossíntese', 'Transpiração'],
  [6, 'Que órgãos filtram o sangue e produzem a urina?', 'Os rins', 'O fígado', 'O baço', 'O pâncreas'],
  [7, 'Que cientista propôs a teoria da deriva continental?', 'Alfred Wegener', 'Charles Darwin', 'Isaac Newton', 'Galileu'],
  [7, 'Como se chamava o supercontinente que existiu há cerca de 250 milhões de anos?', 'Pangeia', 'Atlântida', 'Lemúria', 'Eurásia'],
  [7, 'O que são fósseis?', 'Restos ou vestígios de seres vivos preservados nas rochas', 'Rochas vulcânicas', 'Cristais de sal', 'Meteoritos'],
  [7, 'Qual é a unidade de energia no Sistema Internacional?', 'Joule', 'Watt', 'Newton', 'Volt'],
  [7, 'Quanto tempo demora a luz do Sol a chegar à Terra?', 'Cerca de 8 minutos', 'Cerca de 1 segundo', 'Cerca de 1 dia', 'Cerca de 1 ano'],
  [7, 'Como se chama uma mistura em que não se distinguem os componentes, como água com açúcar dissolvido?', 'Mistura homogénea', 'Mistura heterogénea', 'Substância elementar', 'Composto'],
  [8, 'Num ecossistema, como se chamam os seres que produzem o seu próprio alimento?', 'Produtores', 'Consumidores', 'Decompositores', 'Predadores'],
  [8, 'Qual é a velocidade aproximada do som no ar?', '340 m/s', '300 000 km/s', '3 m/s', '34 000 m/s'],
  [8, 'Que tipo de lente corrige a miopia?', 'Divergente', 'Convergente', 'Plana', 'Espelhada'],
  [8, 'Qual é a fórmula química da água?', 'H₂O', 'CO₂', 'O₂', 'NaCl'],
  [8, 'Uma solução com pH igual a 7 (a 25 °C) é:', 'Neutra', 'Ácida', 'Básica', 'Salgada'],
  [8, 'Como se chama a reação de um combustível com o oxigénio que liberta energia?', 'Combustão', 'Fotossíntese', 'Fermentação', 'Evaporação'],
  [9, 'Qual é a unidade de força no Sistema Internacional?', 'Newton', 'Joule', 'Watt', 'Pascal'],
  [9, 'Qual é a carga elétrica do eletrão?', 'Negativa', 'Positiva', 'Neutra', 'Depende do átomo'],
  [9, 'Qual é o símbolo químico do sódio?', 'Na', 'So', 'S', 'Sd'],
  [9, 'Segundo a lei de Ohm, a resistência elétrica é igual a:', 'Tensão a dividir pela corrente (R = U / I)', 'Corrente vezes tensão', 'Potência a dividir pelo tempo', 'Tensão mais corrente'],
  [9, 'Onde se encontra a maior parte do ADN de uma célula humana?', 'No núcleo', 'Na membrana', 'Nos ribossomas', 'Fora da célula'],
  [9, 'Que hormona produzida pelo pâncreas faz baixar a glicose no sangue?', 'Insulina', 'Adrenalina', 'Testosterona', 'Melatonina'],
  [9, 'Como se chama cada coluna da Tabela Periódica?', 'Grupo', 'Período', 'Isótopo', 'Ião'],
  [10, 'Qual é a unidade básica estrutural e funcional dos seres vivos?', 'A célula', 'O átomo', 'O tecido', 'O órgão'],
  [10, 'Que organelo produz a maior parte do ATP da célula?', 'Mitocôndria', 'Cloroplasto', 'Ribossoma', 'Lisossoma'],
  [10, 'Que tipo de limite entre placas tectónicas origina as dorsais oceânicas?', 'Divergente', 'Convergente', 'Transformante', 'Passivo'],
  [10, 'Que escala mede a magnitude de um sismo?', 'Escala de Richter', 'Escala de Beaufort', 'Escala de Mohs', 'Escala de Kelvin'],
  [10, 'O número atómico de um elemento indica o número de:', 'Protões', 'Neutrões', 'Eletrões de valência', 'Nucleões'],
  [10, 'A Primeira Lei da Termodinâmica é uma lei de conservação de quê?', 'Da energia', 'Da massa', 'Da carga elétrica', 'Do volume'],
  [11, 'Em que fase da mitose os cromossomas se alinham no plano equatorial?', 'Metáfase', 'Prófase', 'Anáfase', 'Telófase'],
  [11, 'Quem propôs a teoria da evolução por seleção natural?', 'Charles Darwin', 'Lamarck', 'Mendel', 'Pasteur'],
  [11, 'Que tipo de rocha se forma pela deposição e compactação de sedimentos?', 'Sedimentar', 'Magmática', 'Metamórfica', 'Vulcânica'],
  [11, 'Segundo a Segunda Lei de Newton, a força resultante é igual a:', 'Massa × aceleração', 'Massa × velocidade', 'Massa ÷ aceleração', 'Massa + aceleração'],
  [11, 'As células resultantes da meiose têm, em relação à célula inicial:', 'Metade do número de cromossomas', 'O dobro dos cromossomas', 'O mesmo número de cromossomas', 'Nenhum cromossoma'],
  [11, 'Qual é o valor aproximado da aceleração da gravidade à superfície da Terra?', '9,8 m/s²', '1 m/s²', '98 m/s²', '3,7 m/s²'],
  [12, 'Quem descobriu as leis da hereditariedade estudando ervilheiras?', 'Gregor Mendel', 'Charles Darwin', 'James Watson', 'Louis Pasteur'],
  [12, 'Quem descreveu a estrutura em dupla hélice do ADN, em 1953?', 'Watson e Crick', 'Mendel e Darwin', 'Marie Curie', 'Pasteur e Koch'],
  [12, 'Que base azotada existe no ARN mas não no ADN?', 'Uracilo', 'Timina', 'Adenina', 'Guanina'],
  [12, 'Qual é o valor aproximado da velocidade da luz no vazio?', '300 000 km/s', '340 m/s', '30 000 km/s', '3 000 000 km/s'],
  [12, 'Que cientista formulou a equação E = mc²?', 'Albert Einstein', 'Isaac Newton', 'Niels Bohr', 'Max Planck'],
  [12, 'Numa ligação covalente, os átomos partilham:', 'Eletrões', 'Protões', 'Neutrões', 'Núcleos'],

  // — mais perguntas —
  [1, 'De que cor são normalmente as folhas das árvores na primavera?', 'Verdes', 'Azuis', 'Roxas', 'Pretas'],
  [1, 'Quantos sentidos tem o ser humano?', '5', '2', '3', '10'],
  [2, 'Qual destes animais é um mamífero?', 'O golfinho', 'O tubarão', 'A truta', 'O polvo'],
  [2, 'De que precisam as plantas para crescer?', 'Luz, água e ar', 'Só de açúcar', 'Só de gelo', 'Só de sombra'],
  [3, 'Em que estado está a água no gelo?', 'Sólido', 'Líquido', 'Gasoso', 'Plasma'],
  [3, 'Que planeta é conhecido como o planeta vermelho?', 'Marte', 'Vénus', 'Júpiter', 'Mercúrio'],
  [4, 'Qual destes é um órgão que bombeia o sangue?', 'O coração', 'O pulmão', 'O estômago', 'O rim'],
  [4, 'Que estação do ano é a mais quente no hemisfério norte?', 'O verão', 'O inverno', 'O outono', 'A primavera'],
  [5, 'Como se chama a mudança do estado líquido para o gasoso?', 'Evaporação', 'Solidificação', 'Fusão', 'Condensação'],
  [5, 'Que gás as plantas absorvem para fazer a fotossíntese?', 'Dióxido de carbono', 'Oxigénio', 'Azoto', 'Hélio'],
  [6, 'Qual é o menor osso do corpo humano?', 'O estribo, no ouvido', 'O fémur', 'O rádio', 'A rótula'],
  [6, 'Que camada da Terra fica entre a crosta e o núcleo?', 'O manto', 'A atmosfera', 'A hidrosfera', 'A litosfera'],
  [7, 'Qual é o símbolo químico do sódio?', 'Na', 'S', 'So', 'Sd'],
  [7, 'Quantos cromossomas tem uma célula humana normal?', '46', '23', '48', '44'],
  [8, 'Qual é a fórmula química da água?', 'H2O', 'CO2', 'O2', 'NaCl'],
  [8, 'Qual é a unidade SI de força?', 'O newton', 'O joule', 'O watt', 'O pascal'],
  [9, 'Que lei diz que a força é igual à massa vezes a aceleração?', 'Segunda lei de Newton', 'Lei de Ohm', 'Lei de Hooke', 'Primeira lei de Newton'],
  [9, 'Que partícula do átomo tem carga elétrica negativa?', 'O eletrão', 'O protão', 'O neutrão', 'O fotão'],
  [10, 'Qual é o pH de uma solução neutra a 25 °C?', '7', '0', '14', '1'],
  [10, 'Que organelo da célula é responsável pela respiração celular?', 'A mitocôndria', 'O ribossoma', 'O núcleo', 'O lisossoma'],
  [11, 'Que molécula transporta a informação genética na maioria dos seres vivos?', 'O ADN', 'A glicose', 'A hemoglobina', 'A insulina'],
  [11, 'Qual é o valor aproximado da velocidade da luz no vácuo?', '300 000 km/s', '3000 km/s', '30 000 km/s', '3 000 000 km/s'],
  [12, 'Que princípio diz que não se pode conhecer ao mesmo tempo a posição e o momento de uma partícula com precisão total?', 'Princípio da Incerteza de Heisenberg', 'Princípio de Pauli', 'Princípio de Arquimedes', 'Princípio de Le Chatelier'],
  [12, 'Que tipo de reação liberta energia para o meio?', 'Exotérmica', 'Endotérmica', 'Isotérmica', 'Catalítica'],
];

const FILOSOFIA = [
  [10, 'Que palavra de origem grega significa "amor à sabedoria"?', 'Filosofia', 'Democracia', 'Teologia', 'Retórica'],
  [10, 'A que filósofo grego se atribui a frase "Só sei que nada sei"?', 'Sócrates', 'Platão', 'Aristóteles', 'Tales de Mileto'],
  [10, 'Que filósofo defendeu uma ética do dever, baseada no imperativo categórico?', 'Kant', 'Stuart Mill', 'Aristóteles', 'Nietzsche'],
  [10, 'Para o utilitarismo de Stuart Mill, uma ação é correta se:', 'Promover a maior felicidade para o maior número', 'For feita por dever', 'Seguir a tradição', 'For ordenada pelo Estado'],
  [10, 'Quem propôs a "posição original" e o "véu de ignorância" na sua teoria da justiça?', 'John Rawls', 'Robert Nozick', 'Thomas Hobbes', 'Platão'],
  [10, 'Como se chama o problema de saber se as nossas ações são livres ou determinadas?', 'O problema do livre-arbítrio', 'O problema da indução', 'O problema do mal', 'O problema da demarcação'],
  [10, 'O relativismo moral defende que:', 'O certo e o errado dependem da cultura ou do indivíduo', 'Há verdades morais universais', 'Só as consequências importam', 'Não existe qualquer moral'],
  [10, 'Num argumento dedutivo válido com premissas verdadeiras, a conclusão é:', 'Necessariamente verdadeira', 'Provavelmente verdadeira', 'Necessariamente falsa', 'Impossível de avaliar'],
  [10, 'Como se chama a falácia que ataca a pessoa em vez do seu argumento?', 'Ad hominem', 'Apelo à autoridade', 'Falso dilema', 'Petição de princípio'],
  [11, 'Que filósofo escreveu "Penso, logo existo"?', 'Descartes', 'Hume', 'Locke', 'Kant'],
  [11, 'Para Hume, todas as nossas ideias derivam de:', 'Impressões (da experiência)', 'Ideias inatas', 'Revelação divina', 'Razão pura'],
  [11, 'Que filósofo da ciência propôs o critério da falsificabilidade?', 'Karl Popper', 'Thomas Kuhn', 'Descartes', 'Francis Bacon'],
  [11, 'Como chamou Thomas Kuhn às grandes mudanças na ciência?', 'Mudanças de paradigma', 'Falsificações', 'Induções', 'Dogmas'],
  [11, 'Que filósofo apresentou o problema da indução?', 'David Hume', 'Descartes', 'Platão', 'Santo Agostinho'],
  [11, 'Como se chama a corrente que defende que o conhecimento assenta sobretudo na razão?', 'Racionalismo', 'Empirismo', 'Ceticismo', 'Pragmatismo'],
  [11, 'Como se chama o processo de pôr tudo em dúvida usado por Descartes para encontrar uma certeza?', 'Dúvida metódica', 'Fé', 'Indução', 'Senso comum'],
  [11, 'Que ramo da filosofia estuda o conhecimento?', 'Epistemologia', 'Estética', 'Ética', 'Lógica'],
  [12, 'Na Alegoria da Caverna, a que corresponde o mundo das sombras?', 'Ao mundo sensível das aparências', 'Ao mundo das Ideias', 'À sabedoria', 'À justiça'],
  [12, 'Para Aristóteles, como se alcança a felicidade (eudaimonia)?', 'Com uma vida virtuosa, guiada pela razão', 'Com prazeres imediatos', 'Com riqueza', 'Com obediência cega'],
  [12, 'Que filósofo escreveu o Leviatã e defendeu um Estado forte para evitar a "guerra de todos contra todos"?', 'Thomas Hobbes', 'Rousseau', 'John Locke', 'Karl Marx'],
  [12, 'Que filósofo escreveu "Deus está morto"?', 'Nietzsche', 'Kant', 'Sartre', 'Descartes'],
  [12, 'Para o existencialismo de Sartre, a existência precede a:', 'Essência', 'Razão', 'Liberdade', 'Morte'],
  [12, 'Que filósofo, de família judaica portuguesa, escreveu a Ética no século XVII?', 'Espinosa', 'Descartes', 'Leibniz', 'Pascal'],
  [12, 'Que ramo da filosofia estuda o belo e a arte?', 'Estética', 'Ética', 'Lógica', 'Metafísica'],

  // — mais perguntas —
  [10, 'Quem é considerado o pai da filosofia ocidental com o método de perguntas e respostas?', 'Sócrates', 'Aristóteles', 'Descartes', 'Hume'],
  [10, 'Que filósofo grego fundou a Academia, em Atenas?', 'Platão', 'Epicuro', 'Zenão', 'Tales'],
  [11, 'Quem escreveu a "Crítica da Razão Pura"?', 'Kant', 'Hegel', 'Locke', 'Hume'],
  [11, 'Que frase é atribuída a Descartes?', 'Penso, logo existo', 'Só sei que nada sei', 'O homem é a medida de todas as coisas', 'Deus está morto'],
  [12, 'Que filósofo defendeu o "contrato social" na obra com esse nome, em 1762?', 'Rousseau', 'Hobbes', 'Locke', 'Marx'],
  [12, 'Para Aristóteles, o ser humano é por natureza um animal:', 'Político', 'Solitário', 'Racional e imortal', 'Divino'],
];

export const SUBJECTS = { historia: 'História', ciencias: 'Ciências', filosofia: 'Filosofia' };

export const QUESTIONS = [
  ...HISTORIA.map((r) => ['historia', ...r]),
  ...CIENCIAS.map((r) => ['ciencias', ...r]),
  ...FILOSOFIA.map((r) => ['filosofia', ...r]),
].map(([subject, grade, q, ...opts], id) => ({ id, subject, grade, q, answer: opts[0], options: opts }));

// Ano de escolaridade a partir da idade (6 anos → 1.º ano … 17 ou mais → 12.º ano)
export function gradeForAge(age) {
  return Math.max(1, Math.min(12, Math.round(age) - 5));
}

// Escolhe uma pergunta do ano do jogador, sorteando primeiro a disciplina
// (História, Ciências e, do 10.º ano em diante, Filosofia); se já não houver, procura nos anos vizinhos
export function pickQuestion(grade, used, rand = Math.random) {
  for (let delta = 0; delta < 12; delta++) {
    for (const g of delta === 0 ? [grade] : [grade - delta, grade + delta]) {
      const all = QUESTIONS.filter((q) => q.grade === g && !used.has(q.id));
      if (all.length) {
        const subjects = [...new Set(all.map((q) => q.subject))];
        const subject = subjects[Math.floor(rand() * subjects.length)];
        const pool = all.filter((q) => q.subject === subject);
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
