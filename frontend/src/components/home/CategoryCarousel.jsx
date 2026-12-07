import { Button } from '../ui/button';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { setSearchedQuery } from '@/redux/jobSlice';

const category = [
    "Frontend Developer",
    "Backend Developer",
    "Full Stack Developer",
    "Mobile App Developer",
    "Software Engineer",
    "Web Developer",
    "DevOps Engineer",
    "Cloud Engineer",
    "Data Analyst",
    "Data Scientist",
    "Machine Learning Engineer",
    "AI Engineer",
    "Cybersecurity Specialist",
    "Database Administrator",
    "QA Engineer",
    "Automation Tester",
    "UI/UX Designer",
    "Graphic Designer",
    "Product Designer",
    "Video Editor",
    "Content Writer",
    "Digital Marketing Specialist",
    "SEO Specialist",
    "Social Media Manager",
    "Business Analyst",
    "Project Manager",
    "Product Manager",
    "HR Executive",
    "Recruiter",
    "Sales Executive",
    "Customer Support Executive",
    "Accountant",
    "Finance Analyst",
    "Network Engineer",
    "System Administrator",
    "Game Developer",
    "Blockchain Developer",
    "Embedded Systems Engineer",
    "Technical Writer"
]

const midpoint = Math.ceil(category.length / 2);
const categoryRows = [category.slice(0, midpoint), category.slice(midpoint)];

const CategoryCarousel = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const searchJobHandler = (query) => {
        const keyword = query.trim();
        dispatch(setSearchedQuery(keyword));
        navigate(keyword ? `/browse?query=${encodeURIComponent(keyword)}` : "/browse");
    }

    const renderCategoryButton = (name, key, ariaHidden = false) => (
        <Button
            key={key}
            aria-hidden={ariaHidden}
            tabIndex={ariaHidden ? -1 : 0}
            onClick={() => searchJobHandler(name)}
            variant="outline"
            className="shrink-0 rounded-full border-border bg-card px-5 py-2.5 text-sm font-medium text-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary hover:bg-primary/5 hover:text-primary"
        >
            {name}
        </Button>
    );

    const renderMarqueeRow = (items, rowKey, animationClass) => {
        const rowItems = [...items, ...items];

        return (
            <div className="overflow-hidden ">
                <div
                    className={`flex w-max  gap-0 ${animationClass} hover:[animation-play-state:paused] motion-reduce:animate-none`}
                >
                    {rowItems.map((name, index) => (
                        <div
                            key={`${rowKey}-${name}-${index}`}
                            className="shrink-0 pr-3"
                            aria-hidden={index >= items.length}
                        >
                            {renderCategoryButton(
                                name,
                                `${rowKey}-${name}-${index}`,
                                index >= items.length
                            )}
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    return (
        <section
            aria-label="Job categories"
            className="relative  my-8 w-full  px-4"
        >
            <div className="space-y-3">
                {categoryRows
                    .filter((items) => items.length > 0)
                    .map((items, index) =>
                        renderMarqueeRow(
                            items,
                            `row-${index}`,
                            index % 2 === 0
                                ? 'animate-category-marquee-forward [animation-duration:100s]'
                                : 'animate-category-marquee-reverse [animation-duration:100s]'
                        )
                    )}
            </div>
        </section>
    )
}

export default CategoryCarousel
