import { useCallback, useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { useSelector } from 'react-redux';
import useApi from '@/hooks/useApi';
import { COMPANY_API_END_POINT } from '@/utils/constant';
import { EmployerWorkspaceContext } from '@/context/EmployerWorkspaceContext';

/**
 * Tracks whether the signed-in recruiter has finished the 2-step employer
 * onboarding (i.e. owns at least one company). Shared by the employer navbar,
 * the protected route guard and the onboarding page so they never disagree.
 */
export const EmployerWorkspaceProvider = ({ children }) => {
    const { user } = useSelector((store) => store.auth);
    const api = useApi();
    const isRecruiter = user?.role === 'recruiter';

    const [state, setState] = useState({ loading: false, checked: false, company: null });

    const refresh = useCallback(async () => {
        if (!isRecruiter) {
            setState({ loading: false, checked: true, company: null });
            return null;
        }

        setState((prev) => ({ ...prev, loading: !prev.checked }));
        try {
            const res = await api.get(`${COMPANY_API_END_POINT}/status`);
            const company = res.data?.company || null;
            setState({ loading: false, checked: true, company });
            return company;
        } catch {
            setState({ loading: false, checked: true, company: null });
            return null;
        }
    }, [api, isRecruiter]);

    useEffect(() => {
        refresh();
    }, [refresh]);

    const value = useMemo(
        () => ({
            ...state,
            hasCompany: Boolean(state.company),
            refresh,
        }),
        [state, refresh],
    );

    return (
        <EmployerWorkspaceContext.Provider value={value}>
            {children}
        </EmployerWorkspaceContext.Provider>
    );
};

EmployerWorkspaceProvider.propTypes = {
    children: PropTypes.node.isRequired,
};

export default EmployerWorkspaceProvider;
