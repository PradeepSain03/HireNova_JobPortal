import { Link } from 'react-router-dom';
import {
    Briefcase,
    Building2,
    CheckCircle2,
    ClipboardList,
    Search,
    Users,
} from 'lucide-react';
import EmployerNavbar from './EmployerNavbar';
import EmployerFooter from './EmployerFooter';
import EmployerCompanyCarousel from './EmployerCompanyCarousel';
import EmployerTestimonials from './EmployerTestimonials';
import Heading from '../ui/heading';
import StepCard from '../home/StepCard';
import flight from '../../assets/flight.png';
import { Button } from '../ui/button';
import employerHomePage from '../../assets/employer_homePage.png';
import Faq from './Faq';

const employerSteps = [
    {
        title: 'Create employer account',
        description: 'Set up your recruiter workspace with your company contact details.',
        icon: Users,
        to: '/employer/signup',
        className: 'lg:-translate-y-3',
    },
    {
        title: 'Build company profile',
        description: 'Add your company, logo, website, location, and employer brand.',
        icon: Building2,
        to: '/employer/companies',
        className: 'lg:translate-y-3 pt-2',
    },
  
    {
        title: 'Post a job',
        description: 'Publish roles with requirements, salary, location, type, and openings.',
        icon: Briefcase,
        to: '/employer/post-job',
        className: 'lg:-translate-y-3',
    },
    {
        title: 'Review applicants',
        description: 'Open applications, review candidates, and update hiring status.',
        icon: ClipboardList,
        to: '/employer/jobs',
        className: 'lg:translate-y-3',
    },
];

const employerFeatures = [
    {
        title: 'Candidate discovery',
        description: 'See applicants for each role with contact details, resumes, and application status.',
        icon: Search,
    },
    {
        title: 'Company management',
        description: 'Create and maintain employer companies for jobs published by your team.',
        icon: Building2,
    },
    {
        title: 'Hiring pipeline',
        description: 'Accept or reject applicants and keep your employer dashboard organized.',
        icon: CheckCircle2,
    },
];

const EmployerHome = () => (
    <div className="min-h-screen bg-background text-foreground">
        <main>
            <section
                className="relative flex min-h-[calc(100vh-20px)] flex-col overflow-hidden bg-cover bg-center bg-no-repeat"
                style={{ backgroundImage: `url(${employerHomePage})` }}
                aria-labelledby="employer-hero-title"
            >
                <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-transparent" aria-hidden="true" />
                <EmployerNavbar transparent />
                <div className="relative z-10 flex w-full flex-1 items-center justify-start px-4 pb-16 pt-12 sm:px-6 sm:pb-20 sm:pt-16 lg:px-8">
                    <div className="w-full min-w-0 max-w-4xl text-left">
                        <h1 id="employer-hero-title" className="max-w-full text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                            <span className="text-white">Build Your Dream Team.</span> <br />
                            <span className="bg-gradient-to-r from-blue-400 via-blue-500 to-cyan-400 bg-clip-text text-transparent">
                                Shape The Future.
                            </span>
                        </h1>
                        <p className="mt-4 max-w-2xl text-sm leading-7 text-white/90 sm:text-base sm:leading-7">
                            Discover exceptional talent and find the right people to grow your business.
                        </p>
                        <div className="mt-6 flex flex-col items-start justify-start gap-3 sm:flex-row sm:items-center">
                            <Button asChild size="lg" className="w-full rounded-full sm:w-auto">
                                <Link to="/employer/signup">Post for Free</Link>
                            </Button>
                            <Button
                                asChild
                                variant="outline"
                                size="lg"
                                className="w-full rounded-full border-white bg-transparent text-white hover:!bg-white hover:!text-foreground sm:w-auto"
                            >
                                <Link to="/employer/contact">Get in Touch</Link>
                            </Button>
                        </div>
                    </div>
                </div>
            </section>

            <EmployerCompanyCarousel />

            <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8" aria-labelledby="employer-features-title">
                <div className="mx-auto max-w-2xl text-center">
                    <h2 id="employer-features-title" className="text-3xl font-bold tracking-tight">
                        Everything employers need
                    </h2>
                    <p className="mt-3 text-muted-foreground">
                        A separate employer setup for companies, roles, and applicants.
                    </p>
                </div>
                <div className="mt-10 grid gap-5 md:grid-cols-3">
                    {employerFeatures.map((feature) => {
                        const Icon = feature.icon;
                        return (
                            <article key={feature.title} className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                    <Icon className="h-5 w-5" aria-hidden="true" />
                                </span>
                                <h3 className="mt-5 text-lg font-semibold">{feature.title}</h3>
                                <p className="mt-2 text-sm leading-6 text-muted-foreground">{feature.description}</p>
                            </article>
                        );
                    })}
                </div>
            </section>

            <section>
                <div id="employer-steps-title">
                    <Heading
                        text="Find & Hire in"
                        subText="4 Quick Easy Steps"
                        className="text-center mt-10"
                        subTextClassname="pl-2 text-primary"
                        smallText="The quickest and most effective way to find great talent, hire faster, and grow your business."
                    />
                </div>
                <div className="bg-cover bg-no-repeat sm:p-5"
                style={{ backgroundImage: `url(${flight})`, minHeight: '40vh' }}
                aria-labelledby="employer-steps-title">


                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mx-4 sm:mx-8 lg:mx-14 mt-10 sm:mt-16 px-2">
                    {employerSteps.map((step) => (
                        <Link key={step.title} to={step.to} className="block h-full">
                            <StepCard
                                icon={step.icon}
                                title={step.title}
                                description={step.description}
                                className={`h-full ${step.className}`}
                            />
                        </Link>
                    ))}
                </div>
                </div>
            </section>

            <EmployerTestimonials />
            <Faq />

            <section className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 lg:px-8">
                <h2 className="text-3xl font-bold">Ready to hire?</h2>
                <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
                    Start an employer account and publish your first opening.
                </p>
                <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                    <Button asChild className="rounded-full">
                        <Link to="/employer/signup">Get started</Link>
                    </Button>
                    <Button asChild variant="outline" className="rounded-full">
                        <Link to="/employer/dashboard">Open dashboard</Link>
                    </Button>
                </div>
            </section>
        </main>

        <EmployerFooter />
    </div>
);

export default EmployerHome;
