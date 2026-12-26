import { TooltipProvider } from "@/components/ui/tooltip";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Tools from "./pages/Tools";
import AgentHub from "./pages/AgentHub";
import Resources from "./pages/Resources";
import Skills from "./pages/Skills";
import Security from "./pages/Security";
import Social from "./pages/Social";
import Usage from "./pages/Usage";
import ToolPage from "./pages/ToolPage";
import NotFound from "./pages/NotFound";
import CommandPalette from "./components/CommandPalette";
import ErrorBoundary from "./components/ErrorBoundary";
import RouteFocus from "./components/RouteFocus";
import SiteFooter from "./components/SiteFooter";
import SiteHeader from "./components/SiteHeader";
import SkipLink from "./components/SkipLink";

const App = () => (
  <TooltipProvider>
    <BrowserRouter>
      <SkipLink />
      <CommandPalette />
      <RouteFocus />
      <div className="flex min-h-screen flex-col bg-background">
        <SiteHeader />
        <ErrorBoundary>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/agents" element={<AgentHub />} />
            <Route path="/tools" element={<Tools />} />
            <Route path="/resources" element={<Resources />} />
            <Route path="/skills" element={<Skills />} />
            <Route path="/security" element={<Security />} />
            <Route path="/social" element={<Social />} />
            <Route path="/usage" element={<Usage />} />
            <Route path="/tool/:toolId" element={<ToolPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </ErrorBoundary>
        <SiteFooter />
      </div>
    </BrowserRouter>
  </TooltipProvider>
);

export default App;
