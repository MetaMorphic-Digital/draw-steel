import DocumentInput from "../api/document-input.mjs";
import { systemPath } from "../../constants.mjs";

/**
 * A dialog for configuring an individual active effect change.
 */
export default class ActiveEffectChangeInput extends DocumentInput {

  /**
   * @param {ApplicationConfiguration} options
   */
  constructor(options) {
    // Allows one sheet per change to be open.
    options.id = `{id}-Change-${options.changeId}`;
    super(options);
    this.changeId = options.changeId;
  }

  /* -------------------------------------------------- */

  /**
   * The id of the change to modify.
   * @type {string}
   */
  changeId;

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static PARTS = {
    body: {
      template: systemPath("templates/apps/document-input/active-effect-change-input.hbs"),
    },
  };

  /* -------------------------------------------------- */

  /** @inheritdoc */
  get title() {
    return _loc("DRAW_STEEL.ActiveEffect.base.ChangeInput.title", {
      effect: this.document.name,
      id: this.changeId,
    });
  }

  /* -------------------------------------------------- */

  /**
   * A copy of the change in the effect's change array.
   * @type {object}
   */
  get changes() {
    return this.document.system._source.changes;
  }

  /* -------------------------------------------------- */

  /**
   * A copy of the change in the effect's change array.
   * @type {object}
   */
  get change() {
    return { ...this.changes.find(c => c._id === this.changeId) };
  }

  /* -------------------------------------------------- */

  /**
   * The index of the change in the effect's change array.
   * @type {object}
   */
  get index() {
    return this.changes.findIndex(c => c._id === this.changeId);
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);

    const changeTypes = foundry.documents.ActiveEffect.CHANGE_TYPES;
    const localizedTypes = Object.entries(changeTypes)
      .map(([type, { label }]) => ({ value: type, label: _loc(label) }))
      .sort((a, b) => a.label.localeCompare(b.label, game.i18n.lang));

    Object.assign(context, {
      change: this.change,
      fields: this.document.system.schema.getField("changes.element").fields,
      types: localizedTypes,
      defaultPriority: changeTypes[this.change.type]?.defaultPriority ?? 0,
    });

    return context;
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  _processFormData(event, form, formData, submitOptions = {}) {
    const fd = super._processFormData(event, form, formData, submitOptions);
    const changes = [...this.changes];
    changes[this.index] = fd;

    return { system: { changes } };
  }
}
