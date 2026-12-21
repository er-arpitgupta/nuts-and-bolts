import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@nb/platform/api/query-client";
import { catalogQueryOptions } from "@/entities/product";
import { bootstrap } from "./bootstrap";
import { createRouter } from "./router/routes";
import "./styles/app.css";

// Start downloading the catalogue while the local data and language load.
void queryClient.prefetchQuery(catalogQueryOptions);

await bootstrap();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={createRouter()} />
    </QueryClientProvider>
  </StrictMode>
);
