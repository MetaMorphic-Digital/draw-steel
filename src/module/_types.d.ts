import "./applications/_types";
import "./canvas/_types";
import "./data/_types";
import "./documents/_types";
import "./helpers/_types";
import "./utils/advancement/_types";
import { DrawSteelActiveEffect, DrawSteelActor, DrawSteelChatMessage, DrawSteelCombatantGroup, DrawSteelItem } from "./documents/_module.mjs";
import { PowerRoll, ProjectRoll } from "./rolls/_module.mjs";
import FollowerModel from "./data/item/follower.mjs";
import Level from "@client/documents/level.mjs";
import RegionDocument from "@client/documents/region.mjs";
import { TokenCoordinates } from "@common/documents/_types.mjs";

export interface PowerRollModifiers {
  edges: number;
  banes: number;
  bonuses: number;
}

export interface PowerRollTargets {
  uuid: string;
  modifiers: PowerRollModifiers;
}

export interface DamageOrigin {
  messageId: string | null;
  partId: string | null;
  abilityUuid: string | null;
  actorUuid: string | null;
  tokenUuid: string | null;
}

export interface DamageApplication {
  actor?: DrawSteelActor;
  group?: DrawSteelCombatantGroup;
  actors?: DrawSteelActor[];
  before: { value: number; temporary?: number };
  after: { value: number; temporary?: number };
}

export interface RollPromptOptions {
  evaluation: "none" | "evaluate" | "message";
  modifiers: PowerRollModifiers;
  formula: string;
  actor: DrawSteelActor;
  data: Record <string, unknown>;
  skills: Set <string>;
  skillModifiers: Record<string, PowerRollModifiers>;
}

export interface PowerRollPromptOptions extends RollPromptOptions {
  type: "ability" | "test";
  targets: PowerRollTargets[],
  ability ?: string
}

export interface ProjectRollOptions extends PowerRollModifiers {
  follower?: Omit<DrawSteelItem, "system"> & { system: FollowerModel }
}

export interface PowerRollPrompt {
  messageMode: string;
  baseRoll: PowerRoll;
  rolls: Array <PowerRoll | DrawSteelChatMessage | object>;
}

export interface ProjectRollPrompt {
  messageMode: string;
  projectRoll: ProjectRoll | DrawSteelChatMessage;
}

export interface ProjectRollPromptOptions extends RollPromptOptions {
  follower?: Omit<DrawSteelItem, "system"> & { system: FollowerModel }
}

export interface TokenSurfaceOptions {
  position: TokenCoordinates;
}

export interface TokenSurfaceResults {
  elevation: number;
  region: RegionDocument | null;
  level: Level | null;
}

export interface PerformSummonOptions {
  /** How many tokens to summon. */
  count: number;
  /** Effects to add to the summoned actors, evaluating based on this actor's roll data. */
  effects: DrawSteelActiveEffect[];
  /** Items to add to the summoned actors. */
  effects: DrawSteelItem[];
}

declare module "./utils/advancement/node.mjs" {
  export default interface AdvancementNode {
    /** Assigned by the Chain Configuration Dialog. */
    enrichedDescription?: string;
    /** Assigned by Companion Choice Advancements. */
    skills?: string[];
  }
}

export interface FilterComparisonStatement {
  k: string;
  o: string;
  v: string | number;
}

export type FilterLogicStatement = { [Operator in "and" | "or" | "not"]?: FilterStatement[] };

export type FilterStatement = FilterComparisonStatement | FilterLogicStatement;

declare module "./utils/filter.mjs" {
  export default interface Filter {
    statements: FilterStatement;
    valid: boolean;
    validationReasons: string[];
  }
}
