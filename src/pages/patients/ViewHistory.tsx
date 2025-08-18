'use client';

import { useState, useMemo, useCallback } from 'react';
import {
  Search,
  Calendar,
  ChevronDown,
  ChevronUp,
  User,
  Loader2,
  FileText,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { useParams } from 'react-router-dom';
import {
  useGetPatientByIdQuery,
  useGetSessionsQuery,
} from '../../services/api';
import { useDebounce } from '@/hooks/useDebounce';

interface Session {
  id: string;
  patient: { id: string; name: string; email: string };
  therapist: { id: string; full_name: string; email: string };
  datetime: string;
  duration: number;
  notes?: string;
  attachments?: string[];
  status: 'upcoming' | 'completed' | 'missed' | 'cancelled' | 'rescheduled';
  attendance_marked: boolean;
  created_at: string;
  updated_at: string;
}

export default function PatientHistory() {
  const { id: patientId } = useParams<{ id: string }>();
  const [expandedSessions, setExpandedSessions] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  // Debounce search
  const debouncedSearch = useDebounce(searchTerm, 500);

  // Optimized patient data fetching
  const {
    data: patientData,
    isLoading: isLoadingPatient,
    isError: isErrorPatient,
    error: patientError,
  } = useGetPatientByIdQuery(patientId!, {
    skip: !patientId,
    refetchOnMountOrArgChange: 300,
    refetchOnFocus: false,
    refetchOnReconnect: false,
  });

  // Optimized sessions fetching with search
  const {
    data: sessionsData,
    isLoading: isLoadingSessions,
    isError: isErrorSessions,
    error: sessionsError,
  } = useGetSessionsQuery(
    {
      patientId,
      pageSize: 20, // Get more sessions to reduce pagination
    },
    {
      skip: !patientId,
      refetchOnMountOrArgChange: 180, // 3 minutes for sessions
      refetchOnFocus: false,
      refetchOnReconnect: false,
    },
  );

  const sessions: Session[] = sessionsData?.sessions || [];

  // Memoized session filtering
  const filteredSessions = useMemo(() => {
    if (!debouncedSearch) return sessions;

    const searchLower = debouncedSearch.toLowerCase();
    return sessions.filter(
      (session) =>
        session.notes?.toLowerCase().includes(searchLower) ||
        session.status.toLowerCase().includes(searchLower) ||
        session.therapist.full_name.toLowerCase().includes(searchLower),
    );
  }, [sessions, debouncedSearch]);

  const toggleSession = useCallback((sessionId: string) => {
    setExpandedSessions((prev) =>
      prev.includes(sessionId)
        ? prev.filter((id) => id !== sessionId)
        : [...prev, sessionId],
    );
  }, []);

  const getStatusColor = useCallback((status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'upcoming':
        return 'bg-blue-100 text-blue-800';
      case 'missed':
        return 'bg-red-100 text-red-800';
      case 'cancelled':
        return 'bg-gray-100 text-gray-800';
      case 'rescheduled':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }, []);

  if (isLoadingPatient || isLoadingSessions) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="ml-2">Loading patient history...</p>
      </div>
    );
  }

  if (isErrorPatient || isErrorSessions) {
    return (
      <div className="flex items-center justify-center h-96 text-red-500">
        <p>
          Error loading history:{' '}
          {(patientError as any)?.data?.message ||
            (sessionsError as any)?.data?.message ||
            'An unknown error occurred.'}
        </p>
      </div>
    );
  }

  if (!patientData) {
    return (
      <div className="flex items-center justify-center h-96 text-muted-foreground">
        <p>Patient not found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h1 className="text-2xl font-bold">
          Patient History for {patientData.name}
        </h1>
        <div className="relative w-full md:w-64">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search sessions..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Patient Summary Card */}
      <Card>
        <CardHeader className="bg-muted/50">
          <CardTitle>Patient Summary</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <div className="text-sm font-medium text-muted-foreground">
                Patient
              </div>
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage
                    src="/placeholder.svg?height=40&width=40"
                    alt={patientData.name}
                  />
                  <AvatarFallback>{patientData.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  <div className="font-medium">{patientData.name}</div>
                  <div className="text-sm text-muted-foreground">
                    ID: {patientData.id}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-sm font-medium text-muted-foreground">
                Demographics
              </div>
              <div className="space-y-1">
                {patientData.dob && (
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">
                      DOB: {new Date(patientData.dob).toLocaleDateString()}
                    </span>
                  </div>
                )}
                {patientData.gender && (
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">
                      Gender: {patientData.gender}
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <span className="text-sm">Email: {patientData.email}</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-sm font-medium text-muted-foreground">
                Primary Therapist
              </div>
              {patientData.assigned_therapist_info ? (
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage
                      src="/placeholder.svg?height=40&width=40"
                      alt={patientData.assigned_therapist_info.full_name}
                    />
                    <AvatarFallback>
                      {patientData.assigned_therapist_info.full_name.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="font-medium">
                      {patientData.assigned_therapist_info.full_name}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {patientData.assigned_therapist_info.specialty ||
                        'Therapist'}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No therapist assigned
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Sessions Section */}
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">Therapy Sessions</h2>
        <p className="text-sm text-muted-foreground">
          Showing {filteredSessions.length} of {sessions.length} sessions
          {isLoadingSessions && ' (updating...)'}
        </p>
      </div>

      <div className="space-y-4">
        {filteredSessions.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>
              {searchTerm
                ? 'No sessions found matching your search.'
                : 'No sessions found for this patient.'}
            </p>
          </div>
        ) : (
          filteredSessions.map((session) => {
            const isExpanded = expandedSessions.includes(session.id);
            const sessionDate = new Date(session.datetime);
            return (
              <Card
                key={session.id}
                className={isExpanded ? 'border-primary' : ''}
              >
                <div
                  className="p-4 cursor-pointer flex items-start justify-between hover:bg-muted/30 transition-colors"
                  onClick={() => toggleSession(session.id)}
                >
                  <div className="flex items-start gap-4 flex-1">
                    <div className="hidden sm:flex flex-col items-center">
                      <div className="bg-muted rounded-full p-2">
                        <Calendar className="h-5 w-5" />
                      </div>
                      {!isExpanded && (
                        <div className="h-full w-px bg-border mt-2"></div>
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="font-medium">
                        {sessionDate.toLocaleDateString()} at{' '}
                        {sessionDate.toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        {session.therapist.full_name} • {session.duration}{' '}
                        minutes
                      </div>
                      {!isExpanded && session.notes && (
                        <div className="mt-2 text-sm line-clamp-2">
                          {session.notes}
                        </div>
                      )}
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Badge className={getStatusColor(session.status)}>
                          {session.status}
                        </Badge>
                        {session.attendance_marked && (
                          <Badge
                            variant="outline"
                            className="text-green-600 border-green-600"
                          >
                            Attended
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="shrink-0">
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                {isExpanded && (
                  <>
                    <Separator />
                    <CardContent className="p-4 pt-4">
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <h4 className="font-medium text-sm mb-2">
                              Session Details
                            </h4>
                            <div className="space-y-1 text-sm">
                              <p>
                                <span className="font-medium">Duration:</span>{' '}
                                {session.duration} minutes
                              </p>
                              <p>
                                <span className="font-medium">Status:</span>{' '}
                                <Badge
                                  className={getStatusColor(session.status)}
                                  size="sm"
                                >
                                  {session.status}
                                </Badge>
                              </p>
                              <p>
                                <span className="font-medium">Attendance:</span>{' '}
                                {session.attendance_marked
                                  ? 'Marked'
                                  : 'Not marked'}
                              </p>
                            </div>
                          </div>
                          <div>
                            <h4 className="font-medium text-sm mb-2">
                              Therapist
                            </h4>
                            <div className="flex items-center gap-3">
                              <Avatar className="h-8 w-8">
                                <AvatarImage
                                  src="/placeholder.svg?height=32&width=32"
                                  alt={session.therapist.full_name}
                                />
                                <AvatarFallback>
                                  {session.therapist.full_name.charAt(0)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium text-sm">
                                  {session.therapist.full_name}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {session.therapist.email}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>

                        {session.notes && (
                          <div>
                            <h4 className="font-medium text-sm mb-2">
                              Session Notes
                            </h4>
                            <div className="bg-muted/30 rounded-md p-3">
                              <p className="text-sm whitespace-pre-wrap">
                                {session.notes}
                              </p>
                            </div>
                          </div>
                        )}

                        {session.attachments &&
                          session.attachments.length > 0 && (
                            <div>
                              <h4 className="font-medium text-sm mb-2">
                                Attachments
                              </h4>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {session.attachments.map(
                                  (attachment, index) => (
                                    <a
                                      key={index}
                                      href={attachment}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex items-center gap-2 p-2 border rounded-md hover:bg-muted/30 transition-colors"
                                    >
                                      <FileText className="h-4 w-4 text-muted-foreground" />
                                      <span className="text-sm truncate">
                                        {attachment.split('/').pop()}
                                      </span>
                                    </a>
                                  ),
                                )}
                              </div>
                            </div>
                          )}
                      </div>
                    </CardContent>
                  </>
                )}
              </Card>
            );
          })
        )}
      </div>

      {/* Load More Button if there are more sessions */}
      {sessions.length >= 20 && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            onClick={() => {
              /* Implement load more */
            }}
          >
            Load More Sessions
          </Button>
        </div>
      )}
    </div>
  );
}
