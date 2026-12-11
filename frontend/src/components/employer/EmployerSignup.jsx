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

const EmployerSignup = () => {
    const [input, setInput] = useState({
        fullname: '',
        email: '',
        phoneNumber: '',
        password: '',
        file: null,
    });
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

    const changeFileHandler = (event) => {
        setInput({ ...input, file: event.target.files?.[0] || null });
    };

    const submitHandler = async (event) => {
        event.preventDefault();
        const formData = new FormData();
        formData.append('fullname', input.fullname);
        formData.append('email', input.email);
        formData.append('phoneNumber', input.phoneNumber);
        formData.append('password', input.password);
        formData.append('role', 'recruiter');
        if (input.file) formData.append('file', input.file);

        try {
            dispatch(setLoading(true));
            const res = await api.post(`${USER_API_END_POINT}/register`, formData);
            if (res.data.success) {
                if (res.data.user) dispatch(setUser(res.data.user));
                navigate('/employer/dashboard');
                toast.success(res.data.message || 'Employer account created.');
            }
        } catch (error) {
            toast.error(error.message || 'Signup failed');
        } finally {
            dispatch(setLoading(false));
        }
    };

    return (
        <div className="min-h-screen bg-background">
            <EmployerNavbar />
            <main className="flex items-center justify-center px-4 py-10">
                <form onSubmit={submitHandler} className="my-4 w-full max-w-2xl rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7">
                    <p className="text-sm font-semibold text-primary">Employer setup</p>
                    <h1 className="mt-1 text-2xl font-bold text-foreground">Create employer account</h1>
                    <p className="mt-2 text-sm text-muted-foreground">Set up recruiter access, then add companies and post jobs.</p>

                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                        <div>
                            <Label htmlFor="employer-signup-name">Full name</Label>
                            <Input
                                id="employer-signup-name"
                                type="text"
                                name="fullname"
                                value={input.fullname}
                                onChange={changeEventHandler}
                                placeholder="Alex Morgan"
                                required
                                className="mt-1"
                            />
                        </div>
                        <div>
                            <Label htmlFor="employer-signup-email">Work email</Label>
                            <Input
                                id="employer-signup-email"
                                type="email"
                                name="email"
                                value={input.email}
                                onChange={changeEventHandler}
                                placeholder="recruiter@company.com"
                                required
                                className="mt-1"
                            />
                        </div>
                        <div>
                            <Label htmlFor="employer-signup-phone">Phone number</Label>
                            <Input
                                id="employer-signup-phone"
                                type="text"
                                name="phoneNumber"
                                value={input.phoneNumber}
                                onChange={changeEventHandler}
                                placeholder="8080808080"
                                required
                                className="mt-1"
                            />
                        </div>
                        <div>
                            <Label htmlFor="employer-signup-password">Password</Label>
                            <Input
                                id="employer-signup-password"
                                type="password"
                                name="password"
                                value={input.password}
                                onChange={changeEventHandler}
                                placeholder="Create a password"
                                required
                                className="mt-1"
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <Label htmlFor="employer-signup-photo">Profile photo</Label>
                            <Input
                                id="employer-signup-photo"
                                type="file"
                                accept="image/*"
                                onChange={changeFileHandler}
                                className="mt-1 cursor-pointer"
                            />
                        </div>
                    </div>

                    <Button type="submit" disabled={loading} className="mt-6 w-full">
                        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                        {loading ? 'Please wait' : 'Create employer account'}
                    </Button>

                    <p className="mt-5 text-sm text-muted-foreground">
                        Already have an employer account?{' '}
                        <Link to="/employer/login" className="font-medium text-primary hover:underline">
                            Sign in
                        </Link>
                    </p>
                </form>
            </main>
        </div>
    );
};

export default EmployerSignup;
