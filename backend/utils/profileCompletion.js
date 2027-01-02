/* --------------------- job-application profile completion --------------------- */

const PROFESSIONAL_TYPES = [
    'Fresher',
    'Working Professional',
    'Working Women Return from Break',
];

const trimValue = (value) => String(value ?? '').trim();

const isFilled = (value) => {
    if (Array.isArray(value)) return value.some((item) => trimValue(item).length > 0);
    return trimValue(value).length > 0;
};

const multiValue = (value) => {
    if (Array.isArray(value)) return value.map((item) => trimValue(item)).filter(Boolean);
    if (!value) return [];
    return trimValue(value).split(',').map((item) => item.trim()).filter(Boolean);
};

export const getProfileResumes = (user) => {
    const profile = user?.profile || {};
    if (Array.isArray(profile.resumes) && profile.resumes.length > 0) return profile.resumes;
    if (profile.resume) {
        return [{
            url: profile.resume,
            originalName: profile.resumeOriginalName || 'Resume',
        }];
    }
    return [];
};

/**
 * Returns profile completion for applying to jobs.
 * Conditional checks match the fields required by the Profile form.
 */
export const getProfileCompletion = (user) => {
    const profile = user?.profile || {};
    const checks = [];

    const addCheck = (key, label, completed) => {
        checks.push({ key, label, completed: Boolean(completed) });
    };

    // Step 1: personal details
    addCheck('fullname', 'First name', isFilled(user?.fullname));
    addCheck('email', 'Email', isFilled(user?.email));
    addCheck('phoneNumber', 'Contact number', isFilled(user?.phoneNumber));
    addCheck('location', 'Current city', isFilled(profile.location));
    addCheck('gender', 'Gender', multiValue(profile.gender).length > 0);
    addCheck('languages', 'Language known', multiValue(profile.languages).length > 0);

    const type = trimValue(profile.userType);
    addCheck('userType', 'Type', isFilled(type));

    if (type === 'Student') {
        addCheck('studentClass', 'Class', isFilled(profile.studentClass));

        if (profile.studentClass === 'College') {
            addCheck('collegeName', 'College name', isFilled(profile.collegeName));
            addCheck('stream', 'Stream', isFilled(profile.stream));
            addCheck('startYear', 'College start year', isFilled(profile.startYear));
            addCheck('endYear', 'College end year', isFilled(profile.endYear));
        }
    }

    const showProfessionalDetails = PROFESSIONAL_TYPES.includes(type);
    if (showProfessionalDetails) {
        addCheck('experience', 'Experience', isFilled(profile.experience));
        addCheck('currentCompany', 'Company name', isFilled(profile.currentCompany));
        addCheck('designation', 'Role', isFilled(profile.designation));

        addCheck('collegeName', 'College name', isFilled(profile.collegeName));
        addCheck('stream', 'Stream', isFilled(profile.stream));
        addCheck('startYear', 'College start year', isFilled(profile.startYear));
        addCheck('endYear', 'College end year', isFilled(profile.endYear));
    }

    if (type === 'Working Women Return from Break') {
        addCheck('breakReason', 'Break reason', isFilled(profile.breakReason));
        addCheck('breakDuration', 'Break duration', isFilled(profile.breakDuration));
    }

    // Step 2: more details + at least one saved resume
    const areasOfInterest = multiValue(profile.areasOfInterest);
    addCheck('areasOfInterest', 'Area(s) of interest', areasOfInterest.length > 0 && areasOfInterest.length <= 5);
    addCheck('currentlyLookingFor', 'Currently looking for', isFilled(profile.currentlyLookingFor));
    addCheck('workMode', 'Work mode', isFilled(profile.workMode));
    addCheck('resumes', 'Resume', getProfileResumes(user).length > 0);

    const completedChecks = checks.filter((check) => check.completed);
    const percentage = checks.length === 0 ? 0 : Math.round((completedChecks.length / checks.length) * 100);

    return {
        percentage,
        isComplete: checks.length > 0 && completedChecks.length === checks.length,
        completed: completedChecks.length,
        total: checks.length,
        missingFields: checks.filter((check) => !check.completed).map((check) => check.label),
        checks,
    };
};

export const isProfileComplete = (user) => getProfileCompletion(user).isComplete;
