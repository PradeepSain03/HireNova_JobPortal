import { useSelector } from 'react-redux';
import Heading from './ui/heading';
import LatestCompanyCard from './LatestCompanyCard';

const LatestCompany = () => {
    const { allCompanies } = useSelector((store) => store.company);
    const companies = Array.isArray(allCompanies) ? allCompanies : [];
    const latestCompanies = companies.slice(0, 6);

    return (
        <section className='mx-auto max-w-7xl px-4'>
            <Heading
                text="Find Your Next "
                subText="Top Companies"
                className="text-center mt-20"
                subTextClassname="pl-2 text-[#6A38C2]"
                smallText="Discover companies that are shaping careers and creating opportunities empowering talent"
            />

            <div className='mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3'>
                {latestCompanies.length === 0 ? (
                    <div className='col-span-full rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500'>
                        No companies available.
                    </div>
                ) : (
                    latestCompanies.map((company) => (
                        <LatestCompanyCard
                            key={company._id || company.name}
                            company={company}
                        />
                    ))
                )}
            </div>
        </section>
    )
}

export default LatestCompany
