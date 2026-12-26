Draw Steel fully supports the use of active effects to modify actor attributes.

The Foundry [Knowledge Base](https://foundryvtt.com/article/active-effects/) has more info on the basics of active effects; this page is focused on system-specific information.

## Legend

`[number]` - These square brackets mean "replace this with your value of the type within the brackets". So this example: `[number]` would mean you input `3`. If roll data is allowed, you can input any roll data that would _evaluate_ to a number (no dice allowed).

`[formula]` - When `formula` is mentioned in this document it means this value can be populated with any dice formula. For example, an ability could add an effect with the Effect Value of `1d6`. These fields always allow for the use of roll data.

> **Sheet Modes**
> The Actor and Item sheets in the system support both Play and Edit modes. One important difference between the two is that the Edit mode prioritizes showing the "source" data, which is *before* active effects are applied. To see values with active effects calculated, switch back to play mode.

## Actor's 'Effects' tab

On the actor sheet, at the top of 'Effects' tab is now a new section with buttons for the DS core conditions. Clicking any of these will apply those conditions to the actor linked to the actor sheet. Applying them this way will set no duration for them.

When creating a new temporary active effect by clicking on the `+ New Effect` button on the right of a active effect section header on this page, the duration is by default set to EoT (End of Turn).

### Status Conditions

Certain status effects and their function are automated, with some requiring a targeted actor to act as a source.

Any of the status conditions can be applied to a Token via the Token HUD. When doing so, the conditions window is a drop down menu that lets you choose the duration of the effect: `EoT (End of Turn)`, `Save Ends`, or `EoE (End of Encounter)`. These individual durations are explained further below.

Clicking any of the token status effects will apply that effect with the chosen duration. Clicking the same status again, no matter with which duration chosen, will deactivate it again.

Active statuses are highlighted, while inactive ones are displayed in muted colors. Additionally, each effect is documented in the system compendiums.

#### Dazed

If the `Dazed` effect is applied to an actor, then a warning symbol will appear next to that actor's triggered actions, free triggered actions, and free maneuvers, to indicate that these abilities can't be used while affected by the `Dazed` effect.

#### Dying

If an Actor's stamina falls below zero they automatically get the `Dying` status effect applied to them. This status does not have any effects by itself and is removed automatically if an actor's stamina returns to above zero.

#### Frightened

If the `Frightened` status effect is applied to an actor, while another actor is targeted, the targeted actor becomes the source of the affected actor's fear and the ability power rolls of the frightened actor that are targeted at the source actor automatically have a bane.

#### Grabbed

If the `Grabbed` status effect is applied to an actor, while another actor is targeted, the targeted actor becomes the source of the Grab and the ability power rolls of the grabbed actor that are targeted at actors other than the source actor automatically have a bane. Additionally the displayed movement speed on the grabbed actor's character sheet is set to zero.

#### Prone

If the `Prone` status effect is applied to an actor, the available movement types of that actor become only `Crawl`, `Burrow`, and `Teleport`. If the movement mode `Crawl` is chosen the movement costs 1 square extra. (see ***Movement***) A prone actor has a bane on strikes and melee abilities targeting them have an edge.

#### Restrained

If the `Restrained` status effect is applied to an actor, the ability power rolls of the restrained actor automatically have a bane and abilities with the restrained actor being targeted have an edge. Additionally the displayed movement speed on the grabbed actor's character sheet is set to zero.

#### Slowed

If the `Slowed` status effect is applied to an actor, the displayed maximum speed on the character sheet of that actor is changed to 2 and the in-game token ruler of that actor displays allowed speed accordingly. (see ***Movement***)

#### Taunted

If the `Taunted` status effect is applied to an actor while another actor is targeted, the targeted actor becomes the source of the `Taunt`, and afterwards abilities that are targeted at actors other than the `Taunted` source actor automatically have a double bane while in line of effect to the `Taunted` source.

#### Flankable

By default, all actors can be flanked. If an actor has the `Flankable` condition set to false, they cannot be flanked by enemies regardless of positioning. This prevents adjacent enemies from gaining the flanking bonus against the actor.

An example to make an actor unflankable would be

|`system.statuses.flankable`|Override|`false`|
|---|---|---|

#### Weakened

If the `Weakened` status is applied to an actor, all power rolls of that actor automatically have a bane applied to them.

#### Winded

If an actor falls below 50% of their maximum stamina, they automatically get the `Winded` status effect applied to them. This status does not have any effects by itself. If the actor's stamina gets healed above the 50% threshold, the `Winded` status is automatically removed.

## Active Effect Config

Draw Steel has tweaked the default active effect sheet; this section explains what's been added.

### Details

If an effect is suspended or has a conventional duration (e.g. in rounds & turns) that has run over then its effects will not be applied.

The Draw Steel System uses the "Apply Effect to Actor" as a way to decide if an effect on an item is an "Applied Effect"; if it is unchecked means the effect is available as an applied effect for ability usage. All other item types do not leverage applied effects.

#### Linking status effects

At the bottom of the Details page is the `Status Condition` dropdown menu. This allows you to link on of the system's default Status Conditions to the effect. If it is one of the automated conditions then this effect will include that condition in its functionality, and an Actor will behave as if that status condition is applied to it.

If it is one of the automated conditions that require a targeted token as the source (`Frightened`, `Grabbed`, `Taunted`), and a token is targeted while applying the ActiveEffect, this targeted token will function as source for those conditions, applying edges and banes accordingly.

### Duration

Draw Steel has three different predefined effect durations `End of Turn (EoT)`, `Save Ends`, and `End of Encounter`.
Additionally, the Save Ends duration allows for defining the saving throw formula. The default is `1d10 + @combat.save.bonus`.

+ `EoT` will automatically self-disable when a combatant ends their turn with the `End turn` button in the initiative tracker or a new combatant's turn begins.
+ `Save Ends` will prompt the combatant's owners to configure the save threshold and add any situational bonuses. The roll message has a button to spend a hero token to automatically succeed. If multiple players own an actor, the active GM will receive a dialog to help delegate rolls.
+ `End of Encounter` effects will automatically self-disable alongside the encounter.

The system also supports timed durations. Effects that have outlasted their duration are automatically suppressed; keep in mind that turn-based durations are unreliable due to Draw Steel's dynamic initiative count.

### Changes

The last tab includes the meat of the active effect system, where the actual changes from the effect are defined.

#### Active effect change types

|Change Type|Description|
|:-----------:|--------|
|Add|Adds the provided value to the specified attribute. For attributes, this can be used to both add and subtract from a particular value by specifying 1 or -1 as the value to add.|
|Multiply|Multiplies the defined attribute by the value in the Effect Value field.|
|Override|Replaces the defined attribute with the value provided in the Effect Value field.|
|Downgrade|Reduces the defined attribute only in cases where the current the value of that attribute would be greater than value specified in the Effect Value field.|
|Upgrade|Increases the defined attribute only in cases where the current value of that attribute would be less than value specified in the Effect Value field.|
|Custom|The Custom change type applies logic defined by a game system or add-on module. The Draw Steel system does not utilize the Custom Change Type.|

While there are similarities with roll data, active effects generally lead with `system.` instead of `@`. To add a temporary bonus to stability via an active effect, the active effect will need to look as the following example:

|system.combat.stability|Add|[value]|
|---|---|---|

#### Characteristic Keys

|Characteristic|Attribute Key|
|:---:|---|
|Agility value|`system.characteristics.agility.value`|
|Intuition value|`system.characteristics.intuition.value`|
|Might value|`system.characteristics.might.value`|
|Presence value|`system.characteristics.presence.value`|
|Reason value|`system.characteristics.reason.value`|
|Edges for Tests|`system.characteristics.[chr].edges`|
|Banes for Tests|`system.characteristics.[chr].banes`|
|Bonus to resisting potencies|`system.characteristics.[chr].resist`|

Draw Steel also supports modifying the default roll formula for tests. `system.characteristics.[chr].dice.number` will adjust the number of dice rolled, defaulting to keeping the highest two (You should use the UPGRADE type). You can switch this to keeping the lowest two with `system.characteristics.[chr].dice.mode | OVERRIDE | kl`.
For modifying the roll formula of ability rolls, see Ability Modifiers below.

#### Skill Keys

|Purpose|Attribute Key|
|:---:|---|
|Edges for skills used in tests|`system.skills.modifiers.[skill].edges`|
|Banes for skills used in tests|`system.skills.modifiers.[skill].banes`|
|Skill bonus (Defaults to +2)|`system.skills.modifiers.[skill].bonuses`|

> An example of applying a single edge to uses of the Jump skill would be:
> |`system.skills.modifiers.jump.edges`|Add|`1`|
> |---|---|---|
>
> An example of applying two banes to uses of the Tailoring skill would be:
> |`system.skills.modifiers.tailoring.banes`|Add|`2`|
> |---|---|---|

#### Common bonus effect examples

|Value Name|Attribute Key|
|:---:|---|
|Save Bonus|`system.combat.save.bonus`|
|Save Threshold|`system.combat.save.threshold`|
|Actor Size|`system.combat.size.value`|
|Actor Size Letter|`system.combat.size.letter`|
|Stability|`system.combat.stability`|
|Initiative Threshold|`system.combat.initiativeThreshold`|
|Edge for abilities targeting you|`system.combat.targetModifiers.edges`|
|Bane for abilities targeting you|`system.combat.targetModifiers.banes`|
|Increase push distance for abilities targeting you|`system.combat.targetModifiers.forcedMovement.push`|
|Increase pull distance for abilities targeting you|`system.combat.targetModifiers.forcedMovement.pull`|
|Increase slide distance for abilities targeting you|`system.combat.targetModifiers.forcedMovement.slide`|
|Bonus to Potencies|`system.potency.bonuses`|
|Maximum Stamina|`system.stamina.max`|
|Bonus Stamina Per Echelon|`system.stamina.bonuses.echelon`|
|Bonus Stamina Per Level|`system.stamina.bonuses.level`|
|Bonus Stamina From Treasure|`system.stamina.bonuses.treasure`|
|Bonus Recovery Value|`system.recoveries.bonus`|
|Bonus Recovery Divisor|`system.recoveries.divisor`|
|Speed|`system.movement.value`|
|Movement Multiplier|`system.movement.multiplier`|
|Disengage|`system.movement.disengage`|
|Damage [Type] Immunity|`system.damage.immunities.[type]`|
|Damage [Type] Weakness|`system.damage.weaknesses.[type]`|
|Condition Immunity|`system.statuses.immunities`|
|Flankable|`system.statuses.flankable`|
|Slowed Speed|`system.statuses.slowed.speed`|

> Common Mistakes
> **!**: Current Stamina (`system.stamina.value`) and Temporary Stamina (`system.stamina.temporary`) must *not* be targeted with an active effect. These are meant to regularly change, which is why they're exposed in play mode.
> **!**: Effects which multiply movement (e.g. set to 0 or double) should target `system.movement.multiplier | MULTIPLY | 2` to ensure that it is applied at the right stage.

> <details><summary>The viable damage [types] for Immunities and Weaknesses are:</summary>
>
> |Damage Type|Attribute Key|
> |:---:|---|
> |All damage (including untyped)|`all`
> |Acid damage|`acid`
> |Cold damage|`cold`
> |Corruption damage|`corruption`
> |Fire damage|`fire`
> |Holy damage|`holy`
> |Lightning damage|`lightning`
> |Poison damage|`poison`
> |Psychic Damage|`psychic`
> |Sonic Damage|`sonic`
>
> An Example to add fire immunity 3 would be
>
> |`system.damage.immunities.fire`|Add|`3`|
> |---|---|---|
>
></details>

> <details><summary>The viable conditions for Immunities are:</summary>
>
> |Condition|Attribute Key|
> |:---:|---|
> |Bleeding|`bleeding`
> |Dazed|`dazed`
> |Frightened|`frightened`
> |Grabbed|`grabbed`
> |Prone|`prone`
> |Restrained|`restrained`
> |Slowed|`slowed`
> |Taunted|`taunted`
> |Weakened|`weakened`
>
> Immunity to a condition will prevent applying that condition in the future, but will not affect conditions already present.
>
> An example to add immunity to Slowed would be
>
> |`system.statuses.immunities`|Add|`slowed`|
> |---|---|---|
>
></details>

#### Token Properties

Token properties can be targeted by prefixing with `token.`. The following properties are some of the valid targets for these changes.

|Property|Attribute Key|
|:---:|---|
| Name |`token.name`|
| Size (x-axis) |`token.width`|
| Size (y-axis) |`token.height`|
| Size (z-axis) |`token.depth`|
| Image (Static) |`token.texture.src`|
| Use dynamic token ring |`token.ring.enabled`|
| Image (Dynamic Token Ring) |`token.ring.subject.texture`|

Note that width, height, depth are all by default inferred from `system.combat.size.value`, so for most use cases only that key is needed.

## Ability Modifiers

The system includes a subtype of active effect called "Ability Modifier", which apply their changes to all abilities on an actor. This allows non-kit items to apply kit-like bonuses.

### Filters

Ability modifiers currently support keyword filters. An ability must have all selected keywords to receive the bonus. If an item like a treasure wants to apply bonuses to disjunct sets of keywords, make two copies of the effect (e.g. a bonus to all Magic *or* Psionic abilities).

### Changes

Ability modifiers support a far more limited set of keys, but still use the same type & value logic as normal active effects.

|Key|Description|
|---|-----------|
|`distance`|Gives a bonus to the range of the ability, based on the range type.|
|`damage.bonuses.value`|Give a bonus to the first damage effect's damage at each tier|
|`damage.bonuses.treasure`|Give a bonus to the first damage effect's damage at each tier. Should be used with the `Upgrade` type for non-stacking bonuses.|
|`damage.tier1.value`|Give a bonus to the first damage effect's tier 1 damage|
|`damage.tier2.value`|Give a bonus to the first damage effect's tier 2 damage|
|`damage.tier3.value`|Give a bonus to the first damage effect's tier 3 damage|
|`damage.tier1.ignoredImmunities`|Add immunity types to ignore for tier 1 damage|
|`damage.tier2.ignoredImmunities`|Add immunity types to ignore for tier 2 damage|
|`damage.tier3.ignoredImmunities`|Add immunity types to ignore for tier 3 damage|
|`forced.bonuses.push`|Give a bonus to push movement distance|
|`forced.bonuses.pull`|Give a bonus to pull movement distance|
|`forced.bonuses.slide`|Give a bonus to slide movement distance|
|`keyword`|Add a keyword to an ability|
|`potency`|Give a bonus to all potency values|
|`power.roll.banes`|Add banes that apply to the ability's power roll regardless of target|
|`power.roll.edges`|Add edges that apply to the ability's power roll regardless of target|
|`power.roll.dice.number`|Adjust the number of dice rolled, defaulting to keep highest 2. (Use the UPGRADE type)|
|`power.roll.dice.mode`|When the number of dice is more than 2, set to `kh` or `kl` to detemine if Keep Highest 2 or Keep Lowest 2 should be used. `kh` is the default.|

**Notes:**
- For `ignoredImmunities`, use the "Add" change type with values like `fire`, `cold`, `lightning`, or `all` to ignore all damage immunities.
- For `forced...`:
  - Type-specific bonuses (push/pull/slide) apply only to their matching movement types
  - Forced movement bonuses apply across all tiers; there is no way to target bonuses per tier
- For `keyword`, use the "Add" change type with values like `magic` or `strike`
