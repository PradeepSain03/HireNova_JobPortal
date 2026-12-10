import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import Navbar from '../shared/Navbar'
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { Camera, ExternalLink, Loader2, Save, Sparkles, Trash2, X } from 'lucide-react'
import AppliedJobTable from './AppliedJobTable'
import { useDispatch, useSelector } from 'react-redux'
import useApi from '@/hooks/useApi'
import { USER_API_END_POINT } from '@/utils/constant'
import { setUser } from '@/redux/authSlice'
import { toast } from 'sonner'
import useGetAppliedJobs from '@/hooks/useGetAppliedJobs'
import { useLocation } from 'react-router-dom'

/* ------------------------------- constants ------------------------------- */

const GENDER_OPTIONS = ['Male', 'Female', 'Other'];

const LANGUAGE_OPTIONS = [
    'Hindi',
    'English',
    'Bengali',
    'Tamil',
    'Telugu',
    'Marathi',
    'Gujarati',
    'Kannada',
    'Malayalam',
    'Punjabi',
];

const TYPE_OPTIONS = [
    'Student',
    'Fresher',
    'Working Professional',
    'Working Women Return from Break',
];

const STUDENT_CLASS_OPTIONS = ['10th', '12th', 'College'];

const FRESHER_EXPERIENCE_OPTIONS = ['0', '1', '2', '3'];

const MAX_AREAS_OF_INTEREST = 5;

const MAX_RESUMES = 3;
const MAX_RESUME_SIZE = 5 * 1024 * 1024;   // 5 MB per resume
const RESUME_EXTENSIONS = ['.pdf', '.doc', '.docx'];
const RESUME_MIME_TYPES = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
const RESUME_ACCEPT = '.pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

const CURRENTLY_LOOKING_FOR_OPTIONS = ['Internship', 'Job'];

const WORK_MODE_OPTIONS = ['In-Office', 'Work From Home', 'Hybrid'];

const PROFESSIONAL_TYPES = [
    'Fresher',
    'Working Professional',
    'Working Women Return from Break',
];

/* -------------------------------- helpers -------------------------------- */

const multiValue = (value) => {
    if (Array.isArray(value)) return value;
    if (!value) return [];
    return String(value).split(",").map((item) => item.trim()).filter(Boolean);
};

const buildInput = (user) => ({
    fullname: user?.fullname || "",
    lastName: user?.lastName || "",
    email: user?.email || "",
    phoneNumber: user?.phoneNumber || "",
    location: user?.profile?.location || "",
    gender: multiValue(user?.profile?.gender)[0] || "",
    languages: multiValue(user?.profile?.languages),
    userType: user?.profile?.userType || "",
    studentClass: user?.profile?.studentClass || "",
    collegeName: user?.profile?.collegeName || "",
    stream: user?.profile?.stream || "",
    startYear: user?.profile?.startYear || "",
    endYear: user?.profile?.endYear || "",
    experience: user?.profile?.experience || "",
    currentCompany: user?.profile?.currentCompany || "",
    designation: user?.profile?.designation || "",
    breakReason: user?.profile?.breakReason || "",
    breakDuration: user?.profile?.breakDuration || "",
    profilePhotoFile: null,
});

const STEP1_COMPARE_FIELDS = [
    'fullname',
    'lastName',
    'email',
    'phoneNumber',
    'location',
    'gender',
    'languages',
    'userType',
    'studentClass',
    'collegeName',
    'stream',
    'startYear',
    'endYear',
    'experience',
    'currentCompany',
    'designation',
    'breakReason',
    'breakDuration',
];

const getProfileResumes = (user) => {
    const savedResumes = Array.isArray(user?.profile?.resumes) ? user.profile.resumes : [];
    if (savedResumes.length > 0) return savedResumes;
    if (user?.profile?.resume) {
        return [{
            url: user.profile.resume,
            originalName: user.profile.resumeOriginalName || "Resume",
        }];
    }
    return [];
};

const formatFileSize = (size) => {
    if (!Number(size)) return "";
    return `${(Number(size) / (1024 * 1024)).toFixed(1)} MB`;
};

const postFormDataWithProgress = (url, formData, onProgress) => new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.withCredentials = true;

    xhr.upload.onprogress = (event) => {
        if (!event.lengthComputable) return;
        const percent = Math.min(Math.round((event.loaded / event.total) * 100), 100);
        onProgress(percent);
    };
    xhr.upload.onload = () => onProgress(100);

    xhr.onload = () => {
        let data = null;
        try {
            data = xhr.responseText ? JSON.parse(xhr.responseText) : null;
        } catch {
            data = xhr.responseText;
        }

        if (xhr.status >= 200 && xhr.status < 300) {
            resolve({ data });
        } else {
            const message = (data && (data.message || data.error)) || `Request failed with status ${xhr.status}`;
            reject(new Error(message));
        }
    };
    xhr.onerror = () => reject(new Error("Network error while uploading resumes."));
    xhr.ontimeout = () => reject(new Error("Resume upload timed out."));
    xhr.onabort = () => reject(new Error("Resume upload was cancelled."));

    xhr.send(formData);
});

const cloneStep1 = (value) => ({
    ...value,
    languages: Array.isArray(value?.languages) ? [...value.languages] : [],
    profilePhotoFile: value?.profilePhotoFile || null,
});

const cloneMoreDetails = (value) => ({
    areasOfInterest: Array.isArray(value?.areasOfInterest) ? [...value.areasOfInterest] : [],
    skills: Array.isArray(value?.skills) ? [...value.skills] : [],
    currentlyLookingFor: value?.currentlyLookingFor || "",
    workMode: value?.workMode || "",
});

const buildMoreDetails = (user) => ({
    areasOfInterest: multiValue(user?.profile?.areasOfInterest).slice(0, MAX_AREAS_OF_INTEREST),
    skills: multiValue(user?.profile?.skills),
    currentlyLookingFor: user?.profile?.currentlyLookingFor || "",
    workMode: user?.profile?.workMode || "",
});

const getInitials = (name = '') => {
    const initials = name
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('')
    return initials || 'U'
}

const isFilled = (value) => String(value ?? "").trim().length > 0;

/* ------------------------------ form pieces ------------------------------ */

const TextField = ({
    id,
    name,
    label,
    type = "text",
    value,
    onChange,
    placeholder = "",
    required = false,
    hint = "",
    autoComplete = "",
    className = "",
    readOnly = false,
}) => (
    <div className={`space-y-1.5 ${className}`}>
        <Label htmlFor={id}>
            {label}
            {required ? <span className="text-destructive"> *</span> : null}
        </Label>
        <Input
            id={id}
            name={name}
            type={type}
            value={value ?? ""}
            onChange={onChange}
            placeholder={placeholder}
            required={required}
            autoComplete={autoComplete}
            readOnly={readOnly}
            className="h-11 rounded-xl border-border/70 bg-background/80 px-3.5 shadow-sm transition-all focus-visible:ring-4 focus-visible:ring-primary/10"
        />
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
);

TextField.propTypes = {
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    type: PropTypes.string,
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    onChange: PropTypes.func.isRequired,
    placeholder: PropTypes.string,
    required: PropTypes.bool,
    hint: PropTypes.string,
    autoComplete: PropTypes.string,
    className: PropTypes.string,
    readOnly: PropTypes.bool,
};

const TextAreaField = ({ id, name, label, value, onChange, placeholder = "", required = false, className = "" }) => (
    <div className={`space-y-1.5 ${className}`}>
        <Label htmlFor={id}>
            {label}
            {required ? <span className="text-destructive"> *</span> : null}
        </Label>
        <textarea
            id={id}
            name={name}
            value={value ?? ""}
            onChange={onChange}
            placeholder={placeholder}
            required={required}
            rows={4}
            className="flex min-h-[110px] w-full rounded-xl border border-border/70 bg-background/80 px-3.5 py-3 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-50"
        />
    </div>
);

TextAreaField.propTypes = {
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    value: PropTypes.string,
    onChange: PropTypes.func.isRequired,
    placeholder: PropTypes.string,
    required: PropTypes.bool,
    className: PropTypes.string,
};

const Section = ({ title, description, children }) => (
    <section className="group rounded-3xl border border-border/70 bg-card/95 p-5 shadow-sm ring-1 ring-foreground/[0.03] backdrop-blur-xl transition-shadow duration-300 hover:shadow-md sm:p-7">
        <div className="mb-6 flex items-start justify-between gap-3">
            <div>
                <h2 className="text-base font-semibold tracking-tight text-foreground">{title}</h2>
                {description ? <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{description}</p> : null}
            </div>
            <span className="mt-1 hidden h-2 w-2 rounded-full bg-primary/50 shadow-sm sm:block" aria-hidden="true" />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">{children}</div>
    </section>
);

Section.propTypes = {
    title: PropTypes.string.isRequired,
    description: PropTypes.string,
    children: PropTypes.node.isRequired,
};

const ChoiceGroup = ({ name, label, value = "", options, onSelect, multiple = false, required = false, className = "" }) => {
    const selectedValues = multiple
        ? (Array.isArray(value) ? value : multiValue(value))
        : value;

    const isSelected = (option) => (
        multiple
            ? selectedValues.includes(option)
            : selectedValues === option
    );

    const handleSelect = (option) => {
        if (!multiple) {
            onSelect(name, option);
            return;
        }
        const nextValues = isSelected(option)
            ? selectedValues.filter((item) => item !== option)
            : [...selectedValues, option];
        onSelect(name, nextValues);
    };

    return (
        <div className={`space-y-1.5 ${className}`}>
            <Label>
                {label}
                {required ? <span className="text-destructive"> *</span> : null}
            </Label>
            <div
                className="flex flex-wrap gap-2 mt-2"
                role={multiple ? "group" : "radiogroup"}
                aria-label={label}
                aria-required={required || undefined}
            >
                {options.map((option) => {
                    const selected = isSelected(option);
                    return (
                        <button
                            key={option}
                            type="button"
                            role={multiple ? undefined : "radio"}
                            aria-pressed={multiple ? selected : undefined}
                            aria-checked={multiple ? undefined : selected}
                            onClick={() => handleSelect(option)}
                            className={`rounded-full border px-3.5 py-2 text-sm font-medium transition-all duration-200 motion-safe:hover:-translate-y-0.5 ${
                                selected
                                    ? "border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                                    : "border-border/70 bg-background/80 text-muted-foreground hover:border-primary/50 hover:bg-primary/5 hover:text-foreground hover:shadow-sm"
                            }`}
                        >
                            {option}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

ChoiceGroup.propTypes = {
    name: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),
    options: PropTypes.arrayOf(PropTypes.string).isRequired,
    onSelect: PropTypes.func.isRequired,
    multiple: PropTypes.bool,
    required: PropTypes.bool,
    className: PropTypes.string,
};

/* --------------------------------- page ---------------------------------- */

const Profile = () => {
    useGetAppliedJobs();
    const location = useLocation();
    const [mode, setMode] = useState(location.state?.startEditing ? 'editing' : 'viewing'); // viewing | editing
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState(1);
    const [reviewState, setReviewState] = useState('form'); // form | review | editing
    const {user} = useSelector(store=>store.auth);
    const [input, setInput] = useState(() => buildInput(user));
    const [originalStep1, setOriginalStep1] = useState(() => cloneStep1(buildInput(user)));
    const [moreDetails, setMoreDetails] = useState(() => buildMoreDetails(user));
    const [originalMoreDetails, setOriginalMoreDetails] = useState(() => cloneMoreDetails(buildMoreDetails(user)));
    const [resumeFiles, setResumeFiles] = useState([]);   // Pending PDF / DOC / DOCX uploads (max 3 total, 5 MB each)
    const [resumeUploading, setResumeUploading] = useState(false);
    const [resumeUploadProgress, setResumeUploadProgress] = useState(0);   // Real-time percentage 0–100
    const [deletingSavedResumeIndex, setDeletingSavedResumeIndex] = useState(null);   // Which saved resume is being removed
    const [photoPreview, setPhotoPreview] = useState(user?.profile?.profilePhoto || "");
    const dispatch = useDispatch();
    const api = useApi();

    // Area-of-interest search
    const [searchTerm, setSearchTerm] = useState("");
    const [suggestions, setSuggestions] = useState([]);
    const [suggestionsLoading, setSuggestionsLoading] = useState(false);
    const [searchError, setSearchError] = useState("");

    // Skill search + multi-select
    const [skillSearchTerm, setSkillSearchTerm] = useState("");
    const [skillSuggestions, setSkillSuggestions] = useState([]);
    const [skillSuggestionsLoading, setSkillSuggestionsLoading] = useState(false);
    const [skillSearchError, setSkillSearchError] = useState("");

    useEffect(() => {
        setInput(buildInput(user));
        setMoreDetails(buildMoreDetails(user));
        setPhotoPreview(user?.profile?.profilePhoto || "");
    }, [user]);

    const changeEventHandler = (e) => {
        const { name, value } = e.target;
        setInput((prev) => ({ ...prev, [name]: value }));
    }
    const setFieldValue = (name, value) => {
        setInput((prev) => ({ ...prev, [name]: value }));
    }

    const setMoreDetailsField = (name, value) => {
        setMoreDetails((prev) => ({ ...prev, [name]: value }));
    }

    // Search real values in the database (job requirements, skills and saved interests).
    useEffect(() => {
        const query = searchTerm.trim();
        if (!query) {
            setSuggestions([]);
            setSearchError("");
            return;
        }

        let cancelled = false;
        const timer = setTimeout(async () => {
            try {
                setSuggestionsLoading(true);
                setSearchError("");
                const res = await api.get(
                    `${USER_API_END_POINT}/profile/interests/search`,
                    { query: { q: query } },
                );
                if (!cancelled) setSuggestions(res.data.suggestions || []);
            } catch (error) {
                if (!cancelled) {
                    setSuggestions([]);
                    setSearchError(error.message || "Unable to search interests.");
                }
            } finally {
                if (!cancelled) setSuggestionsLoading(false);
            }
        }, 250);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [api, searchTerm]);

    // Search active skills in the dedicated `skills` database collection.
    useEffect(() => {
        const query = skillSearchTerm.trim();
        if (!query) {
            setSkillSuggestions([]);
            setSkillSearchError("");
            return;
        }

        let cancelled = false;
        const timer = setTimeout(async () => {
            try {
                setSkillSuggestionsLoading(true);
                setSkillSearchError("");
                const res = await api.get(
                    `${USER_API_END_POINT}/profile/skills/search`,
                    { query: { q: query } },
                );
                if (!cancelled) setSkillSuggestions(res.data.suggestions || []);
            } catch (error) {
                if (!cancelled) {
                    setSkillSuggestions([]);
                    setSkillSearchError(error.message || "Unable to search skills.");
                }
            } finally {
                if (!cancelled) setSkillSuggestionsLoading(false);
            }
        }, 250);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [api, skillSearchTerm]);

    const selectInterest = (value) => {
        const interest = String(value || "").trim();
        if (!interest) return;

        setMoreDetails((prev) => {
            if (prev.areasOfInterest.length >= MAX_AREAS_OF_INTEREST) {
                toast.error("You can select up to 5 areas of interest.");
                return prev;
            }
            if (prev.areasOfInterest.some((item) => item.toLowerCase() === interest.toLowerCase())) return prev;
            return { ...prev, areasOfInterest: [...prev.areasOfInterest, interest] };
        });
        setSearchTerm("");
        setSuggestions([]);
    }

    const removeInterest = (value) => {
        setMoreDetails((prev) => ({
            ...prev,
            areasOfInterest: prev.areasOfInterest.filter((item) => item !== value),
        }));
    }

    const visibleSuggestions = suggestions.filter((suggestion) => (
        !moreDetails.areasOfInterest.some((item) => item.toLowerCase() === String(suggestion).toLowerCase())
    ));

    const selectSkill = (value) => {
        const skill = String(value || "").trim();
        if (!skill) return;

        setMoreDetails((prev) => {
            if (prev.skills.some((item) => item.toLowerCase() === skill.toLowerCase())) return prev;
            return { ...prev, skills: [...prev.skills, skill] };
        });
        setSkillSearchTerm("");
        setSkillSuggestions([]);
    }

    const removeSkill = (value) => {
        setMoreDetails((prev) => ({
            ...prev,
            skills: prev.skills.filter((item) => item !== value),
        }));
    }

    const visibleSkillSuggestions = skillSuggestions.filter((suggestion) => (
        !moreDetails.skills.some((item) => item.toLowerCase() === String(suggestion).toLowerCase())
    ));

    const profilePhotoChangeHandler = (e) => {
        const file = e.target.files?.[0];
        setInput((prev) => ({ ...prev, profilePhotoFile: file || null }))
        if (file) setPhotoPreview(URL.createObjectURL(file));
        else setPhotoPreview(user?.profile?.profilePhoto || "");
    }

    const profileResumes = getProfileResumes(user);
    const totalResumes = profileResumes.length + resumeFiles.length;

    const type = input.userType;
    const showProfessionalDetails = PROFESSIONAL_TYPES.includes(type);
    const showCollegeDetails = type === 'Student'
        ? input.studentClass === 'College'
        : showProfessionalDetails;
    const isWorkingWomenReturn = type === 'Working Women Return from Break';

    const fail = (message) => {
        toast.error(message);
        return false;
    };

    const requireText = (field, message) => {
        if (!isFilled(input[field])) return fail(message);
        return true;
    };

    const hasStep1Changes = () => {
        if (input.profilePhotoFile) return true;

        return STEP1_COMPARE_FIELDS.some((field) => {
            const originalValue = originalStep1[field];
            const currentValue = input[field];

            if (Array.isArray(originalValue) || Array.isArray(currentValue)) {
                return JSON.stringify(originalValue || []) !== JSON.stringify(currentValue || []);
            }
            return (originalValue ?? "") !== (currentValue ?? "");
        });
    };

    const submitPersonalDetails = async (e) => {
        e.preventDefault();

        if (!requireText('fullname', "First name is required.")) return;
        if (!requireText('email', "Email is required.")) return;
        if (!requireText('phoneNumber', "Contact number is required.")) return;
        if (!requireText('location', "Current city is required.")) return;
        if (!requireText('gender', "Please select your gender.")) return;
        if (!Array.isArray(input.languages) || input.languages.length === 0) {
            fail("Please select at least one language.");
            return;
        }
        if (!requireText('userType', "Please select a type.")) return;

        if (type === 'Student') {
            if (!requireText('studentClass', "Please select your class.")) return;
        }

        if (showCollegeDetails) {
            if (!requireText('collegeName', "College name is required.")) return;
            if (!requireText('stream', "Stream is required.")) return;
            if (!requireText('startYear', "College start year is required.")) return;
            if (!requireText('endYear', "College end year is required.")) return;
        }

        if (showProfessionalDetails) {
            if (!requireText('experience', "Experience is required.")) return;
            if (type === 'Fresher' && !FRESHER_EXPERIENCE_OPTIONS.includes(String(input.experience))) {
                fail("Please select experience: 0, 1, 2, or 3.");
                return;
            }
            if (!requireText('currentCompany', "Company name is required.")) return;
            if (!requireText('designation', "Role is required.")) return;
        }

        if (isWorkingWomenReturn) {
            if (!requireText('breakReason', "Break reason is required.")) return;
            if (!requireText('breakDuration', "Break duration is required.")) return;
        }

        // Unchanged Step 1: don't call the API; just continue to More Details.
        if (!hasStep1Changes()) {
            setReviewState('form');
            
            setOriginalMoreDetails(cloneMoreDetails(moreDetails));
            setStep(2);
            return;
        }

        const formData = new FormData();
        formData.append("fullname", input.fullname.trim());
        formData.append("lastName", input.lastName?.trim() || "");
        formData.append("email", input.email.trim());
        formData.append("phoneNumber", String(input.phoneNumber).trim());
        formData.append("location", input.location.trim());
        formData.append("gender", input.gender);
        formData.append("languages", input.languages.join(","));
        formData.append("userType", input.userType);

        if (type === 'Student') {
            formData.append("studentClass", input.studentClass);
        }

        if (showCollegeDetails) {
            formData.append("collegeName", input.collegeName.trim());
            formData.append("stream", input.stream.trim());
            formData.append("startYear", String(input.startYear).trim());
            formData.append("endYear", String(input.endYear).trim());
        }

        if (showProfessionalDetails) {
            formData.append("experience", String(input.experience).trim());
            formData.append("currentCompany", input.currentCompany.trim());
            formData.append("designation", input.designation.trim());
        }

        if (isWorkingWomenReturn) {
            formData.append("breakReason", input.breakReason.trim());
            formData.append("breakDuration", input.breakDuration.trim());
        }

        if (input.profilePhotoFile) formData.append("profilePhoto", input.profilePhotoFile);

        try {
            setLoading(true);
            const res = await api.post(`${USER_API_END_POINT}/profile/update`, formData);
            if (res.data.success) {
                dispatch(setUser(res.data.user));
                setOriginalStep1(cloneStep1({ ...input, profilePhotoFile: null }));
                setReviewState('form');
                   // Confirm personal details, then collect more details.
                setOriginalMoreDetails(cloneMoreDetails(moreDetails));   // Step 2 starts from its already-saved values.
                setStep(2);
                toast.success(res.data.message);
            }
        } catch (error) {
            toast.error(error.message || "Failed to update profile");
        } finally{
            setLoading(false);
        }
    }

    const hasCoreMoreDetailsChanges = () => {
        return (
            JSON.stringify(originalMoreDetails.areasOfInterest || []) !== JSON.stringify(moreDetails.areasOfInterest || [])
            || JSON.stringify(originalMoreDetails.skills || []) !== JSON.stringify(moreDetails.skills || [])
            || (originalMoreDetails.currentlyLookingFor || "") !== (moreDetails.currentlyLookingFor || "")
            || (originalMoreDetails.workMode || "") !== (moreDetails.workMode || "")
        );
    };

    const hasMoreDetailsChanges = () => hasCoreMoreDetailsChanges() || resumeFiles.length > 0;

    const closeEditing = () => {
        setMode('viewing');
        setStep(1);
        setReviewState('form');
        setResumeFiles([]);
        setResumeUploading(false);
        setResumeUploadProgress(0);
    };

    const resumeChangeHandler = async (e) => {
        const selectedFiles = Array.from(e.target.files || []);
        const inputElement = e.target;
        if (selectedFiles.length === 0) return;

        if (resumeUploading || loading || deletingSavedResumeIndex !== null) {
            inputElement.value = "";
            return;
        }

        const validFiles = [];
        let invalidFileMessage = "";

        for (const file of selectedFiles) {
            const extension = file.name.includes(".")
                ? `.${file.name.split(".").pop().toLowerCase()}`
                : "";
            const mimeType = (file.type || "").toLowerCase();

            if (!RESUME_EXTENSIONS.includes(extension)) {
                invalidFileMessage = "Only PDF, DOC, and DOCX resume files are allowed.";
                continue;
            }
            if (mimeType && !RESUME_MIME_TYPES.includes(mimeType)) {
                invalidFileMessage = "Unsupported resume file type.";
                continue;
            }
            if (file.size > MAX_RESUME_SIZE) {
                invalidFileMessage = `Each resume must be 5 MB or smaller. “${file.name}” is too large.`;
                continue;
            }
            validFiles.push(file);
        }

        if (invalidFileMessage) toast.error(invalidFileMessage);

        if (validFiles.length === 0) {
            inputElement.value = "";
            return;
        }

        const remainingSlots = Math.max(MAX_RESUMES - profileResumes.length - resumeFiles.length, 0);
        if (remainingSlots === 0) {
            toast.error("You can have up to 3 resumes.");
            inputElement.value = "";
            return;
        }

        let filesToUpload = validFiles;
        if (validFiles.length > remainingSlots) {
            toast.error(`Only ${remainingSlots} resume slot${remainingSlots === 1 ? "" : "s"} remaining.`);
            filesToUpload = validFiles.slice(0, remainingSlots);
        }

        setResumeFiles(filesToUpload);   // in-flight selections shown with progress
        inputElement.value = "";         // allow choosing again after removal/retry

        try {
            setResumeUploading(true);
            setResumeUploadProgress(0);

            const resumeFormData = new FormData();
            filesToUpload.forEach((file) => resumeFormData.append("resumes", file));

            const resumeRes = await postFormDataWithProgress(
                `${USER_API_END_POINT}/profile/resumes`,
                resumeFormData,
                (percent) => setResumeUploadProgress(percent),
            );
            if (!resumeRes.data.success) throw new Error(resumeRes.data.message || "Failed to upload resumes");

            dispatch(setUser(resumeRes.data.user));
            setResumeUploadProgress(100);
            toast.success(resumeRes.data.message || "Resume upload complete.");
        } catch (error) {
            setResumeUploadProgress(0);
            toast.error(error.message || "Failed to upload resumes.");
        } finally {
            setResumeUploading(false);
            setResumeFiles([]);
        }
    }

    const removeResume = (resumeIndex) => {
        if (resumeUploading) return;
        setResumeFiles((prev) => prev.filter((_, index) => index !== resumeIndex));
    }

    const deleteSavedResume = async (resumeIndex) => {
        if (resumeUploading || loading || deletingSavedResumeIndex !== null) return;

        const resumeName = profileResumes[resumeIndex]?.originalName
            || profileResumes[resumeIndex]?.name
            || `Resume ${resumeIndex + 1}`;

        try {
            setDeletingSavedResumeIndex(resumeIndex);

            const res = await api.delete(`${USER_API_END_POINT}/profile/resumes/${resumeIndex}`);
            if (!res.data.success) throw new Error(res.data.message || "Failed to remove resume");

            dispatch(setUser(res.data.user));
            toast.success(res.data.message || `Removed "${resumeName}".`);
        } catch (error) {
            toast.error(error.message || "Failed to remove resume.");
        } finally {
            setDeletingSavedResumeIndex(null);
        }
    }

    const submitMoreDetails = async (e) => {
        e.preventDefault();

        // Never allow duplicate submission while profile data or resumes are uploading.
        if (loading || resumeUploading) return;

        if (moreDetails.areasOfInterest.length === 0) {
            fail("Please select at least one area of interest.");
            return;
        }
        if (moreDetails.areasOfInterest.length > MAX_AREAS_OF_INTEREST) {
            fail("You can select up to 5 areas of interest.");
            return;
        }
        if (!moreDetails.currentlyLookingFor) {
            fail("Please choose what you are currently looking for.");
            return;
        }
        if (!moreDetails.workMode) {
            fail("Please select a work mode.");
            return;
        }
        if (totalResumes < 1) {
            fail("Upload at least one resume (PDF, DOC, or DOCX).");
            return;
        }
        if (totalResumes > MAX_RESUMES) {
            fail("You can have up to 3 resumes.");
            return;
        }

        // One Step 2 action: changed entries call API; unchanged entries just close + view.
        if (!hasMoreDetailsChanges()) {
            closeEditing();
            return;
        }

        const coreDetailsChanged = hasCoreMoreDetailsChanges();
        let successMessage = "Step 2 details saved.";

        try {
            setLoading(true);

            if (coreDetailsChanged) {
                const formData = new FormData();
                formData.append("areasOfInterest", moreDetails.areasOfInterest.join(","));
                formData.append("skills", moreDetails.skills.join(","));
                formData.append("currentlyLookingFor", moreDetails.currentlyLookingFor);
                formData.append("workMode", moreDetails.workMode);

                const res = await api.post(`${USER_API_END_POINT}/profile/update`, formData);
                if (!res.data.success) throw new Error(res.data.message || "Failed to save details");
                dispatch(setUser(res.data.user));
                successMessage = res.data.message || successMessage;
            }

            setOriginalMoreDetails(cloneMoreDetails(moreDetails));
            closeEditing();   // Final view shows every saved detail read-only.
            toast.success(successMessage);
        } catch (error) {
            setResumeUploadProgress(0);   // allow retry after a failed upload
            toast.error(error.message || "Failed to save details");
        } finally{
            setLoading(false);
            setResumeUploading(false);
        }
    }

    const roleLabel = user?.role === 'recruiter' ? 'Recruiter' : 'Student';

    const startEditing = () => {
        const freshStep1 = cloneStep1(buildInput(user));
        setInput(freshStep1);
        setOriginalStep1(cloneStep1(freshStep1));   // Compare against saved Step 1 values.
        const freshMoreDetails = cloneMoreDetails(buildMoreDetails(user));
        setMoreDetails(freshMoreDetails);
        setOriginalMoreDetails(cloneMoreDetails(freshMoreDetails));   // Compare against saved Step 2 values.
        setResumeFiles([]);
        setMode('editing');
        setStep(1);             // Editing always starts at Personal Details...
        setReviewState('form');
    };

    const displayReviewValue = (value) => {
        if (Array.isArray(value)) return value.length ? value.join(", ") : "Not provided";
        return isFilled(value) ? String(value).trim() : "Not provided";
    };

    const reviewFields = [
        { label: "First Name", value: input.fullname },
        { label: "Last Name", value: input.lastName },
        { label: "Email", value: input.email },
        { label: "Contact Number", value: input.phoneNumber },
        { label: "Current City", value: input.location },
        { label: "Gender", value: input.gender },
        { label: "Languages Known", value: input.languages },
        { label: "Type", value: input.userType },
        { label: "Account Role", value: roleLabel },
        ...(type === 'Student' ? [
            { label: "Class", value: input.studentClass },
        ] : []),
        ...(showCollegeDetails ? [
            { label: "College Name", value: input.collegeName },
            { label: "Stream", value: input.stream },
            { label: "College Start Year", value: input.startYear },
            { label: "College End Year", value: input.endYear },
        ] : []),
        ...(showProfessionalDetails ? [
            { label: "Experience (years)", value: input.experience },
            { label: "Company Name", value: input.currentCompany },
            { label: "Role", value: input.designation },
        ] : []),
    ];

    if (isWorkingWomenReturn) {
        reviewFields.push(
            { label: "Break Reason", value: input.breakReason },
            { label: "Break Duration", value: input.breakDuration },
        );
    }

    reviewFields.push({
        label: "Profile Picture",
        value: input.profilePhotoFile?.name || (photoPreview ? "Uploaded / current picture" : ""),
    });

    const moreReviewFields = [
        { label: "Skills", value: moreDetails.skills },
        { label: "Area(s) of Interest", value: moreDetails.areasOfInterest },
        { label: "Currently Looking For", value: moreDetails.currentlyLookingFor },
        { label: "Work Mode", value: moreDetails.workMode },
    ];

    return (
        <div className="relative min-h-screen overflow-hidden bg-gradient-to-b from-primary/[0.06] via-background to-accent/[0.04]">
            {/* soft ambient lighting; no content or layout impact */}
            <div className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-80 bg-gradient-to-b from-primary/10 to-transparent blur-3xl" aria-hidden="true" />
            <Navbar />
            <main className="relative z-10 mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
                {/* ------------------------------ header ------------------------------ */}
                <section className="relative mb-8 overflow-hidden rounded-3xl border border-border/70 bg-card/90 p-5 shadow-lg shadow-primary/[0.04] backdrop-blur-xl sm:p-7">
                    <div className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-primary/10 blur-3xl" aria-hidden="true" />
                    <div className="pointer-events-none absolute -bottom-24 left-1/3 h-40 w-40 rounded-full bg-accent/10 blur-3xl" aria-hidden="true" />
                    <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 flex-1">
                            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                                {mode === 'viewing' ? "Profile overview" : `Step ${step} of 2`}
                            </div>
                            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                                {mode === 'viewing' ? "Personal Details" : step === 1 ? "Personal Details" : "More Details"}
                            </h1>
                            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                                {mode === 'viewing' ? (
                                    "Your complete profile, beautifully organized. Click Edit to make changes."
                                ) : step === 1 ? (
                                    <>
                                        Tell us a little about yourself. Fields marked with <span className="text-destructive">*</span> are required;
                                        profile picture is recommended.
                                    </>
                                ) : (
                                    "Add your interests, skills, preferences, and work style."
                                )}
                            </p>
                        </div>
                        <div className="flex items-center gap-3 rounded-2xl border border-border/70 bg-background/70 p-3 shadow-sm backdrop-blur sm:min-w-52">
                            <Avatar className="h-14 w-14 ring-4 ring-primary/10 shadow-sm">
                                <AvatarImage src={photoPreview} alt={user?.fullname || "profile"} />
                                <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                                    {getInitials(user?.fullname || input.fullname)}
                                </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold text-foreground">
                                    {[user?.fullname || input.fullname, input.lastName].filter(Boolean).join(" ") || "Your name"}
                                </p>
                                <p className="truncate text-xs text-muted-foreground">{user?.email || input.email}</p>
                                <p className="mt-1 inline-flex rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">{roleLabel}</p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* --------------------- viewing OR two-step editing --------------------- */}

                {mode === 'viewing' ? (
                    <section className="overflow-hidden rounded-3xl border border-border/70 bg-card/95 p-5 shadow-lg shadow-primary/[0.04] backdrop-blur-xl sm:p-8" aria-label="All profile details in view mode">
                        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <p className="text-sm font-semibold text-primary">Profile</p>
                                <h2 className="mt-1 text-xl font-bold tracking-tight text-foreground">All details</h2>
                                <p className="mt-1 text-sm text-muted-foreground">View your saved information. Click Edit to make changes.</p>
                            </div>
                            <Button type="button" variant="outline" onClick={startEditing} className="w-full rounded-xl sm:w-auto">
                                Edit
                            </Button>
                        </div>

                        <div className="mb-5 flex items-center gap-4 rounded-2xl border border-border/70 bg-gradient-to-r from-primary/5 to-accent/5 p-4">
                            {photoPreview ? (
                                <Avatar className="h-16 w-16">
                                    <AvatarImage src={photoPreview} alt="profile" />
                                    <AvatarFallback>{getInitials(input.fullname)}</AvatarFallback>
                                </Avatar>
                            ) : (
                                <span className="flex h-16 w-16 items-center justify-center rounded-full border border-dashed border-border text-muted-foreground">
                                    <Camera className="h-5 w-5" aria-hidden="true" />
                                </span>
                            )}
                            <div>
                                <p className="font-medium text-foreground">
                                    {[input.fullname, input.lastName].filter(Boolean).join(" ") || "Your name"}
                                </p>
                                <p className="text-sm text-muted-foreground">{input.email}</p>
                                <p className="text-xs text-muted-foreground">{roleLabel}</p>
                            </div>
                        </div>

                        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {[...reviewFields, ...moreReviewFields].map((field) => (
                                <div key={field.label} className="rounded-2xl border border-border/70 bg-background/70 p-4 shadow-sm transition-all duration-200 hover:border-primary/40 hover:bg-primary/[0.03] hover:shadow-md motion-safe:hover:-translate-y-0.5">
                                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{field.label}</dt>
                                    <dd className="mt-2 break-words text-sm font-medium leading-relaxed text-foreground">{displayReviewValue(field.value)}</dd>
                                </div>
                            ))}
                        </dl>

                        {/* --------------------------- saved resume view --------------------------- */}
                        <section className="mt-6 overflow-hidden rounded-2xl border border-border/70 bg-background/70 shadow-sm" aria-labelledby="resume-view-title">
                            <div className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-3">
                                <h3 id="resume-view-title" className="text-sm font-semibold text-foreground">Resume View</h3>
                                <span className="rounded-full bg-primary/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-primary">
                                    {profileResumes.length}/{MAX_RESUMES}
                                </span>
                            </div>

                            {profileResumes.length > 0 ? (
                                <ul className="divide-y divide-border/70">
                                    {profileResumes.map((resume, index) => {
                                        const name = resume.originalName || resume.name || `Resume ${index + 1}`;
                                        return (
                                            <li key={resume.url || name} className="flex items-center justify-between gap-3 px-4 py-3">
                                                <div className="min-w-0 flex-1">
                                                    {resume.url ? (
                                                        <a href={resume.url} target="_blank" rel="noopener noreferrer" className="block truncate text-sm font-medium text-foreground hover:text-primary hover:underline">
                                                            {name}
                                                        </a>
                                                    ) : <span className="block truncate text-sm font-medium text-foreground">{name}</span>}
                                                    <p className="mt-1 text-[11px] text-muted-foreground">
                                                        Saved{formatFileSize(resume.size) ? ` · ${formatFileSize(resume.size)}` : ""}
                                                    </p>
                                                </div>
                                                <div className="flex shrink-0 items-center gap-2">
                                                    {resume.url ? (
                                                        <a
                                                            href={resume.url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
                                                            aria-label={`View ${name} in browser`}
                                                            title={`View ${name} in browser`}
                                                        >
                                                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                                            <span>View</span>
                                                        </a>
                                                    ) : null}
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            ) : (
                                <p className="px-4 py-5 text-center text-xs text-muted-foreground">No resumes uploaded. Click Edit to add PDF, DOC, or DOCX resumes.</p>
                            )}
                        </section>
                    </section>
                ) : (
                    <>
                        <div className="mb-5 rounded-3xl border border-border/70 bg-card/90 p-4 shadow-sm backdrop-blur-xl">
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wide text-primary">Step {step} of 2</p>
                                    <p className="mt-0.5 text-sm font-medium text-foreground">{step === 1 ? "Personal Details" : "More Details"}</p>
                                </div>
                                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">{Math.round((step / 2) * 100)}%</span>
                            </div>
                            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-label="Form progress">
                                <div className="h-full rounded-full bg-gradient-to-r from-primary to-secondary transition-all duration-500" style={{ width: `${(step / 2) * 100}%` }} />
                            </div>
                            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                                <span className={`rounded-full px-3 py-1.5 text-center font-medium ${step >= 1 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>1 · Personal</span>
                                <span className={`rounded-full px-3 py-1.5 text-center font-medium ${step >= 2 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>2 · More details</span>
                            </div>
                        </div>

                        {step === 1 ? (
                    reviewState === 'review' ? (
                        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-8" aria-label="Review personal details">
                            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <p className="text-sm font-semibold text-primary">Review</p>
                                    <h2 className="mt-1 text-xl font-bold text-foreground">Check your details</h2>
                                    <p className="mt-1 text-sm text-muted-foreground">View everything before continuing, or edit any field.</p>
                                </div>
                                <Button type="button" variant="outline" onClick={() => setReviewState('editing')} className="w-full sm:w-auto">
                                    Edit
                                </Button>
                            </div>

                            <div className="mb-5 flex items-center gap-4 rounded-xl border border-border bg-muted/30 p-4">
                                {photoPreview ? (
                                    <Avatar className="h-16 w-16">
                                        <AvatarImage src={photoPreview} alt="profile preview" />
                                        <AvatarFallback>{getInitials(input.fullname)}</AvatarFallback>
                                    </Avatar>
                                ) : (
                                    <span className="flex h-16 w-16 items-center justify-center rounded-full border border-dashed border-border text-muted-foreground">
                                        <Camera className="h-5 w-5" aria-hidden="true" />
                                    </span>
                                )}
                                <div>
                                    <p className="font-medium text-foreground">
                                        {[input.fullname, input.lastName].filter(Boolean).join(" ") || "Your name"}
                                    </p>
                                    <p className="text-sm text-muted-foreground">{input.email}</p>
                                </div>
                            </div>

                            <dl className="grid gap-3 sm:grid-cols-2">
                                {reviewFields.map((field) => (
                                    <div key={field.label} className="rounded-xl border border-border p-3">
                                        <dt className="text-xs font-medium text-muted-foreground">{field.label}</dt>
                                        <dd className="mt-1 break-words text-sm font-medium text-foreground">{displayReviewValue(field.value)}</dd>
                                    </div>
                                ))}
                            </dl>
                        </section>
                    ) : (
                <form id="personal-details-form" noValidate onSubmit={submitPersonalDetails} className="scroll-mt-24 space-y-7">
                    <Section title="Personal Information" description="Your basic details and contact information.">
                        {/* Profile picture (recommended) */}
                        <div className="space-y-3 sm:col-span-2">
                            <Label htmlFor="profilePhoto">Profile Picture <span className="text-xs font-normal text-muted-foreground">(Recommended)</span></Label>
                            <div className="flex flex-col gap-4 rounded-2xl border border-dashed border-primary/30 bg-primary/[0.03] p-4 sm:flex-row sm:items-center">
                                <Avatar className="h-20 w-20 ring-4 ring-primary/10">
                                    <AvatarImage src={photoPreview} alt="profile preview" />
                                    <AvatarFallback className="bg-primary/10 text-primary">
                                        <Camera className="h-6 w-6" aria-hidden="true" />
                                    </AvatarFallback>
                                </Avatar>
                                <div className="flex-1 space-y-1.5">
                                    <Input
                                        id="profilePhoto"
                                        name="profilePhoto"
                                        type="file"
                                        accept="image/*"
                                        onChange={profilePhotoChangeHandler}
                                        className="cursor-pointer rounded-xl text-sm"
                                    />
                                    <p className="text-xs text-muted-foreground">A clear photo helps your profile stand out. PNG, JPG or WEBP recommended.</p>
                                </div>
                            </div>
                        </div>

                        <TextField
                            id="fullname"
                            name="fullname"
                            label="First Name"
                            value={input.fullname}
                            onChange={changeEventHandler}
                            placeholder="John"
                            required
                            autoComplete="given-name"
                        />
                        <TextField
                            id="lastName"
                            name="lastName"
                            label="Last Name"
                            value={input.lastName}
                            onChange={changeEventHandler}
                            placeholder="Doe"
                            hint="Optional"
                            autoComplete="family-name"
                        />
                        <TextField
                            id="email"
                            name="email"
                            type="email"
                            label="Email"
                            value={input.email}
                            onChange={changeEventHandler}
                            placeholder="patel@gmail.com"
                            required
                            autoComplete="email"
                            hint="Filled from your signup email."
                        />
                        <TextField
                            id="phoneNumber"
                            name="phoneNumber"
                            label="Contact Number"
                            value={input.phoneNumber}
                            onChange={changeEventHandler}
                            placeholder="8080808080"
                            required
                            autoComplete="tel"
                        />
                        <TextField
                            id="location"
                            name="location"
                            label="Current City"
                            value={input.location}
                            onChange={changeEventHandler}
                            placeholder="Pune"
                            required
                            autoComplete="address-level2"
                        />

                        <ChoiceGroup
                            name="gender"
                            label="Gender"
                            value={input.gender}
                            options={GENDER_OPTIONS}
                            onSelect={setFieldValue}
                            required
                        />
                        <ChoiceGroup
                            name="languages"
                            label="Languages Known"
                            value={input.languages}
                            options={LANGUAGE_OPTIONS}
                            onSelect={setFieldValue}
                            multiple
                            required
                            className="sm:col-span-2"
                        />
                        <p className="-mt-2 text-xs text-muted-foreground sm:col-span-2">Select all that apply. Choose up to 10.</p>
                    </Section>

                    <Section title="Background" description="Choose the option that best describes you. Only relevant fields are shown.">
                        <ChoiceGroup
                            name="userType"
                            label="Type"
                            value={input.userType}
                            options={TYPE_OPTIONS}
                            onSelect={setFieldValue}
                            required
                            className="sm:col-span-2"
                        />

                        {/* ------------------------------ STUDENT ------------------------------ */}
                        {type === 'Student' ? (
                            <>
                                <ChoiceGroup
                                    name="studentClass"
                                    label="Class"
                                    value={input.studentClass}
                                    options={STUDENT_CLASS_OPTIONS}
                                    onSelect={setFieldValue}
                                    required
                                    className="sm:col-span-2"
                                />
                            </>
                        ) : null}

                        {/* ------------------------------ FRESHER ------------------------------ */}
                        {type === 'Fresher' ? (
                            <ChoiceGroup
                                name="experience"
                                label="Experience (years)"
                                value={String(input.experience)}
                                options={FRESHER_EXPERIENCE_OPTIONS}
                                onSelect={setFieldValue}
                                required
                                className="sm:col-span-2"
                            />
                        ) : null}

                        {/* ---------------------- WORKING PROFESSIONAL ---------------------- */}
                        {type === 'Working Professional' ? (
                            <TextField
                                id="experience"
                                name="experience"
                                type="number"
                                label="Experience (years)"
                                value={input.experience}
                                onChange={changeEventHandler}
                                placeholder="e.g. 2"
                                required
                                className="sm:col-span-2"
                            />
                        ) : null}

                        {/* ------------------- WORKING WOMEN RETURN FROM BREAK ------------------- */}
                        {isWorkingWomenReturn ? (
                            <TextField
                                id="experience"
                                name="experience"
                                type="number"
                                label="Experience (years)"
                                value={input.experience}
                                onChange={changeEventHandler}
                                placeholder="e.g. 3"
                                required
                            />
                        ) : null}

                        {showProfessionalDetails ? (
                            <>
                                <TextField
                                    id="currentCompany"
                                    name="currentCompany"
                                    label="Company Name"
                                    value={input.currentCompany}
                                    onChange={changeEventHandler}
                                    placeholder="Company name"
                                    required
                                />
                                <TextField
                                    id="designation"
                                    name="designation"
                                    label="Role"
                                    value={input.designation}
                                    onChange={changeEventHandler}
                                    placeholder="Software Engineer, Manager..."
                                    required
                                />
                            </>
                        ) : null}

                        {showCollegeDetails ? (
                            <>
                                <div className="sm:col-span-2">
                                    <p className="text-sm font-semibold text-foreground">College Details</p>
                                    <p className="mt-1 text-xs text-muted-foreground">All college fields below are required.</p>
                                </div>
                                <TextField
                                    id="collegeName"
                                    name="collegeName"
                                    label="College Name"
                                    value={input.collegeName}
                                    onChange={changeEventHandler}
                                    placeholder="College name"
                                    required
                                />
                                <TextField
                                    id="stream"
                                    name="stream"
                                    label="Stream"
                                    value={input.stream}
                                    onChange={changeEventHandler}
                                    placeholder="Computer Science, Commerce..."
                                    required
                                />
                                <TextField
                                    id="startYear"
                                    name="startYear"
                                    type="number"
                                    label="College Start Year"
                                    value={input.startYear}
                                    onChange={changeEventHandler}
                                    placeholder="2022"
                                    required
                                />
                                <TextField
                                    id="endYear"
                                    name="endYear"
                                    type="number"
                                    label="College End Year"
                                    value={input.endYear}
                                    onChange={changeEventHandler}
                                    placeholder="2026"
                                    required
                                />
                            </>
                        ) : null}

                        {isWorkingWomenReturn ? (
                            <>
                                <TextAreaField
                                    id="breakReason"
                                    name="breakReason"
                                    label="Break Reason"
                                    value={input.breakReason}
                                    onChange={changeEventHandler}
                                    placeholder="Tell us briefly why you took a break"
                                    required
                                />
                                <TextField
                                    id="breakDuration"
                                    name="breakDuration"
                                    label="Break Duration"
                                    value={input.breakDuration}
                                    onChange={changeEventHandler}
                                    placeholder="e.g. 2 years"
                                    required
                                />
                            </>
                        ) : null}
                    </Section>

                    {/* ------------------------------ actions ------------------------------ */}
                    <div className="flex flex-col-reverse gap-3 rounded-3xl border border-primary/20 bg-gradient-to-r from-primary/5 to-accent/5 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs leading-relaxed text-muted-foreground">
                            Required fields are marked with <span className="text-destructive">*</span>. You can edit and save your details anytime.
                        </p>
                        {
                            loading
                                ? <Button type="submit" className="w-full rounded-xl shadow-md shadow-primary/20 sm:w-auto" disabled> <Loader2 className='mr-2 h-4 w-4 animate-spin' /> Saving... </Button>
                                : <Button type="submit" className="w-full rounded-xl shadow-md shadow-primary/20 sm:w-auto" disabled={loading || resumeUploading}> <Save className='mr-2 h-4 w-4' /> {reviewState === 'editing' ? "Submit" : "Confirm and Continue"} </Button>
                        }
                    </div>
                </form>
                    )
                ) : (
                <form id="more-details-form" noValidate onSubmit={submitMoreDetails} className="scroll-mt-24 space-y-7">
                    <Section title="More Details" description="A few preferences help us find better opportunities for you.">
                        <div className="space-y-3 sm:col-span-2">
                            <Label htmlFor="areaOfInterestSearch">
                                Area(s) of Interest <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="areaOfInterestSearch"
                                name="areaOfInterestSearch"
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Search areas of interest, skills, roles..."
                                disabled={moreDetails.areasOfInterest.length >= MAX_AREAS_OF_INTEREST}
                                autoComplete="off"
                                className="h-11 rounded-xl border-border/70 bg-background/80 px-3.5 shadow-sm transition-all focus-visible:ring-4 focus-visible:ring-primary/10"
                            />
                            <div className="flex items-center justify-between gap-3">
                                <p className="text-xs text-muted-foreground">Choose matching values from the database. Select up to 5.</p>
                                <span className="shrink-0 text-xs font-medium text-muted-foreground">
                                    {moreDetails.areasOfInterest.length}/{MAX_AREAS_OF_INTEREST}
                                </span>
                            </div>

                            {suggestionsLoading ? <p className="text-xs text-muted-foreground">Searching...</p> : null}
                            {searchError ? <p className="text-xs text-destructive">{searchError}</p> : null}

                            {visibleSuggestions.length > 0 ? (
                                <div className="max-h-56 overflow-y-auto rounded-xl border border-border bg-popover p-1.5 shadow-md">
                                    {visibleSuggestions.map((suggestion) => (
                                        <button
                                            key={suggestion}
                                            type="button"
                                            onClick={() => selectInterest(suggestion)}
                                            className="flex w-full items-center rounded-lg px-3 py-2 text-left text-sm text-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                                        >
                                            {suggestion}
                                        </button>
                                    ))}
                                </div>
                            ) : searchTerm.trim() && !suggestionsLoading && !searchError ? (
                                <p className="rounded-lg border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">
                                    No matching values found in the database.
                                </p>
                            ) : null}

                            {/* Selected areas are shown below search; remove any with X. */}
                            {moreDetails.areasOfInterest.length > 0 ? (
                                <div className="flex flex-wrap gap-2" aria-label="Selected areas of interest">
                                    {moreDetails.areasOfInterest.map((interest) => (
                                        <span
                                            key={interest.toLowerCase()}
                                            className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-sm font-medium text-primary"
                                        >
                                            {interest}
                                            <button
                                                type="button"
                                                onClick={() => removeInterest(interest)}
                                                className="ml-0.5 rounded-full p-0.5 text-primary/70 transition-colors hover:bg-primary hover:text-primary-foreground"
                                                aria-label={`Remove ${interest}`}
                                                title={`Remove ${interest}`}
                                            >
                                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-xs text-muted-foreground">No areas selected yet.</p>
                            )}
                        </div>
  <div className="space-y-3 sm:col-span-2">
                            <Label htmlFor="skillSearch">Skills</Label>
                            <Input
                                id="skillSearch"
                                name="skillSearch"
                                type="text"
                                value={skillSearchTerm}
                                onChange={(e) => setSkillSearchTerm(e.target.value)}
                                placeholder="Search skills..."
                                autoComplete="off"
                                className="h-11 rounded-xl border-border/70 bg-background/80 px-3.5 shadow-sm transition-all focus-visible:ring-4 focus-visible:ring-primary/10"
                            />
                            <p className="text-xs text-muted-foreground">Search and choose multiple skills from the database.</p>

                            {skillSuggestionsLoading ? <p className="text-xs text-muted-foreground">Searching...</p> : null}
                            {skillSearchError ? <p className="text-xs text-destructive">{skillSearchError}</p> : null}

                            {visibleSkillSuggestions.length > 0 ? (
                                <div className="max-h-56 overflow-y-auto rounded-xl border border-border bg-popover p-1.5 shadow-md">
                                    {visibleSkillSuggestions.map((suggestion) => (
                                        <button
                                            key={suggestion}
                                            type="button"
                                            onClick={() => selectSkill(suggestion)}
                                            className="flex w-full items-center rounded-lg px-3 py-2 text-left text-sm text-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                                        >
                                            {suggestion}
                                        </button>
                                    ))}
                                </div>
                            ) : skillSearchTerm.trim() && !skillSuggestionsLoading && !skillSearchError ? (
                                <p className="rounded-lg border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">
                                    No matching skills found in the database.
                                </p>
                            ) : null}

                            {moreDetails.skills.length > 0 ? (
                                <div className="flex flex-wrap gap-2" aria-label="Selected skills">
                                    {moreDetails.skills.map((skill) => (
                                        <span
                                            key={skill.toLowerCase()}
                                            className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-sm font-medium text-primary"
                                        >
                                            {skill}
                                            <button
                                                type="button"
                                                onClick={() => removeSkill(skill)}
                                                className="ml-0.5 rounded-full p-0.5 text-primary/70 transition-colors hover:bg-primary hover:text-primary-foreground"
                                                aria-label={`Remove ${skill}`}
                                                title={`Remove ${skill}`}
                                            >
                                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            ) : null}
                        </div>
                        {/* ------------------------------ resumes ------------------------------ */}
                        <div className="space-y-3 rounded-2xl border border-dashed border-primary/30 bg-primary/[0.03] p-4 sm:col-span-2">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <Label htmlFor="resumeUpload">
                                    Resume(s) <span className="text-destructive">*</span>
                                    <span className="ml-1 text-xs font-normal text-muted-foreground">PDF, DOC, DOCX</span>
                                </Label>
                                <span className="rounded-full bg-background px-3 py-1 text-xs font-semibold text-primary shadow-sm">
                                    {totalResumes}/{MAX_RESUMES} uploaded
                                </span>
                            </div>

                            <Input
                                id="resumeUpload"
                                name="resumeUpload"
                                type="file"
                                multiple
                                accept={RESUME_ACCEPT}
                                onChange={resumeChangeHandler}
                                disabled={resumeUploading || loading || totalResumes >= MAX_RESUMES || deletingSavedResumeIndex !== null}
                                required={totalResumes === 0}
                                className="cursor-pointer rounded-xl bg-background/80 shadow-sm disabled:cursor-not-allowed"
                            />
                            {(resumeUploading || resumeUploadProgress === 100) ? (
                                <div className="space-y-2 rounded-xl border border-primary/20 bg-background/80 p-3" role="status" aria-live="polite">
                                    <div className="flex items-center justify-between gap-3 text-xs font-semibold">
                                        <span className="flex items-center gap-2 text-foreground">
                                            {resumeUploading ? (
                                                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden="true" />
                                            ) : (
                                                <Save className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                                            )}
                                            {resumeUploading
                                                ? (resumeUploadProgress >= 100 ? "Upload received; saving..." : "Uploading resumes...")
                                                : "Upload complete; ready to submit."}
                                        </span>
                                        <span className="tabular-nums text-primary">{resumeUploadProgress}%</span>
                                    </div>
                                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                        <div
                                            className="h-full rounded-full bg-gradient-to-r from-primary to-secondary transition-[width] duration-150"
                                            style={{ width: `${resumeUploadProgress}%` }}
                                        />
                                    </div>
                                </div>
                            ) : null}
                            <p className="text-xs leading-relaxed text-muted-foreground">
                                Upload <strong>1 to {MAX_RESUMES} resumes</strong>. Choose PDF, DOC, or DOCX. Maximum <strong>5 MB per file</strong>.
                                {totalResumes >= MAX_RESUMES ? " You have reached the resume limit." : ` ${MAX_RESUMES - totalResumes} slot${MAX_RESUMES - totalResumes === 1 ? "" : "s"} remaining.`}
                            </p>

                            {profileResumes.length > 0 || resumeFiles.length > 0 ? (
                                <div className="space-y-2">
                                    {profileResumes.map((resume, index) => {
                                        const name = resume.originalName || resume.name || `Resume ${index + 1}`;
                                        return (
                                            <div key={resume.url || name} className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-background/80 px-3 py-2.5 shadow-sm">
                                                <div className="min-w-0">
                                                    {resume.url ? (
                                                        <a href={resume.url} target="_blank" rel="noreferrer" className="block truncate text-sm font-medium text-foreground hover:text-primary hover:underline">
                                                            {name}
                                                        </a>
                                                    ) : <span className="block truncate text-sm font-medium">{name}</span>}
                                                    <p className="text-[11px] text-muted-foreground">
                                                        Saved{formatFileSize(resume.size) ? ` · ${formatFileSize(resume.size)}` : ""}
                                                    </p>
                                                </div>
                                                <div className="flex shrink-0 items-center gap-2">
                                                    <span className="rounded-full bg-primary/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-primary">Saved</span>
                                                    {resume.url ? (
                                                        <a
                                                            href={resume.url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
                                                            aria-label={`View ${name}`}
                                                            title={`View ${name} in browser`}
                                                        >
                                                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                                        </a>
                                                    ) : null}
                                                    <button
                                                        type="button"
                                                        onClick={() => deleteSavedResume(index)}
                                                        disabled={resumeUploading || loading || deletingSavedResumeIndex !== null}
                                                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-destructive/50 hover:bg-destructive/10 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border disabled:hover:bg-transparent disabled:hover:text-muted-foreground"
                                                        aria-label={`Delete ${name}`}
                                                        title={`Delete ${name}`}
                                                    >
                                                        {deletingSavedResumeIndex === index ? (
                                                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                                        ) : (
                                                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                        )}
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}

                                    {resumeFiles.map((file, index) => (
                                        <div key={`${file.name}-${file.size}-${index}`} className="flex items-center justify-between gap-3 rounded-xl border border-primary/20 bg-background/90 px-3 py-2.5 shadow-sm">
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-medium text-foreground">{file.name}</p>
                                                <p className="text-[11px] text-muted-foreground">
                                                    {formatFileSize(file.size)} · {resumeUploading ? `${resumeUploadProgress}% uploading` : "Ready to upload"}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => removeResume(index)}
                                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-destructive/50 hover:bg-destructive/10 hover:text-destructive"
                                                aria-label={`Remove ${file.name}`}
                                                title={`Remove ${file.name}`}
                                            >
                                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="rounded-xl border border-dashed border-border px-3 py-3 text-center text-xs text-muted-foreground">
                                    No resume uploaded. Select at least one resume to continue.
                                </p>
                            )}
                        </div>

                        <ChoiceGroup
                            name="currentlyLookingFor"
                            label="Currently Looking For"
                            value={moreDetails.currentlyLookingFor}
                            options={CURRENTLY_LOOKING_FOR_OPTIONS}
                            onSelect={setMoreDetailsField}
                            required
                            className="sm:col-span-2"
                        />
                        <ChoiceGroup
                            name="workMode"
                            label="Work Mode"
                            value={moreDetails.workMode}
                            options={WORK_MODE_OPTIONS}
                            onSelect={setMoreDetailsField}
                            required
                            className="sm:col-span-2"
                        />
                    </Section>

                    <div className="flex flex-col-reverse gap-3 rounded-3xl border border-primary/20 bg-gradient-to-r from-primary/5 to-accent/5 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                        <Button type="button" variant="outline" className="w-full rounded-xl sm:w-auto" onClick={() => { setStep(1); }} disabled={loading || resumeUploading}>
                            Back
                        </Button>
                        {
                            resumeUploading
                                ? <Button type="submit" className="w-full rounded-xl shadow-md shadow-primary/20 sm:w-auto" disabled> <Loader2 className='mr-2 h-4 w-4 animate-spin' /> Uploading {resumeUploadProgress}% </Button>
                                : loading
                                    ? <Button type="submit" className="w-full rounded-xl shadow-md shadow-primary/20 sm:w-auto" disabled> <Loader2 className='mr-2 h-4 w-4 animate-spin' /> Saving... </Button>
                                    : <Button type="submit" className="w-full rounded-xl shadow-md shadow-primary/20 sm:w-auto" disabled={loading || resumeUploading}> <Save className='mr-2 h-4 w-4' /> Submit </Button>
                        }
                    </div>
                </form>
                    )
                }
                    </>
                )}

                {/* ----------------------------- applied jobs ----------------------------- */}
                <section className="mt-8 rounded-3xl border border-border/70 bg-card/95 p-5 shadow-sm backdrop-blur-xl sm:p-7" aria-label="Applied jobs">
                    <div className="mb-4 flex items-center justify-between gap-3">
                        <h2 className="font-bold tracking-tight text-lg">Applied Jobs</h2>
                        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">Activity</span>
                    </div>
                    <AppliedJobTable />
                </section>
            </main>
        </div>
    )
}

export default Profile
