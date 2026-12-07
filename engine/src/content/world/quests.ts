import type { QuestKind } from '../../world/types';

/**
 * Textos das missões. Lacunas: {quem} (quem pede, com artigo), {local} (masmorra, com
 * artigo: "o Ossuário de Vel-Arun"), {de_local} ("do Ossuário..."), {em_local} ("no
 * Ossuário..."), {objeto} (com artigo), {de_objeto} ("da chave..."), {n} (quantidade), {bichos} (plural), {cidade} (destino).
 * Com a primeira letra maiúscula ({Quem}), a lacuna também começa maiúscula.
 * Modelo novo: acrescente na lista do tipo; o gerador sorteia.
 */
export interface QuestTemplate {
  title: string;
  text: string;
}

export const QUEST_TEMPLATES: Record<QuestKind, QuestTemplate[]> = {
  limpar: [
    {
      title: 'Limpar {local}',
      text: '{Quem} diz que algo saiu {de_local} e já levou duas cabras e um cachorro. Alguém precisa descer lá e acabar com o chefe daquilo.',
    },
    {
      title: 'O mal {de_local}',
      text: '{Quem} não dorme desde que os barulhos começaram {em_local}. Paga bem a quem derrotar o que manda lá dentro.',
    },
    {
      title: 'Uma ameaça {em_local}',
      text: 'Segundo {quem}, há um ninho de problemas {em_local}. Vença o chefe e volte para contar.',
    },
  ],
  recuperar: [
    {
      title: 'Recuperar {objeto}',
      text: '{Quem} perdeu {objeto} quando fugiu {de_local}. O dono daquele lugar guardou o objeto como troféu.',
    },
    {
      title: 'Em busca {de_objeto}',
      text: '{Quem} jura que {objeto} está com o chefe {de_local}. Traga de volta e a recompensa é sua.',
    },
  ],
  cacar: [
    {
      title: 'Caçar {n} {bichos}',
      text: '{Quem} reclama que {bichos} estão atacando quem passa pelos arredores. Paga por {n} deles, sem perguntas.',
    },
    {
      title: 'Praga de {bichos}',
      text: 'Os {bichos} estão demais este ano, diz {quem}. Derrube {n} e a região respira.',
    },
  ],
  entregar: [
    {
      title: 'Uma carta para {cidade}',
      text: '{Quem} precisa que uma carta lacrada chegue a {cidade}. Não abra, não perca e não morra no caminho.',
    },
    {
      title: 'Encomenda para {cidade}',
      text: '{Quem} tem um pacote pequeno e pesado que precisa chegar a {cidade}. Entregue na taverna de lá.',
    },
  ],
};

/** Objetos das missões de recuperar, com artigo. */
export const QUEST_OBJECTS: readonly string[] = [
  'o anel de noivado da viúva',
  'a espada do avô',
  'o livro de orações do templo',
  'a chave da cidade',
  'o sino de prata da capela',
  'o mapa do velho caçador',
  'a coroa de latão do festival',
  'o diário de um explorador',
  'o estandarte da milícia',
  'a flauta encantada do pastor',
];

/** Peso de cada tipo de missão no quadro da taverna. */
export const QUEST_WEIGHTS: Record<QuestKind, number> = {
  limpar: 3,
  recuperar: 2,
  cacar: 3,
  entregar: 2,
};
