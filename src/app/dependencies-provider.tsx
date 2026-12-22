import { createContext, useContext, type PropsWithChildren } from "react";
import type { AppDependencies } from "./dependencies";

const AppDependenciesContext = createContext<AppDependencies | null>(null);

type AppDependenciesProviderProps = PropsWithChildren<{
  dependencies: AppDependencies;
}>;

export function AppDependenciesProvider({
  dependencies,
  children,
}: AppDependenciesProviderProps) {
  return (
    <AppDependenciesContext.Provider value={dependencies}>
      {children}
    </AppDependenciesContext.Provider>
  );
}

export function useAppDependencies(): AppDependencies {
  const dependencies = useContext(AppDependenciesContext);

  if (!dependencies) {
    throw new Error(
      "useAppDependencies must be used inside AppDependenciesProvider",
    );
  }

  return dependencies;
}
