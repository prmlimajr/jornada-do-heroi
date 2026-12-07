import type { DungeonTheme } from '../../world/dungeon/types';

/** Ruínas de um império antigo: guardiões de pedra e bronze, luzes estranhas e magia esquecida. */
export const ruinas: DungeonTheme = {
  id: 'ruinas',
  label: 'Ruínas',
  names: {
    start: ['As Ruínas', 'O Templo Caído', 'A Cidadela Perdida', 'Os Salões', 'O Observatório'],
    end: [
      'de Aurelion',
      'do Sol Partido',
      'dos Reis-Magos',
      'de Ithamar',
      'da Primeira Coroa',
      'das Mil Colunas',
      'do Olho de Bronze',
    ],
  },
  arrival: [
    'Colunas quebradas despontam do mato como ossos de um gigante. No meio delas, uma escadaria larga desce para dentro da terra.',
    'Uma cúpula rachada, coberta de musgo, aparece entre as árvores. As portas de bronze estão abertas o bastante para uma pessoa passar.',
    'A estrada antiga termina num arco de mármore com letras que ninguém lê há mil anos. Do outro lado, o chão afunda em degraus.',
  ],
  entrance: [
    {
      name: 'o átrio',
      text: 'Um pátio de mármore rachado, com uma fonte seca no centro e estátuas sem cabeça nos cantos.',
    },
    {
      name: 'o pórtico',
      text: 'Um corredor largo sustentado por colunas, com mosaicos de batalhas antigas no chão. A luz de fora entra pelas frestas do teto.',
    },
  ],
  rooms: [
    {
      name: 'a biblioteca soterrada',
      text: 'Estantes de pedra tomadas de terra, com rolos de pergaminho que viram pó ao toque.',
    },
    {
      name: 'o salão das estátuas',
      text: 'Uma fileira de estátuas de reis com coroas pontudas. Todas olham para a mesma porta.',
    },
    {
      name: 'a câmara do relógio',
      text: 'Engrenagens de bronze do tamanho de rodas de carroça cobrem as paredes. Uma delas ainda gira, devagar.',
    },
    {
      name: 'o jardim interno',
      text: 'Um pátio sem teto onde as árvores cresceram por entre as lajes. Pássaros fogem quando você entra.',
    },
    {
      name: 'a sala do trono vazia',
      text: 'Um trono de pedra sem ninguém, com um tapete apodrecido levando até ele. O silêncio pesa.',
    },
    {
      name: 'o laboratório',
      text: 'Bancadas de pedra cobertas de vidro quebrado e manchas de cores que não deviam existir.',
    },
    {
      name: 'a galeria dos mosaicos',
      text: 'O chão inteiro é um mapa de pedrinhas coloridas, mostrando um mundo com mares onde hoje há desertos.',
    },
    {
      name: 'o tesouro saqueado',
      text: 'Cofres de pedra arrombados há séculos. Alguém deixou para trás uma moeda de ouro, presa numa rachadura.',
    },
    {
      name: 'a ponte suspensa',
      text: 'Uma ponte de pedra atravessa um salão desabado. Lá embaixo, só escuridão e o barulho de água.',
    },
    {
      name: 'o observatório',
      text: 'Uma sala redonda com o teto aberto para o céu e um aparelho de bronze apontado para as estrelas.',
    },
    {
      name: 'as termas',
      text: 'Piscinas de mármore vazias, com escadinhas e bancos. Ainda há um cheiro fraco de sal e perfume.',
    },
    {
      name: 'o quartel dos guardiões',
      text: 'Nichos altos na parede, do tamanho de um homem grande. Quase todos estão vazios.',
    },
    {
      name: 'a cripta dos fundadores',
      text: 'Sarcófagos com rostos de bronze polido, tão bem feitos que parecem respirar.',
    },
    {
      name: 'o salão dos ecos',
      text: 'Qualquer palavra dita aqui volta três vezes, cada vez com uma voz diferente.',
    },
    {
      name: 'a forja rúnica',
      text: 'Uma bigorna de pedra negra e um forno frio, cercados de runas que ainda brilham de leve.',
    },
    {
      name: 'o corredor das lanternas',
      text: 'Lanternas de vidro pendem do teto com uma chama azul que nunca se apagou.',
    },
  ],
  boss: [
    {
      name: 'o santuário central',
      text: 'Um salão enorme sob uma cúpula de vidro colorido. No centro, um altar com um cristal do tamanho de uma cabeça.',
    },
    {
      name: 'a câmara do conselho',
      text: 'Uma mesa redonda de pedra para doze, com cadeiras viradas. Na parede, o brasão de um império que não existe mais.',
    },
  ],
  passages: [
    'pela escadaria de mármore',
    'pelo corredor de colunas',
    'pela porta de bronze emperrada',
    'pelo túnel dos serviçais',
    'pela rampa em caracol',
    'pelo arco das estrelas',
    'pela galeria desabada',
    'pelo aqueduto seco',
    'pela passagem secreta atrás da tapeçaria',
    'pelos degraus cobertos de raízes',
  ],
  encounterIntros: [
    'Engrenagens rangem e algo se levanta.',
    'Uma luz se acende onde não havia lanterna.',
    'A poeira do chão treme com passos pesados.',
    'Runas na parede acendem, uma por uma.',
  ],
  monsters: [
    { id: 'fogo-fatuo', weight: 2 },
    { id: 'sentinela-de-pedra', weight: 3 },
    { id: 'guardiao-de-bronze', weight: 1 },
  ],
  bosses: ['guardiao-de-bronze', 'elemental-da-terra', 'golem-de-ferro'],
  leave: 'Você sobe de volta à luz do dia, entre colunas que já viram coisa pior do que você.',
};
