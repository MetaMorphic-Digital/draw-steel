import PseudoDocumentSheet from "../../api/pseudo-document-sheet.mjs";
import { systemPath } from "../../../constants.mjs";

/**
 * @import ActiveEffect from "@client/documents/active-effect.mjs"
 * @import BasePowerRollEffect from "../../../data/pseudo-documents/power-roll-effects/base-power-roll-effect.mjs";
 */

/**
 * A sheet representing power roll effects.
 * @extends PseudoDocumentSheet<BasePowerRollEffect>
 */
export default class PowerRollEffectSheet extends PseudoDocumentSheet {
  /** @inheritdoc */
  static DEFAULT_OPTIONS = {
    actions: {
      addAppliedEffect: this.#addAppliedEffect,
      copyDamageTypeAcrossTiers: this.#copyDamageTypeAcrossTiers,
      copyMovementTypeAcrossTiers: this.#copyMovementTypeAcrossTiers,
      copyTierOneEffect: this.#copyTierOneEffect,
      deleteAppliedEffectEntry: this.#deleteAppliedEffectEntry,
      editAppliedEffect: this.#editAppliedEffect,
    },
  };

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static TABS = {
    ...super.TABS,
    tiers: {
      tabs: [{ id: "tier1" }, { id: "tier2" }, { id: "tier3" } ],
      initial: "tier1",
      labelPrefix: "DRAW_STEEL.PSEUDO.SHEET.TABS",
    },
  };

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static PARTS = {
    tabs: {
      template: "templates/generic/tab-navigation.hbs",
    },
    identity: {
      template: systemPath("templates/sheets/pseudo-documents/power-roll-effect-sheet/identity.hbs"),
      classes: ["tab"],
    },
    details: {
      template: systemPath("templates/sheets/pseudo-documents/power-roll-effect-sheet/details.hbs"),
      templates: [
        "templates/generic/tab-navigation.hbs",
        systemPath("templates/sheets/pseudo-documents/power-roll-effect-sheet/details-tiers.hbs"),
      ],
      classes: ["tab"],
    },
  };

  /* -------------------------------------------------- */

  /** @inheritdoc */
  async _prepareContext(options) {
    const pseudo = this.pseudoDocument;
    const context = {
      pseudo,
      tabs: this._prepareTabs("primary"),
      tabTiers: this._prepareTabs("tiers"),
      document: this.document,
      fields: {
        name: {
          field: pseudo.schema.getField("name"),
          src: pseudo._source.name,
          name: "name",
          placeholder: _loc(`TYPES.PowerRollEffect.${pseudo.type}`),
        },
        tier1: {},
        tier2: {},
        tier3: {},
      },
    };

    await pseudo._tierRenderingContext(context, options);

    return context;
  }

  /* -------------------------------------------------- */

  /**
   * Add an entry to `applied.effects`.
   * @this PowerRollEffectSheet
   * @param {PointerEvent} event        The initiating click event.
   * @param {HTMLButtonElement} target  The capturing HTML element which defined a [data-action].
   */
  static async #addAppliedEffect(event, target) {
    const path = target.dataset.path;
    const createSelect = this.element.querySelector(`select[data-name="${path}"]`);
    if (createSelect.value) {
      this.pseudoDocument.update({ [`${path}.${createSelect.value}.condition`]: "failure" });
    }
    else {
      const item = this.document;

      const effect = await getDocumentClass("ActiveEffect").create({
        name: getDocumentClass("ActiveEffect").defaultName({ parent: item }),
        img: item.img,
        origin: foundry.utils.parseUuid(item.uuid, { relative: item.actor }).uuid,
        transfer: false,
      }, { parent: item });

      if (effect) {
        this.pseudoDocument.update({ [`${path}.${effect.id}.condition`]: "failure" });
      }
    }
  }

  /* -------------------------------------------------- */

  /**
   * Copy the damage type across tiers.
   * @this PowerRollEffectSheet
   * @param {PointerEvent} event        The initiating click event.
   * @param {HTMLButtonElement} target  The capturing HTML element which defined a [data-action].
   */
  static async #copyDamageTypeAcrossTiers(event, target) {
    const path = target.dataset.path;
    const pathTier2 = path.replace('1', '2');
    const pathTier3 = path.replace('1', '3');
    this.pseudoDocument.update({[`${pathTier2}`]: this.pseudoDocument.damage.tier1.types, [`${pathTier3}`]: this.pseudoDocument.damage.tier1.types});
  }

  /* -------------------------------------------------- */

  /**
   * Copy the forced movement type across tiers.
   * @this PowerRollEffectSheet
   * @param {PointerEvent} event        The initiating click event.
   * @param {HTMLButtonElement} target  The capturing HTML element which defined a [data-action].
   */
  static async #copyMovementTypeAcrossTiers(event, target) {
    const path = target.dataset.path;
    const pathTier2 = path.replace('1', '2');
    const pathTier3 = path.replace('1', '3');
    this.pseudoDocument.update({[`${pathTier2}`]: this.pseudoDocument.forced.tier1.movement, [`${pathTier3}`]: this.pseudoDocument.forced.tier1.movement});
  }

  /* -------------------------------------------------- */

  /**
   * Copy the applied effects set for Tier 1.
   * @this PowerRollEffectSheet
   * @param {PointerEvent} event        The initiating click event.
   * @param {HTMLButtonElement} target  The capturing HTML element which defined a [data-action].
   */
  static async #copyTierOneEffect(event, target) {
    const path = target.dataset.path;
    if (path.includes("1")) return;
    this.pseudoDocument.update({ [`${path}`]: this.pseudoDocument.applied.tier1.effects });
  }

  /* -------------------------------------------------- */

  /**
   * Delete an entry in `applied.effects`.
   * @this PowerRollEffectSheet
   * @param {PointerEvent} event        The initiating click event.
   * @param {HTMLButtonElement} target  The capturing HTML element which defined a [data-action].
   */
  static async #deleteAppliedEffectEntry(event, target) {
    const fieldset = target.closest("fieldset");
    const path = fieldset.dataset.path;
    const effectId = fieldset.dataset.effectId;
    this.pseudoDocument.update({ [`${path}.${effectId}`]: _del });
  }

  /* -------------------------------------------------- */

  /**
   * Open the ActiveEffectConfig for an entry in `applied.effects`.
   * @this PowerRollEffectSheet
   * @param {PointerEvent} event        The initiating click event.
   * @param {HTMLButtonElement} target  The capturing HTML element which defined a [data-action].
   */
  static async #editAppliedEffect(event, target) {
    const fieldset = target.closest("fieldset");
    const effectId = fieldset.dataset.effectId;
    this.document.effects.get(effectId).sheet.render({ force: true });
  }
}
