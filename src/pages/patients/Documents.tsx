'use client';

import type React from 'react';
import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Search,
  User,
  Upload,
  FileText,
  Download,
  Eye,
  Calendar,
  X,
  CheckCircle,
  AlertCircle,
  Trash2,
  Loader2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  useGetPatientsQuery,
  useUploadPatientDocumentMutation,
  useUpdatePatientMutation,
} from '../../services/api';
import type { Patient } from './columns';
import { useDebounce } from '@/hooks/useDebounce';
import type { JSX } from 'react/jsx-runtime'; // Import JSX to fix the undeclared variable error

interface Document {
  id: string;
  patientId: string;
  fileName: string;
  fileType: string;
  fileSize: string;
  description: string;
  uploadDate: string;
  uploadedBy: string;
  downloadUrl: string;
}

export default function PatientDocuments(): JSX.Element {
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [patientSearch, setPatientSearch] = useState<string>('');
  const [showPatientDropdown, setShowPatientDropdown] =
    useState<boolean>(false);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadDescription, setUploadDescription] = useState<string>('');
  const [showUploadForm, setShowUploadForm] = useState<boolean>(false);
  const [showSuccessToast, setShowSuccessToast] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [documentToDelete, setDocumentToDelete] = useState<Document | null>(
    null,
  );

  // Debounce search
  const debouncedSearch = useDebounce(patientSearch, 500);

  // Optimized patient fetching
  const {
    data: patientsData,
    isLoading: isLoadingPatients,
    isError: isErrorPatients,
    error: patientsError,
  } = useGetPatientsQuery(
    {
      keyword: debouncedSearch,
      pageSize: 15,
    },
    {
      skip: !debouncedSearch,
      refetchOnMountOrArgChange: 300,
      refetchOnFocus: false,
      refetchOnReconnect: false,
    },
  );

  const [
    uploadDocument,
    {
      isLoading: isUploading,
      isSuccess: isUploadSuccess,
      isError: isUploadError,
      error: uploadError,
    },
  ] = useUploadPatientDocumentMutation();

  const [
    updatePatient,
    {
      isLoading: isUpdatingPatient,
      isSuccess: isUpdatePatientSuccess,
      isError: isUpdatePatientError,
      error: updatePatientError,
    },
  ] = useUpdatePatientMutation();

  // Memoized filtered patients
  const filteredPatients = useMemo(() => {
    if (!patientsData?.patients) return [];
    return patientsData.patients.filter(
      (patient) =>
        patient.name.toLowerCase().includes(patientSearch.toLowerCase()) ||
        patient.email.toLowerCase().includes(patientSearch.toLowerCase()),
    );
  }, [patientsData?.patients, patientSearch]);

  // Memoized document processing
  const processedDocuments = useMemo(() => {
    if (!selectedPatient?.documents) return [];

    return selectedPatient.documents.map((url, index) => ({
      id: `${selectedPatient.id}-${index}`,
      patientId: selectedPatient.id,
      fileName: url.split('/').pop() || 'Unknown File',
      fileType: url.split('.').pop()?.toUpperCase() || 'Unknown',
      fileSize: 'N/A',
      description: `Document ${index + 1}`,
      uploadDate: selectedPatient.updated_at || selectedPatient.created_at,
      uploadedBy: 'System',
      downloadUrl: url,
    }));
  }, [selectedPatient]);

  useEffect(() => {
    setDocuments(processedDocuments);
  }, [processedDocuments]);

  // Optimized toast handling
  useEffect(() => {
    if (isUploadSuccess) {
      setToastMessage('Document uploaded successfully!');
      setShowSuccessToast(true);
      setUploadFile(null);
      setUploadDescription('');
      setShowUploadForm(false);
      setTimeout(() => setShowSuccessToast(false), 3000);
    }
    if (isUploadError) {
      setToastMessage(
        `Upload failed: ${
          (uploadError as any)?.data?.message || 'Unknown error'
        }`,
      );
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 5000);
    }
    if (isUpdatePatientSuccess) {
      setToastMessage('Document deleted successfully!');
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 3000);
    }
    if (isUpdatePatientError) {
      setToastMessage(
        `Deletion failed: ${
          (updatePatientError as any)?.data?.message || 'Unknown error'
        }`,
      );
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 5000);
    }
  }, [
    isUploadSuccess,
    isUploadError,
    uploadError,
    isUpdatePatientSuccess,
    isUpdatePatientError,
    updatePatientError,
  ]);

  const handlePatientSelect = useCallback((patient: Patient): void => {
    setSelectedPatient(patient);
    setPatientSearch(patient.name);
    setShowPatientDropdown(false);
    setShowUploadForm(false);
  }, []);

  const handleFileSelect = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>): void => {
      const file = event.target.files?.[0];
      if (file) {
        const allowedTypes = [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'image/jpeg',
          'image/png',
        ];
        if (allowedTypes.includes(file.type)) {
          setUploadFile(file);
        } else {
          alert('Please select a PDF, DOC/DOCX, or image file');
        }
      }
    },
    [],
  );

  const handleUpload = useCallback(async (): Promise<void> => {
    if (!uploadFile || !selectedPatient || !uploadDescription.trim()) return;

    // Simulate file upload URL (in real app, upload to storage service first)
    const simulatedDocumentUrl = `/documents/${selectedPatient.id}/${uploadFile.name}`;

    try {
      await uploadDocument({
        patientId: selectedPatient.id,
        documentUrl: simulatedDocumentUrl,
      }).unwrap();
    } catch (err) {
      console.error('Failed to upload document:', err);
    }
  }, [uploadFile, selectedPatient, uploadDescription, uploadDocument]);

  const handleDelete = useCallback(async (): Promise<void> => {
    if (!documentToDelete || !selectedPatient) return;

    setShowDeleteModal(false);

    const updatedDocuments =
      selectedPatient.documents?.filter(
        (url) => url !== documentToDelete.downloadUrl,
      ) || [];

    try {
      await updatePatient({
        id: selectedPatient.id,
        documents: updatedDocuments,
      }).unwrap();
      setDocumentToDelete(null);
    } catch (err) {
      console.error('Failed to delete document:', err);
    }
  }, [documentToDelete, selectedPatient, updatePatient]);

  const formatFileSize = useCallback((bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return (
      Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
    );
  }, []);

  const getFileIcon = useCallback((fileType: string): JSX.Element => {
    const ext = fileType.toLowerCase();
    if (ext.includes('pdf'))
      return <FileText className="h-8 w-8 text-red-600" />;
    if (ext.includes('doc') || ext.includes('docx'))
      return <FileText className="h-8 w-8 text-blue-600" />;
    return <FileText className="h-8 w-8 text-gray-600" />;
  }, []);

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
            isUploadSuccess || isUpdatePatientSuccess
              ? 'bg-green-50 border-green-200 text-green-800'
              : 'bg-red-50 border-red-200 text-red-800'
          } rounded-lg p-4 shadow-lg`}
        >
          <div className="flex items-center gap-3">
            {isUploadSuccess || isUpdatePatientSuccess ? (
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
                isUploadSuccess || isUpdatePatientSuccess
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
        <h1 className="text-2xl font-bold">Patient Documents</h1>
        {selectedPatient && (
          <div className="flex gap-2">
            <Button
              variant={viewMode === 'grid' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('grid')}
            >
              Grid
            </Button>
            <Button
              variant={viewMode === 'list' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('list')}
            >
              List
            </Button>
          </div>
        )}
      </div>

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
                          <p className="font-medium text-sm">{patient.name}</p>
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
                        Assigned Therapist:
                      </p>
                      <p className="text-blue-600">
                        {selectedPatient.assigned_therapist_info?.full_name ||
                          'Unassigned'}
                      </p>
                    </div>
                  </div>
                  <Button
                    onClick={() => setShowUploadForm(!showUploadForm)}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Document
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>

      {/* Upload Form */}
      {showUploadForm && selectedPatient && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Upload New Document
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Select File (PDF, DOC, DOCX, Images)
              </label>
              <Input
                type="file"
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                onChange={handleFileSelect}
                className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Description
              </label>
              <Input
                type="text"
                placeholder="Enter document description..."
                value={uploadDescription}
                onChange={(e) => setUploadDescription(e.target.value)}
              />
            </div>

            {uploadFile && (
              <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                <div className="flex items-center gap-3">
                  {getFileIcon(uploadFile.name.split('.').pop() || '')}
                  <div className="flex-1">
                    <p className="font-medium text-sm">{uploadFile.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(uploadFile.size)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex gap-3 justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setShowUploadForm(false);
                  setUploadFile(null);
                  setUploadDescription('');
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleUpload}
                disabled={
                  !uploadFile || !uploadDescription.trim() || isUploading
                }
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {isUploading ? 'Uploading...' : 'Upload Document'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Documents Display */}
      {selectedPatient && (
        <Card>
          <CardHeader>
            <CardTitle>Documents for {selectedPatient.name}</CardTitle>
            <p className="text-sm text-muted-foreground">
              {documents.length} document{documents.length !== 1 ? 's' : ''}{' '}
              found
            </p>
          </CardHeader>
          <CardContent>
            {documents.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">
                  No documents uploaded yet
                </p>
              </div>
            ) : (
              <div
                className={
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
                    : 'space-y-3'
                }
              >
                {documents.map((doc) => (
                  <Card key={doc.id} className="bg-muted/30">
                    <CardContent
                      className={viewMode === 'grid' ? 'p-4' : 'p-3'}
                    >
                      <div
                        className={
                          viewMode === 'grid'
                            ? 'space-y-3'
                            : 'flex items-center gap-3'
                        }
                      >
                        <div
                          className={
                            viewMode === 'grid'
                              ? 'flex items-start gap-3'
                              : 'flex items-center gap-3 flex-1'
                          }
                        >
                          {getFileIcon(doc.fileType)}
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">
                              {doc.fileName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {doc.fileType}{' '}
                              {doc.fileSize !== 'N/A' && `• ${doc.fileSize}`}
                            </p>
                            {viewMode === 'grid' && (
                              <p className="text-xs text-muted-foreground mt-1">
                                {doc.description}
                              </p>
                            )}
                          </div>
                        </div>

                        {viewMode === 'list' && (
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-muted-foreground truncate">
                              {doc.description}
                            </p>
                          </div>
                        )}

                        <div
                          className={
                            viewMode === 'grid'
                              ? 'flex items-center justify-between'
                              : 'flex items-center gap-2'
                          }
                        >
                          <div className="text-xs text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {new Date(doc.uploadDate).toLocaleDateString()}
                            </div>
                            <p>by {doc.uploadedBy}</p>
                          </div>

                          <div className="flex gap-1">
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8"
                              asChild
                            >
                              <a
                                href={doc.downloadUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`View ${doc.fileName}`}
                              >
                                <Eye className="h-4 w-4" />
                              </a>
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8"
                              asChild
                            >
                              <a
                                href={doc.downloadUrl}
                                download={doc.fileName}
                                aria-label={`Download ${doc.fileName}`}
                              >
                                <Download className="h-4 w-4" />
                              </a>
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={() => {
                                setDocumentToDelete(doc);
                                setShowDeleteModal(true);
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && documentToDelete && (
        <div className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-red-500 dark:text-red-400" />
                Delete Document
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>
                Are you sure you want to delete{' '}
                <strong>{documentToDelete.fileName}</strong>?
              </p>
              <div className="bg-red-50 dark:bg-red-900 border border-red-200 dark:border-red-700 rounded-md p-3">
                <p className="text-sm text-red-800 dark:text-red-100">
                  This action cannot be undone. The document will be permanently
                  deleted.
                </p>
              </div>

              <div className="flex gap-3 justify-end">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowDeleteModal(false);
                    setDocumentToDelete(null);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleDelete}
                  disabled={isUpdatingPatient}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  {isUpdatingPatient ? 'Deleting...' : 'Delete Document'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
