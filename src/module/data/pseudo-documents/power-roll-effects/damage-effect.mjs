import { requiredInteger, setOptions } from "../../helpers.mjs";
import BasePowerRollEffect from "./base-power-roll-effect.mjs";
import DamageRoll from "../../../rolls/damage.mjs";
import FormulaField from "../../fields/formula-field.mjs";

/**
 * @import { TextOptions } from "./_types";
 */

const { SchemaField, SetField } = foundry.data.fields;

/**
 * For abilities that do damage.
 */
export default class DamagePowerRollEffect extends BasePowerRollEffect {
  /** @inheritdoc */
  static LOCALIZATION_PREFIXES = super.LOCALIZATION_PREFIXES.concat("DRAW_STEEL.POWER_ROLL_EFFECT.DAMAGE");

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static defineSchema() {
    const damage = this.duplicateTierSchema((n) => ({
      value: new FormulaField({ initial: n === 1 ? "2 + @chr" : "", label: "DRAW_STEEL.POWER_ROLL_EFFECT.FIELDS.damage.label" }),
      types: new SetField(setOptions(), { label: "DRAW_STEEL.POWER_ROLL_EFFECT.FIELDS.types.label" }),
      ignoredImmunities: new SetField(setOptions(), {
        label: "DRAW_STEEL.POWER_ROLL_EFFECT.FIELDS.ignoredImmunities.label",
        hint: "DRAW_STEEL.POWER_ROLL_EFFECT.FIELDS.ignoredImmunities.hint",
      }),
    }));

    damage.extendFields({
      bonuses: new SchemaField({
        value: requiredInteger({ min: null }),
        treasure: requiredInteger({ min: null }),
      }, { persisted: false }),
    });

    return Object.assign(super.defineSchema(), { damage });
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static get TYPE() {
    return "damage";
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  prepareDerivedData() {
    super.prepareDerivedData();

    for (const n of [1, 2, 3]) {
      this.damage[`tier${n}`].value ||= this.#defaultDamageValue(n);
    }
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  preparePostAbilityPrepData() {
    super.preparePostAbilityPrepData();

    // Apply treasure bonuses
    const bonuses = this.damage.bonuses;
    if (bonuses.value || bonuses.treasure) {
      for (const n of [1, 2, 3]) {
        const damageTier = this.damage[`tier${n}`];
        const formulaField = this.schema.getField(`damage.tier${n}.value`);
        const change = { type: "add" };

        if (bonuses.value) {
          change.value = bonuses.value;
          damageTier.value = formulaField.applyChange(damageTier.value, this, change);
        }

        if (bonuses.treasure) {
          change.value = bonuses.treasure;
          damageTier.value = formulaField.applyChange(damageTier.value, this, change);
        }
      }
    }
  }

  /* -------------------------------------------------- */

  /**
   * Helper method to derive default damage value used for both derived data
   * and for placeholders when rendering.
   * @param {1|2|3} n     The tier.
   * @returns {string}    The default value.
   */
  #defaultDamageValue(n) {
    if (this.parent.power.roll.reactive) return "";
    switch (n) {
      case 1:
        return "2 + @chr";
      case 2:
        return this.damage.tier1.value;
      case 3:
        return this.damage.tier1.value;
    }
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  async _tierRenderingContext(context, options) {
    await super._tierRenderingContext(context, options);

    for (const n of [1, 2, 3]) {
      const path = `damage.tier${n}`;
      Object.assign(context.fields[`tier${n}`].damage, {
        value: {
          field: this.schema.getField(`${path}.value`),
          value: this.damage[`tier${n}`].value,
          src: this._source.damage[`tier${n}`].value,
          name: `${path}.value`,
          placeholder: this.#defaultDamageValue(n),
        },
        types: {
          field: this.schema.getField(`${path}.types`),
          value: this.damage[`tier${n}`].types,
          src: this._source.damage[`tier${n}`].types,
          name: `${path}.types`,
        },
        ignoredImmunities: {
          field: this.schema.getField(`${path}.ignoredImmunities`),
          value: this.damage[`tier${n}`].ignoredImmunities,
          src: this._source.damage[`tier${n}`].ignoredImmunities,
          name: `${path}.ignoredImmunities`,
        },
      });
    }
    context.fields.damageTypes = Object.entries(ds.CONFIG.damageTypes).map(([k, v]) => ({ value: k, label: v.label }));
    context.fields.immunityTypes = [
      { value: "all", label: _loc("DRAW_STEEL.Damage.Immunities.All") },
      { rule: true },
      ...Object.entries(ds.CONFIG.damageTypes).map(([k, v]) => ({ value: k, label: v.label })),
    ];
  }

  /* -------------------------------------------------- */

  /**
   * @param {1 | 2 | 3} tier
   * @param {TextOptions} [options]
   * @inheritdoc
   */
  toText(tier, options = {}) {
    const { value, types, potency, ignoredImmunities } = this.damage[`tier${tier}`];
    if (Number(value) === 0) return "";

    let damageTypes;
    let i18nString = "DRAW_STEEL.POWER_ROLL_EFFECT.DAMAGE.formatted";
    if (types.size) {
      const formatter = game.i18n.getListFormatter({ type: "disjunction" });
      damageTypes = formatter.format(Array.from(types).map(type => ds.CONFIG.damageTypes[type].label));
    } else {
      i18nString += "Typeless";
    }

    const simplifiedFormula = this.actor ? ds.utils.simplifyRollFormula(value, this.item.getRollData()) : value;
    let formattedDamageString = Handlebars.escapeExpression(_loc(i18nString, { value: simplifiedFormula, damageTypes }));
    if (!this.actor) formattedDamageString = this.#replaceRollData(formattedDamageString);

    let result = `<span data-tooltip="${value}" data-tooltip-direction="UP">${formattedDamageString}</span>`;

    if (ignoredImmunities.size > 0) {
      const ignoredTypes = Array.from(ignoredImmunities);
      // Special case for "all" immunity
      if (ignoredImmunities.has("all")) {
        result += ` <em>(${_loc("DRAW_STEEL.POWER_ROLL_EFFECT.DAMAGE.IgnoresAllImmunities")})</em>`;
      } else {
        const formatter = game.i18n.getListFormatter({ type: "conjunction" });
        const typeLabels = ignoredTypes.map(t => ds.CONFIG.damageTypes[t]?.label).filter(_ => _);
        if (typeLabels.length > 0) {
          result += ` <em>(${_loc("DRAW_STEEL.POWER_ROLL_EFFECT.DAMAGE.IgnoresImmunities", { types: formatter.format(typeLabels) })})</em>`;
        }
      }
    }

    if (potency.characteristic === "none") return result;

    const potencyString = this.toPotencyHTML(tier, options.potencyBonus);

    return _loc("DRAW_STEEL.POWER_ROLL_EFFECT.DAMAGE.formattedPotency", {
      damage: result,
      potency: potencyString,
    });
  }

  /* -------------------------------------------------- */

  /**
   * Replace roll data terms with DS glyphs.
   * @param {string} formula
   * @returns {string}
   */
  #replaceRollData(formula) {
    const data = Object.entries(ds.CONFIG.characteristics).reduce((rollData, [key, chr]) => {
      const html = rollData[chr.rollKey] = `<span style="font-family: var(--font-glyph)">${chr.rollKey}</span>`;
      if (this.parent.power.roll.characteristics.has(key)) rollData.chr.push(html);
      return rollData;
    }, { chr: [] });

    const formatter = game.i18n.getListFormatter({ type: "disjunction" });

    data.chr = formatter.format(data.chr);

    return DamageRoll.replaceFormulaData(formula, data);
  }

  /* -------------------------------------------------- */

  /**
   * Produce a damage roll.
   * @param {1 | 2 | 3} tier        The tier of this effects' data to fetch.
   * @param {object} [options]
   * @param {string} [options.damageSelection] Pick between this damage effect's multiple damage types.
   * @param {number[]} [options.spend] Spend data from an ability configuration form.
   * @param {number} [options.squadMinions] A number of squad minions joining in the attack. Base 1 for no extra damage.
   * @returns {DamageRoll | null} Returns null if there would be no damage from that tier.
   */
  toDamageRoll(tier, options = {}) {
    const effectTier = this.damage[`tier${tier}`];
    if (Number(effectTier.value) === 0) return null;

    let damageType = "";
    if (effectTier.types.size === 1) damageType = effectTier.types.first();
    else if (effectTier.types.size > 1) damageType = options.damageSelection;

    const damageLabel = ds.CONFIG.damageTypes[damageType]?.label ?? damageType ?? "";
    const flavor = _loc("DRAW_STEEL.Item.ability.DamageFlavor", { type: damageLabel });

    // Extract ignoredImmunities from the damage effect
    const ignoredImmunities = Array.from(effectTier.ignoredImmunities);

    const rollData = this.item.getRollData();

    let formula = String(effectTier.value);

    if (options.spend) rollData.spend = options.spend;
    if (options.squadMinions) {
      formula += "+(@squadMinions * @monster.freeStrike)";
      rollData.squadMinions = options.squadMinions - 1;
    }

    return new DamageRoll(formula, rollData, {
      flavor,
      type: damageType,
      ignoredImmunities,
      aoe: this.parent.keywords.has("area"),
    });
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static migrateData(data, options) {
    // 0.10.0 updates
    for (const tier of ["tier1", "tier2", "tier3"]) {
      const oldKey = `damage.${tier}.properties`;
      const migrated = foundry.abstract.Document._addDataFieldMigration(data,
        oldKey, `damage.${tier}.ignoredImmunities`,
        (effect) => {
          const properties = foundry.utils.getProperty(effect, oldKey);
          return properties?.includes("ignoresImmunity") ? ["all"] : [];
        });

      // The result is only true if the new key was *not* present and old key was present
      // If we get a false result, then we (may) need to manually delete the old key
      if (migrated === false) {
        foundry.utils.deleteProperty(data, oldKey);
      }
    }

    return super.migrateData(data, options);
  }
}
