import { CheckCircle2, UserRound } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { getProfileCompletion } from '@/utils/profileCompletion';

const ProfileCompletionFloatingButton = () => {
    const { user } = useSelector((store) => store.auth);
    const navigate = useNavigate();
    const location = useLocation();

    if (!user) return null;

    const completion = getProfileCompletion(user);
    const percentage = Math.max(0, Math.min(100, completion.percentage || 0));
    const isComplete = completion.isComplete || percentage === 100;
    const isProfilePage = location.pathname === '/profile' || location.pathname.startsWith('/profile/');

    // Keep floating prompting away from completed profiles and the profile page itself.
    if (isComplete || isProfilePage) return null;

    const missingSummary = completion.missingFields.length > 0
        ? `Missing: ${completion.missingFields.slice(0, 3).join(', ')}${completion.missingFields.length > 3 ? '…' : ''}`
        : 'Your profile is ready for job applications.';

    const handleClick = () => {
        navigate('/profile');
    };

    return (
        <button
            type="button"
            onClick={handleClick}
            className="fixed bottom-4 right-4 z-50 flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-2xl border border-primary/25 bg-card/95 p-3 pr-4 text-left shadow-xl shadow-primary/10 backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transform-none sm:bottom-5 sm:right-5"
            aria-label={`Complete Profile: ${percentage}% completed`}
            title={missingSummary}
        >
            <span
                className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
                aria-hidden="true"
            >
                {isComplete ? (
                    <CheckCircle2 className="h-5 w-5" />
                ) : (
                    <UserRound className="h-5 w-5" />
                )}
                <span className="absolute -bottom-1.5 -right-1.5 rounded-full border border-border bg-background px-1.5 py-0.5 text-[9px] font-bold leading-none text-primary shadow-sm">
                    {percentage}%
                </span>
            </span>

            <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-foreground">
                    {isComplete ? 'Profile Complete' : 'Complete Profile'}
                </span>
                <span className="mt-1 block text-[11px] font-medium text-muted-foreground">
                    {percentage}% completed
                </span>
                <span className="mt-1.5 block h-1.5 w-28 overflow-hidden rounded-full bg-muted sm:w-36">
                    <span
                        className="block h-full rounded-full bg-gradient-to-r from-primary to-secondary transition-[width] duration-300"
                        style={{ width: `${percentage}%` }}
                    />
                </span>
            </span>
        </button>
    );
};

export default ProfileCompletionFloatingButton;
