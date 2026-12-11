import { useState } from 'react';
import { Mail, Phone } from 'lucide-react';
import EmployerNavbar from './EmployerNavbar';
import EmployerFooter from './EmployerFooter';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';

const EmployerContact = () => {
    const [form, setForm] = useState({ name: '', email: '', company: '', message: '' });

    const changeEventHandler = (event) => {
        setForm({ ...form, [event.target.name]: event.target.value });
    };

    const submitHandler = (event) => {
        event.preventDefault();

        const subject = encodeURIComponent(`Employer inquiry${form.company ? ` - ${form.company}` : ''}`);
        const body = encodeURIComponent(
            `Name: ${form.name}\nEmail: ${form.email}\nCompany: ${form.company || 'Not specified'}\n\n${form.message}`,
        );
        window.location.href = `mailto:hello@hirenova.com?subject=${subject}&body=${body}`;
    };

    return (
        <div className="min-h-screen bg-background text-foreground">
            <EmployerNavbar />
            <main className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_1.3fr] lg:px-8">
                <section>
                    <p className="text-sm font-semibold text-primary">Employer support</p>
                    <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Get in Touch</h1>
                    <p className="mt-4 max-w-xl text-muted-foreground">
                        Have questions about posting roles, employer setup, or finding talent? Send us a note and our team will help.
                    </p>

                    <div className="mt-8 space-y-4">
                        <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
                            <Mail className="h-5 w-5 text-primary" aria-hidden="true" />
                            <span>
                                <span className="block text-sm text-muted-foreground">Email</span>
                                <span className="font-medium">hello@hirenova.com</span>
                            </span>
                        </div>
                        <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
                            <Phone className="h-5 w-5 text-primary" aria-hidden="true" />
                            <span>
                                <span className="block text-sm text-muted-foreground">Phone</span>
                                <span className="font-medium">+1 (555) 123-4567</span>
                            </span>
                        </div>
                    </div>
                </section>

                <form onSubmit={submitHandler} className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7">
                    <h2 className="text-xl font-semibold">Send an employer inquiry</h2>
                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                        <div>
                            <Label htmlFor="employer-contact-name">Name</Label>
                            <Input id="employer-contact-name" name="name" value={form.name} onChange={changeEventHandler} required className="mt-1" />
                        </div>
                        <div>
                            <Label htmlFor="employer-contact-email">Email</Label>
                            <Input id="employer-contact-email" type="email" name="email" value={form.email} onChange={changeEventHandler} required className="mt-1" />
                        </div>
                        <div className="sm:col-span-2">
                            <Label htmlFor="employer-contact-company">Company</Label>
                            <Input id="employer-contact-company" name="company" value={form.company} onChange={changeEventHandler} className="mt-1" />
                        </div>
                        <div className="sm:col-span-2">
                            <Label htmlFor="employer-contact-message">Message</Label>
                            <textarea
                                id="employer-contact-message"
                                name="message"
                                value={form.message}
                                onChange={changeEventHandler}
                                required
                                rows={6}
                                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                placeholder="Tell us how we can help."
                            />
                        </div>
                    </div>
                    <Button type="submit" className="mt-5 w-full">Send message</Button>
                </form>
            </main>
            <EmployerFooter />
        </div>
    );
};

export default EmployerContact;
