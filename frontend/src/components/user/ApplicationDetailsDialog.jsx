import {
    BadgeCheck,
    Banknote,
    Briefcase,
    Building2,
    CalendarDays,
    Check,
    Clock,
    ExternalLink,
    FileText,
    Gift,
    GraduationCap,
    Mail,
    MapPin,
    MessageSquare,
    Phone,
    UserRound,
    Users,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '../ui/dialog';

const STATUS_META = {
    pending: { label: 'Pending', className: 'border-border bg-muted text-muted-foreground' },
    viewed: { label: 'Viewed', className: 'border-info/30 bg-info/10 text-info' },
    reviewed: { label: 'Reviewed', className: 'border-info/30 bg-info/10 text-info' },
    shortlisted: { label: 'Shortlisted', className: 'border-success/30 bg-success/10 text-success' },
    interview: { label: 'Interview', className: 'border-primary/30 bg-primary/10 text-primary' },
    accepted: { label: 'Accepted', className: 'border-success/30 bg-success/10 text-success' },
    rejected: { label: 'Rejected', className: 'border-destructive/30 bg-destructive/10 text-destructive' },
};

const normalizeList = (value) => {
    if (Array.isArray(value)) {
        return value.map((item) => String(item ?? '').trim()).filter(Boolean);
    }
    if (typeof value === 'string' && value.trim()) {
        return value.split(',').map((item) => item.trim()).filter(Boolean);
    }
    return [];
};

const formatDate = (value, fallback = 'Not specified') => {
    if (!value) return fallback;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return fallback;
    return date.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatSalary = (value) => {
    if (value === null || value === undefined || value === '') return 'Not specified';
    const numericSalary = Number(value);
    if (!Number.isFinite(numericSalary)) return 'Not specified';
    const salaryInLakh = +(numericSalary / 100000).toFixed(2);
    return `${salaryInLakh} LPA`;
};

const formatExperience = (value) => {
    if (value === null || value === undefined || value === '') return 'Not specified';
    const numericExperience = Number(value);
    if (!Number.isFinite(numericExperience)) return 'Not specified';
    return `${numericExperience} ${numericExperience === 1 ? 'year' : 'years'}`;
};

const isHttpLink = (value = '') => /^https?:\/\//i.test(String(value).trim());

const safeWebsite = (value = '') => {
    const website = typeof value === 'string' ? value.trim() : '';
    return /^https?:\/\//i.test(website) ? website : '';
};

const getInitials = (value = '') => String(value)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'NA';

const formatFileSize = (size) => {
    const numericSize = Number(size);
    if (!Number.isFinite(numericSize) || numericSize <= 0) return '';
    if (numericSize >= 1024 * 1024) return `${(numericSize / (1024 * 1024)).toFixed(1)} MB`;
    return `${Math.max(1, Math.round(numericSize / 1024))} KB`;
};

const getCandidateName = (user) => (
    [user?.fullname, user?.lastName].filter(Boolean).join(' ').trim() || 'Candidate'
);

const InfoRow = ({ label, value, children }) => {
    if (!value && !children) return null;
    return (
        <div className="min-w-0 rounded-lg border border-border bg-muted/20 px-3 py-2">
            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
            <dd className="mt-0.5 break-words text-sm font-medium text-foreground">
                {children || value}
            </dd>
        </div>
    );
};

const JobInfoItem = ({ icon: Icon, label, value }) => (
    <div className="flex items-start gap-3 rounded-xl border border-border bg-background p-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-primary/15 bg-primary/10 text-primary">
            <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
            <p className="mt-0.5 break-words text-sm font-semibold text-foreground">{value || 'Not specified'}</p>
        </div>
    </div>
);

const SectionHeading = ({ icon: Icon, title }) => (
    <div className="mb-4 flex items-center gap-3 border-b border-border pb-2">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <h3 className="text-base font-bold text-foreground sm:text-lg">{title}</h3>
    </div>
);

const ApplicationDetailsDialog = ({ application, user, onClose }) => {
    return (
        <Dialog
            open={Boolean(application)}
            onOpenChange={(open) => { if (!open) onClose?.(); }}
        >
            <DialogContent className="max-h-[92vh] overflow-y-auto p-4 sm:max-w-5xl sm:p-6">
                {application ? (() => {
                    const job = application.job || {};
                    const company = job.company || {};
                    const profile = user?.profile || {};
                    const statusKey = String(
                        application.currentStatus || application.status || 'pending'
                    ).toLowerCase();
                    const statusMeta = STATUS_META[statusKey] || STATUS_META.pending;
                    const candidateName = getCandidateName(user);
                    const profilePhoto = profile.profilePhoto || '';
                    const opportunityType = job.opportunityType || 'Job';
                    const isInternship = opportunityType === 'Internship';
                    const isFreelance = opportunityType === 'Freelance';
                    const isProjectBased = isInternship || isFreelance;
                    const requirements = normalizeList(job.requirements);
                    const skills = normalizeList(job.skills).length > 0
                        ? normalizeList(job.skills)
                        : requirements;
                    const perks = normalizeList(job.perks);
                    const candidatePreferences = normalizeList(job.candidatePreferences);
                    const screeningQuestions = Array.isArray(job.screeningQuestions)
                        ? job.screeningQuestions.filter((item) => item?.question)
                        : [];
                    const screeningAnswers = Array.isArray(application.screeningAnswers)
                        ? application.screeningAnswers
                        : [];
                    const incentive = typeof job.incentive === 'string' ? job.incentive.trim() : '';

                    const workMode = job.workMode || '';
                    const jobType = job.jobType || 'Not specified';
                    const location = job.location || company.location || 'Not specified';
                    const experience = formatExperience(job.experienceLevel);
                    const companyWebsite = safeWebsite(company.website);
                    const companyName = company.name || 'Company not specified';

                    const stipendNumber = Number(job.stipend);
                    const internshipDurationNumber = Number(job.internshipDuration);
                    const internshipDurationLabel = Number.isFinite(internshipDurationNumber)
                        && internshipDurationNumber > 0
                        ? `${internshipDurationNumber} ${internshipDurationNumber === 1 ? 'month' : 'months'}`
                        : 'Not specified';
                    const internshipStartLabel = isProjectBased
                        ? (
                            job.internshipStartType === 'Later'
                            && (job.internshipStartFrom || job.internshipStartTo)
                                ? `${formatDate(job.internshipStartFrom)} – ${formatDate(job.internshipStartTo)}`
                                : 'Immediately (within 30 days)'
                        )
                        : '';
                    const completionTimeNumber = Number(job.completionTime);
                    const completionTimeUnit = typeof job.completionTimeUnit === 'string'
                        ? job.completionTimeUnit
                        : '';
                    const completionTimeLabel = Number.isFinite(completionTimeNumber)
                        && completionTimeNumber > 0
                        && completionTimeUnit
                        ? `${completionTimeNumber} ${completionTimeUnit.toLowerCase()}`
                        : 'Not specified';
                    const budgetNumber = Number(job.freelanceBudget);
                    const budgetUnit = typeof job.freelanceBudgetUnit === 'string'
                        ? job.freelanceBudgetUnit
                        : '';
                    const budgetUnitWord = budgetUnit === 'Hour'
                        ? 'hour'
                        : budgetUnit === 'Day'
                            ? 'day'
                            : budgetUnit === 'Week'
                                ? 'week'
                                : '';
                    const freelanceBudgetLabel = Number.isFinite(budgetNumber)
                        && budgetNumber > 0
                        && budgetUnitWord
                        ? `₹${Math.round(budgetNumber).toLocaleString('en-IN')} / ${budgetUnitWord}`
                        : 'Not specified';
                    const freelanceCategory = typeof job.freelanceCategory === 'string'
                        ? job.freelanceCategory.trim()
                        : '';
                    const scopeOfWork = typeof job.scopeOfWork === 'string'
                        ? job.scopeOfWork.trim()
                        : '';
                    const salaryLabel = isInternship
                        ? (
                            job.stipendType === 'Paid'
                            && Number.isFinite(stipendNumber)
                            && stipendNumber > 0
                                ? `₹${Math.round(stipendNumber).toLocaleString('en-IN')} / month`
                                : 'Unpaid'
                        )
                        : formatSalary(job.salary);
                    const primaryDescription = isInternship
                        ? (job.responsibilities || job.description)
                        : isFreelance
                            ? (scopeOfWork || job.description)
                            : job.description;
                    const descriptionHeading = isInternship
                        ? "Intern's Responsibilities"
                        : isFreelance
                            ? 'Scope of Work'
                            : 'Job Description';
                    const workProfile = job.title || job.jobType || 'Not specified';

                    const genderValues = normalizeList(profile.gender);
                    const languageValues = normalizeList(profile.languages);
                    const candidateSkills = normalizeList(profile.skills);
                    const interestValues = normalizeList(profile.areasOfInterest);
                    const industryValues = normalizeList(company.industry);
                    const selectedResume = application.resume?.url ? application.resume : null;

                    return (
                        <>
                            <DialogHeader>
                                <DialogTitle>Job &amp; User Details</DialogTitle>
                                <DialogDescription>
                                    Complete job information and candidate details shared with the employer.
                                </DialogDescription>
                            </DialogHeader>

                            <div className="space-y-5">
                                {/* Summary */}
                                <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                                        <div className="flex min-w-0 items-start gap-3">
                                            <Avatar className="h-14 w-14 shrink-0 rounded-xl border border-border bg-primary/5">
                                                <AvatarImage
                                                    src={company.logo || ''}
                                                    alt={`${companyName} logo`}
                                                    className="object-cover"
                                                />
                                                <AvatarFallback className="rounded-xl bg-primary/10 text-primary">
                                                    {getInitials(companyName)}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="min-w-0">
                                                <h2 className="text-lg font-bold text-foreground sm:text-xl">
                                                    {job.title || 'Job'}
                                                </h2>
                                                <p className="text-sm font-medium text-muted-foreground">
                                                    {companyName}
                                                </p>
                                                {companyWebsite ? (
                                                    <a
                                                        href={companyWebsite}
                                                        target="_blank"
                                                        rel="noreferrer noopener"
                                                        className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                                                    >
                                                        Company website
                                                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                                    </a>
                                                ) : null}
                                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                                    <Badge
                                                        variant="outline"
                                                        className="rounded-full border-primary/30 bg-primary/10 text-primary"
                                                    >
                                                        {opportunityType}
                                                    </Badge>
                                                    <Badge
                                                        variant="outline"
                                                        className="rounded-full border-border bg-muted/50 text-foreground"
                                                    >
                                                        {jobType}
                                                    </Badge>
                                                    {workMode ? (
                                                        <Badge
                                                            variant="outline"
                                                            className="rounded-full border-border bg-background text-muted-foreground"
                                                        >
                                                            {workMode}
                                                        </Badge>
                                                    ) : null}
                                                    {location !== 'Not specified' ? (
                                                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                                                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                                                            {location}
                                                        </span>
                                                    ) : null}
                                                </div>
                                            </div>
                                        </div>
                                        <Badge
                                            variant="outline"
                                            className={`shrink-0 self-start whitespace-nowrap ${statusMeta.className}`}
                                        >
                                            {statusMeta.label}
                                        </Badge>
                                    </div>
                                </section>

                                <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_270px] lg:items-start">
                                    {/* Main column */}
                                    <div className="min-w-0 space-y-4">
                                        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
                                            <SectionHeading
                                                icon={Briefcase}
                                                title={descriptionHeading}
                                            />
                                            {primaryDescription ? (
                                                <p className="whitespace-pre-line text-sm leading-7 text-muted-foreground">
                                                    {primaryDescription}
                                                </p>
                                            ) : (
                                                <p className="text-sm text-muted-foreground">
                                                    {isInternship
                                                        ? 'No responsibilities were listed for this internship.'
                                                        : isFreelance
                                                            ? 'No scope of work was provided.'
                                                            : 'No job description was provided.'}
                                                </p>
                                            )}

                                            {!isProjectBased && job.responsibilities ? (
                                                <div className="mt-5 border-t border-border pt-4">
                                                    <h4 className="text-sm font-semibold text-foreground">
                                                        Responsibilities
                                                    </h4>
                                                    <p className="mt-1.5 whitespace-pre-line text-sm leading-7 text-muted-foreground">
                                                        {job.responsibilities}
                                                    </p>
                                                </div>
                                            ) : null}
                                        </section>

                                        {!isProjectBased && requirements.length > 0 ? (
                                            <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
                                                <SectionHeading icon={GraduationCap} title="Qualification" />
                                                <p className="text-sm leading-7 text-muted-foreground">
                                                    {requirements.join(', ')}
                                                </p>
                                            </section>
                                        ) : null}

                                        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
                                            <SectionHeading
                                                icon={GraduationCap}
                                                title={
                                                    isInternship
                                                        ? 'Internship Skills & Details'
                                                        : isFreelance
                                                            ? 'Freelance Project Skills & Details'
                                                            : 'Background, Skills & Experience'
                                                }
                                            />
                                            <div className="space-y-4">
                                                {isInternship ? (
                                                    <>
                                                        <InfoRow label="Internship duration" value={internshipDurationLabel} />
                                                        <InfoRow label="Start date" value={internshipStartLabel} />
                                                    </>
                                                ) : isFreelance ? (
                                                    <>
                                                        <InfoRow
                                                            label="Freelance job category"
                                                            value={freelanceCategory || 'Not specified'}
                                                        />
                                                        <InfoRow label="Job completion time" value={completionTimeLabel} />
                                                        <InfoRow label="Job start date" value={internshipStartLabel} />
                                                    </>
                                                ) : (
                                                    <InfoRow label="Experience required" value={experience} />
                                                )}

                                                {skills.length > 0 ? (
                                                    <div>
                                                        <h4 className="text-sm font-semibold text-foreground">
                                                            {isProjectBased ? 'Skills required' : 'Skills & requirements'}
                                                        </h4>
                                                        <div className="mt-2 flex flex-wrap gap-2">
                                                            {skills.map((item, index) => (
                                                                <Badge
                                                                    key={`${item}-${index}`}
                                                                    variant="outline"
                                                                    className="rounded-full bg-muted/50 text-foreground"
                                                                >
                                                                    {item}
                                                                </Badge>
                                                            ))}
                                                        </div>
                                                    </div>
                                                ) : null}

                                                {candidatePreferences.length > 0 ? (
                                                    <div>
                                                        <h4 className="text-sm font-semibold text-foreground">
                                                            Candidate preferences
                                                        </h4>
                                                        <div className="mt-2 flex flex-wrap gap-2">
                                                            {candidatePreferences.map((item, index) => (
                                                                <Badge
                                                                    key={`${item}-${index}`}
                                                                    variant="outline"
                                                                    className="rounded-full border-primary/20 bg-primary/5 text-foreground"
                                                                >
                                                                    {item}
                                                                </Badge>
                                                            ))}
                                                        </div>
                                                    </div>
                                                ) : null}

                                                <InfoRow label="Work profile" value={workProfile} />
                                            </div>
                                        </section>

                                        {perks.length > 0 || incentive ? (
                                            <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
                                                <SectionHeading
                                                    icon={Gift}
                                                    title={isInternship ? 'Stipend, Perks & Benefits' : 'Salary, Perks & Benefits'}
                                                />
                                                <div className="space-y-4">
                                                    {incentive ? (
                                                        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                                                            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                                                                Incentive
                                                            </p>
                                                            <p className="mt-1 text-sm leading-6 text-foreground">
                                                                {incentive}
                                                            </p>
                                                        </div>
                                                    ) : null}
                                                    {perks.length > 0 ? (
                                                        <div>
                                                            <h4 className="text-sm font-semibold text-foreground">
                                                                Perks &amp; benefits
                                                            </h4>
                                                            <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                                                {perks.map((perk, index) => (
                                                                    <div
                                                                        key={`${perk}-${index}`}
                                                                        className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                                                                    >
                                                                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
                                                                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                                                        </span>
                                                                        <span className="min-w-0 break-words">{perk}</span>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    ) : null}
                                                </div>
                                            </section>
                                        ) : null}

                                        {screeningQuestions.length > 0 ? (
                                            <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
                                                <SectionHeading icon={MessageSquare} title="Screening Questions" />
                                                <ol className="space-y-2.5">
                                                    {screeningQuestions.map((item, index) => (
                                                        <li
                                                            key={`${item.question}-${index}`}
                                                            className="flex items-start gap-3 rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground"
                                                        >
                                                            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                                                                {index + 1}
                                                            </span>
                                                            <span className="min-w-0 flex-1 break-words leading-6">
                                                                {item.question}
                                                                {item.required === false ? (
                                                                    <span className="ml-2 text-xs text-muted-foreground">
                                                                        (optional)
                                                                    </span>
                                                                ) : null}
                                                            </span>
                                                        </li>
                                                    ))}
                                                </ol>
                                            </section>
                                        ) : null}

                                        {/* User details */}
                                        <section className="rounded-2xl border border-primary/20 bg-card p-4 shadow-sm sm:p-5">
                                            <SectionHeading
                                                icon={UserRound}
                                                title="User Details (Shared with Employer)"
                                            />
                                            <div className="mb-4 flex items-center gap-3 rounded-xl border border-border bg-muted/20 p-3">
                                                <Avatar className="h-12 w-12 border border-border">
                                                    <AvatarImage
                                                        src={profilePhoto}
                                                        alt={candidateName}
                                                        className="object-cover"
                                                    />
                                                    <AvatarFallback className="bg-primary/10 text-primary">
                                                        {getInitials(candidateName)}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-semibold text-foreground">
                                                        {candidateName}
                                                    </p>
                                                    <p className="truncate text-xs text-muted-foreground">
                                                        {user?.email || 'Email not provided'}
                                                    </p>
                                                    <p className="truncate text-xs text-muted-foreground">
                                                        {user?.phoneNumber || 'Phone not provided'}
                                                    </p>
                                                </div>
                                            </div>

                                            <dl className="grid gap-2.5 sm:grid-cols-2">
                                                <InfoRow label="Full Name" value={candidateName} />
                                                <InfoRow label="Email">
                                                    {user?.email ? (
                                                        <a
                                                            href={`mailto:${user.email}`}
                                                            className="inline-flex items-center gap-1 break-all text-primary hover:underline"
                                                        >
                                                            <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                                            {user.email}
                                                        </a>
                                                    ) : null}
                                                </InfoRow>
                                                <InfoRow label="Phone">
                                                    {user?.phoneNumber ? (
                                                        <a
                                                            href={`tel:${user.phoneNumber}`}
                                                            className="inline-flex items-center gap-1 break-all text-primary hover:underline"
                                                        >
                                                            <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                                            {user.phoneNumber}
                                                        </a>
                                                    ) : null}
                                                </InfoRow>
                                                <InfoRow label="Date of Birth" value={profile.dateOfBirth} />
                                                <InfoRow
                                                    label="Gender"
                                                    value={genderValues.length > 0 ? genderValues.join(', ') : ''}
                                                />
                                                <InfoRow label="Location" value={profile.location} />
                                                <InfoRow label="Address" value={profile.address} />
                                                <InfoRow label="Bio" value={profile.bio} />
                                                <InfoRow label="Education" value={profile.education} />
                                                <InfoRow label="Experience" value={profile.experience} />
                                                <InfoRow label="Current Company" value={profile.currentCompany} />
                                                <InfoRow label="Designation" value={profile.designation} />
                                                <InfoRow label="User Type" value={profile.userType} />
                                                <InfoRow label="Student Class" value={profile.studentClass} />
                                                <InfoRow label="College Name" value={profile.collegeName} />
                                                <InfoRow label="Stream" value={profile.stream} />
                                                <InfoRow label="Start Year" value={profile.startYear} />
                                                <InfoRow label="End Year" value={profile.endYear} />
                                                <InfoRow label="Break Reason" value={profile.breakReason} />
                                                <InfoRow label="Break Duration" value={profile.breakDuration} />
                                                <InfoRow
                                                    label="Currently Looking For"
                                                    value={profile.currentlyLookingFor}
                                                />
                                                <InfoRow label="Preferred Work Mode" value={profile.workMode} />
                                                <InfoRow
                                                    label="Languages"
                                                    value={languageValues.length > 0 ? languageValues.join(', ') : ''}
                                                />
                                                <InfoRow
                                                    label="Areas of Interest"
                                                    value={interestValues.length > 0 ? interestValues.join(', ') : ''}
                                                />
                                                <InfoRow label="LinkedIn">
                                                    {profile.linkedin ? (
                                                        isHttpLink(profile.linkedin) ? (
                                                            <a
                                                                href={profile.linkedin.trim()}
                                                                target="_blank"
                                                                rel="noreferrer noopener"
                                                                className="break-all text-primary hover:underline"
                                                            >
                                                                {profile.linkedin}
                                                            </a>
                                                        ) : (
                                                            profile.linkedin
                                                        )
                                                    ) : null}
                                                </InfoRow>
                                                <InfoRow label="Portfolio">
                                                    {profile.portfolio ? (
                                                        isHttpLink(profile.portfolio) ? (
                                                            <a
                                                                href={profile.portfolio.trim()}
                                                                target="_blank"
                                                                rel="noreferrer noopener"
                                                                className="break-all text-primary hover:underline"
                                                            >
                                                                {profile.portfolio}
                                                            </a>
                                                        ) : (
                                                            profile.portfolio
                                                        )
                                                    ) : null}
                                                </InfoRow>
                                            </dl>

                                            {candidateSkills.length > 0 ? (
                                                <div className="mt-3">
                                                    <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                                                        Skills
                                                    </p>
                                                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                                                        {candidateSkills.map((skill, index) => (
                                                            <Badge
                                                                key={`${skill}-${index}`}
                                                                variant="outline"
                                                                className="bg-muted/40 font-normal"
                                                            >
                                                                {skill}
                                                            </Badge>
                                                        ))}
                                                    </div>
                                                </div>
                                            ) : null}

                                            <div className="mt-4 border-t border-border pt-4">
                                                <h4 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                                    <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
                                                    Resume selected for this application
                                                </h4>
                                                {selectedResume ? (
                                                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 py-2.5">
                                                        <div className="min-w-0">
                                                            <p className="truncate text-sm font-medium text-foreground">
                                                                {selectedResume.originalName || 'Resume'}
                                                            </p>
                                                            {formatFileSize(selectedResume.size) ? (
                                                                <p className="text-xs text-muted-foreground">
                                                                    {formatFileSize(selectedResume.size)}
                                                                </p>
                                                            ) : null}
                                                        </div>
                                                        <Button asChild variant="outline" size="sm" className="gap-1.5">
                                                            <a
                                                                href={selectedResume.url}
                                                                target="_blank"
                                                                rel="noreferrer noopener"
                                                            >
                                                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                                                View Resume
                                                            </a>
                                                        </Button>
                                                    </div>
                                                ) : (
                                                    <p className="mt-2 rounded-xl border border-dashed border-border bg-muted/20 px-3 py-2.5 text-sm text-muted-foreground">
                                                        No resume was attached to this application.
                                                    </p>
                                                )}
                                            </div>

                                            <div className="mt-4 rounded-xl border border-border bg-muted/20 p-3">
                                                <dl className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                                                    <div>
                                                        <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                                                            Applied On
                                                        </dt>
                                                        <dd className="mt-0.5 font-semibold text-foreground">
                                                            {formatDate(application.createdAt)}
                                                        </dd>
                                                    </div>
                                                    <div>
                                                        <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                                                            Application Status
                                                        </dt>
                                                        <dd className="mt-1">
                                                            <Badge variant="outline" className={statusMeta.className}>
                                                                {statusMeta.label}
                                                            </Badge>
                                                        </dd>
                                                    </div>
                                                </dl>
                                            </div>

                                            {screeningAnswers.length > 0 ? (
                                                <div className="mt-4 border-t border-border pt-4">
                                                    <h4 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                                        <MessageSquare className="h-4 w-4 text-primary" aria-hidden="true" />
                                                        Your screening answers
                                                    </h4>
                                                    <div className="mt-2 space-y-2">
                                                        {screeningAnswers.map((item, index) => (
                                                            <div
                                                                key={`${item.question}-${index}`}
                                                                className="rounded-xl border border-border bg-background px-3 py-2.5"
                                                            >
                                                                <p className="text-xs font-medium text-muted-foreground">
                                                                    {item.question}
                                                                </p>
                                                                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-foreground">
                                                                    {item.answer}
                                                                </p>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ) : null}
                                        </section>
                                    </div>

                                    {/* Sidebar */}
                                    <aside className="space-y-4">
                                        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                                            <h3 className="mb-3 text-base font-bold text-foreground">
                                                Job Information
                                            </h3>
                                            <div className="space-y-2.5">
                                                {isInternship ? (
                                                    <JobInfoItem icon={Banknote} label="Stipend" value={salaryLabel} />
                                                ) : null}
                                                {isFreelance ? (
                                                    <JobInfoItem icon={Banknote} label="Budget" value={freelanceBudgetLabel} />
                                                ) : null}
                                                {!isProjectBased ? (
                                                    <JobInfoItem icon={Banknote} label="Salary" value={salaryLabel} />
                                                ) : null}
                                                {incentive ? (
                                                    <JobInfoItem icon={Gift} label="Incentive" value={incentive} />
                                                ) : null}
                                                {isInternship ? (
                                                    <>
                                                        <JobInfoItem
                                                            icon={CalendarDays}
                                                            label="Duration"
                                                            value={internshipDurationLabel}
                                                        />
                                                        <JobInfoItem
                                                            icon={CalendarDays}
                                                            label="Start date"
                                                            value={internshipStartLabel}
                                                        />
                                                    </>
                                                ) : null}
                                                {isFreelance ? (
                                                    <>
                                                        <JobInfoItem
                                                            icon={BadgeCheck}
                                                            label="Category"
                                                            value={freelanceCategory || 'Not specified'}
                                                        />
                                                        <JobInfoItem
                                                            icon={Clock}
                                                            label="Completion time"
                                                            value={completionTimeLabel}
                                                        />
                                                        <JobInfoItem
                                                            icon={CalendarDays}
                                                            label="Start date"
                                                            value={internshipStartLabel}
                                                        />
                                                    </>
                                                ) : null}
                                                {workMode ? (
                                                    <JobInfoItem icon={Briefcase} label="Work mode" value={workMode} />
                                                ) : null}
                                                <JobInfoItem
                                                    icon={BadgeCheck}
                                                    label="Opportunity type"
                                                    value={opportunityType}
                                                />
                                                {!isProjectBased ? (
                                                    <JobInfoItem icon={Clock} label="Experience" value={experience} />
                                                ) : null}
                                                <JobInfoItem
                                                    icon={Users}
                                                    label="Openings"
                                                    value={job.position ?? 'Not specified'}
                                                />
                                                <JobInfoItem
                                                    icon={CalendarDays}
                                                    label="Posted date"
                                                    value={formatDate(job.createdAt)}
                                                />
                                                <JobInfoItem
                                                    icon={MapPin}
                                                    label="Job location"
                                                    value={location}
                                                />
                                            </div>
                                        </section>

                                        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                                            <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-foreground">
                                                <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
                                                Company Information
                                            </h3>
                                            <div className="space-y-3 text-sm">
                                                <div>
                                                    <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                                                        Company Name
                                                    </p>
                                                    <p className="mt-0.5 font-semibold text-foreground">{companyName}</p>
                                                </div>
                                                {company.description ? (
                                                    <div>
                                                        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                                                            About Company
                                                        </p>
                                                        <p className="mt-0.5 whitespace-pre-line leading-6 text-muted-foreground">
                                                            {company.description}
                                                        </p>
                                                    </div>
                                                ) : null}
                                                {company.location ? (
                                                    <div>
                                                        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                                                            Company Location
                                                        </p>
                                                        <p className="mt-0.5 text-foreground">{company.location}</p>
                                                    </div>
                                                ) : null}
                                                {company.employeeCount ? (
                                                    <div>
                                                        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                                                            Employees
                                                        </p>
                                                        <p className="mt-0.5 text-foreground">{company.employeeCount}</p>
                                                    </div>
                                                ) : null}
                                                {industryValues.length > 0 ? (
                                                    <div>
                                                        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                                                            Industry
                                                        </p>
                                                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                                                            {industryValues.map((item, index) => (
                                                                <Badge
                                                                    key={`${item}-${index}`}
                                                                    variant="outline"
                                                                    className="bg-muted/40 font-normal"
                                                                >
                                                                    {item}
                                                                </Badge>
                                                            ))}
                                                        </div>
                                                    </div>
                                                ) : null}
                                                {companyWebsite ? (
                                                    <a
                                                        href={companyWebsite}
                                                        target="_blank"
                                                        rel="noreferrer noopener"
                                                        className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline"
                                                    >
                                                        Visit website
                                                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                                    </a>
                                                ) : null}
                                            </div>
                                        </section>
                                    </aside>
                                </div>
                            </div>

                            <DialogFooter className="border-t border-border pt-4">
                                <Button type="button" variant="outline" onClick={onClose}>
                                    Close
                                </Button>
                            </DialogFooter>
                        </>
                    );
                })() : null}
            </DialogContent>
        </Dialog>
    );
};

export default ApplicationDetailsDialog;
