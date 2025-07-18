import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import CalendarView from '@/components/Sessions/CalendarView.tsx';
import ScheduleSession from '@/components/Sessions/ScheduleSession.tsx';
import UpcomingSessions from '@/components/Sessions/UpcomingSessions.tsx';

const SessionsDashboard = () => {
  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight mb-2">
          Sessions Management
        </h1>
        <p className="text-muted-foreground max-w-2xl">
          View, schedule, and manage therapy sessions for your patients.
        </p>
      </div>

      <Tabs defaultValue="calendar" className="space-y-6">
        <TabsList>
          <TabsTrigger value="calendar">Calendar View</TabsTrigger>
          <TabsTrigger value="schedule">Schedule Session</TabsTrigger>
          <TabsTrigger value="upcoming">Upcoming Sessions</TabsTrigger>
        </TabsList>

        <TabsContent value="calendar" className="space-y-6">
          <CalendarView />
        </TabsContent>

        <TabsContent value="schedule" className="space-y-6">
          <ScheduleSession />
        </TabsContent>

        <TabsContent value="upcoming" className="space-y-6">
          <UpcomingSessions />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default SessionsDashboard;