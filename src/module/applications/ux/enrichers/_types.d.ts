
export interface EnricherMatchConfig extends Record<string, string | number | boolean> {
  _config: string;
  values: string[];
}

export interface OnRenderOptions {
  /** A signal that aborts when the element is disconnected. */
  signal: AbortSignal;
}

export interface ApplyEffectCommandConfig {
  type: "custom" | "status";
  end: string;
  status: string;
  uuid: string;
  stacking: boolean;
  originDuration: boolean;
  originRollData: boolean;
  relativeTo: string;
}

export interface RollCommandExecutionOptions {
  data: Record<string, string>;
  /** Defaults to the global `document`. */
  ownerDocument?: Document;
  event?: PointerEvent;
}

interface RollCommandConfig {
  type: string;
}

export interface DamageHealCommandConfig extends RollCommandConfig {
  formulaParts: string[];
  formulas: string;
  damageTypeParts: string[];
  damageTypes: string;
  rollType: "healing" | "damage";
  ignoredImmunityParts: string[];
  ignoredImmunities: string;
  aoe?: boolean;
}

export interface GainCommandConfig extends RollCommandConfig {
  formula: string;
  gainType: string;
}

export interface TestCommandConfig extends RollCommandConfig {
  characteristic: string;
  difficulty: string;
  edges: number;
  banes: number;
  resultSource: string;
}

export interface GainResource {
  /** The full i18n path used to label the resource. */
  label: string;
  /** The full path, relative to the actor, used to update the resource. */
  resource: string;
  /** Final key in the i18n path used for localization, relative to DRAW_STEEL.EDITOR.Enrichers.Gain.{MessageTitle|FormatString} (default: "Default"). */
  resourceFormatString: string;
}

export interface SummonConfig {
  /** UUID for the actor doing the summoning. */
  summoner: string;
  /** ID for the item that may be called upon to perform the summoning. */
  summonItem: string;
  /** Roll formula for the number of actors to summon. */
  count: string;
  /** UUID for the document providing the enricher. */
  origin: string;
}

export interface DirectSummonConfig extends SummonConfig {
  type: "direct";
  /** UUID for the actor being summoned. */
  actor: string;
}

export interface PortfolioSummonConfig extends SummonConfig {
  type: "portfolio";
  /** DSID of the portfolio to use. */
  portfolio: string;
  /** Only show signature minions and don't display cost. */
  signatureOnly: boolean;
}

export interface CompanionSummonConfig extends SummonConfig {
  type: "companion";
}

export type AnySummonConfig = DirectSummonConfig | PortfolioSummonConfig | CompanionSummonConfig;
