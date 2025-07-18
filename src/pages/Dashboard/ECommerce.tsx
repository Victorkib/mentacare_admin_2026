import React from 'react';
import { ApexOptions } from 'apexcharts';
import ReactApexChart from 'react-apexcharts';
import { Users, Calendar, AlertTriangle, MessageSquare, UserCheck, FileText } from 'lucide-react';
import TableOne from '../../components/Tables/TableOne';
import CardDataStats from '../../components/CardDataStats';
import WelcomeBanner from '@/components/Dashboard/WelcomeBanner.tsx';

// Types
interface StatsCardData {
  title: string;
  total: string;
  rate: string;
  levelUp: boolean;
  icon: React.ComponentType<any>;
}

interface ChartConfig {
  options: ApexOptions;
  series: any[];
  type: string;
  height: number;
  title: string;
}

interface GridSection {
  colSpan: string;
  component: React.ReactNode;
}

const Dashboard: React.FC = () => {
  // Stats data configuration
  const statsData: StatsCardData[] = [
    {
      title: 'Total Patients',
      total: '4,752',
      rate: '1.2%',
      levelUp: true,
      icon: Users
    },
    {
      title: 'Active Therapists',
      total: '127',
      rate: '3.5%',
      levelUp: true,
      icon: UserCheck
    },
    {
      title: 'Weekly Sessions Conducted',
      total: '345',
      rate: '5.1%',
      levelUp: true,
      icon: Calendar
    },
    {
      title: 'Overdue Reports',
      total: '32',
      rate: '2.3%',
      levelUp: false,
      icon: AlertTriangle
    },
    {
      title: 'Compliance Issues',
      total: '8',
      rate: '1.1%',
      levelUp: false,
      icon: FileText
    },
    {
      title: 'Patient Feedback',
      total: '1,452',
      rate: '3.7%',
      levelUp: true,
      icon: MessageSquare
    }
  ];

  // Base chart options
  const baseChartOptions: Partial<ApexOptions> = {
    chart: {
      toolbar: { show: false },
    },
    stroke: {
      curve: 'smooth',
      width: 2,
    },
  };

  // Chart configurations
  const chartConfigs: ChartConfig[] = [
    {
      title: 'Therapy Effectiveness Score',
      type: 'area',
      height: 350,
      options: {
        ...baseChartOptions,
        colors: ['#3C50E0', '#80CAEE', '#6E44FF'],
        chart: {
          ...baseChartOptions.chart,
          type: 'area',
          height: 335,
        },
        xaxis: {
          categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
        },
        yaxis: {
          title: { text: 'Effectiveness Score' },
          min: 0,
          max: 100,
        },
        fill: {
          type: 'gradient',
          gradient: {
            opacityFrom: 0.4,
            opacityTo: 0.1,
          },
        },
      },
      series: [
        { name: 'CBT Effectiveness', data: [78, 82, 85, 88, 87, 90, 92, 89, 91, 94, 93, 95] },
        { name: 'Group Therapy', data: [65, 68, 72, 75, 74, 78, 80, 77, 79, 82, 81, 84] },
        { name: 'Individual Sessions', data: [85, 87, 89, 91, 90, 93, 95, 92, 94, 96, 95, 97] },
      ],
    },
    {
      title: 'Weekly Session Distribution',
      type: 'bar',
      height: 350,
      options: {
        ...baseChartOptions,
        colors: ['#3C50E0', '#80CAEE', '#6E44FF'],
        chart: {
          ...baseChartOptions.chart,
          type: 'bar',
          height: 335,
          stacked: true,
        },
        xaxis: {
          categories: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        },
        yaxis: {
          title: { text: 'Number of Sessions' },
        },
        plotOptions: {
          bar: {
            horizontal: false,
            columnWidth: '60%',
          },
        },
      },
      series: [
        { name: 'Individual Therapy', data: [45, 52, 48, 61, 55, 35, 28] },
        { name: 'Group Therapy', data: [20, 25, 22, 30, 28, 18, 15] },
        { name: 'Crisis Interventions', data: [5, 8, 6, 9, 7, 4, 3] },
      ],
    },
    {
      title: 'Patient Mood Trends',
      type: 'line',
      height: 300,
      options: {
        ...baseChartOptions,
        colors: ['#10B981', '#F59E0B', '#EF4444'],
        chart: {
          ...baseChartOptions.chart,
          type: 'line',
          height: 300,
        },
        xaxis: {
          categories: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
        },
        yaxis: {
          title: { text: 'Mood Score' },
          min: 0,
          max: 10,
        },
      },
      series: [
        { name: 'Positive Mood', data: [6.5, 7.2, 7.8, 8.1] },
        { name: 'Neutral Mood', data: [5.8, 6.1, 6.4, 6.6] },
        { name: 'Negative Mood', data: [3.2, 2.8, 2.4, 2.1] },
      ],
    },
  ];

  // Grid sections configuration
  const createGridSections = (): GridSection[][] => [
    // First row - Charts
    [
      {
        colSpan: 'col-span-12 xl:col-span-8',
        component: (
          <div className="rounded-sm border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
            <h4 className="text-lg font-semibold text-black dark:text-white mb-4">
              {chartConfigs[0].title}
            </h4>
            <ReactApexChart
              options={chartConfigs[0].options}
              series={chartConfigs[0].series}
              type={chartConfigs[0].type}
              height={chartConfigs[0].height}
            />
          </div>
        ),
      },
      {
        colSpan: 'col-span-12 xl:col-span-4',
        component: (
          <div className="rounded-sm border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
            <h4 className="text-lg font-semibold text-black dark:text-white mb-4">
              {chartConfigs[1].title}
            </h4>
            <ReactApexChart
              options={chartConfigs[1].options}
              series={chartConfigs[1].series}
              type={chartConfigs[1].type}
              height={chartConfigs[1].height}
            />
          </div>
        ),
      },
    ],
    // Second row - Table and Chat
    [
      {
        colSpan: 'col-span-12 xl:col-span-12',
        component: <TableOne />,
      },
      // {
      //   colSpan: 'col-span-12 xl:col-span-4',
      //   component: <ChatCard />,
      // },
    ],
    // Third row - Additional mood trends
    [
      {
        colSpan: 'col-span-12',
        component: (
          <div className="rounded-sm border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
            <h4 className="text-lg font-semibold text-black dark:text-white mb-4">
              {chartConfigs[2].title}
            </h4>
            <ReactApexChart
              options={chartConfigs[2].options}
              series={chartConfigs[2].series}
              type={chartConfigs[2].type}
              height={chartConfigs[2].height}
            />
          </div>
        ),
      },
    ],
  ];

  // Component renderers
  const renderStatsGrid = () => (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:gap-6">
      {statsData.map((stat, index) => (
        <CardDataStats
          key={index}
          title={stat.title}
          total={stat.total}
          rate={stat.rate}
          levelUp={stat.levelUp}
        >
          <stat.icon className="fill-primary dark:fill-white" width="22" height="18" />
        </CardDataStats>
      ))}
    </div>
  );

  const renderGridSection = (sections: GridSection[], index: number) => (
    <div key={index} className="mt-6 grid grid-cols-12 gap-6">
      {sections.map((section, sectionIndex) => (
        <div key={sectionIndex} className={section.colSpan}>
          {section.component}
        </div>
      ))}
    </div>
  );

  const gridSections = createGridSections();

  return (
    <>
      <div className="mb-6">
        <WelcomeBanner />
      </div>
      {/* Stats Cards */}
      {renderStatsGrid()}

      {/* Grid Sections */}
      {gridSections.map((sections, index) => renderGridSection(sections, index))}
    </>
  );
};

export default Dashboard;