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
  type LucideIcon,
} from 'lucide-react'

const sources = import.meta.glob<string>('./code/*.js', {
  eager: true,
  query: '?raw',
  import: 'default',
})

function example(id: string, title: string, icon: LucideIcon, description: string, docs: string) {
  const code = sources['./code/' + id + '.js']
  if (!code) throw new Error('Missing source for ' + id)
  return {
    id,
    title,
    icon,
    description,
    code,
    docs: 'https://yaroslavlky.github.io/threadlyjs/' + docs,
  }
}

export type Example = ReturnType<typeof example>

export const groups = [
  {
    title: 'Basics',
    examples: [
      example(
        'first-worker',
        'Your first worker',
        Zap,
        'Calculate Fibonacci numbers in parallel with thread() and Promise.all().',
        'api/thread/',
      ),
      example(
        'captures',
        'Capturing values',
        Braces,
        'Capture a tax rate and see how it reaches the generated worker.',
        'guide/captures/',
      ),
      example(
        'errors',
        'Error handling',
        TriangleAlert,
        'Catch an exception on the caller and reuse the worker for the next row.',
        'api/thread/',
      ),
    ],
  },
  {
    title: 'Intermediate',
    examples: [
      example(
        'parallel',
        'Parallel mapping',
        Layers3,
        'Limit concurrency while preserving the original order of the results.',
        'api/parallel/',
      ),
      example(
        'pool',
        'Worker pools',
        Boxes,
        'Queue four searches on two workers. Change the pool size and compare the stats.',
        'api/pool/',
      ),
      example(
        'transfer',
        'Buffer transfer',
        ArrowRightLeft,
        'Compare copying a 1 MiB buffer with transferring ownership to a worker.',
        'guide/data/',
      ),
      example(
        'cancellation',
        'Cancellation',
        CircleSlash,
        'Abort an outdated search and let the next query complete.',
        'guide/cancellation/',
      ),
    ],
  },
  {
    title: 'Advanced',
    examples: [
      example(
        'deadlines',
        'Task deadlines',
        Timer,
        'See a short task time out while waiting for a busy worker.',
        'api/pool/',
      ),
      example(
        'actors',
        'Stateful actors',
        Activity,
        'Keep a shopping cart in a dedicated worker with the experimental actor API.',
        'api/actor/',
      ),
      example(
        'histogram',
        'Image histogram',
        ChartColumn,
        'Transfer six grayscale tiles to a pool and merge their brightness histograms.',
        'guide/data/',
      ),
    ],
  },
]
export const examples = groups.flatMap((group) => group.examples)
