import {
  Activity,
  Boxes,
  Braces,
  Timer,
  AppWindow,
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
  isolated?: boolean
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
        'Which calculation finishes first? Reverse the inputs and compare the bars with the order in the console.',
        'api/thread/',
      ),
      example(
        'typed',
        'Typed order filter',
        Code,
        'How many order IDs contain `777`? Try a different search in `main.ts` or change the filter in `orders.js`.',
        'guide/captures/',
        { extra: 'orders.js' },
      ),
      example(
        'captures',
        'Capturing values',
        Braces,
        'Where does `taxRate` go? Change it, run the example and look for the rate in `host.js` and `worker.js`.',
        'guide/captures/',
      ),
      example(
        'diagnostics',
        'Compiler diagnostics',
        TriangleAlert,
        'Replace `const limit` with `let limit`. Can you fix the error by passing the limit into the function?',
        'guide/captures/',
      ),
      example(
        'errors',
        'Error handling',
        TriangleAlert,
        'The middle row has no name. See how the worker reports the error and still reads the last row.',
        'api/thread/',
      ),
      example(
        'capabilities',
        'Runtime capabilities',
        Cpu,
        'Can both sides use shared memory? Compare what `capabilities()` reports inside and outside the task.',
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
        'Start with one task at a time, then try three. Which bars overlap? The results still follow the input order.',
        'api/parallel/',
        { controls: [['concurrency', 1, 3]] },
      ),
      example(
        'pool',
        'Worker pools',
        Boxes,
        'Four searches share a pool. Run with one worker, then four, and see how much time each search spends waiting.',
        'api/pool/',
        { controls: [['size', 1, 4]] },
      ),
      example(
        'pipeline',
        'Pipelining and batches',
        Layers3,
        'Calls 2 and 3 overlap on the timeline but run in order. Call 4 batches both inputs. Turn off `pipeline` to compare.',
        'api/pool/',
      ),
      example(
        'backpressure',
        'Queue overflow',
        Boxes,
        'Two workers are busy and two jobs can wait. How much queue space do you need to fit all six?',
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
        'The pool pauses for 250 ms. Set the idle limit above that and see whether the next call reuses a worker.',
        'api/shutdown/',
        { controls: [['idleMs', 0, 500, 50]] },
      ),
      example(
        'cancellation',
        'Cancellation',
        CircleSlash,
        'You typed a longer query. Try cancelling the first search a little later and see which results come back.',
        'guide/cancellation/',
        { controls: [['abortMs', 20, 800, 20]] },
      ),
      example(
        'deadlines',
        'Task deadlines',
        Timer,
        'A 10 ms job can miss a 100 ms deadline while it waits in line. Try giving it a second worker.',
        'api/pool/',
        { controls: [['size', 1, 2]] },
      ),
      example(
        'coordination',
        'Channel and barrier',
        Workflow,
        'Two consumers share one queue. Set the capacity to zero to make the sender wait for a reader.',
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
        'Send the same bytes twice. Why does `byteLength` drop to zero only after the transfer?',
        'guide/data/',
        { controls: [['megabytes', 1, 8]] },
      ),
      example(
        'actors',
        'Stateful actors',
        Activity,
        'Three people add items to one cart at once. Add another order and see how the cart total changes.',
        'api/actor/',
        { experimental: true },
      ),
      example(
        'mailbox',
        'Actor mailbox',
        Activity,
        'The actor can hold 64 calls. Try 65 and see when the counter starts accepting calls again.',
        'api/actor/',
        { experimental: true, controls: [['calls', 60, 68]] },
      ),
      example(
        'registered',
        'Registered workers',
        Code,
        'Why does the second sum fail? Compare its name with the key in `jobs.js` and make them match.',
        'getting-started/registered-workers/',
        { extra: 'jobs.js' },
      ),
      example(
        'recovery',
        'Worker recovery',
        Cpu,
        'The first task crashes its worker. Check the worker numbers to see who answers the next call.',
        'api/pool/',
      ),
      example(
        'memory',
        'Shared counters',
        Database,
        'Two tasks update the same counter. Run a few times to see how many updates a simple read and write can lose.',
        'architecture/memory-model/',
        { lab: true, isolated: true },
      ),
      example(
        'particles',
        'Fixed particle layout',
        Atom,
        'Each worker moves one color of dots. Change the speed or pause the animation to see the two groups.',
        'api/fixed/',
        { lab: true, isolated: true, experimental: true },
      ),
    ],
  },
  {
    title: 'Applications',
    examples: [
      example(
        'dom',
        'DOM access',
        AppWindow,
        'Edit the text and run the analyzer. A task reads the field through the read-only DOM bridge, then counts words in the worker.',
        'integrations/browser/',
        { lab: true, isolated: true, experimental: true },
      ),
      example(
        'performance',
        'UI responsiveness',
        Activity,
        'Watch the moving bar while three versions of the same search run. Which one interrupts the animation?',
        'guide/performance/',
        { lab: true },
      ),
      example(
        'react',
        'React order search',
        Atom,
        'Search a million orders as you type. Save a query, then start a second scan and watch its progress.',
        'api/react/',
        { lab: true, experimental: true },
      ),
      example(
        'image',
        'Image processing',
        Image,
        'Choose a photo or use the sunset. Adjust the exposure and watch the brightness histogram shift.',
        'guide/data/',
        { lab: true },
      ),
      example(
        'fractal',
        'Mandelbrot renderer',
        Layers3,
        'Each strip appears as soon as a worker finishes it. Try a higher resolution, then render with more workers.',
        'api/parallel/',
        { lab: true },
      ),
      example(
        'histogram',
        'Image histogram',
        ChartColumn,
        'Turn the amplitude down to zero. Where do all the pixels land when they have the same brightness?',
        'guide/data/',
        { controls: [['amplitude', 0, 125, 5]] },
      ),
      example(
        'csv',
        'CSV aggregation',
        ChartColumn,
        'Each batch contains 10,000 orders. Double the batch count and check the total quantity in the console.',
        'api/parallel/',
        { controls: [['chunks', 1, 8]] },
      ),
      example(
        'monte-carlo',
        'Monte Carlo',
        ChartColumn,
        'How close can you get to π? Each batch adds 100,000 points. Try more batches and compare the estimates.',
        'api/parallel/',
        { controls: [['batches', 1, 12]] },
      ),
    ],
  },
]
export const examples = groups.flatMap((group) => group.examples)
