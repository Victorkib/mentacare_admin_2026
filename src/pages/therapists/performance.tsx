import React, { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Users,
  Star,
  CheckCircle,
  MessageSquare,
  Calendar,
  Award,
  Info,
  ChevronUp,
  ChevronDown
} from "lucide-react"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

// Mock data for therapist performance
interface TherapistPerformance {
  id: string
  name: string
  avatar?: string
  specialization: string
  sessionCompletionRate: number
  totalSessions: number
  completedSessions: number
  feedbackEntries: number
  averageRating: number
  patientCount: number
  totalRatings: number
  monthlyTrend: "up" | "down" | "stable"
  performanceScore: number
  recentFeedback: {
    rating: number
    comment: string
    date: string
  }[]
}

const performanceData: TherapistPerformance[] = [
  {
    id: "T001",
    name: "Dr. Alice Brown",
    specialization: "Anxiety & Depression",
    sessionCompletionRate: 94,
    totalSessions: 120,
    completedSessions: 113,
    feedbackEntries: 87,
    averageRating: 4.8,
    patientCount: 15,
    totalRatings: 89,
    monthlyTrend: "up",
    performanceScore: 92,
    recentFeedback: [
      { rating: 5, comment: "Excellent session, very helpful", date: "2024-01-20" },
      { rating: 4, comment: "Good progress made", date: "2024-01-18" }
    ]
  },
  {
    id: "T002",
    name: "Dr. Bob Williams",
    specialization: "Cognitive Behavioral Therapy",
    sessionCompletionRate: 87,
    totalSessions: 145,
    completedSessions: 126,
    feedbackEntries: 102,
    averageRating: 4.6,
    patientCount: 22,
    totalRatings: 105,
    monthlyTrend: "stable",
    performanceScore: 88,
    recentFeedback: [
      { rating: 5, comment: "Very understanding and professional", date: "2024-01-19" }
    ]
  },
  {
    id: "T003",
    name: "Dr. Carol White",
    specialization: "Family Therapy",
    sessionCompletionRate: 78,
    totalSessions: 65,
    completedSessions: 51,
    feedbackEntries: 34,
    averageRating: 4.2,
    patientCount: 8,
    totalRatings: 36,
    monthlyTrend: "up",
    performanceScore: 75,
    recentFeedback: [
      { rating: 4, comment: "Still learning but showing improvement", date: "2024-01-17" }
    ]
  },
  {
    id: "T004",
    name: "Dr. David Johnson",
    specialization: "Trauma & PTSD",
    sessionCompletionRate: 91,
    totalSessions: 98,
    completedSessions: 89,
    feedbackEntries: 76,
    averageRating: 4.7,
    patientCount: 18,
    totalRatings: 78,
    monthlyTrend: "up",
    performanceScore: 89,
    recentFeedback: [
      { rating: 5, comment: "Exceptional care and expertise", date: "2024-01-21" }
    ]
  },
  {
    id: "T005",
    name: "Dr. Emily Adams",
    specialization: "Addiction Counseling",
    sessionCompletionRate: 85,
    totalSessions: 88,
    completedSessions: 75,
    feedbackEntries: 58,
    averageRating: 4.4,
    patientCount: 12,
    totalRatings: 60,
    monthlyTrend: "stable",
    performanceScore: 82,
    recentFeedback: [
      { rating: 4, comment: "Compassionate and effective approach", date: "2024-01-16" }
    ]
  }
]

// Radial Progress Component
function RadialProgress({ value, size = 120, strokeWidth = 8, color = "rgb(59, 130, 246)" }: { value: number; size?: number; strokeWidth?: number; color?: string }) {
  const radius = (size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const strokeDasharray = circumference
  const strokeDashoffset = circumference - (value / 100) * circumference

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg
        width={size}
        height={size}
        className="transform -rotate-90"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgb(226, 232, 240)"
          strokeWidth={strokeWidth}
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={strokeDasharray}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="transition-all duration-500 ease-in-out"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center">
          <div className="text-2xl font-bold">{value}%</div>
        </div>
      </div>
    </div>
  )
}

// Performance Card Component
function PerformanceCard({ therapist }: { therapist: TherapistPerformance }) {
  const [expanded, setExpanded] = useState(false)
  
  const getPerformanceColor = (score: number) => {
    if (score >= 90) return "text-green-600"
    if (score >= 80) return "text-yellow-600"
    return "text-red-600"
  }

  const getCompletionColor = (rate: number) => {
    if (rate >= 90) return "rgb(34, 197, 94)"
    if (rate >= 80) return "rgb(234, 179, 8)"
    return "rgb(239, 68, 68)"
  }

  return (
    <Card className="hover:shadow-lg transition-all duration-200">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12">
              <AvatarImage src={therapist.avatar} alt={therapist.name} />
              <AvatarFallback className="bg-blue-100 text-blue-600">
                {therapist.name.split(' ').map(n => n[0]).join('')}
              </AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-lg">{therapist.name}</CardTitle>
              <CardDescription>{therapist.specialization}</CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className={getPerformanceColor(therapist.performanceScore)}>
              <Award className="h-3 w-3 mr-1" />
              {therapist.performanceScore}
            </Badge>
            {therapist.monthlyTrend === "up" && <ChevronUp className="h-4 w-4 text-green-600" />}
            {therapist.monthlyTrend === "down" && <ChevronDown className="h-4 w-4 text-red-600" />}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Session Completion Rate */}
          <div className="flex flex-col items-center text-center">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <div className="flex items-center gap-1 mb-2">
                    <CheckCircle className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Completion Rate</span>
                    <Info className="h-3 w-3 text-muted-foreground" />
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Percentage of scheduled sessions completed</p>
                  <p className="text-xs text-muted-foreground">
                    {therapist.completedSessions} of {therapist.totalSessions} sessions
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <RadialProgress 
              value={therapist.sessionCompletionRate} 
              color={getCompletionColor(therapist.sessionCompletionRate)}
              size={100}
            />
          </div>

          {/* Average Rating */}
          <div className="flex flex-col items-center text-center">
            <div className="flex items-center gap-1 mb-2">
              <Star className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Avg Rating</span>
            </div>
            <div className="flex flex-col items-center">
              <div className="text-3xl font-bold text-yellow-600 mb-2">
                {therapist.averageRating.toFixed(1)}
              </div>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-4 w-4 ${
                      star <= Math.round(therapist.averageRating)
                        ? "text-yellow-400 fill-current"
                        : "text-gray-300"
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs text-muted-foreground mt-1">
                {therapist.totalRatings} ratings
              </span>
            </div>
          </div>

          {/* Feedback Entries */}
          <div className="flex flex-col items-center text-center">
            <div className="flex items-center gap-1 mb-2">
              <MessageSquare className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Feedback</span>
            </div>
            <div className="text-3xl font-bold text-blue-600 mb-2">
              {therapist.feedbackEntries}
            </div>
            <div className="text-xs text-muted-foreground">
              {Math.round((therapist.feedbackEntries / therapist.totalSessions) * 100)}% response rate
            </div>
          </div>
        </div>

        {/* Additional Stats */}
        <div className="grid grid-cols-2 gap-4 pt-4 border-t">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">
              <strong>{therapist.patientCount}</strong> active patients
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">
              <strong>{therapist.totalSessions}</strong> total sessions
            </span>
          </div>
        </div>

        {/* Expand/Collapse for Recent Feedback */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setExpanded(!expanded)}
          className="w-full mt-4"
        >
          {expanded ? "Hide" : "Show"} Recent Feedback
          {expanded ? <ChevronUp className="ml-2 h-4 w-4" /> : <ChevronDown className="ml-2 h-4 w-4" />}
        </Button>

        {expanded && (
          <div className="space-y-3 pt-4 border-t">
            {therapist.recentFeedback.map((feedback, index) => (
              <div key={index} className="bg-muted/50 p-3 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`h-3 w-3 ${
                          star <= feedback.rating
                            ? "text-yellow-400 fill-current"
                            : "text-gray-300"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(feedback.date).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">{feedback.comment}</p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// Overview Stats Component
function OverviewStats({ data }: { data: TherapistPerformance[] }) {
  const totalSessions = data.reduce((sum, t) => sum + t.totalSessions, 0)
  const avgCompletionRate = Math.round(
    data.reduce((sum, t) => sum + t.sessionCompletionRate, 0) / data.length
  )
  const avgRating = (
    data.reduce((sum, t) => sum + t.averageRating, 0) / data.length
  ).toFixed(1)
  const totalFeedback = data.reduce((sum, t) => sum + t.feedbackEntries, 0)

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Sessions</CardTitle>
          <Calendar className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalSessions}</div>
          <p className="text-xs text-muted-foreground">
            Across all therapists
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Avg Completion Rate</CardTitle>
          <CheckCircle className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{avgCompletionRate}%</div>
          <Progress value={avgCompletionRate} className="mt-2" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Average Rating</CardTitle>
          <Star className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{avgRating}</div>
          <div className="flex items-center mt-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`h-4 w-4 ${
                  star <= Math.round(parseFloat(avgRating))
                    ? "text-yellow-400 fill-current"
                    : "text-gray-300"
                }`}
              />
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Feedback</CardTitle>
          <MessageSquare className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalFeedback}</div>
          <p className="text-xs text-muted-foreground">
            Feedback entries received
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

// Main Dashboard Component
export default function TherapistPerformanceDashboard() {
  const [sortBy, setSortBy] = useState<string>("performanceScore")
  const [filterBy, setFilterBy] = useState<string>("all")

  const filteredAndSortedData = React.useMemo(() => {
    let filtered = performanceData

    if (filterBy !== "all") {
      filtered = filtered.filter(therapist => {
        switch (filterBy) {
          case "high-performers":
            return therapist.performanceScore >= 90
          case "needs-attention":
            return therapist.performanceScore < 80
          case "trending-up":
            return therapist.monthlyTrend === "up"
          default:
            return true
        }
      })
    }

    return filtered.sort((a, b) => {
      switch (sortBy) {
        case "performanceScore":
          return b.performanceScore - a.performanceScore
        case "sessionCompletionRate":
          return b.sessionCompletionRate - a.sessionCompletionRate
        case "averageRating":
          return b.averageRating - a.averageRating
        case "feedbackEntries":
          return b.feedbackEntries - a.feedbackEntries
        case "name":
          return a.name.localeCompare(b.name)
        default:
          return 0
      }
    })
  }, [sortBy, filterBy])

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight mb-2">
          Therapist Performance Dashboard
        </h1>
        <p className="text-muted-foreground max-w-2xl">
          Monitor therapist performance metrics including session completion rates, 
          patient feedback, and overall performance scores to ensure quality care delivery.
        </p>
      </div>

      <OverviewStats data={performanceData} />

      <Tabs defaultValue="overview" className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="individual">Individual Performance</TabsTrigger>
          </TabsList>

          <div className="flex flex-col sm:flex-row gap-3">
            <Select value={filterBy} onValueChange={setFilterBy}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Filter therapists" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Therapists</SelectItem>
                <SelectItem value="high-performers">High Performers (90+)</SelectItem>
                <SelectItem value="needs-attention">Needs Attention (&lt;80)</SelectItem>
                <SelectItem value="trending-up">Trending Up</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="performanceScore">Performance Score</SelectItem>
                <SelectItem value="sessionCompletionRate">Completion Rate</SelectItem>
                <SelectItem value="averageRating">Average Rating</SelectItem>
                <SelectItem value="feedbackEntries">Feedback Count</SelectItem>
                <SelectItem value="name">Name</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredAndSortedData.map((therapist) => (
              <PerformanceCard key={therapist.id} therapist={therapist} />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="individual" className="space-y-6">
          <div className="space-y-6">
            {filteredAndSortedData.map((therapist) => (
              <PerformanceCard key={therapist.id} therapist={therapist} />
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}