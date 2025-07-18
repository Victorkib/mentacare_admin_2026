import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Download, FileText, Calendar } from "lucide-react"

// Mock session data
const mockSessions = [
  {
    id: "S001",
    date: "2025-06-01",
    title: "Initial Consultation",
    notes: "Patient presented with generalized anxiety symptoms. Established rapport and discussed initial coping strategies.",
    documents: [
      { name: "SessionSummary.pdf", type: "PDF", size: "243KB" },
      { name: "IntakeForm.docx", type: "Word", size: "51KB" },
    ],
  },
  {
    id: "S002",
    date: "2025-06-08",
    title: "Follow-Up",
    notes: "Reviewed progress. Patient reported reduced panic attacks. Introduced breathing techniques.",
    documents: [],
  },
  {
    id: "S003",
    date: "2025-06-15",
    title: "CBT Session",
    notes: "Cognitive restructuring started. Identified three distorted thoughts. Homework assigned.",
    documents: [
      { name: "CBTWorksheet1.pdf", type: "PDF", size: "180KB" },
    ],
  },
]

export default function SessionNotesDocumentsPage() {
  return (
    <div className="p-4 md:p-8">
      <h1 className="text-2xl font-bold mb-6">Session Notes & Documents</h1>
      <div className="grid gap-6">
        {mockSessions.map((session) => (
          <Card key={session.id} className="w-full">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>{session.title}</CardTitle>
                  <CardDescription className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                    <Calendar className="w-4 h-4" />
                    {new Date(session.date).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </CardDescription>
                </div>
                <Badge variant="outline">Session ID: {session.id}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-base leading-relaxed text-gray-700 dark:text-gray-300">
                {session.notes}
              </div>

              <div>
                <h3 className="text-sm font-medium mb-2">Attached Documents</h3>
                {session.documents.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No documents attached.</p>
                ) : (
                  <ul className="space-y-2">
                    {session.documents.map((doc, idx) => (
                      <li
                        key={`${session.id}-doc-${idx}`}
                        className="flex items-center justify-between bg-muted px-4 py-2 rounded-md"
                      >
                        <div className="flex items-center gap-3">
                          <FileText className="w-4 h-4 text-blue-500" />
                          <span className="text-sm font-medium text-primary">
                            {doc.name}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            ({doc.type} · {doc.size})
                          </span>
                        </div>
                        <Button variant="ghost" size="sm">
                          <Download className="w-4 h-4 mr-1" />
                          Download
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
