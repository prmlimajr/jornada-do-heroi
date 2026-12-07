import type { SkillId } from '../../character/skills';

/** Peças de texto que servem para qualquer tema de masmorra. */

export interface TrapText {
  /** O que o herói percebe antes de passar. */
  text: string;
  /** Como atravessar sem desarmar. */
  cross: { label: string; skill: SkillId };
  disarmed: string;
  crossed: string;
  /** Quando a armadilha dispara. */
  triggered: string;
  /** Causa da morte, se for o caso. */
  cause: string;
}

export const TRAPS: readonly TrapText[] = [
  {
    text: 'Placas de pedra soltas cobrem o chão adiante, e há furinhos enfileirados nas paredes dos dois lados.',
    cross: { label: 'Pisar só nas placas firmes', skill: 'acrobacia' },
    disarmed:
      'Você enfia cunhas nos furos, um por um. Quando pisa na placa, só se ouve um clique abafado.',
    crossed: 'Você atravessa na ponta dos pés, escolhendo cada pedra.',
    triggered: 'Um estalo seco, e uma chuva de dardos sai das paredes.',
    cause: 'dardos de uma armadilha',
  },
  {
    text: 'Um fio fino atravessa a passagem na altura do tornozelo. Lá em cima, uma pedra grande está presa por cordas.',
    cross: { label: 'Passar por cima do fio', skill: 'acrobacia' },
    disarmed:
      'Você amarra a corda principal num gancho antes de cortar o fio. A pedra fica onde está.',
    crossed: 'Você passa por cima do fio com cuidado exagerado e não olha para cima.',
    triggered: 'O fio se rompe e a pedra despenca sobre você.',
    cause: 'uma pedra que caiu do teto',
  },
  {
    text: 'Um sulco comprido corta o teto, e há manchas antigas no chão logo abaixo. Algo balança por aqui.',
    cross: { label: 'Correr no intervalo do balanço', skill: 'reflexos' },
    disarmed: 'Você trava a engrenagem escondida com a lâmina de uma faca. Nada se move.',
    crossed:
      'Você conta o ritmo do rangido, espera e corre. O vento da lâmina passa às suas costas.',
    triggered: 'Uma lâmina em forma de meia-lua desce do teto num arco.',
    cause: 'uma lâmina pendular',
  },
  {
    text: 'O chão no meio da passagem soa oco quando você bate o pé perto da beirada.',
    cross: { label: 'Saltar por cima do trecho oco', skill: 'atletismo' },
    disarmed: 'Você encontra as travas do alçapão e as prende com pedras. O chão fica firme.',
    crossed: 'Você toma distância e salta. Aterrissa do outro lado com folga.',
    triggered: 'O chão se abre e você cai num fosso raso, cheio de estacas.',
    cause: 'um fosso com estacas',
  },
  {
    text: 'Bicos de cobre saem das paredes, e o ar tem um cheiro adocicado que dá vontade de tossir.',
    cross: { label: 'Prender a respiração e atravessar depressa', skill: 'fortitude' },
    disarmed: 'Você tapa os bicos com cera e trapos. O cheiro some aos poucos.',
    crossed: 'Você passa sem respirar, com os olhos ardendo, e só puxa o ar do outro lado.',
    triggered: 'Uma névoa amarela sai dos bicos e queima a garganta e os olhos.',
    cause: 'gás venenoso',
  },
];

export interface PuzzleText {
  text: string;
  solve: { label: string; skill: SkillId };
  solved: string;
  failed: string;
  /** Texto ao forçar com sucesso. */
  forced: string;
}

export const PUZZLES: readonly PuzzleText[] = [
  {
    text: 'Uma porta sem maçaneta barra o caminho, coberta de runas que brilham bem fraco.',
    solve: { label: 'Decifrar as runas', skill: 'misticismo' },
    solved:
      'Você toca as runas na ordem em que elas parecem pedir. A porta desliza para dentro da parede.',
    failed:
      'As runas se embaralham diante dos seus olhos e se apagam. Vai ser preciso outro jeito.',
    forced: 'Com um estalo de pedra rachando, a porta cede o bastante para você passar.',
  },
  {
    text: 'Uma porta com três discos de pedra giratórios, cada um marcado com estrelas, luas e sóis.',
    solve: { label: 'Girar os discos até fazerem sentido', skill: 'conhecimento' },
    solved:
      'Você alinha as fases da lua com o sol nascente. Algo destrava lá dentro e a porta se abre.',
    failed:
      'Você gira os discos de todo jeito, mas a combinação não aparece. Um deles emperra de vez.',
    forced: 'Você enfia uma alavanca na fresta e empurra até a fechadura arrebentar.',
  },
  {
    text:
      'Uma estátua de guardião bloqueia a passagem. Na placa aos pés dela está escrito: ' +
      '"Corro sem pernas, tenho leito e nunca durmo."',
    solve: { label: 'Pensar na resposta', skill: 'intuicao' },
    solved: 'Você responde "um rio". A estátua gira sobre a base e abre caminho.',
    failed: 'Você arrisca respostas em voz alta. A estátua continua imóvel e parece mais séria.',
    forced: 'Você empurra a estátua com o ombro até ela tombar para o lado.',
  },
  {
    text: 'Seis alavancas enferrujadas numa parede, ao lado de uma grade fechada.',
    solve: { label: 'Descobrir a combinação das alavancas', skill: 'ladinagem' },
    solved:
      'Você escuta as engrenagens a cada alavanca. Na quarta combinação, a grade sobe rangendo.',
    failed: 'Uma alavanca quebra na sua mão. A grade não se move.',
    forced: 'Você ergue a grade no braço, alto o bastante para rolar por baixo.',
  },
];

export interface ChestText {
  text: string;
  /** Trancado: abre com Ladinagem ou arromba com Atletismo. */
  locked: boolean;
}

export const CHESTS: readonly ChestText[] = [
  {
    text: 'Num canto, um baú de madeira com cantoneiras de ferro e uma fechadura grossa.',
    locked: true,
  },
  {
    text: 'Uma arca pesada está presa ao chão por correntes, com um cadeado enferrujado.',
    locked: true,
  },
  { text: 'Um cofre pequeno está caído de lado, com a tampa entreaberta.', locked: false },
  { text: 'Uma mochila de couro está pendurada num gancho, esquecida por alguém.', locked: false },
];

/** Coisas que se acham vasculhando salas comuns. */
export const SEARCH_TEXTS: readonly string[] = [
  'Debaixo de uma pedra solta, alguém escondeu umas coisas.',
  'Entre os destroços, algo reflete a luz.',
  'Numa fresta da parede há um embrulho de pano.',
  'Um corpo antigo ainda guarda uma bolsinha no cinto.',
];
