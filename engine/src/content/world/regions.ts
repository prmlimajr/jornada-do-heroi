import type { Region } from '../../world/types';

const POCOES = ['pocao-de-cura', 'tonico-arcano', 'racao'];
const ARMAS_BASICAS = [
  'espada-longa',
  'espada-curta',
  'adaga',
  'maca',
  'machado-de-guerra',
  'bordao',
  'cajado-arcano',
  'azagaia',
  'arco-curto',
  'besta-leve',
];
const PROTECAO_BASICA = [
  'couro',
  'couro-batido',
  'camisao-de-cota',
  'brunea',
  'escudo-leve',
  'escudo-pesado',
];
/** Itens mágicos +n vendidos numa loja. */
const magicos = (n: number) =>
  [
    'espada-longa',
    'espada-curta',
    'machado-de-guerra',
    'maca',
    'cajado-arcano',
    'arco-curto',
    'besta-leve',
    'couro-batido',
    'camisao-de-cota',
    'brunea',
    'armadura-completa',
    'escudo-pesado',
  ].map((id) => `${id}-${n}`);

/**
 * O mapa-múndi: 5 regiões em linha, uma para cada faixa de 4 níveis.
 * Região nova: inclua aqui, ligue pelas `neighbors` e confira com `npm test`.
 */
export const REGIONS: readonly Region[] = [
  {
    id: 'vale',
    name: 'Vale de Pedralva',
    description:
      'Campos de trigo, moinhos e bosques baixos ao longo do rio. Os perigos são pequenos, mas reais.',
    levels: [1, 4],
    city: {
      name: 'Pedralva',
      arrival:
        'Pedralva é uma vila de lavradores na curva do rio: casas de pedra, um moinho, uma taverna e um templo pequeno. Todo mundo se conhece, e todo mundo olha para a sua arma.',
      square:
        'A praça de Pedralva, com o poço no meio e galinhas soltas. Um pregoeiro lê avisos que ninguém escuta.',
      shop: 'A venda do velho Tomé tem de tudo um pouco: pão, corda, espadas cegas e poções de cor duvidosa.',
      tavern:
        'A taverna do Javali Manco cheira a cerveja e lenha. No quadro perto da porta, papéis pregados pedem ajuda.',
      temple:
        'Um templo de pedra caiada, com um altar simples e uma sacerdotisa de mãos calejadas que cura quem precisa, por uma doação.',
      gate: 'O portão de madeira da vila dá para a estrada e para os morros. Lá fora, há grutas, ruínas e gente que não paga imposto.',
      roads:
        'Da ponte saem as estradas. Uma placa torta aponta para o norte, rumo às matas fechadas.',
    },
    givers: [
      'a moleira Dalva',
      'o ferreiro Bastião',
      'o pastor Lino',
      'a viúva Odete',
      'o capitão da milícia, Rufino',
    ],
    rumors: [
      'Dizem que o cemitério velho, do outro lado do rio, tem luzes acesas à noite.',
      'Um pastor jura que viu goblins carregando ovelhas para dentro de uma gruta.',
      'Os bandidos da estrada pagam bem a quem lhes conta quando passa uma caravana.',
      'Mais ao norte, na Mata dos Sussurros, os lobos são do tamanho de cavalos. Ninguém de nível baixo volta de lá.',
      'O templo cura qualquer ferida, desde que a doação seja generosa.',
    ],
    dungeons: [
      {
        theme: 'cripta',
        monsters: [
          { id: 'rato-gigante', weight: 1 },
          { id: 'esqueleto', weight: 3 },
          { id: 'zumbi', weight: 2 },
          { id: 'carnical', weight: 1 },
        ],
        bosses: ['zumbi', 'carnical', 'cavaleiro-sepulcral', 'espectro'],
      },
      {
        theme: 'caverna',
        monsters: [
          { id: 'rato-gigante', weight: 1 },
          { id: 'goblin-arqueiro', weight: 2 },
          { id: 'goblin-lanceiro', weight: 2 },
          { id: 'lobo', weight: 2 },
          { id: 'aranha-gigante', weight: 1 },
        ],
        bosses: ['lobo', 'aranha-gigante', 'chefe-goblin', 'lobo-atroz'],
      },
      {
        theme: 'covil',
        monsters: [
          { id: 'cao-de-guarda', weight: 1 },
          { id: 'bandido', weight: 3 },
          { id: 'besteiro', weight: 2 },
          { id: 'capanga', weight: 1 },
        ],
        bosses: ['besteiro', 'capanga', 'lider-bandido', 'assassino'],
      },
    ],
    hunts: [
      { label: 'lobos', monsters: ['lobo'] },
      { label: 'goblins', monsters: ['goblin-arqueiro', 'goblin-lanceiro'] },
      { label: 'ratos gigantes', monsters: ['rato-gigante'] },
      { label: 'bandidos', monsters: ['bandido', 'besteiro'] },
    ],
    road: [
      { id: 'bandido', weight: 3 },
      { id: 'lobo', weight: 2 },
      { id: 'goblin-arqueiro', weight: 1 },
    ],
    shop: [...POCOES, ...ARMAS_BASICAS, ...PROTECAO_BASICA],
    neighbors: ['mata'],
  },
  {
    id: 'mata',
    name: 'Mata dos Sussurros',
    description:
      'Uma floresta antiga e fechada, onde o vento fala entre as folhas. Feras grandes, salteadores e ruínas engolidas pelo mato.',
    levels: [5, 8],
    city: {
      name: 'Freixal',
      arrival:
        'Freixal é uma vila de lenhadores protegida por uma paliçada de troncos afiados. Há mais caçadores do que lavradores, e mais cicatrizes do que sorrisos.',
      square:
        'A clareira no centro de Freixal, com um freixo enorme onde se penduram os avisos e, às vezes, os bandidos.',
      shop: 'A loja da caçadora Iara vende arcos, peles e armas boas. Atrás do balcão, uma prateleira trancada guarda peças encantadas.',
      tavern:
        'A Raiz Torta é uma taverna construída em volta de um tronco vivo. Caçadores contam histórias exageradas e pregam pedidos de ajuda na casca.',
      temple:
        'Um bosque sagrado com um altar de pedra coberto de musgo. Um druida velho cura feridos em troca de oferendas.',
      gate: 'O portão da paliçada dá para a mata. As trilhas somem entre as árvores em poucos passos.',
      roads:
        'Duas estradas saem de Freixal: uma desce para o Vale de Pedralva, outra afunda nos charcos a leste.',
    },
    givers: [
      'a caçadora Iara',
      'o lenhador Bento',
      'o druida Ulmo',
      'a guarda-florestal Tainá',
      'o mercador Celso',
    ],
    rumors: [
      'Um urso das cavernas anda rondando a paliçada. Ninguém sai sozinho depois do pôr do sol.',
      'Tem ruínas no meio da mata, de um tempo antes dos reis. Dizem que estátuas andam por lá.',
      'Um mago foi expulso da academia e se escondeu num covil de bandidos. Agora eles têm fogo do lado deles.',
      'A leste ficam os Charcos de Lodomar. Lá até os mortos andam.',
      'A loja da Iara tem armas encantadas, mas o preço faz qualquer um chorar.',
    ],
    dungeons: [
      {
        theme: 'caverna',
        monsters: [
          { id: 'lobo', weight: 2 },
          { id: 'aranha-gigante', weight: 2 },
          { id: 'urso-das-cavernas', weight: 2 },
          { id: 'lobo-atroz', weight: 1 },
        ],
        bosses: ['ogro', 'troll'],
      },
      {
        theme: 'covil',
        monsters: [
          { id: 'besteiro', weight: 2 },
          { id: 'capanga', weight: 3 },
          { id: 'lider-bandido', weight: 1 },
          { id: 'assassino', weight: 1 },
        ],
        bosses: ['mercenario-veterano', 'mago-renegado'],
      },
      {
        theme: 'ruinas',
        monsters: [
          { id: 'fogo-fatuo', weight: 2 },
          { id: 'sentinela-de-pedra', weight: 3 },
          { id: 'espectro', weight: 1 },
        ],
        bosses: ['guardiao-de-bronze', 'elemental-da-terra'],
      },
    ],
    hunts: [
      { label: 'aranhas gigantes', monsters: ['aranha-gigante'] },
      { label: 'ursos das cavernas', monsters: ['urso-das-cavernas'] },
      { label: 'lobos atrozes', monsters: ['lobo-atroz'] },
    ],
    road: [
      { id: 'lobo-atroz', weight: 2 },
      { id: 'capanga', weight: 2 },
      { id: 'aranha-gigante', weight: 1 },
    ],
    shop: [
      ...POCOES,
      'pocao-de-cura-maior',
      ...ARMAS_BASICAS,
      ...PROTECAO_BASICA,
      'meia-armadura',
      ...magicos(1),
    ],
    neighbors: ['vale', 'charco'],
  },
  {
    id: 'charco',
    name: 'Charcos de Lodomar',
    description:
      'Pântanos sem fim, cobertos de névoa, onde reinos inteiros afundaram. Trolls, mortos que não descansam e luzes que enganam.',
    levels: [9, 12],
    city: {
      name: 'Lodomar',
      arrival:
        'Lodomar é uma cidade sobre palafitas, ligada por pontes de corda e tábuas. Barqueiros gritam preços e o cheiro de peixe e lama não sai mais da roupa.',
      square:
        'A grande plataforma do mercado de Lodomar, cheia de barcos amarrados e lanternas balançando na névoa.',
      shop: 'O armazém do anão Gorm, todo de pedra trazida de longe, é o único lugar seco da cidade. Vende aço bom e encantamentos caros.',
      tavern:
        'A Enguia Dourada balança sobre a água a cada passo. No mural, missões pagam bem, porque quase ninguém volta para cobrar.',
      temple:
        'Um templo de madeira escura dedicado à deusa das águas. As sacerdotisas cuidam de febres do pântano e de ferimentos piores.',
      gate: 'Do cais saem os barcos para os charcos. O barqueiro cobra pouco para levar e muito para esperar.',
      roads:
        'Estradas de tábuas sobre a lama levam a oeste, para a Mata dos Sussurros, e ao norte, para as montanhas.',
    },
    givers: [
      'o barqueiro Joca',
      'a sacerdotisa Marisa',
      'o anão Gorm',
      'a cartógrafa Vera',
      'o prefeito Anselmo',
    ],
    rumors: [
      'Um troll derrubou a ponte do norte. As feridas dele fecham sozinhas; só fogo dá jeito.',
      'Nas tumbas afundadas, um feiticeiro morto ainda estuda os livros dele.',
      'As luzes do pântano chamam os viajantes pelo nome. Não responda.',
      'Ao norte, na Serra dos Gigantes, há uma fortaleza tomada por um exército sem bandeira.',
      'Gorm tem armaduras completas e espadas +2. Junte ouro antes de entrar lá.',
    ],
    dungeons: [
      {
        theme: 'cripta',
        monsters: [
          { id: 'carnical', weight: 1 },
          { id: 'cavaleiro-sepulcral', weight: 2 },
          { id: 'espectro', weight: 2 },
          { id: 'mumia', weight: 1 },
        ],
        bosses: ['cavaleiro-da-morte', 'senhor-das-tumbas'],
      },
      {
        theme: 'caverna',
        monsters: [
          { id: 'urso-das-cavernas', weight: 2 },
          { id: 'lobo-atroz', weight: 2 },
          { id: 'troll', weight: 1 },
        ],
        bosses: ['verme-das-profundezas', 'hidra'],
      },
      {
        theme: 'ruinas',
        monsters: [
          { id: 'fogo-fatuo', weight: 1 },
          { id: 'sentinela-de-pedra', weight: 2 },
          { id: 'guardiao-de-bronze', weight: 2 },
          { id: 'elemental-da-terra', weight: 1 },
        ],
        bosses: ['golem-de-ferro', 'quimera'],
      },
    ],
    hunts: [
      { label: 'trolls', monsters: ['troll'] },
      { label: 'fogos-fátuos', monsters: ['fogo-fatuo'] },
      { label: 'múmias', monsters: ['mumia'] },
    ],
    road: [
      { id: 'troll', weight: 1 },
      { id: 'fogo-fatuo', weight: 2 },
      { id: 'lobo-atroz', weight: 2 },
    ],
    shop: [
      ...POCOES,
      'pocao-de-cura-maior',
      'tonico-arcano-maior',
      ...ARMAS_BASICAS,
      'meia-armadura',
      'armadura-completa',
      ...magicos(1),
      ...magicos(2),
    ],
    neighbors: ['mata', 'serra'],
  },
  {
    id: 'serra',
    name: 'Serra dos Gigantes',
    description:
      'Montanhas de pedra cinzenta onde gigantes de verdade ainda andam. Fortalezas tomadas, ruínas de um império e cavernas sem fundo.',
    levels: [13, 16],
    city: {
      name: 'Forte Granito',
      arrival:
        'Forte Granito é uma cidade-fortaleza cavada na rocha, com muralhas da altura de três casas. Soldados vigiam as passagens dia e noite.',
      square:
        'A praça de armas de Forte Granito, com soldados treinando, carroças de minério e um sino de alarme pendurado numa torre.',
      shop: 'A armaria real vende peças forjadas por mestres anões, encantadas nas forjas do fundo da montanha.',
      tavern:
        'O Martelo e a Bigorna é uma taverna barulhenta de mineiros e mercenários. O comandante da guarda prega ali os trabalhos que ninguém quer.',
      temple:
        'Um templo escavado na pedra, com um fogo sagrado que nunca se apaga. Os sacerdotes do deus da forja curam com mãos quentes.',
      gate: 'O grande portão de ferro se abre para as trilhas da serra. O vento lá fora corta como faca.',
      roads:
        'Do portão sul se desce para os Charcos de Lodomar. Ao norte, uma estrada antiga sobe para os Ermos de Cinza.',
    },
    givers: [
      'o comandante Duarte',
      'a mestre-forjadora Hilda',
      'o mineiro Zeca',
      'a maga da guarnição, Celeste',
      'o batedor Ravi',
    ],
    rumors: [
      'Um exército de hobgoblins ocupou a fortaleza velha da passagem. O líder deles nunca perdeu uma batalha.',
      'Os gigantes das colinas descem para roubar gado quando o inverno aperta.',
      'Nas ruínas do alto da serra, um colosso de pedra acordou e começou a andar.',
      'Ao norte, nos Ermos de Cinza, o céu é vermelho e os demônios andam em plena luz do dia.',
      'A armaria tem peças +2 e algumas +3. Dizem que valem cada moeda.',
    ],
    dungeons: [
      {
        theme: 'caverna',
        monsters: [
          { id: 'lobo-atroz', weight: 2 },
          { id: 'troll', weight: 2 },
          { id: 'verme-das-profundezas', weight: 1 },
        ],
        bosses: ['gigante-das-pedras', 'serpe-de-pedra'],
      },
      {
        theme: 'fortaleza',
        monsters: [
          { id: 'hobgoblin-soldado', weight: 3 },
          { id: 'cavaleiro-negro', weight: 2 },
          { id: 'gigante-das-colinas', weight: 1 },
        ],
        bosses: ['senhor-da-guerra', 'general-demonio'],
      },
      {
        theme: 'ruinas',
        monsters: [
          { id: 'guardiao-de-bronze', weight: 2 },
          { id: 'elemental-da-terra', weight: 2 },
          { id: 'golem-de-ferro', weight: 1 },
        ],
        bosses: ['colosso-de-runas', 'guardiao-ancestral'],
      },
    ],
    hunts: [
      { label: 'gigantes das colinas', monsters: ['gigante-das-colinas'] },
      { label: 'hobgoblins', monsters: ['hobgoblin-soldado'] },
      { label: 'trolls', monsters: ['troll'] },
    ],
    road: [
      { id: 'gigante-das-colinas', weight: 1 },
      { id: 'hobgoblin-soldado', weight: 3 },
      { id: 'troll', weight: 2 },
    ],
    shop: [
      ...POCOES,
      'pocao-de-cura-maior',
      'pocao-de-cura-superior',
      'tonico-arcano-maior',
      'meia-armadura',
      'armadura-completa',
      ...magicos(2),
      ...magicos(3),
    ],
    neighbors: ['charco', 'ermos'],
  },
  {
    id: 'ermos',
    name: 'Ermos de Cinza',
    description:
      'Uma terra queimada sob um céu vermelho, onde um portal para os infernos foi aberto há séculos. Só heróis de verdade voltam daqui.',
    levels: [17, 20],
    city: {
      name: 'Cidadela da Aurora',
      arrival:
        'A Cidadela da Aurora é a última fortaleza dos vivos nos Ermos: muralhas brancas, sinos que tocam a cada hora e paladinos que não dormem. Recebem você como se fosse um exército.',
      square:
        'O pátio da Cidadela, de pedra branca manchada de fuligem. Feridos são carregados para o templo e voluntários se alistam na escadaria.',
      shop: 'O arsenal da Cidadela guarda as armas e armaduras mais poderosas que se pode comprar com ouro.',
      tavern:
        'A Última Vela é a taverna mais séria do mundo: ninguém canta, todos brindam aos mortos. Os pedidos de ajuda no mural são todos urgentes.',
      temple:
        'A catedral da Aurora, com vitrais que brilham mesmo à noite. Os clérigos curam qualquer ferida, mas pedem uma oferta à altura.',
      gate: 'O portão leste da Cidadela dá para os Ermos. Cinzas caem do céu como neve suja.',
      roads: 'A única estrada desce para o sul, de volta à Serra dos Gigantes.',
    },
    givers: [
      'a grã-paladina Aurélia',
      'o clérigo Teodoro',
      'o arquimago Sálvio',
      'a sentinela Brisa',
      'o ferreiro cego Cosme',
    ],
    rumors: [
      'O dragão de brasa dorme sobre o ouro de cem reinos no coração da fortaleza negra.',
      'Um rei morto governa as tumbas do leste, com uma coroa presa ao crânio.',
      'Nas ruínas mais antigas, um titã dos primeiros dias começou a se mexer.',
      'Os demônios de chifres odeiam o frio. Magia de gelo os faz recuar.',
      'Se você chegou até aqui, já é uma lenda. Falta só voltar vivo.',
    ],
    dungeons: [
      {
        theme: 'fortaleza',
        monsters: [
          { id: 'cavaleiro-negro', weight: 2 },
          { id: 'gigante-das-colinas', weight: 2 },
          { id: 'demonio-de-chifres', weight: 1 },
        ],
        bosses: ['general-demonio', 'senhor-demonio', 'dragao-de-brasa'],
      },
      {
        theme: 'cripta',
        monsters: [
          { id: 'espectro', weight: 1 },
          { id: 'mumia', weight: 2 },
          { id: 'cavaleiro-da-morte', weight: 2 },
          { id: 'senhor-das-tumbas', weight: 1 },
        ],
        bosses: ['rei-defunto', 'dragao-de-ossos'],
      },
      {
        theme: 'ruinas',
        monsters: [
          { id: 'elemental-da-terra', weight: 2 },
          { id: 'golem-de-ferro', weight: 2 },
          { id: 'quimera', weight: 1 },
        ],
        bosses: ['dragao-de-cristal', 'tita-adormecido'],
      },
    ],
    hunts: [
      { label: 'demônios de chifres', monsters: ['demonio-de-chifres'] },
      { label: 'cavaleiros negros', monsters: ['cavaleiro-negro'] },
      { label: 'quimeras', monsters: ['quimera'] },
    ],
    road: [
      { id: 'demonio-de-chifres', weight: 1 },
      { id: 'cavaleiro-negro', weight: 2 },
      { id: 'quimera', weight: 1 },
    ],
    shop: [
      ...POCOES,
      'pocao-de-cura-maior',
      'pocao-de-cura-superior',
      'tonico-arcano-maior',
      'armadura-completa',
      ...magicos(3),
    ],
    neighbors: ['serra'],
  },
];

/** Região onde a jornada pelo mundo começa. */
export const START_REGION = 'vale';

export function getRegion(id: string): Region | undefined {
  return REGIONS.find((r) => r.id === id);
}

export function requireRegion(id: string): Region {
  const region = getRegion(id);
  if (!region) throw new Error(`Região desconhecida: ${id}`);
  return region;
}
