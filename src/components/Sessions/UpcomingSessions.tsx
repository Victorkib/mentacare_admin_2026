import { format } from "date-fns";
import {
  Calendar as CalendarIcon,
  Clock,
  User,
  Users,
  Home,
  CheckCircle,
  Clock as PendingIcon, ChevronDown
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

// Mock data for upcoming sessions
const upcomingSessions = [
  {
    id: "S001",
    therapist: {
      id: "T001",
      name: "Dr. Alice Brown",
      avatar: "",
    },
    patientName: "John Doe",
    date: new Date(2024, 5, 10, 9, 0),
    duration: 60,
    type: "Individual",
    status: "confirmed",
    location: "Clinic",
  },
  {
    id: "S002",
    therapist: {
      id: "T002",
      name: "Dr. Bob Williams",
      avatar: "",
    },
    patientName: "Jane Smith",
    date: new Date(2024, 5, 10, 11, 0),
    duration: 45,
    type: "Group",
    status: "confirmed",
    location: "Online",
  },
  {
    id: "S003",
    therapist: {
      id: "T003",
      name: "Dr. Carol White",
      avatar: "",
    },
    patientName: "Mike Johnson",
    date: new Date(2024, 5, 12, 14, 0),
    duration: 60,
    type: "Individual",
    status: "pending",
    location: "Clinic",
  },
  {
    id: "S004",
    therapist: {
      id: "T001",
      name: "Dr. Alice Brown",
      avatar: "",
    },
    patientName: "Sarah Williams",
    date: new Date(2024, 5, 12, 16, 0),
    duration: 90,
    type: "Family",
    status: "confirmed",
    location: "Home Visit",
  },
  {
    id: "S005",
    therapist: {
      id: "T002",
      name: "Dr. Bob Williams",
      avatar: "",
    },
    patientName: "David Lee",
    date: new Date(2024, 5, 13, 10, 30),
    duration: 60,
    type: "Individual",
    status: "pending",
    location: "Online",
  },
];

const getStatusIcon = (status: string) => {
  switch (status) {
    case "confirmed":
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    case "pending":
      return <PendingIcon className="h-4 w-4 text-yellow-500" />;
    default:
      return null;
  }
};

const getLocationIcon = (location: string) => {
  switch (location) {
    case "Clinic":
      return <Home className="h-4 w-4" />;
    case "Online":
      return <User className="h-4 w-4" />;
    case "Home Visit":
      return <Users className="h-4 w-4" />;
    default:
      return null;
  }
};

const UpcomingSessions = () => {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <CardTitle>Upcoming Sessions</CardTitle>
            <CardDescription>
              Sessions scheduled for the next 7 days
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline">Export</Button>
            <Button>Create New</Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date & Time</TableHead>
              <TableHead>Patient</TableHead>
              <TableHead>Therapist</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {upcomingSessions.map((session) => (
              <TableRow key={session.id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <div>{format(session.date, "MMM d, yyyy")}</div>
                      <div className="text-sm text-muted-foreground">
                        {format(session.date, "h:mm a")}
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="font-medium">
                  {session.patientName}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Avatar className="h-8 w-8">
                      <AvatarImage
                        src={session.therapist.avatar}
                        alt={session.therapist.name}
                      />
                      <AvatarFallback>
                        {session.therapist.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")}
                      </AvatarFallback>
                    </Avatar>
                    {session.therapist.name}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{session.type}</Badge>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    {session.duration} min
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {getLocationIcon(session.location)}
                    {session.location}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(session.status)}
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
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <ChevronDown className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem>View Details</DropdownMenuItem>
                      <DropdownMenuItem>Reschedule</DropdownMenuItem>
                      <DropdownMenuItem>Cancel Session</DropdownMenuItem>
                      <DropdownMenuItem>Send Reminder</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default UpcomingSessions;