'use client';

import type React from 'react';
import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Search,
  User,
  UserCheck,
  AlertCircle,
  CheckCircle,
  X,
  Loader2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import {
  useGetPatientsQuery,
  useGetTherapistsQuery,
  useAssignTherapistToPatientMutation,
} from '../../services/api';
import type { Patient } from './columns';
import { useDebounce } from '@/hooks/useDebounce';
import type { JSX } from 'react';

interface Therapist {
  id: string;
  full_name: string;
  email: string;
  specialty: string;
  assigned_patients_count?: number;
  documents?: string[];
  created_at: string;
  updated_at: string;
}

export default function TherapistAssignment(): JSX.Element {
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [selectedTherapist, setSelectedTherapist] = useState<Therapist | null>(
    null,
  );
  const [patientSearch, setPatientSearch] = useState<string>('');
  const [therapistSearch, setTherapistSearch] = useState<string>('');
  const [showPatientDropdown, setShowPatientDropdown] =
    useState<boolean>(false);
  const [showTherapistDropdown, setShowTherapistDropdown] =
    useState<boolean>(false);
  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);
  const [showSuccessToast, setShowSuccessToast] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>('');

  // Debounce searches to reduce API calls
  const debouncedPatientSearch = useDebounce(patientSearch, 500);
  const debouncedTherapistSearch = useDebounce(therapistSearch, 500);

  // Optimized patient fetching
  const {
    data: patientsData,
    isLoading: isLoadingPatients,
    isError: isErrorPatients,
    error: patientsError,
  } = useGetPatientsQuery(
    {
      keyword: debouncedPatientSearch,
      pageSize: 15, // Reasonable size for dropdown
    },
    {
      skip: !debouncedPatientSearch,
      refetchOnMountOrArgChange: 300,
      refetchOnFocus: false,
      refetchOnReconnect: false,
    },
  );

  // Optimized therapist fetching
  const {
    data: therapistsData,
    isLoading: isLoadingTherapists,
    isError: isErrorTherapists,
    error: therapistsError,
  } = useGetTherapistsQuery(
    {
      keyword: debouncedTherapistSearch,
      pageSize: 15,
    },
    {
      skip: !debouncedTherapistSearch,
      refetchOnMountOrArgChange: 300,
      refetchOnFocus: false,
      refetchOnReconnect: false,
    },
  );

  const [
    assignTherapist,
    {
      isLoading: isAssigning,
      isSuccess: isAssignSuccess,
      isError: isAssignError,
      error: assignError,
    },
  ] = useAssignTherapistToPatientMutation();

  // Memoized filtered data
  const filteredPatients = useMemo(() => {
    if (!patientsData?.patients) return [];
    return patientsData.patients.filter(
      (patient) =>
        patient.name.toLowerCase().includes(patientSearch.toLowerCase()) ||
        patient.email.toLowerCase().includes(patientSearch.toLowerCase()),
    );
  }, [patientsData?.patients, patientSearch]);

  const filteredTherapists = useMemo(() => {
    if (!therapistsData?.therapists) return [];
    return therapistsData.therapists.filter(
      (therapist) =>
        therapist.full_name
          .toLowerCase()
          .includes(therapistSearch.toLowerCase()) ||
        therapist.specialty
          .toLowerCase()
          .includes(therapistSearch.toLowerCase()),
    );
  }, [therapistsData?.therapists, therapistSearch]);

  // Optimized toast handling
  useEffect(() => {
    if (isAssignSuccess) {
      setToastMessage('Therapist assigned successfully!');
      setShowSuccessToast(true);
      // Reset form after successful assignment
      setSelectedPatient(null);
      setSelectedTherapist(null);
      setPatientSearch('');
      setTherapistSearch('');
      setTimeout(() => setShowSuccessToast(false), 3000);
    }
    if (isAssignError) {
      setToastMessage(
        `Assignment failed: ${
          (assignError as any)?.data?.message || 'Unknown error'
        }`,
      );
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 5000);
    }
  }, [isAssignSuccess, isAssignError, assignError]);

  const handlePatientSelect = useCallback((patient: Patient): void => {
    setSelectedPatient(patient);
    setPatientSearch(patient.name);
    setShowPatientDropdown(false);
  }, []);

  const handleTherapistSelect = useCallback((therapist: Therapist): void => {
    setSelectedTherapist(therapist);
    setTherapistSearch(therapist.full_name);
    setShowTherapistDropdown(false);
  }, []);

  const handleAssignment = useCallback(async (): Promise<void> => {
    if (selectedPatient && selectedTherapist) {
      setShowConfirmModal(false);
      try {
        await assignTherapist({
          patientId: selectedPatient.id,
          therapistId: selectedTherapist.id,
        }).unwrap();
      } catch (err) {
        console.error('Failed to assign therapist:', err);
      }
    }
  }, [selectedPatient, selectedTherapist, assignTherapist]);

  // Loading state for both queries
  const isLoading =
    (isLoadingPatients && debouncedPatientSearch) ||
    (isLoadingTherapists && debouncedTherapistSearch);
  const hasError = isErrorPatients || isErrorTherapists;

  if (hasError) {
    return (
      <div className="flex items-center justify-center h-96 text-red-500">
        <p>
          Error loading data:{' '}
          {(patientsError as any)?.data?.message ||
            (therapistsError as any)?.data?.message ||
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
            isAssignSuccess
              ? 'bg-green-50 border-green-200 text-green-800'
              : 'bg-red-50 border-red-200 text-red-800'
          } rounded-lg p-4 shadow-lg`}
        >
          <div className="flex items-center gap-3">
            {isAssignSuccess ? (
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
                isAssignSuccess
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
        <h1 className="text-2xl font-bold">Assign Therapist</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Patient Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Select Patient
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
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
                      Searching patients...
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
                      {debouncedPatientSearch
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
                  <div className="flex items-start gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback>
                        {selectedPatient.name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium">{selectedPatient.name}</p>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        {selectedPatient.email}
                      </p>
                      <div className="text-sm">
                        <p className="font-medium text-muted-foreground">
                          Current Therapist:
                        </p>
                        <p className="text-blue-600">
                          {selectedPatient.assigned_therapist_info?.full_name ||
                            'Unassigned'}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </CardContent>
        </Card>

        {/* Therapist Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCheck className="h-5 w-5" />
              Select Therapist
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search therapists..."
                className="pl-8"
                value={therapistSearch}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  setTherapistSearch(e.target.value);
                  setShowTherapistDropdown(true);
                }}
                onFocus={() => setShowTherapistDropdown(true)}
              />

              {showTherapistDropdown && therapistSearch && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
                  {isLoadingTherapists ? (
                    <div className="p-3 text-sm text-muted-foreground flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Searching therapists...
                    </div>
                  ) : filteredTherapists.length > 0 ? (
                    filteredTherapists.map((therapist) => (
                      <div
                        key={therapist.id}
                        className="p-3 hover:bg-gray-50 cursor-pointer border-b last:border-b-0"
                        onClick={() => handleTherapistSelect(therapist)}
                      >
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarImage
                              src="/placeholder.svg?height=40&width=40"
                              alt={therapist.full_name}
                            />
                            <AvatarFallback>
                              {therapist.full_name.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <p className="font-medium text-sm">
                              {therapist.full_name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {therapist.specialty}
                            </p>
                            {therapist.assigned_patients_count !==
                              undefined && (
                              <p className="text-xs text-blue-600">
                                {therapist.assigned_patients_count} patients
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-3 text-sm text-muted-foreground">
                      {debouncedTherapistSearch
                        ? 'No therapists found'
                        : 'Start typing to search...'}
                    </div>
                  )}
                </div>
              )}
            </div>

            {selectedTherapist && (
              <Card className="bg-muted/30">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage
                        src="/placeholder.svg?height=40&width=40"
                        alt={selectedTherapist.full_name}
                      />
                      <AvatarFallback>
                        {selectedTherapist.full_name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <p className="font-medium mb-1">
                        {selectedTherapist.full_name}
                      </p>
                      <p className="text-sm text-muted-foreground mb-2">
                        {selectedTherapist.specialty}
                      </p>
                      {selectedTherapist.assigned_patients_count !==
                        undefined && (
                        <p className="text-sm text-blue-600">
                          Currently assigned:{' '}
                          {selectedTherapist.assigned_patients_count} patients
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Assignment Summary & Action */}
      {selectedPatient && selectedTherapist && (
        <Card>
          <CardHeader>
            <CardTitle>Assignment Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">
                  Patient
                </p>
                <p className="font-medium">{selectedPatient.name}</p>
                <p className="text-sm text-muted-foreground">
                  Currently assigned to:{' '}
                  {selectedPatient.assigned_therapist_info?.full_name ||
                    'Unassigned'}
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">
                  New Therapist
                </p>
                <p className="font-medium">{selectedTherapist.full_name}</p>
                <p className="text-sm text-muted-foreground">
                  {selectedTherapist.specialty}
                </p>
              </div>
            </div>

            <Separator />

            <div className="flex justify-end">
              <Button
                onClick={() => setShowConfirmModal(true)}
                disabled={isAssigning}
                className="w-full md:w-auto px-4 py-2 rounded-md font-medium text-white dark:text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-400 transition-colors"
              >
                {isAssigning ? 'Assigning...' : 'Assign Therapist'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-orange-500 dark:text-orange-400" />
                Confirm Assignment
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>
                Are you sure you want to assign{' '}
                <strong>{selectedTherapist?.full_name}</strong> to{' '}
                <strong>{selectedPatient?.name}</strong>?
              </p>

              {selectedPatient?.assigned_therapist_info?.id !==
                selectedTherapist?.id && (
                <div className="bg-yellow-50 dark:bg-yellow-900 border border-yellow-200 dark:border-yellow-700 rounded-md p-3">
                  <p className="text-sm text-yellow-800 dark:text-yellow-100">
                    This will replace the current assignment with{' '}
                    <strong>
                      {selectedPatient?.assigned_therapist_info?.full_name ||
                        'no one'}
                    </strong>
                    .
                  </p>
                </div>
              )}

              <div className="flex gap-3 justify-end">
                <Button
                  variant="outline"
                  className="bg-transparent hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-300 dark:border-zinc-700"
                  onClick={() => setShowConfirmModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleAssignment}
                  disabled={isAssigning}
                  className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white dark:text-white"
                >
                  {isAssigning ? 'Confirming...' : 'Confirm Assignment'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
