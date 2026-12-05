import { useSelector } from 'react-redux';
import Heading from '../ui/heading';
import LatestJobCards from '../ui/LatestJobCards';

const LatestCompany = () => {
    const { allCompanies } = useSelector((store) => store.company);
    const companies = Array.isArray(allCompanies) ? allCompanies : [];
    const latestCompanies = companies.slice(0, 8);

    return (
        <section className='mx-auto max-w-7xl px-4'>
            <Heading
                text="Find Your Next "
                subText="Top Companies"
                className="text-center mt-20"
                subTextClassname="pl-2 text-primary"
                smallText="Discover companies that are shaping careers and creating opportunities empowering talent"
            />

            <div className='mt-14 mx-4 sm:mx-8 lg:mx-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4'>
                {latestCompanies.length === 0 ? (
                    <div className='col-span-full rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground'>
                        No companies available.
                    </div>
                ) : (
                    latestCompanies.map((company, index) => (
                        <div
                            key={company._id || company.name}
                            className={index >= 4 ? 'hidden sm:block' : ''}
                        >
                            <LatestJobCards item={company} />
                        </div>
                    ))
                )}
            </div>
        </section>
    )
}

export default LatestCompany
