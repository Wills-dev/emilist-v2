import type { QueryClient } from "@tanstack/react-query";
import { walletKeys } from "../queries/walletKeys";

export const invalidateBankAccounts = (client: QueryClient) => client.invalidateQueries({
  queryKey: walletKeys.all,
  predicate: (query) => ["bank-accounts", "bank-account", "overview"].includes(String(query.queryKey[1])),
});
