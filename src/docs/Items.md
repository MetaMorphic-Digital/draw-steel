Within Draw Steel, an Item is any discrete piece of rules content; it not only includes equipment, but abilities, ancestries, and even projects.

The Foundry [Knowledge Base](https://foundryvtt.com/article/items/) has more info on the basics of items; this page is focused on system-specific information.

## General Info

All items have a source info button in the header of their sheet. This can be used to input source information for the item which will be displayed in the top right of the header. If the page value is a number, it will be prefixed with "pg.", otherwise it will be taken as-is and combined with the book name.

The description tab of the item sheet includes fields for both general and Director descriptions. The description field will use the item's roll data for any enrichers. Other core Foundry rich text features, such as secret blocks, are fully supported.

### Draw Steel ID

The Draw Steel ID (DSID) is a field that uniquely identifies a rules element separately from its specific instance in a compendium and is localization-independent. It should be preferred over the item name for deciding what counts as a an actor having a class, ability, or other item.

## Ability

Abilities are the most involved of all items in Draw Steel, providing the most forms of interactivity. Abilities can be used by clicking on them in the character sheet, prompting a dialog for further specification. Submitting this dialog will create an interactive chat message with sections for applying damage and other effects to each target. For abilities that are both melee and ranged, you can change their displayed results here or in the context menu for the ability; this is most relevant for characters with kits that provide bonuses to only melee or ranged weapon abilities.

Area abilities have the capacity to place a template. The template will use the current user color and match the name of the ability. The place template button also exists in the ability configuration dialog; this template will automatically update the current target list based on the disposition of the tokens and the ability's target entry, and it will be deleted when the dialog is closed.

Ability items have more unique tabs compared to the others. The Details tab contains story text, keywords, type, a category and targeting information. Category is used for identification of certain abilities such as Signature abilities or Villain Actions. The Impact tab contains [[Power Roll Effects]] and [[Ability Special Effects]] as well as configuration details for an actual power roll, including if it is requesting a reactive test. The Effect tab is like other items but the Applied Effects subsection is used much more frequently for abilities, as these effects can be used not only in enrichers for the ability text but for some Power Roll Effects.

## Ancestry

_Supports [[Advancements]]_

A hero can only have one ancestry; they are shown on the hero sheet in the header.

## Ancestry Trait

_Supports [[Advancements]]_

Ancestry traits have a field for the points it takes to purchase them. Leaving this empty means that an ancestry trait is a signature trait.

## Career

_Supports [[Advancements]]_

A hero can only have one career; they are shown in the header of the hero sheet. Careers have fields for the project points, renown, and wealth they can provide. When a career is added or removed from an actor, that actor's renown and wealth will be adjusted accordingly. The project points can be used by project items on the actor via its context menu.

## Class

_Supports [[Advancements]]_

Classes are listed in the header of the hero sheet. Draw Steel does not support multi-classing. Many hero properties are derived from their class, such as their maximum stamina as well as the names of their heroic and primary resources.

## Complication

_Supports [[Advancements]]_

Complications are displayed on the features tab of the hero sheet. A hero is not required to pick a complication, and otherwise function as features

## Culture

_Supports [[Advancements]]_

A hero can only have one culture; they are shown in the header of the hero sheet. A culture's aspects are implemented entirely through the Advancement system. Creating an advancement on a culture gives a special prompt with pre-filled advancements for the various aspects in the books.

## Feature

_Supports [[Advancements]]_

Features can be used for any of class, subclass, and monster features. They have no additional data besides their description and advancements.

## Follower

Followers are displayed on the projects tab of the hero sheet. Followers can be assigned statistics, languages and skills. Followers can roll on projects if there is one on the hero's sheet.

## Kit

_Supports [[Advancements]]_

The Draw Steel system automatically applies the bonuses from kits. Kits also support Item Grant Advancements for the purpose of providing their signature ability. A hero with multiple kits only benefits from the highest bonuses amongst all kits, per the rules for Field Arsenal, and there is a context menu option to designate a "primary" kit for purposes of weapon damage bonuses.

## Perk

_Supports [[Advancements]]_

Perks are like features that include a type field in addition to their description and advancements.

## Project

Projects are used to track progress made during respites for item crafting and other purposes. You can create a project from a treasure or imbue by dropping the item or active effect on the projects tab of the character sheet.

## Subclass

_Supports [[Advancements]]_

Subclasses are displayed in the header of the hero sheet. An actor must have a class with the appropriate Draw Steel ID in order to add a subclass.

## Title

_Supports [[Advancements]]_

Titles are like features that can specify their echelon, story text, and prerequisites in addition to their description and advancements.

## Treasures

_Supports [[Advancements]]_

Treasures cover the variety individual items that heroes can acquire. The keywords available for a treasure are dynamically adjusted based on the treasure's kind & category.
