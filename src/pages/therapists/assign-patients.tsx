import { useState, useMemo } from "react"
import { Search, User, UserCheck, CheckCircle, AlertCircle, X, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

// TypeScript interfaces
interface Patient {
  id: string
  name: string
  email: string
  phone: string
  age: number
  condition: string
  priority: "Low" | "Medium" | "High"
  status: "Unassigned" | "Assigned" | "In Treatment"
  joinDate: string
  avatar?: string
  notes?: string
  assignedTherapist?: string
}

interface Therapist {
  id: string
  name: string
  specialization: string
  currentPatients: number
  maxPatients: number
  availability: "Available" | "Limited" | "Full"
  avatar?: string
}

// Mock data for patients
const mockPatients: Patient[] = [
  {
    id: "P001",
    name: "Sarah Johnson",
    email: "sarah.j@email.com",
    phone: "+1234567890",
    age: 28,
    condition: "Anxiety Disorder",
    priority: "High",
    status: "Unassigned",
    joinDate: "2024-11-15",
    notes: "Seeking help for work-related anxiety"
  },
  {
    id: "P002",
    name: "Michael Chen",
    email: "m.chen@email.com",
    phone: "+1987654321",
    age: 34,
    condition: "Depression",
    priority: "Medium",
    status: "Unassigned",
    joinDate: "2024-11-20",
    notes: "Recent life changes affecting mood"
  },
  {
    id: "P003",
    name: "Emma Rodriguez",
    email: "emma.r@email.com",
    phone: "+1122334455",
    age: 22,
    condition: "Social Anxiety",
    priority: "Medium",
    status: "Unassigned",
    joinDate: "2024-12-01",
    notes: "College student seeking support"
  },
  {
    id: "P004",
    name: "David Wilson",
    email: "d.wilson@email.com",
    phone: "+2233445566",
    age: 45,
    condition: "PTSD",
    priority: "High",
    status: "Unassigned",
    joinDate: "2024-11-30",
    notes: "Military veteran, trauma-related issues"
  },
  {
    id: "P005",
    name: "Lisa Brown",
    email: "lisa.brown@email.com",
    phone: "+3344556677",
    age: 31,
    condition: "Relationship Issues",
    priority: "Low",
    status: "Assigned",
    joinDate: "2024-10-15",
    assignedTherapist: "Dr. Grace Thompson"
  },
  {
    id: "P006",
    name: "James Taylor",
    email: "j.taylor@email.com",
    phone: "+4455667788",
    age: 19,
    condition: "Eating Disorder",
    priority: "High",
    status: "Unassigned",
    joinDate: "2024-12-05",
    notes: "Teenager needing specialized care"
  },
  {
    id: "P007",
    name: "Amanda Lee",
    email: "amanda.lee@email.com",
    phone: "+5566778899",
    age: 27,
    condition: "Addiction Recovery",
    priority: "High",
    status: "Unassigned",
    joinDate: "2024-11-25",
    notes: "Seeking ongoing addiction support"
  },
  {
    id: "P008",
    name: "Robert Garcia",
    email: "rob.garcia@email.com",
    phone: "+6677889900",
    age: 52,
    condition: "Grief Counseling",
    priority: "Medium",
    status: "Unassigned",
    joinDate: "2024-12-03",
    notes: "Recent loss of spouse"
  }
]

// Mock data for therapists
const mockTherapists: Therapist[] = [
  {
    id: "T001",
    name: "Dr. Alice Brown",
    specialization: "Anxiety & Depression",
    currentPatients: 15,
    maxPatients: 20,
    availability: "Available"
  },
  {
    id: "T002",
    name: "Dr. Bob Williams",
    specialization: "Cognitive Behavioral Therapy",
    currentPatients: 18,
    maxPatients: 20,
    availability: "Limited"
  },
  {
    id: "T003",
    name: "Dr. Carol White",
    specialization: "Family Therapy",
    currentPatients: 8,
    maxPatients: 15,
    availability: "Available"
  },
  {
    id: "T004",
    name: "Dr. David Johnson",
    specialization: "Trauma & PTSD",
    currentPatients: 12,
    maxPatients: 15,
    availability: "Available"
  },
  {
    id: "T005",
    name: "Dr. Emily Adams",
    specialization: "Addiction Counseling",
    currentPatients: 10,
    maxPatients: 15,
    availability: "Available"
  },
  {
    id: "T006",
    name: "Dr. Frank Miller",
    specialization: "Child & Adolescent",
    currentPatients: 20,
    maxPatients: 20,
    availability: "Full"
  },
  {
    id: "T007",
    name: "Dr. Grace Thompson",
    specialization: "Couples Therapy",
    currentPatients: 14,
    maxPatients: 18,
    availability: "Available"
  }
]

export default function PatientAssignmentPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  const [selectedTherapist, setSelectedTherapist] = useState<string>("")
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [patients, setPatients] = useState(mockPatients)

  // Filter patients based on search term and unassigned status
  const filteredPatients = useMemo(() => {
    return patients.filter(patient => 
      patient.status === "Unassigned" &&
      (patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
       patient.condition.toLowerCase().includes(searchTerm.toLowerCase()) ||
       patient.email.toLowerCase().includes(searchTerm.toLowerCase()))
    )
  }, [patients, searchTerm])

  // Get available therapists
  const availableTherapists = mockTherapists.filter(t => t.availability !== "Full")

  const handleAssignment = () => {
    if (!selectedPatient || !selectedTherapist) return

    const therapist = mockTherapists.find(t => t.id === selectedTherapist)
    
    // Update patient status
    setPatients(prev => prev.map(p => 
      p.id === selectedPatient.id 
        ? { ...p, status: "Assigned" as const, assignedTherapist: therapist?.name }
        : p
    ))

    // Reset selections
    setSelectedPatient(null)
    setSelectedTherapist("")
    setIsConfirmOpen(false)
    
    // Show success message
    setShowSuccess(true)
    setTimeout(() => setShowSuccess(false), 3000)
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "High":
        return "text-red-600 bg-red-50 border-red-200"
      case "Medium":
        return "text-yellow-600 bg-yellow-50 border-yellow-200"
      case "Low":
        return "text-green-600 bg-green-50 border-green-200"
      default:
        return "text-gray-600 bg-gray-50 border-gray-200"
    }
  }

  const getAvailabilityColor = (availability: string) => {
    switch (availability) {
      case "Available":
        return "text-green-600 bg-green-50"
      case "Limited":
        return "text-yellow-600 bg-yellow-50"
      case "Full":
        return "text-red-600 bg-red-50"
      default:
        return "text-gray-600 bg-gray-50"
    }
  }

  return (
    <div className="container mx-auto py-8 px-4">
      {/* Success Toast */}
      {showSuccess && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2 bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg shadow-lg">
          <CheckCircle className="h-5 w-5" />
          <span className="font-medium">Patient assigned successfully!</span>
          <Button
            variant="ghost"
            size="sm"
            className="h-auto p-1 text-green-600 hover:text-green-800"
            onClick={() => setShowSuccess(false)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Patient Assignment</h1>
        <p className="text-muted-foreground mt-2 max-w-2xl">
          Assign unassigned patients to available therapists based on specialization and workload.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column - Patient List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Unassigned Patients ({filteredPatients.length})
            </CardTitle>
            <CardDescription>
              Select a patient to assign to a therapist
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search patients by name, condition, or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Patient List */}
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {filteredPatients.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <User className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No unassigned patients found</p>
                </div>
              ) : (
                filteredPatients.map((patient) => (
                  <div
                    key={patient.id}
                    className={`p-4 border rounded-lg cursor-pointer transition-all hover:shadow-md ${
                      selectedPatient?.id === patient.id
                        ? "border-blue-500 bg-blue-50 shadow-md"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                    onClick={() => setSelectedPatient(patient)}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={patient.avatar} alt={patient.name} />
                          <AvatarFallback className="bg-blue-100 text-blue-600">
                            {patient.name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h3 className="font-medium">{patient.name}</h3>
                          <p className="text-sm text-muted-foreground">{patient.email}</p>
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        className={`text-xs ${getPriorityColor(patient.priority)}`}
                      >
                        {patient.priority} Priority
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">
                        Age: {patient.age} • {patient.condition}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Joined: {new Date(patient.joinDate).toLocaleDateString()}
                      </span>
                    </div>
                    {patient.notes && (
                      <p className="text-xs text-muted-foreground mt-2 italic">
                        {patient.notes}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Right Column - Therapist Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCheck className="h-5 w-5" />
              Assign Therapist
            </CardTitle>
            <CardDescription>
              Choose an available therapist for the selected patient
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {selectedPatient ? (
              <>
                {/* Selected Patient Summary */}
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <h4 className="font-medium text-blue-900 mb-2">Selected Patient</h4>
                  <div className="flex items-center gap-3 mb-2">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-blue-100 text-blue-600 text-sm">
                        {selectedPatient.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-blue-900">{selectedPatient.name}</p>
                      <p className="text-sm text-blue-700">{selectedPatient.condition}</p>
                    </div>
                  </div>
                  <Badge
                    variant="outline"
                    className={`text-xs ${getPriorityColor(selectedPatient.priority)}`}
                  >
                    {selectedPatient.priority} Priority
                  </Badge>
                </div>

                {/* Therapist Selection */}
                <div className="space-y-4">
                  <div>
                    <label htmlFor="therapist-select" className="text-sm font-medium mb-2 block">
                      Select Therapist
                    </label>
                    <Select value={selectedTherapist} onValueChange={setSelectedTherapist}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose a therapist..." />
                      </SelectTrigger>
                      <SelectContent>
                        {availableTherapists.map((therapist) => (
                          <SelectItem key={therapist.id} value={therapist.id}>
                            <div className="flex items-center justify-between w-full">
                              <div>
                                <p className="font-medium">{therapist.name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {therapist.specialization}
                                </p>
                              </div>
                              <div className="text-right ml-4">
                                <Badge
                                  variant="outline"
                                  className={`text-xs ${getAvailabilityColor(therapist.availability)}`}
                                >
                                  {therapist.availability}
                                </Badge>
                                <p className="text-xs text-muted-foreground mt-1">
                                  {therapist.currentPatients}/{therapist.maxPatients} patients
                                </p>
                              </div>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Selected Therapist Details */}
                  {selectedTherapist && (
                    <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                      {(() => {
                        const therapist = mockTherapists.find(t => t.id === selectedTherapist)
                        return therapist ? (
                          <div>
                            <h5 className="font-medium text-green-900 mb-2">Selected Therapist</h5>
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium text-green-900">{therapist.name}</p>
                                <p className="text-sm text-green-700">{therapist.specialization}</p>
                              </div>
                              <div className="text-right">
                                <Badge
                                  variant="outline"
                                  className={`text-xs mb-1 ${getAvailabilityColor(therapist.availability)}`}
                                >
                                  {therapist.availability}
                                </Badge>
                                <p className="text-xs text-green-600">
                                  {therapist.currentPatients}/{therapist.maxPatients} patients
                                </p>
                              </div>
                            </div>
                          </div>
                        ) : null
                      })()}
                    </div>
                  )}

                  {/* Assignment Button */}
                  <Dialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
                    <DialogTrigger asChild>
                      <Button
                        className="w-full text-white dark:text-white"
                        disabled={!selectedTherapist}
                        onClick={() => setIsConfirmOpen(true)}
                      >
                        <ArrowRight className="h-4 w-4 mr-2" />
                        Assign Patient to Therapist
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Confirm Patient Assignment</DialogTitle>
                        <DialogDescription>
                          Are you sure you want to assign this patient to the selected therapist?
                        </DialogDescription>
                      </DialogHeader>
                      {selectedPatient && selectedTherapist && (
                        <div className="space-y-4 py-4">
                          <div className="flex items-center gap-4">
                            <div className="flex-1 p-3 bg-blue-50 rounded-lg">
                              <p className="font-medium text-blue-900">{selectedPatient.name}</p>
                              <p className="text-sm text-blue-700">{selectedPatient.condition}</p>
                            </div>
                            <ArrowRight className="h-5 w-5 text-muted-foreground" />
                            <div className="flex-1 p-3 bg-green-50 rounded-lg">
                              <p className="font-medium text-green-900">
                                {mockTherapists.find(t => t.id === selectedTherapist)?.name}
                              </p>
                              <p className="text-sm text-green-700">
                                {mockTherapists.find(t => t.id === selectedTherapist)?.specialization}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setIsConfirmOpen(false)}>
                          Cancel
                        </Button>
                        <Button onClick={handleAssignment}>
                          Confirm Assignment
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <UserCheck className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <h3 className="font-medium mb-2">No Patient Selected</h3>
                <p className="text-sm">Select a patient from the left panel to assign a therapist</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Summary Stats */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Unassigned Patients</p>
                <p className="text-2xl font-bold text-orange-600">
                  {patients.filter(p => p.status === "Unassigned").length}
                </p>
              </div>
              <AlertCircle className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Available Therapists</p>
                <p className="text-2xl font-bold text-green-600">
                  {availableTherapists.length}
                </p>
              </div>
              <UserCheck className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">High Priority</p>
                <p className="text-2xl font-bold text-red-600">
                  {patients.filter(p => p.priority === "High" && p.status === "Unassigned").length}
                </p>
              </div>
              <AlertCircle className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}