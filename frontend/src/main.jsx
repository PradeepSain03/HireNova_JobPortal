import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { Toaster } from './components/ui/sonner.jsx'
import { Provider } from 'react-redux'
import store from './redux/store.js'
import { persistStore } from 'redux-persist'
import { PersistGate } from 'redux-persist/integration/react'
import { ThemeProvider } from 'next-themes'
import { addResponseInterceptor } from './lib/api'
import { setUser } from './redux/authSlice'
import { USER_API_END_POINT } from './utils/constant'

const persistor = persistStore(store);

let sessionCleanupPromise = null;

const clearExpiredSession = async (error) => {
  if (error?.status !== 401) return;

  // Clear persisted + in-memory account state immediately; concurrent 401s share cleanup.
  store.dispatch(setUser(null));

  if (!sessionCleanupPromise) {
    sessionCleanupPromise = fetch(`${USER_API_END_POINT}/logout`, { credentials: 'include' })
      .catch(() => { })   // Local logout still succeeds if server cleanup cannot be reached.
      .finally(() => { sessionCleanupPromise = null; });
  }

  await sessionCleanupPromise;
};

addResponseInterceptor(undefined, clearExpiredSession);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          enableColorScheme
          disableTransitionOnChange
          storageKey="hirenova-theme"
        >
          <App />
          <Toaster />
        </ThemeProvider>
      </PersistGate>
    </Provider>
  </React.StrictMode>,
)
