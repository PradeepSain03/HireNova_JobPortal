import { useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';
import useApi from '@/hooks/useApi';
import { COMPANY_API_END_POINT } from '@/utils/constant';

const EmployerCompanyCarousel = () => {
    const api = useApi();
    const [companies, setCompanies] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        const controller = new AbortController();

        const fetchCompanies = async () => {
            try {
                setIsLoading(true);
                const res = await api.get(`${COMPANY_API_END_POINT}/allCompanies`, {
                    signal: controller.signal,
                    timeout: 30000,
                });
                if (cancelled) return;

                if (res.data?.success) {
                    setCompanies(Array.isArray(res.data.companies) ? res.data.companies : []);
                }
            } catch {
                if (!cancelled) setCompanies([]);
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };

        fetchCompanies();
        return () => {
            cancelled = true;
            controller.abort();
        };
    }, [api]);

    if (!isLoading && companies.length === 0) return null;

    const loopedCompanies = companies.length > 0 ? [...companies, ...companies] : [];

    return (
        <section className="w-full border-y border-border bg-card " aria-label="Company logos">
            <div className="relative overflow-hidden">
                {isLoading ? (
                    <div className="mx-auto flex h-24 items-center justify-center text-sm text-muted-foreground" role="status">
                        Loading company logos…
                    </div>
                ) : (
                    <div
                        className="flex w-max animate-category-marquee-forward [animation-duration:60s] hover:[animation-play-state:paused] motion-reduce:animate-none"
                        style={{ animationDuration: '60s' }}
                    >
                        {loopedCompanies.map((company, index) => {
                            const isDuplicate = index >= companies.length;
                            const key = company._id || company.name || `company-${index}`;
                            const name = company.name || 'Company';

                            return (
                                <div
                                    key={`${key}-${index}`}
                                    className="flex h-20 min-w-[120px] max-w-[140px] shrink-0 px-2 items-center "
                                    aria-hidden={isDuplicate || undefined}
                                >
                                    {company.logo ? (
                                        <img
                                            src={company.logo}
                                            alt={isDuplicate ? '' : name}
                                            className="max-h-16 w-full max-w-[170px] object-contain transition-opacity hover:opacity-80 rounded-lg"
                                            loading="lazy"
                                        />
                                    ) : (
                                        <span className="inline-flex max-w-[170px] items-center gap-2 truncate text-sm font-semibold text-muted-foreground">
                                            <Building2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                                            <span className="truncate">{name}</span>
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </section>
    );
};

export default EmployerCompanyCarousel;
