import AbstractTextCommand from "./abstract.mjs";
import { createLink } from "../helpers.mjs";

/**
 * Provide a dynamic tooltip explaining a game term.
 */
export default class ReferenceCommand extends AbstractTextCommand {
  /** @inheritdoc */
  static id = "ds.reference";

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static pattern = /\[\[reference (?<config>[^\]]+)]](?:{(?<label>[^}]+)})?/gi;

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static async enricher(match, options) {
    const parsedConfig = this._prepareConfig(match, options);
    if (!parsedConfig) return null;

    for (const value of parsedConfig.values) {
      if (value in ds.CONFIG.references) parsedConfig.id ??= value;
    }

    const uuid = ds.CONFIG.references[parsedConfig.id];
    if (!uuid) return null;
    const page = await fromUuid(uuid);
    if (!page || (page.type !== "reference")) return null;

    const dataset = {
      referenceId: parsedConfig.id,
      tooltipHtml: CONFIG.ux.TooltipManager.constructHTML({ uuid }),
    };
    const label = match.groups.label?.trim() || page.name;
    const link = createLink(label, dataset);

    const enriched = new foundry.applications.elements.HTMLEnrichedContentElement();

    enriched.appendChild(link);
    enriched.setAttribute("enricher", this.id);

    return enriched;
  }
}
