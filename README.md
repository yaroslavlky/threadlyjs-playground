# Threadly Playground

[Open the playground](https://yaroslavlky.github.io/threadlyjs-playground/) · [Threadly docs](https://yaroslavlky.github.io/threadlyjs/) · [Russian docs](https://yaroslavlky.github.io/threadlyjs/ru/)

Open **Your first worker** and press **Reverse inputs**, then **Run code** (Ctrl+Enter or ⌘+Enter). Which task finished first? Compare the right edge of each bar with the order in the console. Select a bar for its timings.

- Drag the divider to resize the editor, or focus it and use the arrow keys. Double-click or press **Enter** to reset it. **Toggle examples** hides the sidebar.
- Switch between **Code** for editable examples and **Demos** for visual previews. Press **/** to search by title, file name or code. Combine terms to narrow the results, press **Enter** to open the first match or **Escape** to clear the query.
- **Format** (Shift+Alt+F) runs Prettier on the active source file. Undo in one step with Ctrl+Z or ⌘+Z. **Wrap lines** changes only the view.
- Sliders edit constants in the source. Run again to see what changed.

## Editable experiments

| Topic                                                                                                                                                             | What to try                                                                                                                  |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| [First worker](https://yaroslavlky.github.io/threadlyjs-playground/#/first-worker)                                                                                | Reverse the inputs. Compare completion order with the returned array.                                                        |
| [Typed order filter](https://yaroslavlky.github.io/threadlyjs-playground/#/typed)                                                                                 | Change the helper in orders.js and inspect both compiler outputs.                                                            |
| [Captures](https://yaroslavlky.github.io/threadlyjs-playground/#/captures) · [Diagnostics](https://yaroslavlky.github.io/threadlyjs-playground/#/diagnostics)     | Try a mutable capture and repair it by passing an argument.                                                                  |
| [Capabilities](https://yaroslavlky.github.io/threadlyjs-playground/#/capabilities)                                                                                | Compare the sandbox caller and its worker.                                                                                   |
| [Task errors](https://yaroslavlky.github.io/threadlyjs-playground/#/errors) · [Worker failure](https://yaroslavlky.github.io/threadlyjs-playground/#/recovery)    | Compare a rejected call with a transport failure and replacement.                                                            |
| [Parallel](https://yaroslavlky.github.io/threadlyjs-playground/#/parallel) · [Pool](https://yaroslavlky.github.io/threadlyjs-playground/#/pool)                   | Compare bounded submission and pool capacity.                                                                                |
| [Queue overflow](https://yaroslavlky.github.io/threadlyjs-playground/#/backpressure)                                                                              | Submit six buffers to two slots and two waiting places. Two rejections retain their buffers.                                 |
| [Pipelining and batches](https://yaroslavlky.github.io/threadlyjs-playground/#/pipeline)                                                                          | Compare two calls sent to one worker with a single batch. Turn pipelining off to see the second call wait in the host queue. |
| [Lifecycle](https://yaroslavlky.github.io/threadlyjs-playground/#/lifecycle)                                                                                      | Raise idleMs above 250. Compare close, drain and default pool restart.                                                       |
| [Cancellation](https://yaroslavlky.github.io/threadlyjs-playground/#/cancellation) · [Deadlines](https://yaroslavlky.github.io/threadlyjs-playground/#/deadlines) | Compare a cancellation request with an expired queued call. Startup counts toward the deadline.                              |
| [Channel and barrier](https://yaroslavlky.github.io/threadlyjs-playground/#/coordination)                                                                         | Try a zero-capacity channel. Both coordination handles stay in the caller.                                                   |
| [Transfer](https://yaroslavlky.github.io/threadlyjs-playground/#/transfer) · [Histogram](https://yaroslavlky.github.io/threadlyjs-playground/#/histogram)         | Observe detached inputs, then aggregate six brightness histograms.                                                           |
| [Actors](https://yaroslavlky.github.io/threadlyjs-playground/#/actors) · [Mailbox](https://yaroslavlky.github.io/threadlyjs-playground/#/mailbox)                 | Cross the 64-call boundary and observe ordered state updates.                                                                |
| [Registered workers](https://yaroslavlky.github.io/threadlyjs-playground/#/registered)                                                                            | Compare entry and register keys across two editable modules.                                                                 |
| [CSV batches](https://yaroslavlky.github.io/threadlyjs-playground/#/csv) · [Monte Carlo](https://yaroslavlky.github.io/threadlyjs-playground/#/monte-carlo)       | Change the number of independent inputs and inspect the aggregate.                                                           |

### Reading the trace

- Waiting starts after the input snapshot and ends at slot assignment. Setup lasts until dispatch, including worker readiness. A rejection before admission has no worker. Actor calls start at dispatch and include a constructor RPC. Actor mailbox waiting time is unavailable.
- Round trip measures dispatch to reply or loss. Worker measures elapsed time from receipt to sending the reply, including awaits, runtime overhead and any time behind an earlier pipelined request. Each row shows the total elapsed time from submission to reply. These intervals overlap. Neither measures CPU usage. A caller can cancel before the worker replies.
- Workers counts all observed task workers including retired ones. Calls sent counts dispatches. Run time covers caller evaluation including startup, excluding compilation. The trace is limited to the first 500 calls and 500 workers. Logs are bounded.
- The private esbuild bundle adds observation points to the pinned scheduler. The build checks each insertion point. Review build/trace.ts and rerun the browser tests when upgrading packages. Exported projects use the unmodified packages.

### Editing and sharing

Each run gets a new opaque-origin frame, a dedicated caller worker and real nested workers. The caller has no DOM, app storage or network access. The default limit is 30 seconds. Stop tears down the entire frame. Await all work before the caller exits.

The editor supports the supplied project files, static core imports, flat relative modules and literal worker URLs. Only the entry module goes through Threadly extraction. TypeScript is transpiled in the browser without a separate type-check gate. Cyclic imports and arbitrary npm dependencies are unsupported. Generated tabs show the most recent compilation before sandbox URL rewriting. Prettier formats these read-only copies for display when possible. Execution uses the original compiler output.

Drafts persist per example. Reset restores all files and runs the original. Shared links contain readable source in the fragment. Review before running or exporting. Edited drafts and code from links require an explicit run. Only the fixed set of files in the chosen example can be loaded. A shared link does not overwrite your draft.

## Browser labs

These use bundled source with the real Vite adapter. Only built-in modules run in the preview. The editor shows their read-only source. **Export Vite .zip** includes source, configuration and package versions. Review the project before running npm install and npm run dev locally.

- [UI responsiveness](https://yaroslavlky.github.io/threadlyjs-playground/#/performance) compares the same million-ID query on the DOM thread, a native worker and Threadly. All six calls must return 3,700. Cold and warm samples are illustrative. Frame gaps depend on refresh rate, visibility and system load. Use Open lab to measure in a standalone tab.
- [DOM access](https://yaroslavlky.github.io/threadlyjs-playground/#/dom) reads a text field from a worker and counts words. Only the trusted, bundled lab has access to the experimental read-only DOM bridge. Shared drafts run in the sandbox.
- [Image processing](https://yaroslavlky.github.io/threadlyjs-playground/#/image) transfers tiles, applies exposure and draws the histogram. Files stay local. [Mandelbrot](https://yaroslavlky.github.io/threadlyjs-playground/#/fractal) progressively draws completed tiles.
- [React](https://yaroslavlky.github.io/threadlyjs-playground/#/react) combines useThreadMemo, useThreadReducer, useThread, useSharedValue and useSharedState. The two state hooks use BroadcastChannel message mode.
- [Shared memory](https://yaroslavlky.github.io/threadlyjs-playground/#/memory) compares plain and atomic increments on fixed counters. Each run appends to a shared history and updates its totals in one transaction. Lost updates are possible, not guaranteed. [Particles](https://yaroslavlky.github.io/threadlyjs-playground/#/particles) updates disjoint ranges of a fixed array before drawing each frame.

Vite dev and preview set COOP and COEP. On ordinary Pages hosting open **Isolated lab** for DOM access, shared counters and particles. A service worker scoped to the labs directory adds headers on top-level navigation to those demos and reloads the document. It does not cache requests or change the editor sandbox. If service workers or shared memory are unavailable, export and run on localhost in a supported browser.

## Development

Use Node.js 24 and Google Chrome, or set CHROMIUM_PATH to a compatible executable.

```sh
npm ci
npm run dev
npm run build
npm test
```

Playwright exercises the production bundle, including a separate static server without isolation headers. Pull requests run build and tests. Only pushes to main and manual deployments run the Pages deployment.

For documentation links use the stable hash route, e.g. [queue overflow](https://yaroslavlky.github.io/threadlyjs-playground/#/backpressure) or [the same example with Russian documentation links](https://yaroslavlky.github.io/threadlyjs-playground/?lang=ru#/backpressure). The language option controls the documentation destination. The editor UI remains in English.
