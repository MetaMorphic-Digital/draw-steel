import AdvancementLeaf from "../../../utils/advancement/leaf.mjs";
import BaseAdvancement from "./base-advancement.mjs";
import FormulaField from "../../fields/formula-field.mjs";

/**
 * @import { ResourceTriggerOption } from "./_types";
 */

const { ArrayField, DocumentIdField, NumberField, SchemaField, SetField, StringField } = foundry.data.fields;

/**
 * An advancement that improves a character's heroic resource gains.
 */
export default class ResourceTriggerAdvancement extends BaseAdvancement {
  /** @inheritdoc */
  static defineSchema() {
    return Object.assign(super.defineSchema(), {
      chooseN: new NumberField({ required: true, integer: true, min: 1 }),
      triggers: new ArrayField(new SchemaField({
        label: new StringField(),
        text: new StringField(),
        gain: new FormulaField({ initial: "1" }),
        reset: new StringField({
          initial: "round",
          choices: {
            round: "DRAW_STEEL.ADVANCEMENT.RESOURCE_TRIGGER.RESETS.round",
            encounter: "DRAW_STEEL.ADVANCEMENT.RESOURCE_TRIGGER.RESETS.encounter",
          },
        }),
      })),
      improvements: new SetField(new DocumentIdField({ readonly: false })),
    });
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static get TYPE() {
    return "resourceTrigger";
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static LOCALIZATION_PREFIXES = super.LOCALIZATION_PREFIXES.concat("DRAW_STEEL.ADVANCEMENT.RESOURCE_TRIGGER");

  /* -------------------------------------------------- */

  /** @inheritdoc */
  get isChoice() {
    if (this.chooseN === null) return false;
    // For simplicity, not checking that the defined improvements are actually bigger than the chooseN value
    else if (this.improvements.size) return true;
    return this.chooseN < this.triggers.length;
  }

  /* -------------------------------------------------- */

  /**
   * Gets all the trigger options for this. Values are formatted as id_idx,
   * where the ID is a sibling advancement (including this same advancement)
   * and the index is the array index of the advancement that can be upgraded.
   * @type {ResourceTriggerOption}
   */
  get triggerOptions() {
    const triggers = this.triggers.map((t, i) => ({ ...t, value: `${this.id}_${i}` }));

    for (const id of this.improvements) {
      const advancement = this.collection.get(id);
      if (advancement?.type === this.type) advancement.triggers.forEach((t, i) => triggers.push({
        ...t,
        value: `${advancement.id}_${i}-boost`,
        boostLabel: _loc("DRAW_STEEL.ADVANCEMENT.RESOURCE_TRIGGER.BoostLabel", { label: t.label }),
        group: _loc("DRAW_STEEL.ADVANCEMENT.RESOURCE_TRIGGER.Improvement"),
      }));
    }

    return triggers;
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  async createLeaves(node) {
    // forEach has performance gains over `for of`, and this operation is sync
    this.triggerOptions.forEach(trigger => {
      node.choices[trigger.value] = new AdvancementLeaf(node, trigger.value, trigger.boostLabel ?? trigger.label);
    });
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  async configureAdvancement(node = null) {
    const triggers = this.triggerOptions;

    if (!triggers.length) {
      throw new Error(`The trait advancement [${this.uuid}] has no available options configured.`);
    }

    const path = `flags.draw-steel.advancement.${this.id}.selected`;
    if (!this.isChoice) return { [path]: triggers.map(t => t.value) };

    const content = document.createElement("div");

    const item = this.document;
    const chosen = node
      ? Object.entries(node.selected).reduce((arr, [k, v]) => arr.concat(v ? k : []), [])
      : item.isEmbedded
        ? foundry.utils.getProperty(item, path) ?? []
        : [];

    const choiceSelect = foundry.applications.fields.createMultiSelectInput({ options: triggers, name: "choices", type: "checkboxes", value: chosen });

    const formGroup = foundry.applications.fields.createFormGroup({
      classes: ["stacked"],
      input: choiceSelect,
      label: _loc("DRAW_STEEL.ADVANCEMENT.ConfigureAdvancement.ChooseN", { n: this.chooseN }),
    });

    content.append(formGroup);

    /**
       * Render callback for Dialog.
       * @param {Event} event
       * @param {DSDialog} dialog
       */
    function render(event, dialog) {
      /** @type {foundry.applications.elements.HTMLMultiCheckboxElement} */
      const multiCheckbox = dialog.element.querySelector("multi-checkbox[name=choices]");
      const submit = dialog.element.querySelector(".form-footer [type=submit]");
      multiCheckbox.addEventListener("change", () => {
        for (const checkbox of multiCheckbox.querySelectorAll("input")) {
          if (!multiCheckbox.value.includes(checkbox.value) && (multiCheckbox.value.length >= this.chooseN)) multiCheckbox._disabledOptions.add(checkbox.value);
          else multiCheckbox._disabledOptions.delete(checkbox.value);
        }
        submit.disabled = multiCheckbox.value.length > this.chooseN;
      });
      multiCheckbox.dispatchEvent(new Event("change"));
      multiCheckbox._refresh();
      for (const t of triggers) multiCheckbox.querySelector(`input[value=${t.value}]`).closest("label").dataset.tooltipText = t.text;
    }

    const selection = await ds.applications.api.DSDialog.input({
      content,
      render: render.bind(this),
      classes: ["configure-advancement"],
      window: {
        title: _loc("DRAW_STEEL.ADVANCEMENT.ConfigureAdvancement.Title", { name: this.name }),
        icon: "fa-solid fa-edit",
      },
    });

    if (!selection) return null;
    /** @type {string[]} */
    const triggerChoices = Array.isArray(selection.choices) ? selection.choices : [selection.choices];

    if (node) {
      node.selected = triggerChoices.reduce((obj, choice) => { obj[choice] = true; return obj; }, {});
    }

    return { [path]: triggerChoices.filter(_ => _) };

  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  async reconfigure() {
    await super.reconfigure();

    const configuration = await this.configureAdvancement();
    if (configuration) await this.document.update(configuration);
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  async getSheetContext(options) {
    const ctx = {};

    ctx.triggerFields = this.schema.getField("triggers.element").fields;

    ctx.triggerPool = this.triggers.map((t, i) => ({
      ...t,
      name: `triggers.${i}.`,
    }));

    return ctx;
  }
}
