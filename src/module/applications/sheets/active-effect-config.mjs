import ActiveEffectChangeInput from "../apps/active-effect-change-input.mjs";
import { systemPath } from "../../constants.mjs";

/**
 * The Application responsible for configuring a single ActiveEffect document within a parent Actor or Item.
 */
export default class DrawSteelActiveEffectConfig extends foundry.applications.sheets.ActiveEffectConfig {
  /** @inheritdoc */
  static DEFAULT_OPTIONS = {
    classes: ["draw-steel"],
    actions: {
      addChange: this.#addChange,
      editChange: this.#editChange,
      deleteChange: this.#deleteChange,
    },
  };

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static PARTS = {
    header: {
      template: "templates/sheets/active-effect/header.hbs",
    },
    tabs: {
      template: "templates/generic/tab-navigation.hbs",
    },
    details: {
      template: systemPath("templates/sheets/active-effect/details.hbs"),
    },
    duration: {
      template: systemPath("templates/sheets/active-effect/config-duration.hbs"),
    },
    changes: {
      template: "templates/sheets/active-effect/changes.hbs",
    },
    footer: {
      template: "templates/generic/form-footer.hbs",
    },
  };

  /* -------------------------------------------------- */

  /** @inheritdoc */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    context.systemFields = this.document.system.schema.fields;

    return context;
  }

  /* -------------------------------------------------- */

  /** @inheritDoc */
  async _preparePartContext(partId, context) {
    const partContext = await super._preparePartContext(partId, context);

    switch (partId) {
      case "details":
        context.keywordOptions = ds.CONFIG.abilities.keywordOptions;
        context.characteristicOptions = Object.entries(ds.CONFIG.characteristics).map(([value, { label }]) => ({ value, label }));
        context.kindOptions = Object.entries(ds.CONFIG.equipment.kinds).map(([value, { label }]) => ({ value, label }));
        break;
      case "duration": {
        // Only an ability's own effect can be changed, an applied tracker shows the field locked.
        const onAbility = this.document.parent?.type === "ability";
        const source = onAbility ? this.document.parent : fromUuidSync(this.document.origin ?? "", { strict: false });
        const shown = source?.system?.hasTemplate && (onAbility || this.document.system.area?.track);
        context.areaTrack = shown ? { locked: !onAbility } : null;
        break;
      }
    }

    return partContext;
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  async _renderChange(context) {
    const change = this.document.system.changes.find(c => context.change._id === c._id);
    if (("value" in change) && (typeof change.value !== "string")) change.value = JSON.stringify(change.value);

    const changeType = foundry.documents.ActiveEffect.CHANGE_TYPES[change.type];
    Object.assign(context, {
      changeType,
      typeLabel: _loc(changeType.label),
      change,
    });
    return changeType?.render?.(context) ?? await foundry.applications.handlebars.renderTemplate(systemPath("templates/sheets/active-effect/change.hbs"), context);
  }

  /* -------------------------------------------------- */

  /**
   * Add a change to the effect's changes array.
   * @this DrawSteelActiveEffectConfig
   * @param {PointerEvent} event   The originating click event.
   * @param {HTMLElement} target   The capturing HTML element which defined a [data-action].
   */
  static async #addChange() {
    const changes = [...this.document.system._source.changes];
    const newChange = this.document.system.schema.fields.changes.element.getInitialValue();
    changes.push(newChange);
    const added = await this.document.update({ system: { changes } });
    if (added) await new ActiveEffectChangeInput({ document: this.document, changeId: newChange._id }).render(true);
  }

  /* -------------------------------------------------- */

  /**
   * Edit a change from the effect's changes array.
   * @this DrawSteelActiveEffectConfig
   * @param {PointerEvent} event   The originating click event.
   * @param {HTMLElement} target   The capturing HTML element which defined a [data-action].
   */
  static async #editChange(event, target) {
    const changeId = target.closest("li").dataset.id;
    await new ActiveEffectChangeInput({ document: this.document, changeId }).render(true);
  }

  /* -------------------------------------------------- */

  /**
   * Delete a change from the effect's changes array.
   * @this DrawSteelActiveEffectConfig
   * @param {PointerEvent} event   The originating click event.
   * @param {HTMLElement} target   The capturing HTML element which defined a [data-action].
   */
  static async #deleteChange(event, target) {
    const id = target.closest("li").dataset.id;
    const changes = [...this.document.system._source.changes];
    const index = changes.findIndex(c => c._id === id);

    changes.splice(index, 1);
    const deleted = await this.document.update({ system: { changes } });
    if (deleted) {
      for (const [index, app] of foundry.applications.instances) {
        if ((app instanceof ActiveEffectChangeInput) && (app.changeId === id)) app.close();
      }
    }
  }
}
