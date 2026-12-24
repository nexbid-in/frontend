import type { ReactNode } from "react";

interface MarketingHeroSectionProps {
    paddingClassName?: string;
    gridClassName?: string;
    contentClassName?: string;
    imageWrapperClassName?: string;
    imageClassName?: string;
    imageSrc: string;
    imageAlt: string;
    children: ReactNode;
}

export function MarketingHeroSection({
    paddingClassName = "pt-24 pb-32",
    gridClassName = "grid grid-cols-1 lg:grid-cols-2 gap-16 items-center",
    contentClassName = "text-center lg:text-left",
    imageWrapperClassName = "hidden lg:flex justify-center",
    imageClassName = "w-full max-w-md",
    imageSrc,
    imageAlt,
    children,
}: MarketingHeroSectionProps) {
    return (
        <header className={`relative bg-gradient-to-br from-primary-green-light via-white to-blue-50 ${paddingClassName}`}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className={gridClassName}>
                    <div className={contentClassName}>{children}</div>

                    <div className={imageWrapperClassName}>
                        <img className={imageClassName} src={imageSrc} alt={imageAlt} />
                    </div>
                </div>
            </div>
        </header>
    );
}
