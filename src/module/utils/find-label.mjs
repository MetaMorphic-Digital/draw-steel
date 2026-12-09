import {
  DamagePowerRollEffect, ForcedMovementPowerRollEffect,
} from "../data/pseudo-documents/power-roll-effects/_module.mjs";
import AbilityModel from "../data/item/ability.mjs";

/**
 * Turn data path into human-readable label.
 * @param {string} key    A data path.
 * @returns {string}      The translated label for the key or the key itself if none could be determined.
 */
export default function findLabel(key) {
  const directKey = foundry.utils.getProperty(game.i18n.translations, `DRAW_STEEL.CHANGES.LABELS.${key}`);
  if (directKey) return directKey;

  else if (key.startsWith("damage.")) {
    const field = DamagePowerRollEffect.schema.getField(key);
    if (field) return field.label;
  }

  else if (key.startsWith("forced.")) {
    const field = ForcedMovementPowerRollEffect.schema.getField(key);
    if (field?.label) return field.label;
  }

  else if (key.startsWith("token.")) {
    const field = getDocumentClass("Token").schema.getField(key.slice("token.".length));
    if (field?.label) return field.label;
  }

  else if (key.startsWith("system.")) {
    const path = key.slice("system.".length);
    if (path.startsWith("skills.modifiers.")) {
      const [,,skillKey, property] = path.split(".");
      const skill = ds.CONFIG.skills.list[skillKey]?.label ?? skillKey;
      switch (property) {
        case "edges":
          return _loc("DRAW_STEEL.Actor.base.skillModifiers.edges", { skill });
        case "banes":
          return _loc("DRAW_STEEL.Actor.base.skillModifiers.banes", { skill });
      }
    }
    for (const m of Object.values(CONFIG.Actor.dataModels)) {
      const field = m.schema.getField(path);
      if (field?.label) return field.label;
    }
  }

  else if (key && !key.startsWith("flags")) {
    const field = CONFIG.Actor.documentClass.schema.getField(key) ?? AbilityModel.schema.getField(key);
    if (field?.label) return field.label;
  }

  return key;
}
