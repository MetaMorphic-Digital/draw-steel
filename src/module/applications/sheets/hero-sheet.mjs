import { AdvancementModel, FollowerModel, KitModel, ProjectModel, TreasureModel } from "../../data/item/_module.mjs";
import { systemID, systemPath } from "../../constants.mjs";
import CharacteristicInput from "../apps/characteristic-input.mjs";
import DrawSteelActorSheet from "./actor-sheet.mjs";
import FillTraitDialog from "../apps/advancement/fill-trait-dialog.mjs";

/**
 * @import DrawSteelItem from "../../documents/item.mjs";
 * @import { HeroTokenModel } from "../../data/settings/hero-tokens.mjs";
 * @import { ActorSheetItemContext, ActorSheetTreasureContext, ActorSheetComplicationsContext, ActorResourceCircle } from "./_types.js";
 */

/**
 * An implementation of an actor sheet for Hero actors.
 */
export default class DrawSteelHeroSheet extends DrawSteelActorSheet {
  /** @inheritdoc */
  static DEFAULT_OPTIONS = {
    classes: ["hero"],
    actions: {
      addOrigin: this.#addOrigin,
      levelUp: this.#levelUp,
      gainSurges: this.#gainSurges,
      rollFollower: this.#rollFollower,
      rollProject: this.#rollProject,
      takeRespite: this.#takeRespite,
      spendRecovery: this.#spendRecovery,
      spendStaminaHeroToken: this.#spendStaminaHeroToken,
      editCharacteristics: this.#editCharacteristics,
      modifyItemQuantity: this.#modifyItemQuantity,
      fillTrait: this.#fillTrait,
    },
    position: {
      // Skills section is visible by default
      height: 680,
    },
  };

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static PARTS = {
    header: {
      template: systemPath("templates/sheets/actor/hero-sheet/header.hbs"),
      templates: ["header-resources.hbs"].map(t => systemPath(`templates/sheets/actor/shared/partials/${t}`)),
    },
    tabs: {
      // Foundry-provided generic template
      template: "templates/generic/tab-navigation.hbs",
    },
    stats: {
      template: systemPath("templates/sheets/actor/hero-sheet/stats.hbs"),
      templates: ["characteristics.hbs", "combat.hbs", "movement.hbs", "immunities-weaknesses.hbs"].map(t => systemPath(`templates/sheets/actor/shared/partials/stats/${t}`)),
      scrollable: [""],
    },
    features: {
      template: systemPath("templates/sheets/actor/hero-sheet/features.hbs"),
      templates: ["templates/sheets/actor/shared/partials/features/features.hbs"].map(t => systemPath(t)),
      scrollable: [""],
    },
    equipment: {
      template: systemPath("templates/sheets/actor/hero-sheet/equipment.hbs"),
      scrollable: [""],
    },
    projects: {
      template: systemPath("templates/sheets/actor/hero-sheet/projects.hbs"),
      scrollable: [""],
    },
    abilities: {
      template: systemPath("templates/sheets/actor/shared/abilities.hbs"),
      scrollable: [""],
    },
    effects: {
      template: systemPath("templates/sheets/actor/shared/effects.hbs"),
      scrollable: [""],
    },
    biography: {
      template: systemPath("templates/sheets/actor/hero-sheet/biography.hbs"),
      templates: ["languages.hbs", "biography.hbs", "director-notes.hbs"].map(t => systemPath(`templates/sheets/actor/shared/partials/biography/${t}`)),
      scrollable: [""],
    },
  };

  /* -------------------------------------------------- */

  /** @inheritdoc */
  async _preparePartContext(partId, context, options) {
    await super._preparePartContext(partId, context, options);
    switch (partId) {
      case "header":
        context.resourceButtons = true;
        context.resourceCircles = this._prepareResourceCircles();
        break;
      case "stats":
        context.characteristics = this.actor.system._getCharacteristics(false);
        context.unfilledSkill = !!this.actor.system._unfilledTraits.skill?.size;
        context.skills = this._getSkills();
        break;
      case "features":
        context.complications = await this._prepareComplicationsContext();
        break;
      case "equipment":
        context.kits = await this._prepareKitsContext();
        context.kitFields = KitModel.schema.fields;
        context.treasure = await this._prepareTreasureContext();
        context.treasureFields = TreasureModel.schema.fields;
        break;
      case "projects":
        context.followers = await this._prepareFollowersContext();
        context.followerFields = FollowerModel.schema.fields;
        context.projects = await this._prepareProjectsContext();
        context.projectFields = ProjectModel.schema.fields;
        break;
      case "biography":
        context.measurements = this._getMeasurements();
        context.unfilledLanguage = !!this.actor.system._unfilledTraits.language?.size;
        break;
    }
    return context;
  }

  /* -------------------------------------------------- */

  /**
   * Prepares the resource circles that overlay the image on the left.
   * @returns {ActorResourceCircle[]}
   */
  _prepareResourceCircles() {
    /** @type {ActorResourceCircle[]} */
    const circleData = [];

    const surgeField = this.actor.system.schema.getField("hero.surges");

    circleData.push({
      name: "system.hero.primary.value",
      value: this.actor.system.hero.primary.value,
      tooltip: this.actor.system.hero.primary.label,
      borderColor: "#1E90FF",
    });

    circleData.push({
      name: surgeField.fieldPath,
      value: this.actor.system.hero.surges,
      tooltip: surgeField.label,
      borderColor: "#DAA520",
    });

    const showEpic = this.actor.getFlag(systemID, "showEpic") ?? (this.actor.system.level >= 10);

    if (showEpic) circleData.push({
      name: "system.hero.epic.value",
      value: this.actor.system.hero.epic.value,
      tooltip: this.actor.system.hero.epic.label,
      borderColor: "#663399",
    });

    return circleData;
  }

  /* -------------------------------------------------- */

  /**
   * Constructs a string listing the actor's skills.
   * @returns {string}
   */
  _getSkills() {
    const skillOptions = ds.CONFIG.skills.optgroups;
    const advancementSkills = [];
    const formatter = game.i18n.getListFormatter({ type: "unit" });

    for (const skill of this.actor.system.skills.value) {
      if (!ds.CONFIG.skills.list[skill]) skillOptions.push({ value: skill });
      else if (!this.actor.system._source.skills.value.includes(skill)) advancementSkills.push(skill);
    }

    const skillContext = {
      list: this.actor.system.skills.list,
      options: skillOptions,
    };

    if (advancementSkills.length) {
      skillContext.inputHint = _loc("DRAW_STEEL.ADVANCEMENT.FillTrait.AdvancementProvided", {
        traitList: formatter.format(advancementSkills
          .sort((a, b) => a.localeCompare(b, game.i18n.lang))
          .map(s => ds.CONFIG.skills.list[s].label),
        ),
      });
    }

    return skillContext;
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  _getLanguages() {
    const languageContext = super._getLanguages();

    const advancementLanguages = [];
    const formatter = game.i18n.getListFormatter({ type: "unit" });

    for (const language of this.actor.system.biography.languages) {
      if (!this.actor.system._source.biography.languages.includes(language)) advancementLanguages.push(language);
    }

    if (advancementLanguages.length) {
      languageContext.inputHint = _loc("DRAW_STEEL.ADVANCEMENT.FillTrait.AdvancementProvided", {
        traitList: formatter.format(advancementLanguages
          .sort((a, b) => a.localeCompare(b, game.i18n.lang))
          .map(l => ds.CONFIG.languages[l].label),
        ),
      });
    }

    return languageContext;
  }

  /* -------------------------------------------------- */

  /**
   * Prepare the context for features.
   * @returns {Promise<ActorSheetItemContext[]>}
   */
  async _prepareKitsContext() {
    const kits = this.actor.itemTypes.kit.toSorted((a, b) => a.sort - b.sort);
    const context = [];

    for (const kit of kits) {
      context.push(await this._prepareItemContext(kit));
    }

    return context;
  }

  /* -------------------------------------------------- */

  /**
   * Prepare the context for treasure categories and individual treasure items.
   */
  async _prepareTreasureContext() {
    /** @type {Record<string, ActorSheetTreasureContext>} */
    const context = {};
    const treasures = this.actor.itemTypes.treasure.toSorted((a, b) => a.sort - b.sort);

    // Prepare ability categories for each ability type
    for (const [category, config] of Object.entries(ds.CONFIG.equipment.categories)) {
      context[category] = {
        label: config.label,
        treasure: [],
        showAdd: this.isEditMode,
        showHeader: this.isEditMode,
      };
    }

    // Adding here instead of the initial context declaration so that the "other" category appears last on the hero sheet
    context["other"] = {
      label: _loc("DRAW_STEEL.SHEET.Other"),
      treasure: [],
      showAdd: false,
      // Show "other" if and only if there is treasure of that category
      showHeader: false,
    };

    // Prepare the context for each individual treasure item
    for (const item of treasures) {
      const category = context[item.system.category] ? item.system.category : "other";
      context[category].showHeader = true;
      context[category].treasure.push(await this._prepareItemContext(item));
    }

    // Filter out unused headers for play mode
    if (this.isPlayMode) {
      for (const [key, value] of Object.entries(context)) {
        if (!value.treasure.length) delete context[key];
      }
    }

    return context;
  }

  /* -------------------------------------------------- */

  /**
   * Prepare the context for complication items.
   */
  async _prepareComplicationsContext() {
    const complications = this.actor.itemTypes.complication.toSorted((a, b) => a.sort - b.sort);

    /** @type {ActorSheetComplicationsContext} */
    const context = {
      label: _loc("TYPES.Item.complication"),
      complications: [],
      showAdd: this.isEditMode,
      showHeader: complications.length || this.isEditMode,
    };

    // Prepare the context for each individual complication item
    for (const item of complications) {
      context.complications.push(await this._prepareItemContext(item));
    }

    return context;
  }

  /* -------------------------------------------------- */

  /**
   * Prepare the context for follower items.
   * @returns {Promise<ActorSheetItemContext[]>}
   */
  async _prepareFollowersContext() {
    const followers = this.actor.itemTypes.follower.toSorted((a, b) => a.sort - b.sort);
    const context = [];

    for (const follower of followers) {
      context.push(await this._prepareItemContext(follower));
    }

    return context;
  }

  /* -------------------------------------------------- */

  /**
   * Prepare the context for project items.
   * @returns {Promise<ActorSheetItemContext[]>}
   */
  async _prepareProjectsContext() {
    const projects = this.actor.itemTypes.project.toSorted((a, b) => a.sort - b.sort);
    const context = [];

    for (const project of projects) {
      context.push(await this._prepareItemContext(project));
    }

    return context;
  }

  /* -------------------------------------------------- */

  /**
   * Constructs an object with height and weight info.
   * @returns {{ heightUnit: string; heightOptions: FormSelectOption[]; weightUnit: string; weightOptions: FormSelectOption[] }}
   */
  _getMeasurements() {
    const heightOptions = Object.entries(ds.CONFIG.measurements.height)
      .map(([value, config]) => ({
        value,
        label: config.label,
        group: ds.CONFIG.measurements.groups[config.group]?.label,
      }));
    const weightOptions = Object.entries(ds.CONFIG.measurements.weight)
      .map(([value, config]) => ({
        value,
        label: config.label,
        group: ds.CONFIG.measurements.groups[config.group]?.label,
      }));

    return {
      heightUnit: ds.CONFIG.measurements.height[this.actor.system.biography.height.units]?.label ?? this.actor.system.biography.height.units,
      heightOptions,
      weightUnit: ds.CONFIG.measurements.weight[this.actor.system.biography.weight.units]?.label ?? this.actor.system.biography.weight.units,
      weightOptions,
    };
  }

  /* -------------------------------------------------- */
  /*   Actions                                          */
  /* -------------------------------------------------- */

  /**
   * Open a window to add an appropriate hero origin.
   * @this DrawSteelHeroSheet
   * @param {PointerEvent} event   The originating click event.
   * @param {HTMLElement} target   The capturing HTML element which defined a [data-action].
   */
  static async #addOrigin(event, target) {
    // TODO: Replace this with opening a compendium browser as part of #130
    switch (target.dataset.type) {
      case "ancestry":
        game.packs.get("draw-steel.origins").render(true);
        break;
      case "culture":
        game.packs.get("draw-steel.origins").render(true);
        break;
      case "career":
        game.packs.get("draw-steel.origins").render(true);
        break;
      case "class":
        game.packs.get("draw-steel.classes").render(true);
        break;
    }
  }

  /* -------------------------------------------------- */

  /**
   * Advance this hero one level.
   * @this DrawSteelHeroSheet
   * @param {PointerEvent} event   The originating click event.
   * @param {HTMLElement} target   The capturing HTML element which defined a [data-action].
   */
  static async #levelUp(event, target) {
    await this.actor.system.advance();
  }

  /* -------------------------------------------------- */

  /**
   * Spend a hero token to gain a surge.
   * @this DrawSteelHeroSheet
   * @param {PointerEvent} event   The originating click event.
   * @param {HTMLElement} target   The capturing HTML element which defined a [data-action].
   */
  static async #gainSurges(event, target) {
    /** @type {HeroTokenModel} */
    const heroTokens = game.actors.heroTokens;

    const spend = await ds.applications.api.DSDialog.confirm({
      window: {
        title: "DRAW_STEEL.Setting.HeroTokens.GainSurges.label",
        icon: "fa-solid fa-bolt-lightning",
      },
      content: `<p>${_loc("DRAW_STEEL.Setting.HeroTokens.GainSurges.dialogContent", {
        value: heroTokens.value,
      })}</p>`,
      rejectClose: false,
    });

    if (spend) {
      const valid = await heroTokens.spendToken("gainSurges", { flavor: this.actor.name });
      if (valid !== false) {
        this.actor.update({ "system.hero.surges": this.actor.system.hero.surges + 2 });
      }
    }
  }

  /* -------------------------------------------------- */

  /**
   * Make a project roll using a follower.
   * @this DrawSteelHeroSheet
   * @param {PointerEvent} event   The originating click event.
   * @param {HTMLElement} target   The capturing HTML element which defined a [data-action].
   */
  static async #rollFollower(event, target) {
    const follower = this._getEmbeddedDocument(target);
    await follower.system.roll();
  }

  /* -------------------------------------------------- */

  /**
   * Make a project roll and track the project points.
   * @this DrawSteelHeroSheet
   * @param {PointerEvent} event   The originating click event.
   * @param {HTMLElement} target   The capturing HTML element which defined a [data-action].
   */
  static async #rollProject(event, target) {
    const project = this._getEmbeddedDocument(target);
    await project.system.roll();
  }

  /* -------------------------------------------------- */

  /**
   * Take a respite, converting victories to XP and resetting stamina and recoveries to max.
   * @this DrawSteelHeroSheet
   * @param {PointerEvent} event   The originating click event.
   * @param {HTMLElement} target   The capturing HTML element which defined a [data-action].
   */
  static async #takeRespite(event, target) {
    await this.actor.system.takeRespite();
  }

  /* -------------------------------------------------- */

  /**
   * Spend a recovery, adding to the hero's stamina and reducing the number of recoveries.
   * @this DrawSteelHeroSheet
   * @param {PointerEvent} event   The originating click event.
   * @param {HTMLElement} target   The capturing HTML element which defined a [data-action].
   */
  static async #spendRecovery(event, target) {
    await this.actor.system.spendRecovery();
  }

  /* -------------------------------------------------- */

  /**
   * Spend a hero token, adding to the hero's stamina and reducing the number of hero tokens.
   * @this DrawSteelHeroSheet
   * @param {PointerEvent} event   The originating click event.
   * @param {HTMLElement} target   The capturing HTML element which defined a [data-action].
   */
  static async #spendStaminaHeroToken(event, target) {
    await this.actor.system.spendStaminaHeroToken();
  }

  /* -------------------------------------------------- */

  /**
   * Open a configuration app to edit this hero's characteristics.
   * @this DrawSteelHeroSheet
   * @param {PointerEvent} event   The originating click event.
   * @param {HTMLElement} target   The capturing HTML element which defined a [data-action].
   */
  static async #editCharacteristics(event, target) {
    this.renderChild(new CharacteristicInput({ document: this.document }));
  }

  /* -------------------------------------------------- */

  /**
   * Modify the quantity of a piece of treasure.
   * @this DrawSteelHeroSheet
   * @param {PointerEvent} event   The originating click event.
   * @param {HTMLElement} target   The capturing HTML element which defined a [data-action].
   */
  static async #modifyItemQuantity(event, target) {
    const quantityModification = target.dataset.quantityModification;
    const item = this._getEmbeddedDocument(target);
    if (!item) return;

    const quantity = item.system.quantity ?? 0;
    const updatedQuantity = (quantityModification === "increase") ? quantity + 1 : quantity - 1;

    item.update({ "system.quantity": updatedQuantity });
  }

  /* -------------------------------------------------- */

  /**
   * Prompt the user to fill one or more unchosen languages.
   * @this DrawSteelHeroSheet
   * @param {PointerEvent} event   The originating click event.
   * @param {HTMLElement} target   The capturing HTML element which defined a [data-action].
   */
  static async #fillTrait(event, target) {
    const { type } = target.dataset;

    const appOptions = {
      advancements: this.actor.system._unfilledTraits[type].map(uuid => fromUuidSync(uuid, { relative: this.actor })),
    };

    // special name for the language title
    if (type === "language") foundry.utils.setProperty(appOptions, "window.title", "DRAW_STEEL.ADVANCEMENT.FillTrait.languageTitle");

    FillTraitDialog.create(appOptions);
  }

  /* -------------------------------------------------- */
  /*   Drag and Drop                                    */
  /* -------------------------------------------------- */

  /** @inheritdoc */
  async _onDropItem(event, item) {
    // Sort & Permission check first
    if (!this.isEditable) return null;
    if (this.actor.uuid === item.parent?.uuid) {
      const result = await this._onSortItem(event, item);
      return result?.length ? item : null;
    }

    // If the item is a treasure and is dropped onto the project tab, create the item as a project instead
    const projectDropTarget = event.target.closest("[data-application-part='projects']");
    if (projectDropTarget && (item.type === "treasure") && (this.actor.uuid !== item.parent?.uuid)) {
      await item.system.createProject(this.actor);
      return;
    }

    // Level up by dropping a class item.
    if (item.type === "class") {
      const cls = this.actor.system.class;
      if (cls && (cls.dsid !== item.dsid)) {
        const message = _loc("DRAW_STEEL.ADVANCEMENT.WARNING.cannotAddNewType", {
          type: _loc(CONFIG.Item.typeLabels[item.type]),
        });
        ui.notifications.error(message, { console: false });
        throw new Error(message);
      }
      return this.actor.system.advance({ levels: 1, item });
    } else if (item.system instanceof AdvancementModel) {
      if (item.type === "subclass") {
        const cls = this.actor.system.class;
        if (!cls) {
          const message = _loc("DRAW_STEEL.Item.subclass.ERRORS.NeedClass");
          ui.notifications.error(message, { console: false });
          throw new Error(message);
        }
        else if (cls.dsid !== item.system.classLink) {
          const message = _loc("DRAW_STEEL.Item.subclass.ERRORS.WrongDSID", {
            expected: item.system.classLink,
            actual: cls.dsid,
          });
          ui.notifications.error(message, { console: false });
          throw new Error(message);
        }
      }
      // Other advancements
      if (["ancestry", "career", "culture"].includes(item.type)) {
        /** @type {DrawSteelItem} */
        const existing = this.actor.system[item.type];
        if (existing) {
          const confirmation = await existing.advancementDeletionPrompt({ replacement: true });
          if (!confirmation) return;
        }
      }
      return item.system.applyAdvancements({ actor: this.actor, levels: { end: this.actor.system.level } });
    }

    const keepId = !this.actor.items.has(item.id);
    const itemData = game.items.fromCompendium(item, { keepId, clearFolder: true });
    const result = await getDocumentClass("Item").create(itemData, { parent: this.actor, keepId });
    return result ?? null;
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  async _onDropFolder(event, data) {
    if (!this.actor.isOwner) return null;
    const folder = await getDocumentClass("Folder").fromDropData(data);
    if (folder.type !== "Item") return null;
    const projectDropTarget = event.target.closest("[data-application-part='projects'");
    const droppedItemData = await Promise.all(
      folder.contents.map(async (/** @type {DrawSteelItem} */ item) => {
        if (!(document instanceof foundry.documents.Item)) item = await fromUuid(item.uuid);

        // If it's a treasure dropped on the project tab, create the item as a project
        if (projectDropTarget && (item.type === "treasure")) {
          const name = _loc("DRAW_STEEL.Item.project.Craft.ItemName", { name: item.name });
          return { name, type: "project", "system.yield.document": item.uuid };
        }
        else if (item.supportsAdvancements && (item.getEmbeddedCollection("Advancement").size > 0)) {
          ui.notifications.error("DRAW_STEEL.SHEET.NoCreateAdvancement", { format: { name: item.name } });
          return null;
        }

        const keepId = !this.actor.items.has(item.id);

        return game.items.fromCompendium(item, { keepId, clearFolder: true });
      }),
    );
    await this.actor.createEmbeddedDocuments("Item", droppedItemData.filter(_ => _), { keepId: true });
    return folder;
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  async _onDropActiveEffect(event, effect) {
    // If the effect is dropped onto the project tab, create the effect as a project instead
    const projectDropTarget = event.target.closest("[data-application-part='projects']");
    if (projectDropTarget && (this.actor !== effect.parent)) {
      await effect.system.createProject(this.actor);
      return;
    }

    return super._onDropActiveEffect(event, effect);
  }
}
