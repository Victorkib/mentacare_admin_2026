import { useState } from "react";
import { addDays, format, startOfWeek, endOfWeek, isSameDay } from "date-fns";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

// Mock data for therapists
const therapists = [
  { id: "T001", name: "Dr. Alice Brown", specialization: "Anxiety & Depression" },
  { id: "T002", name: "Dr. Bob Williams", specialization: "CBT" },
  { id: "T003", name: "Dr. Carol White", specialization: "Family Therapy" },
];

// Mock data for sessions
const mockSessions = [
  {
    id: "S001",
    therapistId: "T001",
    patientName: "John Doe",
    date: new Date(2024, 5, 10, 9, 0),
    duration: 60,
    type: "Individual",
    status: "confirmed",
  },
  {
    id: "S002",
    therapistId: "T002",
    patientName: "Jane Smith",
    date: new Date(2024, 5, 10, 11, 0),
    duration: 45,
    type: "Group",
    status: "confirmed",
  },
  {
    id: "S003",
    therapistId: "T003",
    patientName: "Mike Johnson",
    date: new Date(2024, 5, 12, 14, 0),
    duration: 60,
    type: "Individual",
    status: "pending",
  },
  {
    id: "S004",
    therapistId: "T001",
    patientName: "Sarah Williams",
    date: new Date(2024, 5, 12, 16, 0),
    duration: 90,
    type: "Family",
    status: "confirmed",
  },
];

const CalendarView = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [view, setView] = useState<"week" | "day">("week");
  const [selectedTherapist, setSelectedTherapist] = useState<string>("all");

  // Get start and end of week for week view
  const startWeek = startOfWeek(currentDate);
  const endWeek = endOfWeek(currentDate);

  // Filter sessions based on selected date and therapist
  const filteredSessions = mockSessions.filter((session) => {
    const dateMatch =
      view === "week"
        ? session.date >= startWeek && session.date <= endWeek
        : isSameDay(session.date, selectedDate || new Date());
    const therapistMatch =
      selectedTherapist === "all" || session.therapistId === selectedTherapist;
    return dateMatch && therapistMatch;
  });

  // Group sessions by day for week view
  const sessionsByDay: Record<string, typeof mockSessions> = {};
  if (view === "week") {
    let currentDay = startWeek;
    while (currentDay <= endWeek) {
      const dayKey = format(currentDay, "yyyy-MM-dd");
      sessionsByDay[dayKey] = filteredSessions.filter((session) =>
        isSameDay(session.date, currentDay)
      );
      currentDay = addDays(currentDay, 1);
    }
  }

  // Handle date navigation
  const navigateDate = (direction: "prev" | "next") => {
    const amount = view === "week" ? 7 : 1;
    setCurrentDate(
      direction === "prev"
        ? addDays(currentDate, -amount)
        : addDays(currentDate, amount)
    );
    if (view === "day" && selectedDate) {
      setSelectedDate(
        direction === "prev"
          ? addDays(selectedDate, -1)
          : addDays(selectedDate, 1)
      );
    }
  };

  // Get therapist by ID
  const getTherapist = (id: string) =>
    therapists.find((therapist) => therapist.id === id);

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <CardTitle>Session Calendar</CardTitle>
            <CardDescription>
              View and manage therapy sessions
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateDate("prev")}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-[240px] justify-start text-left font-normal"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {view === "week"
                    ? `${format(startWeek, "MMM d")} - ${format(endWeek, "MMM d, yyyy")}`
                    : selectedDate
                      ? format(selectedDate, "PPP")
                      : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateDate("next")}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div className="flex items-center gap-2">
            <Button
              variant={view === "week" ? "default" : "outline"}
              size="sm"
              onClick={() => setView("week")}
            >
              Week View
            </Button>
            <Button
              variant={view === "day" ? "default" : "outline"}
              size="sm"
              onClick={() => setView("day")}
            >
              Day View
            </Button>
          </div>
          <Select
            value={selectedTherapist}
            onValueChange={setSelectedTherapist}
          >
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
        </div>

        {view === "week" ? (
          <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
            {Object.entries(sessionsByDay).map(([day, daySessions]) => {
              const date = new Date(day);
              return (
                <div key={day} className="space-y-2">
                  <div className="text-center font-medium">
                    {format(date, "EEE")}
                    <div className="text-sm text-muted-foreground">
                      {format(date, "d")}
                    </div>
                  </div>
                  <div className="space-y-2">
                    {daySessions.length > 0 ? (
                      daySessions.map((session) => (
                        <TooltipProvider key={session.id}>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div
                                className={`p-2 rounded border ${
                                  session.status === "confirmed"
                                    ? "border-green-200 bg-green-50"
                                    : "border-yellow-200 bg-yellow-50"
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  <Avatar className="h-6 w-6">
                                    <AvatarImage
                                      src=""
                                      alt={
                                        getTherapist(session.therapistId)?.name
                                      }
                                    />
                                    <AvatarFallback>
                                      {getTherapist(session.therapistId)?.name
                                        .split(" ")
                                        .map((n) => n[0])
                                        .join("")}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div className="text-sm truncate">
                                    {session.patientName}
                                  </div>
                                </div>
                                <div className="text-xs text-muted-foreground mt-1">
                                  {format(session.date, "h:mm a")} -{" "}
                                  {session.duration} min
                                </div>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent>
                              <div className="space-y-1">
                                <div className="font-medium">
                                  {session.patientName}
                                </div>
                                <div>
                                  Therapist:{" "}
                                  {getTherapist(session.therapistId)?.name}
                                </div>
                                <div>
                                  {format(session.date, "PPPp")} (
                                  {session.duration} minutes)
                                </div>
                                <div>
                                  Type:{" "}
                                  <Badge variant="outline">
                                    {session.type}
                                  </Badge>
                                </div>
                                <div>
                                  Status:{" "}
                                  <Badge
                                    variant={
                                      session.status === "confirmed"
                                        ? "default"
                                        : "secondary"
                                    }
                                  >
                                    {session.status}
                                  </Badge>
                                </div>
                              </div>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      ))
                    ) : (
                      <div className="text-center text-sm text-muted-foreground py-4">
                        No sessions
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-lg font-medium">
              {selectedDate && format(selectedDate, "PPPP")}
            </div>
            <div className="space-y-2">
              {filteredSessions.length > 0 ? (
                filteredSessions
                  .sort((a, b) => a.date.getTime() - b.date.getTime())
                  .map((session) => (
                    <Card key={session.id} className="hover:shadow-sm">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <div className="text-sm font-medium text-muted-foreground min-w-[60px]">
                              {format(session.date, "h:mm a")}
                            </div>
                            <div>
                              <div className="font-medium">
                                {session.patientName}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                {getTherapist(session.therapistId)?.name} •{" "}
                                {session.type} • {session.duration} min
                              </div>
                            </div>
                          </div>
                          <Badge
                            variant={
                              session.status === "confirmed"
                                ? "default"
                                : "secondary"
                            }
                          >
                            {session.status}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))
              ) : (
                <div className="text-center text-muted-foreground py-8">
                  No sessions scheduled for this day
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default CalendarView;