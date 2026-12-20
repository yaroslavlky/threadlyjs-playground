declare module 'virtual:threadly' {
  const runtime: { runner: string; core: string; types: Record<string, string> }
  export default runtime
}
