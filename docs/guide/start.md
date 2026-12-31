# Your first program

In Kindly Studio, choose New file. In a terminal, type `kindly` and press Enter. Type these three lines, pressing Enter after each one. In Studio, click Run once at the end.

```kindly
set scores to [14, 3, 27, 9]
sort scores highest first
say scores
```

You should see `[27,14,9,3]`. Change 3 to 30 and run the lines again. Notice how the largest number moves to the front.

## What happened?

`set` gives a value a name. A list uses square brackets and commas. `sort` puts that list in order. `say` prints a result. Text needs quotes, numbers do not.

```kindly
set names to ["Ari", "Jo", "Mia"]
for each name in names
  say "Hello,", name
end
```

Indent the lines you want to repeat so they are easy to see. The word `end` tells Kindly where to stop repeating.

## Save a file

In Studio, Save downloads the code as a .kindly file. Open loads it back. In the command-line terminal, `.save hello.kindly` saves your successful commands to a new file. Type `.exit` to leave. Run the saved file from your usual system shell with `kindly hello.kindly`.

## Try an experiment

In the cookbook, open Rank players. Change Kai’s score to 100. Run it. Who is first now? Try `say players[1].name` in the terminal after running the program.

Kindly understands a set of English instructions. Spelling matters. `sort names` works. A free-form request such as “please tidy my contacts” needs to be broken into instructions. For more examples, use `kindly examples` or the Studio cookbook.
