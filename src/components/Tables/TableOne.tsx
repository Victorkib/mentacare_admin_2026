import { User, Calendar, Clock, TrendingUp, AlertCircle } from 'lucide-react';

interface PatientSession {
  id: string;
  patientName: string;
  therapistName: string;
  sessionType: string;
  duration: number; // in minutes
  completionRate: number; // percentage
  moodScore: number; // 1-10 scale
  status: 'completed' | 'in-progress' | 'cancelled' | 'scheduled';
  lastSession: string; // date
}

const patientSessionData: PatientSession[] = [
  {
    id: 'PS001',
    patientName: 'Sarah Johnson',
    therapistName: 'Dr. Emily Watson',
    sessionType: 'CBT Individual',
    duration: 50,
    completionRate: 92,
    moodScore: 7.2,
    status: 'completed',
    lastSession: '2024-01-15'
  },
  {
    id: 'PS002',
    patientName: 'Michael Chen',
    therapistName: 'Dr. James Miller',
    sessionType: 'Group Therapy',
    duration: 90,
    completionRate: 88,
    moodScore: 6.8,
    status: 'completed',
    lastSession: '2024-01-14'
  },
  {
    id: 'PS003',
    patientName: 'Emma Williams',
    therapistName: 'Dr. Sarah Davis',
    sessionType: 'EMDR Individual',
    duration: 60,
    completionRate: 95,
    moodScore: 8.1,
    status: 'completed',
    lastSession: '2024-01-13'
  },
  {
    id: 'PS004',
    patientName: 'David Rodriguez',
    therapistName: 'Dr. Michael Brown',
    sessionType: 'Family Therapy',
    duration: 75,
    completionRate: 85,
    moodScore: 6.5,
    status: 'in-progress',
    lastSession: '2024-01-12'
  },
  {
    id: 'PS005',
    patientName: 'Lisa Thompson',
    therapistName: 'Dr. Jennifer Wilson',
    sessionType: 'Crisis Intervention',
    duration: 45,
    completionRate: 78,
    moodScore: 4.2,
    status: 'scheduled',
    lastSession: '2024-01-11'
  }
];

const getStatusColor = (status: PatientSession['status']): string => {
  const statusColors = {
    completed: 'text-meta-3',
    'in-progress': 'text-meta-6',
    cancelled: 'text-meta-1',
    scheduled: 'text-meta-5'
  };
  return statusColors[status];
};

const getStatusIcon = (status: PatientSession['status']) => {
  const iconProps = { className: "w-4 h-4" };
  
  switch (status) {
    case 'completed':
      return <TrendingUp {...iconProps} className="w-4 h-4 text-meta-3" />;
    case 'in-progress':
      return <Clock {...iconProps} className="w-4 h-4 text-meta-6" />;
    case 'cancelled':
      return <AlertCircle {...iconProps} className="w-4 h-4 text-meta-1" />;
    case 'scheduled':
      return <Calendar {...iconProps} className="w-4 h-4 text-meta-5" />;
    default:
      return <User {...iconProps} />;
  }
};

const getMoodScoreColor = (score: number): string => {
  if (score >= 8) return 'text-meta-3'; // Green for good mood
  if (score >= 6) return 'text-meta-6'; // Blue for neutral mood
  if (score >= 4) return 'text-meta-5'; // Yellow for low mood
  return 'text-meta-1'; // Red for concerning mood
};

const TableOne = () => {
  const tableHeaders = [
    { label: 'Patient', key: 'patient' },
    { label: 'Session Type', key: 'sessionType' },
    { label: 'Duration (min)', key: 'duration' },
    { label: 'Completion %', key: 'completion', hidden: 'sm:block' },
    { label: 'Mood Score', key: 'moodScore', hidden: 'sm:block' },
    { label: 'Status', key: 'status', hidden: 'lg:block' }
  ];

  return (
    <div className="rounded-sm border border-stroke bg-white px-5 pt-6 pb-2.5 shadow-default dark:border-strokedark dark:bg-boxdark sm:px-7.5 xl:pb-1">
      <h4 className="mb-6 text-xl font-semibold text-black dark:text-white">
        Recent Patient Sessions
      </h4>

      <div className="flex flex-col">
        {/* Table Headers */}
        <div className="grid grid-cols-3 rounded-sm bg-gray-2 dark:bg-meta-4 sm:grid-cols-5 lg:grid-cols-6">
          {tableHeaders.map((header, index) => (
            <div 
              key={header.key}
              className={`p-2.5 xl:p-5 ${
                header.hidden ? `hidden ${header.hidden}` : ''
              } ${index > 2 ? 'text-center' : ''}`}
            >
              <h5 className="text-sm font-medium uppercase xsm:text-base">
                {header.label}
              </h5>
            </div>
          ))}
        </div>

        {/* Table Rows */}
        {patientSessionData.map((session, index) => (
          <div
            className={`grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-6 ${
              index === patientSessionData.length - 1
                ? ''
                : 'border-b border-stroke dark:border-strokedark'
            }`}
            key={session.id}
          >
            {/* Patient Info */}
            <div className="flex items-center gap-3 p-2.5 xl:p-5">
              <div className="flex-shrink-0">
                <User className="w-8 h-8 text-primary" />
              </div>
              <div className="hidden sm:block">
                <p className="text-black dark:text-white font-medium">
                  {session.patientName}
                </p>
                <p className="text-sm text-meta-4">
                  {session.therapistName}
                </p>
              </div>
            </div>

            {/* Session Type */}
            <div className="flex items-center p-2.5 xl:p-5">
              <p className="text-black dark:text-white text-sm">
                {session.sessionType}
              </p>
            </div>

            {/* Duration */}
            <div className="flex items-center justify-center p-2.5 xl:p-5">
              <p className="text-black dark:text-white">
                {session.duration}
              </p>
            </div>

            {/* Completion Rate */}
            <div className="hidden items-center justify-center p-2.5 sm:flex xl:p-5">
              <p className="text-meta-3 font-medium">
                {session.completionRate}%
              </p>
            </div>

            {/* Mood Score */}
            <div className="hidden items-center justify-center p-2.5 sm:flex xl:p-5">
              <p className={`font-medium ${getMoodScoreColor(session.moodScore)}`}>
                {session.moodScore}/10
              </p>
            </div>

            {/* Status */}
            <div className="hidden items-center justify-center p-2.5 lg:flex xl:p-5">
              <div className="flex items-center gap-2">
                {getStatusIcon(session.status)}
                <span className={`text-sm font-medium capitalize ${getStatusColor(session.status)}`}>
                  {session.status.replace('-', ' ')}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Summary Footer */}
      <div className="mt-4 p-4 bg-gray-1 dark:bg-meta-4 rounded-sm">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div>
            <p className="text-sm text-meta-4">Total Sessions</p>
            <p className="text-lg font-semibold text-black dark:text-white">
              {patientSessionData.length}
            </p>
          </div>
          <div>
            <p className="text-sm text-meta-4">Avg Duration</p>
            <p className="text-lg font-semibold text-black dark:text-white">
              {Math.round(patientSessionData.reduce((sum, session) => sum + session.duration, 0) / patientSessionData.length)} min
            </p>
          </div>
          <div className="hidden sm:block">
            <p className="text-sm text-meta-4">Avg Completion</p>
            <p className="text-lg font-semibold text-meta-3">
              {Math.round(patientSessionData.reduce((sum, session) => sum + session.completionRate, 0) / patientSessionData.length)}%
            </p>
          </div>
          <div className="hidden sm:block">
            <p className="text-sm text-meta-4">Avg Mood Score</p>
            <p className="text-lg font-semibold text-meta-6">
              {(patientSessionData.reduce((sum, session) => sum + session.moodScore, 0) / patientSessionData.length).toFixed(1)}/10
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TableOne;