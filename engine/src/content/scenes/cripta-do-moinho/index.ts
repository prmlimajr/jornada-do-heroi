import type { Adventure, Scene } from '../../../scenes/types';

/**
 * A Cripta do Moinho — primeira aventura, escrita à mão.
 *
 * O moleiro Aldo sumiu há três noites. Desde então a roda do moinho gira sem água
 * e luzes verdes piscam nas frestas. Sob o moinho existe uma cripta antiga, onde uma
 * caveira sussurrante prendeu o moleiro num transe.
 *
 * Mapa:
 *   moinho ─┬─ salao ─┬─ mezanino
 *           │         └─ escada ─┐
 *           └─ porao ────────────┴─ corredor ─┬─ ossuario
 *                                             └─ camara ── final
 *
 * Flags: dica_pastor, porao_achado, alcapao_aberto, chave, leu_diario, ratos_fora,
 *        runas_lidas, amuleto, respeito.
 * Na fase 3, os ratos (porão) e o moleiro enfeitiçado (câmara) viram combates.
 */

export const criptaDoMoinho: Adventure = {
  id: 'cripta-do-moinho',
  name: 'A Cripta do Moinho',
  startSceneId: 'cripta.moinho',
};

export const criptaScenes: Scene[] = [
  {
    id: 'cripta.moinho',
    tags: ['exterior'],
    text: [
      {
        when: [{ type: 'revisit' }],
        text:
          'Você está de volta ao pátio do moinho. A roda continua girando no leito seco do ' +
          'riacho, rangendo como se reclamasse de cada volta.',
      },
      {
        text:
          'O sol se põe atrás das colinas quando você chega ao moinho do velho Aldo. A roda ' +
          'gira devagar, mas o riacho que deveria movê-la está seco há semanas. Pelas frestas ' +
          'das tábuas escapa uma luz esverdeada que não vem de nenhuma vela. Na estrada, um ' +
          'pastor recolhe as ovelhas com pressa, olhando para o moinho de soslaio.',
      },
    ],
    choices: [
      {
        id: 'entrar',
        label: 'Entrar pela porta da frente',
        success: { next: 'cripta.salao' },
      },
      {
        id: 'procurar-entrada',
        label: 'Rodear o moinho procurando outra entrada',
        requires: [{ type: 'not', condition: { type: 'flag', flag: 'porao_achado' } }],
        check: { skill: 'percepcao', dc: 12 },
        success: {
          text:
            'Atrás de uma pilha de lenha podre você encontra uma portinhola de madeira no chão, ' +
            'meio enterrada. Ela leva ao porão.',
          effects: [{ type: 'setFlag', flag: 'porao_achado' }],
        },
        failure: {
          text: 'Você rodeia o moinho tropeçando no mato alto, mas não encontra nada além de lama.',
        },
      },
      {
        id: 'porao',
        label: 'Descer pela portinhola do porão',
        requires: [{ type: 'flag', flag: 'porao_achado' }],
        success: { next: 'cripta.porao' },
      },
      {
        id: 'pastor',
        label: 'Falar com o pastor na estrada',
        once: true,
        success: {
          text:
            '"O Aldo? Bom homem, mas andava estranho desde que achou umas pedras velhas cavando ' +
            'o porão. Falava sozinho, dizia que alguém o chamava lá de baixo." O pastor baixa a ' +
            'voz. "Ele guardava uma chave atrás do relógio do mezanino. Se for entrar aí, ' +
            'que os deuses te acompanhem."',
          effects: [{ type: 'setFlag', flag: 'dica_pastor' }],
        },
      },
    ],
  },
  {
    id: 'cripta.salao',
    text: [
      {
        when: [{ type: 'flag', flag: 'alcapao_aberto' }],
        text:
          'O salão do moinho, coberto de farinha. O alçapão no chão está aberto, e de lá ' +
          'sobe um ar frio que cheira a terra revirada.',
      },
      {
        text:
          'O salão está coberto por uma camada fina de farinha, marcada por pegadas que vão e ' +
          'voltam sempre do mesmo lugar: um alçapão no chão, preso por uma corrente grossa e um ' +
          'cadeado. A luz verde escapa pelas frestas dele. Uma escada de madeira sobe até o mezanino.',
      },
    ],
    choices: [
      {
        id: 'descer',
        label: 'Descer pelo alçapão aberto',
        requires: [{ type: 'flag', flag: 'alcapao_aberto' }],
        success: { next: 'cripta.escada' },
      },
      {
        id: 'chave',
        label: 'Abrir o cadeado com a chave do moleiro',
        requires: [
          { type: 'flag', flag: 'chave' },
          { type: 'not', condition: { type: 'flag', flag: 'alcapao_aberto' } },
        ],
        success: {
          text: 'A chave gira com um estalo seco. A corrente desliza e cai no chão.',
          effects: [{ type: 'setFlag', flag: 'alcapao_aberto' }],
          next: 'cripta.escada',
        },
      },
      {
        id: 'gazuas',
        label: 'Abrir o cadeado com gazuas',
        requires: [
          { type: 'trained', skill: 'ladinagem' },
          { type: 'not', condition: { type: 'flag', flag: 'alcapao_aberto' } },
        ],
        check: { skill: 'ladinagem', dc: 13 },
        success: {
          text: 'Alguns segundos de paciência e o cadeado se rende com um clique satisfatório.',
          effects: [
            { type: 'setFlag', flag: 'alcapao_aberto' },
            { type: 'addXp', amount: 10 },
          ],
          next: 'cripta.escada',
        },
        failure: { text: 'O mecanismo enferrujado resiste. Talvez com mais calma...' },
      },
      {
        id: 'forcar',
        label: 'Arrebentar a corrente à força',
        requires: [{ type: 'not', condition: { type: 'flag', flag: 'alcapao_aberto' } }],
        check: { skill: 'atletismo', dc: 15 },
        success: {
          text: 'Você firma os pés e puxa. Um elo se abre com um estalo e a corrente despenca.',
          effects: [
            { type: 'setFlag', flag: 'alcapao_aberto' },
            { type: 'addXp', amount: 10 },
          ],
          next: 'cripta.escada',
        },
        failure: {
          text: 'A corrente não cede, mas o seu ombro sim. Algo estala, e não é o ferro.',
          effects: [{ type: 'damage', dice: '1d4' }],
        },
      },
      {
        id: 'mezanino',
        label: 'Subir ao mezanino',
        success: { next: 'cripta.mezanino' },
      },
      {
        id: 'sair',
        label: 'Sair para o pátio',
        success: { next: 'cripta.moinho' },
      },
    ],
  },
  {
    id: 'cripta.mezanino',
    text:
      'O mezanino guarda sacos de farinha empilhados, uma mesa com um caderno aberto e, na ' +
      'parede, um relógio de pêndulo parado à meia-noite. Algo pequeno corre entre os sacos.',
    choices: [
      {
        id: 'diario',
        label: 'Ler o caderno do moleiro',
        once: true,
        success: {
          text:
            'A letra de Aldo vai ficando torta página após página. "Achei uma porta de pedra sob ' +
            'o porão. Lá dentro, uma caveira com runas. Ela fala comigo. Diz que pode trazer a ' +
            'Lena de volta." Lena era a filha dele, morta no inverno passado. A última página ' +
            'só diz: "Ela prometeu."',
          effects: [
            { type: 'setFlag', flag: 'leu_diario' },
            { type: 'addXp', amount: 10 },
          ],
        },
      },
      {
        id: 'relogio',
        label: 'Procurar a chave atrás do relógio, como disse o pastor',
        requires: [
          { type: 'flag', flag: 'dica_pastor' },
          { type: 'not', condition: { type: 'flag', flag: 'chave' } },
        ],
        success: {
          text: 'Atrás do pêndulo, pendurada num prego, está uma chave de ferro pesada.',
          effects: [{ type: 'setFlag', flag: 'chave' }],
        },
      },
      {
        id: 'sacos',
        label: 'Revistar os sacos de farinha',
        once: true,
        check: { skill: 'percepcao', dc: 14 },
        success: {
          text:
            'Dentro de um saco você encontra uma bolsinha com moedas e, presa a ela, uma chave ' +
            'de ferro pesada.',
          effects: [
            { type: 'setFlag', flag: 'chave' },
            { type: 'addGold', amount: 8 },
          ],
        },
        failure: {
          text: 'Só farinha, traças e um rato indignado que morde seu dedo antes de fugir.',
          effects: [{ type: 'damage', dice: '1' }],
        },
      },
      {
        id: 'descer',
        label: 'Descer ao salão',
        success: { next: 'cripta.salao' },
      },
    ],
  },
  {
    id: 'cripta.porao',
    text: [
      {
        when: [{ type: 'flag', flag: 'ratos_fora' }],
        text:
          'O porão está em silêncio agora. No fundo, a parede quebrada revela uma passagem de ' +
          'pedra antiga, muito mais velha que o moinho.',
      },
      {
        text:
          'O porão fede a grão podre. Olhos vermelhos brilham no escuro: ratos do tamanho de cães ' +
          'se amontoam sobre os sacos, guinchando para você. Atrás deles, uma parte da parede ' +
          'desabou e revela uma passagem de pedra antiga.',
      },
    ],
    choices: [
      {
        id: 'passagem',
        label: 'Seguir pela passagem de pedra',
        requires: [{ type: 'flag', flag: 'ratos_fora' }],
        success: { next: 'cripta.corredor' },
      },
      {
        id: 'espantar',
        label: 'Espantar os ratos com gritos e pancadas',
        requires: [{ type: 'not', condition: { type: 'flag', flag: 'ratos_fora' } }],
        check: { skill: 'intimidacao', dc: 13 },
        success: {
          text: 'Você avança berrando e batendo nos caibros. Os ratos fogem por buracos na parede.',
          effects: [
            { type: 'setFlag', flag: 'ratos_fora' },
            { type: 'addXp', amount: 15 },
          ],
        },
        failure: {
          text: 'Os ratos não se impressionam. Eles avançam, mordendo suas pernas antes de recuar.',
          effects: [{ type: 'damage', dice: '1d6' }],
        },
      },
      {
        id: 'lutar',
        label: 'Atacar os ratos',
        requires: [{ type: 'not', condition: { type: 'flag', flag: 'ratos_fora' } }],
        check: { skill: 'luta', dc: 13 },
        success: {
          text: 'Dois ratos caem sob seus golpes. O resto da ninhada some nos buracos da parede.',
          effects: [
            { type: 'setFlag', flag: 'ratos_fora' },
            { type: 'addXp', amount: 15 },
          ],
        },
        failure: {
          text: 'Os ratos são rápidos demais. Dentes afiados encontram seu braço.',
          effects: [{ type: 'damage', dice: '1d6' }],
        },
      },
      {
        id: 'esgueirar',
        label: 'Esgueirar-se pelas sombras até a passagem',
        requires: [{ type: 'not', condition: { type: 'flag', flag: 'ratos_fora' } }],
        check: { skill: 'furtividade', dc: 14 },
        success: {
          text: 'Colado à parede, você passa pelos ratos sem que eles percebam.',
          effects: [{ type: 'addXp', amount: 10 }],
          next: 'cripta.corredor',
        },
        failure: {
          text: 'Um saco cai com estrondo. A ninhada inteira se vira para você e ataca.',
          effects: [{ type: 'damage', dice: '1d6' }],
        },
      },
      {
        id: 'sair',
        label: 'Voltar para o pátio',
        success: { next: 'cripta.moinho' },
      },
    ],
  },
  {
    id: 'cripta.escada',
    text:
      'Degraus de pedra descem em espiral pela escuridão, gastos por passos de séculos. Nas ' +
      'paredes, runas entalhadas brilham fracas no mesmo verde das frestas. Alguns degraus ' +
      'parecem soltos.',
    choices: [
      {
        id: 'cuidado',
        label: 'Descer com cuidado, testando cada degrau',
        check: { skill: 'percepcao', dc: 13 },
        success: {
          text: 'Você percebe um degrau falso a tempo e passa por cima dele.',
          next: 'cripta.corredor',
        },
        failure: {
          text: 'Um degrau cede sob seu peso e você rola até o fim da escada.',
          effects: [{ type: 'damage', dice: '1d6' }],
          next: 'cripta.corredor',
        },
      },
      {
        id: 'correr',
        label: 'Descer saltando os degraus',
        check: { skill: 'acrobacia', dc: 15 },
        success: {
          text: 'Você desce num só fôlego, pulando de degrau em degrau como quem dança.',
          effects: [{ type: 'addXp', amount: 5 }],
          next: 'cripta.corredor',
        },
        failure: {
          text: 'Seu pé encontra o degrau falso. A queda é longa e dolorosa.',
          effects: [{ type: 'damage', dice: '2d4' }],
          next: 'cripta.corredor',
        },
      },
      {
        id: 'runas',
        label: 'Estudar as runas',
        requires: [{ type: 'trained', skill: 'misticismo' }],
        once: true,
        check: { skill: 'misticismo', dc: 12 },
        success: {
          text:
            'São runas de selamento: alguém, há muito tempo, prendeu algo aqui embaixo. A fórmula ' +
            'que mantinha o selo foi quebrada por dentro. Você memoriza a sequência inversa.',
          effects: [
            { type: 'setFlag', flag: 'runas_lidas' },
            { type: 'addXp', amount: 10 },
          ],
        },
        failure: { text: 'As runas são antigas demais. Você reconhece só o sentido de "prender".' },
      },
      {
        id: 'subir',
        label: 'Voltar ao salão',
        success: { next: 'cripta.salao' },
      },
    ],
  },
  {
    id: 'cripta.corredor',
    text: [
      {
        when: [{ type: 'revisit' }],
        text: 'O corredor das criptas. O canto continua vindo da câmara ao fundo.',
      },
      {
        text:
          'Um corredor estreito se estende entre nichos cheios de ossos amarelados. De algum lugar ' +
          'à frente vem um canto baixo, sempre a mesma frase, repetida por uma voz rouca. À ' +
          'esquerda, uma abertura dá para um ossuário.',
      },
    ],
    choices: [
      {
        id: 'ossuario',
        label: 'Entrar no ossuário',
        success: { next: 'cripta.ossuario' },
      },
      {
        id: 'camara',
        label: 'Seguir o canto até a câmara',
        success: { next: 'cripta.camara' },
      },
      {
        id: 'sair',
        label: 'Voltar à superfície',
        success: {
          text: 'Você refaz o caminho e respira o ar da noite.',
          next: 'cripta.moinho',
        },
      },
    ],
  },
  {
    id: 'cripta.ossuario',
    text:
      'Crânios empilhados até o teto formam paredes inteiras. No centro, sobre um esqueleto ' +
      'deitado com as mãos cruzadas, repousa um amuleto de prata com o símbolo de um sol.',
    choices: [
      {
        id: 'amuleto',
        label: 'Pegar o amuleto de prata',
        once: true,
        check: { skill: 'reflexos', dc: 13 },
        success: {
          text:
            'Ao erguer o amuleto, uma pilha de crânios desaba. Você salta para trás a tempo, com ' +
            'o amuleto na mão. Ele está morno, como se tivesse vida própria.',
          effects: [
            { type: 'setFlag', flag: 'amuleto' },
            { type: 'addXp', amount: 10 },
          ],
        },
        failure: {
          text:
            'Ao erguer o amuleto, uma pilha de crânios desaba sobre você. Machucado, mas com o ' +
            'amuleto na mão.',
          effects: [
            { type: 'setFlag', flag: 'amuleto' },
            { type: 'damage', dice: '1d4' },
          ],
        },
      },
      {
        id: 'rezar',
        label: 'Fazer uma prece pelos mortos',
        once: true,
        success: {
          text: 'Você murmura uma prece. Por um instante, o ar parece menos pesado.',
          effects: [
            { type: 'setFlag', flag: 'respeito' },
            { type: 'heal', dice: '1d4' },
            { type: 'addXp', amount: 5 },
          ],
        },
      },
      {
        id: 'voltar',
        label: 'Voltar ao corredor',
        success: { next: 'cripta.corredor' },
      },
    ],
  },
  {
    id: 'cripta.camara',
    text:
      'Uma câmara circular, iluminada pelo verde doentio. Ajoelhado diante de um altar, um homem ' +
      'magro e sujo de farinha repete a mesma frase sem parar: é Aldo, o moleiro. Sobre o altar, ' +
      'uma caveira coberta de runas sussurra, e os olhos vazios dela se voltam para você.',
    choices: [
      {
        id: 'lena',
        label: 'Lembrar Aldo de Lena e do que ela iria querer',
        requires: [{ type: 'flag', flag: 'leu_diario' }],
        check: { skill: 'diplomacia', dc: 10 },
        success: {
          text:
            '"Lena não ia querer isso, Aldo." O moleiro para de cantar. Lágrimas abrem trilhas ' +
            'na farinha do rosto. Ele se levanta, agarra a caveira e a espatifa contra o chão.',
          effects: [{ type: 'addXp', amount: 20 }],
          next: 'cripta.final',
        },
        failure: {
          text: 'Aldo hesita, mas a caveira sussurra mais alto, e ele avança contra você.',
          effects: [{ type: 'damage', dice: '1d6' }],
        },
      },
      {
        id: 'convencer',
        label: 'Tentar despertar o moleiro do transe',
        check: { skill: 'diplomacia', dc: 15 },
        success: {
          text:
            'Sua voz atravessa o transe. Aldo pisca, confuso, e então vê a caveira como ela é. ' +
            'Com um grito, ele a derruba do altar e ela se parte.',
          next: 'cripta.final',
        },
        failure: {
          text: 'Aldo se vira com os olhos verdes e vazios e acerta você com um castiçal.',
          effects: [{ type: 'damage', dice: '1d6' }],
        },
      },
      {
        id: 'golpear',
        label: 'Avançar e despedaçar a caveira',
        check: { skill: 'luta', dc: 14 },
        success: {
          text: 'Você passa por Aldo e golpeia a caveira, que explode em fragmentos de osso e luz.',
          next: 'cripta.final',
        },
        failure: {
          text: 'Aldo se joga no caminho e a caveira cospe uma chama verde que queima sua pele.',
          effects: [{ type: 'damage', dice: '1d8' }],
        },
      },
      {
        id: 'dissipar',
        label: 'Desfazer o encantamento da caveira',
        requires: [
          {
            type: 'any',
            conditions: [
              { type: 'class', classId: 'arcanista' },
              { type: 'flag', flag: 'runas_lidas' },
            ],
          },
        ],
        lockedLabel: 'Desfazer o encantamento da caveira (exige conhecimento das runas)',
        check: { skill: 'misticismo', dc: 13 },
        success: {
          text:
            'Você recita a sequência inversa das runas. A luz verde vacila e se apaga. A caveira ' +
            'racha ao meio e Aldo desaba, livre.',
          effects: [{ type: 'addXp', amount: 15 }],
          next: 'cripta.final',
        },
        failure: {
          text: 'A magia escapa do seu controle e volta contra você numa descarga gelada.',
          effects: [{ type: 'damage', dice: '1d6' }],
        },
      },
      {
        id: 'amuleto',
        label: 'Erguer o amuleto de prata contra a caveira',
        requires: [{ type: 'flag', flag: 'amuleto' }],
        success: {
          text:
            'O sol de prata se acende na sua mão. A caveira grita, um som que você sente nos ' +
            'dentes, e se desfaz em pó. Aldo cai de joelhos, livre.',
          effects: [{ type: 'addXp', amount: 25 }],
          next: 'cripta.final',
        },
      },
      {
        id: 'recuar',
        label: 'Recuar para o corredor',
        success: { next: 'cripta.corredor' },
      },
    ],
  },
  {
    id: 'cripta.final',
    text: [
      {
        when: [{ type: 'flag', flag: 'respeito' }],
        text:
          'O silêncio volta à cripta. Lá fora, o riacho volta a correr e a roda do moinho gira ' +
          'como deve. Aldo, envergonhado, insiste em pagar pelo que fez. Ao sair, você tem a ' +
          'impressão de ouvir, vindo do ossuário, um suspiro de alívio.',
      },
      {
        text:
          'O silêncio volta à cripta. Lá fora, o riacho volta a correr e a roda do moinho gira ' +
          'como deve. Aldo, envergonhado, insiste em pagar pelo que fez. A vila vai ouvir falar ' +
          'de você.',
      },
    ],
    onEnter: [
      { type: 'addXp', amount: 50 },
      { type: 'addGold', amount: 30 },
      { type: 'endAdventure', result: 'victory' },
    ],
    choices: [],
  },
];
