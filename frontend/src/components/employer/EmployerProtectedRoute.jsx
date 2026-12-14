import PropTypes from 'prop-types';
import { Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useSelector } from 'react-redux';
import { useEmployerWorkspace } from '@/context/EmployerWorkspaceContext';

const EmployerProtectedRoute = ({ children, skipOnboarding = false }) => {
    const { user } = useSelector((store) => store.auth);
    const { checked, hasCompany } = useEmployerWorkspace();

    if (!user || user.role !== 'recruiter') {
        return <Navigate to="/employer/login" replace />;
    }

    // Wait for the company check so we never flash a page the employer
    // is not allowed to see yet.
    if (!checked) {
        return (
            <div className="flex min-h-screen items-center justify-center gap-2 bg-background text-muted-foreground" role="status">
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                Loading your employer workspace…
            </div>
        );
    }

    // Employers who have not completed the two-step setup may only use the
    // onboarding form - every other employer route sends them back there.
    if (!skipOnboarding && !hasCompany) {
        return <Navigate to="/employer/profile" replace />;
    }

    return children;
};

EmployerProtectedRoute.propTypes = {
    children: PropTypes.node.isRequired,
    skipOnboarding: PropTypes.bool,
};

export default EmployerProtectedRoute;
