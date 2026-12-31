# Installing Kindly

## Choose a starting point

For an offline editor with a cookbook, download [Kindly.html](https://github.com/oo2l2l2/kindly/releases/download/v0.1.0/Kindly.html). Open it from your Downloads folder, edit a recipe and click Run. No server or account is needed. Save downloads a .kindly script. Keep the HTML file to use again.

For scripts in your system terminal, install [Node.js](https://nodejs.org/) 18 or newer. Use a maintained release. Check it with `node --version`. No npm install is required.

## Double-click terminal

In the extracted source folder, open **Kindly Terminal.command** on macOS or **Kindly Terminal.cmd** on Windows. The terminal starts in that folder. Keep the launcher beside the bin and src folders. On a Mac, the launcher checks your system Node installation first and can also use the Node runtime bundled with the ChatGPT desktop app if present. The command-line installer needs Node on PATH.

## macOS and Linux

Use a new folder. Read [the script](../install.sh) before running it.

```sh
curl -fsSL https://raw.githubusercontent.com/oo2l2l2/kindly/v0.1.0/install.sh -o install-kindly.sh
sh install-kindly.sh
export PATH="$HOME/.kindly/bin:$PATH"
kindly --version
```

The installer downloads the versioned archive from GitHub Releases, compares its SHA-256 digest with the release checksum file, checks the version and runs two tests. It installs to `~/.kindly/versions/0.1.0` and creates a command in `~/.kindly/bin`. It leaves your shell settings alone. To keep the command across sessions, add the export line to `~/.zshrc` or `~/.bashrc`. To use another location, set `KINDLY_HOME` to an absolute path before installing and adjust PATH accordingly.

If you already extracted [the source ZIP](https://github.com/oo2l2l2/kindly/archive/refs/tags/v0.1.0.zip), open a terminal in the extracted folder and run `sh install.sh --local .`. Use the same PATH line.

## Windows

Download [the source ZIP](https://github.com/oo2l2l2/kindly/archive/refs/tags/v0.1.0.zip) and extract it. Open PowerShell in the folder containing package.json.

```powershell
node .\bin\kindly.js --version
.\install.ps1
$env:Path = "$HOME\.kindly\bin;$env:Path"
kindly --version
```

For future sessions, add `%USERPROFILE%\.kindly\bin` to your user Path through Environment Variables. If PowerShell blocks local scripts, keep your settings and use `node .\bin\kindly.js` directly, followed by any of the commands below.

## Make your first project

```sh
kindly new hello
cd hello
kindly check
kindly test
kindly run
```

Look for `Top three [90,90,70]`. Open `main.kindly` in a plain text editor, change a score and run it again. Use `kindly` alone to open the interactive terminal. Type `.help` for commands and `.exit` to leave.

## Run a file directly

`kindly hello.kindly` works on every supported system. On macOS or Linux, you can put `#!/usr/bin/env kindly` on the first line of a file and run `chmod +x hello.kindly` once. Launch it with `./hello.kindly`. The CLI recognizes the first line as a comment.

## Troubleshooting and removal

If your shell cannot find the command, open a new terminal and check `node --version` and your Path. On macOS or Linux, try `"$HOME/.kindly/bin/kindly" --version`. If setup finds an existing, different copy in the destination it stops to protect it. Use a fresh KINDLY_HOME or move the old installation yourself.

To remove Kindly, remove the Path entry you added and move the Kindly installation directory to the trash after checking for personal files. Projects you made elsewhere remain in place. To remove Studio, discard the HTML file. Keep your saved .kindly programs.
