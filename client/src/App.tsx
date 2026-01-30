import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Home from "@/pages/home";
import School from "@/pages/school";
import Admin from "@/pages/admin";
import Metrics from "@/pages/metrics";
import Portal from "@/pages/portal";
import BrandsDashboard from "@/pages/brands-dashboard";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home}/>
      <Route path="/escola/:slug" component={School}/>
      <Route path="/admin" component={Admin}/>
      <Route path="/admin/metrics" component={Metrics}/>
      <Route path="/portal" component={Portal}/>
      <Route path="/marcas" component={BrandsDashboard}/>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
