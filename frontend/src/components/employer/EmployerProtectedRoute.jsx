import PropTypes from 'prop-types';
import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

const EmployerProtectedRoute = ({ children }) => {
    const { user } = useSelector((store) => store.auth);

    if (!user || user.role !== 'recruiter') {
        return <Navigate to="/employer/login" replace />;
    }

    return children;
};

EmployerProtectedRoute.propTypes = {
    children: PropTypes.node.isRequired,
};

export default EmployerProtectedRoute;
