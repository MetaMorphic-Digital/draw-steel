Filter statements are pieces of logic expressed as JSON that allow flexible adjustments to active effects.

## Crafting a Filter Statement

As JSON, a filter statement is a combination of quoted keys and values. A [json linter](https://jsonlint.com/) can be helpful if you're having trouble with the syntax. An invalid filter will always evaluate to false.

### Comparison Operators

A comparison statement is always an object with the keys `k`, `o`, and `v`, meaning "key", "operator", and "value" respectively.

```json
{
  "k": "key",
  "o": "operator",
  "v": "value"
}
```

**The key** is a roll data path without the leading `@`, e.g. `statuses.grabbed`. The property will be compared to the value using the operator.

**The operator** is one of the following operations:

Operator  | Accepted Value | Description
----------|-----------|--
eq        | Any       | Exactly equal to the value.
gt        | Number    | The target is greater than the value.
gte       | Number    | The target is greater than or equal to the value.
lt        | Number    | The target is less than the value.
lte       | Number    | The target is less than or equal to the value.
contains  | String, Number | The target array or set includes the value.
in        | Array     | The target string or number is included by the value array.
empty*    | None      | Checks if the target is nullish or an empty Array/Collection/Object/Set.

*The empty operator is the only operator that does not require a value.

**The value** is the string, number, or array the target property is being compared to. A string is wrapped in quotes, and an array is a set of [] around a comma-denoted list of strings or numbers.

### Logic Operators

You can combine any number of comparison operators with the `"and"`, `"or"`, and `"not"` operators. The first two take an array of statements, while the last logic operator negates a single statement.

```json
{
  "and": [
    {
      "k": "key",
      "o": "operator",
      "v": "value"
    }, {
      "k": "key",
      "o": "operator",
      "v": "value"
    }
  ]
}
```

You can nest logic operators for more complex setups.

```json
{
  "not": {
    "or": [
      {
        "k": "key",
        "o": "operator",
        "v": "value"
      }, {
        "k": "key",
        "o": "operator",
        "v": "value"
      }
    ]
  }
}
```


## Common Uses

**Resource Thresholds:** Features like the fury's *Growing Ferocity* or the null's *Discipline Mastery* care about your character's highest resource count in a turn.

```json
{
  "k": "hero.primary.tracking",
  "o": "gte",
  "v": 2
}
```

The companion's Rampage works similarly.
```json
{
  "k": "companion.rampage",
  "o": "gte",
  "v": 8
}
```