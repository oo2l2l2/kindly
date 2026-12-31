# Language manual

## The shape of a program

Put one instruction per line. Use # for a comment. A line may continue inside parentheses, square brackets or braces in a file. Finish each block with `end`. Indentation is for readers. Keywords, variables and functions ignore case. Field names and text preserve case. Names begin with a letter or underscore and can include digits. Avoid instruction words as names at the beginning of a line.

## Values and expressions

```kindly
set person to {name: "Lin", age: 19, hobbies: ["music", "art"]}
let greeting be "Hi " & person.name
say greeting
say person.hobbies[1]
say person["age"] plus 1
```

Values can be numbers, text, lists, records, booleans (yes, no, true, false) or nothing. Numbers use double precision. For exact integer calculations stay within ±9,007,199,254,740,991. Use single or double quotes for text. Use \n for a newline, \t for a tab and \\ for a backslash. Text positions count Unicode code points. Positions begin at 1.

`set x to value` and `let x be value` assign a name. `add 1 to x` increases a number. `add value to items` adds one list item. Changing a name leaves earlier copies alone. `put(record, "field", value)` returns an updated record.

`say` separates values with spaces. Use `&` to join without a space. Use commas between function inputs. Parentheses group calculations. From tightest to loosest, operators are unary minus, multiplication and division, addition and subtraction, joining, comparisons, not, and, or.

Use `+` or `plus`, `-` or `minus`, `*` or `multiplied by`, `/` or `divided by`, and `%` or `modulo`. A remainder keeps the sign of the left number.

## Decisions

```kindly
set age to 21
if age is at least 18 and age is less than 65
  say "Standard ticket"
else
  say "Reduced ticket"
end
```

Compare with `is`, `is not`, `is greater than`, `is less than`, `is at most` or `is at least`. The signs =, !=, >, <, <= and >= work too. Use `contains` for text, list items or record keys. Text supports `starts with` and `ends with`. Conditions must produce a boolean. Equality compares contents, including nested values. Combine comparisons using and, or and not. The right side of and or or runs only when needed.

## Loops

```kindly
set total to 0
for each n in range(1, 5)
  if n is 3
    continue
  end
  add n to total
end
repeat 2 times
  say index, total
end
while total > 0
  add -1 to total
  if total is 5
    break
  end
end
```

`for each` accepts lists and text. `repeat` counts up from 1 using index. The loop name returns to its previous value afterwards. Other assignments survive loops and decisions. `break` exits the nearest loop. `continue` skips to the next turn.

## Functions

```kindly
to discount(price, percent)
  return price * (1 - percent / 100)
end
say discount(80, 25)
```

Define functions outside other blocks. `give back` means return. A function without a return gives nothing. Functions may read global names. Assignments inside functions are local. Functions can call each other, including recursively. A program may call a function before its definition. All calls use parentheses.

There is a limit of 200 nested calls. The terminal allows ten million statement and loop steps per run. Studio allows 300,000. These limits catch many accidental loops. Individual operations can still consume significant time or memory.
