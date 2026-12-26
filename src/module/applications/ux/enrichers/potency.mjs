import AbstractTextCommand from "./abstract.mjs";
import BasePowerRollEffect from "../../../data/pseudo-documents/power-roll-effects/base-power-roll-effect.mjs";

/**
 * Provide a formatted potency glyph.
 */
export default class PotencyCommand extends AbstractTextCommand {
  /** @inheritdoc */
  static id = "ds.potency";

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static pattern = new RegExp("\\[\\[(?<type>potency)(?<config> .*?)?]](?!])(?:{(?<label>[^}]+)})?", "gi");

  /* -------------------------------------------------- */

  /**
   * A cached list of valid rollKeys for characteristics.
   * @type {Set<string>}
   */
  static get rollKeys() {
    if (!this.#rollKeys) {
      this.#rollKeys = new Set(Object.values(ds.CONFIG.characteristics).map(char => char.rollKey.toUpperCase()));
    }
    return this.#rollKeys;
  }

  static #rollKeys;

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static async enricher(match, options) {
    const parsedConfig = this._prepareConfig(match, options);
    if (!parsedConfig) return null;

    const characteristics = ds.CONFIG.characteristics;
    const potencyStrengths = ds.CONST.potencyStrengths;

    for (const val of parsedConfig.values) {
      const normalizedValue = val.toLowerCase();
      if (this.rollKeys.has(normalizedValue.toUpperCase())) parsedConfig.characteristic ??= normalizedValue.toUpperCase();
      else if (characteristics[normalizedValue]?.rollKey) parsedConfig.characteristic ??= characteristics[normalizedValue].rollKey;
      else if (normalizedValue in potencyStrengths) parsedConfig.strength ??= normalizedValue;
      else if (Number.isNumeric(val)) parsedConfig.strength = Number(val);
    }

    // Convert characteristic strings to characteristic roll keys.
    if (parsedConfig.characteristic in characteristics) parsedConfig.characteristic = characteristics[parsedConfig.characteristic].rollKey;

    const hasValidCharacteristic = this.rollKeys.has(parsedConfig.characteristic);
    const hasValidStrength = (typeof parsedConfig.strength === "number") || (parsedConfig.strength in potencyStrengths);
    if (!hasValidCharacteristic || !hasValidStrength) {
      if (!hasValidCharacteristic) console.warn(`Potency characteristic must be defined and be a valid characteristic roll key to enrich ${match[0]}.`);
      if (!hasValidStrength) console.warn(`Potency strength must be defined and be a number or a valid potency strength to enrich ${match[0]}.`);
      return null;
    }

    // Convert strength strings to actor potency values.
    const data = options.rollData ?? options.relativeTo?.getRollData?.() ?? {};
    if ((parsedConfig.strength in potencyStrengths) && ("potency" in data)) {
      parsedConfig.strength = data.potency[parsedConfig.strength];
    }

    const span = BasePowerRollEffect.constructPotencyHTML(parsedConfig.characteristic, parsedConfig.strength);
    const enriched = new foundry.applications.elements.HTMLEnrichedContentElement();

    enriched.appendChild(span);
    enriched.setAttribute("enricher", this.id);

    return enriched;
  }
}
