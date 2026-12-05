import { useMemo } from "react";
import {
  apiRequest,
  apiGet,
  apiPost,
  apiPut,
  apiPatch,
  apiDelete,
} from "@/lib/api";

/**
 * Common hook returning a stable API client (fetch-based, no axios).
 *
 * const api = useApi();
 * const res = await api.post(`${USER_API_END_POINT}/login`, { email, password });
 * if (res.data.success) ...
 */
export function useApi() {
  return useMemo(
    () => ({
      request: apiRequest,
      get: apiGet,
      post: apiPost,
      put: apiPut,
      patch: apiPatch,
      delete: apiDelete,
      del: apiDelete,
    }),
    []
  );
}

export default useApi;
