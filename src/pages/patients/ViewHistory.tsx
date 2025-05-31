"use client"

import { useState } from "react"
import { Search, Calendar, ChevronDown, ChevronUp, User } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"

// Sample data
const patientData = {
  id: "P12345",
  name: "Sarah Johnson",
  dob: "1985-06-12",
  age: 38,
  therapist: {
    id: "T789",
    name: "Dr. Michael Chen",
    avatar: "/placeholder.svg?height=40&width=40",
  },
  sessions: [
    {
      id: 1,
      date: "2023-05-15",
      time: "10:00 AM",
      therapist: {
        id: "T789",
        name: "Dr. Michael Chen",
        avatar: "/placeholder.svg?height=40&width=40",
      },
      type: "Initial Assessment",
      notes:
        "Patient presents with symptoms of anxiety and mild depression. Reports difficulty sleeping and concentrating at work. Discussed potential treatment approaches including CBT. Patient is receptive to therapy and expressed motivation to develop coping strategies.",
      followUp: "Weekly sessions recommended",
      medications: ["None currently prescribed"],
      status: "Completed",
    },
    {
      id: 2,
      date: "2023-05-22",
      time: "10:00 AM",
      therapist: {
        id: "T789",
        name: "Dr. Michael Chen",
        avatar: "/placeholder.svg?height=40&width=40",
      },
      type: "CBT Session",
      notes:
        "Focused on identifying negative thought patterns. Patient completed thought record and identified several cognitive distortions. Homework assigned: continue thought record and practice mindfulness exercise daily.",
      followUp: "Continue weekly sessions",
      medications: ["None currently prescribed"],
      status: "Completed",
    },
    {
      id: 3,
      date: "2023-05-29",
      time: "10:00 AM",
      therapist: {
        id: "T456",
        name: "Dr. Emily Rodriguez",
        avatar: "/placeholder.svg?height=40&width=40",
      },
      type: "CBT Session",
      notes:
        "Reviewed homework. Patient reports some improvement in sleep quality. Continued work on cognitive restructuring. Introduced progressive muscle relaxation technique during session.",
      followUp: "Continue weekly sessions",
      medications: ["Started Sertraline 50mg daily as prescribed by psychiatrist"],
      status: "Completed",
    },
    {
      id: 4,
      date: "2023-06-05",
      time: "10:00 AM",
      therapist: {
        id: "T789",
        name: "Dr. Michael Chen",
        avatar: "/placeholder.svg?height=40&width=40",
      },
      type: "CBT Session",
      notes:
        "Patient reports mixed results with medication - some reduction in anxiety but experiencing side effects. Continued CBT work focusing on workplace stressors. Role-played difficult conversations with colleagues.",
      followUp: "Continue weekly sessions",
      medications: ["Sertraline 50mg daily"],
      status: "Completed",
    },
    {
      id: 5,
      date: "2023-06-12",
      time: "10:00 AM",
      therapist: {
        id: "T789",
        name: "Dr. Michael Chen",
        avatar: "/placeholder.svg?height=40&width=40",
      },
      type: "CBT Session",
      notes:
        "Patient reports improvement in anxiety symptoms. Side effects from medication have diminished. Successfully implemented assertiveness techniques at work. Continued practice of cognitive restructuring.",
      followUp: "Continue weekly sessions",
      medications: ["Sertraline 50mg daily"],
      status: "Completed",
    },
    {
      id: 6,
      date: "2023-06-19",
      time: "10:00 AM",
      therapist: {
        id: "T789",
        name: "Dr. Michael Chen",
        avatar: "/placeholder.svg?height=40&width=40",
      },
      type: "CBT Session",
      notes:
        "Significant improvement reported in both anxiety and depression symptoms. Patient has been consistently practicing mindfulness and using thought records. Sleep has improved. Discussed potential reduction in session frequency.",
      followUp: "Consider biweekly sessions",
      medications: ["Sertraline 50mg daily"],
      status: "Scheduled",
    },
  ],
}

export default function PatientHistory() {
  const [expandedSessions, setExpandedSessions] = useState<number[]>([])
  const [searchTerm, setSearchTerm] = useState("")

  const toggleSession = (sessionId: number) => {
    setExpandedSessions((prev) =>
      prev.includes(sessionId) ? prev.filter((id) => id !== sessionId) : [...prev, sessionId],
    )
  }

  const filteredSessions = patientData.sessions.filter(
    (session) =>
      session.notes.toLowerCase().includes(searchTerm.toLowerCase()) ||
      session.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      session.therapist.name.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h1 className="text-2xl font-bold">Patient History</h1>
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

      <Card>
        <CardHeader className="bg-muted/50">
          <CardTitle>Patient Summary</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <div className="text-sm font-medium text-muted-foreground">Patient</div>
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage src="/placeholder.svg?height=40&width=40" alt={patientData.name} />
                  <AvatarFallback>{patientData.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  <div className="font-medium">{patientData.name}</div>
                  <div className="text-sm text-muted-foreground">ID: {patientData.id}</div>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-sm font-medium text-muted-foreground">Demographics</div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">DOB: {new Date(patientData.dob).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Age: {patientData.age} years</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-sm font-medium text-muted-foreground">Primary Therapist</div>
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage
                    src={patientData.therapist.avatar || "/placeholder.svg"}
                    alt={patientData.therapist.name}
                  />
                  <AvatarFallback>{patientData.therapist.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="font-medium">{patientData.therapist.name}</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-2">
        <h2 className="text-xl font-semibold">Therapy Sessions</h2>
        <p className="text-sm text-muted-foreground">
          Showing {filteredSessions.length} of {patientData.sessions.length} sessions
        </p>
      </div>

      <div className="space-y-4">
        {filteredSessions.map((session) => {
          const isExpanded = expandedSessions.includes(session.id)
          return (
            <Card key={session.id} className={isExpanded ? "border-primary" : ""}>
              <div
                className="p-4 cursor-pointer flex items-start justify-between"
                onClick={() => toggleSession(session.id)}
              >
                <div className="flex items-start gap-4">
                  <div className="hidden sm:flex flex-col items-center">
                    <div className="bg-muted rounded-full p-2">
                      <Calendar className="h-5 w-5" />
                    </div>
                    <div className="h-full w-px bg-border mt-2"></div>
                  </div>
                  <div>
                    <div className="font-medium">
                      {new Date(session.date).toLocaleDateString()} at {session.time}
                    </div>
                    <div className="text-sm text-muted-foreground mt-1">
                      {session.therapist.name} - {session.type}
                    </div>
                    {!isExpanded && <div className="mt-2 text-sm line-clamp-2">{session.notes}</div>}
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Badge variant={session.status === "Completed" ? "outline" : "default"}>{session.status}</Badge>
                    </div>
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="shrink-0">
                  {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </Button>
              </div>
              {isExpanded && (
                <>
                  <Separator />
                  <CardContent className="p-4 pt-4">
                    <div className="space-y-4">
                      <div>
                        <h4 className="font-medium text-sm">Session Notes</h4>
                        <p className="mt-1">{session.notes}</p>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h4 className="font-medium text-sm">Follow-up</h4>
                          <p className="mt-1 text-sm">{session.followUp}</p>
                        </div>
                        <div>
                          <h4 className="font-medium text-sm">Medications</h4>
                          <ul className="mt-1 text-sm list-disc list-inside">
                            {session.medications.map((med, index) => (
                              <li key={index}>{med}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </>
              )}
            </Card>
          )
        })}
      </div>
    </div>
  )
}
