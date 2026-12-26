import { DrawSteelActiveEffect, DrawSteelChatMessage } from "../../../documents/_module.mjs";
import AbstractTextCommand from "./abstract.mjs";
import { createLink } from "../helpers.mjs";

/**
 * @import { ActiveEffectData } from "@common/documents/_types.mjs";
 * @import { DatabaseWriteOperation } from "@common/abstract/_types.mjs";
 * @import { EnrichmentOptions } from "@client/applications/ux/text-editor.mjs";
 * @import { ApplyEffectCommandConfig, EnricherMatchConfig } from "./_types";
 * @import { DrawSteelActor, DrawSteelItem } from "../../../documents/_module.mjs";
 * @import DrawSteelToken from "../../../canvas/placeables/token.mjs";
 */

/**
 * Create active effects on selected tokens.
 */
export default class ApplyEffectCommand extends AbstractTextCommand {
  /** @inheritdoc */
  static id = "ds.apply";

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static pattern = new RegExp("\\[\\[/(?<type>apply)(?<config> .*?)?]](?!])(?:{(?<label>[^}]+)})?", "gi");

  /* -------------------------------------------------- */

  /**
   *
   * @param {EnricherMatchConfig} parsedConfig
   * @param {EnrichmentOptions} options
   * @returns {Promise<ApplyEffectCommandConfig>}
   */
  static async #parseCommand(parsedConfig, options) {
    /** @type {ApplyEffectCommandConfig} */
    const commandConfig = {};

    if (parsedConfig.end) commandConfig.end = parsedConfig.end;
    if (parsedConfig.status) commandConfig.status = parsedConfig.status;
    if (parsedConfig.uuid) commandConfig.uuid = parsedConfig.uuid;
    if (parsedConfig.stacking) commandConfig.stacking = parsedConfig.stacking;
    if (parsedConfig.originDuration) commandConfig.originDuration = parsedConfig.originDuration;
    if (parsedConfig.originRollData) commandConfig.originRollData = parsedConfig.originRollData;
    if (options.relativeTo) commandConfig.origin = options.relativeTo.uuid;

    /** @type {DrawSteelActor | DrawSteelItem} */
    const doc = (["Actor", "Item"].includes(options.relativeTo?.documentName)) ? options.relativeTo : null;

    for (const val of parsedConfig.values) {
      // ID or Name
      if (doc) {
        const effect = doc.effects.get(val) || doc.effects.getName(val);
        if (effect) {
          commandConfig.type = "custom";
          commandConfig.uuid = effect.uuid;
          parsedConfig.name ||= effect.name;
          continue;
        }
      }

      const normalizedValue = val.toLowerCase();

      // End adjustment
      if (normalizedValue in ds.CONFIG.effectEnds) {
        commandConfig.end = normalizedValue;
        continue;
      }

      // Canonical Statuses. CONFIG.statusEffects is still an array so need to check against numeric keys.
      const status = CONFIG.statusEffects[normalizedValue];
      if (status && !Number.isNumeric(normalizedValue)) {
        commandConfig.type = "status";
        commandConfig.status = status.id;
        parsedConfig.name ||= status.name;
        continue;
      }

      // Possibly relative UUID
      const uuidInfo = foundry.utils.parseUuid(val, { relative: options.relativeTo });
      if (uuidInfo.type === "ActiveEffect") {
        commandConfig.type = "custom";
        commandConfig.uuid = uuidInfo.uuid;
        const effect = await fromUuid(uuidInfo.uuid);
        if (effect) parsedConfig.name ||= effect.name;
      }
    }

    return commandConfig;
  }

  /* -------------------------------------------------- */

  /** @type {typeof AbstractTextCommand["enricher"]} */
  static async enricher(match, options) {
    const parsedConfig = this._prepareConfig(match, options);
    if (!parsedConfig) return null;

    const linkConfig = await this.#parseCommand(parsedConfig, options);

    if (!linkConfig.type) return null;

    if (parsedConfig.name) linkConfig.tooltip = _loc("DRAW_STEEL.EDITOR.Enrichers.ApplyEffect.LinkTooltip", { name: parsedConfig.name });

    const label = match.groups.label ||
      linkConfig.end ?
      _loc("DRAW_STEEL.EDITOR.Enrichers.ApplyEffect.FormatString", {
        name: parsedConfig.name,
        end: _loc(`DRAW_STEEL.EDITOR.Enrichers.ApplyEffect.EffectEnds.${linkConfig.end}`),
      }) :
      parsedConfig.name;

    return createLink(label, linkConfig, {
      icon: "fa-person-rays",
    });
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static chatPattern = new RegExp("^/(?<type>apply)(?<config>[^\\]]+)", "i");

  /* -------------------------------------------------- */

  /** @type {typeof AbstractTextCommand["chatMessage"]} */
  static async chatMessage(command, match, chatData, createOptions) {
    const parsedConfig = this._prepareConfig(match);
    if (!parsedConfig) return null;

    const actor = DrawSteelChatMessage.getSpeakerActor(chatData);

    const enrichmentOptions = actor ? { relativeTo: actor } : {};

    const data = await this.#parseCommand(parsedConfig, enrichmentOptions);

    await this.#performApplication(data);

    return false;
  }

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static async onRender(element, options) {
    const link = element.querySelector("a");

    link.addEventListener("click", () => this.#performApplication(link.dataset), { signal: options.signal });
  }

  /* -------------------------------------------------- */

  /**
   * Helper function to apply the effect to a selected token's actor.
   * @param {ApplyEffectCommandConfig} config
   */
  static async #performApplication(config) {
    /** @type {DrawSteelToken[]} */
    const tokens = canvas?.tokens?.controlled ?? [];
    if (!tokens.length) {
      ui.notifications.error("DRAW_STEEL.EDITOR.Enrichers.ApplyEffect.NoSelection", { localize: true });
      return;
    }

    const noStack = !config.stacking;

    /** @type {DrawSteelActiveEffect} */
    const tempEffect = config.type === "custom" ?
      (await fromUuid(config.uuid)).clone({}, { keepId: noStack, addSource: true }) :
      await DrawSteelActiveEffect.fromStatusEffect(config.status);

    /** @type {Set<DrawSteelActor>} */
    const actors = new Set();

    // Need separate operations because all deletions must be done before creations to avoid id collisions
    /** @type {DatabaseWriteOperation[]} */
    const toDelete = [];
    /** @type {DatabaseWriteOperation[]} */
    const toCreate = [];

    // Only keep the initiative value if using the "alternative" (D&D style countdown) initiative.
    const keepInitiative = !game.combats.isDefaultInitiativeMode;

    // Some abilities have durations tied to the origin rather than the target.
    const origin = fromUuidSync(config.origin);
    const originActor = origin?.documentName === "Actor" ? origin : origin?.actor;
    let combatant = config.originDuration ? game.combat?.getCombatantsByActor(originActor)[0] ?? "" : null;

    if (config.originRollData) {
      const replacementData = origin.getRollData();
      const changeUpdates = await DrawSteelActiveEffect.forApplication(tempEffect.system._source.changes, replacementData);
      tempEffect.updateSource({ "system.changes": changeUpdates });
    }

    for (const token of tokens) {
      const actor = token.actor;
      if (!actor) continue;
      else if (actors.has(actor)) continue;
      else actors.add(actor);

      combatant ??= game.combat?.getCombatantsByActor(actor)[0];

      /** @type {ActiveEffectData} */
      const updates = {
        start: DrawSteelActiveEffect.getEffectStart(),
        transfer: true,
        origin: config.origin,
      };
      if (config.end) updates.duration = { expiry: ds.CONFIG.effectEnds[config.end].expiryEvent };
      if (combatant) {
        updates.start.combatant = combatant;
        if (keepInitiative) updates.start.initiative = combatant.initiative;
      }
      // can't updateSource => toObject due to `origin` field triggering a warning when it checks for relative uuid
      const createData = foundry.utils.mergeObject(tempEffect.toObject(), updates);

      // reusing the ID will block creation if it's already on the actor
      const existing = actor.effects.get(tempEffect.id);
      // deleting instead of updating because there may be variances between the old copy and new
      if (existing) toDelete.push({ action: "delete", parent: actor, documentName: "ActiveEffect", ids: [tempEffect.id] });
      toCreate.push({ action: "create", parent: actor, documentName: "ActiveEffect", data: [createData], keepId: noStack });
    }

    await foundry.documents.modifyBatch(toDelete);
    await foundry.documents.modifyBatch(toCreate);
  }
}
