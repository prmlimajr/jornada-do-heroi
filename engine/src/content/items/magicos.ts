import type { ArmorItem, ShieldItem, WeaponItem } from '../../items/types';
import { ARMADURAS, ESCUDOS } from './armaduras';
import { ARMAS } from './armas';

/**
 * Equipamento mágico (+1 a +3), vendido nas cidades das regiões mais altas.
 * Armas somam o bônus no ataque e no dano; armaduras e escudos, na Defesa.
 * Id: "<base>-<bônus>", ex.: "espada-longa-2". Preço: o da base + o do encantamento.
 */
export const ENCHANT_PRICE: Record<1 | 2 | 3, number> = { 1: 300, 2: 1200, 3: 3500 };

const WEAPON_BASES = [
  'espada-longa',
  'espada-curta',
  'machado-de-guerra',
  'maca',
  'arco-curto',
  'besta-leve',
] as const;
const ARMOR_BASES = ['couro-batido', 'camisao-de-cota', 'brunea', 'armadura-completa'] as const;
const SHIELD_BASES = ['escudo-pesado'] as const;

function base<T extends { id: string }>(list: readonly T[], id: string): T {
  const item = list.find((i) => i.id === id);
  if (!item) throw new Error(`Base de item mágico desconhecida: ${id}`);
  return item;
}

const plus = (n: number) => `+${n}`;

/** O cajado arcano é um foco: o bônus vale também para as magias. */
const CAJADO: WeaponItem = {
  id: 'cajado-arcano',
  category: 'arma',
  name: 'cajado arcano',
  article: 'o',
  description:
    'Um bordão de madeira escura com runas entalhadas e um cristal na ponta. Concentra a magia de quem o empunha.',
  price: 50,
  slots: 1,
  proficiency: 'simples',
  kind: 'melee',
  damage: '1d6',
  damageType: 'impacto',
  attackAttribute: 'for',
  damageAttribute: 'for',
  critRange: 20,
  critMultiplier: 2,
  focus: true,
};

const LEVELS = [1, 2, 3] as const;

export const ARMAS_MAGICAS: WeaponItem[] = LEVELS.flatMap((n) => [
  ...WEAPON_BASES.map((id): WeaponItem => {
    const b = base(ARMAS, id);
    return {
      ...b,
      id: `${id}-${n}`,
      name: `${b.name} ${plus(n)}`,
      description: `${b.description} Esta foi encantada: ${plus(n)} no ataque e no dano.`,
      price: b.price + ENCHANT_PRICE[n],
      magic: n,
    };
  }),
  {
    ...CAJADO,
    id: `cajado-arcano-${n}`,
    name: `cajado arcano ${plus(n)}`,
    description: `${CAJADO.description} ${plus(n)} no ataque e no dano, inclusive das magias.`,
    price: CAJADO.price + ENCHANT_PRICE[n],
    magic: n,
  },
]);

export const ARMADURAS_MAGICAS: ArmorItem[] = LEVELS.flatMap((n) =>
  ARMOR_BASES.map((id): ArmorItem => {
    const b = base(ARMADURAS, id);
    return {
      ...b,
      id: `${id}-${n}`,
      name: `${b.name} ${plus(n)}`,
      description: `${b.description} Runas de proteção cobrem as peças: ${plus(n)} na Defesa.`,
      price: b.price + ENCHANT_PRICE[n],
      defense: b.defense + n,
    };
  }),
);

export const ESCUDOS_MAGICOS: ShieldItem[] = LEVELS.flatMap((n) =>
  SHIELD_BASES.map((id): ShieldItem => {
    const b = base(ESCUDOS, id);
    return {
      ...b,
      id: `${id}-${n}`,
      name: `${b.name} ${plus(n)}`,
      description: `${b.description} Um brasão encantado brilha no centro: ${plus(n)} na Defesa.`,
      price: b.price + ENCHANT_PRICE[n],
      defense: b.defense + n,
    };
  }),
);

export { CAJADO };
