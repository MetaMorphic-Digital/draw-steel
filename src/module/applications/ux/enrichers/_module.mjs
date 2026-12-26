import AbstractTextCommand from "./abstract.mjs";
import ApplyEffectCommand from "./apply-effect.mjs";
import DrawSteelRollCommand from "./roll.mjs";
import LookupCommand from "./lookup.mjs";
import PotencyCommand from "./potency.mjs";
import ReferenceCommand from "./reference.mjs";
import SummonCommand from "./summon.mjs";

/**
 * Assign enrichers and chat commands to the config.
 */
export function registerCommands() {
  const commanders = [ApplyEffectCommand, DrawSteelRollCommand, LookupCommand, PotencyCommand, ReferenceCommand, SummonCommand];

  for (const Cmd of commanders) {
    const { id, pattern, enricher, onRender, chatPattern: rgx, chatMessage: fn } = Cmd;

    const config = { pattern, enricher: enricher.bind(Cmd) };
    if (onRender !== AbstractTextCommand.onRender) {
      if (!id) throw new Error("An id must be provided.");
      config.id = id;
      config.onRender = onRender.bind(Cmd);
    }
    CONFIG.TextEditor.enrichers.push(config);

    if ((rgx instanceof RegExp) && (typeof fn === "function")) {
      if (!id) throw new Error("An id must be provided.");
      CONFIG.ui.chat.CHAT_COMMANDS[id] = { rgx, fn: fn.bind(Cmd) };
    }
  }
}
