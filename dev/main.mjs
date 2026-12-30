/**
 * @import Compendium from "@client/applications/sidebar/apps/compendium.mjs";
 * @import CompendiumCollection from "@client/documents/collections/compendium-collection.mjs";
 */

/**
 * Handle toggling the compendium lock state.
 * @template {foundry.abstract.Document} TDocument
 * @this {Compendium<TDocument>}
 * @returns {Promise<CompendiumCollection<TDocument>|void>}
 */
function toggleSystemLock() {
  const packageType = this.collection.metadata.packageType;
  if ((packageType === "system") && this.collection.locked) return this.collection.configure({ locked: false });
  else return this.collection.toggleLockDialog();
}

Hooks.once("init", () => {
  game.system.isDev = true;
  foundry.applications.sidebar.apps.Compendium.DEFAULT_OPTIONS.actions.toggleLock = toggleSystemLock;
});

Hooks.on("getCompendiumContextOptions", (app, options) => {
  const unlockEntry = options.find(o => o.label === "COMPENDIUM.ToggleLocked.Unlock");
  unlockEntry.onClick = (ev, li) => {
    const pack = game.packs.get(li.dataset.pack);
    if (pack.metadata.packageType === "system") return pack.configure({ locked: false });
    else return app._onToggleLock(li);
  };
});
