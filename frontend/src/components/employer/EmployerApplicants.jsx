import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import EmployerNavbar from './EmployerNavbar';
import { Button } from '../ui/button';
import useApi from '@/hooks/useApi';
import { APPLICATION_API_END_POINT } from '@/utils/constant';

const shortlistingStatus = ['Accepted', 'Rejected'];

const EmployerApplicants = () => {
    const params = useParams();
    const api = useApi();
    const [applicants, setApplicants] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [updatingId, setUpdatingId] = useState('');

    const jobId = params.id;
    const applications = Array.isArray(applicants?.applications) ? applicants.applications : [];

    useEffect(() => {
        let cancelled = false;

        const fetchApplicants = async () => {
            try {
                setIsLoading(true);
                setError('');
                const res = await api.get(`${APPLICATION_API_END_POINT}/${jobId}/applicants`);
                if (cancelled) return;
                if (res.data?.job) setApplicants(res.data.job);
                else if (res.data?.success === false) throw new Error(res.data?.message || 'Unable to load applicants.');
                else if (res.data?.succees === false) throw new Error(res.data?.message || 'Unable to load applicants.');
            } catch (fetchError) {
                if (!cancelled) setError(fetchError.message || 'Unable to load applicants.');
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };

        if (jobId) fetchApplicants();
        return () => { cancelled = true; };
    }, [api, jobId]);

    const updateStatus = async (status, applicationId) => {
        if (!applicationId || updatingId) return;
        try {
            setUpdatingId(applicationId);
            const res = await api.post(`${APPLICATION_API_END_POINT}/status/${applicationId}/update`, { status });
            if (!res.data?.success) throw new Error(res.data?.message || 'Unable to update status.');
            setApplicants((current) => ({
                ...(current || {}),
                applications: (current?.applications || []).map((item) => (
                    item._id === applicationId ? { ...item, status: status.toLowerCase() } : item
                )),
            }));
            toast.success(res.data.message || 'Status updated successfully.');
        } catch (updateError) {
            toast.error(updateError.message || 'Unable to update status.');
        } finally {
            setUpdatingId('');
        }
    };

    return (
        <div className="min-h-screen bg-background text-foreground">
            <EmployerNavbar />
            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                <section className="mb-7">
                    <Link to="/employer/jobs" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary">
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        Back to jobs
                    </Link>
                    <p className="mt-5 text-sm font-semibold text-primary">Employer applicants</p>
                    <h1 className="mt-1 text-3xl font-bold tracking-tight">{applicants?.title || 'Applicants'}</h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                        {applications.length} {applications.length === 1 ? 'applicant' : 'applicants'} for this employer role.
                    </p>
                </section>

                {error && <p className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">{error}</p>}

                {isLoading ? (
                    <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card p-12 text-muted-foreground" role="status">
                        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                        Loading applicants…
                    </div>
                ) : applications.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
                        <UserRound className="mx-auto h-8 w-8 text-primary" aria-hidden="true" />
                        <h2 className="mt-3 text-lg font-semibold">No applicants yet</h2>
                        <p className="mt-1 text-sm text-muted-foreground">Applications for this job will appear here.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
                        <table className="w-full min-w-[1100px] text-left text-sm">
                            <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                                <tr>
                                    <th className="px-4 py-3 font-semibold">Name</th>
                                    <th className="px-4 py-3 font-semibold">Email</th>
                                    <th className="px-4 py-3 font-semibold">Contact</th>
                                    <th className="px-4 py-3 font-semibold">Resume</th>
                                    <th className="px-4 py-3 font-semibold">Screening answers</th>
                                    <th className="px-4 py-3 font-semibold">Date</th>
                                    <th className="px-4 py-3 font-semibold">Status</th>
                                    <th className="px-4 py-3 text-right font-semibold">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {applications.map((item) => {
                                    const applicant = item?.applicant || {};
                                    const appliedAt = item.createdAt || applicant.createdAt;
                                    const appliedDate = appliedAt ? new Date(appliedAt).toLocaleDateString() : 'Not specified';
                                    const resumeUrl = applicant?.profile?.resume;
                                    const resumeName = applicant?.profile?.resumeOriginalName || 'Resume';
                                    const screeningAnswers = Array.isArray(item?.screeningAnswers) ? item.screeningAnswers : [];

                                    return (
                                        <tr key={item._id} className="align-top">
                                            <td className="px-4 py-4 font-medium">{applicant.fullname || 'Candidate'}</td>
                                            <td className="px-4 py-4 text-muted-foreground">{applicant.email || 'Not specified'}</td>
                                            <td className="px-4 py-4 text-muted-foreground">{applicant.phoneNumber || 'Not specified'}</td>
                                            <td className="px-4 py-4">
                                                {resumeUrl ? (
                                                    <Button type="button" variant="outline" size="sm" onClick={() => window.open(resumeUrl, '_blank', 'noopener,noreferrer')}>
                                                        {resumeName}
                                                    </Button>
                                                ) : <span className="text-muted-foreground">NA</span>}
                                            </td>
                                            <td className="px-4 py-4">
                                                {screeningAnswers.length > 0 ? (
                                                    <ul className="space-y-2">
                                                        {screeningAnswers.map((entry, answerIndex) => (
                                                            <li key={`${entry.question}-${answerIndex}`} className="max-w-xs">
                                                                <p className="text-xs font-medium text-muted-foreground">{entry.question}</p>
                                                                <p className="mt-0.5 whitespace-pre-line text-sm text-foreground">{entry.answer}</p>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                ) : (
                                                    <span className="text-muted-foreground">—</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-4 text-muted-foreground">{appliedDate}</td>
                                            <td className="px-4 py-4">
                                                <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold capitalize">{item.status || 'pending'}</span>
                                            </td>
                                            <td className="px-4 py-4">
                                                <div className="flex justify-end gap-2">
                                                    {shortlistingStatus.map((status) => (
                                                        <Button
                                                            key={status}
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            disabled={updatingId === item._id || item.status === status.toLowerCase()}
                                                            onClick={() => updateStatus(status, item._id)}
                                                        >
                                                            {updatingId === item._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : null}
                                                            {status}
                                                        </Button>
                                                    ))}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </main>
        </div>
    );
};

export default EmployerApplicants;
