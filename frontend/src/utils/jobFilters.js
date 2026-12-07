/* Strict parsing / serialization for URL-persisted Jobs filters. */

export const MAX_FILTER_SELECTIONS = 5;
export const MAX_FILTER_TEXT_LENGTH = 200;
export const MIN_SALARY_LAKH = 0;
export const MAX_SALARY_LAKH = 10;
export const MAX_EXPERIENCE_YEARS = 100;
export const MAX_PAGE = 10000;

export const EMPTY_JOB_FILTERS = {
    profile: [],
    location: [],
    jobType: '',
    salary: 0,
    experience: '',
};

export const JOB_FILTER_NAMES = new Set([
    'profile',
    'location',
    'jobType',
    'salary',
    'experience',
]);

export const safeFilterString = (value = '', maxLength = MAX_FILTER_TEXT_LENGTH) =>
    typeof value === 'string' ? value.trim().slice(0, maxLength) : '';

export const safeFilterStringList = (value = []) => {
    const input = Array.isArray(value) ? value : [value];
    const seen = new Set();
    const output = [];

    for (const item of input) {
        const cleaned = safeFilterString(item);
        if (!cleaned) continue;

        const key = cleaned.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        output.push(cleaned);

        if (output.length >= MAX_FILTER_SELECTIONS) break;
    }

    return output;
};

export const safeSalary = (value = 0) => {
    if (value === '' || value === null || value === undefined) return 0;
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed >= MIN_SALARY_LAKH && parsed <= MAX_SALARY_LAKH
        ? parsed
        : 0;
};

export const safeExperience = (value = '') => {
    if (value === '' || value === null || value === undefined) return '';
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed >= 0 && parsed <= MAX_EXPERIENCE_YEARS
        ? parsed
        : '';
};

export const safePage = (value = 1) => {
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed > 0
        ? Math.min(parsed, MAX_PAGE)
        : 1;
};

export const cloneJobFilters = (source = EMPTY_JOB_FILTERS) => ({
    profile: safeFilterStringList(source?.profile || []),
    location: safeFilterStringList(source?.location || []),
    jobType: safeFilterString(source?.jobType || ''),
    salary: safeSalary(source?.salary || 0),
    experience: safeExperience(source?.experience ?? ''),
});

export const sanitizeJobFilterValue = (name, value) => {
    if (name === 'profile' || name === 'location') return safeFilterStringList(value || []);
    if (name === 'salary') return safeSalary(value);
    if (name === 'experience') return safeExperience(value);
    if (name === 'jobType') return safeFilterString(value || '');
    return '';
};

export const parseJobFilters = (searchParams) => ({
    profile: safeFilterStringList(searchParams.getAll('profile') || []),
    location: safeFilterStringList(searchParams.getAll('location') || []),
    jobType: safeFilterString(searchParams.get('jobType') || ''),
    salary: safeSalary(searchParams.get('salary') || 0),
    experience: safeExperience(searchParams.get('experience') ?? ''),
});

export const parseJobPage = (searchParams) => safePage(searchParams.get('page') || 1);

export const jobFiltersToSearchParams = (filters = EMPTY_JOB_FILTERS, page = 1) => {
    const safeFilters = cloneJobFilters(filters);
    const params = new URLSearchParams();

    safeFilters.profile.forEach((value) => params.append('profile', value));
    safeFilters.location.forEach((value) => params.append('location', value));

    if (safeFilters.jobType) params.set('jobType', safeFilters.jobType);
    if (safeFilters.salary > 0) params.set('salary', String(safeFilters.salary));
    if (safeFilters.experience !== '') params.set('experience', String(safeFilters.experience));

    params.set('page', String(safePage(page)));
    return params;
};
