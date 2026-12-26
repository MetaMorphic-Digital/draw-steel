import { DSRoll, DamageRoll } from "../../../rolls/_module.mjs";
import { addDataset, createLink, parseEnricherConfig } from "../helpers.mjs";
import AbstractTextCommand from "./abstract.mjs";
import DSDialog from "../../api/dialog.mjs";
import DrawSteelChatMessage from "../../../documents/chat-message.mjs";

/**
 * @import { DamageHealCommandConfig, EnricherMatchConfig, GainCommandConfig, GainResource, RollCommandExecutionOptions } from "./_types";
 */

const { createFormGroup, createNumberInput, createSelectInput } = foundry.applications.fields;

/**
 * Implementation logic for all roll-style enrichers.
 * Inspired by the implementation in dnd5e.
 */
export default class DrawSteelRollCommand extends AbstractTextCommand {
  /** @inheritdoc */
  static id = "ds.roll";

  /* -------------------------------------------------- */

  /**
   * Resource name to localization key and attribute path mappings for gain enricher.
   * Maps resource type identifiers to their i18n localization keys and actor attribute paths.
   * @type {Record<string, GainResource>}
   */
  static #GAIN_RESOURCE_LOOKUP = {
    epic: {
      label: "DRAW_STEEL.Actor.hero.FIELDS.hero.epic.value.label",
      resource: "hero.epic.value",
    },
    heroic: {
      label: "DRAW_STEEL.Actor.hero.FIELDS.hero.primary.value.label",
      resource: "hero.primary.value",
    },
    renown: {
      label: "DRAW_STEEL.Actor.hero.FIELDS.hero.renown.label",
      resource: "hero.renown",
    },
    surge: {
      label: "DRAW_STEEL.Actor.hero.FIELDS.hero.surges.label",
      resource: "hero.surges",
    },
    victory: {
      label: "DRAW_STEEL.Actor.hero.FIELDS.hero.victories.label",
      resource: "hero.victories",
      resourceFormatString: "Victory",
    },
    wealth: {
      label: "DRAW_STEEL.Actor.hero.FIELDS.hero.wealth.label",
      resource: "hero.wealth",
    },
  };

  /* -------------------------------------------------- */

  /**
   * Valid roll types.
   */
  static #multiRollTypes = ["damage", "heal", "healing"];

  /* -------------------------------------------------- */

  /**
   * Valid roll types that only allow a single formula.
   */
  static #singleRollTypes = Object.keys(this.#GAIN_RESOURCE_LOOKUP).concat(["gain", "test"]);

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static pattern = new RegExp(`\\[\\[/(?<type>${this.#multiRollTypes.concat(this.#singleRollTypes).join("|")})(?<config>[^\\]]+)?]](?!])(?:{(?<label>[^}]+)})?`, "gi");

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static _prepareConfig(match, options = {}) {
    let { type, config } = match.groups;
    /** @type {typeof multiRollTypes} */
    type = type.toLowerCase();
    const parsedConfig = this.#multiRollTypes.includes(type) ?
      config.split("&").map(c => parseEnricherConfig(c)) :
      parseEnricherConfig(config);
    parsedConfig._input = match[0];

    if (type in this.#GAIN_RESOURCE_LOOKUP) type = "gain";
    parsedConfig.type = type;

    return parsedConfig;
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static enricher(match, options) {
    const parsedConfig = this._prepareConfig(match, options);
    if (!parsedConfig) return null;

    switch (parsedConfig.type) {
      case "heal":
      case "healing": parsedConfig._isHealing = true; // eslint-ignore no-fallthrough
      case "damage": return this.#enrichDamageHeal(parsedConfig, match.groups.label, options);
      case "gain": return this.#enrichGain(parsedConfig, match.groups.label, options);
      case "test": return this.#enrichTest(parsedConfig, match.groups.label, options);
    }
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static async onRender(element, options) {
    for (const link of element.querySelectorAll("a")) {
      link.addEventListener("click", (ev) => {
        switch (link.dataset.type) {
          case "damageHeal":
            return void this.#rollDamageHeal({ data: link.dataset, ownerDocument: link.ownerDocument });
          case "gain":
            return void this.#rollGain({ data: link.dataset });
          case "test":
            return void this.#rollTest({ data: link.dataset, ownerDocument: link.ownerDocument });
          case "requestTest":
            return void this.#requestTest({ data: link.dataset });
        }
      }, { signal: options.signal });
    }
  }

  /* -------------------------------------------------- */

  static chatPattern = new RegExp(`^/(?<type>${this.#multiRollTypes.concat(this.#singleRollTypes).join("|")}|requestTest)(?<config>[^\\]]+)`, "i");

  /* -------------------------------------------------- */

  /** @type {typeof AbstractTextCommand["chatMessage"]} */
  static async chatMessage(command, match, chatData, createOptions) {
    const parsedConfig = this._prepareConfig(match);
    if (!parsedConfig) return null;

    const actor = DrawSteelChatMessage.getSpeakerActor(chatData);

    const enrichmentOptions = actor ? { relativeTo: actor, rollData: actor.getRollData() } : {};

    let data;

    switch (parsedConfig.type) {
      case "heal":
      case "healing": parsedConfig._isHealing = true; // eslint-ignore no-fallthrough
      case "damage":
        data = this.#parseDamageHeal(parsedConfig, enrichmentOptions);
        break;
      case "gain":
        data = this.#parseGain(parsedConfig, enrichmentOptions);
        break;
      case "test":
        data = this.#parseTest(parsedConfig, enrichmentOptions);
        break;
    }

    if (!data) return null;

    switch (data.type) {
      case "damageHeal":
        await this.#rollDamageHeal({ data });
        return false;
      case "gain":
        await this.#rollGain({ data });
        return false;
      case "test":
        await this.#rollTest({ data });
        return false;
      case "requestTest":
        await this.#requestTest({ data });
        return false;
    }
  }

  /* -------------------------------------------------- */
  /*   Damage / Heal Enricher                           */
  /* -------------------------------------------------- */

  /**
   * Process information for a damage or heal command.
   * @param {EnricherMatchConfig[]} parsedConfig       Configuration data.
   * @param {EnrichmentOptions} options         Options provided to customize text enrichment.
   * @returns {DamageHealCommandConfig | null}  An object, otherwise null.
   */
  static #parseDamageHeal(parsedConfig, options) {
    /** @type {DamageHealCommandConfig} */
    const commandConfig = {
      type: "damageHeal",
      formulaParts: [],
      damageTypeParts: [],
      rollType: parsedConfig._isHealing ? "healing" : "damage",
      ignoredImmunityParts: [],
    };

    const doc = options.relativeTo;
    if (doc && (doc.documentName === "Item") && (doc.type === "ability") && doc.system.keywords.has("area")) commandConfig.aoe = true;

    for (const c of parsedConfig) {
      const formulaParts = [];
      if (c.formula) formulaParts.push(c.formula);
      c.type = c.type?.replaceAll("/", "|").split("|") ?? [];
      c.ignoredImmunities = c.ignoredImmunities?.replaceAll("/", "|").split("|") ?? [];
      for (const value of c.values) {
        const normalizedValue = value.toLowerCase();
        if (normalizedValue === "scaling") c.scaling = true;
        else if (normalizedValue === "aoe") c.aoe = true;
        else if (normalizedValue in ds.CONFIG.damageTypes) c.type.push(normalizedValue);
        else if (normalizedValue in ds.CONFIG.healingTypes) c.type.push(normalizedValue);
        else if (["heal", "healing"].includes(normalizedValue)) c.type.push("value");
        else if (["temp", "temphp"].includes(normalizedValue)) c.type.push("temporary");
        else formulaParts.push(value);
      }
      c.formula = DSRoll.replaceFormulaData(
        formulaParts.join(" "),
        options.rollData ?? options.relativeTo?.getRollData?.() ?? {},
      );
      if (parsedConfig._isHealing && !c.type.length) c.type.push("value");
      if (c.formula) {
        commandConfig.formulaParts.push(c.formula);
        commandConfig.damageTypeParts.push(c.type.join("|"));
        commandConfig.ignoredImmunityParts.push(c.ignoredImmunities.join("|"));
        commandConfig.scaling ||= c.scaling;
        commandConfig.aoe ||= c.aoe;
      }
    }

    if (!commandConfig.formulaParts.length) return null;

    commandConfig.damageTypeParts = commandConfig.damageTypeParts.map(t => t?.replace("/", "|"));
    commandConfig.formulas = commandConfig.formulaParts.join("&");
    commandConfig.damageTypes = commandConfig.damageTypeParts.join("&");
    commandConfig.ignoredImmunities = commandConfig.ignoredImmunityParts.join("|");

    return commandConfig;
  }

  /* -------------------------------------------------- */

  /**
   * Enrich a damage link.
   * @param {EnricherMatchConfig[]} parsedConfig      Configuration data.
   * @param {string} [label]             Optional label to replace default text.
   * @param {EnrichmentOptions} options  Options provided to customize text enrichment.
   * @returns {HTMLElement|null}         An HTML link if the enricher could be built, otherwise null.
   */
  static #enrichDamageHeal(parsedConfig, label, options) {
    const linkConfig = this.#parseDamageHeal(parsedConfig, options);

    if (label) {
      return createLink(label,
        linkConfig,
        { classes: "roll-link-group roll-link", icon: "fa-dice-d10" },
      );
    }

    const parts = [];
    for (const [idx, formula] of linkConfig.formulaParts.entries()) {
      const type = linkConfig.damageTypeParts[idx];
      const types = type?.split("|")
        .map(t => ds.CONFIG.damageTypes[t]?.label ?? ds.CONFIG.healingTypes[t]?.label)
        .filter(_ => _);
      const localizationData = {
        formula: createLink(formula, {}, { tag: "span", icon: "fa-dice-d10" }).outerHTML,
        type: game.i18n.getListFormatter({ type: "disjunction" }).format(types),
      };

      parts.push(_loc("DRAW_STEEL.EDITOR.Enrichers.DamageHeal.FormatString", localizationData));
    }

    const link = document.createElement("a");
    link.className = "roll-link-group";
    addDataset(link, linkConfig);

    link.innerHTML = game.i18n.getListFormatter().format(parts);

    return link;
  }

  /* -------------------------------------------------- */

  /**
   * Helper function that constructs the damage roll.
   * @param {RollCommandExecutionOptions} options
   */
  static async #rollDamageHeal({ data, ownerDocument = document }) {
    let { formulas, rollType, damageTypes, ignoredImmunities: rawIgnoredImmunities, scaling, aoe } = data;
    const configKey = rollType === "damage" ? "damageTypes" : "healingTypes";

    if (!["damage", "healing"].includes(rollType)) throw new Error("The button's roll type must be damage or healing");

    const formulaArray = formulas?.split("&") ?? [];
    const damageTypeArray = damageTypes?.split("&") ?? [];
    const ignoredImmunities = rawIgnoredImmunities?.split("|") ?? [];

    /** @type {{ index: number; types: string[] }[]} */
    const typeOptions = [];

    const rollPrep = formulaArray.map((formula, idx) => {
      const types = damageTypeArray[idx]?.split("|") ?? [];
      if (types.length > 1) typeOptions.push({
        index: idx,
        types,
      });
      return {
        formula,
        options: { type: types[0], types, isHeal: rollType !== "damage", ignoredImmunities, aoe },
      };
    });

    const rollData = {};

    if (typeOptions.length || scaling) {

      const content = ownerDocument.createElement("div");

      const typeInputs = typeOptions.map(choices => {
        const options = choices.types.map((type) => ({
          value: type,
          label: ds.CONFIG[configKey][type].label,
        }));

        return createFormGroup({
          input: createSelectInput({
            name: "typeChoice." + choices.index,
            blank: false,
            options,
            value: choices.types[0],
          }),
          label: _loc("DRAW_STEEL.EDITOR.Enrichers.DamageHeal.RollInput.Type", { index: choices.index + 1 }),
        });
      });

      content.append(...typeInputs);

      if (scaling) {
        const scaleInput = createFormGroup({
          label: "DRAW_STEEL.EDITOR.Enrichers.DamageHeal.RollInput.Scaling.label",
          hint: "DRAW_STEEL.EDITOR.Enrichers.DamageHeal.RollInput.Scaling.hint",
          input: createNumberInput({
            max: Number.isNumeric(scaling) ? scaling : null,
            min: 0,
            value: 0,
            name: "scaling",
          }),
          localize: true,
        });

        content.append(scaleInput);
      }

      const rollChoices = await DSDialog.input({
        content,
        window: {
          title: "DRAW_STEEL.EDITOR.Enrichers.DamageHeal.RollInput.DialogTitle",
        },
      });

      if (!rollChoices) return;

      rollData.scaling = rollChoices.scaling;

      for (const [key, value] of Object.entries(foundry.utils.expandObject(rollChoices).typeChoice ?? {})) {
        rollPrep[key].options.type = value;
      }
    }

    const rolls = rollPrep.map(({ formula, options }) => {
      options.flavor = ds.CONFIG[configKey][options.type]?.label;

      return new DamageRoll(formula, rollData, options);
    });

    // One by one evaluation to make it easier on users doing manual rolls
    for (const r of rolls) await r.evaluate();

    const title = _loc("DRAW_STEEL.EDITOR.Enrichers.DamageHeal.MessageTitle." + rollType);

    await DrawSteelChatMessage.create({
      title,
      rolls: rolls.filter(r => !r.isDeterministic),
      type: "standard",
      "system.parts": [{
        rolls,
        flavor: title,
        type: "roll",
      }],
      flags: { core: { canPopout: true } },
    });
  }

  /* -------------------------------------------------- */
  /*   Gain Enricher                                    */
  /* -------------------------------------------------- */

  /** @type {Record<string, string>} */
  static #GAIN_RESOURCE_ALIASES = {
    hr: "heroic",
    victories: "victory",
    surges: "surge",
  };

  /* -------------------------------------------------- */

  /**
   * Process information for a gain command.
   * @param {EnricherMatchConfig[]} parsedConfig       Configuration data.
   * @param {EnrichmentOptions} options         Options provided to customize text enrichment.
   * @returns {GainCommandConfig | null}  An object, otherwise null.
   */
  static #parseGain(parsedConfig, options) {
    const commandConfig = { type: "gain", formula: null, gainType: parsedConfig.type };

    // Parse the formula and type from configuration
    const formulaParts = [];
    if (parsedConfig.formula) formulaParts.push(parsedConfig.formula);
    for (const value of parsedConfig.values) {
      const normalizedValue = value.toLowerCase();
      // If the normalized value is present in the lookup object, add it to the config type
      if (normalizedValue in this.#GAIN_RESOURCE_LOOKUP) {
        commandConfig.gainType = normalizedValue;
      } else if (normalizedValue in this.#GAIN_RESOURCE_ALIASES) {
        commandConfig.gainType = this.#GAIN_RESOURCE_ALIASES[normalizedValue];
      } else {
        formulaParts.push(value);
      }
    }

    commandConfig.formula = DSRoll.replaceFormulaData(
      formulaParts.join(" "),
      options.rollData ?? options.relativeTo?.getRollData?.() ?? {},
    );

    if (!commandConfig.formula || !(commandConfig.gainType in this.#GAIN_RESOURCE_LOOKUP)) return null;

    return commandConfig;
  }

  /* -------------------------------------------------- */

  /**
   * Enrich a gain link for resources.
   * @param {EnricherMatchConfig} parsedConfig      Configuration data.
   * @param {string} [label]             Optional label to replace default text.
   * @param {EnrichmentOptions} options  Options provided to customize text enrichment.
   * @returns {HTMLElement|null}         An HTML link if the enricher could be built, otherwise null.
   */
  static #enrichGain(parsedConfig, label, options) {
    const linkConfig = this.#parseGain(parsedConfig, options);
    if (!linkConfig) return null;

    if (label) return createLink(label, linkConfig, { classes: "roll-link", icon: "fa-bolt" });

    const lookup = this.#GAIN_RESOURCE_LOOKUP[linkConfig.gainType];
    const resourceType = _loc(lookup.label);

    const localizationData = {
      formula: createLink(linkConfig.formula, {}, { tag: "span", icon: "fa-bolt" }).outerHTML,
      type: resourceType,
    };

    const resourceFormatString = lookup.resourceFormatString ?? "Default";

    const link = document.createElement("a");
    link.className = "roll-link";
    addDataset(link, linkConfig);
    link.innerHTML = _loc(`DRAW_STEEL.EDITOR.Enrichers.Gain.FormatString.${resourceFormatString}`, localizationData);

    return link;
  }

  /* -------------------------------------------------- */

  /**
   * Helper function that constructs the gain roll for resources.
   * @param {RollCommandExecutionOptions} options
   */
  static async #rollGain({ data }) {
    const { formula, gainType } = data;

    if (!formula) throw new Error("Gain link must have a formula");
    if (!gainType) throw new Error("Gain link must have a gain type");

    // Get all selected hero tokens
    const actors = ds.utils.tokensToActors().filter((a) => a.type === "hero");

    if (!actors.size) {
      ui.notifications.warn("DRAW_STEEL.EDITOR.Enrichers.Gain.NoSelection", { localize: true });
      return;
    }

    // Roll the formula
    const roll = new DSRoll(formula);
    await roll.evaluate();

    let targetList;

    const multipleActors = (actors.size > 1);
    if (multipleActors) {
      const names = [...actors].map((a) => DrawSteelChatMessage.getSpeaker({ actor: a }).alias);
      const formatter = game.i18n.getListFormatter({ type: "unit" });
      const combinedNames = formatter.format(names);
      targetList = `(${combinedNames})`;
    }

    const lookup = this.#GAIN_RESOURCE_LOOKUP[gainType];
    const resourceFormatString = lookup.resourceFormatString ?? "Default";

    // Get the localized resource label
    const resourceLabel = _loc(lookup.label);

    const title = _loc(`DRAW_STEEL.EDITOR.Enrichers.Gain.MessageTitle.${resourceFormatString}`, {
      type: resourceLabel, targets: targetList ?? "",
    });
    // Create the chat message
    await DrawSteelChatMessage.create({
      title,
      rolls: roll.isDeterministic ? [] : [roll],
      type: "standard",
      "system.parts": [{
        type: "roll",
        flavor: title,
        rolls: [roll],
      }],
      flags: { core: { canPopout: true } },
      speaker: DrawSteelChatMessage.getSpeaker(),
      style: multipleActors ? CONST.CHAT_MESSAGE_STYLES.OOC : CONST.CHAT_MESSAGE_STYLES.DEFAULT,
    });

    // Apply the gain to each selected token's actor
    for (const actor of actors) {
      await actor.modifyTokenAttribute(lookup.resource, roll.total, true, false);
    }
  }

  /* -------------------------------------------------- */
  /*   Test Enricher                                    */
  /* -------------------------------------------------- */

  /**
   * Process information for a test command.
   * @param {EnricherMatchConfig[]} parsedConfig       Configuration data.
   * @param {EnrichmentOptions} options         Options provided to customize text enrichment.
   * @returns {GainCommandConfig | null}  An object, otherwise null.
   */
  static #parseTest(parsedConfig, options) {
    const commandConfig = {
      type: "test",
      characteristic: (parsedConfig.characteristic ?? "").replaceAll("/", "|"),
      difficulty: parsedConfig.difficulty,
      edges: parsedConfig.edges,
      banes: parsedConfig.banes,
      resultSource: parsedConfig.resultSource,
    };

    const letterCharacteristics = {
      M: "might",
      A: "agility",
      R: "reason",
      I: "intuition",
      P: "presence",
    };

    for (const value of parsedConfig.values) {
      let characteristic;
      const normalizedValue = value.toLowerCase();
      if (normalizedValue in ds.CONFIG.characteristics) characteristic = normalizedValue;
      if (letterCharacteristics[value]) characteristic = letterCharacteristics[value];
      if (characteristic) commandConfig.characteristic += `${commandConfig.characteristic ? "|" : ""}${characteristic}`;
      if (normalizedValue in ds.CONST.testOutcomes) commandConfig.difficulty ??= normalizedValue;
    }

    if (!commandConfig.characteristic) return null;

    return commandConfig;
  }

  /* -------------------------------------------------- */

  /**
   * Enrich a test link.
   * @param {EnricherMatchConfig} parsedConfig    Configuration data.
   * @param {string} [label]                      Optional label to replace default text.
   * @param {EnrichmentOptions} options           Options provided to customize text enrichment.
   * @returns {HTMLElement|null}                  An HTML link if the enricher could be built, otherwise null.
   */
  static #enrichTest(parsedConfig, label, options) {
    const linkConfig = this.#parseTest(parsedConfig, options);
    if (!linkConfig) return null;

    label ??= this.#formatTestLabel(linkConfig.characteristic, linkConfig.difficulty);

    const rollTestLink = createLink(label, linkConfig, { icon: "fa-dice-d10" });

    if (game.user.isGM) {
      // foundry checks if the returned html element is enriched-content and wraps if it's not.
      const wrapper = document.createElement("enriched-content");
      wrapper.appendChild(rollTestLink);
      wrapper.appendChild(createLink("",
        { ...linkConfig, type: "requestTest", tooltip: "DRAW_STEEL.EDITOR.Enrichers.Test.Request" },
        { icon: "fa-comment" },
      ));
      return wrapper;
    }
    else return rollTestLink;
  }

  /* -------------------------------------------------- */

  /**
   * Helper function that constructs the test roll.
   * @param {RollCommandExecutionOptions} options
   */
  static async #rollTest({ data, ownerDocument = document }) {
    let { characteristic, difficulty, edges, banes, resultSource } = data;

    if (!characteristic) throw new Error("Test enricher must provide a characteristic");

    const actors = ds.utils.tokensToActors();

    if (!actors.size) {
      ui.notifications.warn("DRAW_STEEL.EDITOR.Enrichers.Test.NoSelection", { localize: true });
      return;
    }

    if (characteristic.includes("|")) {
      const chrOptions = characteristic.split("|").map(chr => ({ value: chr, label: ds.CONFIG.characteristics[chr].label }));

      const content = ownerDocument.createElement("div");
      const { createFormGroup, createSelectInput } = foundry.applications.fields;

      content.append(createFormGroup({
        label: "DRAW_STEEL.EDITOR.Enrichers.Test.chooseCharacteristic.inputLabel",
        localize: true,
        input: createSelectInput({
          name: "characteristic",
          options: chrOptions,
        }),
      }));

      const fd = await ds.applications.api.DSDialog.input({
        content,
        window: {
          title: "DRAW_STEEL.EDITOR.Enrichers.Test.chooseCharacteristic.title",
        },
      });

      if (!fd) return;

      characteristic = fd.characteristic;
    }

    for (const actor of actors) {
      actor.rollCharacteristic(characteristic, { difficulty, edges, banes, resultSource });
    }
  }

  /* -------------------------------------------------- */

  /**
   * Create a test request chat message.
   * @param {RollCommandExecutionOptions} options
   */
  static async #requestTest({ data }) {
    const { characteristic, difficulty, edges, banes, resultSource } = data;
    const part = {
      difficulty, edges, banes, resultSource,
      flavor: this.#formatTestLabel(characteristic, difficulty),
      characteristics: characteristic.split("|"),
      type: "testRequest",
    };

    await DrawSteelChatMessage.create({
      title: _loc("DRAW_STEEL.EDITOR.Enrichers.Test.Request"),
      type: "standard",
      "system.parts": [part],
      flags: { core: { canPopout: true } },
    });
  }

  /* -------------------------------------------------- */

  /**
   * A helper function that formats the characteristics with the difficulty.
   * @param {string} characteristics    A list of characteristics split by "|".
   * @param {string} difficulty         A test difficulty.
   * @returns {string} The localized string.
   */
  static #formatTestLabel(characteristics, difficulty) {
    const formatter = game.i18n.getListFormatter({ type: "disjunction" });

    const characteristicLabel = characteristics.includes("|")
      ? formatter.format(characteristics.split("|").map(chr => ds.CONFIG.characteristics[chr].label))
      : ds.CONFIG.characteristics[characteristics].label;

    const localizationData = {
      difficulty: _loc(ds.CONST.testOutcomes[difficulty]?.label) ?? "",
      characteristic: characteristicLabel,
    };

    return _loc("DRAW_STEEL.EDITOR.Enrichers.Test.FormatString.Default", localizationData);
  }
}
