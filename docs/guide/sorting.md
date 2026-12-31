# Sorting, searching and grouping

## Smallest or largest first

```kindly
set costs to [12, 9, 2, 19, 2]
set ordered to sorted(costs)
say ordered
sort costs highest first
say take(costs, 3)
```

`sorted(costs)` returns a copy in ascending order. `sort costs` replaces the named value. Existing copies stay unchanged. Ascending, lowest first and smallest first mean the same thing. Descending, highest first and largest first also mean the same thing.

## Sorting records

A record has named fields. Choose a field after `by`. Use `then by` to resolve ties. This example puts the highest score first, then the earliest name among tied players.

```kindly
set players to [
  {name: "Zed", score: 8},
  {name: "Mia", score: 9},
  {name: "Ari", score: 9}
]
sort players by score descending then by name
say column(players, "name")
```

The result is `["Ari","Mia","Zed"]`. If every key ties, the earlier row stays first. For a heading with spaces, write `sort players by "First name"`. Names of fields match the original capitalization.

## Keep, transform and group

```kindly
set purchases to [
  {shop: "Market", amount: 25},
  {shop: "Cafe", amount: 4},
  {shop: "Market", amount: 7}
]
keep purchases where it.amount is at least 5
set groups to group(purchases, "shop")
for each shop in keys(groups)
  say shop, sum(column(groups[shop], "amount"))
end
```

`it` is the current item in keep and map. `index` is its position, starting at 1. Use `map purchases to it.amount` to replace each record with its amount. Use `unique` to remove repeats or `tally` to count them.

## Predictable order

Text uses English ordering that ignores case and accents for sorting, with digit runs compared naturally. So file2 comes before file10. Equality still compares exact text. Use numbers for decimal, negative or currency amounts. A sort key must be present in every row. It must contain only numbers or only text.

CSV cells begin as text. To convert a points column use `map rows to put(it, "points", number(it.points))`. To choose a default for an absent key use `lookup(it, "points", 0)`. If a sort fails, the original list stays intact.
