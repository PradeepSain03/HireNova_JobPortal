import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import EmployerNavbar from './EmployerNavbar';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import useApi from '@/hooks/useApi';
import { USER_API_END_POINT } from '@/utils/constant';
import { setLoading, setUser } from '@/redux/authSlice';

const EmployerLogin = () => {
    const [input, setInput] = useState({ email: '', password: '' });
    const { loading, user } = useSelector((store) => store.auth);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const api = useApi();

    useEffect(() => {
        if (user?.role === 'recruiter') navigate('/employer/dashboard', { replace: true });
    }, [navigate, user]);

    const changeEventHandler = (event) => {
        setInput({ ...input, [event.target.name]: event.target.value });
    };

    const submitHandler = async (event) => {
        event.preventDefault();
        try {
            dispatch(setLoading(true));
            const res = await api.post(`${USER_API_END_POINT}/login`, { ...input, role: 'recruiter' });
            if (res.data.success) {
                dispatch(setUser(res.data.user));
                navigate('/employer/dashboard');
                toast.success(res.data.message || 'Welcome back.');
            }
        } catch (error) {
            toast.error(error.message || 'Login failed');
        } finally {
            dispatch(setLoading(false));
        }
    };

    return (
        <div className="min-h-screen bg-background">
            <EmployerNavbar />
            <main className="flex items-center justify-center px-4 py-10">
                <form onSubmit={submitHandler} className="my-4 w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7">
                    <p className="text-sm font-semibold text-primary">Employer access</p>
                    <h1 className="mt-1 text-2xl font-bold text-foreground">Employer sign in</h1>
                    <p className="mt-2 text-sm text-muted-foreground">Access your employer dashboard, jobs, companies, and applicants.</p>

                    <div className="my-4">
                        <Label htmlFor="employer-login-email">Work email</Label>
                        <Input
                            id="employer-login-email"
                            type="email"
                            value={input.email}
                            name="email"
                            onChange={changeEventHandler}
                            placeholder="recruiter@company.com"
                            required
                            className="mt-1"
                        />
                    </div>

                    <div className="my-4">
                        <Label htmlFor="employer-login-password">Password</Label>
                        <Input
                            id="employer-login-password"
                            type="password"
                            value={input.password}
                            name="password"
                            onChange={changeEventHandler}
                            placeholder="Enter your password"
                            required
                            className="mt-1"
                        />
                    </div>

                    <Button type="submit" disabled={loading} className="w-full">
                        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                        {loading ? 'Please wait' : 'Sign in'}
                    </Button>

                    <p className="mt-5 text-sm text-muted-foreground">
                        New employer?{' '}
                        <Link to="/employer/signup" className="font-medium text-primary hover:underline">
                            Create employer account
                        </Link>
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Job seeker?{' '}
                        <Link to="/employer" className="font-medium text-primary hover:underline">
                            Employer home
                        </Link>
                    </p>
                </form>
            </main>
        </div>
    );
};

export default EmployerLogin;
