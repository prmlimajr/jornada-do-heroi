import type { DungeonTheme } from '../../world/dungeon/types';

/** Esconderijos de bandidos: fortes em ruínas, porões e túneis de contrabando. */
export const covil: DungeonTheme = {
  id: 'covil',
  label: 'Covil',
  names: {
    start: ['O Forte', 'O Esconderijo', 'Os Porões', 'A Torre Caída', 'O Covil'],
    end: [
      'do Corvo Manco',
      'dos Mãos-Leves',
      'da Estrada Velha',
      'do Barão Fujão',
      'da Lâmina Torta',
      'de Ferrugem',
      'dos Três Irmãos',
    ],
  },
  arrival: [
    'Um forte de fronteira abandonado há uma geração. Há fumaça saindo de uma chaminé que deveria estar fria.',
    'Uma estalagem queimada na beira da estrada. Os vizinhos dizem que o porão nunca ficou vazio.',
    'Uma torre partida ao meio, no alto de um morro. Uma trilha batida demais leva até a porta.',
  ],
  entrance: [
    {
      name: 'o pátio de entrada',
      text: 'Um pátio de muros baixos, com uma carroça sem rodas e um poço tampado com tábuas. Alguém varreu o chão há pouco.',
    },
    {
      name: 'a guarita',
      text: 'Uma guarita com uma mesa, dois bancos e um jogo de dados abandonado no meio. As velas ainda estão mornas.',
    },
  ],
  rooms: [
    {
      name: 'o refeitório',
      text: 'Mesas compridas cheias de canecas e pratos sujos. Um ensopado frio ainda está no caldeirão.',
    },
    {
      name: 'o dormitório',
      text: 'Fileiras de catres e baús, cada um com um cadeado diferente. Roupas penduradas secam numa corda.',
    },
    {
      name: 'o depósito de saques',
      text: 'Caixas com marcas de casas de comércio da região, todas arrombadas. Rolos de tecido e sacos de grãos se empilham até o teto.',
    },
    {
      name: 'a sala de armas',
      text: 'Suportes para lanças, a maioria vazia. Uma pedra de amolar e uma pilha de flechas tortas ficaram num canto.',
    },
    {
      name: 'a adega',
      text: 'Barris de vinho e cerveja, alguns furados. O chão é grudento e o cheiro é forte.',
    },
    {
      name: 'o túnel dos contrabandistas',
      text: 'Um túnel escorado com vigas, largo o bastante para uma carroça de mão. Há marcas de rodas no chão de terra.',
    },
    {
      name: 'a cozinha',
      text: 'Um fogão de pedra, panelas penduradas e uma mesa com uma faca cravada. Ratos fogem quando você entra.',
    },
    {
      name: 'o estábulo',
      text: 'Baias vazias e feno velho. Um cavalo magro relincha nervoso e bate o casco.',
    },
    {
      name: 'a sala do mapa',
      text: 'Um mapa da região pregado na parede, cheio de alfinetes e rotas de caravanas marcadas a carvão.',
    },
    {
      name: 'as celas',
      text: 'Três celas com grades enferrujadas. Uma está aberta, com as correntes jogadas no chão.',
    },
    {
      name: 'a capela profanada',
      text: 'Os bandos usaram a capela como depósito. O altar virou mesa de jogo e os bancos, lenha.',
    },
    {
      name: 'a torre de vigia',
      text: 'Uma escada de madeira sobe até uma plataforma com vista para a estrada. Há uma luneta quebrada e restos de cachimbo.',
    },
    {
      name: 'o salão de treino',
      text: 'Bonecos de palha furados, alvos riscados na parede e um círculo de areia para luta.',
    },
    {
      name: 'o porão alagado',
      text: 'A água sobe até o joelho e esconde degraus. Caixotes boiam batendo uns nos outros.',
    },
    {
      name: 'o escritório do contador',
      text: 'Uma escrivaninha atulhada de livros-caixa. Alguém anotava com cuidado cada roubo, com data e valor.',
    },
    {
      name: 'a ferraria',
      text: 'Uma forja ainda morna e ferraduras pela metade. O martelo ficou em cima da bigorna.',
    },
  ],
  boss: [
    {
      name: 'o salão do chefe',
      text: 'Tapetes roubados, uma cadeira de espaldar alto e um baú no pé dela. Quem manda aqui gosta de conforto.',
    },
    {
      name: 'a sala do tesouro do bando',
      text: 'Uma sala trancada por dentro, com moedas em pilhas tortas sobre a mesa e uma balança de pesar ouro.',
    },
  ],
  passages: [
    'pela porta de carvalho',
    'pelo corredor de tábuas',
    'pela escada de pedra',
    'pelo alçapão',
    'pela porta dos fundos',
    'pela passarela sobre o pátio',
    'pelo túnel escorado',
    'pela cortina de couro',
    'pelo buraco na parede',
    'pela escada de mão',
  ],
  encounterIntros: [
    'Vozes e risadas param de repente.',
    'Alguém grita "intruso!".',
    'Um assobio curto, e armas são sacadas.',
    'Uma cadeira arrasta no chão.',
  ],
  monsters: [
    { id: 'cao-de-guarda', weight: 1 },
    { id: 'bandido', weight: 3 },
    { id: 'besteiro', weight: 2 },
    { id: 'capanga', weight: 1 },
  ],
  bosses: ['besteiro', 'capanga', 'lider-bandido', 'mercenario-veterano'],
  leave:
    'Você deixa o esconderijo para trás e pega a estrada, olhando por cima do ombro de vez em quando.',
};
