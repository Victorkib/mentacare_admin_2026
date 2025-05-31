import React, { useState, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Edit3,
  Trash2,
  CalendarDays,
  User,
  MapPin,
  Users
} from "lucide-react"

// Types
interface TimeSlot {
  id: string
  therapistId: string
  date: string
  startTime: string
  endTime: string
  status: 'available' | 'booked' | 'break' | 'unavailable'
  patientName?: string
  sessionType?: string
  location?: string
  notes?: string
}

interface Therapist {
  id: string
  name: string
  avatar?: string
  specialization: string
  color: string
}

// Mock data
const therapists: Therapist[] = [
  { id: "T001", name: "Dr. Alice Brown", specialization: "Anxiety & Depression", color: "bg-blue-500" },
  { id: "T002", name: "Dr. Bob Williams", specialization: "CBT", color: "bg-green-500" },
  { id: "T003", name: "Dr. Carol White", specialization: "Family Therapy", color: "bg-purple-500" },
  { id: "T004", name: "Dr. David Johnson", specialization: "Trauma & PTSD", color: "bg-orange-500" },
]

const generateTimeSlots = (): TimeSlot[] => {
  const slots: TimeSlot[] = []
  const today = new Date()
  const startOfWeek = new Date(today.setDate(today.getDate() - today.getDay()))
  
  for (let day = 0; day < 7; day++) {
    const currentDate = new Date(startOfWeek)
    currentDate.setDate(startOfWeek.getDate() + day)
    const dateStr = currentDate.toISOString().split('T')[0]
    
    // Skip weekends for some therapists
    if (day === 0 || day === 6) continue
    
    for (let therapistIndex = 0; therapistIndex < therapists.length; therapistIndex++) {
      const therapist = therapists[therapistIndex]
      
      // Generate slots from 9 AM to 5 PM
      for (let hour = 9; hour < 17; hour++) {
        const id = `${therapist.id}-${dateStr}-${hour}`
        const startTime = `${hour.toString().padStart(2, '0')}:00`
        const endTime = `${(hour + 1).toString().padStart(2, '0')}:00`
        
        // Randomly assign status for demo
        const random = Math.random()
        let status: TimeSlot['status'] = 'available'
        let patientName: string | undefined
        let sessionType: string | undefined
        let location: string | undefined
        
        if (random < 0.3) {
          status = 'booked'
          patientName = ['John Doe', 'Jane Smith', 'Mike Johnson', 'Sarah Wilson'][Math.floor(Math.random() * 4)]
          sessionType = ['Individual Therapy', 'Group Session', 'Initial Consultation'][Math.floor(Math.random() * 3)]
          location = ['Room A', 'Room B', 'Virtual'][Math.floor(Math.random() * 3)]
        } else if (random < 0.4) {
          status = 'break'
        } else if (random < 0.5) {
          status = 'unavailable'
        }
        
        slots.push({
          id,
          therapistId: therapist.id,
          date: dateStr,
          startTime,
          endTime,
          status,
          patientName,
          sessionType,
          location,
          notes: status === 'booked' ? 'Regular session' : undefined
        })
      }
    }
  }
  
  return slots
}

const mockTimeSlots = generateTimeSlots()

// Utility functions
const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-US', { 
    weekday: 'short', 
    month: 'short', 
    day: 'numeric' 
  })
}

const getWeekDates = (startDate: Date) => {
  const dates = []
  for (let i = 0; i < 7; i++) {
    const date = new Date(startDate)
    date.setDate(startDate.getDate() + i)
    dates.push(date.toISOString().split('T')[0])
  }
  return dates
}

// Time Slot Component
function TimeSlotCard({ slot, therapist, onEdit, onDelete }: {
  slot: TimeSlot
  therapist: Therapist
  onEdit: (slot: TimeSlot) => void
  onDelete: (slotId: string) => void
}) {
  const getSlotColor = (status: TimeSlot['status']) => {
    switch (status) {
      case 'available': return 'bg-green-50 border-green-200 hover:bg-green-100'
      case 'booked': return 'bg-blue-50 border-blue-200 hover:bg-blue-100'
      case 'break': return 'bg-yellow-50 border-yellow-200 hover:bg-yellow-100'
      case 'unavailable': return 'bg-gray-50 border-gray-200 hover:bg-gray-100'
      default: return 'bg-white'
    }
  }

  const getStatusBadge = (status: TimeSlot['status']) => {
    switch (status) {
      case 'available': return <Badge variant="outline" className="text-green-700 border-green-300">Available</Badge>
      case 'booked': return <Badge variant="outline" className="text-blue-700 border-blue-300">Booked</Badge>
      case 'break': return <Badge variant="outline" className="text-yellow-700 border-yellow-300">Break</Badge>
      case 'unavailable': return <Badge variant="outline" className="text-gray-700 border-gray-300">Unavailable</Badge>
    }
  }

  return (
    <Card className={`${getSlotColor(slot.status)} transition-all duration-200 cursor-pointer group`}>
      <CardContent className="p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Clock className="h-3 w-3 text-muted-foreground" />
            <span className="text-sm font-medium">
              {slot.startTime} - {slot.endTime}
            </span>
          </div>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0"
              onClick={(e) => {
                e.stopPropagation()
                onEdit(slot)
              }}
            >
              <Edit3 className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 text-red-600 hover:text-red-700"
              onClick={(e) => {
                e.stopPropagation()
                onDelete(slot.id)
              }}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>
        
        <div className="space-y-1">
          {getStatusBadge(slot.status)}
          
          {slot.patientName && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <User className="h-3 w-3" />
              <span>{slot.patientName}</span>
            </div>
          )}
          
          {slot.sessionType && (
            <div className="text-xs text-muted-foreground">
              {slot.sessionType}
            </div>
          )}
          
          {slot.location && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="h-3 w-3" />
              <span>{slot.location}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// Edit Slot Modal
function EditSlotModal({ slot, therapists, isOpen, onClose, onSave }: {
  slot: TimeSlot | null
  therapists: Therapist[]
  isOpen: boolean
  onClose: () => void
  onSave: (updatedSlot: TimeSlot) => void
}) {
  const [formData, setFormData] = useState<Partial<TimeSlot>>({})

  React.useEffect(() => {
    if (slot) {
      setFormData(slot)
    }
  }, [slot])

  const handleSave = () => {
    if (slot && formData) {
      onSave({ ...slot, ...formData } as TimeSlot)
      onClose()
    }
  }

  if (!slot) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Availability Slot</DialogTitle>
          <DialogDescription>
            Modify the details for this time slot.
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="status" className="text-right">Status</Label>
            <Select
              value={formData.status || slot.status}
              onValueChange={(value) => setFormData({ ...formData, status: value as TimeSlot['status'] })}
            >
              <SelectTrigger className="col-span-3">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="available">Available</SelectItem>
                <SelectItem value="booked">Booked</SelectItem>
                <SelectItem value="break">Break</SelectItem>
                <SelectItem value="unavailable">Unavailable</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="startTime" className="text-right">Start Time</Label>
            <Input
              id="startTime"
              type="time"
              value={formData.startTime || slot.startTime}
              onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
              className="col-span-3"
            />
          </div>
          
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="endTime" className="text-right">End Time</Label>
            <Input
              id="endTime"
              type="time"
              value={formData.endTime || slot.endTime}
              onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
              className="col-span-3"
            />
          </div>
          
          {formData.status === 'booked' && (
            <>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="patientName" className="text-right">Patient</Label>
                <Input
                  id="patientName"
                  value={formData.patientName || ''}
                  onChange={(e) => setFormData({ ...formData, patientName: e.target.value })}
                  className="col-span-3"
                  placeholder="Patient name"
                />
              </div>
              
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="sessionType" className="text-right">Session Type</Label>
                <Select
                  value={formData.sessionType || ''}
                  onValueChange={(value) => setFormData({ ...formData, sessionType: value })}
                >
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select session type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Individual Therapy">Individual Therapy</SelectItem>
                    <SelectItem value="Group Session">Group Session</SelectItem>
                    <SelectItem value="Initial Consultation">Initial Consultation</SelectItem>
                    <SelectItem value="Follow-up">Follow-up</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="location" className="text-right">Location</Label>
                <Select
                  value={formData.location || ''}
                  onValueChange={(value) => setFormData({ ...formData, location: value })}
                >
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select location" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Room A">Room A</SelectItem>
                    <SelectItem value="Room B">Room B</SelectItem>
                    <SelectItem value="Room C">Room C</SelectItem>
                    <SelectItem value="Virtual">Virtual</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
          
          <div className="grid grid-cols-4 items-start gap-4">
            <Label htmlFor="notes" className="text-right pt-2">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes || ''}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="col-span-3"
              placeholder="Additional notes..."
              rows={3}
            />
          </div>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave}>Save Changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// Main Calendar Component
export default function TherapistWeeklyCalendar() {
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>(mockTimeSlots)
  const [selectedTherapist, setSelectedTherapist] = useState<string>("all")
  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(() => {
    const today = new Date()
    return new Date(today.setDate(today.getDate() - today.getDay()))
  })
  const [editingSlot, setEditingSlot] = useState<TimeSlot | null>(null)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)

  const weekDates = getWeekDates(currentWeekStart)
  const workDays = weekDates.slice(1, 6) // Monday to Friday

  const filteredSlots = useMemo(() => {
    return timeSlots.filter(slot => {
      if (selectedTherapist !== "all" && slot.therapistId !== selectedTherapist) {
        return false
      }
      return weekDates.includes(slot.date)
    })
  }, [timeSlots, selectedTherapist, weekDates])

  const navigateWeek = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentWeekStart)
    newDate.setDate(currentWeekStart.getDate() + (direction === 'next' ? 7 : -7))
    setCurrentWeekStart(newDate)
  }

  const handleEditSlot = (slot: TimeSlot) => {
    setEditingSlot(slot)
    setIsEditModalOpen(true)
  }

  const handleSaveSlot = (updatedSlot: TimeSlot) => {
    setTimeSlots(slots => 
      slots.map(slot => slot.id === updatedSlot.id ? updatedSlot : slot)
    )
  }

  const handleDeleteSlot = (slotId: string) => {
    setTimeSlots(slots => slots.filter(slot => slot.id !== slotId))
  }

  const getWeekRange = () => {
    const endDate = new Date(currentWeekStart)
    endDate.setDate(currentWeekStart.getDate() + 6)
    return `${currentWeekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
  }

  const getTherapistSlots = (therapistId: string, date: string) => {
    return filteredSlots
      .filter(slot => slot.therapistId === therapistId && slot.date === date)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
  }

  return (
    <TooltipProvider>
      <div className="container mx-auto py-8 px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight mb-2">
            Weekly Availability Calendar
          </h1>
          <p className="text-muted-foreground max-w-2xl">
            View and manage therapist availability slots throughout the week. 
            Click on any slot to edit details or availability status.
          </p>
        </div>

        {/* Header Controls */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => navigateWeek('prev')}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <div className="flex items-center gap-2 px-3">
                <CalendarDays className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">{getWeekRange()}</span>
              </div>
              <Button variant="outline" size="sm" onClick={() => navigateWeek('next')}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Select value={selectedTherapist} onValueChange={setSelectedTherapist}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Filter by therapist" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Therapists</SelectItem>
                {therapists.map((therapist) => (
                  <SelectItem key={therapist.id} value={therapist.id}>
                    {therapist.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Slot
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Add new availability slot</p>
              </TooltipContent>
            </Tooltip>
          </div>
        </div>

        {/* Legend */}
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Status Legend</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-green-100 border border-green-200 rounded"></div>
                <span className="text-sm">Available</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-blue-100 border border-blue-200 rounded"></div>
                <span className="text-sm">Booked</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-yellow-100 border border-yellow-200 rounded"></div>
                <span className="text-sm">Break</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-gray-100 border border-gray-200 rounded"></div>
                <span className="text-sm">Unavailable</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Calendar Grid */}
        <div className="space-y-6">
          {(selectedTherapist === "all" ? therapists : therapists.filter(t => t.id === selectedTherapist)).map((therapist) => (
            <Card key={therapist.id} className="overflow-hidden">
              <CardHeader className="pb-4">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={therapist.avatar} alt={therapist.name} />
                    <AvatarFallback className={`${therapist.color} text-white`}>
                      {therapist.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle className="text-lg">{therapist.name}</CardTitle>
                    <CardDescription>{therapist.specialization}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent>
                <div className="grid grid-cols-5 gap-4">
                  {workDays.map((date) => (
                    <div key={date} className="space-y-3">
                      <div className="text-center">
                        <div className="font-medium text-sm">{formatDate(date)}</div>
                      </div>
                      
                      <div className="space-y-2 min-h-[200px]">
                        {getTherapistSlots(therapist.id, date).map((slot) => (
                          <TimeSlotCard
                            key={slot.id}
                            slot={slot}
                            therapist={therapist}
                            onEdit={handleEditSlot}
                            onDelete={handleDeleteSlot}
                          />
                        ))}
                        
                        {getTherapistSlots(therapist.id, date).length === 0 && (
                          <div className="text-center text-muted-foreground text-sm py-8">
                            No slots scheduled
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Edit Modal */}
        <EditSlotModal
          slot={editingSlot}
          therapists={therapists}
          isOpen={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false)
            setEditingSlot(null)
          }}
          onSave={handleSaveSlot}
        />
      </div>
    </TooltipProvider>
  )
}