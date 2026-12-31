# The Kindly terminal

Run `kindly` at a system prompt. Type `say "Hi"` or enter an expression like `2 plus 3`. The terminal remembers your variables and functions. When you start a block the prompt changes to three dots until you type `end`. Keep each bracketed expression on one line in the terminal. Use the file editor for long lists and records.

## Terminal commands

`.help` shows a quick reminder.

`.vars` shows variables and their values. `.reset` forgets them and clears session history.

`.guide sorting` opens the sorting chapter. `.guide std` shows the library. `.guide median` shows one example.

`.examples` lists programs. `.example leaderboard` prints one.

`.save ideas.kindly` writes successful entries to a new script. Use `say` to print results you want to see in a saved file. Bare expressions echo only in the terminal or eval.

`.load ideas.kindly` runs a script in your current session.

`.cancel` abandons an unfinished block. `.exit` leaves Kindly.

## Studio

Run starts a fresh session for the editor. The terminal underneath the output accepts single instructions using the variables from that run. Use the up and down arrows for previous entries. Type `.help` for Studio commands. Put loops and other blocks in the editor.

## If you get stuck

“Unknown function” means the name is misspelled or you need a `to` block. “I don’t know” often means a word needs quotes. For a missing field, check capitals with `keys`. For positions outside a list, check `count` first. A step limit often means a while condition never became false.
