'use client';

import type React from 'react';
import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Search,
  Flag,
  AlertTriangle,
  Edit,
  Trash2,
  X,
  CheckCircle,
  Loader2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  useGetPatientsQuery,
  useFlagPatientMutation,
  useUpdatePatientMutation,
} from '../../services/api';
import type { Patient } from './columns';
import { AlertCircle } from 'lucide-react'; // This import was missing in the original code
import { useDebounce } from '@/hooks/useDebounce'; // Custom debounce hook

interface PatientFlag {
  id: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  urgency: 'low' | 'medium' | 'high';
  notes: string;
  flaggedBy: string;
  flaggedDate: string;
  lastUpdated: string;
}

export default function PatientFlagging(): JSX.Element {
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [patientSearch, setPatientSearch] = useState<string>('');
  const [showPatientDropdown, setShowPatientDropdown] =
    useState<boolean>(false);
  const [flagNotes, setFlagNotes] = useState<string>('');
  const [urgency, setUrgency] = useState<'low' | 'medium' | 'high'>('medium');
  const [flaggedPatients, setFlaggedPatients] = useState<PatientFlag[]>([]);
  const [editingFlag, setEditingFlag] = useState<PatientFlag | null>(null);
  const [showSuccessToast, setShowSuccessToast] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>('');

  // Debounce search to reduce API calls
  const debouncedSearch = useDebounce(patientSearch, 500);

  // Optimized patient fetching with minimal data
  const {
    data: patientsData,
    isLoading: isLoadingPatients,
    isError: isErrorPatients,
    error: patientsError,
  } = useGetPatientsQuery(
    {
      keyword: debouncedSearch,
      pageSize: 20, // Get more results to reduce pagination calls
    },
    {
      skip: !debouncedSearch, // Skip query if no search term
      refetchOnMountOrArgChange: 300, // 5 minutes
      refetchOnFocus: false,
      refetchOnReconnect: false,
    },
  );

  const [
    flagPatient,
    {
      isLoading: isFlagging,
      isSuccess: isFlagSuccess,
      isError: isFlagError,
      error: flagError,
    },
  ] = useFlagPatientMutation();
  const [
    updatePatient,
    {
      isLoading: isUpdatingPatient,
      isSuccess: isUpdatePatientSuccess,
      isError: isUpdatePatientError,
      error: updatePatientError,
    },
  ] = useUpdatePatientMutation();

  // Memoize filtered patients to avoid recalculation
  const filteredPatients = useMemo(() => {
    if (!patientsData?.patients) return [];

    return patientsData.patients.filter(
      (patient) =>
        patient.name.toLowerCase().includes(patientSearch.toLowerCase()) ||
        patient.email.toLowerCase().includes(patientSearch.toLowerCase()),
    );
  }, [patientsData?.patients, patientSearch]);

  // Memoize flagged patients processing
  const processedFlaggedPatients = useMemo(() => {
    if (!patientsData?.patients) return [];

    const flags: PatientFlag[] = [];
    patientsData.patients.forEach((patient) => {
      patient.flags?.forEach((flagNote, index) => {
        let parsedUrgency: 'low' | 'medium' | 'high' = 'medium';
        if (flagNote.toLowerCase().includes('high urgency'))
          parsedUrgency = 'high';
        else if (flagNote.toLowerCase().includes('low urgency'))
          parsedUrgency = 'low';

        flags.push({
          id: `${patient.id}-${index}`,
          patientId: patient.id,
          patientName: patient.name,
          patientEmail: patient.email,
          urgency: parsedUrgency,
          notes: flagNote,
          flaggedBy: 'System',
          flaggedDate: patient.updated_at || patient.created_at,
          lastUpdated: patient.updated_at || patient.created_at,
        });
      });
    });
    return flags;
  }, [patientsData?.patients]);

  useEffect(() => {
    setFlaggedPatients(processedFlaggedPatients);
  }, [processedFlaggedPatients]);

  // Optimized toast handling
  useEffect(() => {
    if (isFlagSuccess) {
      setToastMessage('Patient flagged successfully!');
      setShowSuccessToast(true);
      // Reset form
      setSelectedPatient(null);
      setPatientSearch('');
      setFlagNotes('');
      setUrgency('medium');
      setTimeout(() => setShowSuccessToast(false), 3000);
    }
    if (isFlagError) {
      setToastMessage(
        `Flagging failed: ${
          (flagError as any)?.data?.message || 'Unknown error'
        }`,
      );
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 5000);
    }
    if (isUpdatePatientSuccess) {
      setToastMessage('Flag updated/removed successfully!');
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 3000);
    }
    if (isUpdatePatientError) {
      setToastMessage(
        `Update/Removal failed: ${
          (updatePatientError as any)?.data?.message || 'Unknown error'
        }`,
      );
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 5000);
    }
  }, [
    isFlagSuccess,
    isFlagError,
    flagError,
    isUpdatePatientSuccess,
    isUpdatePatientError,
    updatePatientError,
  ]);

  const handlePatientSelect = useCallback((patient: Patient): void => {
    setSelectedPatient(patient);
    setPatientSearch(patient.name);
    setShowPatientDropdown(false);
  }, []);

  const handleFlagPatient = useCallback(async (): Promise<void> => {
    if (!selectedPatient || !flagNotes.trim()) return;

    const flagString = `[${urgency.toUpperCase()} Urgency] ${flagNotes.trim()}`;

    try {
      await flagPatient({
        patientId: selectedPatient.id,
        flag: flagString,
      }).unwrap();
    } catch (err) {
      console.error('Failed to flag patient:', err);
    }
  }, [selectedPatient, flagNotes, urgency, flagPatient]);

  const handleEditFlag = useCallback((flag: PatientFlag): void => {
    setEditingFlag(flag);
  }, []);

  const handleUpdateFlag = useCallback(async (): Promise<void> => {
    if (!editingFlag) return;

    const patientToUpdate = patientsData?.patients.find(
      (p) => p.id === editingFlag.patientId,
    );
    if (!patientToUpdate) return;

    const oldFlagString = flaggedPatients.find((f) => f.id === editingFlag.id)
      ?.notes;
    let updatedFlags = patientToUpdate.flags ? [...patientToUpdate.flags] : [];

    if (oldFlagString) {
      updatedFlags = updatedFlags.filter((f) => f !== oldFlagString);
    }

    const newFlagString = `[${editingFlag.urgency.toUpperCase()} Urgency] ${editingFlag.notes.trim()}`;
    updatedFlags.push(newFlagString);

    try {
      await updatePatient({
        id: patientToUpdate.id,
        flags: updatedFlags,
      }).unwrap();
      setEditingFlag(null);
    } catch (err) {
      console.error('Failed to update flag:', err);
    }
  }, [editingFlag, patientsData?.patients, flaggedPatients, updatePatient]);

  const handleDeleteFlag = useCallback(
    async (flagId: string): Promise<void> => {
      const flagToRemove = flaggedPatients.find((flag) => flag.id === flagId);
      if (!flagToRemove) return;

      const patientToUpdate = patientsData?.patients.find(
        (p) => p.id === flagToRemove.patientId,
      );
      if (!patientToUpdate) return;

      const updatedFlags =
        patientToUpdate.flags?.filter((f) => f !== flagToRemove.notes) || [];

      try {
        await updatePatient({
          id: patientToUpdate.id,
          flags: updatedFlags,
        }).unwrap();
      } catch (err) {
        console.error('Failed to delete flag:', err);
      }
    },
    [flaggedPatients, patientsData?.patients, updatePatient],
  );

  const getUrgencyColor = useCallback(
    (urgency: 'low' | 'medium' | 'high'): string => {
      switch (urgency) {
        case 'low':
          return 'bg-green-100 text-green-800 border-green-200';
        case 'medium':
          return 'bg-yellow-100 text-yellow-800 border-yellow-200';
        case 'high':
          return 'bg-red-100 text-red-800 border-red-200';
        default:
          return 'bg-gray-100 text-gray-800 border-gray-200';
      }
    },
    [],
  );

  const getUrgencyIcon = useCallback(
    (urgency: 'low' | 'medium' | 'high'): JSX.Element => {
      switch (urgency) {
        case 'low':
          return <Flag className="h-4 w-4" />;
        case 'medium':
          return <Flag className="h-4 w-4" />;
        case 'high':
          return <AlertTriangle className="h-4 w-4" />;
        default:
          return <Flag className="h-4 w-4" />;
      }
    },
    [],
  );

  if (isLoadingPatients && !patientsData) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="ml-2">Loading patients...</p>
      </div>
    );
  }

  if (isErrorPatients) {
    return (
      <div className="flex items-center justify-center h-96 text-red-500">
        <p>
          Error loading patients:{' '}
          {(patientsError as any)?.data?.message ||
            'An unknown error occurred.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Success/Error Toast */}
      {showSuccessToast && (
        <div
          className={`fixed top-4 right-4 z-50 ${
            isFlagSuccess || isUpdatePatientSuccess
              ? 'bg-green-50 border-green-200 text-green-800'
              : 'bg-red-50 border-red-200 text-red-800'
          } rounded-lg p-4 shadow-lg`}
        >
          <div className="flex items-center gap-3">
            {isFlagSuccess || isUpdatePatientSuccess ? (
              <CheckCircle className="h-5 w-5 text-green-600" />
            ) : (
              <AlertCircle className="h-5 w-5 text-red-600" />
            )}
            <div>
              <p className="font-medium">{toastMessage}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className={`h-6 w-6 ${
                isFlagSuccess || isUpdatePatientSuccess
                  ? 'text-green-600 hover:bg-green-100'
                  : 'text-red-600 hover:bg-red-100'
              }`}
              onClick={() => setShowSuccessToast(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h1 className="text-2xl font-bold">Patient Flagging System</h1>
      </div>

      {/* Flag Patient Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Flag className="h-5 w-5" />
            Flag Patient for Special Attention
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Patient Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Select Patient</label>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search patients..."
                className="pl-8"
                value={patientSearch}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  setPatientSearch(e.target.value);
                  setShowPatientDropdown(true);
                }}
                onFocus={() => setShowPatientDropdown(true)}
              />

              {showPatientDropdown && patientSearch && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
                  {isLoadingPatients ? (
                    <div className="p-3 text-sm text-muted-foreground flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Searching...
                    </div>
                  ) : filteredPatients.length > 0 ? (
                    filteredPatients.map((patient) => (
                      <div
                        key={patient.id}
                        className="p-3 hover:bg-gray-50 cursor-pointer border-b last:border-b-0"
                        onClick={() => handlePatientSelect(patient)}
                      >
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback>
                              {patient.name.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <p className="font-medium text-sm">
                              {patient.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {patient.email}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-3 text-sm text-muted-foreground">
                      {debouncedSearch
                        ? 'No patients found'
                        : 'Start typing to search...'}
                    </div>
                  )}
                </div>
              )}
            </div>

            {selectedPatient && (
              <Card className="bg-muted/30">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback>
                        {selectedPatient.name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium">{selectedPatient.name}</p>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {selectedPatient.email}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Urgency Level */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Urgency Level</label>
            <div className="flex gap-2">
              {(['low', 'medium', 'high'] as const).map((level) => (
                <Button
                  key={level}
                  variant={urgency === level ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setUrgency(level)}
                >
                  {getUrgencyIcon(level)}
                  <span className="ml-1 capitalize">{level}</span>
                </Button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Notes</label>
            <textarea
              className="w-full min-h-[100px] p-3 border border-gray-200 rounded-md resize-vertical focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Describe the reason for flagging this patient..."
              value={flagNotes}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                setFlagNotes(e.target.value)
              }
            />
          </div>

          <div className="flex justify-end">
            <Button
              onClick={handleFlagPatient}
              disabled={!selectedPatient || !flagNotes.trim() || isFlagging}
              className="w-full md:w-auto text-white dark:text-white"
            >
              {isFlagging ? 'Flagging...' : 'Flag Patient'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Flagged Patients List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Flagged Patients ({flaggedPatients.length})</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {flaggedPatients.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Flag className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No patients have been flagged yet.</p>
            </div>
          ) : (
            flaggedPatients.map((flag) => (
              <Card key={flag.id} className="border-l-4 border-l-orange-500">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback>
                            {flag.patientName.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{flag.patientName}</p>
                          <p className="text-sm text-muted-foreground">
                            {flag.patientEmail}
                          </p>
                        </div>
                        <Badge
                          className={`${getUrgencyColor(flag.urgency)} border`}
                        >
                          {getUrgencyIcon(flag.urgency)}
                          <span className="ml-1 capitalize">
                            {flag.urgency}
                          </span>
                        </Badge>
                      </div>

                      <p className="text-sm mb-3">{flag.notes}</p>

                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>
                          Flagged:{' '}
                          {new Date(flag.flaggedDate).toLocaleDateString()}
                        </span>
                        <span>
                          Updated:{' '}
                          {new Date(flag.lastUpdated).toLocaleDateString()}
                        </span>
                        <span>By: {flag.flaggedBy}</span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleEditFlag(flag)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleDeleteFlag(flag.id)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </CardContent>
      </Card>

      {/* Edit Flag Modal */}
      {editingFlag && (
        <div className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center z-50">
          <Card className="w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Edit className="h-5 w-5 text-zinc-700 dark:text-zinc-300" />
                Edit Patient Flag
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Patient Info */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Patient</label>
                <div className="flex items-center gap-3 p-3 bg-muted/30 dark:bg-zinc-800 rounded-md">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>
                      {editingFlag.patientName.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium text-sm">
                      {editingFlag.patientName}
                    </p>
                    <p className="text-xs text-muted-foreground dark:text-zinc-400">
                      {editingFlag.patientEmail}
                    </p>
                  </div>
                </div>
              </div>

              {/* Urgency Level */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Urgency Level</label>
                <div className="flex gap-2">
                  {(['low', 'medium', 'high'] as const).map((level) => (
                    <Button
                      key={level}
                      variant={
                        editingFlag.urgency === level ? 'default' : 'outline'
                      }
                      size="sm"
                      onClick={() =>
                        setEditingFlag({ ...editingFlag, urgency: level })
                      }
                      className="capitalize"
                    >
                      {getUrgencyIcon(level)}
                      <span className="ml-1">{level}</span>
                    </Button>
                  ))}
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Notes</label>
                <textarea
                  className="w-full min-h-[100px] p-3 rounded-md resize-vertical border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={editingFlag.notes}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    setEditingFlag({ ...editingFlag, notes: e.target.value })
                  }
                  placeholder="Add any relevant notes..."
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3 justify-end">
                <Button
                  variant="outline"
                  className="bg-transparent hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-300 dark:border-zinc-700"
                  onClick={() => setEditingFlag(null)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleUpdateFlag}
                  disabled={!editingFlag.notes.trim() || isUpdatingPatient}
                  className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white dark:text-white"
                >
                  {isUpdatingPatient ? 'Updating...' : 'Update Flag'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
