import { createContext, useContext } from 'react';

/**
 * Shared employer onboarding state (see EmployerWorkspaceProvider).
 * Kept in a non-component module so fast-refresh lint stays happy.
 */
export const EmployerWorkspaceContext = createContext({
    loading: false,
    checked: false,
    company: null,
    hasCompany: false,
    refresh: async () => null,
});

export const useEmployerWorkspace = () => useContext(EmployerWorkspaceContext);

export default EmployerWorkspaceContext;
