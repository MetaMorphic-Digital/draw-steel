import Showdown from "showdown";
import { compilePack } from "@foundryvtt/foundryvtt-cli";
import { promises as fs } from "fs";
import path from "path";

// eslint-disable-next-line no-undef
const SYSTEM_ID = process.cwd();
const yaml = false;
const folders = true;

// Options copied from foundry's constants.mjs
const converter = new Showdown.Converter({
  disableForced4SpacesIndentedSublists: true,
  noHeaderId: true,
  parseImgDimensions: true,
  strikethrough: true,
  tables: true,
  tablesHeaderId: true,
});

const packs = await fs.readdir("./src/packs");
for (const pack of packs) {
  if (pack.startsWith(".")) continue;
  console.log("Packing " + pack);
  await compilePack(
    `${SYSTEM_ID}/src/packs/${pack}`,
    `${SYSTEM_ID}/packs/${pack}`,
    { yaml, recursive: folders, transformEntry },
  );
}

/**
 * Add in wiki docs from `src/docs`.
 * @param {object} entry The entry data.
 * @returns {Promise<false|void>}  Return boolean false to indicate that this entry should be discarded.
 */
async function transformEntry(entry) {
  if (entry._key !== "!journal!2OWtCOMKRpGuBxrI") return;

  const nameIdMap = new Map();
  entry.pages.forEach(page => nameIdMap.set(page.name, page._id));
  const wikiRegex = new RegExp(/\[\[([\w\s]+)\]\]/, "g");

  const codeblock = new RegExp(/<code class="(json|html) language-(json|html)"/, "g");

  for (const jep of entry.pages) {
    const docsPath = path.join("src", "docs", jep.flags["draw-steel"].wikiPath);
    const mdSource = await fs.readFile(docsPath, {
      encoding: "utf8",
    });

    const htmlContent = converter.makeHtml(
      // re-route wiki image links to in-game asset links
      mdSource.replaceAll("https://github.com/MetaMorphic-Digital/draw-steel/raw/HEAD/assets/docs", "systems/draw-steel/assets/docs")
      // re-route wiki page links to docs pages
        .replaceAll(wikiRegex, (match, pageName) => {
          const id = nameIdMap.get(pageName);
          if (id) return `@UUID[.${id}]{${pageName}}`;
          else return match;
        }),
    // Foundry-specific CSS fix
    ).replace(codeblock, "<code class=\"$1 language-$2 block\"");
    jep.text.markdown = mdSource;
    jep.text.content = htmlContent;
  }
}
