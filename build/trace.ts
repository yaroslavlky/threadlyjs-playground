import { readFile } from 'node:fs/promises'
import type { Plugin } from 'esbuild'

// Only the private sandbox bundle gets probes. Fail at build time on scheduler drift.
// Never send user arguments, return values or source text to the inspector.
export const schedulerTrace: Plugin = {
  name: 'threadly-scheduler-trace',
  setup(build) {
    let found = false
    build.onLoad(
      { filter: /@threadlyjs[/\\]scheduler[/\\]dist[/\\]index\.mjs$/ },
      async ({ path }) => {
        found = true
        let code = await readFile(path, 'utf8')
        function insert(anchor: string, probe: string) {
          if (code.split(anchor).length !== 2) throw Error('Review Threadly trace probe: ' + anchor)
          code = code.replace(anchor, () => probe)
        }
        const full = 'throw new ThreadlyError("QUEUE_FULL", "Worker queue is full");'
        insert(full, '{ globalThis.__observe?.("full"); ' + full + ' }')
        insert(
          'this.queue.push(job);',
          'globalThis.__observe?.("enqueue", job.input, job.transfer); this.queue.push(job);',
        )
        insert(
          'slot.jobs.push(job);',
          'slot.jobs.push(job); globalThis.__observe?.("assign", job.input);',
        )
        insert(
          'job.cancelled = true;',
          'if (!job.cancelled) globalThis.__observe?.(reason?.name === "TimeoutError" ? "timeout" : "cancel", job.input); job.cancelled = true;',
        )
        return { contents: code }
      },
    )
    build.onEnd(() => {
      if (!found) throw Error('Threadly scheduler missing from sandbox')
    })
  },
}
