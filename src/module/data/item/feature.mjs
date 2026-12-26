import { requiredInteger, setOptions, validateDSID } from "../helpers.mjs";
import AdvancementModel from "./advancement.mjs";
import FormulaField from "../fields/formula-field.mjs";
import { systemPath } from "../../constants.mjs";
/**
 * @import { EmbedDisplayFlags } from "./_types";
 */

/**
 * A data model directly representing class and monster features as well as the basis for ancestry traits, perks, and titles.
 */
export default class FeatureModel extends AdvancementModel {
  /** @inheritdoc */
  static get metadata() {
    return {
      ...super.metadata,
      type: "feature",
      packOnly: false,
      detailsPartial: [systemPath("templates/sheets/item/partials/feature.hbs")],
    };
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static LOCALIZATION_PREFIXES = super.LOCALIZATION_PREFIXES.concat("DRAW_STEEL.Item.feature");

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static defineSchema() {
    const fields = foundry.data.fields;
    const schema = super.defineSchema();

    // Can be expanded over time for automation
    schema.prerequisites = new fields.SchemaField({
      value: new fields.StringField({ required: true }),
      dsid: new fields.SetField(setOptions({
        validate: validateDSID,
        validationError: _loc("DRAW_STEEL.SOURCE.InvalidDSID"),
      })),
      level: new fields.NumberField({ required: true, integer: true, positive: true }),
    });

    schema.uses = new fields.SchemaField({
      max: new FormulaField({ deterministic: true }),
      spent: requiredInteger(),
      value: new fields.NumberField({ integer: true, min: 0, persisted: false }),
    });

    return schema;
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  preparePostActorPrepData() {
    super.preparePostActorPrepData();

    this.uses.max = ds.utils.evaluateFormula(this.uses.max, this.parent.getRollData());
    this.uses.value = this.uses.max - Math.clamp(this.uses.spent, 0, this.uses.max);
  }

  /* -------------------------------------------------- */

  /**
   * Logic to get the stat-block icon for use in Actor embed.
   * @returns {EmbedDisplayFlags["iconOverride"]}
   */
  getStatBlockIcon() {
    /** @type {EmbedDisplayFlags["iconOverride"]} */
    const { iconOverride } = this.parent.getFlag(ds.CONST.systemID, "embedDisplay") ?? {};
    return iconOverride ?? "trait"; // Default to `trait` icon for features.
  }
}
