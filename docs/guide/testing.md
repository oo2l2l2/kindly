# Check, test and build

## Catch mistakes early

Use `kindly check main.kindly` to parse the whole file and verify block boundaries, function names and argument counts without running code. Variable values, missing fields, types and file access are checked when the relevant line runs. An error includes the filename, line, column and a pointer.

## Keep a working example

```kindly
to top_two(scores)
  sort scores descending
  return take(scores, 2)
end

test "numbers stay in numeric order"
  expect top_two([9, 20, 4]) is [20, 9]
end

test "short list"
  expect top_two([2]) is [2]
end

say top_two([4, 13, 5])
```

Run `kindly test main.kindly` or use Test in Studio. Only test blocks run. Each has fresh variables and access to the file’s function definitions. Put sample inputs inside the test. Disk files and other external effects are shared. A false expectation ends that test and the runner continues with the next one.

`kindly run` skips tests. `kindly test` exits with a failure code when a test fails or no tests are found.

## Share a script

`kindly build main.kindly -o results.cjs` packages your source and the interpreter together. Run `node results.cjs`. The recipient needs Node.js 18 or later. They can read the source. Include any data files separately. An existing output file is left alone.
