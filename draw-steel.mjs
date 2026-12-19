import * as DS_CONFIG from "./src/module/config.mjs";
import * as DS_CONST from "./src/module/constants.mjs";
import * as applications from "./src/module/applications/_module.mjs";
import * as canvas from "./src/module/canvas/_module.mjs";
import * as compatibility from "./src/module/compatibility/_module.mjs";
import * as data from "./src/module/data/_module.mjs";
import * as documents from "./src/module/documents/_module.mjs";
import * as helpers from "./src/module/helpers/_module.mjs";
import * as rolls from "./src/module/rolls/_module.mjs";
import * as utils from "./src/module/utils/_module.mjs";

globalThis.ds = {
  applications,
  canvas,
  compatibility,
  data,
  documents,
  helpers,
  rolls,
  utils,
  CONFIG: DS_CONFIG,
  CONST: DS_CONST,
  registry: new helpers.DrawSteelRegistry(),
};

/* -------------------------------------------------- */
/*   Init Hook                                        */
/* -------------------------------------------------- */

Hooks.once("init", function () {
  CONFIG.DRAW_STEEL = DS_CONFIG;
  game.system.socketHandler = new helpers.DrawSteelSocketHandler();
  helpers.DrawSteelSettingsHandler.registerSettings();
  applications.apps.DocumentSourceInput.addModuleSources();

  // Define custom elements.
  const defineElements = window => {
    window.customElements.define(applications.elements.DSIconElement.tagName, applications.elements.DSIconElement);
  };
  defineElements(window);
  Hooks.on("openDetachedWindow", (id, window) => defineElements(window));

  // Assign document classes
  for (const docCls of Object.values(documents)) {
    if (!foundry.utils.isSubclass(docCls, foundry.abstract.Document)) continue;
    CONFIG[docCls.documentName].documentClass = docCls;
  }

  const templates = [
    "templates/embeds/item/ability.hbs",
    "templates/embeds/item/kit.hbs",
    "templates/embeds/item/project.hbs",
    "templates/embeds/item/treasure.hbs",
  ].map(t => DS_CONST.systemPath(t));

  // Assign data models & setup templates
  for (const [doc, models] of Object.entries(data)) {
    if (!CONST.ALL_DOCUMENT_TYPES.includes(doc)) continue;
    for (const modelCls of Object.values(models)) {
      if (modelCls.metadata?.type) CONFIG[doc].dataModels[modelCls.metadata.type] = modelCls;
      if (modelCls.metadata?.icon) CONFIG[doc].typeIcons[modelCls.metadata.type] = modelCls.metadata.icon;
      if (modelCls.metadata?.detailsPartial) templates.push(...modelCls.metadata.detailsPartial);
    }
  }

  CONFIG.Item.compendiumIndexFields.push(
    // DSID
    "system._dsid",
    // Class heroic resource name
    "system.primary",
    // Subclass associated class
    "system.classLink",
    // Perk type
    "system.perkType",
    // prerequisites object
    "system.prerequisites",
    // Heroic resource cost
    "system.resource",
    // Ability category (e.g. signature)
    "system.category",
  );
  // Need to be able to find "configuration" type pages
  CONFIG.JournalEntry.compendiumIndexFields.push("pages.type");

  // Add browser-required fields.
  CONFIG.Actor.compendiumIndexFields.push(...applications.apps.DrawSteelCompendiumBrowser.COMPENDIUM_INDEX_PATHS.Actor);
  CONFIG.Item.compendiumIndexFields.push(...applications.apps.DrawSteelCompendiumBrowser.COMPENDIUM_INDEX_PATHS.Item);

  // Foundry doesn't include baseline for some reason
  CONFIG.ActiveEffect.compendiumIndexFields = [...applications.apps.DrawSteelCompendiumBrowser.COMPENDIUM_INDEX_PATHS.ActiveEffect];

  // Custom collections
  CONFIG.Actor.collection = documents.collections.DrawSteelActors;
  CONFIG.Combat.collection = documents.collections.DrawSteelCombatEncounters;

  // Better art for default roll table pack image
  CONFIG.RollTable.compendiumBanner = "systems/draw-steel/assets/banners/tables.webp";
  // Default to grid based shapes
  CONFIG.Region.templateModeConfig.gridBased = true;

  // Assign canvas-related classes
  CONFIG.Token.objectClass = canvas.placeables.DrawSteelToken;
  CONFIG.Token.rulerClass = canvas.placeables.tokens.DrawSteelTokenRuler;
  CONFIG.Token.hudClass = applications.hud.DrawSteelTokenHUD;
  CONFIG.Canvas.layers.tokens.layerClass = canvas.layers.DrawSteelTokenLayer;
  canvas.placeables.tokens.DrawSteelTokenRuler.applyDSMovementConfig();

  foundry.applications.handlebars.loadTemplates(templates);

  // ActiveEffect adjustments
  CONFIG.ActiveEffect.expiryEvents.save = "DRAW_STEEL.ActiveEffect.Ends.Save.Label";
  CONFIG.ActiveEffect.expiryEvents.respite = "DRAW_STEEL.ActiveEffect.Ends.Respite.Label";
  CONFIG.ActiveEffect.expiryEvents.sourceDying = "DRAW_STEEL.ActiveEffect.Ends.SourceDying.Label";

  /**
   * A mapping of statuses to their order.
   * @type {Record<string, number>}
   */
  const toKeep = {
    dead: 0,
    sleep: 0.5,
    fly: 1,
    burrow: 1,
    // 2 is reserved for DS statuses
    blind: 3,
    deaf: 3,
    invisible: 3,
  };
  for (const status of Object.keys(CONFIG.statusEffects)) {
    if (!(status in toKeep)) delete CONFIG.statusEffects[status];
    else CONFIG.statusEffects[status].order = toKeep[status];
  }
  // Status Effect Transfer
  for (const [id, value] of Object.entries(DS_CONFIG.conditions)) {
    CONFIG.statusEffects[id] = { id, _id: id.padEnd(16, "0"), order: 2, ...value };
  }
  for (const [id, value] of Object.entries(DS_CONST.staminaEffects)) {
    CONFIG.statusEffects[id] = { id, _id: id.padEnd(16, "0"), order: 4, ...value };
  }

  // Destructuring some pieces for simplification
  const { Actors, Items, Journal } = foundry.documents.collections;
  const { DocumentSheetConfig } = foundry.applications.apps;

  // Register sheet application classes
  Actors.registerSheet(DS_CONST.systemID, applications.sheets.DrawSteelCompanionSheet, {
    types: ["companion"],
    makeDefault: true,
    label: "DRAW_STEEL.SHEET.Labels.Companion",
  });
  Actors.registerSheet(DS_CONST.systemID, applications.sheets.DrawSteelHeroSheet, {
    types: ["hero"],
    makeDefault: true,
    label: "DRAW_STEEL.SHEET.Labels.Character",
  });
  Actors.registerSheet(DS_CONST.systemID, applications.sheets.DrawSteelNPCSheet, {
    types: ["npc"],
    makeDefault: true,
    label: "DRAW_STEEL.SHEET.Labels.NPC",
  });
  Actors.registerSheet(DS_CONST.systemID, applications.sheets.DrawSteelMinionSheet, {
    types: ["npc"],
    label: "DRAW_STEEL.SHEET.Labels.Minion",
  });
  Actors.registerSheet(DS_CONST.systemID, applications.sheets.DrawSteelObjectSheet, {
    types: ["object"],
    makeDefault: true,
    label: "DRAW_STEEL.SHEET.Labels.Object",
  });
  Actors.registerSheet(DS_CONST.systemID, applications.sheets.DrawSteelPartySheet, {
    types: ["party"],
    makeDefault: true,
    label: "DRAW_STEEL.SHEET.Labels.Party",
  });
  Actors.registerSheet(DS_CONST.systemID, applications.sheets.DrawSteelRetainerSheet, {
    types: ["retainer"],
    makeDefault: true,
    label: "DRAW_STEEL.SHEET.Labels.Retainer",
  });
  Items.registerSheet(DS_CONST.systemID, applications.sheets.DrawSteelItemSheet, {
    makeDefault: true,
    label: "DRAW_STEEL.SHEET.Labels.Item",
  });
  DocumentSheetConfig.unregisterSheet(foundry.documents.ActiveEffect, "core", foundry.applications.sheets.ActiveEffectConfig);
  DocumentSheetConfig.registerSheet(foundry.documents.ActiveEffect, DS_CONST.systemID, applications.sheets.DrawSteelActiveEffectConfig, {
    makeDefault: true,
    label: "DRAW_STEEL.SHEET.Labels.ActiveEffect",
  });
  DocumentSheetConfig.unregisterSheet(foundry.documents.WallDocument, "core", foundry.applications.sheets.WallConfig);
  DocumentSheetConfig.registerSheet(foundry.documents.WallDocument, DS_CONST.systemID, applications.sheets.DrawSteelWallConfig, {
    makeDefault: true,
    label: "DRAW_STEEL.SHEET.Labels.WallDocument",
  });
  DocumentSheetConfig.registerSheet(foundry.documents.CombatantGroup, DS_CONST.systemID, applications.sheets.DrawSteelCombatantGroupConfig, {
    makeDefault: true,
    label: "DRAW_STEEL.SHEET.Labels.CombatantGroup",
  });

  // Journal Pages
  Journal.registerSheet(DS_CONST.systemID, applications.sheets.DrawSteelJournalEntrySheet, {
    makeDefault: true,
    label: "DRAW_STEEL.SHEET.Labels.JournalEntry",
  });
  DocumentSheetConfig.registerSheet(
    foundry.documents.JournalEntryPage, DS_CONST.systemID,
    applications.sheets.journal.ConfigPage,
    { makeDefault: true, types: ["configuration"] },
  );
  DocumentSheetConfig.registerSheet(
    foundry.documents.JournalEntryPage, DS_CONST.systemID,
    applications.sheets.journal.MapLocationPage,
    { makeDefault: true, types: ["map"] },
  );
  DocumentSheetConfig.registerSheet(
    foundry.documents.JournalEntryPage, DS_CONST.systemID,
    applications.sheets.journal.DrawSteelImageSheet,
    { makeDefault: true, types: ["image"] },
  );
  DocumentSheetConfig.registerSheet(
    foundry.documents.JournalEntryPage, DS_CONST.systemID,
    applications.sheets.journal.ReferencePage,
    { makeDefault: true, types: ["reference"] },
  );
  DocumentSheetConfig.registerSheet(
    foundry.documents.JournalEntryPage, DS_CONST.systemID,
    applications.sheets.journal.TierOutcomePage,
    { makeDefault: true, types: ["tierOutcome"] },
  );

  // Register replacements for core UI elements
  Object.assign(CONFIG.ui, {
    actors: applications.sidebar.tabs.DrawSteelActorDirectory,
    combat: applications.sidebar.tabs.DrawSteelCombatTracker,
    compendium: applications.sidebar.tabs.DrawSteelCompendiumDirectory,
    players: applications.ui.DrawSteelPlayers,
  });

  // Register replacements for core ux elements.
  Object.assign(CONFIG.ux, {
    TooltipManager: helpers.interaction.DrawSteelTooltipManager,
  });

  // Register dice rolls
  CONFIG.Dice.rolls = [rolls.DSRoll, rolls.PowerRoll, rolls.ProjectRoll, rolls.DamageRoll, rolls.SavingThrowRoll];

  documents.DrawSteelJournalEntryPage.addProseMirrorInserts();

  // Register enrichers
  CONFIG.TextEditor.enrichers = [
    applications.ux.enrichers.applyEffect,
    applications.ux.enrichers.lookup,
    applications.ux.enrichers.potency,
    applications.ux.enrichers.reference,
    applications.ux.enrichers.roll,
    applications.ux.enrichers.summon,
  ];

  Object.assign(CONFIG.fontDefinitions, {
    "Draw Steel Glyphs": {
      editor: false,
      fonts: [
        { urls: [DS_CONST.systemPath("assets/fonts/DrawSteelGlyphs-Regular.otf")] },
      ],
    },
    "Draw Steel Book": {
      editor: true,
      fonts: [
        { urls: [DS_CONST.systemPath("assets/fonts/MCDM-Book.otf")] },
      ],
    },
  });

  // Register handlebars helpers. This is done after any replacement of ui/ux classes.
  helpers.registerHandlebars();
});

/* -------------------------------------------------- */
/*   I18n Hook                                        */
/* -------------------------------------------------- */

Hooks.once("i18nInit", () => {
  // Perform one-time pre-localization and sorting of some configuration objects.
  helpers.localization.performPreLocalization(CONFIG.DRAW_STEEL);

  // These fields are not auto-localized due to having a different location in en.json
  for (const model of Object.values(CONFIG.Actor.dataModels).concat(CONFIG.Item.dataModels.follower)) {
    // TODO: Move the characteristics into CONST and let them just be auto-localized
    /** @type {foundry.data.fields.SchemaField} */
    const characteristicSchema = model.schema.getField("characteristics");
    if (characteristicSchema) {
      for (const [characteristic, { label, hint }] of Object.entries(ds.CONFIG.characteristics)) {
        const fields = characteristicSchema.getField(`${characteristic}`)?.fields;
        if (!fields) continue;
        fields.value.label = label;
        fields.value.hint = hint;
        fields.resist.label = _loc("DRAW_STEEL.Actor.characteristics.keys.resist", { chr: label });
        fields.edges.label = _loc("DRAW_STEEL.Actor.characteristics.keys.edges", { chr: label });
        fields.banes.label = _loc("DRAW_STEEL.Actor.characteristics.keys.banes", { chr: label });
        fields.dice.fields.number.label = _loc("DRAW_STEEL.Actor.characteristics.keys.dice.number", { chr: label });
        fields.dice.fields.mode.label = _loc("DRAW_STEEL.Actor.characteristics.keys.dice.mode", { chr: label });
      }
    }
    // Allows CONFIG.damageTypes to only have to define the name of the damage type once
    /** @type {foundry.data.fields.SchemaField} */
    const damageSchema = model.schema.getField("damage");
    if (damageSchema) {
      for (const field of Object.values(damageSchema.fields.immunities.fields)) {
        if (field.label) {
          field.label = _loc("DRAW_STEEL.Actor.base.FIELDS.damage.immunities.format", { type: _loc(field.label) });
        }
      }
      for (const field of Object.values(damageSchema.fields.weaknesses.fields)) {
        if (field.label) {
          field.label = _loc("DRAW_STEEL.Actor.base.FIELDS.damage.weaknesses.format", { type: _loc(field.label) });
        }
      }
    }
  }

  // Localize pseudo-documents. Base first, then loop through the types in use
  foundry.helpers.Localization.localizeDataModel(data.pseudoDocuments.powerRollEffects.BasePowerRollEffect);
  foundry.helpers.Localization.localizeDataModel(data.pseudoDocuments.advancements.BaseAdvancement);
  foundry.helpers.Localization.localizeDataModel(data.pseudoDocuments.specialEffects.BaseSpecialEffect);

  const localizePseudos = record => {
    for (const cls of Object.values(record)) {
      foundry.helpers.Localization.localizeDataModel(cls);
    }
  };

  localizePseudos(data.pseudoDocuments.powerRollEffects.BasePowerRollEffect.TYPES);
  localizePseudos(data.pseudoDocuments.advancements.BaseAdvancement.TYPES);
  localizePseudos(data.pseudoDocuments.specialEffects.BaseSpecialEffect.TYPES);

  // Register formula editor autocomplete contexts after ds.CONFIG localization so labels show localized.
  CONFIG.formulaEditor.contexts.default = {
    labels: Object.fromEntries(
      Object.entries(ds.CONFIG.formulaEditorContexts.default).map(([key, value]) => [key, value.label]),
    ),
  };
});

/* -------------------------------------------------- */
/*   Setup Hook                                       */
/* -------------------------------------------------- */

Hooks.once("setup", () => {
  applications.sidebar.apps.DrawSteelCompendiumTOC.applyToPacks();

  // Link up various rules & references automatically
  for (const status of CONFIG.statusEffects) {
    if (status.rule) ds.CONFIG.references[status.id] = status.rule;
  }

  // Common/expected structure for reference construction
  const referenceObjects = [
    "characteristics",
    "monsters.keywords",
    "monsters.organizations",
    "monsters.roles",
    "abilities.types",
    "abilities.distances",
    "abilities.targets",
    "abilities.categories",
    "equipment.categories",
    "equipment.armor",
    "equipment.weapon",
    "projects.types",
    "effectEnds",
  ];

  for (const path of referenceObjects) {
    const config = foundry.utils.getProperty(ds.CONFIG, path);
    for (const [key, { reference }] of Object.entries(config)) {
      if (reference) ds.CONFIG.references[reference.identifier ?? key] = reference.uuid;
    }
  }
});

/* -------------------------------------------------- */
/*   Ready Hook                                       */
/* -------------------------------------------------- */

Hooks.once("ready", async function () {
  game.tooltip.observe();
  await data.migrations.migrateWorld();
  // Wait to register hotbar drop hook on ready so that modules could register earlier if they want to
  Hooks.on("hotbarDrop", (bar, data, slot) => {
    if (data.type === "Item") {
      helpers.macros.createDocMacro(data, slot);
      return false;
    }
  });

  const packs = game.packs.filter(pack => ["Actor", "Item", "JournalEntry", "ActiveEffect"].includes(pack.metadata.type));
  await Promise.all(packs.map(pack => pack.getIndex()));

  await ds.registry.initialize();

  Hooks.callAll("ds.ready");
  console.log(DS_CONST.ASCII);
});

/* -------------------------------------------------- */
/*   Render Hooks                                     */
/* -------------------------------------------------- */

Hooks.on("renderChatMessageHTML", applications.hooks.renderChatMessageHTML);
Hooks.on("renderCombatantConfig", applications.hooks.renderCombatantConfig);
Hooks.on("renderTokenApplication", applications.hooks.renderTokenApplication);

/* -------------------------------------------------- */
/*   Other Hooks                                      */
/* -------------------------------------------------- */

Hooks.on("applyCompendiumArt", helpers.applyCompendiumArt);
Hooks.on("hotReload", helpers.hotReload);
