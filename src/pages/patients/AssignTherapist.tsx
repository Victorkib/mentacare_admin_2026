"use client"

import { useState } from "react"
import { Search, User, UserCheck, AlertCircle, CheckCircle, X } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"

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

interface Therapist {
  id: string
  name: string
  specialization: string
  availability: "Available" | "Limited Availability" | "Busy"
  avatar: string
}

// Sample data based on your structure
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
  {
    id: "5e6f7g8h",
    name: "Chris Wilson",
    email: "chris.wilson@example.com",
    phone: "+3344556677",
    registrationDate: "2025-01-05",
    subscriptionStatus: "inactive",
    subscriptionPlan: "Basic",
    assignedTherapist: "Dr. Emily Adams",
    notes: "Requested therapist change.",
  },
]

const therapistData: Therapist[] = [
  {
    id: "T001",
    name: "Dr. Alice Brown",
    specialization: "Anxiety & Depression",
    availability: "Available",
    avatar: "/placeholder.svg?height=40&width=40",
  },
  {
    id: "T002",
    name: "Dr. Bob Williams",
    specialization: "Cognitive Behavioral Therapy",
    availability: "Available",
    avatar: "/placeholder.svg?height=40&width=40",
  },
  {
    id: "T003",
    name: "Dr. Carol White",
    specialization: "Family Therapy",
    availability: "Limited Availability",
    avatar: "/placeholder.svg?height=40&width=40",
  },
  {
    id: "T004",
    name: "Dr. David Johnson",
    specialization: "Trauma & PTSD",
    availability: "Available",
    avatar: "/placeholder.svg?height=40&width=40",
  },
  {
    id: "T005",
    name: "Dr. Emily Adams",
    specialization: "Addiction Counseling",
    availability: "Available",
    avatar: "/placeholder.svg?height=40&width=40",
  },
  {
    id: "T006",
    name: "Dr. Frank Miller",
    specialization: "Child & Adolescent",
    availability: "Busy",
    avatar: "/placeholder.svg?height=40&width=40",
  },
]

export default function TherapistAssignment(): JSX.Element {
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  const [selectedTherapist, setSelectedTherapist] = useState<Therapist | null>(null)
  const [patientSearch, setPatientSearch] = useState<string>("")
  const [therapistSearch, setTherapistSearch] = useState<string>("")
  const [showPatientDropdown, setShowPatientDropdown] = useState<boolean>(false)
  const [showTherapistDropdown, setShowTherapistDropdown] = useState<boolean>(false)
  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false)
  const [showSuccessToast, setShowSuccessToast] = useState<boolean>(false)

  const filteredPatients = patientData.filter(patient =>
    patient.name.toLowerCase().includes(patientSearch.toLowerCase()) ||
    patient.email.toLowerCase().includes(patientSearch.toLowerCase())
  )

  const filteredTherapists = therapistData.filter(therapist =>
    therapist.name.toLowerCase().includes(therapistSearch.toLowerCase()) ||
    therapist.specialization.toLowerCase().includes(therapistSearch.toLowerCase())
  )

  const handlePatientSelect = (patient: Patient): void => {
    setSelectedPatient(patient)
    setPatientSearch(patient.name)
    setShowPatientDropdown(false)
  }

  const handleTherapistSelect = (therapist: Therapist): void => {
    setSelectedTherapist(therapist)
    setTherapistSearch(therapist.name)
    setShowTherapistDropdown(false)
  }

  const handleAssignment = (): void => {
    setShowConfirmModal(false)
    setShowSuccessToast(true)

    // Reset form after successful assignment
    setTimeout(() => {
      setSelectedPatient(null)
      setSelectedTherapist(null)
      setPatientSearch("")
      setTherapistSearch("")
      setShowSuccessToast(false)
    }, 3000)
  }

  const getStatusColor = (status: Patient['subscriptionStatus']): string => {
    switch (status) {
      case "active": return "bg-green-500"
      case "inactive": return "bg-yellow-500"
      case "expired": return "bg-red-500"
      default: return "bg-gray-500"
    }
  }

  const getAvailabilityColor = (availability: Therapist['availability']): string => {
    switch (availability) {
      case "Available": return "text-green-600"
      case "Limited Availability": return "text-yellow-600"
      case "Busy": return "text-red-600"
      default: return "text-gray-600"
    }
  }

  return (
    <div className="space-y-6">
      {/* Success Toast */}
      {showSuccessToast && (
        <div className="fixed top-4 right-4 z-50 bg-green-50 border border-green-200 rounded-lg p-4 shadow-lg">
          <div className="flex items-center gap-3">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <div>
              <p className="font-medium text-green-800">Assignment Successful!</p>
              <p className="text-sm text-green-600">Therapist has been assigned to the patient.</p>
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
                        <p className="font-medium text-muted-foreground">Current Therapist:</p>
                        <p className="text-blue-600">{selectedPatient.assignedTherapist}</p>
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
                  setTherapistSearch(e.target.value)
                  setShowTherapistDropdown(true)
                }}
                onFocus={() => setShowTherapistDropdown(true)}
              />

              {showTherapistDropdown && therapistSearch && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
                  {filteredTherapists.length > 0 ? (
                    filteredTherapists.map((therapist) => (
                      <div
                        key={therapist.id}
                        className="p-3 hover:bg-gray-50 cursor-pointer border-b last:border-b-0"
                        onClick={() => handleTherapistSelect(therapist)}
                      >
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={therapist.avatar} alt={therapist.name} />
                            <AvatarFallback>{therapist.name.charAt(3)}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <p className="font-medium text-sm">{therapist.name}</p>
                            <p className="text-xs text-muted-foreground">{therapist.specialization}</p>
                          </div>
                          <span className={`text-xs font-medium ${getAvailabilityColor(therapist.availability)}`}>
                            {therapist.availability}
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-3 text-sm text-muted-foreground">No therapists found</div>
                  )}
                </div>
              )}
            </div>

            {selectedTherapist && (
              <Card className="bg-muted/30">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={selectedTherapist.avatar} alt={selectedTherapist.name} />
                      <AvatarFallback>{selectedTherapist.name.charAt(3)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <p className="font-medium mb-1">{selectedTherapist.name}</p>
                      <p className="text-sm text-muted-foreground mb-2">{selectedTherapist.specialization}</p>
                      <span className={`text-sm font-medium ${getAvailabilityColor(selectedTherapist.availability)}`}>
                        {selectedTherapist.availability}
                      </span>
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
                <p className="text-sm font-medium text-muted-foreground">Patient</p>
                <p className="font-medium">{selectedPatient.name}</p>
                <p className="text-sm text-muted-foreground">Currently assigned to: {selectedPatient.assignedTherapist}</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">New Therapist</p>
                <p className="font-medium">{selectedTherapist.name}</p>
                <p className="text-sm text-muted-foreground">{selectedTherapist.specialization}</p>
              </div>
            </div>

            <Separator />

            <div className="flex justify-end">
              <Button onClick={() => setShowConfirmModal(true)}
                className="w-full md:w-auto px-4 py-2 rounded-md font-medium text-white dark:text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-400 transition-colors"
              >
                Assign Therapist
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
                Are you sure you want to assign <strong>{selectedTherapist?.name}</strong> to <strong>{selectedPatient?.name}</strong>?
              </p>

              {selectedPatient?.assignedTherapist !== selectedTherapist?.name && (
                <div className="bg-yellow-50 dark:bg-yellow-900 border border-yellow-200 dark:border-yellow-700 rounded-md p-3">
                  <p className="text-sm text-yellow-800 dark:text-yellow-100">
                    This will replace the current assignment with <strong>{selectedPatient?.assignedTherapist}</strong>.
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
                  className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white dark:text-white"
                >
                  Confirm Assignment
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}