import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'

import { Shell } from '@/components/layout/Shell'
import { LangProvider } from '@/i18n/lang'
import { MarketingPage } from '@/pages/MarketingPage'
import { OrdersPage } from '@/pages/OrdersPage'
import { OverviewPage } from '@/pages/OverviewPage'
import { PolicyPage } from '@/pages/PolicyPage'
import { ThemeProvider } from '@/theme/ThemeProvider'

export function App() {
  return (
    <ThemeProvider>
      <LangProvider>
        <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route element={<Shell />}>
              <Route index element={<OverviewPage />} />
              <Route path="orders" element={<OrdersPage />} />
              <Route path="policy" element={<PolicyPage />} />
              <Route path="marketing" element={<MarketingPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </HashRouter>
      </LangProvider>
    </ThemeProvider>
  )
}
