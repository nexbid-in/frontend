import { APP_ROUTES } from "@/constants/routes";
import { Link } from "react-router-dom";

import { CtaBanner } from "../components/CTABanner";
import { MarketingHeroSection } from "../components/MarketingHeroSection";
import {
  EARLY_TESTIMONIALS,
  HOW_IT_WORKS_STEPS,
  PLATFORM_FEATURES,
  WHY_CHOOSE_REASONS,
} from "../data/landingData";

import heroIllustration from "../assets/landing/hero-illustration.png";
import marketingRoiImg from "../assets/landing/marketing-roi.jpg";
import communityPreviewImg from "../assets/landing/community-preview.png";

export default function LandingPage() {
  return (
    <>
      <MarketingHeroSection imageSrc={heroIllustration} imageAlt="NexBid Hero">
        <h1 className="text-5xl md:text-6xl font-extrabold text-text-primary tracking-tight">
          Your Gateway to <span className="text-primary-green">Confident</span> Trading.
        </h1>
        <p className="mt-6 text-xl text-text-secondary max-w-lg mx-auto lg:mx-0">
          Practice trading with live market data. Build strategies, test ideas, and level up your investing game.
        </p>
        <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
          <Link
            to={APP_ROUTES.USER.SIGN_UP}
            className="px-8 py-3 text-lg font-semibold text-white bg-primary-green hover:bg-primary-green-hover rounded-lg shadow-lg transition duration-300 transform hover:scale-105 text-center"
          >
            Start Paper Trading
          </Link>
          <a
            href="#features"
            className="px-8 py-3 text-lg font-semibold text-primary-green bg-white border-2 border-primary-green hover:bg-primary-green-light rounded-lg shadow-lg transition duration-300 transform hover:scale-105 text-center"
          >
            Explore Features
          </a>
        </div>
      </MarketingHeroSection>

      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-extrabold text-text-primary">
              Trade, Learn, and Grow — The <span className="text-primary-green">nexbid</span> Way.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {HOW_IT_WORKS_STEPS.map((step) => {
              const isTeal = step.accent === "teal";
              return (
                <div
                  key={step.title}
                  className={`bg-white border-l-4 ${
                    isTeal ? "border-teal-500" : "border-primary-green"
                  } p-8 rounded-xl shadow-md hover:shadow-lg transition-shadow`}
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div
                      className={`w-12 h-12 rounded-full ${
                        isTeal ? "bg-teal-100" : "bg-green-100"
                      } flex items-center justify-center`}
                    >
                      <svg
                        className={`w-6 h-6 ${isTeal ? "text-teal-600" : "text-green-600"}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={step.iconPath} />
                      </svg>
                    </div>
                    <h3 className="text-xl font-bold text-gray-900">{step.title}</h3>
                  </div>
                  <p className="text-gray-600">{step.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="features" className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-extrabold text-text-primary">
              Everything You Expect from a Real <span className="text-primary-green">Trading Platform.</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {PLATFORM_FEATURES.map((feature) => {
              const isTeal = feature.accent === "teal";
              return (
                <div
                  key={feature.title}
                  className={`${feature.hasFeatureCardClass ? "feature-card " : ""}bg-white p-6 rounded-xl shadow-md`}
                >
                  <div
                    className={`w-10 h-10 rounded-lg ${
                      isTeal ? "bg-teal-100" : "bg-green-100"
                    } flex items-center justify-center mb-4`}
                  >
                    <svg
                      className={`w-6 h-6 ${isTeal ? "text-teal-600" : "text-green-600"}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={feature.iconPath} />
                    </svg>
                  </div>
                  <h3 className="font-bold text-gray-900 mb-2">{feature.title}</h3>
                  <p className="text-sm text-gray-600">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div className="order-2 lg:order-1">
              <h2 className="text-4xl font-extrabold text-text-primary mb-10">
                Why Traders Choose <span className="text-primary-green">nexbid ?</span>
              </h2>

              <ul className="space-y-6">
                {WHY_CHOOSE_REASONS.map((reason) => (
                  <li key={reason.title} className="flex items-start space-x-3">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth="2"
                      stroke="currentColor"
                      className="w-7 h-7 text-primary-green flex-shrink-0 mt-0.5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                      />
                    </svg>
                    <div>
                      <h3 className="text-xl font-bold text-text-primary">{reason.title}</h3>
                      <p className="text-text-secondary mt-1">{reason.description}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="order-1 lg:order-2 flex justify-center">
              <img src={marketingRoiImg} alt="nexbid" />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-primary-green-light py-16 md:py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <div className="flex justify-center -space-x-4 mb-8">
            <img className="w-full max-w-md" src={communityPreviewImg} alt="community-img" />
          </div>

          <h2 className="text-4xl font-extrabold text-text-primary mb-5">
            Learn Together, <span className="text-primary-green">Trade Smarter.</span>
          </h2>
          <p className="text-xl text-text-secondary mb-10">
            Join the NexBid trading community to connect with peers, share insights, discuss market trends, and learn from other traders in a collaborative environment.
          </p>
          <a
            href="#"
            className="px-8 py-3 text-lg font-semibold text-white bg-primary-green hover:bg-primary-green-hover rounded-lg shadow-lg transition duration-300 transform hover:scale-105"
          >
            Join the Community
          </a>
        </div>
      </section>

      <section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-extrabold text-text-primary">
              What Our <span className="text-primary-green">Early Users</span> Say
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {EARLY_TESTIMONIALS.map((item) => (
              <div key={item.name} className="testimonial-card p-8 rounded-xl shadow-md">
                <p className="text-gray-700 mb-6 leading-relaxed">{item.quote}</p>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-primary-green-light flex items-center justify-center flex-shrink-0">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="w-6 h-6 text-primary-green"
                    >
                      <path
                        fillRule="evenodd"
                        d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-gray-900">{item.name}</p>
                    <p className="text-sm text-gray-600">{item.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CtaBanner />
    </>
  );
}
