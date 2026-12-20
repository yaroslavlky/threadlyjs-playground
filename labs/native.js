import { summarize } from './orders.js'

onmessage = (event) => postMessage(summarize(event.data))
