# Standard library

Use any of these 66 functions directly. For a worked example type `kindly guide` followed by the function name. Library functions return new values and leave the arguments intact.

## Lists

### `count(value)`

Count items, characters or fields.

```kindly
say count(["a", "b"])
```

### `first(value)`

Get position 1.

```kindly
say first([9, 4])
```

### `last(value)`

Get the final item.

```kindly
say last("hello")
```

### `take(list, amount)`

Keep the first few items.

```kindly
say take([7, 8, 9], 2)
```

### `drop(list, amount)`

Skip the first few items.

```kindly
say drop([7, 8, 9], 2)
```

### `range(start, finish)`

Count up or down, including both ends.

```kindly
say range(5, 1)
```

### `sorted(list)`

Sort a copy, smallest first.

```kindly
say sorted(["part10", "part2"])
```

### `ranked(rows, field)`

Sort records by one field, highest first.

```kindly
say ranked([{n: 1}, {n: 3}], "n")
```

### `reverse(value)`

Reverse a list or text.

```kindly
say reverse([3, 1])
```

### `unique(list)`

Keep the first of each distinct value.

```kindly
say unique([2, 4, 2])
```

### `combine(left, right)`

Join two lists.

```kindly
say combine([1], [2, 3])
```

### `flatten(list)`

Remove one level of lists.

```kindly
say flatten([[1, 2], [3]])
```

### `chunks(list, width)`

Split into smaller lists.

```kindly
say chunks(range(1, 5), 2)
```

### `position(list, item)`

Find the first position, or 0 if absent.

```kindly
say position(["a", "b"], "b")
```

### `without(list, item)`

Remove every match.

```kindly
say without([3, 2, 3], 3)
```

### `shuffle(list)`

Make a randomly reordered copy.

```kindly
say shuffle(range(1, 5))
```

### `pick(list)`

Choose one item at random.

```kindly
say pick(["heads", "tails"])
```

## Records

### `keys(record)`

List field names.

```kindly
say keys({city: "Rome"})
```

### `values(record)`

List field values.

```kindly
say values({x: 3, y: 4})
```

### `has(record, key)`

Check whether a field exists.

```kindly
say has({x: 3}, "x")
```

### `lookup(record, key, fallback)`

Read a field or use a default.

```kindly
say lookup({}, "color", "blue")
```

### `put(record, key, value)`

Return a record with a field added or replaced.

```kindly
say put({x: 1}, "x", 8)
```

### `merge(left, right)`

Combine fields, preferring the right side.

```kindly
say merge({x: 1}, {y: 2})
```

### `column(rows, key)`

Collect one field from each row.

```kindly
say column([{x: 4}, {x: 8}], "x")
```

### `group(rows, key)`

Collect records under each field value.

```kindly
say group([{team: "red"}], "team")
```

### `tally(list)`

Count occurrences by their printed text.

```kindly
say tally(["a", "b", "a"])
```

## Text

### `upper(text)`

Change to capital letters.

```kindly
say upper("hello")
```

### `lower(text)`

Change to lowercase.

```kindly
say lower("MOON")
```

### `title(text)`

Capitalize the start of each word.

```kindly
say title("red sky")
```

### `trim(text)`

Remove spaces from both ends.

```kindly
say trim(" hello ")
```

### `split(text, separator)`

Cut text at each separator.

```kindly
say split("a,b,c", ",")
```

### `join(list, separator)`

Connect items with text.

```kindly
say join([1, 2], " + ")
```

### `words(text)`

Split on whitespace.

```kindly
say words("blue   moon")
```

### `lines(text)`

Split on line breaks.

```kindly
say lines("one\ntwo")
```

### `replace(text, old, new)`

Replace every literal match.

```kindly
say replace("tea time", "tea", "lunch")
```

### `piece(text, start, amount)`

Read characters from position 1 or later.

```kindly
say piece("orange", 2, 3)
```

### `repeat_text(text, times)`

Repeat a piece of text.

```kindly
say repeat_text("*", 3)
```

### `pad(text, width)`

Add leading zeroes.

```kindly
say pad("7", 3)
```

### `slug(text)`

Turn a title into a short filename stem.

```kindly
say slug("Blue Sky!")
```

## Numbers

### `sum(list)`

Add up numbers.

```kindly
say sum([1, 2, 3])
```

### `average(list)`

Find the mean.

```kindly
say average([5, 7])
```

### `min(list)`

Find the smallest number.

```kindly
say min([7, 2, 10])
```

### `max(list)`

Find the largest number.

```kindly
say max([7, 2, 10])
```

### `median(list)`

Find the middle, averaging the central pair if needed.

```kindly
say median([4, 7, 1, 9])
```

### `product(list)`

Multiply numbers together.

```kindly
say product(range(1, 5))
```

### `round(value)`

Round to the nearest whole number.

```kindly
say round(3.7)
```

### `floor(value)`

Round down.

```kindly
say floor(2.9)
```

### `ceil(value)`

Round up.

```kindly
say ceil(1.1)
```

### `abs(value)`

Distance from zero.

```kindly
say abs(-3)
```

### `sqrt(value)`

Take a square root.

```kindly
say sqrt(25)
```

### `power(base, exponent)`

Raise a number to a power.

```kindly
say power(2, 8)
```

### `clamp(value, low, high)`

Stay inside an inclusive interval.

```kindly
say clamp(150, 0, 100)
```

### `fixed(value, places)`

Format a number as text with decimal places.

```kindly
say fixed(9.5, 2)
```

### `random(low, high)`

Pick an integer, including both limits.

```kindly
say random(1, 6)
```

## Data and files

### `type(value)`

Name the type of a value.

```kindly
say type([2])
```

### `text(value)`

Turn a value into printable text.

```kindly
say text(123)
```

### `number(value)`

Read a number from text.

```kindly
say number("12.5")
```

### `json(value)`

Encode a value as JSON.

```kindly
say json({ready: yes})
```

### `parse_json(text)`

Read a JSON value.

```kindly
say parse_json("[1, 2]")
```

### `csv(rows)`

Write a CSV table with a header.

```kindly
say csv([{name: "Jo", points: 5}])
```

### `parse_csv(text)`

Read a CSV table. Cells start as text.

```kindly
say parse_csv("name,age\nJo,12")
```

### `today()`

Get today’s date in UTC.

```kindly
say today()
```

### `now()`

Get an ISO date and time in UTC.

```kindly
say now()
```

### `read(path)`

Read UTF-8 text from the working folder.

```kindly
say read("notes.txt")
```

### `exists(path)`

Check whether a file exists.

```kindly
say exists("notes.txt")
```

### `arguments()`

Get the list of command line arguments.

```kindly
say arguments()
```
