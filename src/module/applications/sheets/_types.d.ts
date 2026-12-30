import "./journal/_types";
import "./pseudo-documents/_types";
import * as data from "../../data/_module.mjs";
import * as documents from "../../documents/_module.mjs";

// TODO: Remove the extends if/when Foundry updates HBSMixin to use @template

declare module "./active-effect-config.mjs" {
  export default interface DrawSteelActiveEffectConfig extends foundry.applications.api.DocumentSheetV2 {
    document: documents.DrawSteelActiveEffect;
  }
}

declare module "./combatant-group-config.mjs" {
  export default interface DrawSteelCombatantGroupConfig extends foundry.applications.api.DocumentSheet {
    document: documents.DrawSteelCombatantGroup;
  }
}

declare module "./companion-sheet.mjs" {
  export default interface DrawSteelCompanionSheet {
    actor: Omit<documents.DrawSteelActor, "system"> & { system: data.Actor.CompanionModel };
  }
}

declare module "./hero-sheet.mjs" {
  export default interface DrawSteelHeroSheet {
    actor: Omit<documents.DrawSteelActor, "system"> & { system: data.Actor.HeroModel };
  }
}

declare module "./journal-entry-sheet.mjs" {
  export default interface DrawSteelJournalEntrySheet extends foundry.applications.api.DocumentSheet {
    document: foundry.documents.JournalEntry;
  }
}

declare module "./npc-sheet.mjs" {
  export default interface DrawSteelNPCSheet {
    actor: Omit<documents.DrawSteelActor, "system"> & { system: data.Actor.NPCModel };
  }
}

declare module "./object-sheet.mjs" {
  export default interface DrawSteelObjectSheet {
    actor: Omit<documents.DrawSteelActor, "system"> & { system: data.Actor.ObjectModel };
  }
}

declare module "./retainer-sheet.mjs" {
  export default interface DrawSteelRetainerSheet {
    actor: Omit<documents.DrawSteelActor, "system"> & { system: data.Actor.RetainerModel };
  }
}

export interface ActorResourceBar {
  resource: string;
  percentage: number;
  value: number;
  max: number;
  /** Data path for the value, e.g. `system.stamina.value`. */
  name: string;
}

export interface ActorResourceCircle {
  name: string;
  value: number;
  tooltip: string;
  /** Hex code, defaults to --draw-steel-form-border. */
  borderColor?: string;
}

export interface ActiveEffectCategory {
  /** The type of category. */
  type: string;
  /** The localized name of the category. */
  label: string;
  /** The effects in the category. */
  effects: documents.DrawSteelActiveEffect[]
}

export interface ActorSheetItemContext {
  item: documents.DrawSteelItem;
  expanded: boolean;
  embed?: HTMLDivElement;
}

interface ActorSheetAbilityContext extends ActorSheetItemContext {
  formattedLabels: Record<"keywords" | "distance" | "target", string>;
  order?: number;
}

export interface ActorSheetAbilitiesContext {
  label: string;
  abilities: ActorSheetAbilityContext[];
  showAdd: boolean;
  showHeader: boolean;
}

export interface ActorSheetTreasureContext {
  label: string;
  treasure: ActorSheetItemContext[];
  showAdd: boolean;
}

export interface ActorSheetComplicationsContext {
  label: string;
  complication: ActorSheetItemContext[];
  showAdd: boolean;
  showHeader: boolean;
}

interface AdvancementModelContext {
  name: string;
  img: string;
  sort: number;
  id: string;
  canReconfigure: boolean;
  enrichedDescription: string;
}

export interface AdvancementContext {
  level: number;
  section: string;
  documents: AdvancementModelContext[];
}

export interface MinionEffectContext {
  durationLabel: string,
  id: string,
  uuid: string,
  name: string,
  img: string,
  sort: number,
  parent: documents.DrawSteelActor | documents.DrawSteelItem,
  sourceName: string,
  disabled: boolean,
  expanded: boolean,
  enrichedDescription: string;
}
