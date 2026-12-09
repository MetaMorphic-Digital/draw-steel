import { requiredInteger, setOptions } from "../../helpers.mjs";
import BasePowerRollEffect from "./base-power-roll-effect.mjs";
import FormulaField from "../../fields/formula-field.mjs";

/** @import { ForcedMovementSchema, TextOptions } from "./_types" */

const { NumberField, SchemaField, SetField, StringField } = foundry.data.fields;

/**
 * For abilities that inflict forced movement.
 */
export default class ForcedMovementPowerRollEffect extends BasePowerRollEffect {
  /** @inheritdoc */
  static LOCALIZATION_PREFIXES = super.LOCALIZATION_PREFIXES.concat("DRAW_STEEL.POWER_ROLL_EFFECT.FORCED");

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static defineSchema() {
    const forced = this.duplicateTierSchema(() => ({
      display: new StringField({
        required: true,
        label: "DRAW_STEEL.POWER_ROLL_EFFECT.FIELDS.display.label",
        hint: "DRAW_STEEL.POWER_ROLL_EFFECT.FIELDS.display.hintForced",
        initial: "{{forced}}",
      }),
      movement: new SetField(
        setOptions(),
        { initial: ["push"], label: "DRAW_STEEL.POWER_ROLL_EFFECT.FIELDS.movement.label" },
      ),
      distance: new FormulaField({ deterministic: true, initial: "1", label: "DRAW_STEEL.POWER_ROLL_EFFECT.FIELDS.distance.label" }),
      properties: new SetField(setOptions(), { label: "DRAW_STEEL.POWER_ROLL_EFFECT.FIELDS.properties.label" }),
    }));

    forced.extendFields({
      bonuses: new SchemaField({
        push: requiredInteger({ min: null }),
        pull: requiredInteger({ min: null }),
        slide: requiredInteger({ min: null }),
      }, { persisted: false }),
    });

    return Object.assign(super.defineSchema(), { forced });
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static get TYPE() {
    return "forced";
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  prepareDerivedData() {
    super.prepareDerivedData();

    for (const n of [1, 2, 3]) {
      /** @type {ForcedMovementSchema} */
      const tierValue = this.forced[`tier${n}`];
      tierValue.potency.value ||= this.schema.getField(["forced", `tier${n}`, "potency", "value"]).getInitialValue({});
      if (n > 1) {
        /** @type {ForcedMovementSchema} */
        const prevTier = this.forced[`tier${n - 1}`];
        if (!this.parent.power.roll.reactive && prevTier.display) tierValue.display ||= prevTier.display;
        if (prevTier.potency.characteristic) tierValue.potency.characteristic ||= prevTier.potency.characteristic;
      }
    }
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  async _tierRenderingContext(context, options) {
    await super._tierRenderingContext(context, options);

    for (const n of [1, 2, 3]) {

      const usePlaceHolder = !this.parent.power.roll.reactive && (n > 1);
      const path = `forced.tier${n}`;
      Object.assign(context.fields[`tier${n}`].forced, {
        display: {
          field: this.schema.getField(`${path}.display`),
          value: this.forced[`tier${n}`].display,
          src: this._source.forced[`tier${n}`].display,
          placeholder: usePlaceHolder ? this.forced[`tier${n - 1}`].display : "",
          name: `${path}.display`,
        },
        movement: {
          field: this.schema.getField(`${path}.movement`),
          value: this.forced[`tier${n}`].movement,
          src: this._source.forced[`tier${n}`].movement,
          name: `${path}.movement`,
        },
        distance: {
          field: this.schema.getField(`${path}.distance`),
          value: this.forced[`tier${n}`].distance,
          src: this._source.forced[`tier${n}`].distance,
          name: `${path}.distance`,
        },
        properties: {
          field: this.schema.getField(`${path}.properties`),
          value: this.forced[`tier${n}`].properties,
          src: this._source.forced[`tier${n}`].properties,
          name: `${path}.properties`,
        },
      });

      context.fields.movement = Object.entries(ds.CONFIG.abilities.forcedMovement)
        .map(([value, { label }]) => ({ value, label }));
      context.fields.properties = Object.entries(ds.CONFIG.PowerRollEffect.forced.properties)
        .map(([value, { label }]) => ({ value, label }));
    }
  }

  /* -------------------------------------------------- */

  /**
   * @param {1 | 2 | 3} tier
   * @param {TextOptions} [options]
   * @inheritdoc
   */
  toText(tier, options = {}) {
    const tierValue = this.forced[`tier${tier}`];
    const isVertical = tierValue.properties.has("vertical");
    const baseDistance = this.actor
      ? ds.utils.evaluateFormula(tierValue.distance, this.item.getRollData(), { contextName: this.uuid })
      : tierValue.distance;

    const targetBonuses = foundry.utils.getProperty(options, "target.system.combat.targetModifiers.forcedMovement");

    // Group movement types by their final distance value (base + bonus + the target's own bonus)
    const distanceGroups = Map.groupBy([...tierValue.movement], movementType => {
      if (!this.actor) return baseDistance;
      return baseDistance + this.forced.bonuses[movementType] + (targetBonuses?.[movementType] ?? 0);
    });

    // Format the output
    const formatter = game.i18n.getListFormatter({ type: "disjunction" });
    let distanceString;

    if (distanceGroups.size === 1) {
      // All movement types have the same distance, so group them together
      const [distance, types] = [...distanceGroups.entries()][0];
      const movementLabels = types.map(v => {
        const config = ds.CONFIG.abilities.forcedMovement[v];
        return isVertical ? config.vertical : config.label;
      });
      distanceString = _loc("DRAW_STEEL.Item.ability.ForcedMovement.Display", {
        movement: formatter.format(movementLabels),
        distance: distance,
      });
    } else {
      // Different distances for different types, list each separately
      const formattedParts = [];
      for (const [distance, types] of distanceGroups) {
        for (const movementType of types) {
          const config = ds.CONFIG.abilities.forcedMovement[movementType];
          const label = isVertical ? config.vertical : config.label;
          formattedParts.push(_loc("DRAW_STEEL.Item.ability.ForcedMovement.Display", {
            movement: label,
            distance: distance,
          }));
        }
      }
      distanceString = formatter.format(formattedParts);
    }

    const potencyString = this.toPotencyHTML(tier, options.potencyBonus);
    const escapedDisplay = Handlebars.escapeExpression(tierValue.display);
    const finalText = escapedDisplay.replaceAll("{{potency}}", potencyString);
    return finalText.replaceAll("{{forced}}", distanceString);
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  targetOption(tier, target) {
    return this.toText(tier, { target });
  }
}
