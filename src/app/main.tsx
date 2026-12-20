import { createRoot } from 'react-dom/client'
import { HashRouter, Route, Routes } from 'react-router'
import { Playground } from '../pages/playground'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <HashRouter>
    <Routes>
      <Route path="/:id?" element={<Playground />} />
      <Route path="*" element={<Playground />} />
    </Routes>
  </HashRouter>,
)
