// Shared options + validators for the employer onboarding (2-step) form.

export const DESIGNATION_OPTIONS = [
    'Founder',
    'Co-Founder',
    'CEO',
    'CTO',
    'COO',
    'HR Manager',
    'HR Executive',
    'HR Business Partner',
    'Head of Talent',
    'Talent Acquisition Specialist',
    'Senior Recruiter',
    'Recruiter',
    'Campus Recruiter',
    'Hiring Manager',
    'People Operations Manager',
    'Team Lead',
    'Engineering Manager',
    'Product Manager',
    'Project Manager',
    'Marketing Manager',
    'Sales Manager',
    'Business Development Manager',
    'Operations Manager',
    'Admin Executive',
    'Office Administrator',
    'Director',
    'Vice President',
];

export const INDUSTRY_OPTIONS = [
    'Information Technology',
    'Software Development',
    'SaaS',
    'Fintech',
    'E-commerce',
    'EdTech',
    'HealthTech',
    'Healthcare',
    'Banking',
    'Insurance',
    'Consulting',
    'Marketing & Advertising',
    'Digital Media',
    'Telecommunications',
    'Manufacturing',
    'Automotive',
    'Logistics & Supply Chain',
    'Retail',
    'Hospitality',
    'Travel & Tourism',
    'Real Estate',
    'Construction',
    'Energy & Utilities',
    'Renewable Energy',
    'Pharmaceuticals',
    'Biotechnology',
    'Agriculture',
    'Food & Beverage',
    'Education',
    'Non-Profit',
    'Government',
    'Legal Services',
    'Human Resources',
    'Recruitment',
    'Design',
    'Media & Entertainment',
    'Gaming',
    'Fashion & Apparel',
    'Aerospace & Defense',
];

export const EMPLOYEE_COUNT_OPTIONS = ['0-10', '11-50', '51-100', '100-200', '200-500', '500+'];

export const MAX_INDUSTRIES = 5;
export const MAX_DESCRIPTION_WORDS = 500;

export const countWords = (text = '') => String(text).trim().split(/\s+/).filter(Boolean).length;

export const isValidEmail = (value = '') => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());

export const isValidPhone = (value = '') => /^\d{10}$/.test(String(value).replace(/\D/g, ''));

export const isValidWebsite = (value = '') =>
    /^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}([/?#]\S*)?$/i.test(String(value).trim());
