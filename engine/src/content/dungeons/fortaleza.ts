import type { DungeonTheme } from '../../world/dungeon/types';

/** Fortalezas tomadas por exércitos sombrios: soldados, gigantes e demônios. */
export const fortaleza: DungeonTheme = {
  id: 'fortaleza',
  label: 'Fortaleza',
  names: {
    start: ['A Fortaleza', 'O Bastião', 'A Torre', 'A Cidadela', 'O Forte'],
    end: [
      'do Corvo Negro',
      'das Correntes',
      'de Ferro-Velho',
      'da Garra Vermelha',
      'do Último Cerco',
      'de Durgrim',
      'da Lua Sangrenta',
    ],
  },
  arrival: [
    'Muralhas negras se erguem no alto do morro, com bandeiras rasgadas ao vento. O portão está aberto, como se esperassem alguém.',
    'Uma torre torta sobre um rochedo, cercada de estacas com caveiras. Fumaça sai das janelas mais altas.',
    'O forte da fronteira foi tomado há meses. Por cima do portão, alguém pintou um olho vermelho com sangue.',
  ],
  entrance: [
    {
      name: 'o pátio de armas',
      text: 'Um pátio de terra batida com bonecos de treino furados e uma forca vazia. Ninguém de guarda no portão, o que é pior.',
    },
    {
      name: 'a barbacã',
      text: 'Um corredor estreito entre duas muralhas, com seteiras de onde se atira em quem entra. Estão vazias, por enquanto.',
    },
  ],
  rooms: [
    {
      name: 'o refeitório',
      text: 'Mesas compridas com restos de comida e canecas viradas. Alguém saiu às pressas no meio do jantar.',
    },
    {
      name: 'a sala de guerra',
      text: 'Um mapa enorme na mesa, com cidades marcadas com facas cravadas. A sua cidade é uma delas.',
    },
    {
      name: 'a armaria',
      text: 'Suportes de lanças vazios e uma pilha de escudos com o mesmo olho vermelho pintado.',
    },
    {
      name: 'o calabouço',
      text: 'Celas com grades enferrujadas e correntes nas paredes. Uma das portas foi arrancada por dentro.',
    },
    {
      name: 'a ferraria',
      text: 'Uma forja ainda quente, com pontas de flecha espalhadas pela bigorna e um balde de água fervendo.',
    },
    {
      name: 'o salão dos estandartes',
      text: 'Bandeiras de reinos derrotados pendem do teto, rasgadas e queimadas, como troféus.',
    },
    {
      name: 'os estábulos',
      text: 'Baias com feno podre e marcas de casco grandes demais para cavalos.',
    },
    {
      name: 'o adarve',
      text: 'O caminho no alto da muralha, exposto ao vento. Daqui se vê o vale inteiro e a fumaça das aldeias.',
    },
    {
      name: 'a capela profanada',
      text: 'O altar foi quebrado e no lugar dele há um círculo riscado no chão, ainda manchado.',
    },
    {
      name: 'o depósito de mantimentos',
      text: 'Sacos de grãos, barris de vinho azedo e carne salgada pendurada em ganchos.',
    },
    {
      name: 'a escadaria da torre',
      text: 'Degraus em espiral subindo pela parede de uma torre oca, sem corrimão e sem pressa de acabar.',
    },
    {
      name: 'o alojamento',
      text: 'Fileiras de beliches de madeira, botas no chão e cartas de baralho espalhadas.',
    },
    {
      name: 'a sala das correntes',
      text: 'Correntes grossas descem do teto até argolas no chão, presas a algo que já não está aqui.',
    },
    {
      name: 'o poço da guarnição',
      text: 'Um poço fundo no meio de uma sala abobadada. Um balde sobe e desce sozinho, rangendo.',
    },
    {
      name: 'a sala do tesoureiro',
      text: 'Um cofre de ferro aberto e vazio, livros de contas rasgados e um tinteiro derramado.',
    },
    {
      name: 'o portão interno',
      text: 'Um segundo portão, mais grosso que o primeiro, com marcas de machado de quem tentou sair.',
    },
  ],
  boss: [
    {
      name: 'o salão do comandante',
      text: 'Um salão alto com um trono de ferro sobre um estrado. Atrás dele, uma janela mostra o céu vermelho.',
    },
    {
      name: 'o alto da torre',
      text: 'O topo da torre, aberto ao vento, com um braseiro enorme aceso no meio e o vale inteiro lá embaixo.',
    },
  ],
  passages: [
    'pela escada da muralha',
    'pelo corredor das seteiras',
    'pela porta reforçada',
    'pelo túnel de fuga',
    'pela ponte levadiça interna',
    'pelo pátio dos fundos',
    'pela passarela de madeira',
    'pela escada em espiral',
    'pelo corredor dos estandartes',
    'pela grade do calabouço',
  ],
  encounterIntros: [
    'Uma corneta soa em algum lugar.',
    'Passos marcham no mesmo ritmo, cada vez mais perto.',
    'Alguém grita uma ordem numa língua áspera.',
    'O cheiro de enxofre chega antes deles.',
  ],
  monsters: [
    { id: 'hobgoblin-soldado', weight: 3 },
    { id: 'cavaleiro-negro', weight: 2 },
    { id: 'gigante-das-colinas', weight: 1 },
  ],
  bosses: ['cavaleiro-negro', 'gigante-das-colinas', 'senhor-da-guerra'],
  leave:
    'Você passa pelo portão sem olhar para trás. As bandeiras negras ainda batem ao vento lá em cima.',
};
