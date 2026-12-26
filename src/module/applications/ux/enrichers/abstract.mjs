import { parseEnricherConfig } from "../helpers.mjs";

/**
 * @import { EnrichmentOptions } from "@client/applications/ux/text-editor.mjs";
 * @import { EnricherMatchConfig, OnRenderOptions } from "./_types";
 */

/**
 * Abstract class for enrichers that (optionally) can also be assigned as chat commands.
 * Inspired by the implementation in ryuutama.
 */
export default class AbstractTextCommand {
  /**
   * A unique ID to assign to the enricher type. Required if you want to use the onRender callback.
   * @type {string}
   */
  static id;

  /* -------------------------------------------------- */

  /**
   * The string pattern to match. Must be flagged as global.
   * @type {RegExp}
   */
  static pattern;

  /* -------------------------------------------------- */

  /**
   * A chat message string pattern to match.
   * If omitted, this will not be assigned as a chat command.
   * @type {RegExp|void}
   */
  static chatPattern;

  /* -------------------------------------------------- */

  /**
   * The function that will be called on each match. It is expected that this
   * returns an HTML element to be inserted into the final enriched content.
   * @param {RegExpMatchArray} match        The regular expression match result.
   * @param {EnrichmentOptions} [options]   Options provided to customize text enrichment.
   * @returns {Promise<HTMLElement|null>}   The rendered html element, or `null` if enrichment was cancelled.
   */
  static async enricher(match, options = {}) {
    throw new Error("AbstractTextCommand.enricher must be subclassed.");
  }

  /* -------------------------------------------------- */

  /**
   * An optional callback that is invoked when the enriched content is added to the DOM.
   * Click event listeners can be added here.
   * @param {foundry.applications.elements.HTMLEnrichedContentElement} element
   * @param {OnRenderOptions} options
   */
  static onRender(element, options) {}

  /* -------------------------------------------------- */

  /**
   * The method to run when used as a chat command.
   * @param {string} command                                        The matched command name.
   * @param {RegExpMatchArray|RegExpMatchArray[]|string[]} match    The regex match result.
   * @param {object} chatData                                       Chat message data.
   * @param {object} createOptions                                  Options passed to `ChatMessage.create`.
   * @returns {Promise<false|void>}
   */
  static async chatMessage(command, match, chatData, createOptions) {
    throw new Error("AbstractTextCommand.chatCommand must be subclassed.");
  }

  /* -------------------------------------------------- */

  /**
   * Helper method for creating and mutating a configuration object.
   * Should be called first thing in `enricher`, return `null` to cancel the enrichment.
   * @param {RegExpMatchArray} match        The match result. By default expects a match group labeled `config`.
   * @param {EnrichmentOptions} [options]   Options provided to customize text enrichment.
   * @returns {EnricherMatchConfig|null}
   */
  static _prepareConfig(match, options = {}) {
    if (!match.groups.config) return null;
    const config = parseEnricherConfig(match.groups.config);
    return config;
  }
}
