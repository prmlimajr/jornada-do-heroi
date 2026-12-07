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
 * Combates: ratos gigantes (porão), esqueleto (ossuário), Aldo + caveira sussurrante (câmara).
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
        id: 'acampar',
        label: 'Acampar no pátio e descansar até recuperar as forças',
        once: true,
        success: {
          text:
            'Você acende uma pequena fogueira longe das frestas verdes e dorme em turnos curtos. ' +
            'Quando o céu clareia, o corpo dói menos. Mas uma noite assim não se repete: a ' +
            'coisa lá embaixo sabe que você está aqui.',
          effects: [
            { type: 'heal', dice: 'full' },
            { type: 'restoreMp', dice: 'full' },
          ],
        },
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
          effects: [{ type: 'damage', dice: '1d4', cause: 'teimosia contra uma corrente' }],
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
            'Dentro de um saco você encontra uma bolsinha com moedas, um frasco de líquido ' +
            'vermelho e, presa a ela, uma chave de ferro pesada.',
          effects: [
            { type: 'setFlag', flag: 'chave' },
            { type: 'addGold', amount: 8 },
            { type: 'addItem', itemId: 'pocao-de-cura' },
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
          text: 'Os ratos não se impressionam. Dois deles saltam sobre você!',
          combat: {
            enemies: [{ monster: 'rato-gigante', count: 2 }],
            victory: {
              text: 'O último rato tomba. O resto da ninhada some guinchando pelos buracos da parede.',
              effects: [{ type: 'setFlag', flag: 'ratos_fora' }],
            },
            fled: {
              text: 'Você sobe a portinhola às pressas e a fecha com o pé. Os guinchos ficam lá embaixo.',
              next: 'cripta.moinho',
            },
          },
        },
      },
      {
        id: 'lutar',
        label: 'Atacar os ratos',
        requires: [{ type: 'not', condition: { type: 'flag', flag: 'ratos_fora' } }],
        success: {
          text: 'Você avança contra a ninhada. Os dois maiores ratos vêm ao seu encontro.',
          combat: {
            enemies: [{ monster: 'rato-gigante', count: 2 }],
            victory: {
              text: 'O último rato tomba. O resto da ninhada some guinchando pelos buracos da parede.',
              effects: [{ type: 'setFlag', flag: 'ratos_fora' }],
            },
            fled: {
              text: 'Você sobe a portinhola às pressas e a fecha com o pé. Os guinchos ficam lá embaixo.',
              next: 'cripta.moinho',
            },
          },
        },
      },
      {
        id: 'ninho',
        label: 'Revirar o ninho dos ratos',
        requires: [{ type: 'flag', flag: 'ratos_fora' }],
        once: true,
        success: {
          text:
            'Entre palha, grãos roídos e ossinhos você acha um escudo redondo de madeira, ' +
            'arrastado até ali sabe-se lá de onde, e algumas moedas esverdeadas.',
          effects: [
            { type: 'addItem', itemId: 'escudo-leve' },
            { type: 'addGold', amount: 4 },
          ],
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
          text: 'Um saco cai com estrondo. A ninhada inteira se vira para você!',
          combat: {
            enemies: [{ monster: 'rato-gigante', count: 2 }],
            victory: {
              text: 'O último rato tomba. O resto da ninhada some guinchando pelos buracos da parede.',
              effects: [{ type: 'setFlag', flag: 'ratos_fora' }],
            },
            fled: {
              text: 'Você sobe a portinhola às pressas e a fecha com o pé. Os guinchos ficam lá embaixo.',
              next: 'cripta.moinho',
            },
          },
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
          effects: [{ type: 'damage', dice: '1d6', cause: 'uma queda na escada da cripta' }],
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
          effects: [{ type: 'damage', dice: '2d4', cause: 'uma queda na escada da cripta' }],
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
        id: 'nichos',
        label: 'Vasculhar os nichos de ossos',
        once: true,
        check: { skill: 'percepcao', dc: 13 },
        success: {
          text: 'Enfiando a mão entre crânios e costelas, você encontra o que os mortos levaram.',
          effects: [{ type: 'rollLoot', table: 'nd-1' }],
        },
        failure: {
          text: 'Um crânio rola do nicho e se espatifa no chão. O canto, lá na frente, para por um instante.',
        },
      },
      {
        id: 'folego',
        label: 'Recuperar o fôlego num nicho vazio',
        once: true,
        success: {
          text: 'Você se encosta na pedra fria e respira fundo. O canto não para.',
          effects: [{ type: 'heal', dice: '1d6' }],
        },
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
    text: [
      {
        when: [{ type: 'flag', flag: 'amuleto' }],
        text: 'O ossuário está quieto. Os ossos do guardião continuam espalhados pelo chão.',
      },
      {
        text:
          'Crânios empilhados até o teto formam paredes inteiras. No centro, sobre um esqueleto ' +
          'deitado com as mãos cruzadas, repousa um amuleto de prata com o símbolo de um sol.',
      },
    ],
    choices: [
      {
        id: 'amuleto',
        label: 'Pegar o amuleto de prata',
        requires: [{ type: 'not', condition: { type: 'flag', flag: 'amuleto' } }],
        success: {
          text:
            'Seus dedos mal tocam a prata quando o esqueleto agarra seu pulso. Ossos estalam, ' +
            'uma espada enferrujada sai da bainha podre, e o guardião se levanta.',
          combat: {
            enemies: [{ monster: 'esqueleto' }],
            victory: {
              text:
                'O esqueleto desmorona numa pilha de ossos que não se move mais. O amuleto agora ' +
                'é seu. Ele está morno, como se tivesse vida própria. Entre as oferendas aos pés ' +
                'do guardião há uma maça de ferro, ainda firme. Contra ossos, nada melhor.',
              effects: [
                { type: 'setFlag', flag: 'amuleto' },
                { type: 'addItem', itemId: 'maca' },
                { type: 'addItem', itemId: 'po-de-osso' },
              ],
            },
            fled: {
              text: 'Você corre para o corredor. O guardião não o segue: volta a se deitar.',
              next: 'cripta.corredor',
            },
          },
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
          effects: [{ type: 'damage', dice: '1d6', cause: 'o castiçal de Aldo' }],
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
          text:
            'Aldo se vira com os olhos verdes e vazios e ergue um castiçal. No altar, a caveira ' +
            'começa a brilhar.',
          combat: {
            enemies: [
              { monster: 'aldo-enfeiticado', id: 'aldo' },
              { monster: 'caveira-sussurrante', id: 'caveira', distance: 'longe' },
            ],
            boss: true,
            victoryWhen: ['caveira'],
            victory: {
              text:
                'A caveira se parte com um grito que você sente nos dentes. A luz verde se apaga, ' +
                'e Aldo cai de joelhos, livre, sem lembrar de nada.',
              next: 'cripta.final',
            },
            fled: {
              text: 'Você recua para o corredor. O canto recomeça às suas costas.',
              next: 'cripta.corredor',
            },
          },
        },
      },
      {
        id: 'golpear',
        label: 'Atacar a caveira',
        success: {
          text:
            'Você saca sua arma. Aldo se levanta de um salto para proteger a caveira, que flutua ' +
            'acima do altar e começa a brilhar.',
          combat: {
            enemies: [
              { monster: 'aldo-enfeiticado', id: 'aldo' },
              { monster: 'caveira-sussurrante', id: 'caveira', distance: 'longe' },
            ],
            victoryWhen: ['caveira'],
            victory: {
              text:
                'A caveira se parte com um grito que você sente nos dentes. A luz verde se apaga, ' +
                'e Aldo cai de joelhos, livre, sem lembrar de nada.',
              next: 'cripta.final',
            },
            fled: {
              text: 'Você recua para o corredor. O canto recomeça às suas costas.',
              next: 'cripta.corredor',
            },
          },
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
          effects: [{ type: 'damage', dice: '1d6', cause: 'um encantamento que saiu errado' }],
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
