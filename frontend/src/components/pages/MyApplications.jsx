import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Navbar from '../shared/Navbar';
import AppliedJobTable from '../user/AppliedJobTable';
import useGetAppliedJobs from '@/hooks/useGetAppliedJobs';

const MyApplications = () => {
    const { user } = useSelector((store) => store.auth);
    useGetAppliedJobs();

    return (
        <div>
            <Navbar />
            <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8" aria-label="My Applications">
                {user ? (
                    <>
                        <div className="mb-6">
                            <h1 className="text-3xl font-bold tracking-tight text-foreground">My Applications</h1>
                            <p className="mt-2 text-sm leading-6 text-muted-foreground">
                                Track jobs you’ve applied for and check their current status.
                            </p>
                        </div>
                        <AppliedJobTable />
                    </>
                ) : (
                    <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
                        <h1 className="font-semibold text-foreground">Log in to view your applications</h1>
                        <p className="mt-1 text-sm text-muted-foreground">Your applied jobs are available for logged-in users.</p>
                        <Link
                            to="/login"
                            className="mt-5 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                        >
                            Log in
                        </Link>
                    </div>
                )}
            </main>
        </div>
    );
};

export default MyApplications;
