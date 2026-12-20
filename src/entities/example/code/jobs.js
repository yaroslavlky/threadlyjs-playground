import { register } from '@threadlyjs/core'

register({
  'sum@1': (values) => values.reduce((sum, n) => sum + n, 0),
})
