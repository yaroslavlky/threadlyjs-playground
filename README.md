# Threadly Playground

[Open the playground](https://yaroslavlky.github.io/threadlyjs-playground/) · [Threadly documentation](https://yaroslavlky.github.io/threadlyjs/)

Edit `main.js` in Monaco and run it with **Ctrl+Enter** or **⌘+Enter**. Open `worker.js` to see the module extracted by the Threadly compiler on the last run. Compare the dispatch count, worker timings and console output as you change the input.

## Experiments

| Example                                                                                 | Try this                                                                        |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| [Your first worker](https://yaroslavlky.github.io/threadlyjs-playground/#/first-worker) | Reverse the inputs. Compare the completion times with the order of the results. |
| [Capturing values](https://yaroslavlky.github.io/threadlyjs-playground/#/captures)      | Change the tax rate and inspect the capture in the generated module.            |
| [Error handling](https://yaroslavlky.github.io/threadlyjs-playground/#/errors)          | Pass malformed JSON and check that the next row still succeeds.                 |
| [Parallel mapping](https://yaroslavlky.github.io/threadlyjs-playground/#/parallel)      | Lower concurrency to one and watch the worker count.                            |
| [Worker pools](https://yaroslavlky.github.io/threadlyjs-playground/#/pool)              | Increase the pool size from two to four and compare the queue depth.            |
| [Buffer transfer](https://yaroslavlky.github.io/threadlyjs-playground/#/transfer)       | Remove the transfer list. Check the original buffer's byte length.              |
| [Cancellation](https://yaroslavlky.github.io/threadlyjs-playground/#/cancellation)      | Delay the abort until the first search has finished.                            |
| [Task deadlines](https://yaroslavlky.github.io/threadlyjs-playground/#/deadlines)       | Add a second worker to start the short task immediately.                        |
| [Stateful actors](https://yaroslavlky.github.io/threadlyjs-playground/#/actors)         | Add another cart item and check the running count. Actors are experimental.     |
| [Image histogram](https://yaroslavlky.github.io/threadlyjs-playground/#/histogram)      | Lower the wave amplitude to move pixels toward the central bins.                |

Drafts stay in local storage per example. Reset restores and runs the original. **Share** copies a URL containing your edits in the fragment. Anyone with that link can read the code. Review shared code before running it. Only unedited built-in examples start automatically.

## Run locally

Use Node.js 24 and npm. The tests use a locally installed Google Chrome.

```sh
npm ci
npm run dev
```

Open the URL Vite prints, including `/threadlyjs-playground/`. React Router uses hash routes so individual examples work on GitHub Pages without server rewrites.

```sh
npm run build
npm test
```

Playwright runs the production build. Pushing to `main` runs the same build and tests before deploying `dist/` to GitHub Pages.

## How a run works

The app uses React, React Router, Tailwind and daisyUI. The Feature-Sliced Design layers are under `src/`. The app sets up routing and the theme. The playground page connects the sidebar and activity widgets with the editor and execution features. The example entity owns source files and metadata. Shared UI contains the clipboard control.

1. Vite bundles matching versions of the npm compiler and browser runtime, plus their editor declarations. The compiler adapter supplies the registry digest and rejects filesystem access.
2. Each run creates a sandboxed iframe with an opaque origin. A dedicated worker compiles the program, links the bundled core and runs the caller. The editor stays responsive even if the caller loops forever.
3. Threadly starts nested Web Workers for the generated module. A small bootstrap holds messages while that module loads. The graph observes actual task dispatches and replies. The displayed worker count includes every task worker created during the run, including retired workers.
4. The sandbox closes when the top-level module resolves, fails, is stopped or reaches 15 seconds. Await all work you want to observe. Worker times sum dispatch-to-reply intervals. Run time covers evaluation of the caller, including worker startup, and excludes compilation. Overlapping calls can add up to more than the run time.

The editor accepts one JavaScript module with static imports from `@threadlyjs/core`. No project filesystem, network packages or DOM are available in the runner. The examples avoid shared memory because this Pages deployment lacks cross-origin isolation. Use a local project for multi-file builds or shared memory experiments.
