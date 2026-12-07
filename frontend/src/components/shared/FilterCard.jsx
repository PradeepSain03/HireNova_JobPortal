import { useId, useState } from 'react'
import PropTypes from 'prop-types'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { cn } from '@/lib/utils'
import SuggestionMultiSelect from './SuggestionMultiSelect'

const FilterCard = ({ filters, onFiltersChange, onClear, applyMode = 'automatic' }) => {
    const idPrefix = useId();
    const [resetToken, setResetToken] = useState(0);
    const profileId = `${idPrefix}-profile`;
    const locationId = `${idPrefix}-location`;
    const jobTypeId = `${idPrefix}-job-type`;
    const salaryId = `${idPrefix}-salary`;
    const experienceId = `${idPrefix}-experience`;

    const updateFilter = (name, value) => onFiltersChange(name, value);

    const clearFilters = () => {
        onClear();
        setResetToken((token) => token + 1);
    };

    const salaryValue = Number(filters.salary) || 0;
    const hasActiveFilters = Boolean(
        filters.profile?.length ||
        filters.location?.length ||
        filters.jobType ||
        filters.experience !== '' ||
        salaryValue > 0
    );

    const salaryLabel = salaryValue === 0
        ? 'All salaries'
        : salaryValue === 10
            ? '10+ lakh'
            : `Up to ${salaryValue} lakh`;

    return (
        <aside className='w-full space-y-5 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40 '>
            <div className='flex items-center justify-between gap-3'>
                <h1 className='font-bold text-lg'>Filter Jobs</h1>
                <button
                    type="button"
                    onClick={clearFilters}
                    disabled={!hasActiveFilters}
                    className='rounded-md px-2 py-1 text-xs font-medium text-primary transition-colors hover:!bg-primary/10 hover:!text-primary disabled:pointer-events-none disabled:opacity-40'
                >
                    Clear all
                </button>
            </div>
            <hr className='border-border' />

            {/* 1. Profile / keyword suggestions, multiple selections */}
            <SuggestionMultiSelect
                id={profileId}
                label="Profile"
                placeholder="e.g. Marketing"
                field="profile"
                value={filters.profile}
                onChange={(value) => updateFilter('profile', value)}
                resetToken={resetToken}
                hint="Type to see suggestions; choose up to 5."
            />

            {/* 2. Location suggestions, multiple selections */}
            <SuggestionMultiSelect
                id={locationId}
                label="Location"
                placeholder="City, state, or remote"
                field="location"
                value={filters.location}
                onChange={(value) => updateFilter('location', value)}
                resetToken={resetToken}
                hint="Type a location; choose up to 5."
            />

            {/* 3. Type of job */}
            <div className='space-y-2'>
                <Label htmlFor={jobTypeId}>Type of Job</Label>
                <Input
                    id={jobTypeId}
                    type="text"
                    list={`${idPrefix}-job-type-options`}
                    value={filters.jobType}
                    onChange={(e) => updateFilter('jobType', e.target.value)}
                    placeholder="e.g. Work From Home"
                    className="focus-visible:ring-offset-0 focus-visible:ring-0"
                />
                <datalist id={`${idPrefix}-job-type-options`}>
                    <option value="Work From Home" />
                    <option value="Full Time" />
                    <option value="Part Time" />
                    <option value="Contract" />
                    <option value="Internship" />
                    <option value="Freelance" />
                </datalist>
            </div>

            {/* 4. Salary range: 0–10+ lakh */}
            <div className='space-y-3'>
                <div className='flex items-center justify-between gap-3'>
                    <Label htmlFor={salaryId}>Salary Range</Label>
                    <span className='text-xs font-semibold text-primary'>
                        {salaryLabel}
                    </span>
                </div>
                <input
                    id={salaryId}
                    type="range"
                    min={0}
                    max={10}
                    step={1}
                    value={salaryValue}
                    onChange={(e) => updateFilter('salary', Number(e.target.value))}
                    aria-valuemin={0}
                    aria-valuemax={10}
                    aria-valuenow={salaryValue}
                    aria-valuetext={salaryLabel}
                    className='h-2 w-full cursor-pointer accent-primary'
                />
                <div className='flex items-center justify-between text-[11px] text-muted-foreground' aria-hidden="true">
                    <span>0</span>
                    <span>5</span>
                    <span>10+</span>
                </div>
                <p className='text-xs text-muted-foreground'>
                    {salaryValue === 0
                        ? 'Salary in lakh per year'
                        : salaryValue === 10
                            ? 'Show all jobs at or above 10 lakh'
                            : `Show jobs paying up to ${salaryValue} lakh`}
                </p>
            </div>

            {/* 5. Experience */}
            <div className='space-y-2'>
                <Label htmlFor={experienceId}>Experience</Label>
                <div className='relative'>
                    <Input
                        id={experienceId}
                        type="number"
                        min={0}
                        step={1}
                        value={filters.experience}
                        onChange={(e) => updateFilter('experience', e.target.value)}
                        placeholder="Minimum years"
                        className="focus-visible:ring-offset-0 focus-visible:ring-0 pr-12"
                    />
                    <span className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground'>
                        yrs
                    </span>
                </div>
            </div>

            <p className={cn('text-xs text-muted-foreground', !hasActiveFilters && 'hidden')}>
                {applyMode === 'manual'
                    ? 'Your selections will be applied when you click Apply.'
                    : 'Filters are applied automatically; results reset to page 1.'}
            </p>
        </aside>
    )
}

FilterCard.propTypes = {
    filters: PropTypes.shape({
        profile: PropTypes.arrayOf(PropTypes.string).isRequired,
        location: PropTypes.arrayOf(PropTypes.string).isRequired,
        jobType: PropTypes.string.isRequired,
        salary: PropTypes.number.isRequired,
        experience: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    }).isRequired,
    onFiltersChange: PropTypes.func.isRequired,
    onClear: PropTypes.func.isRequired,
    applyMode: PropTypes.oneOf(['automatic', 'manual']),
}

export default FilterCard
