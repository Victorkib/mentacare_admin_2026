"use client"

import { useState } from "react"
import { Search, Flag, AlertTriangle, Edit, Trash2, Plus, X, CheckCircle } from "lucide-react"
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

interface PatientFlag {
  id: string
  patientId: string
  patientName: string
  patientEmail: string
  urgency: "low" | "medium" | "high"
  notes: string
  flaggedBy: string
  flaggedDate: string
  lastUpdated: string
}

// Sample patient data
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

export default function PatientFlagging(): JSX.Element {
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  const [patientSearch, setPatientSearch] = useState<string>("")
  const [showPatientDropdown, setShowPatientDropdown] = useState<boolean>(false)
  const [flagNotes, setFlagNotes] = useState<string>("")
  const [urgency, setUrgency] = useState<"low" | "medium" | "high">("medium")
  const [flaggedPatients, setFlaggedPatients] = useState<PatientFlag[]>([
    {
      id: "f001",
      patientId: "1a2b3c4d",
      patientName: "John Doe",
      patientEmail: "john.doe@example.com",
      urgency: "high",
      notes: "Patient has missed three consecutive appointments. Requires immediate follow-up.",
      flaggedBy: "Admin",
      flaggedDate: "2025-05-28",
      lastUpdated: "2025-05-29",
    },
    {
      id: "f002",
      patientId: "2b3c4d5e",
      patientName: "Jane Smith",
      patientEmail: "jane.smith@example.com",
      urgency: "medium",
      notes: "Payment issues reported. Subscription about to expire.",
      flaggedBy: "Admin",
      flaggedDate: "2025-05-25",
      lastUpdated: "2025-05-25",
    },
  ])

  const [editingFlag, setEditingFlag] = useState<PatientFlag | null>(null)
  const [showSuccessToast, setShowSuccessToast] = useState<boolean>(false)
  const [successMessage, setSuccessMessage] = useState<string>("")

  const filteredPatients = patientData.filter(patient =>
    patient.name.toLowerCase().includes(patientSearch.toLowerCase()) ||
    patient.email.toLowerCase().includes(patientSearch.toLowerCase())
  )

  const handlePatientSelect = (patient: Patient): void => {
    setSelectedPatient(patient)
    setPatientSearch(patient.name)
    setShowPatientDropdown(false)
  }

  const handleFlagPatient = (): void => {
    if (!selectedPatient || !flagNotes.trim()) return

    const newFlag: PatientFlag = {
      id: `f${Date.now()}`,
      patientId: selectedPatient.id,
      patientName: selectedPatient.name,
      patientEmail: selectedPatient.email,
      urgency,
      notes: flagNotes.trim(),
      flaggedBy: "Admin",
      flaggedDate: new Date().toISOString().split('T')[0],
      lastUpdated: new Date().toISOString().split('T')[0],
    }

    setFlaggedPatients(prev => [newFlag, ...prev])

    // Reset form
    setSelectedPatient(null)
    setPatientSearch("")
    setFlagNotes("")
    setUrgency("medium")

    // Show success message
    setSuccessMessage("Patient flagged successfully!")
    setShowSuccessToast(true)
    setTimeout(() => setShowSuccessToast(false), 3000)
  }

  const handleEditFlag = (flag: PatientFlag): void => {
    setEditingFlag(flag)
  }

  const handleUpdateFlag = (): void => {
    if (!editingFlag) return

    setFlaggedPatients(prev =>
      prev.map(flag =>
        flag.id === editingFlag.id
          ? { ...editingFlag, lastUpdated: new Date().toISOString().split('T')[0] }
          : flag
      )
    )

    setEditingFlag(null)
    setSuccessMessage("Flag updated successfully!")
    setShowSuccessToast(true)
    setTimeout(() => setShowSuccessToast(false), 3000)
  }

  const handleDeleteFlag = (flagId: string): void => {
    setFlaggedPatients(prev => prev.filter(flag => flag.id !== flagId))
    setSuccessMessage("Flag removed successfully!")
    setShowSuccessToast(true)
    setTimeout(() => setShowSuccessToast(false), 3000)
  }

  const getUrgencyColor = (urgency: "low" | "medium" | "high"): string => {
    switch (urgency) {
      case "low": return "bg-green-100 text-green-800 border-green-200"
      case "medium": return "bg-yellow-100 text-yellow-800 border-yellow-200"
      case "high": return "bg-red-100 text-red-800 border-red-200"
      default: return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const getUrgencyIcon = (urgency: "low" | "medium" | "high"): JSX.Element => {
    switch (urgency) {
      case "low": return <Flag className="h-4 w-4" />
      case "medium": return <Flag className="h-4 w-4" />
      case "high": return <AlertTriangle className="h-4 w-4" />
      default: return <Flag className="h-4 w-4" />
    }
  }

  const getStatusColor = (status: Patient['subscriptionStatus']): string => {
    switch (status) {
      case "active": return "bg-green-500"
      case "inactive": return "bg-yellow-500"
      case "expired": return "bg-red-500"
      default: return "bg-gray-500"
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
              <p className="font-medium text-green-800">{successMessage}</p>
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
                  <div className="flex items-center gap-3">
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
                      <p className="text-sm text-muted-foreground">{selectedPatient.email}</p>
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
              {(["low", "medium", "high"] as const).map((level) => (
                <Button
                  key={level}
                  variant={urgency === level ? "default" : "outline"}
                  size="sm"
                  onClick={() => setUrgency(level)}
                  className=""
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
              className="w-full min-h-[100px] p-3 border border-gray-200 rounded-md resize-vertical focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Describe the reason for flagging this patient..."
              value={flagNotes}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFlagNotes(e.target.value)}
            />
          </div>

          <div className="flex justify-end">
            <Button
              onClick={handleFlagPatient}
              disabled={!selectedPatient || !flagNotes.trim()}
              className="w-full md:w-auto text-white dark:text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              Flag Patient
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
                          <AvatarFallback>{flag.patientName.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{flag.patientName}</p>
                          <p className="text-sm text-muted-foreground">{flag.patientEmail}</p>
                        </div>
                        <Badge className={`${getUrgencyColor(flag.urgency)} border`}>
                          {getUrgencyIcon(flag.urgency)}
                          <span className="ml-1 capitalize">{flag.urgency}</span>
                        </Badge>
                      </div>

                      <p className="text-sm mb-3">{flag.notes}</p>

                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>Flagged: {new Date(flag.flaggedDate).toLocaleDateString()}</span>
                        <span>Updated: {new Date(flag.lastUpdated).toLocaleDateString()}</span>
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
                    <AvatarFallback>{editingFlag.patientName.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium text-sm">{editingFlag.patientName}</p>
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
                  {(["low", "medium", "high"] as const).map((level) => (
                    <Button
                      key={level}
                      variant={editingFlag.urgency === level ? "default" : "outline"}
                      size="sm"
                      onClick={() => setEditingFlag({ ...editingFlag, urgency: level })}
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
                  disabled={!editingFlag.notes.trim()}
                  className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white dark:text-white"
                >
                  Update Flag
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}