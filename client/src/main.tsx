import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, Navigate, RouterProvider } from "react-router";
import { App } from "./App.tsx";
import { DashboardPage } from "./pages/DashboardPage.tsx";
import { SettingsPage } from "./pages/SettingsPage.tsx";
import "./styles.css";

// Every page of the dashboard, in one place. App is the layout around them all: it loads the
// job hunt, shows onboarding until it's done, then draws the page whose path matches the URL
// where its <Outlet /> is.
const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      // `index: true` is the page at the parent's own path, "/".
      { index: true, element: <DashboardPage /> },
      { path: "settings", element: <SettingsPage /> },
      // Any other URL goes to the dashboard. `replace` swaps the URL instead of adding a Back step.
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
