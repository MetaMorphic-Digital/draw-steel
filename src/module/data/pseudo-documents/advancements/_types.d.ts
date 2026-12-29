import DrawSteelItem from "../../../documents/item.mjs";

declare module "./actor-choice-advancement.mjs" {
  export default interface ActorChoiceAdvancement {
    dsid: string;
  }
}

interface SummonChoicePool {
  uuid: string;
  count: number;
}

interface SummonEffectPool {
  uuid: string;
  level: number;
}

interface SummonItemPool {
  uuid: string;
  level: number;
}

interface SummonInfo {
  effects: DrawSteelActiveEffect[];
  uuid: string;
  count: number;
  /** Only included if signature. */
  cost?: number;
}

export type ActorChoice = {
  /** The UUID of the actor. */
  uuid: string;
};

declare module "./summon-choice-advancement.mjs" {
  export default interface SummonChoiceAdvancement {
    cost: number;
    /** If `null`, then this is explicitly a "choose all" - but also if the number is equal to or greater than the pool. */
    chooseN: number | null;
    pool: SummonChoicePool[];
    effects: SummonEffectPool[];
    items: SummonItemPool[];
  }
}

declare module "./base-advancement.mjs" {
  export default interface BaseAdvancement {
    requirements: {
      level: number;
    }
    description: string;
    repick: {
      respite: null | "activity" | "finish";
    }
    document: DrawSteelItem;
  }
}

declare module "./characteristic-advancement.mjs" {
  export default interface CharacteristicAdvancement {
    characteristics: Record<string, number>;
    max: number;
  }
}

interface EffectGrantPool {
  uuid: string;
}

declare module "./effect-grant-advancement.mjs" {
  export default interface EffectGrantAdvancement {
    pool: EffectGrantPool[];
    /** If `null`, then this is explicitly a "receive all" - but also if the number is equal to or greater than the pool. */
    chooseN: number | null;
  }
}

interface ItemGrantPool {
  uuid: string;
}

declare module "./item-grant-advancement.mjs" {
  export default interface ItemGrantAdvancement {
    pool: ItemGrantPool[];
    /** If `null`, then this is explicitly a "receive all" - but also if the number is equal to or greater than the pool. */
    chooseN: number | null;
    additional: {
      type: string | undefined;
      perkType: Set<string>;
      cost: number | null;
    }
  }
}

export interface ResourceTriggerPool {
  label: string;
  text: string;
  /** Formula Field. Can be non-deterministic (e.g. 1d3). */
  gain: string;
  reset: "round" | "encounter";
}

export interface ResourceTriggerOption extends ResourceTriggerPool {
  /** A combination of the advancement ID, array index, and possibly `-boost`. */
  value: string;
  boostLabel?: string;
  group?: string;
}

declare module "./resource-trigger-advancement.mjs" {
  export default interface ResourceTriggerAdvancement {
    chooseN: number;
    triggers: Omit<ResourceTriggerPool, "value">[];
    improvements: Set<string>;
  }
}

declare module "./trait-advancement.mjs" {
  export default interface TraitAdvancement {
    any: boolean;
    /** If `null`, then this is explicitly a "receive all" - but also if the number is equal to or greater than the pool. */
    chooseN: number | null;
  }
}

declare module "./language-advancement.mjs" {
  export default interface LanguageAdvancement {
    languages: Set<string>;
  }
}

declare module "./skill-advancement.mjs" {
  export default interface SkillAdvancement {
    skills: {
      groups: Set<string>;
      choices: Set<string>;
    }
  }
}
