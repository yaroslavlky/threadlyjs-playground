import {
  Activity,
  Boxes,
  Braces,
  Timer,
  CircleSlash,
  Layers3,
  ArrowRightLeft,
  TriangleAlert,
  ChartColumn,
  Zap,
  Cpu,
  Database,
  Image,
  Atom,
  Workflow,
  Code,
  type LucideIcon,
} from 'lucide-react'
const sources = import.meta.glob<string>(
  [
    './code/*.{js,ts}',
    '../../../labs/samples/*.{js,jsx}',
    '../../../labs/{native,orders}.js',
    '../../../labs/lab.css',
  ],
  { eager: true, query: '?raw', import: 'default' },
)
export const labStyle = sources['../../../labs/lab.css']!
type Control = [key: string, min: number, max: number, step?: number]
type Options = {
  lab?: boolean
  experimental?: boolean
  memory?: boolean
  extra?: string
  controls?: Control[]
}
function example(
  id: string,
  title: string,
  icon: LucideIcon,
  description: string,
  docs: string,
  options: Options = {},
) {
  const ext = id === 'typed' ? 'ts' : id === 'react' ? 'jsx' : 'js'
  const entry = options.lab ? 'samples/' + id + '.' + ext : 'main.' + ext
  const code = sources[(options.lab ? '../../../labs/samples/' : './code/') + id + '.' + ext]
  if (!code) throw Error('Missing source: ' + id)
  const files: Record<string, string> = { [entry]: code }
  if (options.extra) files[options.extra] = sources['./code/' + options.extra]!
  if (id === 'performance')
    for (const name of ['orders.js', 'native.js']) files[name] = sources['../../../labs/' + name]!
  return {
    id,
    title,
    icon,
    description,
    entry,
    files,
    docs: 'https://yaroslavlky.github.io/threadlyjs/' + docs,
    ...options,
  }
}
export type Example = ReturnType<typeof example>
export const groups = [
  {
    title: 'Getting started',
    examples: [
      example(
        'first-worker',
        'Your first worker',
        Zap,
        'Reverse the inputs. Compare RPC completion times with the order of Promise.all results.',
        'api/thread/',
      ),
      example(
        'typed',
        'Typed order filter',
        Code,
        'Edit orders.js or the query in main.ts. A million IDs contain 3,700 matches for 777.',
        'guide/captures/',
        { extra: 'orders.js' },
      ),
      example(
        'captures',
        'Capturing values',
        Braces,
        'Change the tax rate. Compare the captured value in host.js with its use in worker.js.',
        'guide/captures/',
      ),
      example(
        'diagnostics',
        'Compiler diagnostics',
        TriangleAlert,
        'Change const limit to let. Fix the capture error by passing limit as an argument.',
        'guide/captures/',
      ),
      example(
        'errors',
        'Error handling',
        TriangleAlert,
        'A missing name rejects one call. Check that the next row still succeeds.',
        'api/thread/',
      ),
      example(
        'capabilities',
        'Runtime capabilities',
        Cpu,
        'Compare capabilities() in the sandbox caller and its task worker.',
        'getting-started/requirements/',
      ),
    ],
  },
  {
    title: 'Scheduling',
    examples: [
      example(
        'parallel',
        'Parallel mapping',
        Layers3,
        'Vary concurrency and compare overlapping calls. Results stay in input order.',
        'api/parallel/',
        { controls: [['concurrency', 1, 3]] },
      ),
      example(
        'pool',
        'Worker pools',
        Boxes,
        'Queue four searches. Increase pool size and compare queue times.',
        'api/pool/',
        { controls: [['size', 1, 4]] },
      ),
      example(
        'backpressure',
        'Queue overflow',
        Boxes,
        'Submit more buffers than the pool accepts. Rejected calls keep their 4 KiB buffers.',
        'api/pool/',
        {
          controls: [
            ['size', 1, 4],
            ['maxQueue', 0, 8],
            ['jobs', 1, 16],
          ],
        },
      ),
      example(
        'lifecycle',
        'Reuse and shutdown',
        Timer,
        'Compare idleMs with the 250 ms pause. Observe retirement, drain and default pool restart.',
        'api/shutdown/',
        { controls: [['idleMs', 0, 500, 50]] },
      ),
      example(
        'cancellation',
        'Cancellation',
        CircleSlash,
        'Delay the abort to let the first search finish. Compare taskSignal with caller cancellation.',
        'guide/cancellation/',
        { controls: [['abortMs', 20, 800, 20]] },
      ),
      example(
        'deadlines',
        'Task deadlines',
        Timer,
        'A short call can time out before dispatch. Try a second worker.',
        'api/pool/',
        { controls: [['size', 1, 2]] },
      ),
      example(
        'coordination',
        'Channel and barrier',
        Workflow,
        'Change the FIFO capacity. Two local consumers synchronize after their worker tasks drain.',
        'api/synchronization/',
        { experimental: true, controls: [['capacity', 0, 4]] },
      ),
    ],
  },
  {
    title: 'Data and state',
    examples: [
      example(
        'transfer',
        'Buffer transfer',
        ArrowRightLeft,
        'Compare byteLength after cloning and transferring the same buffer.',
        'guide/data/',
        { controls: [['megabytes', 1, 8]] },
      ),
      example(
        'actors',
        'Stateful actors',
        Activity,
        'Add items concurrently. The cart handles calls in submission order.',
        'api/actor/',
        { experimental: true },
      ),
      example(
        'mailbox',
        'Actor mailbox',
        Activity,
        'Cross the 64-call boundary. A full mailbox rejects new calls until space opens.',
        'api/actor/',
        { experimental: true, controls: [['calls', 60, 68]] },
      ),
      example(
        'registered',
        'Registered workers',
        Code,
        'Compare entry() keys with register() in jobs.js. Only sum@1 exists.',
        'getting-started/registered-workers/',
        { extra: 'jobs.js' },
      ),
      example(
        'recovery',
        'Worker recovery',
        Cpu,
        'An uncaught worker exception fails its call. The next call gets a replacement worker.',
        'api/pool/',
      ),
      example(
        'memory',
        'Shared counters',
        Database,
        'Compare concurrent increments, atomic updates, watch notifications and mutex-protected JSON snapshots.',
        'architecture/memory-model/',
        { lab: true, memory: true },
      ),
      example(
        'particles',
        'Fixed particle layout',
        Atom,
        'Two tasks write separate ranges of a fixed() array. Adjust the orbital speed.',
        'api/fixed/',
        { lab: true, memory: true, experimental: true },
      ),
    ],
  },
  {
    title: 'Applications',
    examples: [
      example(
        'performance',
        'UI responsiveness',
        Activity,
        'Compare cold and warm runs with identical order counts. Frame gaps depend on your device.',
        'guide/performance/',
        { lab: true },
      ),
      example(
        'react',
        'React order search',
        Atom,
        'Filter orders, save queries and run an independent scan. All five hooks use real workers or message updates.',
        'api/react/',
        { lab: true, experimental: true },
      ),
      example(
        'image',
        'Image processing',
        Image,
        'Choose a local image or use the gradient. Change exposure to recalculate the histogram in six tiles.',
        'guide/data/',
        { lab: true },
      ),
      example(
        'fractal',
        'Mandelbrot renderer',
        Layers3,
        'Change resolution, iterations and pool size. Tiles appear as their calls finish.',
        'api/parallel/',
        { lab: true },
      ),
      example(
        'histogram',
        'Image histogram',
        ChartColumn,
        'Reduce the wave amplitude and watch brightness move to the middle bins.',
        'guide/data/',
        { controls: [['amplitude', 0, 125, 5]] },
      ),
      example(
        'csv',
        'CSV aggregation',
        ChartColumn,
        'Change the number of row batches. Each contributes 30,000 units.',
        'api/parallel/',
        { controls: [['chunks', 1, 8]] },
      ),
      example(
        'monte-carlo',
        'Monte Carlo',
        ChartColumn,
        'Estimate π from independent seeded samples. Compare estimates across batch counts.',
        'api/parallel/',
        { controls: [['batches', 1, 12]] },
      ),
    ],
  },
]
export const examples = groups.flatMap((group) => group.examples)
