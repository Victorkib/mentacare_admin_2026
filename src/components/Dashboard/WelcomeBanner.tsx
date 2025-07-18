import React from 'react';

interface WelcomeBannerProps {
  className?: string;
}

const WelcomeBanner: React.FC<WelcomeBannerProps> = ({ className = '' }) => {
  return (
    <div className={`rounded-sm border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark ${className}`}>
      <h1 className="text-2xl font-semibold text-black dark:text-white mb-2">
        Mental Health Platform Admin Dashboard
      </h1>
      <p className="text-gray-600 dark:text-gray-300">
        Streamline clinical oversight, therapist management, and administrative tasks
        with real-time visibility into your practice's operations.
      </p>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-blue-50 dark:bg-blue-900/30 p-4 rounded-lg">
          <h3 className="font-medium text-blue-800 dark:text-blue-200 mb-1">Clinical Effectiveness</h3>
          <p className="text-sm text-blue-600 dark:text-blue-300">
            Track client progress and therapist effectiveness to improve outcomes
          </p>
        </div>
        <div className="bg-green-50 dark:bg-green-900/30 p-4 rounded-lg">
          <h3 className="font-medium text-green-800 dark:text-green-200 mb-1">Operational Efficiency</h3>
          <p className="text-sm text-green-600 dark:text-green-300">
            Reduce administrative overhead while maintaining compliance
          </p>
        </div>
      </div>
    </div>
  );
};

export default WelcomeBanner;