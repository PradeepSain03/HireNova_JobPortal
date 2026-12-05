import React, { useState } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover'
import { Button } from '../ui/button'
import { Avatar, AvatarImage } from '../ui/avatar'
import { LogOut, User2, Menu, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import useApi from '@/hooks/useApi'
import { USER_API_END_POINT } from '@/utils/constant'
import { setUser } from '@/redux/authSlice'
import { toast } from 'sonner'
import ThemeToggle from './ThemeToggle'

const Navbar = () => {
    const { user } = useSelector(store => store.auth);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [mobileOpen, setMobileOpen] = useState(false);
    const api = useApi();

    // logout handler
    const logoutHandler = async () => {
        try {
            const res = await api.get(`${USER_API_END_POINT}/logout`);
            if (res.data.success) {
                dispatch(setUser(null));
                navigate("/");
                toast.success(res.data.message);
            }
        } catch (error) {
            toast.error(error.message || "Logout failed");
        }
    }

    const closeMobile = () => setMobileOpen(false);

    const navLinks = user && user.role === 'recruiter' ? (
        <>
            <li><Link to="/admin/companies" onClick={closeMobile}>Companies</Link></li>
            <li><Link to="/admin/jobs" onClick={closeMobile}>Jobs</Link></li>
        </>
    ) : (
        <>
            <li><Link to="/" onClick={closeMobile}>Home</Link></li>
            <li><Link to="/jobs" onClick={closeMobile}>Jobs</Link></li>
            <li><Link to="/browse" onClick={closeMobile}>Browse</Link></li>
        </>
    );

    const authSection = !user ? (
        <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2'>
            <Link to="/login" onClick={closeMobile}><Button variant="outline" className="w-full sm:w-auto">Signin</Button></Link>
            <Link to="/signup" onClick={closeMobile}><Button className="w-full bg-primary hover:bg-primary/90 sm:w-auto">Signup</Button></Link>
        </div>
    ) : (
        <Popover>
            <PopoverTrigger asChild>
                <Avatar className="cursor-pointer">
                    <AvatarImage src={user?.profile?.profilePhoto} alt="@shadcn" />
                </Avatar>
            </PopoverTrigger>
            <PopoverContent className="w-72 sm:w-80">
                <div className=''>
                    <div className='flex gap-2 space-y-2'>
                        <Avatar className="cursor-pointer">
                            <AvatarImage src={user?.profile?.profilePhoto} alt="@shadcn" />
                        </Avatar>
                        <div className="min-w-0">
                            <h4 className='truncate font-medium'>{user?.fullname}</h4>
                            <p className='text-sm text-muted-foreground line-clamp-2'>{user?.profile?.bio}</p>
                        </div>
                    </div>
                    <div className='flex my-2 flex-col text-muted-foreground'>
                        {
                            user && user.role === 'student' && (
                                <div className='flex w-fit cursor-pointer items-center gap-2'>
                                    <User2 />
                                    <Button variant="link"> <Link to="/profile">View Profile</Link></Button>
                                </div>
                            )
                        }

                        <div className='flex w-fit cursor-pointer items-center gap-2'>
                            <LogOut />
                            <Button onClick={logoutHandler} variant="link">Logout</Button>
                        </div>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );

    return (
        <div>
            <div className='mx-auto flex max-w-7xl h-16 items-center justify-between px-4'>
                <div>
                    <h1 className='text-xl font-bold sm:text-2xl'>Hire<span className='text-accent'>Nova</span></h1>
                </div>

                {/* desktop nav */}
                <ul className='hidden items-center gap-5 font-medium md:flex'>
                    {navLinks}
                </ul>
                <div className='hidden items-center gap-2 md:flex'>
                    <ThemeToggle />
                    {authSection}
                </div>

                {/* mobile toggle */}
                <button
                    type="button"
                    className='inline-flex items-center justify-center rounded-md p-2 text-foreground hover:bg-muted md:hidden'
                    aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
                    aria-expanded={mobileOpen}
                    onClick={() => setMobileOpen((o) => !o)}
                >
                    {mobileOpen ? <X className='h-6 w-6' /> : <Menu className='h-6 w-6' />}
                </button>
            </div>

            {/* mobile menu */}
            {mobileOpen && (
                <div className='border-t border-border bg-card px-4 py-4 md:hidden'>
                    <ul className='flex flex-col gap-4 font-medium'>
                        {navLinks}
                    </ul>
                    <div className='mt-4 flex items-center justify-between gap-2'>
                        <ThemeToggle />
                        {authSection}
                    </div>
                </div>
            )}
        </div>
    )
}

export default Navbar
