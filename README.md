<div align="center">

<img src="docs/assets/kindly.svg" alt="Kindly" width="820">

**A plain-English programming language for sorting data and making small tools.**

[Download Studio](https://github.com/oo2l2l2/kindly/releases/download/v0.1.0/Kindly.html) · [Setup](docs/setup.md) · [User manual](docs/guide/README.md) · [Cookbook](examples/README.md) · [Standard library](docs/guide/std.md)

</div>

```kindly
set players to [
  {name: "Kai", score: 82},
  {name: "Nora", score: 96},
  {name: "Ada", score: 96}
]

sort players by score descending then by name
for each player in players
  say player.name, player.score
end
```

```text
Ada 96
Nora 96
Kai 82
```

Change a score. Run it again. You’ve just made a leaderboard.

## Start in a browser

Download [Kindly.html](https://github.com/oo2l2l2/kindly/releases/download/v0.1.0/Kindly.html) and open it in a modern browser. Everything runs offline. Choose one of **34 recipes**, edit the code and press **Run**. Try `say players[1].name` in the terminal. **Save** downloads your own `.kindly` file.

If you have the source folder, double-click `Kindly.html` there. The browser editor and command line use the same interpreter.

## Get the terminal

For a double-click launcher, extract the [source ZIP](https://github.com/oo2l2l2/kindly/archive/refs/tags/v0.1.0.zip). Open **Kindly Terminal.command** on macOS or **Kindly Terminal.cmd** on Windows. Use the installer below to make the command available from any folder.

Install [Node.js](https://nodejs.org/) 18 or later. Kindly has no package dependencies. On macOS or Linux, download and inspect the [installer](install.sh), then run it.

```sh
curl -fsSL https://raw.githubusercontent.com/oo2l2l2/kindly/v0.1.0/install.sh -o install-kindly.sh
sh install-kindly.sh
export PATH="$HOME/.kindly/bin:$PATH"

kindly new hello
cd hello
kindly test
kindly run
```

For Windows, local installation and troubleshooting see [Setup](docs/setup.md). You can also run `node bin/kindly.js` from the source folder without installing.

## Try the terminal

Type `kindly` to start. Type these instructions one at a time.

```kindly
set prices to [15, 2, 30, 7]
keep prices where it is less than 20
sort prices
say prices
```

You’ll see `[2,7,15]`. Type `.save prices.kindly` and `.exit`. Now run `kindly prices.kindly` from your usual shell.

| Command | What it does |
| --- | --- |
| `kindly` | Start a terminal that remembers variables and functions |
| `kindly guide sorting` | Learn stable sorts, tie breakers and grouping |
| `kindly guide std` | Browse all 66 built-in functions |
| `kindly guide median` | See one function and an example |
| `kindly examples` | List the cookbook |
| `kindly example leaderboard` | Run a recipe |
| `kindly check file.kindly` | Check syntax, function names and argument counts |
| `kindly test file.kindly` | Run the file’s tests in fresh variable scopes |
| `kindly run file.kindly` | Run a saved program |
| `kindly build file.kindly` | Bundle a program and interpreter into one runnable Node.js file |

## What would you like to make?

- [Sort a CSV table](examples/csv_sort.kindly), [group teams](examples/teams.kindly) or [order filenames naturally](examples/filenames.kindly).
- [Check stock](examples/inventory.kindly), [calculate a receipt](examples/receipt.kindly) or [summarize a budget](examples/budget.kindly).
- [Count words](examples/word_count.kindly), [draw a chart](examples/chart.kindly) or [build a quiz](examples/quiz.kindly).

## About this release

Kindly 0.1.0 is an early, dynamically typed interpreter with a defined English grammar. Use the [manual](docs/guide/language.md) for the exact phrases. It runs small scripts, data transformations and interactive programs. The command line uses Node.js. Its build command bundles source with the interpreter. It does not compile native machine code.

Run trusted scripts in a practice folder. CLI scripts can read and overwrite regular files there. Studio uses temporary storage inside its tab. See [files and input](docs/guide/files.md).

## Developing Kindly

```sh
node --test tests/*.test.js
node tools/benchmark.js
node tools/generate.js
```

The [parser](src/parser.js) builds a syntax tree. The [runtime](src/runtime.js) evaluates it with [library functions](src/library.js). The [CLI](bin/kindly.js) and [Studio](studio/) supply input and output. Run the generator after changing the interpreter, guides, Studio or examples. It rebuilds the offline HTML, function reference and recipe index.
