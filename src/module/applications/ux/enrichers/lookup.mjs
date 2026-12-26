import AbstractTextCommand from "./abstract.mjs";

/**
 * Provide dynamic text based on roll data.
 */
export default class LookupCommand extends AbstractTextCommand {
  /** @inheritdoc */
  static id = "ds.lookup";

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static pattern = new RegExp("\\[\\[(?<type>lookup)(?<config> .*?)?]](?!])(?:{(?<label>[^}]+)})?", "gi");

  /* -------------------------------------------------- */

  /** @inheritdoc */
  static async enricher(match, options) {
    const parsedConfig = this._prepareConfig(match, options);
    if (!parsedConfig) return null;
    let fallback = match.groups.label;

    for (const val of parsedConfig.values) {
      const normalizedValue = val.toLowerCase();
      if (["capitalize", "lowercase", "uppercase"].includes(normalizedValue)) parsedConfig.style ??= normalizedValue;
      else if (normalizedValue === "evaluate") parsedConfig.evaluate = true;
      else parsedConfig.formula ??= val;
    }

    if (!parsedConfig.formula) {
      console.warn(`Lookup path must be defined to enrich ${match[0]}.`);
      return null;
    }

    const data = options.rollData ?? options.relativeTo?.getRollData?.() ?? {};

    /** @type {string | number} */
    let value;
    if (parsedConfig.evaluate) {
      const replacedFormula = foundry.dice.Roll.defaultImplementation.replaceFormulaData(parsedConfig.formula, data);
      value = (replacedFormula.includes("@")) ? fallback : ds.utils.evaluateFormula(replacedFormula, data, { contextName: "lookup" });
    } else {
      value = foundry.utils.getProperty(data, parsedConfig.formula.substring(1)) ?? fallback;

      switch (parsedConfig.style) {
        case "capitalize":
          value = value.capitalize();
          break;
        case "lowercase":
          value = value.toLowerCase();
          break;
        case "uppercase":
          value = value.toUpperCase();
          break;
      }
    }

    const span = document.createElement("span");
    span.classList.add("lookup-value");
    if (!value && (options.documents === false)) return null;
    else if (!value) span.classList.add("not-found");
    span.innerText = value ?? parsedConfig.formula;
    span.dataset.tooltip = (!fallback || (value === fallback)) ? parsedConfig.formula : fallback;

    const enriched = new foundry.applications.elements.HTMLEnrichedContentElement();

    enriched.appendChild(span);
    enriched.setAttribute("enricher", this.id);

    return enriched;
  }
}
