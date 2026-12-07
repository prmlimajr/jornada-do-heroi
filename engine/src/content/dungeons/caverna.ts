import type { DungeonTheme } from '../../world/dungeon/types';

/** Cavernas naturais: feras, aranhas e tribos de goblins. */
export const caverna: DungeonTheme = {
  id: 'caverna',
  label: 'Caverna',
  names: {
    start: ['A Caverna', 'A Toca', 'As Grutas', 'O Buraco', 'As Galerias'],
    end: [
      'dos Dentes-Podres',
      'do Riacho Negro',
      'da Garganta Funda',
      'de Pedravermelha',
      'dos Mil Ecos',
      'da Velha Mina',
      'do Morro Oco',
    ],
  },
  arrival: [
    'A boca da caverna se abre na encosta como uma ferida. Ossos roídos e penas espalhadas avisam que alguém mora aqui.',
    'Uma trilha de pegadas pequenas e tortas leva até uma fenda entre as rochas. De dentro vem cheiro de fumaça e carne queimada.',
    'Uma mina abandonada, com os trilhos enferrujados sumindo morro adentro. Alguém pendurou crânios de bicho na entrada.',
  ],
  entrance: [
    {
      name: 'a boca da caverna',
      text: 'A luz do dia morre poucos passos para dentro. Raízes descem do teto e o chão está coberto de folhas secas trazidas pelo vento.',
    },
    {
      name: 'o abrigo de pedra',
      text: 'Uma reentrância larga onde caçadores acampavam antigamente. Ainda há um círculo de pedras enegrecidas pela fogueira.',
    },
  ],
  rooms: [
    {
      name: 'a gruta das estalactites',
      text: 'Pontas de pedra pendem do teto como dentes, pingando sem parar. O barulho das gotas não deixa ouvir mais nada.',
    },
    {
      name: 'o lago subterrâneo',
      text: 'Um lago escuro e parado ocupa quase toda a gruta. Uma faixa estreita de pedra contorna a margem.',
    },
    {
      name: 'a galeria dos cogumelos',
      text: 'Cogumelos pálidos do tamanho de cadeiras brilham num verde fraco, o bastante para ver o caminho.',
    },
    {
      name: 'o salão das fogueiras',
      text: 'Restos de fogueiras e ossos roídos por toda parte. Pinturas de lanças e luas cobrem as paredes.',
    },
    {
      name: 'a passagem dos ventos',
      text: 'Um túnel por onde o ar passa assobiando. A chama de qualquer tocha deita para o lado.',
    },
    {
      name: 'a câmara de cristal',
      text: 'Veios de cristal branco correm pelas paredes e devolvem a luz em mil pontinhos.',
    },
    {
      name: 'o depósito dos goblins',
      text: 'Sacos furados, barris sem tampa e uma pilha de coisas roubadas que ninguém conseguiu usar: um sino, uma roda, uma bota sem par.',
    },
    {
      name: 'o poço de lama',
      text: 'O chão afunda numa lama morna que borbulha devagar. Pedras maiores servem de ponte.',
    },
    {
      name: 'a gruta das teias',
      text: 'Fios grossos e pegajosos cruzam o teto. Embrulhos do tamanho de ovelhas pendem deles, imóveis.',
    },
    {
      name: 'o túnel da mina',
      text: 'Escoras de madeira apodrecida seguram o teto, mal. Uma picareta ficou cravada na parede, como se o mineiro tivesse saído correndo.',
    },
    {
      name: 'o covil das feras',
      text: 'Palha amassada, tufos de pelo e um fedor forte. Marcas de garra riscam a pedra na altura do seu peito.',
    },
    {
      name: 'a ponte de pedra',
      text: 'Um arco natural de rocha cruza um abismo. Lá embaixo, muito longe, corre um rio que você só escuta.',
    },
    {
      name: 'a sala do totem',
      text: 'Um tronco entalhado com rostos de bicho ocupa o centro, enfeitado com dentes e trapos coloridos.',
    },
    {
      name: 'a gruta dos morcegos',
      text: 'O teto se mexe. Milhares de morcegos dormem pendurados, e o chão é um tapete de sujeira deles.',
    },
    {
      name: 'a fenda quente',
      text: 'Uma rachadura no chão solta um vapor quente com cheiro de ovo. As paredes suam.',
    },
    {
      name: 'o salão desabado',
      text: 'Metade do teto caiu há muito tempo. É preciso escalar os blocos para atravessar.',
    },
  ],
  boss: [
    {
      name: 'o salão do chefe',
      text: 'A maior gruta de todas, com um trono feito de pedras empilhadas e peles. Troféus de caça cobrem as paredes.',
    },
    {
      name: 'o fundo da caverna',
      text: 'O último salão, de teto tão alto que a luz não alcança. Ossos grandes demais para serem de gente estão espalhados pelo chão.',
    },
  ],
  passages: [
    'pelo túnel apertado',
    'pela rampa de cascalho',
    'pela fenda estreita',
    'pelo leito do riacho seco',
    'pela galeria baixa, quase de quatro',
    'pela escada escavada na rocha',
    'pelos trilhos da mina',
    'pelo túnel das raízes',
    'pela passagem úmida',
    'pela corda pendurada',
  ],
  encounterIntros: [
    'Olhos brilham no escuro.',
    'Um rosnado baixo ecoa na pedra.',
    'Você ouve cochichos agudos e o barulho de armas sendo erguidas.',
    'Algo cheira o ar e para de mastigar.',
  ],
  monsters: [
    { id: 'rato-gigante', weight: 1 },
    { id: 'goblin-arqueiro', weight: 2 },
    { id: 'goblin-lanceiro', weight: 2 },
    { id: 'lobo', weight: 2 },
    { id: 'aranha-gigante', weight: 1 },
  ],
  bosses: ['lobo', 'aranha-gigante', 'chefe-goblin', 'ogro'],
  leave: 'Você volta à boca da caverna e aperta os olhos contra a luz do dia.',
};
