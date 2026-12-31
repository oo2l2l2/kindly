# Input, output and files

## Ask a question

```kindly
ask "How many tickets?" into reply
set tickets to number(reply)
say "The cost is", tickets * 8
```

An answer is text. Convert it with `number` before calculating. For a script launched as `kindly run main.kindly -- red blue`, `arguments()` returns ["red","blue"].

## Store some text

```kindly
if not exists("kindly-notes.txt")
  write "Notes\n" to "kindly-notes.txt"
end
append "Buy tea\n" to "kindly-notes.txt"
say read("kindly-notes.txt")
```

In the CLI these operations use UTF-8 files in the folder where you started Kindly. Use relative paths in existing folders. Absolute paths, parent traversal and symbolic links are rejected. `write` replaces a file. `append` adds to the end. Neither adds a newline automatically. Only run code you trust. Use a separate folder for experiments. Kindly is not a security sandbox.

In Studio, program files live in memory for the current tab. Closing or reloading clears them. `.files` lists their names. The Open and Save buttons work with script source on your computer.

## Sort a CSV file

Create scores.csv containing a header line `name,points` followed by lines such as `Mia,21` and `Jo,9`. Put it in the working folder and run this script there.

```kindly
set rows to parse_csv(read("scores.csv"))
map rows to put(it, "points", number(it.points))
sort rows by points descending then by name
say csv(rows)
```

To save the table, use `write csv(rows) to "ranked.csv"`. CSV requires distinct, nonempty column headings and equally wide rows. Quotes, commas and newlines inside cells are supported. For nested data use `json(rows)` and `parse_json`. Opening untrusted CSV data in spreadsheet software can evaluate formulas. Treat such data with care.
