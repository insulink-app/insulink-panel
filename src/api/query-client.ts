import { QueryClient } from "@tanstack/react-query";

/**
 * The one query client of the panel. Module scope, not built during render: a
 * client built there is a new client on every re-render, which throws away the
 * cache and restarts every poll timer. Outside React it is reached by
 * `endSession` (`@/store/user-store`), which empties it with the session.
 */
export const queryClient = new QueryClient();
