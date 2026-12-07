import type { DungeonTheme } from '../../world/dungeon/types';

/** Catacumbas e criptas: mortos-vivos, pó e silêncio. */
export const cripta: DungeonTheme = {
  id: 'cripta',
  label: 'Cripta',
  names: {
    start: ['As Catacumbas', 'A Cripta', 'O Ossuário', 'O Mausoléu', 'As Tumbas'],
    end: [
      'de Vel-Arun',
      'do Rei Sem Nome',
      'da Dama Cinzenta',
      'dos Sete Selos',
      'de Morrogris',
      'do Bispo Caído',
      'da Família Valdrin',
    ],
  },
  arrival: [
    'Uma escadaria de pedra desce para dentro da colina. O ar que sobe lá de baixo é frio e cheira a terra velha.',
    'Atrás de um portão de ferro torcido, degraus gastos somem no escuro. Alguém riscou um aviso na pedra, mas o tempo apagou as letras.',
    'Uma lápide tombada revela um buraco quadrado no chão. Lá embaixo, uma luz fraca e azulada vem e vai.',
  ],
  entrance: [
    {
      name: 'o vestíbulo',
      text: 'Um vestíbulo baixo, com bancos de pedra encostados nas paredes e nomes gravados no teto. A luz de fora ainda chega até aqui.',
    },
    {
      name: 'a capela da entrada',
      text: 'Uma capelinha de oração para os que desciam para enterrar os seus. O altar está vazio e as velas viraram poças de sebo endurecido.',
    },
  ],
  rooms: [
    {
      name: 'a galeria dos nichos',
      text: 'Nichos cavados na rocha cobrem as paredes do chão ao teto, cada um com um crânio olhando para fora.',
    },
    {
      name: 'a sala das urnas',
      text: 'Urnas de barro em prateleiras tortas. Várias estão quebradas, e as cinzas formam montinhos no chão.',
    },
    {
      name: 'o salão das colunas',
      text: 'Colunas grossas sustentam um teto que já cedeu num canto. Os passos ecoam longe demais.',
    },
    {
      name: 'a câmara do embalsamador',
      text: 'Mesas de pedra com sulcos para escorrer líquidos e uma estante de potes lacrados. O cheiro de ervas ainda resiste.',
    },
    {
      name: 'o poço seco',
      text: 'Um poço largo no meio da sala, sem água e sem fundo à vista. Uma corrente pende da roldana, balançando sem vento.',
    },
    {
      name: 'a cripta dos cavaleiros',
      text: 'Sarcófagos com figuras de guerreiros esculpidas na tampa, mãos cruzadas sobre espadas de pedra.',
    },
    {
      name: 'o corredor dos epitáfios',
      text: 'Placas de bronze esverdeado contam vidas que ninguém mais lembra. Algumas foram arrancadas à força.',
    },
    {
      name: 'a sala alagada',
      text: 'Água escura cobre o chão até a canela. Coisas pequenas boiam e você prefere não olhar de perto.',
    },
    {
      name: 'o relicário',
      text: 'Pequenos altares com caixas de vidro, todas vazias. Marcas de dedos no pó mostram que alguém passou por aqui antes.',
    },
    {
      name: 'a sala dos sinos',
      text: 'Sinos de bronze pendem do teto em cordas apodrecidas. Um deles toca sozinho, bem baixinho, quando você entra.',
    },
    {
      name: 'a cela do vigia',
      text: 'Uma salinha com um catre de pedra e uma lanterna apagada. O vigia, se houve um, nunca saiu daqui.',
    },
    {
      name: 'a escadaria partida',
      text: 'Uma escada desce em espiral e para no meio, partida. Do outro lado do vão, a passagem continua.',
    },
    {
      name: 'o ossuário menor',
      text: 'Ossos empilhados com cuidado, tíbias de um lado e costelas de outro, como lenha à espera do inverno.',
    },
    {
      name: 'a sala dos afrescos',
      text: 'Pinturas desbotadas mostram uma procissão descendo para a terra. Os rostos foram raspados um a um.',
    },
    {
      name: 'a câmara das velas',
      text: 'Centenas de tocos de vela cobrem o chão. Algumas ainda estão quentes, embora ninguém as tenha acendido.',
    },
    {
      name: 'o columbário',
      text: 'Pequenos buracos redondos na parede guardam potes de cinzas, cada um com um nome riscado na tampa.',
    },
  ],
  boss: [
    {
      name: 'o salão do trono de ossos',
      text: 'Um salão alto com um trono feito de ossos encaixados. Tochas de chama azul queimam sem fumaça.',
    },
    {
      name: 'a cripta selada',
      text: 'A última câmara, de teto abobadado. No centro, um sarcófago aberto por dentro, com a tampa jogada a metros de distância.',
    },
  ],
  passages: [
    'pelo corredor de pedra úmida',
    'pela escada em caracol',
    'pelo arco baixo',
    'pela passagem estreita',
    'pela porta de bronze',
    'pelo túnel de terra',
    'pela galeria de arcos',
    'pela fenda na parede',
    'pelos degraus gastos',
    'pela grade arrombada',
  ],
  encounterIntros: [
    'Ossos estalam no escuro.',
    'Um cheiro de carne velha chega antes deles.',
    'Algo se arrasta entre as sombras e para quando você para.',
    'A temperatura cai de repente.',
  ],
  monsters: [
    { id: 'rato-gigante', weight: 1 },
    { id: 'esqueleto', weight: 3 },
    { id: 'zumbi', weight: 2 },
    { id: 'carnical', weight: 1 },
  ],
  bosses: ['zumbi', 'carnical', 'cavaleiro-sepulcral', 'necromante'],
  leave: 'Você sobe os degraus de volta e respira fundo o ar de fora, que nunca pareceu tão limpo.',
};
