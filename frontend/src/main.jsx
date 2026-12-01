import React from 'react'
import {createRoot} from 'react-dom/client'
import App from './app/App'
import {AppProviders} from './app/AppProviders'
import {AuthProvider} from './features/auth'
import './styles/tokens.css'
import './styles/role-theme.css'
import './styles/base.css'
import './styles/components.css'
import './styles/layout.css'
import './styles/effects.css'

createRoot(document.getElementById('root')).render(
 <AuthProvider>
  <AppProviders>
   <App/>
  </AppProviders>
 </AuthProvider>
)
