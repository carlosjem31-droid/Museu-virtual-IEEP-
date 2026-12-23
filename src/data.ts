import { Artifact, Testimonial, Milestone, VirtualRoom } from './types';

export const TIMELINE_PRESENTATION_DEFAULTS = {
  title: 'Linha do Tempo: 155 Anos de Educação',
  subtitle: 'Navegue pelas principais efemérides históricas do Instituto de Educação do Estado do Pará. Dos primeiros decretos imperiais de outorga escolar ao renascimento tecnológico moderno. Clique em qualquer marco cronológico para abrir suas memórias correspondentes.'
};

export const CURRENT_DIRECTOR_DEFAULTS = {
  name: 'Prof. Jorge Andrade',
  role: 'Diretor Geral do IEEP',
  title: 'Diretor do Instituto de Educação do Estado do Pará (IEEP)',
  bio: 'Educador e gestor público, atua como Diretor do Instituto de Educação do Estado do Pará (IEEP), uma das mais tradicionais instituições de ensino da Amazônia. É responsável pela gestão das modalidades de Ensino Médio e Educação Profissional Técnica, promovendo ações voltadas à qualidade do ensino, à formação integral dos estudantes e ao fortalecimento da educação pública.\n\nSua atuação está direcionada ao desenvolvimento de práticas educacionais inovadoras, à valorização da memória institucional e ao incentivo à formação de professores e profissionais técnicos, contribuindo para a integração entre tradição, conhecimento e desenvolvimento social no estado do Pará.',
  image: ''
};

export const INITIAL_ARTIFACTS: Artifact[] = [
  
];

export const INITIAL_TESTIMONIALS: Testimonial[] = [
  {
    id: 'test-1',
    author: 'Raimundo Ferreira',
    tag: 'Turma de 1974',
    quote: 'Lembro-me das manhãs frias atravessando o pátio central. O IEEP não foi apenas uma escola, foi onde descobri que o Pará era imenso e cheio de histórias. Ver esse museu hoje é como rever um velho amigo...',
    status: 'pending',
    date: '22/05/2026'
  },
  {
    id: 'test-2',
    author: 'Ana Lúcia Silva',
    tag: 'Ex-Professora (1985-2010)',
    quote: 'Minhas melhores lembranças estão na biblioteca. A preservação desses móveis e dos livros raros é um serviço essencial para a nossa identidade cultural amazônica.',
    status: 'pending',
    date: '21/05/2026'
  },
  {
    id: 'test-3',
    author: 'José Augusto Mendes',
    tag: 'Turma de 1959',
    quote: 'Os laboratórios de ciências eram extraordinários, cheios de tubos de ensaio de bronze e lupas alemãs. Aquilo aguçou minha curiosidade para sempre!',
    status: 'approved',
    date: '10/04/2024'
  },
  {
    id: 'test-4',
    author: 'Maria de Fátima Lima',
    tag: 'Ex-Diretora (1998-2004)',
    quote: 'Cuidar do tombamento do prédio central foi nossa maior vitória. A arquitetura neoclássica do IEEP é um patrimônio do Brasil.',
    status: 'approved',
    date: '19/03/2024'
  }
];

export const TIMELINE_MILESTONES: Milestone[] = [
  {
    year: '1871',
    title: 'Fundação da Escola Normal',
    tag: 'LINHA DO TEMPO — IEEP 155 ANOS',
    desc: 'Criação da Escola Normal do Pará durante o período imperial brasileiro, com a missão de formar professores para o ensino primário.',
    img: '',
    quote: 'Acervo sugerido: Decreto de criação; Fotografias antigas; Primeiros registros escolares.'
  },
  {
    year: 'Séc. XIX',
    title: 'Educadores da Amazônia',
    tag: 'LINHA DO TEMPO — IEEP 155 ANOS',
    desc: 'A instituição passa a ser referência regional na formação de professores, expandindo paulatinamente o impacto da educação pública da região.',
    img: '',
    quote: 'Destaques: Crescimento da educação pública; Formação docente feminina; Expansão do ensino normal.'
  },
  {
    year: '1920',
    title: 'Modernização Educacional',
    tag: 'LINHA DO TEMPO — IEEP 155 ANOS',
    desc: 'O instituto acompanha as reformas educacionais brasileiras, implementando novos ideais didáticos no cotidiano das turmas na Belle Époque.',
    img: '',
    quote: 'Acervo: Uniformes antigos; Cadernos; Fotografias de turmas; Livros pedagógicos históricos.'
  },
  {
    year: '1930-40',
    title: 'Consolidação Nacional',
    tag: 'LINHA DO TEMPO — IEEP 155 ANOS',
    desc: 'A escola fortalece intensamente sua relevância no cenário educacional paraense e o seu vigor intelectual.',
    img: '',
    quote: 'Destaques: Eventos cívicos marcantes; Formação de professoras; Participação cultural ativa.'
  },
  {
    year: '1950',
    title: 'Expansão Estrutural',
    tag: 'LINHA DO TEMPO — IEEP 155 ANOS',
    desc: 'Ampliação do suntuoso prédio histórico neoclássico e modernização vigorosa dos gabinetes e espaços pedagógicos gerais.',
    img: '',
    quote: 'Acervo: Plantas arquitetônicas estruturais; Fotografias do prédio; Registros administrativos históricos.'
  },
  {
    year: '1960-70',
    title: 'Transformações',
    tag: 'LINHA DO TEMPO — IEEP 155 ANOS',
    desc: 'Grandes mudanças curriculares e adaptação de diretrizes às novas políticas educacionais instauradas em todo o território nacional.',
    img: '',
    quote: 'Destaques: Novas metodologias científicas; Expansão do ensino médio; Ampla gama de projetos educacionais.'
  },
  {
    year: '1980',
    title: 'Movimento Estudantil',
    tag: 'LINHA DO TEMPO — IEEP 155 ANOS',
    desc: 'O IEEP fortalece de maneira intensa as atividades culturais coletivas, torneios esportivos expressivos e conselhos estudantis.',
    img: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800',
    quote: 'Acervo: Jornais estudantis independentes; Fotografias de assembleias; Troféus e medalhas.'
  },
  {
    year: '1990',
    title: 'Tecnologia e Cursos',
    tag: 'LINHA DO TEMPO — IEEP 155 ANOS',
    desc: 'Introdução gradual e pioneira de gabinetes de informática no cotidiano da escola para otimizar o ensino e práticas docentes.',
    img: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800',
    quote: 'Destaques: Implantação de laboratórios de informática; Práticas de aprendizagem; Digitalização inicial de registros.'
  },
  {
    year: '2000',
    title: 'Ensino Técnico',
    tag: 'LINHA DO TEMPO — IEEP 155 ANOS',
    desc: 'Firme consolidação de novos cursos de educação profissional de nível médio para a capacitação estudantil integrada.',
    img: '',
    quote: 'Acervo: Relatórios de projetos escolares; Feiras científicas; Trabalhos acadêmicos de ex-alunos.'
  },
  {
    year: '2020',
    title: 'Ensino e Pandemia',
    tag: 'LINHA DO TEMPO — IEEP 155 ANOS',
    desc: 'Rápida e ágil adaptação ao ensino remoto de emergência devido às restrições sociais globais, por meio de plataformas digitais.',
    img: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800',
    quote: 'Destaques: Aulas online integradas; Plataformas virtuais didáticas; Projetos de inclusão e acesso tecnológico.'
  },
  {
    year: '2026',
    title: 'Preservação 155 Anos',
    tag: 'LINHA DO TEMPO — IEEP 155 ANOS',
    desc: 'Consolidação de 155 Anos de Legado do IEEP na Amazônia, inaugurando o grandioso Museu Digital do Acervo Histórico Escolar.',
    img: '',
    quote: 'Destaques: Preservação histórica ativa; Acervo digital geral; Depoimentos de ex-alunos; Valorização da educação amazônica.'
  }
];

export const VIRTUAL_ROOMS: VirtualRoom[] = [
  {
    id: 'vr-1',
    name: 'Salão de Atos',
    category: 'espaço solene',
    image: 'http://pub-61ac65cf37d740a2876a15d625b0936c.r2.dev/ieep-imagens/imagens-site/678b37ee-0aa3-4fdb-a8cc-d61de038129f.png',
    description: 'Agora visitando: Salão de Atos. Amplo pátio solene adornado com tetos talhados em madeiras históricas nobres e janelas em arco neoclássico que iluminam a tradição acadêmica.',
    hotspots: [
      { top: '30%', left: '45%', name: 'Auditório Nobre', yaw: 10, pitch: 12 },
      { top: '60%', left: '25%', name: 'Biblioteca Centenária', yaw: -140, pitch: -8 },
      { top: '55%', left: '70%', name: 'Escadaria de Acesso ao 2º Pavimento', yaw: 85, pitch: -10 }
    ],
    historicalImage: 'pub-61ac65cf37d740a2876a15d625b0936c.r2.dev/ieep-imagens/imagens-site/b2f812b8-416b-4cb5-b63a-36a6a8f58923.png',
    historicalYear: 1926,
    historicalDetails: 'O Salão de Atos em 1926 era o centro pulsante da vida administrativa e social do IEEP. Alunos em trajes formais de linho branco e gravatas escuras transitavam pelas galerias, sob a luz de candeeiros e luminárias de filamento de carbono originárias da Belle Époque paraense.',
    iaPromptUsed: 'Historically reconstructed majestic assembly hall of the Instituto de Educação do Estado do Pará (IEEP) in Belém in 1926, classic high neoclassical windows, elegant Brazilian teachers and students in vintage 1920s uniforms, warm sepia photograph, museum archive style, photorealistic',
    historicalElements: ['Mobiliário imperial entalhado em cedro-cheiroso', 'Assoalho encerado bicolor de acapu e pau-amarelo sem ranhuras', 'Janelas em arco plenamente conservadas sem divisórias de gesso modernas']
  },
  {
    id: 'vr-2',
    name: 'Biblioteca Centenária',
    category: 'espaco de estudo',
    image: 'https://pub-61ac65cf37d740a2876a15d625b0936c.r2.dev/ieep-imagens/imagens-site/b2f812b8-416b-4cb5-b63a-36a6a8f58923.png',
    description: 'Parteleiras de madeira de lei repletas de tomos raros e registros que guardam a história intelectual da Amazônia no início do século XX.',
    hotspots: [
      { top: '50%', left: '30%', name: 'Salão de Atos', yaw: -130, pitch: -5 },
      { top: '40%', left: '80%', name: 'Laboratório de Ciências', yaw: 50, pitch: 8 }
    ],
    historicalImage: 'https://pub-61ac65cf37d740a2876a15d625b0936c.r2.dev/ieep-imagens/imagens-site/b2f812b8-416b-4cb5-b63a-36a6a8f58923.png',
    historicalYear: 1926,
    historicalDetails: 'Há um século, as magníficas estantes de jacarandá e cedro-do-amazonas abrigavam as primeiras coleções de pedagogia social do Grão-Pará. Estudantes debruçavam-se silenciosos sobre carteiras de madeira maciça portando tinteiros e penas de metal para compor relatórios sob iluminação amarelada íntima.',
    iaPromptUsed: 'Historically reconstructed high-luxury school library in Belém do Pará in 1920s, tall dark Brazilian rosewood shelves filled with old books, leather-bound encyclopedias, students writing on wooden tables with inkwells, warm lighting, archive photo, photorealistic',
    historicalElements: ['Tomeiros e dicionários imperiais encadernados à mão', 'Tinteiros individuais de louça fosca', 'Silêncio reverente guardado por divisórias pesadas']
  },
  {
    id: 'vr-3',
    name: 'Escadaria de Acesso ao 2º Pavimento',
    category: 'Espaço Físico',
    image: 'https://pub-61ac65cf37d740a2876a15d625b0936c.r2.dev/ieep-imagens/imagens-site/bfff0c43-f6bb-4bba-b800-f2c15501244e.png',
    description: 'Este é o corredor da escada de acesso ao 2º andar do IEEP, um dos espaços que ainda preserva as características originais do prédio histórico, como o piso de madeira e as portas antigas.',
    hotspots: [
      { top: '48%', left: '20%', name: 'Salão de Atos', yaw: -110, pitch: -5 },
      { top: '52%', left: '75%', name: 'Biblioteca Centenária', yaw: 70, pitch: -6 }
    ],
    historicalImage: '',
    historicalYear: 1926,
    historicalDetails: 'Ao longo da parede ficam expostos os retratos dos antigos professores da instituição, formando uma galeria que preserva a memória de quem formou gerações de estudantes no IEEP.',
    iaPromptUsed: 'Historically reconstructed early 20th century science laboratory at the IEEP institute in Belém do Pará, vintage scientific glass retorts, antique brass microscopes, wooden lab tables, a teacher explaining botanical biological sketches, black and white tone, authentic 1920s archive photograph',
    historicalElements: ['Retortas e bicos de Bunsen históricos', 'Microscópios pesados de bronze', 'Pranchas manuais de desenhos biológicos da flora da Amazônia']
  },
  {
    id: 'vr-4',
    name: 'Auditório Nobre',
    category: 'Solene',
    image: '',
    description: 'Imponente sala de conferência com cortinas vermelhas imperiais, cadeiras entalhadas e tetos decorados, onde se realizaram as formaturas célebres do IEEP.',
    hotspots: [
      { top: '70%', left: '50%', name: 'Salão de Atos', yaw: -180, pitch: -15 }
    ],
    historicalImage: 'https://pub-61ac65cf37d740a2876a15d625b0936c.r2.dev/ieep-imagens/imagens-site/678b37ee-0aa3-4fdb-a8cc-d61de038129f.png',
    historicalYear: 1926,
    historicalDetails: 'Em 1926, este palco imponente ostentava as maiores celebrações intelectuais de Belém. Durante as formaturas, coros acadêmicos entoavam hinos em latim frente a jurados em casaca e vestes galantes, iluminados por imensos lustres de cristais suspensos pela estrutura neoclássica do teto.',
    iaPromptUsed: 'Historically reconstructed high-society graduation ceremony at the grand noble auditorium of the IEEP in Belém do Pará in 1926, majestic stage with rich crimson velvet curtains, brass chandeliers, rows of honored Brazilian students in formal vintage graduation gowns, photographic historical archive',
    historicalElements: ['Cortinas de veludo carmesim imperial da Belle Époque', 'Lustres pesados de latão polido ornamentados', 'Cadeiras de madeira de lei assinadas por marceneiros franceses']
  }
];

export const HISTORICAL_DIRECTORS = [
  {
    name: 'Dr. Augusto Montenegro',
    bio: 'Reformador da educação pública paraense, trouxe as primeiras influências das metodologias didáticas modernas da Europa.',
    image: ''
  },
  {
    name: 'Maria Antonieta Serra Freire',
    bio: 'Primeira mulher a liderar a instituição, focada em pedagogia inclusiva e na emancipação feminina pela educação.',
    image: ''
  },
  {
    name: 'Prof. Lauro Sodré',
    bio: 'Impulsionou a modernização das instalações, inaugurando o laboratório de ciências naturais e ampliando as salas de aula.',
    image: ''
  },
  {
    name: 'Dr. Licurgo Peixoto de Brito',
    bio: 'Historiador e pesquisador primordial que catalogou e transformou o acervo do IEEP em patrimônio e centro de pesquisa.',
    image: ''
  }
];

export interface HistoricalWoman {
  id: string;
  name: string;
  role: string;
  period: string;
  bio: string;
  image: string;
  era: string;
  fact?: string;
}

export const HISTORICAL_WOMEN: HistoricalWoman[] = [
  {
    id: 'mulher-rebeca',
    name: 'Rebeca Souza Marinho',
    role: 'Estudante & Protagonista Juvenil',
    period: 'Destaque Jovem Senadora (2025)',
    era: 'Século XXI (Contemporânea)',
    image: '',
    fact: 'Conquistou o 1º lugar na etapa estadual do Programa Jovem Senador 2025.',
    bio: 'A estudante Rebeca Souza Marinho destaca-se como um importantíssimo exemplo de protagonismo juvenil no cenário educacional paraense, especialmente no Instituto de Educação do Estado do Pará (IEEP), em Belém. Sua trajetória ganhou reconhecimento ao conquistar o primeiro lugar na etapa estadual do Programa Jovem Senador 2025, promovido pelo Senado Federal.\n\nSua conquista garantiu a representação do estado do Pará em Brasília, onde participou da Semana de Vivência Legislativa, experiência que proporciona aos estudantes o contato direto com o funcionamento do Poder Legislativo e o debate de temas relevantes para a sociedade brasileira.\n\nO destaque de Rebeca evidencia não apenas seu talento na escrita e na argumentação, mas também seu compromisso com temas sociais, como demonstrado em sua redação sobre emergência climática. Sua trajetória reflete o papel da escola pública na formação de jovens críticos, conscientes e participativos, além de reforçar a importância do incentivo à cidadania e ao protagonismo estudantil.\n\nMais do que uma estudante de destaque, Rebeca Marinho representa uma nova geração de jovens que ocupam espaços de debate e decisão, levando consigo a voz, a cultura e heranças da região Norte. Sua trajetória inspira outros estudantes a acreditarem em seu potencial e a se engajarem ativamente na construção de uma sociedade mais justa e democrática.'
  },
  {
    id: 'mulher-rosivone',
    name: 'Rosivone Gonçalves Viana',
    role: 'Educadora de História & Inspiração',
    period: 'Docente do IEEP (Falecida em 2024)',
    era: 'Século XXI',
    image: '',
    fact: 'Deixou um legado inestimável de carisma e compromisso cidadão no ensino de História.',
    bio: 'A professora Rosivone Gonçalves Viana foi uma educadora marcante no cenário da educação paraense, destacando-se por sua dedicação ao ensino de História e por sua contribuição significativa na formação de diversas gerações de estudantes. Formada pela Universidade Federal do Pará (UFPA), construiu uma trajetória sólida e comprometida com a educação pública de qualidade.\n\nAo longo de sua carreira, lecionou no Instituto de Educação do Estado do Pará (IEEP), onde deixou um legado de conhecimento, responsabilidade e inspiração. Sua prática docente era pautada não apenas na transmissão de conteúdos, mas também na formação crítica e cidadã de seus alunos.\n\nMais do que uma excelente professora, Rosivone era conhecida por seu carisma e alto astral. Sempre chegava sorrindo, levando leveza e alegria ao ambiente escolar, conquistando alunos e colegas com seu jeito acolhedor e humano. Sua presença marcante transformava o cotidiano da sala de aula em um espaço mais agradável e motivador.\n\nSeu falecimento, em 2024, deixou uma grande saudade na comunidade escolar, mas sua memória permanece viva por meio de seu legado educacional e do carinho que cultivou ao longo de sua trajetória. Rosivone Gonçalves Viana será sempre lembrada como uma educadora dedicada, alegre e inspiradora, cuja contribuição para a educação no Pará foi profundamente significativa.'
  },
  {
    id: 'mulher-simone',
    name: 'Simone da Trindade Carneiro',
    role: 'Professora de Magistério & Ex-Aluna',
    period: 'Discente 1982-1984, Docente a partir dos anos 1980',
    era: 'Final do Século XX',
    image: '',
    fact: 'Simboliza o ciclo completo da educação iepeana: aluna que retorna como educadora de futuros professores.',
    bio: 'Simone do Socorro Trindade Carneiro é um exemplo marcante da força e da continuidade da presença feminina na história do Instituto de Educação do Estado do Pará (IEEP). Sua trajetória na instituição teve início como aluna, no período de 1982 a 1984, momento em que construiu as bases de sua formação acadêmica e desenvolveu o vínculo com a educação que definiria sua vida profissional.\n\nApós concluir seus estudos, Simone retornou ao IEEP não mais como discente, mas como educadora, reafirmando o papel da escola como espaço de formação e também de pertencimento. Atuou como professora do curso de magistério, contribuindo diretamente para a formação de novos docentes, compartilhando conhecimentos e experiências que ajudaram a preparar futuras gerações de professores. Sua atuação se expandiu ao longo dos anos, alcançando também o ensino médio e o ensino tecnológico, onde continuou exercendo sua dedicação ao ensino com compromisso e responsabilidade.\n\nA trajetória de Simone evidencia a importância das mulheres iepeanas na construção e fortalecimento da identidade da instituição. Sua história reflete não apenas uma caminhada individual de crescimento, mas também o impacto coletivo de sua atuação na formação de inúmeros estudantes. Ao retornar ao IEEP como professora, ela simboliza o ciclo da educação que se renova: a aluna que aprende, retorna e ensina, perpetuando valores, saberes e o compromisso com a educação pública de qualidade.'
  },
  {
    id: 'mulher-dalva',
    name: 'Dalva de Cássia Sampaio',
    role: 'Pesquisadora, Doutora & Atleta',
    period: 'Discente 1983-1984, Docente no IEEP (2016-2017) e na UFPA',
    era: 'Século XX - Século XXI',
    image: '',
    fact: 'Doutora em Estudos do Lazer (UFMG) e líder do Grupo de Pesquisa LEPEL na UFPA.',
    bio: 'Dalva de Cássia Sampaio dos Santos é uma das mulheres iepeanas que traduzem, em sua trajetória, o compromisso com a educação pública, a cultura e o desenvolvimento social. Ex-aluna do Instituto de Educação do Estado do Pará (IEEP), onde cursou o 2º ano em 1983 e o 3º ano em 1984, formou-se professora e deu início a uma sólida caminhada acadêmica e profissional.\n\nGraduada em Licenciatura Plena em Educação Física pela Fundação Educacional do Estado do Pará/Escola Superior de Educação Física, especializou-se em Metodologia da Educação Física pela FACICLA-PR e em Educação e Problemas Regionais pela UFPA. Prosseguiu sua formação com Mestrado em Desenvolvimento e Meio Ambiente Urbano pela UNAMA e Doutorado no Programa Interdisciplinar de Estudos do Lazer pela UFMG.\n\nAo longo de sua carreira, atuou como professora nas redes públicas municipal de Belém e estadual do Pará, além de contribuir com a gestão pública como ex-diretora de Ações Culturais da Fumbel. Atualmente, é professora adjunta da UFPA, na Faculdade de Educação Física, onde também lidera o Grupo de Pesquisa Linha de Estudos em Educação Física, Esporte e Lazer (LEPEL/UFPA).\n\nCom experiência nas áreas de educação, cultura, esporte e lazer, Dalva de Cássia destaca-se ainda por sua atuação no ensino, lecionando no IEEP entre 2016 e 2017, pesquisa e extensão, ministrando disciplinas como Projeto de Pesquisa, Dança e Atividades Rítmicas e desenvolvendo projetos voltados à atividade física e ao envelhecimento humano. Sua trajetória reafirma o papel transformador das mulheres formadas pelo IEEP, que seguem contribuindo de forma significativa para a sociedade paraense.'
  },
  {
    id: 'mulher-bela',
    name: 'Bela Aurora Chaves',
    role: 'Educadora de Didática & Vice-Diretora',
    period: 'Docente de Didática e Audiovisual (Anos 1960 e 1970)',
    era: 'Meados do Século XX',
    image: '',
    fact: 'Dá nome à Biblioteca do IEEP como reconhecimento perpétuo a seu compromisso com a leitura e com o saber.',
    bio: 'Bela Aurora de Jesús Chaves destacou-se como uma importante educadora do Instituto de Educação do Estado do Pará, entre as décadas de 1960 e 1970, período de grande relevância para a formação de professores no estado. Professora das disciplinas de Didática e Audiovisual, contribuiu diretamente para a formação pedagógica de futuros docentes, acompanhando as inovações educacionais da época e incentivando práticas modernas de ensino.\n\nAlém de sua atuação em sala de aula, exerceu a função de vice-diretora da instituição, desempenhando papel fundamental na organização pedagógica e no fortalecimento do ensino. Reconhecida por seu compromisso com a educação, foi uma grande incentivadora da leitura e da formação intelectual dos estudantes, estimulando o pensamento crítico e o acesso ao conhecimento.\n\nComo forma de reconhecimento por sua dedicação e legado, seu nome foi atribuído à biblioteca do IEEP, espaço que simboliza sua profunda ligação com os livros e com o saber. Faleceu em 1993, deixando uma marca duradoura na história da instituição e na educação paraense, sendo lembrada como exemplo de compromisso, liderança e dedicação ao ensino público.'
  },
  {
    id: 'mulher-antonieta',
    name: 'Maria Antonieta Serra Freire',
    role: 'Diretora do IEEP, Intelectual & Feminista',
    period: 'Primeira Mulher em Cargo Público no Pará; Diretora em 1947 e 1956',
    era: 'Pioneira (Meados do Século XX)',
    image: '',
    fact: 'Primeira mulher a assumir a Diretoria Geral de Instrução Pública do Pará e integrante do movimento sufragista brasileiro.',
    bio: 'Maria Antonieta Serra Freire (1885-1965) foi uma destacada educadora paraense, formada pela Escola Normal em 1902, que desempenhou papel fundamental na modernização e transformação das práticas pedagógicas no estado do Pará. Ao longo de sua trajetória profissional, ocupou cargos de grande relevância, como diretora do Grupo Escolar José Veríssimo, Diretora Geral de Educação e Ensino Público do Estado do Pará — sendo a primeira mulher a assumir essa função e a primeira a exercer um cargo público no estado do Pará — e diretora do Instituto de Educação do Estado do Pará (IEEP) em 1947 e em 1956, onde também se destacou como uma das pioneiras na liderança feminina em uma instituição tradicional e centenária.\n\nSua atuação não se limitou à gestão educacional. Antonieta também se destacou como intelectual, poetisa e dramaturga, produzindo obras voltadas à educação e à cultura, muitas delas influenciadas pelo movimento escolanovista, que defendia uma educação mais ativa, crítica e centrada no aluno. Entre suas contribuições, estão textos pedagógicos, produções teatrais e iniciativas voltadas à valorização da cultura regional.\n\nAlém disso, teve participação ativa no movimento feminista da época, integrando o Departamento Paraense pelo Progresso Feminino, vinculado à Federação Brasileira pelo Progresso Feminino, liderada por Bertha Lutz. Sua trajetória evidencia não apenas sua importância na história da educação paraense, mas também seu papel como mulher intelectual, líder e agente de transformação social, contribuindo para a valorização da presença feminina nos espaços educacionais e públicos.'
  }
];
