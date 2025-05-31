"use client"

import { useState } from "react"
import { Search, User, Upload, FileText, Download, Eye, Calendar, X, CheckCircle, AlertCircle, Trash2 } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

// TypeScript interfaces
interface Patient {
  id: string
  name: string
  email: string
  phone: string
  registrationDate: string
  subscriptionStatus: "active" | "inactive" | "expired"
  subscriptionPlan: string
  assignedTherapist: string
  notes: string
}

interface Document {
  id: string
  patientId: string
  fileName: string
  fileType: string
  fileSize: string
  description: string
  uploadDate: string
  uploadedBy: string
  downloadUrl: string
}

// Sample data
const patientData: Patient[] = [
  {
    id: "1a2b3c4d",
    name: "John Doe",
    email: "john.doe@example.com",
    phone: "+1234567890",
    registrationDate: "2025-01-01",
    subscriptionStatus: "active",
    subscriptionPlan: "Premium",
    assignedTherapist: "Dr. Alice Brown",
    notes: "Attending weekly sessions.",
  },
  {
    id: "2b3c4d5e",
    name: "Jane Smith",
    email: "jane.smith@example.com",
    phone: "+1987654321",
    registrationDate: "2025-01-02",
    subscriptionStatus: "inactive",
    subscriptionPlan: "Basic",
    assignedTherapist: "Dr. Bob Williams",
    notes: "Paused due to personal reasons.",
  },
  {
    id: "3c4d5e6f",
    name: "Michael Brown",
    email: "michael.brown@example.com",
    phone: "+1122334455",
    registrationDate: "2025-01-03",
    subscriptionStatus: "expired",
    subscriptionPlan: "Standard",
    assignedTherapist: "Dr. Carol White",
    notes: "Needs renewal confirmation.",
  },
  {
    id: "4d5e6f7g",
    name: "Emily Davis",
    email: "emily.davis@example.com",
    phone: "+2233445566",
    registrationDate: "2025-01-04",
    subscriptionStatus: "active",
    subscriptionPlan: "Premium",
    assignedTherapist: "Dr. David Johnson",
    notes: "Recently upgraded to Premium.",
  },
]

const sampleDocuments: Document[] = [
  {
    id: "doc1",
    patientId: "1a2b3c4d",
    fileName: "Medical_History_Report.pdf",
    fileType: "PDF",
    fileSize: "2.3 MB",
    description: "Complete medical history and initial assessment",
    uploadDate: "2025-05-15",
    uploadedBy: "Dr. Alice Brown",
    downloadUrl: "#"
  },
  {
    id: "doc2",
    patientId: "1a2b3c4d",
    fileName: "Insurance_Documentation.pdf",
    fileType: "PDF",
    fileSize: "1.1 MB",
    description: "Insurance verification and coverage details",
    uploadDate: "2025-05-10",
    uploadedBy: "Admin Staff",
    downloadUrl: "#"
  },
  {
    id: "doc3",
    patientId: "2b3c4d5e",
    fileName: "Therapy_Notes_Session1.docx",
    fileType: "DOCX",
    fileSize: "456 KB",
    description: "Session notes from initial consultation",
    uploadDate: "2025-05-12",
    uploadedBy: "Dr. Bob Williams",
    downloadUrl: "#"
  },
]

export default function PatientDocuments(): JSX.Element {
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  const [patientSearch, setPatientSearch] = useState<string>("")
  const [showPatientDropdown, setShowPatientDropdown] = useState<boolean>(false)
  const [documents, setDocuments] = useState<Document[]>(sampleDocuments)
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploadDescription, setUploadDescription] = useState<string>("")
  const [showUploadForm, setShowUploadForm] = useState<boolean>(false)
  const [showSuccessToast, setShowSuccessToast] = useState<boolean>(false)
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false)
  const [documentToDelete, setDocumentToDelete] = useState<Document | null>(null)

  const filteredPatients = patientData.filter(patient =>
    patient.name.toLowerCase().includes(patientSearch.toLowerCase()) ||
    patient.email.toLowerCase().includes(patientSearch.toLowerCase())
  )

  const patientDocuments = documents.filter(doc => 
    selectedPatient ? doc.patientId === selectedPatient.id : false
  )

  const handlePatientSelect = (patient: Patient): void => {
    setSelectedPatient(patient)
    setPatientSearch(patient.name)
    setShowPatientDropdown(false)
    setShowUploadForm(false)
  }

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0]
    if (file) {
      const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
      if (allowedTypes.includes(file.type)) {
        setUploadFile(file)
      } else {
        alert('Please select a PDF or DOC/DOCX file')
      }
    }
  }

  const handleUpload = (): void => {
    if (!uploadFile || !selectedPatient || !uploadDescription.trim()) return

    const newDocument: Document = {
      id: `doc${Date.now()}`,
      patientId: selectedPatient.id,
      fileName: uploadFile.name,
      fileType: uploadFile.name.split('.').pop()?.toUpperCase() || 'Unknown',
      fileSize: formatFileSize(uploadFile.size),
      description: uploadDescription,
      uploadDate: new Date().toISOString().split('T')[0],
      uploadedBy: "Current Admin",
      downloadUrl: "#"
    }

    setDocuments([...documents, newDocument])
    setUploadFile(null)
    setUploadDescription("")
    setShowUploadForm(false)
    setShowSuccessToast(true)

    setTimeout(() => setShowSuccessToast(false), 3000)
  }

  const handleDelete = (): void => {
    if (!documentToDelete) return
    
    setDocuments(documents.filter(doc => doc.id !== documentToDelete.id))
    setShowDeleteModal(false)
    setDocumentToDelete(null)
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const getStatusColor = (status: Patient['subscriptionStatus']): string => {
    switch (status) {
      case "active": return "bg-green-500"
      case "inactive": return "bg-yellow-500"
      case "expired": return "bg-red-500"
      default: return "bg-gray-500"
    }
  }

  const getFileIcon = (fileType: string): JSX.Element => {
    return <FileText className="h-8 w-8 text-blue-600" />
  }

  return (
    <div className="space-y-6">
      {/* Success Toast */}
      {showSuccessToast && (
        <div className="fixed top-4 right-4 z-50 bg-green-50 border border-green-200 rounded-lg p-4 shadow-lg">
          <div className="flex items-center gap-3">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <div>
              <p className="font-medium text-green-800">Upload Successful!</p>
              <p className="text-sm text-green-600">Document has been uploaded successfully.</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-green-600 hover:bg-green-100"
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
              variant={viewMode === "grid" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("grid")}
            >
              Grid
            </Button>
            <Button
              variant={viewMode === "list" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("list")}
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
                setPatientSearch(e.target.value)
                setShowPatientDropdown(true)
              }}
              onFocus={() => setShowPatientDropdown(true)}
            />

            {showPatientDropdown && patientSearch && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
                {filteredPatients.length > 0 ? (
                  filteredPatients.map((patient) => (
                    <div
                      key={patient.id}
                      className="p-3 hover:bg-gray-50 cursor-pointer border-b last:border-b-0"
                      onClick={() => handlePatientSelect(patient)}
                    >
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback>{patient.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <p className="font-medium text-sm">{patient.name}</p>
                          <p className="text-xs text-muted-foreground">{patient.email}</p>
                        </div>
                        <div className={`w-2 h-2 rounded-full ${getStatusColor(patient.subscriptionStatus)}`}></div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-3 text-sm text-muted-foreground">No patients found</div>
                )}
              </div>
            )}
          </div>

          {selectedPatient && (
            <Card className="bg-muted/30">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback>{selectedPatient.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium">{selectedPatient.name}</p>
                      <Badge variant="outline" className="text-xs">
                        {selectedPatient.subscriptionPlan}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">{selectedPatient.email}</p>
                    <div className="text-sm">
                      <p className="font-medium text-muted-foreground">Assigned Therapist:</p>
                      <p className="text-blue-600">{selectedPatient.assignedTherapist}</p>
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
              <label className="block text-sm font-medium mb-2">Select File (PDF, DOC, DOCX)</label>
              <Input
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleFileSelect}
                className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Description</label>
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
                    <p className="text-xs text-muted-foreground">{formatFileSize(uploadFile.size)}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex gap-3 justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setShowUploadForm(false)
                  setUploadFile(null)
                  setUploadDescription("")
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleUpload}
                disabled={!uploadFile || !uploadDescription.trim()}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Upload Document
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
              {patientDocuments.length} document{patientDocuments.length !== 1 ? 's' : ''} found
            </p>
          </CardHeader>
          <CardContent>
            {patientDocuments.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No documents uploaded yet</p>
              </div>
            ) : (
              <div className={viewMode === "grid" 
                ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" 
                : "space-y-3"
              }>
                {patientDocuments.map((doc) => (
                  <Card key={doc.id} className="bg-muted/30">
                    <CardContent className={viewMode === "grid" ? "p-4" : "p-3"}>
                      <div className={viewMode === "grid" ? "space-y-3" : "flex items-center gap-3"}>
                        <div className={viewMode === "grid" ? "flex items-start gap-3" : "flex items-center gap-3 flex-1"}>
                          {getFileIcon(doc.fileType)}
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">{doc.fileName}</p>
                            <p className="text-xs text-muted-foreground">{doc.fileType} • {doc.fileSize}</p>
                            {viewMode === "grid" && (
                              <p className="text-xs text-muted-foreground mt-1">{doc.description}</p>
                            )}
                          </div>
                        </div>

                        {viewMode === "list" && (
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-muted-foreground truncate">{doc.description}</p>
                          </div>
                        )}

                        <div className={viewMode === "grid" ? "flex items-center justify-between" : "flex items-center gap-2"}>
                          <div className="text-xs text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {doc.uploadDate}
                            </div>
                            <p>by {doc.uploadedBy}</p>
                          </div>

                          <div className="flex gap-1">
                            <Button size="icon" variant="ghost" className="h-8 w-8">
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-8 w-8">
                              <Download className="h-4 w-4" />
                            </Button>
                            <Button 
                              size="icon" 
                              variant="ghost" 
                              className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={() => {
                                setDocumentToDelete(doc)
                                setShowDeleteModal(true)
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
                Are you sure you want to delete <strong>{documentToDelete.fileName}</strong>?
              </p>
              <div className="bg-red-50 dark:bg-red-900 border border-red-200 dark:border-red-700 rounded-md p-3">
                <p className="text-sm text-red-800 dark:text-red-100">
                  This action cannot be undone. The document will be permanently deleted.
                </p>
              </div>

              <div className="flex gap-3 justify-end">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowDeleteModal(false)
                    setDocumentToDelete(null)
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleDelete}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  Delete Document
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}